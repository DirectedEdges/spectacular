import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const pro = { text: 'Pro', variant: 'tip' };
const experimental = { text: 'Experimental', variant: 'default' };

export default defineConfig({
  site: 'https://spectacular.systems',
  server: { port: 4323 },
  redirects: {
    // The workspace UI moved hosts: Storybook → the generated site (project 058)
    '/storybook/': '/site/',
    '/storybook/overview/': '/site/overview/',
    '/storybook/foundations/': '/site/foundations/',
    '/storybook/components/': '/site/components/',
    '/storybook/analysis/': '/site/foundations/',
    '/storybook/versioning/': '/versioning/',
    '/storybook/customization/': '/site/customization/',
    '/storybook/technical-details/': '/site/technical-details/',
    '/cli/commands/storybook/': '/cli/commands/site/',
    // Page renamed when the glyphs convention outgrew the single name pattern (ADR-103)
    '/settings/glyph-name-pattern/': '/settings/glyphs/',
    // Retired (#849) — per-key CSS claims live in the generated, guard-checked
    // CSS binding; the hand page drifted (#691) and two documents about one
    // mapping is how the drift started.
    '/code/style-mapping/': '/schema/mappings/css/',
    // Retired — the defaults table was redundant with the per-key style pages;
    // the absence-is-ambiguous narrative moved to the mappings Overview
    '/schema/mappings/defaults/': '/schema/mappings/',
    // Retired — content merged into the schema overview
    '/schema/document-map/': '/schema/',
    // The style reference became a tree mirroring the schema's own containment,
    // so a type's page now sits at the path that reaches it. These six had a
    // page at the schema root as well, documenting the same thing twice.
    '/schema/color-object/': '/schema/styles/color-object/',
    '/schema/gradient-value/': '/schema/styles/gradient-value/',
    '/schema/sides/': '/schema/styles/sides/',
    '/schema/typography/': '/schema/styles/typography/',
    '/schema/effects/': '/schema/styles/effects/',
    '/schema/corners/': '/schema/styles/corner-radius/',
    // The three gradient types are documented on the union's own page, side by
    // side, rather than on a page each — see `BRANCH_TYPES` in
    // build-style-pages.mjs. Their own members never had pages that resolved.
    '/schema/styles/gradient-value/linear-gradient/': '/schema/styles/gradient-value/',
    '/schema/styles/gradient-value/radial-gradient/': '/schema/styles/gradient-value/',
    '/schema/styles/gradient-value/angular-gradient/': '/schema/styles/gradient-value/',
    // Their member pages sat in sibling folders at the schema root and moved
    // with them. Listed one by one: a `[...rest]` pattern here is read as a
    // dynamic route and fails the build asking for a `getStaticPaths`, because
    // `redirects` matches literal paths only.
    '/schema/typography/font-family/': '/schema/styles/typography/font-family/',
    '/schema/typography/font-size/': '/schema/styles/typography/font-size/',
    '/schema/typography/font-style/': '/schema/styles/typography/font-style/',
    '/schema/typography/hanging-list/': '/schema/styles/typography/hanging-list/',
    '/schema/typography/hanging-punctuation/': '/schema/styles/typography/hanging-punctuation/',
    '/schema/typography/leading-trim/': '/schema/styles/typography/leading-trim/',
    '/schema/typography/letter-spacing/': '/schema/styles/typography/letter-spacing/',
    '/schema/typography/line-height/': '/schema/styles/typography/line-height/',
    '/schema/typography/list-spacing/': '/schema/styles/typography/list-spacing/',
    '/schema/typography/paragraph-indent/': '/schema/styles/typography/paragraph-indent/',
    '/schema/typography/paragraph-spacing/': '/schema/styles/typography/paragraph-spacing/',
    '/schema/typography/text-case/': '/schema/styles/typography/text-case/',
    '/schema/typography/text-decoration/': '/schema/styles/typography/text-decoration/',
    '/schema/effects/background-blur/': '/schema/styles/effects/background-blur/',
    '/schema/effects/layer-blur/': '/schema/styles/effects/layer-blur/',
    '/schema/effects/shadows/': '/schema/styles/effects/shadows/',
    '/schema/effects/shadows/blur/': '/schema/styles/effects/shadows/blur/',
    '/schema/effects/shadows/color/': '/schema/styles/effects/shadows/color/',
    '/schema/effects/shadows/inset/': '/schema/styles/effects/shadows/inset/',
    '/schema/effects/shadows/offset-x/': '/schema/styles/effects/shadows/offset-x/',
    '/schema/effects/shadows/offset-y/': '/schema/styles/effects/shadows/offset-y/',
    '/schema/effects/shadows/spread/': '/schema/styles/effects/shadows/spread/',
    '/schema/effects/shadows/visible/': '/schema/styles/effects/shadows/visible/',
  },
  integrations: [
    starlight({
      title: 'Spectacular',
      description: 'Generate structured, machine-readable UI component specifications from Figma.',
      // Starlight's default is `/favicon.svg`, which this site never had — so
      // every page linked a 404 until the asset was named here.
      favicon: '/favicon.png',
      // Outlined paths, no webfont. Two files because Starlight renders the logo
      // as an <img>, which cannot inherit the page's text color: `light` carries
      // Starlight's light-theme ink, `dark` carries white.
      logo: {
        light: './src/assets/spectacular-light.svg',
        dark: './src/assets/spectacular-dark.svg',
        replacesTitle: true,
      },
      social: {
        github: 'https://github.com/DirectedEdges/spectacular',
      },
      components: {
        SocialIcons: './src/components/SocialIcons.astro',
        MobileMenuToggle: './src/components/MobileMenuToggle.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        Sidebar: './src/components/Sidebar.astro',
        PageFrame: './src/components/PageFrame.astro',
        Hero: './src/components/Hero.astro',
        Header: './src/components/Header.astro',
        PageTitle: './src/components/PageTitle.astro',
        Footer: './src/components/Footer.astro',
      },
      customCss: ['./src/custom.css'],
      head: [
        {
          tag: 'script',
          content: `
            // Exclusive accordion: only one top-level sidebar section open at a time.
            // Uses ul.top-level > li > details to target only top-level groups,
            // not nested subsections like Processing/Format/Include.
            document.addEventListener('DOMContentLoaded', () => {
              const tops = [...document.querySelectorAll('ul.top-level > li > details')];
              for (const d of tops) {
                d.querySelector(':scope > summary')?.addEventListener('click', () => {
                  requestAnimationFrame(() => {
                    if (!d.open) return;
                    for (const o of tops) {
                      if (o !== d && o.open) {
                        o.open = false;
                        const idx = o.querySelector('sl-sidebar-restore')?.dataset.index;
                        if (idx == null) continue;
                        try {
                          const k = 'sl-sidebar-state';
                          const s = JSON.parse(sessionStorage.getItem(k) || '{}');
                          if (Array.isArray(s.open)) {
                            s.open[parseInt(idx)] = false;
                            sessionStorage.setItem(k, JSON.stringify(s));
                          }
                        } catch {}
                      }
                    }
                  });
                });
              }
            });
          `,
        },
      ],
      sidebar: [
        { label: 'Introduction', slug: '' },
        { label: 'Getting Started', slug: 'cli/getting-started' },
        { label: 'Buy a Pro License', slug: 'overview/licensing' },
        {
          label: 'Schema',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'schema' },
            { label: 'Specification', slug: 'schema/specification' },
            { label: 'Decision Records (ADRs)', slug: 'adr' },
            {
              label: 'Documents',
              collapsed: true,
              items: [
                { label: 'Component API', slug: 'schema/documents/component-api' },
                { label: 'Component Variants', slug: 'schema/documents/component-variants' },
                { label: 'Component Examples', slug: 'schema/documents/component-examples' },
                { label: 'Composition API', slug: 'schema/documents/composition-api' },
                { label: 'Composition Variants', slug: 'schema/documents/composition-variants' },
                { label: 'Composition Examples', slug: 'schema/documents/composition-examples' },
                { label: 'Supplemental', slug: 'schema/documents/supplemental' },
                { label: 'Guidelines', slug: 'schema/documents/guidelines' },
              ],
            },
            {
              label: 'Parts',
              collapsed: true,
              items: [
                { label: 'Anatomy', slug: 'schema/anatomy' },
                { label: 'Children', slug: 'schema/children' },
                { label: 'Component', slug: 'schema/component' },
                { label: 'Composition', slug: 'schema/composition' },
                { label: 'Conditional', slug: 'schema/conditional' },
                { label: 'Conventions', slug: 'schema/conventions' },
                { label: 'Settings', slug: 'schema/settings' },
                { label: 'Elements', slug: 'schema/elements' },
                { label: 'Instance Examples', slug: 'schema/instance-examples' },
                { label: 'Layout', slug: 'schema/layout' },
                { label: 'Metadata', slug: 'schema/metadata' },
                { label: 'Prop Binding', slug: 'schema/prop-binding' },
                { label: 'Prop Configurations', slug: 'schema/prop-configurations' },
                { label: 'Props', slug: 'schema/props' },
                { label: 'Slot Content', slug: 'schema/slot-content' },
                { label: 'Slot Content Reference', slug: 'schema/slot-content-ref' },
                { label: 'Styles', slug: 'schema/styles' },
                { label: 'Subcomponents', slug: 'schema/subcomponents' },
                { label: 'Themes', slug: 'schema/themes' },
                { label: 'Token Reference', slug: 'schema/token-reference' },
                { label: 'Variants', slug: 'schema/variants' },
              ],
            },
            // The 99 generated style pages are not a nav section. They are a
            // containment tree five levels deep, and a sidebar flattens it into
            // a list where `visible` appears three times with nothing to say
            // which is the style key and which are members of `Blur` and
            // `Shadow`. `Styles` is linked in the group above, and the pages
            // reach each other through the `Type` and `Path` sections that name
            // the relationship the sidebar cannot.
            {
              label: 'Conformance',
              collapsed: true,
              items: [
                { label: 'Overview', slug: 'schema/conformance' },
                { label: 'Validator API', slug: 'schema/conformance/validator' },
                { label: 'Conformance Suite', slug: 'schema/conformance/fixtures' },
              ],
            },
            {
              // Cluster pages are deliberately NOT in the nav: a cluster is
              // reached from the platform page's Clusters table or from a key's
              // row, and forty generated rule pages would bury the five pages
              // that matter.
              // Roles and actions are vocabulary the schema defines, not an
              // emitter feature — they belong beside the documents and parts
              // that carry them rather than under the code they produce.
              label: 'Roles',
              collapsed: true,
              items: [
                { label: 'Overview', slug: 'roles' },
                { label: 'Choosing a role', slug: 'roles/choosing' },
                { label: 'Inventory', slug: 'roles/inventory' },
                { label: 'Precedence', slug: 'roles/precedence' },
              ],
            },
            {
              label: 'Actions',
              collapsed: true,
              items: [
                { label: 'Overview', slug: 'actions', badge: experimental },
                { label: 'dismiss', slug: 'actions/dismiss', badge: experimental },
              ],
            },
          ],
        },
        {
          label: 'Figma',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'plugin' },
            { label: 'Figma Best Practices', slug: 'plugin/best-practices' },
            {
              label: 'Sections',
              items: [
                { label: 'Anatomy', slug: 'plugin/anatomy' },
                { label: 'Props', slug: 'plugin/props' },
                { label: 'Layout', slug: 'plugin/layout' },
                { label: 'Modes', slug: 'plugin/modes' },
                { label: 'Styling', slug: 'plugin/styling' },
                { label: 'Data', slug: 'plugin/data' },
              ],
            },
            {
              label: 'Formatting',
              items: [
                { label: 'Multi-Column Layout', slug: 'plugin/multi-column-layout' },
                { label: 'Color', slug: 'plugin/color', badge: pro },
                { label: 'Dark Mode', slug: 'plugin/dark-mode', badge: pro },
                { label: 'Spacing', slug: 'plugin/spacing', badge: pro },
                { label: 'Text', slug: 'plugin/text', badge: pro },
              ],
            },
          ],
        },
        {
          label: 'Specs Pipeline',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'cli' },
            { label: 'Workflows', slug: 'cli/workflows' },
            { label: 'init', slug: 'cli/commands/init' },
            { label: 'fetch', slug: 'cli/commands/fetch' },
            { label: 'scan', slug: 'cli/commands/scan' },
            { label: 'applyCustomTokens', slug: 'cli/commands/apply-custom-tokens' },
            { label: 'generate', slug: 'cli/commands/generate' },
            { label: 'author', slug: 'cli/commands/author' },
            { label: 'validate', slug: 'cli/commands/validate' },
            { label: 'build', slug: 'cli/commands/build' },
            { label: 'run', slug: 'cli/commands/run' },
            { label: 'cache', slug: 'cli/commands/cache' },
            { label: 'bridge', slug: 'cli/commands/bridge' },
            { label: 'render', slug: 'cli/commands/render' },
            { label: 'migrate', slug: 'cli/commands/migrate' },
          ],
        },
        {
          label: 'Code Generation',
          collapsed: true,
          badge: experimental,
          items: [
            { label: 'Overview', slug: 'code' },
            {
              // The mappings answer "what does this spec become on my
              // platform", which is the question this section is about.
              label: 'Platform Mappings',
              collapsed: true,
              items: [
                { label: 'Overview', slug: 'schema/mappings' },
                { label: 'Neutrality', slug: 'schema/platform-neutrality' },
                { label: 'Figma', slug: 'schema/mappings/figma' },
                { label: 'CSS', slug: 'schema/mappings/css' },
                { label: 'React', slug: 'schema/mappings/react' },
                { label: 'Web Components', slug: 'schema/mappings/webcomponents' },
              ],
            },
            { label: 'react', slug: 'cli/commands/react' },
            { label: 'webcomponents', slug: 'cli/commands/webcomponents' },
            // What the two commands write, one page per artifact. Flat rather
            // than grouped: the group added a click to reach pages that answer
            // the question the commands above raise.
            { label: 'Emitted output', slug: 'code/emitted' },
            { label: 'Contract', slug: 'code/contract' },
            { label: 'CSS variables', slug: 'code/cssvars' },
            { label: 'Scaffold', slug: 'code/scaffold' },
            { label: 'Stories', slug: 'code/stories' },
            { label: 'Styles', slug: 'code/styles' },
            { label: 'Prop Naming', slug: 'guides/prop-naming' },
          ],
        },
        {
          label: 'Site Generation',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'site' },
            { label: 'Getting Started', slug: 'site/overview' },
            { label: 'Foundations', slug: 'site/foundations' },
            { label: 'Components', slug: 'site/components' },
            { label: 'Compositions', slug: 'site/compositions' },
            { label: 'Customization', slug: 'site/customization' },
            { label: 'Technical Details', slug: 'site/technical-details' },
            { label: 'site', slug: 'cli/commands/site' },
            { label: 'site init', slug: 'cli/commands/site-init' },
            { label: 'site dev', slug: 'cli/commands/site-dev' },
            { label: 'site publish', slug: 'cli/commands/site-publish' },
            { label: 'site build', slug: 'cli/commands/site-build' },
          ],
        },
        {
          // `analyze` is the command entry; the rest is one page per report
          // it writes.
          label: 'Analysis',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'cli/analyze' },
            { label: 'analyze', slug: 'cli/commands/analyze' },
            { label: 'props', slug: 'cli/analyze/props' },
            { label: 'styling', slug: 'cli/analyze/styling' },
            { label: 'themes', slug: 'cli/analyze/themes' },
            { label: 'foundations', slug: 'cli/analyze/foundations' },
            { label: 'dependencies', slug: 'cli/analyze/dependencies' },
            { label: 'keys', slug: 'cli/analyze/keys' },
            { label: 'roles', slug: 'cli/analyze/roles' },
          ],
        },
        {
          label: 'Testing',
          collapsed: true,
          badge: experimental,
          items: [
            { label: 'Overview', slug: 'testing', badge: experimental },
            { label: 'Getting Started', slug: 'testing/getting-started', badge: experimental },
            { label: 'testing visual', slug: 'cli/commands/testing', badge: experimental },
          ],
        },
        {
          label: 'Versioning',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'versioning' },
            { label: 'Change Classification', slug: 'versioning/change-classification' },
            { label: 'Version History', slug: 'versioning/history' },
            { label: 'Renames & Identity', slug: 'versioning/identity' },
            { label: 'Reports & Changelogs', slug: 'versioning/reports' },
            { label: 'Figma Premerge Check', slug: 'versioning/figma-premerge' },
            { label: 'version', slug: 'cli/commands/version' },
            { label: 'version diff', slug: 'cli/commands/version-diff' },
            { label: 'version history', slug: 'cli/commands/version-history' },
            { label: 'version cut', slug: 'cli/commands/version-cut' },
            { label: 'version tag', slug: 'cli/commands/version-tag' },
            { label: 'version restore', slug: 'cli/commands/version-restore' },
            { label: 'version figmapremerge', slug: 'cli/commands/version-figmapremerge' },
            { label: 'version report', slug: 'cli/commands/version-report' },
          ],
        },
        {
          label: 'Skills',
          collapsed: true,
          items: [
            { label: 'skills', slug: 'cli/commands/skills' },
            { label: 'authoring.primer', slug: 'cli/skills/authoring-primer' },
            { label: 'component.author', slug: 'cli/skills/component-author' },
            { label: 'component.author.textbox', slug: 'cli/skills/component-author-textbox', badge: experimental },
            { label: 'guidelines.propose', slug: 'cli/skills/guidelines-propose' },
            { label: 'icons.setup', slug: 'cli/skills/icons-setup' },
            { label: 'images.setup', slug: 'cli/skills/images-setup' },
            { label: 'posture', slug: 'cli/skills/posture' },
            { label: 'states.setup', slug: 'cli/skills/states-setup' },
            { label: 'workspace.setup', slug: 'cli/skills/workspace-setup' },
          ],
        },
        {
          label: 'Settings',
          collapsed: true,
          items: [
            { label: 'Overview', slug: 'settings' },
            {
              label: 'Settings',
              collapsed: true,
              items: [
                { label: 'collapsePrimitiveWrapper', slug: 'settings/collapse-primitive-wrapper' },
                { label: 'color', slug: 'settings/color' },
                { label: 'curation', slug: 'settings/curation' },
                { label: 'defaultSlotContent', slug: 'settings/default-slot-content', badge: pro },
                { label: 'details', slug: 'settings/details' },
                { label: 'emptyVariants', slug: 'settings/empty-variants' },
                { label: 'Folders', slug: 'settings/folders' },
                { label: 'format', slug: 'settings/output-format' },
                { label: 'invalidCombinations', slug: 'settings/invalid-combinations', badge: pro },
                { label: 'invalidVariants', slug: 'settings/invalid-variants' },
                { label: 'keys', slug: 'settings/keys' },
                { label: 'layout', slug: 'settings/layout' },
                { label: 'Output', slug: 'settings/output' },
                { label: 'promotePrimitives', slug: 'settings/promote-primitives' },
                { label: 'sources', slug: 'settings/data-sources' },
                { label: 'tokens', slug: 'settings/tokens', badge: pro },
                { label: 'variantDepth', slug: 'settings/variant-depth' },
              ],
            },
            {
              label: 'Specs',
              collapsed: true,
              items: [
                { label: 'accessibility', slug: 'settings/accessibility' },
                { label: 'slots.default', slug: 'settings/default-slot', badge: pro },
                { label: 'states', slug: 'settings/states' },
                { label: 'value', slug: 'settings/value' },
              ],
            },
            {
              label: 'Figma Conventions',
              collapsed: true,
              items: [
                { label: 'codeOnlyProps', slug: 'settings/code-only-props-pattern' },
                { label: 'glyphs', slug: 'settings/glyphs' },
                { label: 'images', slug: 'settings/images' },
                { label: 'inferNumberProps', slug: 'settings/infer-number-props' },
                { label: 'instanceExamples', slug: 'settings/instance-examples', badge: pro },
                { label: 'naming', slug: 'settings/figma-keys' },
                { label: 'objectProps', slug: 'settings/object-props' },
                { label: 'Promotion table', slug: 'settings/figma-primitives' },
                { label: 'slotConstraints', slug: 'settings/slot-constraints', badge: pro },
                { label: 'slotPrimitives', slug: 'settings/slot-primitives' },
                { label: 'subcomponents', slug: 'settings/subcomponents' },
              ],
            },
            { label: 'React', slug: 'settings/react' },
            { label: 'Web Components', slug: 'settings/web-components' },
          ],
        },
        {
          label: 'Guides',
          collapsed: true,
          items: [
            { label: 'Absolute Positioning', slug: 'guides/absolute-positioning' },
            { label: 'Authoring a Component', slug: 'guides/authoring-a-component' },
            { label: 'Code-Only Props', slug: 'guides/code-only-props' },
            { label: 'Consolidating Props', slug: 'guides/consolidating-props' },
            { label: 'Data Layout', slug: 'guides/data-layout' },
            { label: 'Default Slot Content', slug: 'guides/default-slot-content', badge: pro },
            { label: 'Icon Glyphs', slug: 'guides/glyph-name-pattern' },
            { label: 'Images', slug: 'guides/images' },
            { label: 'Instance Examples', slug: 'guides/instance-examples', badge: pro },
            { label: 'Invalid Combinations', slug: 'guides/invalid-variant-combinations' },
            { label: 'Key Formatting', slug: 'guides/key-formatting' },
            { label: 'Layout Positioning', slug: 'guides/layout-positioning' },
            { label: 'Number Inference', slug: 'guides/number-inference' },
            { label: 'Promoting Primitives', slug: 'guides/primitives', badge: pro },
            { label: 'Render to Figma', slug: 'guides/render-to-figma', badge: experimental },
            { label: 'Run Metadata', slug: 'guides/run-metadata' },
            { label: 'Slot Constraints', slug: 'guides/slot-constraints', badge: pro },
            { label: 'Subcomponents', slug: 'guides/subcomponent-scoping', badge: pro },
            { label: 'Variant Depth', slug: 'guides/variant-depth' },
            { label: 'Variant Layering', slug: 'guides/variant-layering' },
          ],
        },
        { label: 'Releases', slug: 'overview/releases' },
        { label: 'About Spectacular', slug: 'overview/aboutspecs' },
        { label: 'License (Legal)', slug: 'overview/license' },
        { label: 'Terms of Service', slug: 'overview/terms-of-service' },
      ],
    }),
  ],
});
