// The components concern: the views a component offers, and the navigation
// contract between what the workspace emitted and how the site routes it.
//
// A component is an entry in the component list and every view of it is a tab
// on its page: Overview, Guidelines, Supplemental, Stories, Test Cases, Specs.
// Every one of them is published only when the spec has the thing behind it —
// an emitted stories module, a fidelity result, an authored document — so a tab
// row describes one spec rather than the full set of views a spec could have.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../../config/workspace.js';
import { siteConventions } from '../../../config/workspace.js';
import { resolveSpecsLayout, SPEC_KINDS, type SpecKind } from '../../../utilities/specsLayout.js';
import { authoredFilesIn, type AuthoredKind } from '../../../utilities/authoredScopes.js';
import { kebabizePath } from '../../../transforms/css/values/tokens.js';
import { toPascalCase } from '../../../transforms/naming.js';
import { readTemplate, renderTemplate } from '../../templates.js';
import { reportNameFor } from '../../../testing/visual/types.js';
import { specDisplayName, specNavFolder } from './navTitle.js';
import { buildOverviewData, buildSubcomponentOverviewData, dependencyEdges, dependencyGraph, foundationsCatalog, foundationsTokenValues, glyphRoster, layoutInstanceClasses, subcomponentsOf } from './overview.js';

/** The shared page-component library, emitted verbatim from templates/lib/. */
const LIB_FILES = [
  'styles/colors.ts',
  'styles/text.ts',
  'a11y.tsx',
  'nav.ts',
  'page.tsx',
  'code.tsx',
  'markdown.tsx',
  'csf.ts',
  'jsx.ts',
  'choice.ts',
  'modes.ts',
  'tooltip.ts',
  'stage.ts',
  'marker.ts',
  'stageTheme.tsx',
  'docblocks.tsx',
  'Dot.tsx',
  'Swatch.tsx',
  'DataChip.tsx',
  'FilterChip.tsx',
  'Tag.tsx',
  'PickRow.tsx',
  'butterfly.contract.ts',
  'butterfly.css.ts',
  'ButterflyPill.tsx',
  'Butterfly.tsx',
  'dataTable.css.ts',
  'DataTable.tsx',
] as const;

/**
 * A nav segment as a URL slug. The same regex `lib/nav.ts` ships as `navSlug`,
 * because the baked pages derive their own deep links — a disagreement makes a
 * link the routes never serve.
 */
export function navSlug(segment: string): string {
  return segment.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export interface ModeControl {
  /** Collection name, as the cssvars modes manifest keys it. */
  name: string;
  /** The data attribute the stylesheet switches on. */
  attr: string;
  /** Display name → the attribute value the stylesheet's mode block uses. */
  modes: Array<{ name: string; value: string }>;
  default: string;
}

export interface ModesJson {
  controls: ModeControl[];
  stage?: {
    /** What the stages paint behind their dot grid, as a CSS custom property. */
    surfaceProperty?: string;
    /** The two attribute values the stage's own light/dark button flips between. */
    darkMode?: { attr: string; light: string; dark: string };
  };
}

/**
 * A mode name as the attribute value the stylesheet selects on.
 *
 * This calls the cssvars emitter's own kebabization rather than restating it.
 * The two must agree exactly: cssvars writes the rule as
 * `:root[data-<collection>="<kebabizePath(mode)>"]`, and this value is what the
 * header control stamps onto the root — so a disagreement produces a control
 * that sets an attribute no selector matches, and the mode silently never
 * switches (specs#689).
 */
function kebabMode(name: string): string {
  return kebabizePath(name.trim());
}

/**
 * Theme controls: every variable collection the cssvars manifest records with
 * more than one mode, in the manifest's own order. Each drives the data
 * attribute the emitted stylesheet already switches on.
 *
 * A single-mode collection has nothing to choose between and is left out —
 * the cssvars emitter writes no mode block for one, so a control would set an
 * attribute no selector matches.
 */
export function deriveModes(ws: Workspace, modesConventions: Record<string, unknown> | undefined): ModesJson {
  const where = 'conventions/site.yaml modes';
  for (const key of Object.keys(modesConventions ?? {})) {
    if (key === 'collections') {
      console.warn(`⚠ ${where}.collections: no longer read — every collection with more than one mode now gets a control.`);
    } else {
      console.warn(`⚠ ${where}: unknown feature "${key}" ignored.`);
    }
  }
  const manifestPath = path.join(ws.assetsDir, 'cssvars', 'modes.json');
  const manifest: Record<string, { attr?: string; modes?: string[]; default?: string }> =
    fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) : {};
  const controls: ModeControl[] = [];
  for (const [name, entry] of Object.entries(manifest)) {
    if (!entry?.attr || !Array.isArray(entry.modes) || entry.modes.length < 2 || !entry.default) continue;
    controls.push({
      name,
      attr: entry.attr,
      modes: entry.modes.map((m) => ({ name: m, value: kebabMode(m) })),
      default: entry.default,
    });
  }
  return { controls };
}

