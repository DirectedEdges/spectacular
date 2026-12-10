import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Transformer, TransformerContext, AnalyzerFoundations, AnalyzerSetup } from '../transforms/transformer.js';
import { formatKey, type FormatKeys } from '../utilities/formatKey.js';
import { ANALYSIS_DIR } from '../utilities/specsLayout.js';
import { readStyleDefinitions, fillStyleType } from '../utilities/styleDefinitions.js';

/**
 * The foundations manifest: the workspace's token language, icons, and named
 * styles as an authoring-facing report — a slim `analysis/foundations.yaml`
 * index (summary, collections, file map) over one `analysis/foundations/<type>`
 * file per token type plus `foundations/icons`. The split is the point: a
 * token lookup is a read of that type's own small file, where the former
 * single file had grown large enough that every lookup scanned all of it.
 *
 * Unlike every other analyzer, the input is the *fetched data*, not the
 * catalogue: a workspace with zero specs still has a complete token language,
 * and authoring-from-scratch is exactly the situation that needs it. `run()`
 * is therefore a no-op and everything happens in `finalize`, with workspace
 * facts arriving through `setup()`.
 *
 * Variables and named styles consolidate into per-type `tokens` lists, each
 * entry leading with the exact object an author writes (`{$token, $type}`).
 * Entries carry names only — alias targets by name, platform code-name
 * *presence*, a description when the library wrote one — never resolved
 * values, so the report is safe to publish anywhere the spec itself is.
 */

interface TokenEntry {
  $token: string;
  $type: string;
  /** Whether the name is a variable or a named style. */
  source: 'variable' | 'style';
  /** The variable this one aliases in its default mode, by token path. */
  aliasOf?: string;
  /**
   * The default-mode value, alias chains resolved, colors as hex — carried so a
   * reader can understand what a token is, never to be authored into a spec.
   */
  defaultValue?: string | number | boolean;
  description?: string;
  /** Platforms declaring a code-syntax name for this token — presence, not the names. */
  platformNames?: string[];
}

interface IconEntry {
  /** The raw glyph name as the library spells it. */
  name: string;
  /** The formatted key spelling — what spec `content`, defaults, and examples use. */
  key: string;
}

/** The index document — `analysis/foundations.yaml`. Entries live in the per-type files it maps. */
interface FoundationsIndex {
  /**
   * `tokens` always enumerates the full kind vocabulary — every token type plus
   * `icons` — so a zero is a statement that the library has none of that kind
   * (no file is written for it), and a kind missing from the map altogether
   * means the manifest predates the vocabulary.
   */
  summary: {
    tokens: Record<string, number>;
  };
  /**
   * The theming axes: each variable collection and its mode names. Both authoring
   * sessions to date discovered these by accident in emitted CSS; they are the
   * library's own declarations and belong in its manifest.
   */
  collections: Array<{ collection: string; modes: string[] }>;
  /** Token type (or `icons`) → path relative to the analysis directory. */
  files: Record<string, string>;
}

/** Figma variable resolvedType → the `$type` an authored token reference uses. */
const VARIABLE_TYPES: Record<string, string> = {
  COLOR: 'color',
  FLOAT: 'dimension',
  STRING: 'string',
  BOOLEAN: 'boolean',
};

/**
 * Figma named-style type → `$type`. GRID styles bind to nothing a spec styles,
 * so they are omitted; FILL is absent because what it resolves to depends on
 * the paints it holds, which `fillStyleType` reads.
 */
const STYLE_TYPES: Record<string, string> = {
  TEXT: 'typography',
  // Plural: `effects` is what TokenReference.$type accepts for an effect-style
  // reference. The singular reads naturally and is not in the enum, so a report
  // spelling it that way hands the author a value validation rejects.
  EFFECT: 'effects',
};

/** The section order of the report — fixed, so two runs diff cleanly. */
const TYPE_ORDER = ['color', 'gradient', 'colorStack', 'dimension', 'string', 'boolean', 'typography', 'effects'];

export class FoundationsAnalyzer implements Transformer {
  readonly name = 'foundations';

  private _dataDir?: string;
  private _outputFormat: 'JSON' | 'YAML' = 'JSON';
  private _keys: FormatKeys = 'CAMEL';

  setup(facts: AnalyzerSetup): void {
    this._dataDir = facts.dataDir;
    this._outputFormat = facts.outputFormat;
    this._keys = facts.keys as FormatKeys;
  }

  /** Foundations derive from fetched data, never from specs. */
  async run(_apiYaml: Record<string, unknown>, _context: TransformerContext): Promise<void> {}

