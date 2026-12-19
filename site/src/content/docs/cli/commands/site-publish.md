---
title: "site publish"
description: "Regenerate the site's content tree once, whole or one concern at a time"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Regenerates the content tree, once — the form for scripts and CI, and the default when no subcommand is given (`specs site` alone publishes everything). While [`site dev`](/cli/commands/site-dev/) runs you never type this; the server runs it for you.

```bash
specs site publish              # every concern
specs site publish foundations  # just one
```

Each concern writes `site/content/<concern>/` wholesale and prunes what no longer belongs; the routes, the nav manifest, and the story index are rebuilt from every concern on every run. An unknown concern name errors with the list.

Publishing is deterministic and diff-aware: unchanged input writes nothing and says so. The run also reports any overrides in effect, warns when their underlying data changed, warns on unknown keys in [`conventions/site.yaml`](/site/customization/) by name, and announces a host scaffolded by an older CLI.

## Concerns

### `home`

The Home page: the refresh loop and where to go next, so the site's first page answers "what do I do with this" without leaving it. Always publishes.

### `foundations`

The generated [Color, Icons, Images, and Typography pages](/site/foundations/) and the data files they read (`data/colors.json`, `icons.json`, `images.json`, `typography.json`). Reads the fetched library payloads — variables, the style map, the glyph directory, the image directory — plus the specs for glyph and image references, and applies the author's [`conventions/site.yaml`](/site/customization/) choices. Publishes when the workspace has the data; a workspace that never ran `fetch` gets no Foundations pages rather than empty ones.

### `analysis`

The rendered analysis reports, where their data exists in `specs/analysis/`: [Tokens, Props and Slots](/site/foundations/#tokens) under Foundations, and the dependency [Graph](/site/components/#graph) under Components. Running `specs analyze` is what creates them.

### `components`

Not the component stories — those are [`react`](/cli/commands/react/) and [`webcomponents`](/cli/commands/webcomponents/) output, which this site reads in place. This concern writes what sits under a component in the nav, plus the manifests the host reads at build time:

- One page per component per view it owns — **Overview**, and **Visual Test Cases** where the React fidelity report covers the spec.
- `modes.json` — the theme panel's controls (every variable collection carrying more than one mode) and the stage surface from `stage.surfaceColor`.
- `compositions.json` — which compositions exist and what each is built from.
- The shared page library under `content/components/lib/`.

Always publishes, because the scaffolded shell cannot compile without its manifests.

### `testing`

The [Testing Status](/site/components/#testing-status) page — the React fidelity report ranking every component. Publishes once that report exists; [`specs testing visual diff`](/cli/commands/testing/) republishes it after every run.

## Exit behavior

Exits non-zero on refusal or error, with the reason named.

## See Also

- [`site dev`](/cli/commands/site-dev/) — publishes for you, continuously
- [`site build`](/cli/commands/site-build/) — publish, then build static output
- [Site section](/site/) — what each generated page shows