/**
 * The stage surface (ADR-098 `stage.surfaceColor`): the library variable the
 * component and composition stages paint behind their dot grid.
 *
 * A variable name rather than a colour, deliberately. The stages carry the
 * reader's theme selection, so a literal colour would stay light while the
 * component on it went dark; naming a variable lets the surface switch with
 * everything else, and lets this concern stay ignorant of modes.
 */
export function deriveStage(
  ws: Workspace,
  stageConventions: Record<string, unknown> | undefined,
  controls: ModeControl[] = [],
): ModesJson['stage'] {
  const where = 'conventions/site.yaml stage';
  if (!stageConventions) return undefined;
  const known = ['surfaceColor', 'darkMode'];
  for (const key of Object.keys(stageConventions)) {
    if (!known.includes(key)) console.warn(`⚠ ${where}: unknown feature "${key}" ignored (known: ${known.join(', ')})`);
  }
  const stage: NonNullable<ModesJson['stage']> = {};

  const surface = stageConventions.surfaceColor;
  if (surface !== undefined) {
    if (typeof surface !== 'string' || !surface.trim()) {
      console.warn(`⚠ ${where}.surfaceColor: expected a variable name, as the library writes it. Ignoring.`);
    } else {
      const surfaceProperty = `--${kebabizePath(surface.trim())}`;
      const cssvarsPath = path.join(ws.assetsDir, 'cssvars', 'cssvars.css');
      const stylesheet = fs.existsSync(cssvarsPath) ? fs.readFileSync(cssvarsPath, 'utf-8') : '';
      if (new RegExp(`^\\s*${surfaceProperty}\\s*:`, 'm').test(stylesheet)) {
        stage.surfaceProperty = surfaceProperty;
      } else {
        console.warn(
          `⚠ ${where}.surfaceColor: "${surface}" would be ${surfaceProperty}, which assets/cssvars/cssvars.css does not declare — the stage keeps its default surface.`,
        );
      }
    }
  }

  const dark = stageConventions.darkMode;
  if (dark !== undefined) {
    if (typeof dark !== 'string' || !dark.trim()) {
      console.warn(`⚠ ${where}.darkMode: expected "<collection>/<mode>". Ignoring.`);
    } else {
      stage.darkMode = resolveDarkMode(dark.trim(), controls, where);
    }
  }

  return stage.surfaceProperty || stage.darkMode ? stage : undefined;
}

/**
 * `"<collection>/<mode>"` against the controls this workspace actually has.
 * Matched by trying each control's name as the prefix rather than by cutting
 * at a slash, because both a collection and a mode may carry one.
 */
function resolveDarkMode(
  declared: string,
  controls: ModeControl[],
  where: string,
): NonNullable<ModesJson['stage']>['darkMode'] {
  for (const control of controls) {
    if (!declared.startsWith(`${control.name}/`)) continue;
    const modeName = declared.slice(control.name.length + 1);
    const mode = control.modes.find((m) => m.name === modeName);
    if (!mode) {
      console.warn(
        `⚠ ${where}.darkMode: "${control.name}" has no mode "${modeName}" (it has ${control.modes.map((m) => m.name).join(', ')}) — no light/dark button on the stage.`,
      );
      return undefined;
    }
    if (mode.name === control.default) {
      console.warn(
        `⚠ ${where}.darkMode: "${declared}" is that collection's default, so the button would have one state — no light/dark button on the stage.`,
      );
      return undefined;
    }
    const light = control.modes.find((m) => m.name === control.default);
    return { attr: control.attr, light: light?.value ?? control.modes[0].value, dark: mode.value };
  }
  console.warn(
    `⚠ ${where}.darkMode: "${declared}" names no collection with switchable modes — no light/dark button on the stage.`,
  );
  return undefined;
}

