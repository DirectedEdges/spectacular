// The foundations concern: Color, Typography, Icons, Images — data artifacts
// plus the default pages that read them (specs#608/#609/#632). All reading and
// joining happens here at publish time; the pages are dumb views of the JSON
// beside them.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../../config/workspace.js';
import { siteConventions, sourcePayloads } from '../../../config/workspace.js';
import { readTemplate, renderTemplate } from '../../templates.js';
import { resolveSpecsLayout } from '../../../utilities/specsLayout.js';
import { buildColorData, type ColorSourceInput } from './color.js';
import { buildTypographyData, type TypographySourceInput } from './typography.js';
import { buildIconsData } from './icons.js';
import { buildImagesData } from './images.js';

/**
 * ADR-098: the conventions contract fixes the file and concern keys; feature
 * vocabulary is this implementation's to validate — and to WARN about by name,
 * never silently. Known colour features: `rowGroup` (string[] of hierarchy
 * names collapsing to one row) and `groupLeaves` (boolean: group all leaves).
 */
function colorOptionsFromConventions(
  color: Record<string, unknown> | undefined,
): import('./color.js').ColorOptions | undefined {
  if (!color) return undefined;
  const where = 'conventions/site.yaml color';
  const known = ['rowGroup', 'groupLeaves', 'collections'];
  for (const feature of Object.keys(color)) {
    if (!known.includes(feature)) {
      console.warn(`⚠ ${where}: unknown feature "${feature}" ignored (known: ${known.join(', ')})`);
    }
  }
  const overrides: Record<string, 'stack' | 'row' | 'group'> = {};
  const rowGroup = color.rowGroup;
  if (rowGroup !== undefined) {
    if (Array.isArray(rowGroup) && rowGroup.every((n) => typeof n === 'string')) {
      for (const name of rowGroup as string[]) overrides[name] = 'row';
    } else {
      console.warn(`⚠ ${where}.rowGroup: expected a list of hierarchy names. Ignoring.`);
    }
  }
  const groupLeaves = color.groupLeaves;
  let def: 'stack' | 'group' = 'stack';
  if (groupLeaves !== undefined) {
    if (typeof groupLeaves === 'boolean') {
      def = groupLeaves ? 'group' : 'stack';
    } else if (Array.isArray(groupLeaves) && groupLeaves.every((n) => typeof n === 'string')) {
      // List form: group the leaves of just these collections (or
      // "Collection/Group" keys), leaving everything else stacked.
      for (const name of groupLeaves as string[]) overrides[name] = 'group';
    } else {
      console.warn(`⚠ ${where}.groupLeaves: expected true/false or a list of collection names. Ignoring.`);
    }
  }
  // collections — an ordered list of collection names
  let collections: string[] | undefined;
  const rawCollections = color.collections;
  if (rawCollections !== undefined) {
    if (Array.isArray(rawCollections) && rawCollections.every((n) => typeof n === 'string')) {
      collections = rawCollections as string[];
    } else {
      console.warn(`⚠ ${where}.collections: expected an ordered list of collection names. Ignoring.`);
    }
  }

  const layout = def === 'stack' && Object.keys(overrides).length === 0 ? undefined : { default: def, overrides };
  if (!layout && !collections) return undefined;
  return { ...(layout ? { layout } : {}), ...(collections ? { collections } : {}) };
}

interface FileSample {
  styleMap: Record<string, { name: string; key: string; styleType: string; description?: string; remote?: boolean }>;
  /** style id → sampled node.style (text styles). */
  text: Record<string, Record<string, unknown>>;
  /** style id → sampled node.fills (fill styles). */
  fills: Record<string, unknown[]>;
}

/**
 * One pass over a source's page payloads, sampling a usage per style id.
 * Every node bound to a style reports the same resolved properties, so the
 * first sample is the join.
 */
function sampleFile(dir: string): FileSample {
  const root = JSON.parse(fs.readFileSync(path.join(dir, 'root.json'), 'utf-8')) as Record<string, unknown>;
  const styleMap = (root.styles ?? {}) as FileSample['styleMap'];
  const text: FileSample['text'] = {};
  const fills: FileSample['fills'] = {};

  const pages = fs.readdirSync(dir).filter((f) => f.startsWith('page-') && f.endsWith('.json')).sort();
  for (const page of pages) {
    const stack: unknown[] = [JSON.parse(fs.readFileSync(path.join(dir, page), 'utf-8'))];
    while (stack.length) {
      const node = stack.pop();
      if (Array.isArray(node)) {
        for (const item of node) if (item && typeof item === 'object') stack.push(item);
        continue;
      }
      if (!node || typeof node !== 'object') continue;
      const record = node as Record<string, unknown>;
      const styles = record.styles as Record<string, string> | undefined;
      if (styles) {
        const textStyle = styles.text;
        if (textStyle && record.style && !text[textStyle]) text[textStyle] = record.style as Record<string, unknown>;
        const fillStyle = styles.fill ?? styles.fills;
        if (fillStyle && Array.isArray(record.fills) && !fills[fillStyle]) fills[fillStyle] = record.fills as unknown[];
      }
      for (const value of Object.values(record)) {
        if (value && typeof value === 'object') stack.push(value);
      }
    }
  }
  return { styleMap, text, fills };
}

