// The story index: every story the emitted platform trees carry, as data.
//
// Two artifacts from one walk, written by publish:
//   - public/index.json      — served at /index.json; what the visual shoot
//                              reads to join Figma variants to stories. Shape
//                              mirrors the slice of Storybook's index the
//                              shoot consumes: entries of {id, title, type,
//                              importPath}.
//   - content/storyIndex.json — id → {importPath, exportName, platform}, the
//                              lookup the /story route renders from.
//
// Ids are Storybook's: `<meta id>--<kebab(exportName)>`. The emitters pin an
// explicit `id:` on every meta (storyNaming.ts in from-specs), so the id is
// read, not derived; the derivation below is only the fallback for a meta
// that carries none, copied from Storybook's `sanitize` so a fallback still
// agrees with what the join and the reports key on.
import fs from 'fs-extra';
import path from 'path';
import type { Workspace } from '../config/workspace.js';

export interface StoryIndexEntry {
  id: string;
  title: string;
  type: 'story';
  /** Relative to the site directory, like Storybook's index was to its package dir. */
  importPath: string;
}

export interface StoryModuleRef {
  importPath: string;
  exportName: string;
  platform: 'react' | 'webcomponents';
}

export interface BuiltStoryIndex {
  /** The /index.json document. */
  indexJson: string;
  /** The content/storyIndex.json document. */
  storyIndexJson: string;
  count: number;
}

/** Storybook's own id derivation over a title (storyNaming.ts carries the twin). */
function storybookTitleId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/**
 * Storybook derives a story's id suffix from its export name by splitting it
 * into words first, and a digit run is its own word — `Ratio34` becomes
 * `ratio-34` (storyJoin.ts carries the same function for the reverse join).
 */
function kebabExport(s: string): string {
  return s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([a-zA-Z])(\d)/g, '$1-$2')
    .replace(/(\d)([a-zA-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function walkStoriesFiles(dir: string, basename: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkStoriesFiles(full, basename));
    else if (entry.name === basename) out.push(full);
  }
  return out;
}

/** Meta `title:` and `id:` out of an emitted stories module, by its own shape. */
function parseMeta(source: string): { title: string | null; id: string | null } {
  const metaStart = source.indexOf('const meta = {');
  if (metaStart === -1) return { title: null, id: null };
  const block = source.slice(metaStart, source.indexOf('satisfies Meta', metaStart) === -1 ? undefined : source.indexOf('satisfies Meta', metaStart));
  const title = block.match(/\btitle:\s*'([^']+)'/) ?? block.match(/\btitle:\s*"([^"]+)"/);
  const id = block.match(/^\s*id:\s*'([^']+)'/m) ?? block.match(/^\s*id:\s*"([^"]+)"/m);
  return { title: title ? title[1] : null, id: id ? id[1] : null };
}

/** Story export names, in source order. The emitters write `export const X: Story`. */
function parseExports(source: string): string[] {
  const names: string[] = [];
  for (const m of source.matchAll(/^export const (\w+): Story\b/gm)) names.push(m[1]);
  return names;
}

export function buildStoryIndex(ws: Workspace): BuiltStoryIndex {
  const entries: Record<string, StoryIndexEntry> = {};
  const modules: Record<string, StoryModuleRef> = {};
  let count = 0;

  const trees: Array<{ platform: 'react' | 'webcomponents'; root: string; basename: string }> = [
    { platform: 'react', root: path.join(ws.root, 'react', 'src'), basename: 'stories.tsx' },
    { platform: 'webcomponents', root: path.join(ws.root, 'webcomponents', 'src'), basename: 'stories.ts' },
  ];

  for (const tree of trees) {
    for (const file of walkStoriesFiles(tree.root, tree.basename)) {
      const source = fs.readFileSync(file, 'utf-8');
      const { title, id } = parseMeta(source);
      if (!title) continue;
      const metaId = id ?? storybookTitleId(title);
      const importPath = path.relative(ws.siteDir, file).replace(/\\/g, '/');
      for (const exportName of parseExports(source)) {
        const storyId = `${metaId}--${kebabExport(exportName)}`;
        entries[storyId] = { id: storyId, title, type: 'story', importPath };
        modules[storyId] = { importPath, exportName, platform: tree.platform };
        count++;
      }
    }
  }

  return {
    indexJson: JSON.stringify({ v: 5, entries }, null, 2) + '\n',
    storyIndexJson: JSON.stringify({ stories: modules }, null, 2) + '\n',
    count,
  };
}
