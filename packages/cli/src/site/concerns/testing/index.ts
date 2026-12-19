// The testing concern: the Testing Status page under Components — the React
// fidelity report (vs Figma exports) ranking every component (specs#716).
// The page publishes only when the report exists, and reads its JSON live at
// /baselines, so a re-diff updates it on reload with no republish.
//
// One platform, one baseline, deliberately: regression (vs accepted renders)
// and the Web Components reports return as their pages are designed for the
// site's navigation — project 058 scoped the cutover to React fidelity.
import fs from 'fs-extra';
import path from 'path';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../../config/workspace.js';
import { readTemplate, renderTemplate } from '../../templates.js';
import { reportNameFor } from '../../../testing/visual/types.js';

/**
 * The report basenames the page tries, in order. Reports written before the
 * platform split carry no target and held React results, so React falls back
 * to the untargeted name.
 */
function reportCandidates(): string[] {
  return [reportNameFor('figma', 'react'), 'fidelity'];
}

function presentReport(ws: Workspace): string | null {
  for (const name of reportCandidates()) {
    if (fs.existsSync(path.join(ws.root, 'testing', 'visual', 'report', `${name}.json`))) return name;
  }
  return null;
}

export const testing: Concern = {
  name: 'testing',

  detect(ws: Workspace): boolean {
    return presentReport(ws) !== null;
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    const name = presentReport(ws)!;
    return [
      {
        path: 'TestingStatus.tsx',
        content: renderTemplate(readTemplate('pages/VisualReport.tsx.tpl'), {
          REPORT_NAME: name,
          BASELINE_LABEL: 'Figma exports',
          DIFF_FLAG: ' --target react',
        }),
        route: {
          urlPath: 'components/testing',
          title: 'Testing Status',
          nav: { area: 'components', label: 'Testing Status' },
        },
      },
    ];
  },
};
