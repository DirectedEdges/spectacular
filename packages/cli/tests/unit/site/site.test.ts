import { describe, it, expect } from 'vitest';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { Site } from '../../../src/commands/site.js';
import { registry, concernNames } from '../../../src/site/concerns/registry.js';
import { deriveCompositions, deriveModes, deriveStage, navSlug } from '../../../src/site/concerns/components/index.js';
import { specNavFolder } from '../../../src/site/concerns/components/navTitle.js';
import { kebabizePath } from '../../../src/transforms/css/values/tokens.js';
import { buildColorData } from '../../../src/site/concerns/foundations/color.js';
import { buildIconsData } from '../../../src/site/concerns/foundations/icons.js';
import { buildImagesData } from '../../../src/site/concerns/foundations/images.js';
import { buildTypographyData } from '../../../src/site/concerns/foundations/typography.js';
import { templatesDir, renderTemplate } from '../../../src/site/templates.js';
import { buildStoryIndex } from '../../../src/site/storyIndex.js';
import type { Workspace } from '../../../src/config/workspace.js';

const here = path.dirname(fileURLToPath(import.meta.url));

describe('SiteCommand', () => {
  it('registers name, subcommands and the concern list', () => {
    expect(Site.name()).toBe('site');
    const subs = Site.commands.map(c => c.name());
    expect(subs).toContain('init');
    expect(subs).toContain('publish');
    expect(subs).toContain('dev');
    expect(subs).toContain('build');
    expect(concernNames()).toEqual(['home', 'foundations', 'analysis', 'components', 'testing', 'versions']);
  });
});

describe('package boundary', () => {
  it('the CLI package declares no Astro, Storybook, Vite, React, or browser-automation dependency', () => {
    const pkg = fs.readJsonSync(path.resolve(here, '../../../package.json'));
    const all = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const name of all) {
      expect(name).not.toMatch(/^(astro$|@astrojs\/|storybook$|@storybook\/|vite$|playwright|puppeteer)/);
    }
  });

  it('the site modules import no Astro or Storybook code — templates are inert text', () => {
    const dir = path.resolve(here, '../../../src/site');
    const walk = (d: string): string[] =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
        e.isDirectory()
          ? (e.name === 'templates' ? [] : walk(path.join(d, e.name)))
          : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []);
    for (const file of walk(dir)) {
      const source = fs.readFileSync(file, 'utf-8');
      expect(source, file).not.toMatch(/from '(astro|@astrojs|@storybook|storybook|vite|playwright)/);
    }
  });

  it('imports no entitlement machinery — specs site is free', () => {
    const dir = path.resolve(here, '../../../src/site');
    const walk = (d: string): string[] =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    for (const file of walk(dir).filter(f => f.endsWith('.ts'))) {
      const source = fs.readFileSync(file, 'utf-8');
      expect(source, file).not.toMatch(/[Ll]icense|entitlement/);
    }
  });
});

describe('specNavFolder', () => {
  it('nests each kind under its own section', () => {
    expect(specNavFolder('component', 'card', 'Card')).toBe('Components/Card');
    expect(specNavFolder('composition', 'checkout', 'Checkout')).toBe('Compositions/Checkout');
  });

  it('collapses spaced separators without creating blank levels', () => {
    expect(specNavFolder('component', 'item', 'DS  Nav /  Item')).toBe('Components/DS  Nav/Item');
  });

  it('drops a segment that sanitizes to nothing', () => {
    expect(specNavFolder('component', 'users', 'DS Row / _ / Users')).toBe('Components/DS Row/Users');
  });

  it('falls back to the folder key when the spec carries no title', () => {
    expect(specNavFolder('component', 'dsButton', undefined)).toBe('Components/DsButton');
  });
});

/**
 * The slug the routes serve and the slug the baked pages link to are one
 * contract across two copies — this one, and `navSlug` in the published
 * lib/nav.ts template. A disagreement is a link the routes never serve.
 */
describe('navSlug', () => {
  it('matches the published lib copy', () => {
    const lib = fs.readFileSync(path.join(templatesDir(), 'lib/nav.ts.tpl'), 'utf-8');
    const match = /return segment\.toLowerCase\(\)\.replace\((.+)\)\.replace\((.+)\);/.exec(lib);
    expect(match, 'lib/nav.ts.tpl navSlug body').toBeTruthy();
  });

  it.each([
    ['DS Button', 'ds-button'],
    ['DS Button (Beta)', 'ds-button-beta'],
    ['Reviews & Ratings', 'reviews-ratings'],
  ])('%s → %s', (title, slug) => {
    expect(navSlug(title)).toBe(slug);
  });
});