/** How many names a report card's artwork spreads across its well. */
const PILLS = 20;

/** The most-used names first, ties broken by name so a republish is identical. */
function mostFrequent(usages: Map<string, number>, limit = PILLS): string[] {
  return [...usages.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}

export const foundations: Concern = {
  name: 'foundations',

  detect(ws: Workspace): boolean {
    const payloads = sourcePayloads(ws);
    return (
      payloads.variables.length > 0 ||
      payloads.fileDirs.length > 0 ||
      fs.existsSync(path.join(ws.assetsDir, 'icons')) ||
      fs.existsSync(path.join(ws.assetsDir, 'images')) ||
      fs.existsSync(ws.specsDir)
    );
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    const out: BuiltFile[] = [];
    const payloads = sourcePayloads(ws);

    // One sampling pass per source file dir, shared by colour styles and typography.
    const samples = new Map<string, FileSample>();
    for (const { alias, dir } of payloads.fileDirs) samples.set(alias, sampleFile(dir));

    // Colour: variables payloads plus each source's FILL styles.
    const colorSources: ColorSourceInput[] = [];
    for (const source of ws.sources) {
      const variablesEntry = payloads.variables.find((v) => v.alias === source.alias);
      const stylesEntry = payloads.styles.find((s) => s.alias === source.alias);
      const sample = samples.get(source.alias);
      let fillStyles: ColorSourceInput['fillStyles'] = [];
      if (stylesEntry) {
        const parsed = JSON.parse(fs.readFileSync(stylesEntry.file, 'utf-8')) as {
          meta?: { styles?: Array<{ node_id: string; name: string; style_type: string; description?: string }> };
        };
        fillStyles = (parsed.meta?.styles ?? []).filter((s) => s.style_type === 'FILL');
      }
      // The REST styles endpoint answers for *published* styles only, so a
      // file's own local fill styles reached the page as nothing at all — a
      // workspace whose styles live in the file saw an empty section and no
      // reason why. Publishing is not what makes a style part of a library.
      //
      // The file document's own style map carries every style the file holds,
      // keyed by the same id `sampledFills` uses, so a local style joins its
      // sampled paints exactly as a published one does. Published entries win
      // on id, since theirs is the description a library author maintains.
      const seen = new Set(fillStyles.map((s) => s.node_id));
      for (const [id, meta] of Object.entries(sample?.styleMap ?? {})) {
        if (meta?.styleType !== 'FILL' || meta.remote || seen.has(id)) continue;
        fillStyles.push({
          node_id: id,
          name: meta.name,
          style_type: 'FILL',
          ...(meta.description ? { description: meta.description } : {}),
        });
      }
      if (!variablesEntry && fillStyles.length === 0) continue;
      colorSources.push({
        alias: source.alias,
        variablesPayload: variablesEntry ? JSON.parse(fs.readFileSync(variablesEntry.file, 'utf-8')) : null,
        fillStyles,
        sampledFills: sample?.fills ?? {},
      });
    }
    // The author's grouping choice, from config/conventions/site.yaml
    // (ADR-098). Every colour is its own row until declared otherwise:
    // `color.rowGroup` names variable-hierarchy levels that collapse into one
    // row; `color.groupLeaves: true` groups all leaves by their folder.
    // The stylesheet's declared custom properties: swatches bind only to names
    // it actually carries, so page and stylesheet cannot disagree on naming.
    const cssvarsPath = path.join(ws.assetsDir, 'cssvars', 'cssvars.css');
    const declaredProperties = new Set<string>();
    if (fs.existsSync(cssvarsPath)) {
      for (const m of fs.readFileSync(cssvarsPath, 'utf-8').matchAll(/^\s*(--[\w\u0080-\uFFFF-]+):/gmu)) {
        declaredProperties.add(m[1]);
      }
    }
    const colorOptions = colorOptionsFromConventions(siteConventions(ws).color) ?? {};
    const colors = buildColorData(colorSources, { ...colorOptions, declaredProperties });
    if (colors) {
      out.push({ path: 'data/colors.json', content: JSON.stringify(colors, null, 2) + '\n' });
      out.push({
        path: 'Color.tsx',
        content: readTemplate('pages/Color.tsx.tpl'),
        route: { urlPath: 'foundations/color', title: 'Color', nav: { area: 'foundations', label: 'Color' } },
      });
    }

    // Typography: style map × sampled type properties, per source.
    const typographySources: TypographySourceInput[] = payloads.fileDirs.map(({ alias }) => ({
      alias,
      styleMap: samples.get(alias)?.styleMap ?? {},
      sampledText: samples.get(alias)?.text ?? {},
    }));
    const typography = buildTypographyData(typographySources);
    if (typography) {
      out.push({ path: 'data/typography.json', content: JSON.stringify(typography, null, 2) + '\n' });
      out.push({
        path: 'Typography.tsx',
        content: readTemplate('pages/Typography.tsx.tpl'),
        route: { urlPath: 'foundations/typography', title: 'Typography', nav: { area: 'foundations', label: 'Typography' } },
      });
    }

    // Icons: fetched glyphs against spec references.
    const icons = buildIconsData(ws.specsDir, path.join(ws.assetsDir, 'icons'));
    if (icons) {
      out.push({ path: 'data/icons.json', content: JSON.stringify(icons, null, 2) + '\n' });
      out.push({
        path: 'Icons.tsx',
        content: readTemplate('pages/Icons.tsx.tpl'),
        route: { urlPath: 'foundations/icons', title: 'Icons', nav: { area: 'foundations', label: 'Icons' } },
      });
    }

    // Images: the files both download paths write, against spec references.
    const images = buildImagesData(ws.specsDir, path.join(ws.assetsDir, 'images'), ws.dataDir);
    if (images) {
      out.push({ path: 'data/images.json', content: JSON.stringify(images, null, 2) + '\n' });
      out.push({
        path: 'Images.tsx',
        content: readTemplate('pages/Images.tsx.tpl'),
        route: { urlPath: 'foundations/images', title: 'Images', nav: { area: 'foundations', label: 'Images' } },
      });
    }

    // The section home: one card per topic this publish produced, plus the
    // analysis-backed report pages, each with its library quantity for the
    // label's count pill. The analysis documents are read here the same way
    // the analysis concern reads them — presence decides the card.
    const cards: Array<{ key: string; label: string; href: string; count: number; kind: string; items?: string[] }> = [];
    if (colors) {
      let swatches = 0;
      for (const source of colors.sources ?? [])
        for (const collection of (source as { collections?: Array<{ groups?: Array<{ swatches?: unknown[] }> }> }).collections ?? [])
          for (const group of collection.groups ?? []) swatches += (group.swatches ?? []).length;
      cards.push({ key: 'color', label: 'Color', href: '/foundations/color/', count: swatches, kind: 'color' });
    }
    if (typography) {
      cards.push({ key: 'typography', label: 'Typography', href: '/foundations/typography/', count: (typography.styles ?? []).length, kind: 'typography' });
    }
    if (icons) {
      cards.push({ key: 'icons', label: 'Icons', href: '/foundations/icons/', count: (icons.present ?? []).length, kind: 'icons' });
    }
    if (images) {
      cards.push({ key: 'images', label: 'Images', href: '/foundations/images/', count: (images.present ?? []).length, kind: 'images' });
    }
    const analysisDir = resolveSpecsLayout(ws.specsDir).analysisDir();
    const readAnalysis = (name: string): Record<string, unknown> | undefined => {
      const file = path.join(analysisDir, `${name}.yaml`);
      if (!fs.existsSync(file)) return undefined;
      try {
        return yaml.parse(fs.readFileSync(file, 'utf-8')) as Record<string, unknown>;
      } catch {
        return undefined;
      }
    };
    const styling = readAnalysis('styling.byToken');
    const tokenGroups = ['variables', 'colorStyles', 'textStyles', 'effectStyles'];
    if (styling) {
      const count = tokenGroups
        .reduce((n, k) => n + Object.keys((styling[k] as Record<string, unknown>) ?? {}).length, 0);
      // A token's frequency is how many applications cite it, summed across the
      // four groups — a name can appear in only one, but the sum needs no case.
      const usages = new Map<string, number>();
      for (const group of tokenGroups) {
        for (const [token, applications] of Object.entries((styling[group] as Record<string, unknown>) ?? {})) {
          usages.set(token, (usages.get(token) ?? 0) + (Array.isArray(applications) ? applications.length : 0));
        }
      }
      cards.push({ key: 'tokens', label: 'Tokens', href: '/foundations/tokens/', count, kind: 'link', items: mostFrequent(usages) });
    }
    const props = readAnalysis('props');
    if (props) {
      const summary = (props.summary ?? {}) as Record<string, unknown>;
      // `props analyze` emits propNameFrequency most-used first already.
      const frequency = (props.propNameFrequency as Array<{ name?: unknown }> | undefined) ?? [];
      const propNames = frequency.map((entry) => String(entry?.name ?? '')).filter(Boolean).slice(0, PILLS);
      const slots = (props.slots as Array<{ name?: unknown }> | undefined) ?? [];
      const slotUsages = new Map<string, number>();
      for (const slot of slots) {
        const name = String(slot?.name ?? '');
        if (name) slotUsages.set(name, (slotUsages.get(name) ?? 0) + 1);
      }
      cards.push({ key: 'props', label: 'Props', href: '/foundations/props/', count: Number(summary.uniquePropNames ?? 0), kind: 'link', items: propNames });
      cards.push({ key: 'slots', label: 'Slots', href: '/foundations/slots/', count: slots.length, kind: 'link', items: mostFrequent(slotUsages) });
    }
    if (cards.length) {
      out.push({
        path: 'FoundationsIndex.tsx',
        content: renderTemplate(readTemplate('pages/FoundationsIndex.tsx.tpl'), { CARDS: JSON.stringify(cards) }),
        route: { urlPath: 'foundations', title: 'Foundations' },
      });
    }

    return out;
  },
};
