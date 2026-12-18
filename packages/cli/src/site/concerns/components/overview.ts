// Data for a component's Overview page (POC): the spec's anatomy, props and
// variant deltas normalized into one JSON document the page's resolver
// consumes, plus resolved token values and the component's direct dependency
// edges for the Dependency graph section.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Workspace } from '../../../config/workspace.js';
import { resolveSpecsLayout } from '../../../utilities/specsLayout.js';

type Dict = Record<string, unknown>;

const isToken = (v: unknown): v is { $token: string } =>
  Boolean(v && typeof v === 'object' && '$token' in (v as Dict));
const isBinding = (v: unknown): v is { $binding: string } =>
  Boolean(v && typeof v === 'object' && '$binding' in (v as Dict));

function normalizeValue(v: unknown): unknown {
  if (isToken(v)) {
    const type = (v as Dict).$type;
    return typeof type === 'string' ? { $token: v.$token, $type: type } : { $token: v.$token };
  }
  if (isBinding(v)) return { $binding: String(v.$binding).replace('#/props/', '') };
  return v;
}

/** CSS box-shadow text from a styles `effects` block, or null when none shows. */
function effectsToShadow(effects: unknown): string | null {
  const shadows = (effects as { shadows?: Dict[] } | null)?.shadows;
  if (!Array.isArray(shadows)) return null;
  const parts = shadows
    .filter((s) => s.visible !== false)
    .map(
      (s) =>
        `${s.inset ? 'inset ' : ''}${Number(s.offsetX) || 0}px ${Number(s.offsetY) || 0}px ` +
        `${Number(s.blur) || 0}px ${Number(s.spread) || 0}px ${typeof s.color === 'string' ? s.color : '#0003'}`
    );
  return parts.length ? parts.join(', ') : null;
}

/** Flatten one element's styles+content into the flat key map the page consumes. */
function normalizeElement(el: Dict): Dict {
  const out: Dict = {};
  for (const [k, v] of Object.entries((el.styles as Dict) ?? {})) {
    if (k === 'padding' && v && typeof v === 'object' && !isToken(v)) {
      const pad = v as Dict;
      for (const [side, cap] of [['top', 'Top'], ['bottom', 'Bottom'], ['start', 'Start'], ['end', 'End']] as const)
        if (pad[side] !== undefined) out['padding' + cap] = normalizeValue(pad[side]);
      continue;
    }
    if (k === 'effects') {
      out.shadow = effectsToShadow(v);
      continue;
    }
    out[k] = normalizeValue(v);
  }
  if (el.content !== undefined) out.content = normalizeValue(el.content);
  return out;
}

function collectTokens(node: unknown, into: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (isToken(node)) {
    into.add(node.$token);
    return;
  }
  for (const v of Object.values(node as Dict)) collectTokens(v, into);
}

/**
 * api.yaml props to the page's control model.
 *
 * `nullable` travels because a cleared text control has to produce null rather
 * than `""` — an element gated on "not null" otherwise stays mounted and renders
 * empty instead of disappearing, which is the rule the emitted story applies in
 * its own `assembleArgs`.
 */
function normalizeProps(apiProps: Dict = {}): Dict {
  const out: Dict = {};
  for (const [name, raw] of Object.entries(apiProps)) {
    const def = (raw ?? {}) as Dict;
    const type = String(def.type ?? 'string').toLowerCase();
    const options = Array.isArray(def.enum) ? def.enum.map(String) : undefined;
    // ADR-065's per-type default for an absent `nullable`: an open value set
    // accepts null, a closed one already enumerates everything it accepts.
    const nullable = typeof def.nullable === 'boolean'
      ? def.nullable
      : !options?.length && type !== 'boolean';
    if (options?.length) {
      out[name] = { type: 'enum', options, default: String(def.default ?? options[0]), nullable };
    } else if (type === 'boolean') {
      out[name] = { type: 'boolean', default: Boolean(def.default), nullable };
    } else if (type === 'number') {
      out[name] = { type: 'number', default: typeof def.default === 'number' ? def.default : 0, nullable };
    } else if (['slot', 'instance', 'image'].includes(type)) {
      out[name] = { type, default: null, nullable };
    } else {
      const example = Array.isArray(def.examples) ? String(def.examples[0] ?? '') : '';
      out[name] = { type: 'string', default: String(def.default ?? example.replace(/^\{|\}$/g, '')), nullable };
    }
  }
  return out;
}