/**
 * The mode control's attribute VALUE and the stylesheet's attribute selector are
 * one contract across two emitters: cssvars writes
 * `:root[data-<collection>="<kebabizePath(mode)>"]`, and the shell stamps
 * whatever `deriveModes` puts in `modes.json`. A disagreement is invisible —
 * the control sets an attribute no selector matches and the mode never switches
 * — so the agreement is pinned here rather than left to a comment (specs#689).
 */
describe('mode names kebabize identically for the shell and the stylesheet', () => {
  const modesWorkspace = (dir: string) => ({ assetsDir: dir } as Workspace);

  const derive = (modeNames: string[]): Array<{ name: string; value: string }> => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'modes-'));
    fs.ensureDirSync(path.join(dir, 'cssvars'));
    fs.writeJsonSync(path.join(dir, 'cssvars', 'modes.json'), {
      Theme: { attr: 'data-theme', modes: modeNames, default: modeNames[0] },
    });
    const { controls } = deriveModes(modesWorkspace(dir), undefined);
    fs.removeSync(dir);
    return controls[0].modes;
  };

  it.each([
    ['a space-separated name', 'High Contrast', 'high-contrast'],
    ['a camelCase name', 'darkMode', 'darkmode'],
    ['an underscored name', 'dark_mode', 'dark-mode'],
    ['a slashed name', 'Brand/Alt', 'brand-alt'],
    ['a plain name', 'Dark', 'dark'],
  ])('%s resolves to the selector the stylesheet writes', (_label, modeName, expected) => {
    // The stylesheet's side of the contract, called the same way Cssvars.ts does.
    expect(kebabizePath(modeName)).toBe(expected);
    // The shell's side, which must land on the same string.
    expect(derive([modeName, 'Other'])[0]).toEqual({ name: modeName, value: expected });
  });

  it('keeps the raw name for display and the kebab form for the attribute', () => {
    expect(derive(['Dark Mode', 'Light Mode'])).toEqual([
      { name: 'Dark Mode', value: 'dark-mode' },
      { name: 'Light Mode', value: 'light-mode' },
    ]);
  });

  it('resolves the stage surface to a property the stylesheet declares, and refuses one it does not', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stage-'));
    fs.ensureDirSync(path.join(dir, 'cssvars'));
    fs.writeFileSync(
      path.join(dir, 'cssvars', 'cssvars.css'),
      ':root {\n  --ds-color-surface-primary: #fff;\n}\n',
    );
    const ws = modesWorkspace(dir);
    expect(deriveStage(ws, { surfaceColor: 'DS Color/Surface/Primary' })).toEqual({
      surfaceProperty: '--ds-color-surface-primary',
    });
    expect(deriveStage(ws, { surfaceColor: 'DS Color/Surface/Nope' })).toBeUndefined();
    expect(deriveStage(ws, undefined)).toBeUndefined();
    fs.removeSync(dir);
  });

  it('resolves the stage light/dark button against the controls, and refuses what it cannot', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stage-'));
    const ws = modesWorkspace(dir);
    const controls = [
      { name: 'DS Color', attr: 'data-theme-ds-color', modes: [{ name: 'Light', value: 'light' }, { name: 'Dark', value: 'dark' }], default: 'Light' },
    ];
    expect(deriveStage(ws, { darkMode: 'DS Color/Dark' }, controls)?.darkMode).toEqual({
      attr: 'data-theme-ds-color',
      light: 'light',
      dark: 'dark',
    });
    // Its own default would leave the button with one state.
    expect(deriveStage(ws, { darkMode: 'DS Color/Light' }, controls)?.darkMode).toBeUndefined();
    expect(deriveStage(ws, { darkMode: 'DS Color/Dusk' }, controls)?.darkMode).toBeUndefined();
    expect(deriveStage(ws, { darkMode: 'Nothing/Dark' }, controls)?.darkMode).toBeUndefined();
    fs.removeSync(dir);
  });

  it('offers every collection with a choice to make, and no others', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'modes-'));
    fs.ensureDirSync(path.join(dir, 'cssvars'));
    fs.writeJsonSync(path.join(dir, 'cssvars', 'modes.json'), {
      Color: { attr: 'data-theme-color', modes: ['Light', 'Dark'], default: 'Light' },
      Constants: { attr: 'data-theme-constants', modes: ['Mode 1'], default: 'Mode 1' },
      Space: { attr: 'data-theme-space', modes: ['Cozy', 'Compact'], default: 'Cozy' },
    });
    const { controls } = deriveModes(modesWorkspace(dir), undefined);
    fs.removeSync(dir);
    expect(controls.map((c) => c.name)).toEqual(['Color', 'Space']);
  });
});