  async finalize(outputDir: string, analysisDir?: string, foundations?: AnalyzerFoundations): Promise<void> {
    const tokens = new Map<string, TokenEntry[]>();
    const add = (entry: TokenEntry): void => {
      (tokens.get(entry.$type) ?? tokens.set(entry.$type, []).get(entry.$type)!).push(entry);
    };

    if (foundations) {
      for (const variable of foundations.variables.values()) {
        const $type = VARIABLE_TYPES[variable.resolvedType ?? ''];
        if (!$type) continue;
        const entry: TokenEntry = {
          $token: this.tokenPath(variable, foundations),
          $type,
          source: 'variable',
        };
        const aliasOf = this.aliasTarget(variable, foundations);
        if (aliasOf) entry.aliasOf = aliasOf;
        const defaultValue = this.terminalValue(variable, foundations);
        if (defaultValue !== undefined) entry.defaultValue = defaultValue;
        if (variable.description) entry.description = variable.description;
        const platforms = Object.keys(variable.codeSyntax ?? {});
        if (platforms.length > 0) entry.platformNames = platforms.map(p => p.toLowerCase()).sort();
        add(entry);
      }
    }

    // Named styles: the endpoint data when the library publishes, the fetch
    // cache otherwise — a file's local styles never reach the REST styles
    // endpoint, but the cache records them all.
    // A fill style's type depends on what it holds, so the paints are read
    // once here rather than per style.
    const styleDefs = readStyleDefinitions(this._dataDir);
    for (const style of this.namedStyles(foundations)) {
      const paints = style.id ? styleDefs.fill.get(style.id) : undefined;
      const $type = style.type === 'FILL' ? fillStyleType(paints) : STYLE_TYPES[style.type];
      if (!$type) continue;
      const entry: TokenEntry = { $token: style.name, $type, source: 'style' };
      // A solid color style resolves to its sampled paint's hex, the same
      // answer a variable's defaultValue gives — gradients and stacks keep
      // no single value to state.
      if ($type === 'color') {
        const solid = (paints ?? []).filter((p) => p?.visible !== false)[0];
        if (solid?.type === 'SOLID' && solid.color) {
          const a = (solid.color.a ?? 1) * (solid.opacity ?? 1);
          entry.defaultValue = toHex({ ...solid.color, a });
        }
      }
      if (style.description) entry.description = style.description;
      add(entry);
    }

    const icons = this.icons();

    if (tokens.size === 0 && icons.length === 0) return; // nothing fetched — nothing to report

    const collections = [...(foundations?.collections.values() ?? [])]
      .map(c => ({ collection: c.name, modes: (c.modes ?? []).map(m => m.name) }))
      .sort((a, b) => a.collection.localeCompare(b.collection));

    const byType = new Map(
      TYPE_ORDER.filter(t => tokens.has(t))
        .map(t => [t, dedupe(tokens.get(t)!).sort((a, b) => a.$token.localeCompare(b.$token))]),
    );

    const outDir = analysisDir ?? path.join(outputDir, ANALYSIS_DIR);
    const partsDir = path.join(outDir, 'foundations');
    await fs.ensureDir(outDir);
    // The analyzer owns the whole directory: a type the library no longer has
    // must not survive as a stale file beside the fresh ones.
    await fs.emptyDir(partsDir);
    const ext = this._outputFormat === 'JSON' ? 'json' : 'yaml';
    const serialize = (doc: unknown): string => this._outputFormat === 'JSON'
      ? JSON.stringify(doc, null, 2) + '\n'
      : yaml.stringify(doc, { lineWidth: 120 });

    const files: Record<string, string> = {};
    for (const [type, entries] of byType) {
      files[type] = `foundations/${type}.${ext}`;
      await fs.writeFile(path.join(partsDir, `${type}.${ext}`), serialize({ $type: type, tokens: entries }), 'utf-8');
    }
    if (icons.length > 0) {
      files.icons = `foundations/icons.${ext}`;
      await fs.writeFile(path.join(partsDir, `icons.${ext}`), serialize({ icons }), 'utf-8');
    }

    const index: FoundationsIndex = {
      summary: {
        tokens: {
          ...Object.fromEntries(TYPE_ORDER.map(t => [t, byType.get(t)?.length ?? 0])),
          icons: icons.length,
        },
      },
      collections,
      files,
    };
    await fs.writeFile(path.join(outDir, `foundations.${ext}`), serialize(index), 'utf-8');
  }

  private tokenPath(
    variable: { name: string; variableCollectionId: string },
    foundations: AnalyzerFoundations,
  ): string {
    return tokenPath(variable, foundations);
  }

  private terminalValue(
    variable: { variableCollectionId: string; valuesByMode?: Record<string, unknown> },
    foundations: AnalyzerFoundations,
  ): string | number | boolean | undefined {
    return terminalTokenValue(variable, foundations);
  }

  /** The default-mode alias target's token path, when the value is an alias. */
  private aliasTarget(
    variable: { variableCollectionId: string; valuesByMode?: Record<string, unknown> },
    foundations: AnalyzerFoundations,
  ): string | undefined {
    const modes = variable.valuesByMode ?? {};
    const defaultModeId = foundations.collections.get(variable.variableCollectionId)?.defaultModeId;
    const value = (defaultModeId && defaultModeId in modes)
      ? modes[defaultModeId]
      : Object.values(modes)[0];
    const alias = value as { type?: string; id?: string } | undefined;
    if (!alias || typeof alias !== 'object' || alias.type !== 'VARIABLE_ALIAS' || !alias.id) return undefined;
    const target = foundations.variables.get(alias.id);
    return target ? this.tokenPath(target, foundations) : undefined;
  }

