// What a named Figma style is defined as, recovered from the file document.
//
// Figma's REST payloads name a style and say what kind it is, and nothing
// more: the value lives on the nodes that use it. So every consumer that
// needs a style's *value* samples a node bound to it, and three of them grew
// their own walk — the cssvars writer, the Storybook Color page, and now the
// foundations analysis. One walk, read three ways, is the point of this file.
//
// The first usage wins. Every node bound to a style reports the same resolved
// properties, so the first sample is the join.
import fs from 'fs-extra';
import path from 'node:path';

type Json = Record<string, any>;

export interface StyleDefinitions {
  /** style id → the sampled node's `style` (text styles). */
  text: Map<string, Json>;
  /** style id → the sampled node's `effects`. */
  effect: Map<string, Json[]>;
  /** style id → the sampled node's `fills`. */
  fill: Map<string, Json[]>;
}

export const emptyStyleDefinitions = (): StyleDefinitions => ({
  text: new Map(),
  effect: new Map(),
  fill: new Map(),
});

/** Collect definitions from already-parsed file documents. */
export function collectStyleDefinitions(fileJsons: Json[]): StyleDefinitions {
  const defs = emptyStyleDefinitions();
  const walk = (node: Json | undefined): void => {
    if (!node) return;
    const styles = node.styles ?? {};
    if (styles.text && node.style && !defs.text.has(styles.text)) defs.text.set(styles.text, node.style);
    if (styles.effect && Array.isArray(node.effects) && node.effects.length && !defs.effect.has(styles.effect)) {
      defs.effect.set(styles.effect, node.effects);
    }
    // `fills` and `fill` both appear: the plural is the document's, the
    // singular is what a sectioned page payload writes.
    const fillStyle = styles.fill ?? styles.fills;
    if (fillStyle && Array.isArray(node.fills) && node.fills.length && !defs.fill.has(fillStyle)) {
      defs.fill.set(fillStyle, node.fills);
    }
    (node.children ?? []).forEach(walk);
  };
  for (const fj of fileJsons) walk(fj.document ?? fj);
  return defs;
}

/**
 * Collect definitions from a workspace's fetched file payloads.
 *
 * A source's pages are written either as one `<alias>.file.json` or as a
 * `<alias>.file/` directory of `page-NNN.json` parts; both are read, because
 * which one a workspace holds is a fetch-size decision rather than a
 * difference in content.
 */
export function readStyleDefinitions(dataDir: string | undefined): StyleDefinitions {
  if (!dataDir || !fs.existsSync(dataDir)) return emptyStyleDefinitions();

  const documents: Json[] = [];
  const read = (file: string): void => {
    try {
      documents.push(JSON.parse(fs.readFileSync(file, 'utf-8')) as Json);
    } catch {
      // A payload this run cannot parse contributes nothing. It is not an
      // error here: the analysis reports what it can read, and a torn file
      // surfaces where it is written, not where it is sampled.
    }
  };

  for (const entry of fs.readdirSync(dataDir)) {
    const full = path.join(dataDir, entry);
    if (entry.endsWith('.file.json')) read(full);
    else if (entry.endsWith('.file') && fs.statSync(full).isDirectory()) {
      for (const part of fs.readdirSync(full)) {
        if (part.endsWith('.json')) read(path.join(full, part));
      }
    }
  }

  return collectStyleDefinitions(documents);
}

/**
 * The DTCG `$type` a fill style resolves to, from what it actually holds.
 *
 * Every fill style reported `color`, which is wrong for a gradient style and
 * wrong again for one holding several paints — the type exists to say what a
 * reference resolves to, and a hardcoded answer says nothing. Two or more
 * visible paints is a `colorStack` (ADR-130); one gradient is a `gradient`.
 *
 * Returns `color` when the style's paints cannot be sampled, which is what it
 * always said and the only answer available without a usage to read.
 */
export function fillStyleType(paints: Json[] | undefined): 'color' | 'gradient' | 'colorStack' {
  const visible = (paints ?? []).filter((p) => p?.visible !== false);
  if (visible.length > 1) return 'colorStack';
  const only = visible[0];
  return typeof only?.type === 'string' && only.type.startsWith('GRADIENT_') ? 'gradient' : 'color';
}