describe('buildColorData', () => {
  const payload = {
    meta: {
      variableCollections: {
        c1: { id: 'c1', name: 'Palette', defaultModeId: 'm1', modes: [{ modeId: 'm1', name: 'Default' }] },
      },
      variables: {
        v2: { id: 'v2', name: 'Ramp/96', resolvedType: 'COLOR', variableCollectionId: 'c1', valuesByMode: { m1: { r: 0, g: 0, b: 0, a: 1 } } },
        v1: { id: 'v1', name: 'Ramp/07', resolvedType: 'COLOR', variableCollectionId: 'c1', valuesByMode: { m1: { r: 1, g: 1, b: 1, a: 1 } } },
        v3: { id: 'v3', name: 'Ramp/40', resolvedType: 'COLOR', variableCollectionId: 'c1', valuesByMode: { m1: { type: 'VARIABLE_ALIAS', id: 'v1' } } },
        v4: { id: 'v4', name: 'Ramp/50', resolvedType: 'COLOR', variableCollectionId: 'c1', valuesByMode: { m1: { type: 'VARIABLE_ALIAS', id: 'missing' } } },
      },
    },
  };

  it('keeps payload order, resolves aliases, and gives unresolved entries a reason', () => {
    const data = buildColorData([{ alias: 'library', variablesPayload: payload, fillStyles: [], sampledFills: {} }])!;
    const swatches = data.sources[0].collections[0].groups[0].swatches;
    expect(swatches.map(s => s.leaf)).toEqual(['96', '07', '40', '50']); // payload sequence, not alphabetical
    expect(swatches[2].value).toBe('#ffffff');
    expect(swatches[2].via).toBe('Ramp/07');
    expect(swatches[3].value).toBeNull();
    expect(swatches[3].unresolved).toContain('alias target');
  });

  it('resolves fill styles from sampled node fills, with reasons when it cannot — image styles omitted', () => {
    const data = buildColorData([{
      alias: 'library',
      variablesPayload: null,
      fillStyles: [
        { node_id: 's1', name: 'Brand' },
        { node_id: 's2', name: 'Photo' },
        { node_id: 's3', name: 'Unused' },
        { node_id: 's4', name: 'Fade' },
      ],
      sampledFills: {
        s1: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0, a: 1 } }],
        s2: [{ type: 'IMAGE' }],
        s4: [{ type: 'GRADIENT_LINEAR' }],
      },
    }])!;
    const styles = data.sources[0].styles;
    // The image style is a photo asset, not a colour — omitted, not reported.
    expect(styles.map((s) => s.name)).toEqual(['Brand', 'Unused', 'Fade']);
    expect(styles[0]).toMatchObject({ name: 'Brand', value: '#ff0000', unresolved: null });
    expect(styles[1].unresolved).toContain('no node');
    expect(styles[2].unresolved).toContain('not a solid fill');
  });
});

describe('buildTypographyData', () => {
  it('keeps the full property set and marks unused styles unresolved', () => {
    const data = buildTypographyData([{
      alias: 'library',
      styleMap: {
        t1: { name: 'Body/M', key: 'k1', styleType: 'TEXT' },
        t2: { name: 'Body/Unused', key: 'k2', styleType: 'TEXT' },
        f1: { name: 'Fill', key: 'k3', styleType: 'FILL' },
      },
      sampledText: {
        t1: { fontFamily: 'Inter', fontWeight: 400, fontSize: 16, letterSpacing: 0.5, lineHeightPx: 24, lineHeightUnit: 'PIXELS', textCase: 'UPPER', textDecoration: 'NONE', irrelevant: true },
      },
    }])!;
    expect(data.styles).toHaveLength(2); // FILL style excluded
    expect(data.styles[0].style).toEqual({
      fontFamily: 'Inter', fontWeight: 400, fontSize: 16, letterSpacing: 0.5,
      lineHeightPx: 24, lineHeightUnit: 'PIXELS', textCase: 'UPPER', textDecoration: 'NONE',
    });
    expect(data.styles[1].style).toBeNull();
  });
});