/**
 * The Figma properties a spec records but no platform receives.
 *
 * A library that gates an element's visibility with its own boolean carries that
 * boolean in `$extensions['com.figma'].visibilityProp`, and the generator folds
 * it into the gated prop's nullability — so the React contract has one prop
 * where Figma has two. The panel says so rather than leaving the second one
 * unaccounted for.
 *
 * Read here rather than in the emitters, which never read `com.figma` at all.
 * The key is untyped passthrough on `FigmaPropExtension`, which is what
 * `$extensions` is for; a missing or oddly-typed value is simply no entry.
 */
function figmaOnlyProps(apiProps: Dict = {}): Array<Dict> {
  const rows: Array<Dict> = [];
  for (const [name, raw] of Object.entries(apiProps)) {
    const figma = (((raw ?? {}) as Dict).$extensions as Dict | undefined)?.['com.figma'] as Dict | undefined;
    const gate = figma?.visibilityProp;
    if (typeof gate !== 'string' || !gate) continue;
    rows.push({ name: gate, relatedProp: name });
  }
  return rows;
}

/** Token name → resolved default value, from the foundations analysis parts. */
export function foundationsTokenValues(ws: Workspace): Map<string, unknown> {
  const values = new Map<string, unknown>();
  for (const list of Object.values(foundationsCatalog(ws)))
    for (const t of list as Array<{ name: string; value?: unknown }>)
      if (t.value !== undefined) values.set(t.name, t.value);
  return values;
}

/**
 * The workspace's tokens grouped by $type — `{ color: [{name, value}], … }` —
 * for the styling pane's token picker. Every token appears whether or not the
 * analysis resolved a value for it.
 */
export function foundationsCatalog(ws: Workspace): Dict {
  const catalog: Record<string, Array<{ name: string; value?: unknown }>> = {};
  const dir = path.join(resolveSpecsLayout(ws.specsDir).analysisDir(), 'foundations');
  if (!fs.existsSync(dir)) return catalog;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue;
    try {
      const doc = yaml.parse(fs.readFileSync(path.join(dir, file), 'utf-8')) as { $type?: string; tokens?: Dict[] };
      for (const t of doc?.tokens ?? []) {
        if (typeof t.$token !== 'string') continue;
        const type = typeof t.$type === 'string' ? t.$type : doc.$type;
        if (!type) continue;
        (catalog[type] ??= []).push(
          t.defaultValue !== undefined ? { name: t.$token, value: t.defaultValue } : { name: t.$token }
        );
      }
    } catch {
      // A foundations part that does not parse costs that type's tokens, not the page.
    }
  }
  for (const list of Object.values(catalog)) list.sort((a, b) => a.name.localeCompare(b.name));
  return catalog;
}

/** One component's ties, mirroring dependencies.byComponent.yaml's shape. */
export interface DependencyEntry {
  uses: string[];
  usesIndirect: Record<string, number>;
  usesContract: string[];
  usedBy: string[];
  usedByIndirect: Record<string, number>;
  usedByContract: string[];
}

/** Component key → its dependency ties, from the dependencies analysis. */
export function dependencyEdges(ws: Workspace): Map<string, DependencyEntry> {
  const edges = new Map<string, DependencyEntry>();
  const file = path.join(resolveSpecsLayout(ws.specsDir).analysisDir(), 'dependencies.byComponent.yaml');
  if (!fs.existsSync(file)) return edges;
  const list = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
  const map = (v: unknown): Record<string, number> =>
    v && typeof v === 'object' ? (v as Record<string, number>) : {};
  try {
    const doc = yaml.parse(fs.readFileSync(file, 'utf-8')) as Record<string, Dict>;
    for (const [key, entry] of Object.entries(doc ?? {})) {
      edges.set(key, {
        uses: list(entry.directDependencies),
        usesIndirect: map(entry.transitiveDependencies),
        usesContract: list(entry.contractDependencies),
        usedBy: list(entry.directDependents),
        usedByIndirect: map(entry.transitiveDependents),
        usedByContract: list(entry.contractDependents),
      });
    }
  } catch {
    // No edges beats no page.
  }
  return edges;
}

