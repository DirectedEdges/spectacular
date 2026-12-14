// The analysis concern: one page per analysis found in `specs/analysis/`
// (ADR-096), each a Report tab (the dashboard, per-analysis subissues) and a
// Specs tab viewing the analysis's own YAML. The section exists only when at
// least one analysis does — `specs analyze` writing its first file is what
// creates it.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../workspace.js';
import { readTemplate, renderTemplate } from '../../templates.js';
import { resolveSpecsLayout } from '../../../utilities/specsLayout.js';

interface AnalysisEntry {
  /** The filename prefix before the first dot: props, styling, dependencies… */
  id: string;
  /** PascalCase id, doubling as the page title and component name. */
  title: string;
  files: string[];
}

/** The analysis directory's name under the specs root. */
export function analysisDirName(ws: Workspace): string {
  return path.basename(resolveSpecsLayout(ws.specsDir).analysisDir());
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
    title: id.charAt(0).toUpperCase() + id.slice(1).replace(/[^A-Za-z0-9]/g, ''),
    // The id's own file (the index) leads; per-part files follow, sorted.
    files: files.sort((a, b) =>
      Number(a.includes('/')) - Number(b.includes('/')) || a.localeCompare(b)),
  }));
}

/** The analyses that have a designed report page, and so reach the sidebar. */
const REPORTED = new Set(['props', 'styling', 'dependencies']);

/**
 * Reduce each prop's usage entry to the one number the Dependencies report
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
    return discoverAnalyses(ws).length > 0;
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    // Only the analyses with a built report are published. The rest reach
    // Storybook as a raw YAML dump under an empty Report tab, which is data
    // looking for a reader rather than a report; they return as each one's
    // report is designed.
    const analyses = discoverAnalyses(ws).filter((entry) => REPORTED.has(entry.id));
    const template = readTemplate('pages/Analysis.stories.tsx.tpl');
    const out: BuiltFile[] = [
      { path: 'data/analyses.json', content: JSON.stringify({ analyses }, null, 2) + '\n' },
    ];
    for (const entry of analyses) {
      // Props has a real report (specs#637): the analysis data is parsed here
      // and baked into the page, so the published Storybook fetches nothing.
      // Analyses without a report keep the generic Report-placeholder + YAML page.
      if (entry.id === 'props') {
        const dir = resolveSpecsLayout(ws.specsDir).analysisDir();
        const data = yaml.parse(fs.readFileSync(path.join(dir, entry.files[0]), 'utf-8')) as unknown;
        out.push({
          path: `${entry.title}.stories.tsx`,
          content: renderTemplate(readTemplate('pages/AnalysisProps.stories.tsx.tpl'), {
            ANALYSIS_DATA: JSON.stringify(data),
          }),
        });
        continue;
      }
      // Styling's report (specs#638) bakes two documents: the token→usage and
      // component→usage inversions. styling.unused.* is deliberately not shown yet.
      const stylingByToken = entry.files.find((f) => f.startsWith('styling.byToken.'));
      const stylingByComponent = entry.files.find((f) => f.startsWith('styling.byComponent.'));
      if (entry.id === 'styling' && stylingByToken && stylingByComponent) {
        const dir = resolveSpecsLayout(ws.specsDir).analysisDir();
        const read = (file: string): unknown =>
          yaml.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
        out.push({
          path: `${entry.title}.stories.tsx`,
          content: renderTemplate(readTemplate('pages/AnalysisStyling.stories.tsx.tpl'), {
            BY_TOKEN_DATA: JSON.stringify(read(stylingByToken)),
            BY_COMPONENT_DATA: JSON.stringify(read(stylingByComponent)),
          }),
        });
        continue;
      }
      // Dependencies' report (specs#640) bakes the graph and the per-component
      // document: the graph carries the butterfly's nodes and ties, the latter
      // its transitive depths and prop usage.
      const depsGraph = entry.files.find((f) => f.startsWith('dependencies.graph.'));
      const depsByComponent = entry.files.find((f) => f.startsWith('dependencies.byComponent.'));
      if (entry.id === 'dependencies' && depsGraph && depsByComponent) {
        const dir = resolveSpecsLayout(ws.specsDir).analysisDir();
        const read = (file: string): unknown =>
          yaml.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
        out.push({
          path: `${entry.title}.stories.tsx`,
          content: renderTemplate(readTemplate('pages/AnalysisDependencies.stories.tsx.tpl'), {
            GRAPH_DATA: JSON.stringify(read(depsGraph)),
            BY_COMPONENT_DATA: JSON.stringify(trimPropUsage(read(depsByComponent))),
          }),
        });
        continue;
      }
      out.push({
        path: `${entry.title}.stories.tsx`,
        content: renderTemplate(template, {
          ANALYSIS_ID: entry.id,
          ANALYSIS_TITLE: entry.title,
          ANALYSIS_FILES: JSON.stringify(entry.files),
          // The page fetches in the browser, where the resolver cannot run —
          // bake the resolved directory name in at publish time.
          ANALYSIS_DIR: analysisDirName(ws),
        }),
      });
    }
    return out;
  },
};
