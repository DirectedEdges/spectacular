import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { analysis as analysisConcern, discoverAnalyses } from '../../../src/storybook/concerns/analysis/index.js';
import type { Workspace } from '../../../src/storybook/workspace.js';

let dir: string;

function ws(): Workspace {
  return { specsDir: dir } as Workspace;
}

describe('analysis concern discovery', () => {
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'specs-analysis-'));
    fs.mkdirSync(path.join(dir, 'components'), { recursive: true });
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('groups top-level files by their id prefix', () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'props.yaml'), 'a: 1');
    fs.writeFileSync(path.join(analysis, 'styling.byToken.yaml'), 'a: 1');
    fs.writeFileSync(path.join(analysis, 'styling.byComponent.yaml'), 'a: 1');
    fs.writeFileSync(path.join(analysis, 'notes.md'), 'skip');
    expect(discoverAnalyses(ws())).toEqual([
      { id: 'props', title: 'Props', files: ['props.yaml'] },
      { id: 'styling', title: 'Styling', files: ['styling.byComponent.yaml', 'styling.byToken.yaml'] },
    ]);
  });

  it('lists a subdirectory\'s files under its id, index first', () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(path.join(analysis, 'foundations'), { recursive: true });
    fs.writeFileSync(path.join(analysis, 'foundations.yaml'), 'summary: {}');
    fs.writeFileSync(path.join(analysis, 'foundations', 'color.yaml'), 'tokens: []');
    fs.writeFileSync(path.join(analysis, 'foundations', 'icons.yaml'), 'icons: []');
    expect(discoverAnalyses(ws())).toEqual([
      {
        id: 'foundations',
        title: 'Foundations',
        files: ['foundations.yaml', 'foundations/color.yaml', 'foundations/icons.yaml'],
      },
    ]);
  });

  it('returns nothing without an analysis directory', () => {
    expect(discoverAnalyses(ws())).toEqual([]);
  });
});