  /**
   * Named styles, deduplicated by name+type — `loadFoundations` indexes one
   * style under both its node id and its key hash — and backfilled from the
   * fetch cache, whose entries carry name and type for file-local styles.
   */
  private namedStyles(foundations?: AnalyzerFoundations): Array<{ name: string; type: string; description?: string; id?: string }> {
    // `id` rides along so a fill style can be joined to its sampled paints,
    // which is what decides whether it resolves to a colour, a gradient or a
    // stack. A cache-only style has no id and keeps the plain answer.
    const byIdentity = new Map<string, { name: string; type: string; description?: string; id?: string }>();
    for (const style of foundations?.styles.values() ?? []) {
      byIdentity.set(`${style.type}|${style.name}`, style);
    }
    for (const [name, entry] of Object.entries(this.cacheEntries('styles.yaml'))) {
      const { type, id: nodeId } = (entry as { type?: string; id?: string }) ?? {};
      if (!type) continue;
      const identity = `${type}|${name}`;
      if (!byIdentity.has(identity)) byIdentity.set(identity, { name, type, ...(nodeId ? { id: nodeId } : {}) });
    }
    return [...byIdentity.values()];
  }

  /** Glyph names from the icons cache, each with its formatted key spelling. */
  private icons(): IconEntry[] {
    return Object.keys(this.cacheEntries('icons.yaml'))
      .sort((a, b) => a.localeCompare(b))
      .map(name => ({ name, key: formatKey(name, this._keys) }));
  }

  private cacheEntries(file: string): Record<string, unknown> {
    if (!this._dataDir) return {};
    const cachePath = path.join(this._dataDir, 'cache', file);
    if (!fs.existsSync(cachePath)) return {};
    try {
      const doc = yaml.parse(fs.readFileSync(cachePath, 'utf-8')) as { entries?: Record<string, unknown> };
      return doc?.entries ?? {};
    } catch {
      return {};
    }
  }
}

/** Full token path: the collection's name, then the variable's own path. */
export function tokenPath(
  variable: { name: string; variableCollectionId: string },
  foundations: AnalyzerFoundations,
): string {
  const collection = foundations.collections.get(variable.variableCollectionId)?.name;
  return collection ? `${collection}/${variable.name}` : variable.name;
}

/** A variable's default-mode value: the default mode's entry, else the first. */
function defaultModeValue(
  variable: { variableCollectionId: string; valuesByMode?: Record<string, unknown> },
  foundations: AnalyzerFoundations,
): unknown {
  const modes = variable.valuesByMode ?? {};
  const defaultModeId = foundations.collections.get(variable.variableCollectionId)?.defaultModeId;
  return (defaultModeId && defaultModeId in modes) ? modes[defaultModeId] : Object.values(modes)[0];
}

/**
 * The default-mode value with alias chains resolved to their terminal value,
 * formatted for a reader: scalars as themselves, colors as hex. Undefined for
 * anything else (an unresolvable alias, an exotic shape). THEMED — the default
 * mode's resolution only; other modes differ, so this orients and never gates.
 */
export function terminalTokenValue(
  variable: { variableCollectionId: string; valuesByMode?: Record<string, unknown> },
  foundations: AnalyzerFoundations,
): string | number | boolean | undefined {
  let value = defaultModeValue(variable, foundations);
  for (let hop = 0; hop < 10 && isAlias(value); hop++) {
    const target = foundations.variables.get((value as { id: string }).id);
    if (!target) return undefined;
    value = defaultModeValue(target, foundations);
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') return value;
  if (isColor(value)) return toHex(value);
  return undefined;
}

function isAlias(value: unknown): value is { type: string; id: string } {
  return Boolean(value) && typeof value === 'object'
    && (value as { type?: unknown }).type === 'VARIABLE_ALIAS'
    && typeof (value as { id?: unknown }).id === 'string';
}

function isColor(value: unknown): value is { r: number; g: number; b: number; a?: number } {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return typeof c.r === 'number' && typeof c.g === 'number' && typeof c.b === 'number';
}

function toHex(color: { r: number; g: number; b: number; a?: number }): string {
  const channel = (v: number): string => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0').toUpperCase();
  const base = `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`;
  return color.a !== undefined && color.a < 1 ? `${base}${channel(color.a)}` : base;
}

/**
 * Two sources can carry one name — a published style also in the cache, or a
 * library holding duplicate variables under one path. First write wins, except
 * that a later twin carrying a resolved value replaces one without: a
 * duplicate whose alias dangles must not cost the name its value.
 */
function dedupe(entries: TokenEntry[]): TokenEntry[] {
  const seen = new Map<string, TokenEntry>();
  for (const entry of entries) {
    const prev = seen.get(entry.$token);
    if (!prev || (prev.defaultValue === undefined && entry.defaultValue !== undefined)) {
      seen.set(entry.$token, entry);
    }
  }
  return [...seen.values()];
}
