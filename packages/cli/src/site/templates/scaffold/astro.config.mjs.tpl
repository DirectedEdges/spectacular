// Scaffolded by `specs site init`. Yours after that: `init` never rewrites it
// without --force, and `specs site` (publish) never touches it.
// What is safe to edit and what gets rewritten: everything under content/,
// src/islands/, and src/pages/ (except story.astro) is generated and
// rewritten wholesale; content-overrides/ is yours and always wins.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(here, '..');
const req = createRequire(import.meta.url);

/**
 * Workspace directories the pages read over HTTP, checked per request rather
 * than once at boot — a directory a command creates later (a first visual
 * report, a first icon fetch) is served on the next reload, no restart.
 */
const MOUNTS = [
  ['/specs/', 'specs'],
  ['/assets/icons/', 'assets/icons'],
  ['/assets/images/', 'assets/images'],
  ['/assets/fonts/', 'assets/fonts'],
  ['/assets/cssvars/', 'assets/cssvars'],
  ['/baselines/', 'testing/visual'],
];

const CONTENT_TYPES = {
  '.json': 'application/json',
  '.yaml': 'text/yaml',
  '.yml': 'text/yaml',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

/** Dev middleware serving the mounts; the build copies them instead (below). */
function specsMountsPlugin() {
  return {
    name: 'specs-static-mounts',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = decodeURIComponent((request.url ?? '').split('?')[0]);
        const mount = MOUNTS.find(([prefix]) => url.startsWith(prefix));
        if (!mount) return next();
        const file = path.join(workspaceRoot, mount[1], url.slice(mount[0].length));
        // Containment: the joined path must stay inside the mounted directory.
        if (!file.startsWith(path.join(workspaceRoot, mount[1]) + path.sep)) return next();
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        response.setHeader('Content-Type', CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream');
        fs.createReadStream(file).pipe(response);
      });
    },
  };
}

/** Copy the mounts into dist/ so `astro build` output is self-contained. */
function specsMountsIntegration() {
  return {
    name: 'specs-static-mounts',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        for (const [prefix, source] of MOUNTS) {
          const from = path.join(workspaceRoot, source);
          if (!fs.existsSync(from)) continue;
          fs.cpSync(from, path.join(out, ...prefix.split('/').filter(Boolean)), {
            recursive: true,
            // Copy a symlink as a link rather than walking it: a mounted
            // directory is the workspace's, and a self-referential link in it
            // (an npm artifact, say) would otherwise abort the whole build
            // with "too many levels of symbolic links".
            dereference: false,
            // Dependencies are never part of a published mount.
            filter: (src) => path.basename(src) !== 'node_modules',
          });
        }
      },
    },
  };
}

/**
 * The running site republishes itself: edit anything under config/ (the
 * conventions file included), specs/, or assets/ and `specs site publish`
 * re-runs, Vite picks up the rewritten content, and the open page refreshes.
 * Publish is idempotent and diff-writing, so a change that affects nothing
 * writes nothing and the loop goes quiet. Manual publish is only for when no
 * server is up.
 *
 * The emitted react/ and webcomponents/ trees need nothing here: they are in
 * Vite's own module graph via the island imports, so a transform run already
 * hot-reloads them.
 */
function specsPublishOnChange() {
  let running = false;
  let queued = false;
  let timer;
  const run = () => {
    if (running) { queued = true; return; }
    running = true;
    const { execFile } = req('node:child_process');
    // The dev command hands its own binary down so publish-on-change runs the
    // CLI that started the server; a bare install falls back to PATH.
    const bin = process.env.SPECS_CLI_JS;
    const [cmd, args] = bin
      ? [process.execPath, [bin, 'site', 'publish']]
      : ['specs', ['site', 'publish']];
    execFile(cmd, args, { cwd: workspaceRoot }, (error, stdout, stderr) => {
      running = false;
      const out = `${stdout ?? ''}${stderr ?? ''}`.trim();
      if (out && !/nothing changed/i.test(out)) console.log(`[specs] ${out.split('\n').pop()}`);
      if (error && !out) console.warn('[specs] publish-on-change unavailable — is the specs CLI installed? Edit → run `specs site` yourself.');
      if (queued) { queued = false; run(); }
    });
  };
  const overridesTree = path.join(here, 'content-overrides') + path.sep;
  const relevant = (file) =>
    // The override tree is a publish input: adding or removing an override
    // decides which generated twin publish writes. Everything else under
    // site/ is publish output and must not re-trigger it.
    file.startsWith(overridesTree) ||
    ((file.startsWith(path.join(workspaceRoot, 'config') + path.sep) ||
      file.startsWith(path.join(workspaceRoot, 'specs') + path.sep) ||
      file.startsWith(path.join(workspaceRoot, 'assets') + path.sep) ||
      // Publish reads more than specs/, but only slivers of it: the story
      // index reads the emitted stories modules, the testing pages the visual
      // report JSON, the Versions pages the cut ledgers. Only those slivers
      // retrigger — an emit touches hundreds of files, and republishing per
      // file starved the dev server.
      /[\\/]stories\.tsx?$/.test(file) ||
      file.startsWith(path.join(workspaceRoot, 'testing', 'visual', 'report') + path.sep) ||
      file.startsWith(path.join(workspaceRoot, 'versions') + path.sep)) &&
      !file.includes(`${path.sep}site${path.sep}`));
  return {
    name: 'specs-publish-on-change',
    configureServer(server) {
      // Never the whole testing/ tree: the baselines and screenshots are
      // thousands of images, and registering them with the watcher starves
      // page serving. The emitted trees are already in Vite's module graph;
      // adding them here only feeds the stories-module filter above.
      server.watcher.add([
        path.join(workspaceRoot, 'config'),
        path.join(workspaceRoot, 'specs'),
        path.join(workspaceRoot, 'assets'),
        path.join(workspaceRoot, 'react'),
        path.join(workspaceRoot, 'webcomponents'),
        path.join(workspaceRoot, 'testing', 'visual', 'report'),
        path.join(workspaceRoot, 'versions'),
        path.join(here, 'content-overrides'),
      ]);
      server.watcher.on('all', (_event, file) => {
        if (typeof file !== 'string' || !relevant(file)) return;
        clearTimeout(timer);
        // Long enough to coalesce a whole emit burst into one republish.
        timer = setTimeout(run, 1000);
      });
    },
  };
}

// Generated elements under ../webcomponents/ import 'lit' from outside this
// project root, where node resolution finds no node_modules — pin it here.
function litAlias() {
  try {
    const litDir = path.dirname(req.resolve('lit'));
    return { 'lit/': `${litDir}/`, lit: litDir };
  } catch {
    return {};
  }
}

export default defineConfig({
  output: 'static',
  server: { port: {{PORT}} },
  devToolbar: { enabled: false },
  integrations: [react(), specsMountsIntegration()],
  vite: {
    plugins: [specsMountsPlugin(), specsPublishOnChange()],
    resolve: { alias: litAlias() },
    server: {
      fs: {
        // Serve files from the whole workspace (specs/, emitted trees).
        allow: [workspaceRoot],
      },
    },
  },
});