/** The dependency graph document, as the Dependencies report reads it. */
export interface GraphDoc {
  summary?: { roots?: string[]; leaves?: string[]; isolated?: string[] };
  nodes?: Record<string, Dict>;
  edges?: Array<Dict & { from: string; to: string }>;
}

export function dependencyGraph(ws: Workspace): GraphDoc | null {
  const file = path.join(resolveSpecsLayout(ws.specsDir).analysisDir(), 'dependencies.graph.yaml');
  if (!fs.existsSync(file)) return null;
  try {
    return yaml.parse(fs.readFileSync(file, 'utf-8')) as GraphDoc;
  } catch {
    return null;
  }
}

export interface OverviewContext {
  tokenValues: Map<string, unknown>;
  tokenCatalog: Dict;
  layoutInstances: string[];
  edges: Map<string, DependencyEntry>;
  graph: GraphDoc | null;
  /** Component key → the nav folder its Overview page sits in, for cross-links. */
  navFolders: Map<string, string>;
}

/**
 * The focus-scoped slice of the dependency graph one Overview page bakes: the
 * focused node, every edge touching it, its neighbours' identities, and where
 * each neighbour's own Overview page sits — exactly what the Dependencies
 * report's butterfly shows for this component, minus the rest of the library.
 */
function butterflySlice(key: string, ctx: OverviewContext): Dict | null {
  const g = ctx.graph;
  if (!g?.nodes?.[key]) return null;
  const edges = (g.edges ?? []).filter((e) => e.from === key || e.to === key);
  const names = new Set<string>([key]);
  // A subcomponent's page shows its parent even though no edge ties them.
  const own = g.nodes[key] as Dict;
  if (typeof own.subcomponentOf === 'string') names.add(own.subcomponentOf);
  for (const e of edges) {
    names.add(e.from);
    names.add(e.to);
  }
  // Parts grouping reads subcomponentOf off the neighbour — include any node
  // that names the focus as its parent even when no direct edge ties them.
  for (const [name, node] of Object.entries(g.nodes)) {
    if ((node as Dict).subcomponentOf === key) names.add(name);
  }
  const nodes: Dict = {};
  const navs: Dict = {};
  for (const name of names) {
    const n = (g.nodes[name] ?? {}) as Dict;
    nodes[name] = { kind: n.kind ?? 'foreign', subcomponentOf: n.subcomponentOf, external: n.external ?? false };
    navs[name] = ctx.navFolders.get(name) ?? null;
  }
  const s = g.summary ?? {};
  const role = s.isolated?.includes(key) ? 'Isolated' : s.roots?.includes(key) ? 'Root' : s.leaves?.includes(key) ? 'Leaf' : null;
  const dep = ctx.edges.get(key);
  return {
    focus: key,
    role,
    nodes,
    edges,
    navs,
    transitiveDependencies: dep?.usesIndirect ?? {},
    transitiveDependents: dep?.usedByIndirect ?? {},
  };
}

/**
 * The first slot-content example for each slot prop, from examples.yaml —
 * what the emitted default story fills the slot with. Normalized to the same
 * shape the page's renderer walks: anatomy (with a display label per
 * instance), flat element styles, and the layout tree.
 *
 * POC note: container styles merge `$extensions.com.figma.styles`, which the
 * emitters are forbidden to read — the contract states instance
 * propConfigurations whose meaning lives in the instanced component, and this
 * preview has no cross-component resolution to decode them.
 */