/**
 * The whole theme manifest the shell and the stages read. One function
 * because `site init` seeds the file before any publish exists and must seed
 * the same shape publish writes.
 */
export function modesManifest(ws: Workspace): ModesJson {
  const conventions = siteConventions(ws);
  const { controls } = deriveModes(ws, conventions.modes);
  return { controls, stage: deriveStage(ws, conventions.stage, controls) };
}

/** One composition, and the components it is built from. */
export interface CompositionEntry {
  /** Spec folder key — the same key the emitted story directory is named for. */
  key: string;
  /** `title` from the spec, which is what the nav shows. */
  title: string;
  /** Component keys this composition instances, sorted, deduplicated. */
  composes: string[];
}

export interface CompositionsJson {
  compositions: CompositionEntry[];
}

/** Every `instanceOf` value in a spec document, however deeply nested. */
function instanceRefs(node: unknown, into: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) instanceRefs(item, into);
    return;
  }
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === 'instanceOf') {
      // A string names a component; a `$ref` points at a subcomponent of this same
      // spec, which is not a separate component and is not what "composes" means.
      if (typeof value === 'string') into.add(value);
      continue;
    }
    instanceRefs(value, into);
  }
}

/**
 * The compositions contract: which compositions exist and what each is built from.
 *
 * "What it composes" is read from the spec's own `instanceOf` references, which is the
 * question a screen actually raises — and the one thing the composition pipeline produces
 * that a component page has no equivalent of. A workspace with no compositions writes an
 * empty list, which is what lets consumers treat their absence as ordinary rather than
 * as a missing file.
 */
export function deriveCompositions(ws: Workspace): CompositionsJson {
  const layout = resolveSpecsLayout(ws.specsDir);
  const components = new Set(ws.componentKeys);
  const compositions: CompositionEntry[] = [];

  for (const key of ws.compositionKeys) {
    const folder = layout.folderFor('composition', key);
    const refs = new Set<string>();
    let title = key;
    for (const concern of ['api', 'variants', 'examples']) {
      const doc = readSpecDoc(folder, concern);
      if (!doc) continue;
      if (concern === 'api' && typeof doc.title === 'string') title = doc.title;
      instanceRefs(doc, refs);
    }
    compositions.push({
      key,
      title,
      // Only references that resolve to a component in this workspace: an unresolved
      // one is a library component the workspace does not hold, and listing it as
      // something the reader can navigate to would be a dead end.
      composes: [...refs].filter((r) => components.has(r)).sort(),
    });
  }
  return { compositions };
}

/** One concern document of a spec folder, parsed, or undefined when absent. */
function readSpecDoc(folder: string, concern: string): Record<string, unknown> | undefined {
  for (const ext of ['yaml', 'yml', 'json'] as const) {
    const file = path.join(folder, `${concern}.${ext}`);
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf-8');
    try {
      return ext === 'json' ? JSON.parse(raw) : (yaml.parse(raw) as Record<string, unknown>);
    } catch {
      // A spec that does not parse is the generator's problem, not the nav contract's —
      // the entry still gets a row, with whatever the other concerns yielded.
      return undefined;
    }
  }
  return undefined;
}

/** Every spec in the workspace, with the nav folder its views sit in. */
function specFolders(
  ws: Workspace,
): Array<{ kind: SpecKind; key: string; navFolder: string; folder: string }> {
  const layout = resolveSpecsLayout(ws.specsDir);
  const out: Array<{ kind: SpecKind; key: string; navFolder: string; folder: string }> = [];
  for (const kind of SPEC_KINDS) {
    const keys = kind === 'component' ? ws.componentKeys : ws.compositionKeys;
    for (const key of keys) {
      const folder = layout.folderFor(kind, key);
      const api = readSpecDoc(folder, 'api');
      const title = typeof api?.title === 'string' ? api.title : undefined;
      out.push({ kind, key, navFolder: specNavFolder(kind, key, title), folder });
    }
  }
  return out;
}

