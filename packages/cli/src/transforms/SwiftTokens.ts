// swifttokens — library-level transform emitting `Tokens.swift` from fetched
// library data: the SwiftUI sibling of cssvars. The web targets get CSS custom
// properties a browser resolves at runtime; Swift has no such indirection, so
// the same definitions become compiled constants — aliases reference their
// target constants, preserving the chain the CSS var() graph carries.
//
// Output: <workspace>/swiftui/src/tokens/Tokens.swift — inside the Swift
// Package target, so the views' `Tokens.<member>` references resolve at build.
//
// Default-mode values only this wave; multi-mode collections (themes) and
// effect/fill styles are logged as skipped, never silently absent.
import fs from 'fs-extra';
import path from 'path';
import { writeAtomic } from './writeAtomic.js';
import type { Transformer, TransformerContext } from '../transforms/transformer.js';
import { kebabizePath } from './css/values/tokens.js';
import { loadFoundations, type FoundationsData } from '../utilities/loadFoundations.js';
import { SectionedFile } from '../utilities/sectionedFile.js';
import { collectStyleDefinitions } from '../utilities/styleDefinitions.js';

type Json = Record<string, any>;

/**
 * The `Tokens.<member>` spelling of a token path. MIRRORED in
 * `swiftui-from-specs`' `Emit/values.ts` (`swiftTokenMember`): the emitter
 * writes the references and this transform writes the definitions, no
 * dependency either way — the same two-copies-by-discipline agreement the
 * cssvars theme selector relies on. A digit-leading word keeps an underscore
 * (`0-25x` → `_0_25x`) so adjacent numbers cannot collapse together.
 */
function swiftTokenMember(tokenPath: string): string {
  const words = kebabizePath(tokenPath).split('-').filter(Boolean);
  let out = '';
  words.forEach((word, i) => {
    if (/^[0-9]/.test(word)) {
      out += `_${word}`;
    } else if (i === 0) {
      out += word.charAt(0).toLowerCase() + word.slice(1);
    } else {
      out += word.charAt(0).toUpperCase() + word.slice(1);
    }
  });
  return out === '' ? '_' : out;
}

const WEIGHT_NAMES: Array<[number, string]> = [
  [100, '.thin'], [200, '.ultraLight'], [300, '.light'], [400, '.regular'],
  [500, '.medium'], [600, '.semibold'], [700, '.bold'], [800, '.heavy'], [900, '.black'],
];

export class SwiftTokensTransformer implements Transformer {
  readonly name = 'swifttokens';

  private dataDirectory?: string;
  private workspaceDir?: string;
  private scoped = false;

  async run(_apiYaml: Record<string, unknown>, context: TransformerContext): Promise<void> {
    // Library-level transform: the per-component pass only captures context;
    // all output is produced once, in finalize().
    this.dataDirectory = context.dataDirectory ?? this.dataDirectory;
    this.workspaceDir = context.workspaceDir ?? this.workspaceDir;
    this.scoped = context.scoped ?? false;
  }