function slotExamples(folder: string, apiProps: Dict): Dict {
  const file = ['yaml', 'yml'].map((ext) => path.join(folder, `examples.${ext}`)).find((f) => fs.existsSync(f));
  if (!file) return {};
  let doc: Dict;
  try {
    doc = yaml.parse(fs.readFileSync(file, 'utf-8')) as Dict;
  } catch {
    return {};
  }
  const byExample = (doc.slotContentExamples ?? {}) as Record<string, Dict>;
  const out: Dict = {};
  for (const [name, def] of Object.entries(apiProps)) {
    if (String((def as Dict)?.type ?? '').toLowerCase() !== 'slot') continue;
    const key = Object.keys(byExample).find((k) => k.endsWith(`__${name}`) && k.split('__').length === 2);
    if (!key) continue;
    const ex = byExample[key];
    const anatomy: Dict = {};
    for (const [el, raw] of Object.entries((ex.anatomy as Dict) ?? {})) {
      const a = raw as Dict;
      const figmaName = ((a.$extensions as Dict)?.['com.figma'] as Dict)?.name;
      anatomy[el] = { type: a.type ?? 'container', instanceOf: a.instanceOf, label: figmaName ?? a.instanceOf ?? el };
    }
    const elements: Dict = {};
    for (const [el, raw] of Object.entries((ex.elements as Dict) ?? {})) {
      const body = raw as Dict;
      const figmaStyles = (((body.$extensions as Dict)?.['com.figma'] as Dict)?.styles as Dict) ?? {};
      elements[el] = normalizeElement({ styles: { ...(body.styles as Dict), ...figmaStyles } });
    }
    out[name] = { example: key, anatomy, elements, layout: ex.layout ?? [] };
  }
  return out;
}

/** One `subcomponents:` block entry, read off the parent's spec documents. */
export interface SubcomponentSpec {
  /** Graph key — the parent key with the capitalized block name appended. */
  key: string;
  /** Block name as the spec declares it, e.g. `reviews`. */
  name: string;
  title: string;
  api: Dict;
  variants: Dict | null;
}

export function subcomponentsOf(folder: string, parentKey: string): SubcomponentSpec[] {
  const read = (concern: string): Dict | null => {
    for (const ext of ['yaml', 'yml']) {
      const file = path.join(folder, `${concern}.${ext}`);
      if (!fs.existsSync(file)) continue;
      try {
        return yaml.parse(fs.readFileSync(file, 'utf-8')) as Dict;
      } catch {
        return null;
      }
    }
    return null;
  };
  const api = read('api');
  const variantsDoc = read('variants');
  const out: SubcomponentSpec[] = [];
  for (const [name, raw] of Object.entries((api?.subcomponents as Dict) ?? {})) {
    const entry = (raw ?? {}) as Dict;
    out.push({
      key: parentKey + name.charAt(0).toUpperCase() + name.slice(1),
      name,
      title: typeof entry.title === 'string' ? entry.title : name,
      api: entry,
      variants: ((variantsDoc?.subcomponents as Dict)?.[name] as Dict) ?? null,
    });
  }
  return out;
}

/**
 * The emitted CSS class names of the workspace's layout-transparent components:
 * the targets the promotion map sends `container` primitives to. Inside a
 * filled slot, the spacing overlay recurses through these and stops at every
 * other instance root.
 */
export function layoutInstanceClasses(ws: Workspace): string[] {
  const file = path.join(ws.root, 'config', 'conventions', 'figma.primitives.yaml');
  if (!fs.existsSync(file)) return [];
  try {
    const doc = yaml.parse(fs.readFileSync(file, 'utf-8')) as Record<string, Dict>;
    return Object.entries(doc ?? {})
      .filter(([, entry]) => (entry as Dict)?.elementType === 'container')
      .map(([name]) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase());
  } catch {
    return [];
  }
}

/** The workspace's glyph roster from the foundations analysis, for the props panel's icon autocomplete. */
export function glyphRoster(ws: Workspace): Array<{ key: string; name: string }> {
  const file = path.join(resolveSpecsLayout(ws.specsDir).analysisDir(), 'foundations', 'icons.yaml');
  if (!fs.existsSync(file)) return [];
  try {
    const doc = yaml.parse(fs.readFileSync(file, 'utf-8')) as { icons?: Array<{ name?: string; key?: string }> };
    return (doc?.icons ?? [])
      .filter((i) => typeof i?.key === 'string')
      .map((i) => ({ key: i.key as string, name: typeof i.name === 'string' ? i.name : (i.key as string) }));
  } catch {
    return [];
  }
}