/**
 * The report basenames the visual pages try, in order. Reports written before
 * the platform split carry no target and held React results, so React falls
 * back to the untargeted name. Fidelity only — project 058 scope.
 */
function reportCandidates(): string[] {
  return [reportNameFor('figma', 'react'), 'fidelity'];
}

/**
 * Whether one spec has results in the first of these reports that exists.
 *
 * A report covers the specs the visual manifest pinned, which is rarely the whole
 * catalogue: gating on the report file alone published a page for every component
 * and most of them said "this spec isn't in the visual manifest". The reports are
 * keyed by spec folder key — the same key this concern names its pages after — so
 * the check is a lookup, not a match.
 *
 * Only the first existing report is consulted, because that is the one the page
 * will read: a later candidate it never reaches must not decide whether it
 * publishes.
 */
function reportHasSpec(ws: Workspace, candidates: string[], kindDir: string, key: string): boolean {
  for (const name of candidates) {
    const file = path.join(ws.root, 'testing', 'visual', 'report', `${name}.json`);
    if (!fs.existsSync(file)) continue;
    try {
      const report = JSON.parse(fs.readFileSync(file, 'utf-8')) as Record<string, Record<string, unknown> | undefined>;
      return Boolean(report[kindDir]?.[key]);
    } catch {
      // An unreadable report is the diff's problem. Publish nothing from it
      // rather than failing the whole publish over one malformed file.
      return false;
    }
  }
  return false;
}

/**
 * A subcomponent's own name: the leaf of its declared title — libraries title
 * subs with the parent's full path (`DE Action list / Group`), and the nav,
 * the slug, and the page heading all want `Group`. Segments that sanitize to
 * nothing are dropped the way specNavFolder drops them; the raw block name is
 * the fallback.
 */
function subLeafTitle(sub: { name: string; title: string }): string {
  const segments = sub.title.split('/').map((s) => s.trim()).filter((s) => navSlug(s).length > 0);
  return segments.pop() ?? sub.name;
}

/** A unique slug per spec page: the display name's slug, numbered on collision. */
function slugFor(taken: Map<string, string>, specKey: string, displayName: string): string {
  const base = navSlug(displayName) || navSlug(specKey) || specKey.toLowerCase();
  let slug = base;
  for (let n = 2; taken.has(slug) && taken.get(slug) !== specKey; n++) {
    slug = `${base}-${n}`;
    if (n === 2) console.warn(`⚠ two specs slug to "${base}" — "${specKey}" routes as "${slug}".`);
  }
  taken.set(slug, specKey);
  return slug;
}

/**
 * The import line for one spec's emitted props description, or a null stand-in.
 *
 * The export is named for the component, so the page aliases it to a fixed local
 * name and the runtime takes it as an argument. A workspace that has not emitted
 * React has no contract to read, and the panel falls back to the spec alone.
 */
function propsMetaImport(
  ws: Workspace,
  /** The emitted component's directory, relative to `react/src/`. */
  componentDir: string,
  /** The prefix the emitter named the exports with — a subcomponent's carries its parent's. */
  prefix: string,
  pageDir: string,
): string {
  const contractFile = path.join(ws.root, 'react', 'src', componentDir, 'contract.ts');
  if (!ws.hasReact || !fs.existsSync(contractFile)) return 'const propsMeta: any = null;';
  const rel = path.relative(pageDir, contractFile).replace(/\\/g, '/').replace(/\.ts$/, '');
  return `import { ${prefix}PropsMeta as propsMeta } from '${rel}';`;
}

/**
 * Which of `guidelines.yaml` and `supplemental.yaml` one spec folder carries.
 * Most specs carry neither, so their tabs are published per spec rather than as
 * a fixed pair of placeholders.
 */
function authoredDocs(folder: string): Set<AuthoredKind> {
  return new Set(authoredFilesIn({ dir: folder, label: '' }).map((found) => found.kind));
}

/**
 * One file per view, per spec: the Overview page (components only — the spec
 * resolver needs the variants document), and the Visual Test Cases page where
 * the React fidelity report holds results for the spec.
 */