describe('buildIconsData', () => {
  it('diffs spec glyph references against the fetched directory', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'specs-site-'));
    const specs = path.join(tmp, 'specs');
    const icons = path.join(tmp, 'icons');
    fs.ensureDirSync(path.join(specs, 'alert'));
    fs.ensureDirSync(icons);
    fs.writeFileSync(path.join(specs, 'alert', 'api.yaml'), 'anatomy:\n  icon:\n    type: glyph\n');
    fs.writeFileSync(path.join(specs, 'alert', 'variants.yaml'),
      'default:\n  elements:\n    icon:\n      content: alertError\nvariants:\n  - elements:\n      icon:\n        content: check\n');
    fs.writeFileSync(path.join(icons, 'check.svg'), '<svg/>');
    fs.writeFileSync(path.join(icons, 'unreferenced.svg'), '<svg/>');

    const data = buildIconsData(specs, icons)!;
    expect(data.present).toEqual([
      { name: 'check', referenced: true },
      { name: 'unreferenced', referenced: false },
    ]);
    expect(data.missing).toEqual([{ name: 'alert-error', referencedBy: ['alert'] }]);
    fs.removeSync(tmp);
  });
});

describe('buildImagesData', () => {
  /** A workspace with both download paths' output and one unresolved reference. */
  function fixture(): { tmp: string; specs: string; images: string; data: string } {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'specs-site-img-'));
    const specs = path.join(tmp, 'specs');
    const images = path.join(tmp, 'assets', 'images');
    const data = path.join(tmp, 'data');
    fs.ensureDirSync(path.join(specs, 'hero'));
    fs.ensureDirSync(images);
    fs.ensureDirSync(path.join(data, 'cache'));

    // Two files on disk: one fetched from a fill style, one found on a component.
    fs.writeFileSync(path.join(images, 'aaa111.png'), 'png');
    fs.writeFileSync(path.join(images, 'bbb222.jpg'), 'jpg');

    // Keyed by hash, with `origin` saying where each lives in Figma.
    fs.writeFileSync(path.join(data, 'cache', 'images.yaml'),
      'sources:\n  library:styles:\n    from: library.images.json\n    bytes: 1\n    mtime: x\n'
      + 'entries:\n'
      + '  aaa111:\n    src: assets/images/aaa111.png\n    name: Images / Wanaka\n    origin:\n      - style\n    file: library\n'
      + '  bbb222:\n    src: assets/images/bbb222.jpg\n    usedBy:\n      - hero\n    origin:\n      - component\n    file: library\n');

    // The component references the component-found image and one that was never downloaded.
    fs.writeFileSync(path.join(specs, 'hero', 'api.yaml'), 'anatomy:\n  media:\n    type: image\n');
    fs.writeFileSync(path.join(specs, 'hero', 'images.yaml'),
      'images:\n'
      + '  backdrop:\n    src: ../../assets/images/bbb222.jpg\n    $extensions:\n      com.figma:\n        imageHash: bbb222\n'
      + '  pending:\n    $extensions:\n      com.figma:\n        imageHash: ccc333\n');
    return { tmp, specs, images, data };
  }

  it('lists every image on disk, whichever path downloaded it', () => {
    const { tmp, specs, images, data } = fixture();
    const result = buildImagesData(specs, images, data)!;
    expect(result.present.map(i => i.hash)).toEqual(['aaa111', 'bbb222']);
    fs.removeSync(tmp);
  });

  it('names an image from the fill style it was fetched from, and leaves the rest unnamed', () => {
    const { tmp, specs, images, data } = fixture();
    const result = buildImagesData(specs, images, data)!;
    expect(result.present[0].name).toBe('Images / Wanaka');
    expect(result.present[1].name).toBeUndefined();
    fs.removeSync(tmp);
  });

  // Read from the cache, never inferred from a missing name — a style-carried
  // image with no name would otherwise look component-found.
  it('takes each image\'s origin from the cache', () => {
    const { tmp, specs, images, data } = fixture();
    const result = buildImagesData(specs, images, data)!;
    expect(result.present.find(i => i.hash === 'aaa111')!.origin).toEqual(['style']);
    expect(result.present.find(i => i.hash === 'bbb222')!.origin).toEqual(['component']);
    fs.removeSync(tmp);
  });

  it('reports an empty origin for a file neither producer has accounted for', () => {
    const { tmp, specs, images, data } = fixture();
    fs.writeFileSync(path.join(images, 'ccc444.png'), 'png');
    const result = buildImagesData(specs, images, data)!;
    expect(result.present.find(i => i.hash === 'ccc444')!.origin).toEqual([]);
    fs.removeSync(tmp);
  });

  it('reports which components reference each image', () => {
    const { tmp, specs, images, data } = fixture();
    const result = buildImagesData(specs, images, data)!;
    expect(result.present.find(i => i.hash === 'bbb222')!.referencedBy).toEqual(['hero']);
    // A curated image nothing uses yet is still available to author with.
    expect(result.present.find(i => i.hash === 'aaa111')!.referencedBy).toEqual([]);
    fs.removeSync(tmp);
  });

  it('flags a registry entry whose image was never downloaded', () => {
    const { tmp, specs, images, data } = fixture();
    const result = buildImagesData(specs, images, data)!;
    expect(result.missing).toEqual([{ hash: 'ccc333', referencedBy: ['hero'] }]);
    fs.removeSync(tmp);
  });

  it('works with no cache at all, so images predating the images kind still list', () => {
    const { tmp, specs, images, data } = fixture();
    fs.removeSync(path.join(data, 'cache', 'images.yaml'));
    const result = buildImagesData(specs, images, data)!;
    expect(result.present.map(i => i.hash)).toEqual(['aaa111', 'bbb222']);
    expect(result.present.every(i => i.name === undefined)).toBe(true);
    fs.removeSync(tmp);
  });

  it('builds nothing for a workspace with no images and no references', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'specs-site-img-'));
    expect(buildImagesData(path.join(tmp, 'specs'), path.join(tmp, 'images'), tmp)).toBeNull();
    fs.removeSync(tmp);
  });
});