/** Props that feed a glyph element's content — the ones whose value is a glyph key. */
function glyphProps(anatomy: Dict, elementsDefault: Dict, variants: Dict[]): string[] {
  const out = new Set<string>();
  const scan = (elements: Dict) => {
    for (const [el, styles] of Object.entries(elements ?? {})) {
      if (((anatomy[el] as Dict) ?? {}).type !== 'glyph') continue;
      const content = (styles as Dict)?.content as Dict | undefined;
      if (content && typeof content.$binding === 'string') out.add(content.$binding);
    }
  };
  scan(elementsDefault);
  for (const v of variants) scan((v.elements as Dict) ?? {});
  return [...out].sort((a, b) => a.localeCompare(b));
}

/** The component's styling.yaml token-usage document, as the Styling report reads it. */
function stylingUsage(folder: string): Dict | null {
  const file = ['yaml', 'yml'].map((ext) => path.join(folder, `styling.${ext}`)).find((f) => fs.existsSync(f));
  if (!file) return null;
  try {
    const doc = yaml.parse(fs.readFileSync(file, 'utf-8')) as Record<string, Dict>;
    const body = Object.values(doc ?? {}).find((v) => v && typeof v === 'object') as Dict | undefined;
    if (!body) return null;
    return {
      variables: body.variables ?? [],
      colorStyles: body.colorStyles ?? [],
      textStyles: body.textStyles ?? [],
      effectStyles: body.effectStyles ?? [],
    };
  } catch {
    return null;
  }
}

/** Nav folders for the components an anatomy's instance elements point at, for parenthetical links. */
/**
 * One anatomy map with every `instanceOf` reduced to the name to show.
 *
 * `instanceOf` is a component name or a pointer at a subcomponent of this same
 * spec (`{ $ref: '#/subcomponents/control' }`). The page prints it as text, so a
 * pointer arriving unresolved rendered as `[object Object]`. The last pointer
 * segment is the subcomponent's key, which is what the tree should name.
 */
function resolveInstanceRefs(anatomy: Dict = {}): Dict {
  const out: Dict = {};
  for (const [key, raw] of Object.entries(anatomy)) {
    const el = (raw ?? {}) as Dict;
    const target = el.instanceOf;
    if (target && typeof target === 'object' && typeof (target as Dict).$ref === 'string') {
      const pointer = String((target as Dict).$ref);
      out[key] = { ...el, instanceOf: pointer.slice(pointer.lastIndexOf('/') + 1) };
      continue;
    }
    out[key] = el;
  }
  return out;
}

function anatomyNavs(anatomy: Dict, ctx: OverviewContext): Dict {
  const out: Dict = {};
  for (const raw of Object.values(anatomy)) {
    const target = (raw as Dict)?.instanceOf;
    if (typeof target === 'string' && ctx.navFolders.has(target)) out[target] = ctx.navFolders.get(target);
  }
  return out;
}

/** The baked Overview document for one subcomponent, or null when its block lacks variants. */
export function buildSubcomponentOverviewData(sub: SubcomponentSpec, ctx: OverviewContext): Dict | null {
  const variantsDoc = sub.variants as { default?: Dict; variants?: Dict[] } | null;
  if (!variantsDoc?.default) return null;

  const elementsDefault: Dict = {};
  for (const [el, body] of Object.entries((variantsDoc.default.elements as Dict) ?? {}))
    elementsDefault[el] = normalizeElement((body ?? {}) as Dict);
  const variants = (variantsDoc.variants ?? []).map((v) => {
    const elements: Dict = {};
    for (const [el, body] of Object.entries((v.elements as Dict) ?? {}))
      elements[el] = normalizeElement((body ?? {}) as Dict);
    const out: Dict = { configuration: v.configuration ?? {}, elements };
    if (v.layout) out.layout = v.layout;
    return out;
  });

  const used = new Set<string>();
  collectTokens(elementsDefault, used);
  collectTokens(variants, used);
  const tokens: Dict = {};
  for (const t of used) if (ctx.tokenValues.has(t)) tokens[t] = ctx.tokenValues.get(t);

  return {
    name: sub.key,
    title: sub.title,
    anatomy: resolveInstanceRefs((sub.api.anatomy as Dict) ?? {}),
    anatomyNavs: anatomyNavs((sub.api.anatomy as Dict) ?? {}, ctx),
    glyphProps: glyphProps((sub.api.anatomy as Dict) ?? {}, elementsDefault, variants),
    props: normalizeProps((sub.api.props as Dict) ?? {}),
    figmaOnly: figmaOnlyProps((sub.api.props as Dict) ?? {}),
    invalid: [],
    layoutDefault: variantsDoc.default.layout ?? [],
    elementsDefault,
    variants,
    slotExamples: {},
    styling: null,
    layoutInstances: ctx.layoutInstances,
    tokens,
    graph: butterflySlice(sub.key, ctx),
  };
}

