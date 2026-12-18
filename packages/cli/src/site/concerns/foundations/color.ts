// Colour foundations: the variables payload plus fill styles, resolved at
// publish time (specs#609). Everything the page shows is in colors.json;
// the page is a view of it.
import { kebabizePath } from '../../../transforms/css/values/tokens.js';

interface Rgba { r: number; g: number; b: number; a: number }
type VarValue = Rgba | { type: 'VARIABLE_ALIAS'; id: string };

interface PayloadCollection {
  id: string;
  name: string;
  defaultModeId: string;
  modes: Array<{ modeId: string; name: string }>;
  /** True for a collection imported from a subscribed library rather than defined in this file. */
  remote?: boolean;
}

interface PayloadVariable {
  id: string;
  name: string;
  description?: string;
  resolvedType: string;
  variableCollectionId: string;
  valuesByMode: Record<string, VarValue>;
}

export interface ColorSourceInput {
  alias: string;
  /** Parsed `<alias>.variables.json`, or null when the source has none. */
  variablesPayload: unknown | null;
  /** FILL entries of `<alias>.styles.json` in payload order. */
  fillStyles: Array<{ node_id: string; name: string; description?: string }>;
  /** Style id → sampled `fills` array from a node using the style. */
  sampledFills: Record<string, unknown[]>;
}

export interface SwatchJson {
  name: string;
  leaf: string;
  value: string | null;
  /** The alias target's name, when the value came through an alias. */
  via: string | null;
  description: string;
  /** Why the swatch has no value; null when it resolved. */
  unresolved: string | null;
  /**
   * The custom property the generated stylesheet declares for this variable,
   * when it does — the page binds swatch backgrounds to it so mode switches
   * restyle them live. Derived with the emitter's own kebabizePath and then
   * verified against the stylesheet's declared properties, never assumed.
   */
  cssProperty: string | null;
}

export interface ColorsJson {
  /** Swatch arrangement per group — a customization, not data (CUSTOMIZATIONS.md). */
  layout: { default: 'stack' | 'row' | 'group'; overrides: Record<string, 'stack' | 'row' | 'group'> };
  sources: Array<{
    source: string;
    collections: Array<{
      name: string;
      modes: string[];
      groups: Array<{ name: string; swatches: SwatchJson[] }>;
    }>;
    styles: Array<{ name: string; value: string | null; description: string; unresolved: string | null; cssProperty: string | null }>;
  }>;
}