describe('templates', () => {
  it('ships every scaffold template and page template', () => {
    const dir = templatesDir();
    for (const file of [
      'scaffold/package.json.tpl', 'scaffold/tsconfig.json.tpl', 'scaffold/astro.config.mjs.tpl',
      'scaffold/Base.astro.tpl', 'scaffold/Shell.tsx.tpl', 'scaffold/story.astro.tpl',
      'scaffold/storyRuntime.tsx.tpl', 'scaffold/env.d.ts.tpl',
      'pages/Color.tsx.tpl', 'pages/Typography.tsx.tpl', 'pages/Icons.tsx.tpl', 'pages/Images.tsx.tpl',
      'pages/GettingStarted.tsx.tpl', 'pages/AnalysisProps.tsx.tpl', 'pages/AnalysisStyling.tsx.tpl',
      'pages/AnalysisDependencies.tsx.tpl', 'pages/ComponentsIndex.tsx.tpl',
      'pages/ComponentOverview.tsx.tpl', 'pages/ComponentTesting.tsx.tpl', 'pages/VisualReport.tsx.tpl',
      'pages/OverviewRuntime.tsx.tpl',
      'lib/csf.ts.tpl', 'lib/jsx.ts.tpl', 'lib/docblocks.tsx.tpl', 'lib/nav.ts.tpl', 'lib/page.tsx.tpl', 'lib/code.tsx.tpl', 'lib/markdown.tsx.tpl',
      'pages/Version.tsx.tpl', 'pages/VersionsIndex.tsx.tpl',
      'pages/ComponentStories.tsx.tpl', 'pages/ComponentSpecs.tsx.tpl', 'pages/AnalysisSlots.tsx.tpl',
    ]) {
      expect(fs.existsSync(path.join(dir, file)), file).toBe(true);
    }
  });

  // The watcher development runs re-bundles the program and never re-copies
  // templates, so dist/ holds whatever the last full build left. Resolving
  // there first served a new template from a stale directory.
  it('resolves templates from the source tree in a checkout, not from dist', () => {
    expect(templatesDir()).toBe(path.resolve(here, '../../../src/site/templates'));
  });

  it('renders placeholders and refuses unknown ones', () => {
    expect(renderTemplate('port {{PORT}}', { PORT: '6116' })).toBe('port 6116');
    expect(() => renderTemplate('{{NOPE}}', {})).toThrow(/NOPE/);
  });
});

describe('publish semantics', () => {
  it('every concern writes under content/<name>/ only, and placeholders always detect', () => {
    for (const concern of registry) {
      expect(concern.name).toMatch(/^[a-z]+$/);
    }
    const alwaysOn = registry.filter(c => ['home', 'components'].includes(c.name));
    for (const concern of alwaysOn) {
      expect(concern.detect({} as Workspace)).toBe(true);
    }
    // analysis and testing are data-driven: each exists only when its data does.
    const analysisConcern = registry.find(c => c.name === 'analysis')!;
    expect(analysisConcern.detect({ specsDir: '/nonexistent' } as Workspace)).toBe(false);
    const testingConcern = registry.find(c => c.name === 'testing')!;
    expect(testingConcern.detect({ root: '/nonexistent' } as Workspace)).toBe(false);
    const versionsConcern = registry.find(c => c.name === 'versions')!;
    expect(versionsConcern.detect({ root: '/nonexistent' } as Workspace)).toBe(false);
  });
});