describe('analysis concern build', () => {
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'specs-analysis-'));
    fs.mkdirSync(path.join(dir, 'components'), { recursive: true });
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('bakes the parsed props analysis into the Props report page', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'props.yaml'), [
      'summary:',
      '  totalProps: 1',
      '  totalComponents: 1',
      '  uniquePropNames: 1',
      '  typeDistribution:',
      '    enum: 1',
      'propNameFrequency:',
      '  - name: size',
      '    occurrences: 1',
      '    components: [dsBadge]',
      '    types: [string]',
      'propTypes:',
      '  size:',
      '    dsBadge: enum',
      'typeDiscordance: []',
      'enumDiscordance: []',
      'booleanNamingPatterns: { isPrefix: 0, hasPrefix: 0, canPrefix: 0, bare: 0 }',
      'apiSurface:',
      '  - { component: dsBadge, props: 1, enumValues: 2, slots: 0, booleans: 0 }',
      'slots: []',
    ].join('\n'));
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Props.stories.tsx');
    expect(page).toBeDefined();
    // The data arrives inline — parsed from YAML, no fetch and no YAML in the page.
    expect(page!.content).toContain('"propTypes":{"size":{"dsBadge":"enum"}}');
    expect(page!.content).not.toContain('fetch(');
    // Report-only: the Specs tab and its placeholder copy are gone from Props.
    expect(page!.content).not.toContain('Specs');
  });

  it('builds the Props page from a partial file — missing sections default, never crash', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    // A hand-edited or truncated file: only a summary, every other section absent.
    fs.writeFileSync(path.join(analysis, 'props.yaml'), 'summary:\n  totalProps: 0\n');
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Props.stories.tsx');
    expect(page).toBeDefined();
    expect(page!.content).toContain('"totalProps":0');
  });

  it('bakes both dependency documents into the Dependencies report page', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'dependencies.graph.yaml'), [
      'summary:',
      '  components: 1',
      '  externals: 0',
      '  edges: { instance: 1, slot: 0, example: 0 }',
      '  roots: [dsCard]',
      '  leaves: []',
      '  isolated: []',
      '  cycles: []',
      'nodes:',
      '  dsCard:',
      '    external: false',
      '    kind: component',
      '    dependsOn: 1',
      '    dependedOnBy: 0',
      '    byKind:',
      '      instance: { dependsOn: 1, dependedOnBy: 0 }',
      '      slot: { dependsOn: 0, dependedOnBy: 0 }',
      '      example: { dependsOn: 0, dependedOnBy: 0 }',
      'edges:',
      '  - { from: dsCard, to: dsBadge, kind: instance, elements: [badge], count: 1 }',
    ].join('\n'));
    fs.writeFileSync(path.join(analysis, 'dependencies.byComponent.yaml'),
      'dsCard:\n  directDependents: []\n  transitiveDependents: {}\n  directDependencies: [dsBadge]\n  transitiveDependencies: {}\n  propUsage: {}\n');
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Dependencies.stories.tsx');
    expect(page).toBeDefined();
    expect(page!.content).toContain('"kind":"component"');
    expect(page!.content).toContain('"directDependencies":["dsBadge"]');
    // Report-only: no fetch, and no Specs tab on this page.
    expect(page!.content).not.toContain('fetch(');
  });

  it('keeps the generic dependencies page when only one of the two documents is present', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'dependencies.graph.yaml'), 'summary: {}\n');
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Dependencies.stories.tsx');
    expect(page!.content).toContain('fetch(');
  });

  it('publishes nothing for an analysis without a report', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'naming.yaml'), 'a: 1');
    fs.writeFileSync(path.join(analysis, 'keys.yaml'), 'a: 1');
    const files = await analysisConcern.build(ws());
    expect(files.find((f) => f.path === 'Naming.stories.tsx')).toBeUndefined();
    expect(files.find((f) => f.path === 'Keys.stories.tsx')).toBeUndefined();
    // The index these pages were listed in drops them too.
    expect(JSON.parse(files.find((f) => f.path === 'data/analyses.json')!.content).analyses).toEqual([]);
  });

  it('bakes both styling documents into the Styling report page', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'styling.byToken.yaml'), [
      'variables:',
      '  DS Color/Text/Primary:',
      '    - component: dsBadge',
      '      type: color',
      '      appliedAs: textColor',
      '      appliedTo:',
      '        label: 1',
      'colorStyles: {}',
      'textStyles: {}',
      'effectStyles: {}',
    ].join('\n'));
    fs.writeFileSync(path.join(analysis, 'styling.byComponent.yaml'), [
      'dsBadge:',
      '  variables:',
      '    - name: DS Color/Text/Primary',
      '      type: color',
      '      appliedAs: textColor',
      '      appliedTo:',
      '        label: 1',
      '  colorStyles: []',
      '  textStyles: []',
      '  effectStyles: []',
    ].join('\n'));
    fs.writeFileSync(path.join(analysis, 'styling.unused.yaml'), 'summary: {}');
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Styling.stories.tsx');
    expect(page).toBeDefined();
    // Both documents arrive inline — parsed from YAML, no fetch in the page.
    expect(page!.content).toContain('"DS Color/Text/Primary"');
    expect(page!.content).toContain('"dsBadge"');
    expect(page!.content).not.toContain('fetch(');
    // The unused document stays out of the report.
    expect(page!.content).not.toContain('"summary"');
  });

  it('keeps the generic page for styling when either document is missing', async () => {
    const analysis = path.join(dir, 'analysis');
    fs.mkdirSync(analysis, { recursive: true });
    fs.writeFileSync(path.join(analysis, 'styling.byToken.yaml'), 'variables: {}');
    const files = await analysisConcern.build(ws());
    const page = files.find((f) => f.path === 'Styling.stories.tsx');
    expect(page).toBeDefined();
    expect(page!.content).toContain('fetch(');
  });
});