function hex({ r, g, b, a }: Rgba): string {
  const c = (n: number) => Math.round(n * 255);
  if (a < 1) return `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${Math.round(a * 100) / 100})`;
  const h = (n: number) => c(n).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Follow alias chains to a literal colour in each variable's own collection's
 * default mode. An unresolvable variable carries the reason, never disappears.
 */
function resolve(
  variable: PayloadVariable,
  variables: Record<string, PayloadVariable>,
  collections: Record<string, PayloadCollection>,
  depth = 0,
): { value: string | null; via: string | null; unresolved: string | null } {
  if (depth > 10) return { value: null, via: null, unresolved: 'alias chain forms a cycle' };
  const collection = collections[variable.variableCollectionId];
  const raw = variable.valuesByMode[collection?.defaultModeId ?? ''];
  if (!raw) return { value: null, via: null, unresolved: 'no value in the collection’s default mode' };
  if (typeof raw === 'object' && 'type' in raw && raw.type === 'VARIABLE_ALIAS') {
    const target = variables[raw.id];
    if (!target) {
      return {
        value: null,
        via: null,
        unresolved: 'alias target is not in this payload — likely a variable in another library file',
      };
    }
    const resolved = resolve(target, variables, collections, depth + 1);
    return resolved.value
      ? { value: resolved.value, via: target.name, unresolved: null }
      : { value: null, via: target.name, unresolved: resolved.unresolved };
  }
  return { value: hex(raw as Rgba), via: null, unresolved: null };
}

/** A sampled `fills` array reduced to one displayable value, or a reason. */
function fillValue(fills: unknown[] | undefined): { value: string | null; unresolved: string | null } {
  if (!fills || fills.length === 0) return { value: null, unresolved: 'no node in the file uses this style' };
  const visible = (fills as Array<Record<string, unknown>>).filter((f) => f.visible !== false);
  const solids = visible.filter((f) => f.type === 'SOLID' && f.color);
  if (solids.length === 0 || solids.length !== visible.length) {
    const kinds = [...new Set(visible.map((f) => String(f.type ?? 'unknown').toLowerCase()))];
    return { value: null, unresolved: `not a solid fill (${kinds.join(', ') || 'no visible fills'})` };
  }
  const colors = solids.map((f) => {
    const c = f.color as Rgba;
    const opacity = typeof f.opacity === 'number' ? f.opacity : 1;
    return hex({ r: c.r, g: c.g, b: c.b, a: (c.a ?? 1) * opacity });
  });
  if (colors.length === 1) return { value: colors[0], unresolved: null };
  // A style holding several paints is a stack, and showing one of them reports
  // a colour the style does not paint. Reversed because CSS lists the top
  // layer first (DSPEC-83); each solid is a degenerate gradient because a
  // background layer is an image and a bare colour is not one.
  //
  // Solids only. A gradient paint needs the handle-to-angle conversion the
  // cssvars writer owns, and a second copy of that maths is how the published
  // mapping drifted from the transform before. A style mixing kinds still
  // reports unresolved, and binds to its custom property where one exists —
  // which carries every paint.
  return { value: colors.reverse().map((c) => `linear-gradient(${c} 0 0)`).join(', '), unresolved: null };
}

export type ColorLayout = ColorsJson['layout'];

export interface ColorOptions {
  layout?: Partial<ColorLayout>;
  /** Custom properties the generated stylesheet declares; swatches bind only to members. */
  declaredProperties?: Set<string>;
  /**
   * Which collections the page shows, and in what order: an ordered list of
   * collection names. A name selects every local collection bearing it;
   * absence means every local collection; a name selecting nothing warns by
   * name (ADR-098).
   */
  collections?: string[];
}

/**
 * colors.json. Order everywhere is the payload's declared sequence — the
 * library's own order is the meaningful one (specs#609), so nothing here
 * sorts alphabetically.
 *
 * Layout defaults to `stack` — one colour per row, full name visible. Grouping
 * values into shared rows is a judgment about the library's intent, so it is
 * opt-in via `color.rowGroup` / `color.groupLeaves` in
 * config/conventions/site.yaml (ADR-098).
 *
 * Only a source's **local** collections render — the payload also carries
 * imported copies of subscribed-library collections (`remote: true`), including
 * earlier published versions of this file's own, which read as inexplicable
 * duplicates. `color.collections` — an ordered list of names — narrows and
 * orders what renders.
 */
export function buildColorData(sources: ColorSourceInput[], options?: ColorOptions): ColorsJson | null {
  const layout = options?.layout;
  const selection = options?.collections;
  const out: ColorsJson = {
    layout: { default: layout?.default ?? 'stack', overrides: layout?.overrides ?? {} },
    sources: [],
  };
  const matchedNames = new Set<string>();

  for (const src of sources) {
    const meta = (src.variablesPayload as { meta?: { variableCollections?: Record<string, PayloadCollection>; variables?: Record<string, PayloadVariable> } } | null)?.meta;
    const collections = meta?.variableCollections ?? {};
    const variables = meta?.variables ?? {};

    const collectionsOut: ColorsJson['sources'][number]['collections'] = [];
    const local = Object.values(collections).filter((c) => c.remote !== true);
    let selected: PayloadCollection[];
    if (selection) {
      // List order is display order; a name selects every local collection
      // bearing it, in payload order within the name.
      selected = selection.flatMap((name) => {
        const hits = local.filter((c) => c.name === name);
        if (hits.length) matchedNames.add(name);
        return hits;
      });
    } else {
      selected = local;
    }
    for (const collection of selected) {
      const colors = Object.values(variables).filter(
        (v) => v.resolvedType === 'COLOR' && v.variableCollectionId === collection.id,
      );
      if (colors.length === 0) continue;

      // Groups in first-appearance order of the payload's variable sequence.
      const groups = new Map<string, SwatchJson[]>();
      for (const v of colors) {
        const segments = v.name.split('/');
        const group = segments.length > 1 ? segments[0] : 'Ungrouped';
        const r = resolve(v, variables, collections);
        const list = groups.get(group) ?? [];
        const candidate = `--${kebabizePath(`${collection.name}/${v.name}`)}`;
        list.push({
          name: v.name,
          leaf: segments[segments.length - 1],
          value: r.value,
          via: r.via,
          description: v.description ?? '',
          unresolved: r.unresolved,
          cssProperty: options?.declaredProperties?.has(candidate) ? candidate : null,
        });
        groups.set(group, list);
      }

      collectionsOut.push({
        name: collection.name,
        modes: collection.modes.map((m) => m.name),
        groups: [...groups.entries()].map(([name, swatches]) => ({ name, swatches })),
      });
    }

    const styles = src.fillStyles.flatMap((s) => {
      const r = fillValue(src.sampledFills[s.node_id]);
      // An image fill style is a photo asset, not a colour — on a colour page
      // it can only ever render as an unresolved row, so it is omitted rather
      // than reported.
      if (r.unresolved === 'not a solid fill (image)') return [];
      // The stylesheet's property for this style, where it declares one. The
      // cssvars writer names it from the style's own name, so the candidate is
      // derivable — and it carries every paint, including the gradients this
      // page does not render itself. A swatch bound to it is also theme-aware,
      // which a published-time string can never be.
      const candidate = `--${kebabizePath(s.name)}`;
      const cssProperty = options?.declaredProperties?.has(candidate) ? candidate : null;
      return {
        name: s.name,
        value: r.value,
        description: s.description ?? '',
        unresolved: cssProperty ? null : r.unresolved,
        cssProperty,
      };
    });

    if (collectionsOut.length > 0 || styles.length > 0) {
      out.sources.push({ source: src.alias, collections: collectionsOut, styles });
    }
  }

  for (const name of selection ?? []) {
    if (!matchedNames.has(name)) {
      console.warn(`⚠ conventions/site.yaml color.collections: "${name}" matches no local collection in any source — ignored.`);
    }
  }
  // Layout keys must name something that rendered: a collection, or
  // "Collection/Group" where Group is the FIRST level of the variable names.
  // A key that matches nothing warns by name (ADR-098) — the failure mode
  // this guards is a silent "nothing happened".
  const legalKeys = new Set<string>();
  for (const src of out.sources) {
    for (const c of src.collections) {
      legalKeys.add(c.name);
      for (const g of c.groups) legalKeys.add(`${c.name}/${g.name}`);
    }
  }
  for (const key of Object.keys(out.layout.overrides)) {
    if (!legalKeys.has(key)) {
      console.warn(`⚠ conventions/site.yaml color: layout key "${key}" names no collection or Collection/Group on the page — ignored. Keys are a collection name, or Collection/<first level of the variable names>.`);
    }
  }
  return out.sources.length > 0 ? out : null;
}