/** The baked JSON document one component's Overview page consumes, or null when the spec lacks variants. */
export function buildOverviewData(
  key: string,
  folder: string,
  ctx: OverviewContext
): Dict | null {
  const read = (concern: string): Dict | null => {
    for (const ext of ['yaml', 'yml']) {
      const file = path.join(folder, `${concern}.${ext}`);
      if (!fs.existsSync(file)) continue;
      try {
        return yaml.parse(fs.readFileSync(file, 'utf-8')) as Dict;
      } catch {
        return null;
      }
    }
    return null;
  };
  const api = read('api');
  let variantsDoc = read('variants') as { default?: Dict; variants?: Dict[] } | null;
  // A composition's variants document is flat — one configuration, top-level
  // layout and elements, no `default` wrapper — so lift it into one.
  if (variantsDoc && !variantsDoc.default && (variantsDoc as Dict).elements) {
    const flat = variantsDoc as Dict;
    variantsDoc = { default: { layout: flat.layout, elements: flat.elements }, variants: [] };
  }
  if (!api || !variantsDoc?.default) return null;

  const elementsDefault: Dict = {};
  for (const [el, body] of Object.entries((variantsDoc.default.elements as Dict) ?? {}))
    elementsDefault[el] = normalizeElement((body ?? {}) as Dict);

  const variants = (variantsDoc.variants ?? []).map((v) => {
    const elements: Dict = {};
    for (const [el, body] of Object.entries((v.elements as Dict) ?? {}))
      elements[el] = normalizeElement((body ?? {}) as Dict);
    const out: Dict = { configuration: v.configuration ?? {}, elements };
    if (v.layout) out.layout = v.layout;
    return out;
  });

  const examples = slotExamples(folder, (api.props as Dict) ?? {});

  const used = new Set<string>();
  collectTokens(elementsDefault, used);
  collectTokens(variants, used);
  collectTokens(examples, used);
  // The Styling section's swatches read this same map, so every token the
  // styling document names gets its value too — styles included, now that the
  // foundations analysis resolves them.
  const styling = stylingUsage(folder);
  for (const list of Object.values(styling ?? {}))
    for (const e of (list as Dict[]) ?? [])
      if (typeof e?.name === 'string') used.add(e.name);
  const tokens: Dict = {};
  for (const t of used) if (ctx.tokenValues.has(t)) tokens[t] = ctx.tokenValues.get(t);

  return {
    name: key,
    title: typeof api.title === 'string' ? api.title : key,
    anatomy: resolveInstanceRefs(api.anatomy as Dict),
    anatomyNavs: anatomyNavs((api.anatomy as Dict) ?? {}, ctx),
    glyphProps: glyphProps((api.anatomy as Dict) ?? {}, elementsDefault, variants),
    props: normalizeProps(api.props as Dict),
    figmaOnly: figmaOnlyProps(api.props as Dict),
    invalid: api.invalidPropCombinations ?? [],
    layoutDefault: variantsDoc.default.layout ?? [],
    elementsDefault,
    variants,
    slotExamples: examples,
    styling,
    layoutInstances: ctx.layoutInstances,
    tokens,
    graph: butterflySlice(key, ctx),
  };
}