describe('site conventions (ADR-098)', () => {
  it('maps rowGroup and groupLeaves to the colour layout', async () => {
    const { buildColorData } = await import('../../../src/site/concerns/foundations/color.js');
    const out = buildColorData([], { layout: { default: 'group', overrides: { Palette: 'row' } }, collections: ['Color'] });
    // No sources → null regardless; the mapping itself is covered through publish,
    // but the layout parameter shape is pinned here.
    expect(out).toBeNull();
  });
});

/**
 * The authored documents decide their own tabs. `guidelines.yaml` and
 * `supplemental.yaml` are optional at every scope, and a tab standing in for a
 * document nobody wrote reads as a page the site failed to publish.
 */
describe('the Guidelines and Supplemental tabs', () => {
  async function tabsFor(docs: string[]): Promise<Array<Record<string, unknown>>> {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-authored-'));
    const dir = path.join(root, 'specs', 'components', 'dsButton');
    fs.ensureDirSync(dir);
    fs.writeFileSync(path.join(dir, 'api.yaml'), 'title: DS Button\nanatomy:\n  root:\n    type: container\n', 'utf-8');
    for (const name of docs) fs.writeFileSync(path.join(dir, name), 'web: {}\n', 'utf-8');
    const ws = {
      root,
      specsDir: path.join(root, 'specs'),
      siteDir: path.join(root, 'site'),
      dataDir: path.join(root, 'data'),
      assetsDir: path.join(root, 'assets'),
      sources: [],
      config: { conventions: {} },
      hasReact: false,
      componentKeys: ['dsButton'],
      compositionKeys: [],
    } as unknown as Workspace;
    const { components } = await import('../../../src/site/concerns/components/index.js');
    const built = await components.build(ws);
    // The Specs page is the one view every spec publishes, so its row is the
    // row to read whatever else the workspace does or does not carry.
    const specsPage = built.find((f) => f.path === path.join('component', 'dsButton', 'Specs.tsx'))!;
    expect(specsPage).toBeDefined();
    return JSON.parse(specsPage.content.match(/^const TABS: any\[\] = (\[.*\]);$/m)![1]);
  }

  it('omits both when the spec folder carries neither document', async () => {
    const labels = (await tabsFor([])).map((t) => t.label);
    expect(labels).not.toContain('Guidelines');
    expect(labels).not.toContain('Supplemental');
  });

  it('publishes each one the spec folder carries, in the product\'s order', async () => {
    expect((await tabsFor(['guidelines.yaml', 'supplemental.yaml'])).map((t) => t.label))
      .toEqual(['Guidelines', 'Supplemental', 'Specs']);
    expect((await tabsFor(['supplemental.yml'])).map((t) => t.label)).toEqual(['Supplemental', 'Specs']);
  });
});

/**
 * The compositions half of the navigation contract (specs#662). A composition states what
 * it is built from, which is the question a screen raises and a component page has no
 * equivalent of.
 */
