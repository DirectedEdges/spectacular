// `specs site init` — scaffold the host, once. Writes the Astro config, the
// document layout, the shell, and the story route, seeds the published
// manifests the scaffold imports at build time, and creates
// content-overrides/. Prints the install step; the customer installs the
// site's dependencies — we never ship or vendor them.
import fs from 'fs-extra';
import path from 'path';
import type { Workspace } from '../config/workspace.js';
import {
  readTemplate,
  renderTemplate,
  templatesHash,
  ASTRO_VERSION,
  ASTRO_REACT_VERSION,
} from './templates.js';
import { modesManifest } from './concerns/components/index.js';
import { resolveSitePort, type PortSource } from './port.js';

declare const __SPECS_CLI_VERSION__: string;

export interface InitOptions {
  force: boolean;
  /** `--port`, when given. Absent means resolve from the workspace (port.ts). */
  port?: string;
}

export interface InitResult {
  written: string[];
  port: string;
  /** Where the port came from, so the caller can say whether a flag was needed. */
  portSource: PortSource;
  /**
   * Declared deps the existing site/node_modules does not satisfy — missing
   * packages or a different major. Non-empty only when an install already
   * exists (the --force upgrade path): a rewritten package.json changes
   * nothing on disk until the customer reinstalls.
   */
  staleInstall: string[];
}

/**
 * Files init owns. `--force` rewrites exactly these — never content/ or
 * content-overrides/.
 *
 * The scaffolded `tsconfig.json` covers the site's own source and stops there.
 * It used to reach into `../react/src` and `../webcomponents/src` as well,
 * which made the site responsible for typechecking packages it does not
 * install: the emitted trees declare their own devDependencies and carry their
 * own tsconfig, and the only thing the site's copy achieved was dragging
 * `@storybook/react` — and the 22MB `storybook` package behind it — into the
 * site install to satisfy a type-only import in someone else's source. Those
 * trees are typechecked after an install inside the tree, which is the path
 * the transform typecheck harness already takes.
 */
const HOST_FILES: Array<{ out: string; template: string }> = [
  { out: 'package.json', template: 'scaffold/package.json.tpl' },
  { out: 'tsconfig.json', template: 'scaffold/tsconfig.json.tpl' },
  { out: 'astro.config.mjs', template: 'scaffold/astro.config.mjs.tpl' },
  { out: path.join('src', 'env.d.ts'), template: 'scaffold/env.d.ts.tpl' },
  { out: path.join('src', 'layouts', 'Base.astro'), template: 'scaffold/Base.astro.tpl' },
  { out: path.join('src', 'components', 'Shell.tsx'), template: 'scaffold/Shell.tsx.tpl' },
  { out: path.join('src', 'pages', 'story.astro'), template: 'scaffold/story.astro.tpl' },
  { out: path.join('src', 'lib', 'storyRuntime.tsx'), template: 'scaffold/storyRuntime.tsx.tpl' },
];

/** The empty nav manifest, so the shell's build-time import resolves before the first publish. */
const EMPTY_NAV = {
  siteTitle: '',
  top: [{ label: 'Home', href: '/' }],
  foundations: [],
  componentsSide: [],
  versions: [],
  components: [],
  compositions: [],
};