function viewPages(ws: Workspace): BuiltFile[] {
  const testingTemplate = readTemplate('pages/ComponentTesting.tsx.tpl');
  const overviewTemplate = readTemplate('pages/ComponentOverview.tsx.tpl');
  const storiesTemplate = readTemplate('pages/ComponentStories.tsx.tpl');
  const specsTemplate = readTemplate('pages/ComponentSpecs.tsx.tpl');
  const files: BuiltFile[] = [];
  const taken = new Map<string, string>();
  // The index page's card per top-level spec: where its page is, which emitted
  // story module previews it, and the default story's export name.
  const cards: Array<Record<string, unknown>> = [];
  const contentDir = path.join(ws.siteDir, 'content', 'components');

  const specs = specFolders(ws);
  // Shared context the Overview pages bake from: resolved token values, the
  // dependency edges, and where each component's own Overview page sits so a
  // dependency chip can deep-link to it.
  const componentSpecs = specs.filter((s) => s.kind === 'component');
  const componentKeys = new Set(componentSpecs.map((s) => s.key));
  // A spec folder of its own is the stronger claim (as the analyzer holds):
  // a block whose derived key names a real component gets no page of its own.
  const subSpecs = componentSpecs.map((s) => ({
    parent: s,
    subs: subcomponentsOf(s.folder, s.key).filter((sub) => !componentKeys.has(sub.key)),
  }));
  const overviewCtx = {
    tokenValues: foundationsTokenValues(ws),
    tokenCatalog: foundationsCatalog(ws),
    layoutInstances: layoutInstanceClasses(ws),
    edges: dependencyEdges(ws),
    graph: dependencyGraph(ws),
    navFolders: new Map([
      // Subcomponents nav inside their parent's folder — `Components/DE Card/
      // Reviews`. Derived from the parent rather than from the subcomponent's
      // own title, because the title only yields that shape when the library
      // separates with a slash: a `{C}.{S}` convention names the subcomponent
      // `Accordion.Item`, which read as a title put every subcomponent at the
      // top level beside real components. Component entries come second so a
      // folder spec's nav always wins.
      ...subSpecs.flatMap(({ parent, subs }) =>
        subs.map((sub) => [sub.key, [parent.navFolder, subLeafTitle(sub)].join('/')] as [string, string])),
      ...componentSpecs.map((s) => [s.key, s.navFolder] as [string, string]),
      // Compositions too: the butterfly rails them on the right as "In
      // compositions", and a composition has a page of its own to reach.
      // `overviewHref` already routes a `Compositions/…` folder.
      ...specs.filter((s) => s.kind === 'composition').map((s) => [s.key, s.navFolder] as [string, string]),
    ]),
  };


  // A spec whose own title nests it under another component — `DS Accordion /
  // Item` — routes and lists under that parent. The slashed title is the
  // library's declared architecture (the same contract specNavFolder reads);
  // nothing is inferred from folder-key spellings. Slugs are assigned in a
  // prepass so a child finds its parent whatever order the folders sort in,
  // and a child whose prefix no spec owns stays flat rather than guessed.
  const segsOf = (s: { navFolder: string }) => s.navFolder.split('/').slice(1);
  const parentSlugByPath = new Map<string, string>();
  const slugByKey = new Map<string, string>();
  for (const spec of specs) {
    const segs = segsOf(spec);
    if (spec.kind === 'component' && segs.length > 1) continue;
    const slug = slugFor(taken, spec.key, specDisplayName(spec.navFolder));
    slugByKey.set(spec.key, slug);
    if (spec.kind === 'component') parentSlugByPath.set(segs.join('/'), slug);
  }
  for (const spec of specs) {
    const segs = segsOf(spec);
    if (!(spec.kind === 'component' && segs.length > 1)) continue;
    if (parentSlugByPath.has(segs.slice(0, -1).join('/'))) continue;
    slugByKey.set(spec.key, slugFor(taken, spec.key, specDisplayName(spec.navFolder)));
  }
  for (const spec of specs) {
    // The kind as the report keys it, and as the specs/ directory names it —
    // plural, where SpecKind is singular.
    const kindDir = spec.kind === 'component' ? 'components' : 'compositions';
    const dir = path.join(spec.kind, spec.key);
    const displayName = specDisplayName(spec.navFolder);
    const segs = segsOf(spec);
    const parentSlug =
      spec.kind === 'component' && segs.length > 1 ? parentSlugByPath.get(segs.slice(0, -1).join('/')) : undefined;
    const leaf = segs[segs.length - 1];
    const childSlug = parentSlug ? navSlug(leaf) : undefined;
    const slug = parentSlug ?? slugByKey.get(spec.key)!;
    const routeBase =
      spec.kind === 'composition'
        ? `compositions/${slug}`
        : parentSlug
          ? `components/${parentSlug}/${childSlug}`
          : `components/${slug}`;
    // How this spec appears in the component list: a child sits indented under
    // its parent by its leaf name; everything else is its own entry.
    const listPlacement = parentSlug
      ? { kind: spec.kind, specKey: spec.key, title: leaf, slug: parentSlug, subSlug: childSlug, parentSlug }
      : { kind: spec.kind, specKey: spec.key, title: displayName, slug };

    // Whether this spec gets a Visual Test Cases page, decided up front: the
    // whole tab row needs the answer before any page bakes it.
    const hasVisualTests = ws.hasReact && reportHasSpec(ws, reportCandidates(), kindDir, spec.key);
    const authored = authoredDocs(spec.folder);

    // The emitted React stories module, imported relative to where each page
    // is published — the Overview artwork and the Stories page both render
    // the real component through it.
    const storiesFile = path.join(ws.root, 'react', 'src', kindDir, toPascalCase(spec.key), 'stories.tsx');
    const hasStories = ws.hasReact && fs.existsSync(storiesFile);
    // Module namespaces enumerate alphabetically, so the page cannot read the
    // source order off the import — bake it from the file, the way the story
    // index does.
    const storyOrder = hasStories
      ? [...fs.readFileSync(storiesFile, 'utf-8').matchAll(/^export const (\w+): Story\b/gm)].map((m) => m[1])
      : [];
    const pageDir = path.join(ws.siteDir, 'content', 'components', dir);
    const reactImport = hasStories
      ? `import * as reactStories from '${path.relative(pageDir, storiesFile).replace(/\\/g, '/').replace(/\.tsx$/, '')}';`
      : 'const reactStories: any = null;';
    const metaImport = propsMetaImport(
      ws, path.join(kindDir, toPascalCase(spec.key)), toPascalCase(spec.key), pageDir,
    );

    const data = buildOverviewData(spec.key, spec.folder, overviewCtx);
    const hasOverview = data !== null && data !== undefined;

    if (!parentSlug) {
      cards.push({
        key: spec.key,
        kind: spec.kind,
        title: displayName,
        // A composition has no Overview page; its card leads where its nav
        // entry does — the Stories view.
        href: hasOverview ? `/${routeBase}/` : hasStories ? `/${routeBase}/stories/` : `/${routeBase}/specs/`,
        importPath: hasStories ? path.relative(contentDir, storiesFile).replace(/\\/g, '/') : null,
        exportName: storyOrder[0] ?? null,
        storyCount: storyOrder.length,
        subCount: spec.kind === 'component' ? (subSpecs.find((s) => s.parent === spec)?.subs.length ?? 0) : 0,
        hasVisualTests,
      });
    }

    // One tab row for every page of this spec, each page marking itself
    // active. The order is the product's: Overview | Guidelines |
    // Supplemental | Stories | Test Cases | Specs.
    // Compositions carry no Stories or Test Cases tab — the Overview stage is
    // the rendered example; the pages still publish at their routes.
    const tabsFor = (active: 'overview' | 'stories' | 'visual-tests' | 'specs'): string =>
      JSON.stringify([
        ...(hasOverview ? [{ label: 'Overview', href: `/${routeBase}/`, active: active === 'overview' }] : []),
        ...(authored.has('guidelines') ? [{ label: 'Guidelines', disabled: true }] : []),
        ...(authored.has('supplemental') ? [{ label: 'Supplemental', disabled: true }] : []),
        ...(hasStories && spec.kind !== 'composition'
          ? [{ label: 'Stories', href: `/${routeBase}/stories/`, active: active === 'stories' }]
          : []),
        ...(hasVisualTests && spec.kind !== 'composition'
          ? [{ label: 'Test Cases', href: `/${routeBase}/visual-tests/`, active: active === 'visual-tests' }]
          : []),
        { label: 'Specs', href: `/${routeBase}/specs/`, active: active === 'specs' },
      ]);

    if (data) {
      files.push({
        path: path.join(dir, 'Overview.tsx'),
        content: renderTemplate(overviewTemplate, {
          PAGE_HEADING: JSON.stringify(displayName),
          OVERVIEW_DATA: JSON.stringify(data),
          REACT_STORIES_IMPORT: reactImport,
          PROPS_META_IMPORT: metaImport,
          RUNTIME_IMPORT: "import { makeOverviewPage } from '../../overviewRuntime';\nimport GLYPHS from '../../glyphs.json';",
          TABS: tabsFor('overview'),
          OPTIONS: JSON.stringify({ composition: spec.kind === 'composition' }),
        }),
        route: {
          urlPath: routeBase,
          title: displayName,
          component: { ...listPlacement, view: 'overview' as const },
        },
      });
    }

    if (spec.kind === 'component') {
      // One Overview per subcomponent block, routed inside the component's own
      // path, built from the parent's api/variants documents. Their documents
      // and stories are the parent's, so their tab row carries no other pages.
      for (const sub of subSpecs.find((s) => s.parent === spec)?.subs ?? []) {
        const subData = buildSubcomponentOverviewData(sub, overviewCtx);
        if (!subData) continue;
        const subNav = overviewCtx.navFolders.get(sub.key)!;
        const subDirName = toPascalCase(sub.name);
        // The sub's declared title drives the slug and the nav label, so the
        // formatted name appears everywhere; it falls back to the raw name.
        const subSlug = navSlug(subLeafTitle(sub));
        const subStories = path.join(ws.root, 'react', 'src', 'components', toPascalCase(spec.key), subDirName, 'stories.tsx');
        const subPageDir = path.join(ws.siteDir, 'content', 'components', dir, subDirName);
        const subReactImport = fs.existsSync(subStories)
          ? `import * as reactStories from '${path.relative(subPageDir, subStories).replace(/\\/g, '/').replace(/\.tsx$/, '')}';`
          : 'const reactStories: any = null;';
        files.push({
          path: path.join(dir, subDirName, 'Overview.tsx'),
          content: renderTemplate(overviewTemplate, {
            PAGE_HEADING: JSON.stringify(specDisplayName(subNav)),
            OVERVIEW_DATA: JSON.stringify(subData),
            REACT_STORIES_IMPORT: subReactImport,
            // A subcomponent block is emitted as its own directory under the
            // parent's, so it has a contract of its own to describe.
            PROPS_META_IMPORT: propsMetaImport(
              ws,
              path.join(kindDir, toPascalCase(spec.key), subDirName),
              `${toPascalCase(spec.key)}${subDirName}`,
              subPageDir,
            ),
            RUNTIME_IMPORT: "import { makeOverviewPage } from '../../../overviewRuntime';\nimport GLYPHS from '../../../glyphs.json';",
            TABS: JSON.stringify([
              { label: 'Overview', active: true },
              // The parent's documents, as the comment above says — a
              // subcomponent has no folder of its own to carry them.
              ...(authored.has('guidelines') ? [{ label: 'Guidelines', disabled: true }] : []),
              ...(authored.has('supplemental') ? [{ label: 'Supplemental', disabled: true }] : []),
            ]),
            OPTIONS: '{}',
          }),
          route: {
            urlPath: `${routeBase}/${subSlug}`,
            title: specDisplayName(subNav),
            component: {
              kind: spec.kind,
              specKey: sub.key,
              title: subLeafTitle(sub),
              slug,
              subSlug,
              parentSlug: slug,
              view: 'overview',
            },
          },
        });
      }
    }

    // Stories — the emitted React stories, rendered in the module's own
    // export order, the order the old per-platform docs page read them in.
    if (hasStories) {
      files.push({
        path: path.join(dir, 'Stories.tsx'),
        content: renderTemplate(storiesTemplate, {
          PAGE_HEADING: JSON.stringify(displayName),
          REACT_STORIES_IMPORT: reactImport,
          STORY_ORDER: JSON.stringify(storyOrder),
          TABS: tabsFor('stories'),
        }),
        route: {
          urlPath: `${routeBase}/stories`,
          title: `${displayName} – Stories`,
          component: { ...listPlacement, view: 'stories' as const },
        },
      });
    }

    // Visual Test Cases — React fidelity, published only when this spec has
    // results to show.
    if (hasVisualTests) {
      files.push({
        path: path.join(dir, 'VisualTests.tsx'),
        content: renderTemplate(testingTemplate, {
          PAGE_HEADING: JSON.stringify(displayName),
          TABS: tabsFor('visual-tests'),
          KIND: kindDir,
          SLUG: spec.key,
          REPORT_CANDIDATES: JSON.stringify(reportCandidates()),
          BASELINE_LABEL: 'Figma exports',
          DIFF_FLAG: ' --target react',
        }),
        route: {
          urlPath: `${routeBase}/visual-tests`,
          title: `${displayName} – Visual Test Cases`,
          component: { ...listPlacement, view: 'visual-tests' as const },
        },
      });
    }

    // Specs — the authored documents themselves (api, variants, examples),
    // read live from the /specs mount so an edit shows on reload.
    files.push({
      path: path.join(dir, 'Specs.tsx'),
      content: renderTemplate(specsTemplate, {
        PAGE_HEADING: JSON.stringify(displayName),
        TABS: tabsFor('specs'),
        KIND_DIR: kindDir,
        FOLDER: path.basename(spec.folder),
      }),
      route: {
        urlPath: `${routeBase}/specs`,
        title: `${displayName} – Specs`,
        component: { ...listPlacement, view: 'specs' as const },
      },
    });
  }

  // The section homes: card directories, every top-level spec previewing its
  // own default story — components and compositions each on their own page.
  const componentCards = cards.filter((c) => c.kind === 'component');
  const compositionCards = cards.filter((c) => c.kind === 'composition');
  files.push({
    path: 'ComponentsIndex.tsx',
    content: renderTemplate(readTemplate('pages/ComponentsIndex.tsx.tpl'), {
      ENTRIES: JSON.stringify(componentCards),
    }),
    route: { urlPath: 'components', title: 'Components' },
  });
  if (compositionCards.length) {
    files.push({
      path: 'CompositionsIndex.tsx',
      content: renderTemplate(readTemplate('pages/CompositionsIndex.tsx.tpl'), {
        ENTRIES: JSON.stringify(compositionCards),
      }),
      route: { urlPath: 'compositions', title: 'Compositions' },
    });
  }
  return files;
}

