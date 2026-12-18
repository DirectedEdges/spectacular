// The versions concern: the release history under Versions — an index of
// every cut, and one page per version rendering its report (the release
// notes) and its changelog from versions/<v>/, the durable record
// `specs version cut` writes. Running the first cut is what creates the
// section.
import fs from 'fs-extra';
import path from 'path';
import type { Concern, BuiltFile } from '../types.js';
import type { Workspace } from '../../../config/workspace.js';
import { readTemplate, renderTemplate } from '../../templates.js';

interface LedgerVersion {
  version: string;
  timestamp?: string;
  components?: Record<string, { changeType?: string }>;
}

function versionsDir(ws: Workspace): string {
  return path.join(ws.root, 'versions');
}

/** Version folders on disk, oldest first; `latest/` and `ledgers/` are not versions. */
function versionFolders(ws: Workspace): string[] {
  const dir = versionsDir(ws);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^\d+\.\d+\.\d+/.test(e.name))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** What one release changed, summarized for the index row. */
function rowFor(ws: Workspace, version: string, ledger: LedgerVersion[]): {
  version: string;
  href: string;
  date: string;
  changed: number;
  components: number;
  classes: string;
} {
  const entry = ledger.find((v) => v.version === version);
  const components = Object.entries(entry?.components ?? {});
  const changed = components.filter(([, c]) => c.changeType && c.changeType !== 'none');
  const classes = [...new Set(changed.map(([, c]) => c.changeType))].sort().join(', ') || 'none';
  return {
    version,
    href: `/versions/${version}/`,
    date: entry?.timestamp ? entry.timestamp.slice(0, 10) : '',
    changed: changed.length,
    components: components.length,
    classes,
  };
}

export const versions: Concern = {
  name: 'versions',

  detect(ws: Workspace): boolean {
    return versionFolders(ws).length > 0;
  },

  async build(ws: Workspace): Promise<BuiltFile[]> {
    const folders = versionFolders(ws);
    const newestFirst = [...folders].reverse();
    let ledger: LedgerVersion[] = [];
    try {
      ledger = (JSON.parse(
        fs.readFileSync(path.join(versionsDir(ws), 'ledgers', 'library.ledger.json'), 'utf-8'),
      ) as { versions?: LedgerVersion[] }).versions ?? [];
    } catch {
      // No ledger is no dates — the folders still render.
    }

    const out: BuiltFile[] = [
      {
        path: 'VersionsIndex.tsx',
        content: renderTemplate(readTemplate('pages/VersionsIndex.tsx.tpl'), {
          ROWS: JSON.stringify(newestFirst.map((v) => rowFor(ws, v, ledger))),
        }),
        route: { urlPath: 'versions', title: 'Versions', nav: { area: 'versions', label: 'All releases' } },
      },
    ];

    const template = readTemplate('pages/Version.tsx.tpl');
    for (const version of newestFirst) {
      const read = (name: string): string => {
        const file = path.join(versionsDir(ws), version, name);
        return fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : `_No ${name} recorded for ${version}._`;
      };
      out.push({
        path: `Version_${version.replace(/[^0-9A-Za-z]+/g, '_')}.tsx`,
        content: renderTemplate(template, {
          PAGE_TITLE: version,
          REPORT_MD: JSON.stringify(read('report.md')),
          CHANGELOG_MD: JSON.stringify(read('changelog.md')),
        }),
        route: {
          urlPath: `versions/${version}`,
          title: `Version ${version}`,
          nav: { area: 'versions', label: version },
        },
      });
    }
    return out;
  },
};
