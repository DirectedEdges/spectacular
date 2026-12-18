---
title: "Technical Details"
description: "How the generated site serves the emitted trees, for anyone debugging it or wiring a host by hand."
---

You should not need this page. `specs site init` writes this configuration for
you, and the rest of this section describes what you get. It is what to read
when a site that was working stops, or when you are serving the emitted trees
with a host of your own.

## What the emitted trees assume

Everything below follows from decisions already visible in the output, not from
preferences.

### One site for the workspace, not one per platform

`specs react` and `specs webcomponents` emit sibling trees, and the Web
Components stories import a React host module (`storybook/lib/LitHost.ts`) from
the workspace root. That is deliberate: the stories are React CSF wrapping a
Lit template, so a single renderer can show both platforms — and the emitted
trees stay valid CSF for a Storybook of your own, which is why that module's
path does not move.

### The stylesheet has to be loaded globally

`specs react` and `specs webcomponents` both write
`assets/cssvars/cssvars.css`, and every emitted component stylesheet reads its
custom properties. The scaffolded layout links it on every page (served at
`/assets/cssvars/cssvars.css`). Without it, components render completely
unstyled, with nothing to indicate why.

### Assets resolve by URL, checked per request

Icon glyphs are referenced as `/assets/icons/<slug>.svg`; images, fonts, specs
and the visual-testing state are the same. The scaffolded `astro.config.mjs`
mounts each workspace directory — `/specs`, `/assets/*`, `/baselines` — with a
dev middleware that checks the directory **per request**, so a directory a
command creates later (a first visual report, a first icon fetch) is served on
the next reload, no restart. `specs site build` copies the same mounts into
`dist/` so the static output is self-contained.

### The Web Components tree resolves `lit` from outside the project

The emitted Web Components code lives beside the site project rather than
inside it, so normal resolution looks for `lit` in a directory that has no
`node_modules`. The scaffolded config aliases `lit` to the site's own install.

### The story route and the story index

`/story/?id=<story id>&args=<JSON>` renders one emitted story alone — it is
what [`specs testing visual shoot`](/cli/commands/testing/) screenshots.
Publish writes the index it works from: `/index.json` (every story's id, title,
and module path) and `content/storyIndex.json` (id → module + export). Story
ids are Storybook's own derivation, pinned by the `id:` each emitted meta
carries, so the visual manifest, the diff reports, and `visual-ignore.yaml`
all keep their keys.

The `args` parameter is a JSON object merged over the story's own args — any
value travels, including strings carrying `:` `;` `,`, which Storybook's args
URL grammar could never represent.

## Verifying it

One non-resolving relative import takes down a page rather than one story, and
the failure surfaces a long way from its cause. Check the emitted trees resolve
before the site sees them, rather than reading a stack trace afterwards.

## What this page does not cover

How the navigation is organised, which sections exist, what each generated page
shows, and what of that you can change. All of that is produced by
`specs site`, and is described in the rest of this section rather than here.