export const components: Concern = {
  name: 'components',

  // modes.json and compositions.json must always exist: the scaffolded shell
  // imports them at build time, before a workspace has modes or compositions.
  detect(): boolean {
    return true;
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    return [
      {
        path: 'modes.json',
        content: JSON.stringify(modesManifest(ws), null, 2) + '\n',
      },
      // The workspace token catalogue, published once and imported by every
      // Overview page — baking it per page multiplied ~130KB across the
      // catalogue and made every publish rewrite megabytes.
      { path: 'tokenCatalog.json', content: JSON.stringify(foundationsCatalog(ws)) + '\n' },
      // The Overview runtime, likewise: ~100KB of page code published once,
      // so a template change rewrites one module instead of every page.
      { path: 'overviewRuntime.tsx', content: readTemplate('pages/OverviewRuntime.tsx.tpl') },
      // The shared page-component library (one file per component, script +
      // css + contract). Published here because this concern always detects,
      // so `lib/` exists for every consumer; analysis pages import it as
      // `../components/lib/…`.
      ...LIB_FILES.map((f) => ({ path: `lib/${f}`, content: readTemplate(`lib/${f}.tpl`) })),
      // The workspace glyph roster, for the props panel's icon autocomplete.
      { path: 'glyphs.json', content: JSON.stringify(glyphRoster(ws)) + '\n' },
      // Always written, empty list included: a consumer importing it at build
      // time must resolve before the workspace has a composition.
      { path: 'compositions.json', content: JSON.stringify(deriveCompositions(ws), null, 2) + '\n' },
      ...viewPages(ws),
    ];
  },
};