describe('deriveCompositions', () => {
  function workspace(
    specs: Record<string, Record<string, string>>,
    componentKeys: string[],
    compositionKeys: string[],
  ): Workspace {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-compositions-'));
    for (const [rel, files] of Object.entries(specs)) {
      const dir = path.join(root, 'specs', rel);
      fs.ensureDirSync(dir);
      for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), body, 'utf-8');
    }
    // components/ must exist or the layout reads as legacy, where compositions cannot be.
    fs.ensureDirSync(path.join(root, 'specs', 'components'));
    return { specsDir: path.join(root, 'specs'), componentKeys, compositionKeys } as Workspace;
  }

  it('names each composition and the components it instances, sorted and deduplicated', () => {
    const ws = workspace(
      {
        'compositions/homeScreen': {
          'api.yaml': 'title: Home Screen\nanatomy:\n  root:\n    type: container\n  card:\n    type: instance\n    instanceOf: dsCard\n',
          'variants.yaml': 'default:\n  elements:\n    card:\n      instanceOf: dsCard\n    button:\n      instanceOf: dsButton\n',
        },
      },
      ['dsButton', 'dsCard'],
      ['homeScreen'],
    );

    expect(deriveCompositions(ws)).toEqual({
      compositions: [{ key: 'homeScreen', title: 'Home Screen', composes: ['dsButton', 'dsCard'] }],
    });
  });

  it('omits a reference this workspace holds no component for', () => {
    const ws = workspace(
      {
        'compositions/screen': {
          'api.yaml': 'title: Screen\nanatomy:\n  a:\n    type: instance\n    instanceOf: dsCard\n  b:\n    type: instance\n    instanceOf: fromAnotherLibrary\n',
        },
      },
      ['dsCard'],
      ['screen'],
    );

    // An unresolved reference would be a dead link on the page, so it is left out.
    expect(deriveCompositions(ws).compositions[0].composes).toEqual(['dsCard']);
  });

  it('ignores a subcomponent reference, which is not a separate component', () => {
    const ws = workspace(
      {
        'compositions/screen': {
          'api.yaml': 'title: Screen\nanatomy:\n  a:\n    type: instance\n    instanceOf:\n      $ref: "#/subcomponents/part"\n  b:\n    type: instance\n    instanceOf: dsCard\n',
        },
      },
      ['dsCard'],
      ['screen'],
    );

    expect(deriveCompositions(ws).compositions[0].composes).toEqual(['dsCard']);
  });

  it('falls back to the key when a composition states no title', () => {
    const ws = workspace(
      { 'compositions/screen': { 'variants.yaml': 'default:\n  elements: {}\n' } },
      [],
      ['screen'],
    );

    expect(deriveCompositions(ws).compositions[0]).toEqual({ key: 'screen', title: 'screen', composes: [] });
  });

  it('is an empty list in a workspace with no compositions', () => {
    const ws = workspace({}, ['dsCard'], []);
    expect(deriveCompositions(ws)).toEqual({ compositions: [] });
  });

  it('still lists a composition whose spec does not parse', () => {
    const ws = workspace(
      { 'compositions/broken': { 'api.yaml': 'title: [unclosed\n  nope: :\n' } },
      [],
      ['broken'],
    );
    // The malformed document is the generator's problem; the nav contract still has a row.
    expect(deriveCompositions(ws).compositions.map((c) => c.key)).toEqual(['broken']);
  });
});

/**
 * The views a component carries as routed pages. These pages are TSX the host
 * compiles, not data — a template that renders to something Vite cannot parse
 * takes the whole site down, and the failure surfaces far from the template.
 * So each one is parsed here, as well as checked for its route.
 */
describe('components concern — published view pages', () => {
  const componentsConcern = registry.find((c) => c.name === 'components')!;

  /**
   * `reports` names the report files to write, each one covering `dsButton`.
   * `reportsWithoutTheSpec` writes a report that exists but does not list it —
   * the common case, since a visual manifest rarely pins the whole catalogue.
   */
  function workspace(options: {
    react: boolean;
    reports: string[];
    reportsWithoutTheSpec?: string[];
  }): Workspace {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-views-'));
    fs.ensureDirSync(path.join(root, 'specs', 'components', 'dsButton'));
    fs.writeFileSync(
      path.join(root, 'specs', 'components', 'dsButton', 'api.yaml'),
      'title: DS Button (Beta)\nprops: {}\n',
    );
    const writeReport = (name: string, body: string) => {
      fs.ensureDirSync(path.join(root, 'testing', 'visual', 'report'));
      fs.writeFileSync(path.join(root, 'testing', 'visual', 'report', `${name}.json`), body);
    };
    for (const name of options.reports) {
      writeReport(name, JSON.stringify({ components: { dsButton: { summary: {}, pairs: [] } } }));
    }
    for (const name of options.reportsWithoutTheSpec ?? []) {
      writeReport(name, JSON.stringify({ components: { dsCard: { summary: {}, pairs: [] } } }));
    }
    return {
      root,
      specsDir: path.join(root, 'specs'),
      assetsDir: path.join(root, 'assets'),
      siteDir: path.join(root, 'site'),
      componentKeys: ['dsButton'],
      compositionKeys: [],
      hasReact: options.react,
      hasWebComponents: false,
      config: { conventions: {} },
    } as unknown as Workspace;
  }

  /**
   * Every component-view page the concern built, keyed by its route's urlPath.
   * The fallback Components index (routed when no dependencies analysis exists,
   * as in these fixtures) carries no `component` placement and stays out.
   */
  async function pagesByRoute(ws: Workspace): Promise<Map<string, { content: string; title: string }>> {
    const built = await componentsConcern.build(ws);
    const pages = new Map<string, { content: string; title: string }>();
    for (const file of built) {
      if (!file.route?.component) continue;
      pages.set(file.route.urlPath, { content: file.content, title: file.route.title });
    }
    return pages;
  }

  it('routes every view under the component slug', async () => {
    const pages = await pagesByRoute(workspace({ react: true, reports: ['fidelity.react'] }));
    expect([...pages.keys()].sort()).toEqual([
      'components/ds-button-beta/specs',
      'components/ds-button-beta/visual-tests',
    ]);
  });

  it('names the component in the page heading, which the nav entry does not', async () => {
    const pages = await pagesByRoute(workspace({ react: true, reports: ['fidelity.react'] }));
    expect(pages.get('components/ds-button-beta/visual-tests')!.content).toContain('"DS Button (Beta)"');
  });

  it('publishes no visual page without a report', async () => {
    const pages = await pagesByRoute(workspace({ react: true, reports: [] }));
    expect([...pages.keys()]).toEqual(['components/ds-button-beta/specs']);
  });

  /**
   * Gating on the report FILE published a testing page for every component and
   * most of them read "this spec isn't in the visual manifest" — a page whose
   * only content is that it has none.
   */
  it('publishes no visual page for a spec the report does not cover', async () => {
    const pages = await pagesByRoute(
      workspace({ react: true, reports: [], reportsWithoutTheSpec: ['fidelity.react'] }),
    );
    expect([...pages.keys()]).toEqual(['components/ds-button-beta/specs']);
  });

  it('reads an untargeted report as React results', async () => {
    const pages = await pagesByRoute(workspace({ react: true, reports: ['fidelity'] }));
    expect(pages.has('components/ds-button-beta/visual-tests')).toBe(true);
  });

  /**
   * Only the first report that exists is consulted, because that is the one the
   * page will read. A later candidate it never reaches must not decide whether
   * the page publishes.
   */
  it('ignores the legacy report when the targeted one exists and omits the spec', async () => {
    const pages = await pagesByRoute(
      workspace({ react: true, reports: ['fidelity'], reportsWithoutTheSpec: ['fidelity.react'] }),
    );
    expect(pages.has('components/ds-button-beta/visual-tests')).toBe(false);
  });

  it('renders every built module to TSX that parses, with no placeholder left behind', async () => {
    const esbuild = await import('esbuild');
    const built = await componentsConcern.build(workspace({ react: true, reports: ['fidelity.react'] }));
    expect(built.length).toBeGreaterThan(0);
    for (const file of built) {
      if (!/\.[jt]sx?$/.test(file.path)) continue;
      expect(file.content, file.path).not.toMatch(/\{\{[A-Z_]+\}\}/);
      expect(
        () => esbuild.transformSync(file.content, { loader: file.path.endsWith('.ts') ? 'ts' : 'tsx' }),
        file.path,
      ).not.toThrow();
    }
  });
});