  async finalize(): Promise<void> {
    // Unlike cssvars, a scoped run does not skip: a fresh tree's views cannot
    // compile without the definitions file, and the output is identical either
    // way, so re-writing it is churn-free under writeAtomic's equality check.
    const dataDir = this.dataDirectory;
    const workspaceDir = this.workspaceDir;
    if (!dataDir || !workspaceDir || !fs.existsSync(dataDir)) {
      console.warn('  [swifttokens] no data directory found — skipping (run `specs fetch` first)');
      return;
    }
    const entries = fs.readdirSync(dataDir);
    const variablePaths = entries.filter(f => f.endsWith('.variables.json')).map(f => path.join(dataDir, f));
    const stylePaths = entries.filter(f => f.endsWith('.styles.json')).map(f => path.join(dataDir, f));
    const filePaths = entries.filter(f => f.endsWith('.file.json')).map(f => path.join(dataDir, f));
    const splitAliases = entries
      .filter(f => f.endsWith('.file') && fs.existsSync(path.join(dataDir, f, 'manifest.json')))
      .map(f => f.replace(/\.file$/, ''));
    if (variablePaths.length === 0 && filePaths.length === 0 && splitAliases.length === 0) {
      console.warn(`  [swifttokens] no *.variables.json, *.file.json, or *.file/ in ${dataDir} — skipping`);
      return;
    }

    const fileJsons: Json[] = await Promise.all(filePaths.map(p => fs.readJSON(p)));
    for (const alias of splitAliases) {
      const sectioned = SectionedFile.open(dataDir, alias);
      if (!sectioned) continue;
      fileJsons.push(sectioned.assembleDocument(sectioned.pageEntries().map(e => e.id)).json as Json);
    }
    const foundations = await loadFoundations(variablePaths, stylePaths, fileJsons);
    const defs = collectStyleDefinitions(fileJsons);

    const lines: string[] = [];
    const seen = new Set<string>();
    const skipped: string[] = [];

    // ── Variables: colors and floats, default mode, aliases as references ────
    for (const v of foundations.variables.values()) {
      const member = swiftTokenMember(fullName(v, foundations));
      if (seen.has(member)) continue;
      const rendered = renderValue(v, defaultModeValue(v, foundations), foundations);
      if (rendered === null) {
        skipped.push(member);
        continue;
      }
      seen.add(member);
      lines.push(`    public static let ${member}: ${rendered.type} = ${rendered.expr}`);
    }

    // ── Text styles → Font (system font at recovered size and weight) ────────
    let fontCount = 0;
    const missingText: string[] = [];
    for (const s of [...foundations.styles.values()].filter(x => (x as Json).type === 'TEXT')) {
      const member = swiftTokenMember((s as Json).name);
      if (seen.has(member)) continue;
      const def = defs.text.get((s as Json).id);
      if (!def) {
        missingText.push((s as Json).name);
        continue;
      }
      seen.add(member);
      fontCount += 1;
      const size = round2(def.fontSize ?? 16);
      const weight = WEIGHT_NAMES.reduce((best, cur) =>
        Math.abs(cur[0] - (def.fontWeight ?? 400)) < Math.abs(best[0] - (def.fontWeight ?? 400)) ? cur : best,
      )[1];
      const italic = def.italic || /italic/i.test(def.fontPostScriptName || '') ? '.italic()' : '';
      // The style's family, when the machine has it — Font.custom falls back
      // to the system font where it is not installed, the same degrade the
      // CSS `"<family>", sans-serif` stack performs.
      const base = def.fontFamily
        ? `.custom(${JSON.stringify(def.fontFamily)}, size: ${size}).weight(${weight})`
        : `.system(size: ${size}, weight: ${weight})`;
      lines.push(`    public static let ${member}: Font = ${base}${italic}`);
    }

    const source = `// Generated. Do not edit — regenerate with \`specs swiftui\`.

import SwiftUI

/// The library's design tokens, resolved from the workspace's fetched data at
/// each collection's default mode. An alias is a reference to its target
/// constant, so the chain a token descends through stays readable here.
public enum Tokens {
${lines.sort().join('\n')}
}
`;

    const tokensPath = path.join(workspaceDir, 'swiftui', 'src', 'tokens', 'Tokens.swift');
    await fs.ensureDir(path.dirname(tokensPath));
    await writeAtomic(tokensPath, source);

    if (skipped.length) {
      const shown = [...new Set(skipped)].sort();
      console.warn(
        `⚠ [swifttokens] ${shown.length} variable${shown.length === 1 ? '' : 's'} alias a variable outside this ` +
        `workspace's payload — no constant emitted; a view referencing one fails its build loudly.`
      );
      for (const n of shown.slice(0, 8)) console.warn(`    ${n}`);
      if (shown.length > 8) console.warn(`    …and ${shown.length - 8} more`);
    }
    console.log(
      `  [swifttokens] ${lines.length - fontCount} variable constants, ${fontCount} text styles → swiftui/src/tokens/Tokens.swift` +
      (missingText.length ? ` (${missingText.length} text styles without recoverable definitions)` : '')
    );
  }
}

/** Spec token paths are "<collection name>/<variable name>" — mirror that. */
function fullName(v: Json, foundations: FoundationsData): string {
  const coll = foundations.collections.get(v.variableCollectionId);
  return coll ? `${(coll as Json).name}/${v.name}` : v.name;
}

function defaultModeValue(v: Json, foundations: FoundationsData): unknown {
  const coll = foundations.collections.get(v.variableCollectionId) as Json | undefined;
  const modeId = coll?.defaultModeId ?? Object.keys(v.valuesByMode ?? {})[0];
  return v.valuesByMode?.[modeId] ?? Object.values(v.valuesByMode ?? {})[0];
}

function renderValue(
  v: Json,
  value: unknown,
  foundations: FoundationsData,
): { type: string; expr: string } | null {
  if (value && typeof value === 'object' && (value as Json).type === 'VARIABLE_ALIAS') {
    const target = foundations.variables.get((value as Json).id) as Json | undefined;
    if (!target) return null; // alias to a variable outside this workspace's payload
    const rendered = renderValue(target, defaultModeValue(target, foundations), foundations);
    if (!rendered) return null;
    return { type: rendered.type, expr: swiftTokenMember(fullName(target, foundations)) };
  }
  switch (v.resolvedType) {
    case 'COLOR':
      return { type: 'Color', expr: colorExpr(value as Json) };
    case 'FLOAT':
      // Figma px map to SwiftUI points one-to-one at 1x; both are density-
      // independent units, so the number carries over unscaled.
      return { type: 'CGFloat', expr: String(value) };
    case 'STRING':
      return { type: 'String', expr: JSON.stringify(value) };
    default:
      return null;
  }
}

function colorExpr(c: Json | undefined): string {
  if (!c) return 'Color.clear';
  const n = (x: number) => String(Math.round(x * 10000) / 10000);
  const alpha = c.a !== undefined && c.a < 1 ? `, opacity: ${n(c.a)}` : '';
  return `Color(red: ${n(c.r)}, green: ${n(c.g)}, blue: ${n(c.b)}${alpha})`;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;
