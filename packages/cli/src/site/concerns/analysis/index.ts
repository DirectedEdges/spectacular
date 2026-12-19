// The analysis concern: the catalogue-wide reports, one page per analysis
// found in `specs/analysis/` (ADR-096). `specs analyze` writing a report's
// files is what makes its page exist. Where each page sits is the site's nav
// vocabulary, not the analyzer's: styling reads as **Tokens** and props as
// **Props** under Foundations; dependencies reads as **Graph**, the
// Components section's home page.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../../config/workspace.js';
import { readTemplate, renderTemplate } from '../../templates.js';
import { resolveSpecsLayout } from '../../../utilities/specsLayout.js';

interface AnalysisEntry {
  /** The filename prefix before the first dot: props, styling, dependencies… */
  id: string;
  files: string[];
}

export function discoverAnalyses(ws: Workspace): AnalysisEntry[] {
  const dir = resolveSpecsLayout(ws.specsDir).analysisDir();
  if (!fs.existsSync(dir)) return [];
  const byId = new Map<string, string[]>();
  const add = (id: string, file: string): void => {
    byId.set(id, [...(byId.get(id) ?? []), file]);
  };
  for (const entry of fs.readdirSync(dir).sort()) {
    // An analyzer may own a subdirectory of per-part files (foundations, ADR-096
    // layout unaffected) — its pages belong to the directory's id.
    if (fs.statSync(path.join(dir, entry)).isDirectory()) {
      for (const child of fs.readdirSync(path.join(dir, entry)).sort()) {
        if (child.endsWith('.yaml') || child.endsWith('.yml')) add(entry, `${entry}/${child}`);
      }
      continue;
    }
    if (!entry.endsWith('.yaml') && !entry.endsWith('.yml')) continue;
    const id = entry.split('.')[0];
    if (!id) continue;
    add(id, entry);
  }
  return [...byId.entries()].map(([id, files]) => ({
    id,
    // The id's own file (the index) leads; per-part files follow, sorted.
    files: files.sort((a, b) =>
      Number(a.includes('/')) - Number(b.includes('/')) || a.localeCompare(b)),
  }));
}

/**
 * The analyses with a designed report page, and so with a route. The rest of
 * the analysis directory is data looking for a reader; each returns as its
 * report is designed.
 */
const REPORTED = new Set(['props', 'styling', 'dependencies']);

/**
 * Reduce each prop’s usage entry to the one number the Graph report
 * reads, dropping the per-consumer breakdown beneath it.
 *
 * That breakdown is three quarters of the per-component document and the page
 * shows two figures off it — a count of configured props, and the most
 * configured one. A prop-usage drawer would need the whole thing back.
 */
function trimPropUsage(doc: unknown): unknown {
  if (!doc || typeof doc !== 'object') return doc;
  const out: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(doc as Record<string, unknown>)) {
    const entry = raw as Record<string, unknown>;
    const usage = entry?.propUsage as Record<string, { configuredBy?: number }> | undefined;
    out[key] = usage
      ? {
          ...entry,
          propUsage: Object.fromEntries(
            Object.entries(usage).map(([prop, v]) => [prop, { configuredBy: v?.configuredBy ?? 0 }])
          ),
        }
      : entry;
  }
  return out;
}

export const analysis: Concern = {
  name: 'analysis',

  detect(ws: Workspace): boolean {
    return discoverAnalyses(ws).some((entry) => REPORTED.has(entry.id));
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    // Fixed order, because it is the nav's: Tokens then Props under
    // Foundations, Graph under Components.
    const byId = new Map(discoverAnalyses(ws).map((entry) => [entry.id, entry]));
    const analyses = ['styling', 'props', 'dependencies']
      .map((id) => byId.get(id))
      .filter((entry): entry is AnalysisEntry => entry !== undefined);
    const dir = resolveSpecsLayout(ws.specsDir).analysisDir();
    const read = (file: string): unknown =>
      yaml.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
    const out: BuiltFile[] = [];

    for (const entry of analyses) {
      // Props (specs#637): the analysis data is parsed here and baked into the
      // page, so the published site fetches nothing.
      if (entry.id === 'props') {
        const doc = read(entry.files[0]) as { slots?: unknown[] } | null;
        out.push({
          path: 'Props.tsx',
          content: renderTemplate(readTemplate('pages/AnalysisProps.tsx.tpl'), {
            ANALYSIS_DATA: JSON.stringify(doc),
          }),
          route: { urlPath: 'foundations/props', title: 'Props', nav: { area: 'foundations', label: 'Props' } },
        });
        // The slots report is its own page — slot composition is its own subject.
        out.push({
          path: 'Slots.tsx',
          content: renderTemplate(readTemplate('pages/AnalysisSlots.tsx.tpl'), {
            SLOTS_DATA: JSON.stringify(doc?.slots ?? []),
          }),
          route: { urlPath: 'foundations/slots', title: 'Slots', nav: { area: 'foundations', label: 'Slots' } },
        });
        continue;
      }
      // Styling → Tokens (specs#638): two baked documents, the token→usage and
      // component→usage inversions. styling.unused.* is deliberately not shown yet.
      const stylingByToken = entry.files.find((f) => f.startsWith('styling.byToken.'));
      const stylingByComponent = entry.files.find((f) => f.startsWith('styling.byComponent.'));
      if (entry.id === 'styling' && stylingByToken && stylingByComponent) {
        out.push({
          path: 'Tokens.tsx',
          content: renderTemplate(readTemplate('pages/AnalysisStyling.tsx.tpl'), {
            BY_TOKEN_DATA: JSON.stringify(read(stylingByToken)),
            BY_COMPONENT_DATA: JSON.stringify(read(stylingByComponent)),
          }),
          route: { urlPath: 'foundations/tokens', title: 'Tokens', nav: { area: 'foundations', label: 'Tokens' } },
        });
        continue;
      }
      // Dependencies → Graph (specs#640): the graph carries the butterfly's
      // nodes and ties, the per-component document its transitive depths and
      // prop usage. Routed beside the card directory, which owns the
      // section's home.
      const depsGraph = entry.files.find((f) => f.startsWith('dependencies.graph.'));
      const depsByComponent = entry.files.find((f) => f.startsWith('dependencies.byComponent.'));
      if (entry.id === 'dependencies' && depsGraph && depsByComponent) {
        out.push({
          path: 'Graph.tsx',
          content: renderTemplate(readTemplate('pages/AnalysisDependencies.tsx.tpl'), {
            GRAPH_DATA: JSON.stringify(read(depsGraph)),
            BY_COMPONENT_DATA: JSON.stringify(trimPropUsage(read(depsByComponent))),
          }),
          route: { urlPath: 'components/graph', title: 'Graph', nav: { area: 'components', label: 'Graph' } },
        });
        continue;
      }
    }
    return out;
  },
};