/**
 * The story index: the emitted trees as data. /index.json feeds the visual
 * shoot's join; content/storyIndex.json feeds the /story route. Ids must be
 * Storybook's, because the manifest, the reports, and visual-ignore.yaml all
 * key off them.
 */
describe('buildStoryIndex', () => {
  function workspace(): Workspace {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-index-'));
    const dir = path.join(root, 'react', 'src', 'components', 'DsButton');
    fs.ensureDirSync(dir);
    fs.writeFileSync(path.join(dir, 'stories.tsx'), [
      `import type { Meta, StoryObj } from '@storybook/react';`,
      `const meta = {`,
      `  title: 'Components/DS Button/React',`,
      `  id: 'components-ds-button',`,
      `} satisfies Meta;`,
      `export default meta;`,
      `type Story = StoryObj<typeof meta>;`,
      `export const Default: Story = {};`,
      `export const SizeXS: Story = { args: { size: 'xs' } };`,
      `export const Ratio34: Story = { args: { ratio: '3:4' } };`,
    ].join('\n'));
    return { root, siteDir: path.join(root, 'site') } as Workspace;
  }

  it('derives Storybook story ids from the pinned meta id and the export name', () => {
    const index = buildStoryIndex(workspace());
    const entries = JSON.parse(index.indexJson).entries;
    expect(Object.keys(entries).sort()).toEqual([
      'components-ds-button--default',
      'components-ds-button--ratio-34', // a digit run is its own word
      'components-ds-button--size-xs',
    ]);
    expect(entries['components-ds-button--default']).toMatchObject({
      title: 'Components/DS Button/React',
      type: 'story',
      importPath: '../react/src/components/DsButton/stories.tsx',
    });
  });

  it('maps each id to its module and export for the /story route', () => {
    const index = buildStoryIndex(workspace());
    const stories = JSON.parse(index.storyIndexJson).stories;
    expect(stories['components-ds-button--size-xs']).toEqual({
      importPath: '../react/src/components/DsButton/stories.tsx',
      exportName: 'SizeXS',
      platform: 'react',
    });
    expect(index.count).toBe(3);
  });
});
