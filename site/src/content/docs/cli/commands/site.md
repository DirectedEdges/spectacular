---
title: "site"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Scaffolds, generates, runs, and builds the workspace design-system site — one site for the whole system, not one per framework. [The Site section](/site/) covers what you get; this page is the command reference. `specs site` survives as a deprecated alias for one release.

Free on every tier. The CLI never ships or installs the site's dependencies: `init` writes a `package.json` that declares them, and you run the one install in your own workspace.

## Usage

```bash
specs site init [--force] [--port <port>]   # scaffold the host, once
specs site dev                              # run everything, watching
specs site build                            # static output at site/dist/
specs site [publish] [concern]              # regenerate content, once
```

Every form accepts `--config <path>` for a workspace whose `config/` is not in the current directory.

## `specs site init`

Writes the host, once:

```
site/
├── package.json          declares Astro, React, Lit (Node 20.19+); you run `npm install`
├── tsconfig.json
├── astro.config.mjs      port, data mounts, publish-on-change, lit alias
├── src/                  the layout, the shell, the story route
├── content/              seeded manifests so the host compiles before the first publish
├── public/index.json     the story index, seeded empty
└── content-overrides/    yours — no command ever writes here
```

Prints the install and next steps rather than running them. Refuses if `astro.config.mjs` already exists.

### `--force`

Rewrite the host files deliberately — the upgrade path when a newer CLI ships newer templates (a stale host announces itself at every publish). Rewrites only what `init` owns; `content/` and `content-overrides/` are never touched.

### `--port <port>`

The dev-server port written into the scaffolded `astro.config.mjs`.

Normally you declare it instead, once, in [`conventions/site.yaml`](/site/customization/#host--where-this-workspace-serves):

```yaml
host:
  port: 6101
```

A declared port gives the workspace a localhost that stays put, and survives a `--force` rewrite. Without one, `init` keeps whatever port the existing scaffold already serves, falling back to `6006` for a fresh workspace. The flag overrides both, for that one run.

## `specs site dev`

Publishes once, then starts everything that reacts and keeps running until Ctrl-C:

| Child | Job |
|---|---|
| [`specs react --watch`](/cli/commands/react/#--watch) | Re-emits components when specs change — spawned when `react/` exists |
| [`specs webcomponents --watch`](/cli/commands/webcomponents/#--watch) | Same, for the Web Components tree |
| The workspace's own dev server | Serves, hot-reloads emitted output, and republishes generated pages when `config/`, `specs/`, or `assets/` change |

`fetch`, `generate`, and `render` stay yours to run; everything downstream of them follows. One interrupt stops all children.

:::note[Or run the whole workspace]
`dev` starts at `specs/` — you generate your specs yourself. [`specs run`](/cli/commands/run/) *(experimental)* starts at `data/` and serves the site as well, so a fresh fetch or a ticked checkbox flows all the way through without a second command. `dev` is unchanged and still the right choice when the site is what you're working on.
:::

## `specs site build`

Publishes, then builds the static site to `site/dist/` with the data mounts — specs, assets, visual-testing state — copied in, so the output is self-contained. Where `dist/` goes afterward is the workspace owner's business.

## `specs site publish [concern]`

Regenerates the content tree, once — the form for scripts and CI, and the default when no subcommand is given (`specs site` alone publishes everything). While `dev` runs you never type this; the server runs it for you.

```bash
specs site publish              # every concern
specs site publish foundations # just one
```

Each concern writes `site/content/<concern>/` wholesale and prunes what no longer belongs; the routes, the nav manifest, and the story index are rebuilt from every concern on every run. An unknown concern name errors with the list.

### `home`

The Home page: the refresh loop and where to go next, so the site's first page answers "what do I do with this" without leaving it. Always publishes.

### `foundations`

The generated [Color, Icons, Images, and Typography pages](/site/foundations/)
and the data files they read (`data/colors.json`, `icons.json`, `images.json`,
`typography.json`). Reads the fetched library payloads — variables, the style
map, the glyph directory, the image directory — plus the specs for glyph and
image references, and applies
the author's [`conventions/site.yaml`](/site/customization/)
choices. Publishes when the workspace has the data; a workspace that never
ran `fetch` gets no Foundations pages rather than empty ones.

### `analysis`

The rendered analysis reports, where their data exists in `specs/analysis/`:
[Tokens, Props and Slots](/site/foundations/#tokens) under Foundations, and
the dependency [Graph](/site/components/#graph) under Components. Running
`specs analyze` is what creates them.

### `components`

Not the component stories — those are [`react`](/cli/commands/react/) and
[`webcomponents`](/cli/commands/webcomponents/) output, which this site reads
in place. This concern writes what sits under a component in the nav, plus the
manifests the host reads at build time:

- One page per component per view it owns — **Overview**, and **Visual Test
  Cases** where the React fidelity report covers the spec.
- `modes.json` — the theme panel's controls (every variable collection
  carrying more than one mode) and the stage surface from `stage.surfaceColor`.
- `compositions.json` — which compositions exist and what each is built from.
- The shared page library under `content/components/lib/`.

Always publishes, because the scaffolded shell cannot compile without its manifests.

### `testing`

The [Testing Status](/site/components/#testing-status) page — the React
fidelity report ranking every component. Publishes once that report exists;
[`specs testing visual diff`](/cli/commands/testing/) republishes it after
every run.

Publishing is deterministic and diff-aware: unchanged input writes nothing and says so. The run also reports any overrides in effect, warns when their underlying data changed, warns on unknown keys in [`conventions/site.yaml`](/site/customization/) by name, and announces a host scaffolded by an older CLI.

## Exit behavior

`init`, `publish`, and `build` exit non-zero on refusal or error with the reason named. `dev` runs until interrupted; a child that dies is reported and the rest keep running.

## See Also

- [Site section](/site/) — what each generated page shows, customization, the override tree
- [Technical Details](/site/technical-details/) — the mounts, the story route, and how the emitted trees are served
- [`react`](/cli/commands/react/) / [`webcomponents`](/cli/commands/webcomponents/) — the transforms whose output the site shows