export function init(ws: Workspace, options: InitOptions): InitResult {
  if (ws.scaffolded && !options.force) {
    throw new Error(
      `site/astro.config.mjs already exists — the host is scaffolded.\n` +
      `  To refresh what the site shows, run: specs site\n` +
      `  To rewrite the host config itself (your edits to it are lost), run: specs site init --force`,
    );
  }

  const workspaceName = path.basename(ws.root);
  // The stylesheet ships live against a placeholder the first transform
  // publish overwrites — a commented-out import waiting on a human produced
  // 0×0 transparent components in every fresh workspace.
  const cssvarsPath = path.join(ws.assetsDir, 'cssvars', 'cssvars.css');
  if (!fs.existsSync(cssvarsPath)) {
    fs.ensureDirSync(path.dirname(cssvarsPath));
    fs.writeFileSync(cssvarsPath, '/* Placeholder written by `specs site init` — the first `specs react` or `specs webcomponents` publish overwrites it. */\n');
  }
  // The port is resolved, not defaulted: a `--force` that defaulted the flag
  // moved an already-running workspace off its own address — including for the
  // screenshot runner, which resolves the same port. A declared port survives
  // a rewrite, and so does an existing scaffold's port when nothing declares
  // one.
  const resolvedPort = resolveSitePort(ws, options.port);
  const vars: Record<string, string> = {
    WORKSPACE_NAME: workspaceName,
    PORT: String(resolvedPort.port),
    ASTRO_VERSION,
    ASTRO_REACT_VERSION,
  };

  const written: string[] = [];
  let packageJson = '';
  for (const file of HOST_FILES) {
    const out = path.join(ws.siteDir, file.out);
    const content = renderTemplate(readTemplate(file.template), vars);
    if (file.out === 'package.json') packageJson = content;
    fs.ensureDirSync(path.dirname(out));
    fs.writeFileSync(out, content);
    written.push(path.join('site', file.out));
  }

  // The scaffold stamp: which CLI templates built this host. Publish compares
  // it so a host left behind by an upgrade is announced, never silently stale.
  fs.writeFileSync(
    path.join(ws.siteDir, 'scaffold.json'),
    JSON.stringify({
      templates: templatesHash(),
      cli: typeof __SPECS_CLI_VERSION__ !== 'undefined' ? __SPECS_CLI_VERSION__ : 'dev',
      astro: ASTRO_VERSION,
    }, null, 2) + '\n',
  );
  written.push(path.join('site', 'scaffold.json'));

  // The override tree: the customer's, from the start. No command writes into it.
  fs.ensureDirSync(path.join(ws.siteDir, 'content-overrides'));

  // The platform story trees the story route globs over, before anything is
  // emitted. The globs are unconditional so a server started before the first
  // emit still picks the stories up when they appear; that only works if the
  // directories exist when the server boots.
  for (const dir of ['react/src/components', 'react/src/compositions', 'webcomponents/src/components', 'webcomponents/src/compositions']) {
    fs.ensureDirSync(path.join(ws.root, dir));
  }

  // Seed the manifests the scaffold imports at build time, so a server can
  // boot before the first publish. Publish rewrites all of them.
  const seeds: Array<{ file: string; content: string }> = [
    { file: path.join('content', 'nav.json'), content: JSON.stringify({ ...EMPTY_NAV, siteTitle: workspaceName }, null, 2) + '\n' },
    { file: path.join('content', 'storyIndex.json'), content: JSON.stringify({ stories: {} }, null, 2) + '\n' },
    { file: path.join('content', 'components', 'modes.json'), content: JSON.stringify(modesManifest(ws), null, 2) + '\n' },
    { file: path.join('content', 'components', 'lib', 'csf.ts'), content: readTemplate('lib/csf.ts.tpl') },
    { file: path.join('public', 'index.json'), content: JSON.stringify({ v: 5, entries: {} }, null, 2) + '\n' },
  ];
  for (const seed of seeds) {
    const out = path.join(ws.siteDir, seed.file);
    if (fs.existsSync(out)) continue;
    fs.ensureDirSync(path.dirname(out));
    fs.writeFileSync(out, seed.content);
    written.push(path.join('site', seed.file));
  }

  return {
    written,
    port: String(resolvedPort.port),
    portSource: resolvedPort.source,
    staleInstall: staleInstall(ws, packageJson),
  };
}

/**
 * Declared deps the existing install does not satisfy. Writing package.json
 * changes nothing in node_modules/ — a --force from an older scaffold leaves
 * an install the new host files cannot run on, and the server fails (or
 * worse, degrades) only at startup. Majors are compared because every range
 * the template declares is a caret range.
 */
function staleInstall(ws: Workspace, packageJson: string): string[] {
  const nodeModules = path.join(ws.siteDir, 'node_modules');
  if (!packageJson || !fs.existsSync(nodeModules)) return [];
  const declared = JSON.parse(packageJson) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  const stale: string[] = [];
  for (const [name, range] of Object.entries({ ...declared.dependencies, ...declared.devDependencies })) {
    const installedManifest = path.join(nodeModules, name, 'package.json');
    if (!fs.existsSync(installedManifest)) {
      stale.push(`${name} (${range}) is not installed`);
      continue;
    }
    let installed = '';
    try {
      installed = (JSON.parse(fs.readFileSync(installedManifest, 'utf-8')) as { version?: string }).version ?? '';
    } catch {
      continue;
    }
    const declaredMajor = /\d+/.exec(range)?.[0];
    const installedMajor = /\d+/.exec(installed)?.[0];
    if (declaredMajor && installedMajor && declaredMajor !== installedMajor) {
      stale.push(`${name}: declares ${range}, installed ${installed}`);
    }
  }
  return stale;
}
