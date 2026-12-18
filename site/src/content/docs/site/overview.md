---
title: "Getting Started"
description: "From an empty folder to a browsable site, and the loop that keeps it current."
---

## The whole sequence

Requires **Node.js 20.19+** (Node 22 LTS recommended).

```bash
npm install -g @directededges/specs-cli

specs init                  # workspace + config; add your Figma file key
specs fetch                 # pull the library: file, variables, styles, icons
specs scan                  # find the components
specs generate              # write the specs
specs react                 # emit React (optional)
specs webcomponents         # emit Web Components (optional)

specs site init             # scaffold the host, once
cd site && npm install && cd ..

specs site dev
```

That last command serves a site with your components under **Components**,
your library's color, icons and typography under **Foundations**, and a Home
page that repeats the refresh loop so you never have to find this page again.

## The loop after the first run

`specs site dev` is the one process you keep running. It starts the server
and everything that reacts: edit a spec and the transforms re-emit it, edit
`config/conventions/site.yaml` or anything the pages read and they republish —
the open page refreshes itself either way. What stays yours to run, when the
library changes in Figma:

```bash
specs fetch
specs generate
```

Everything downstream of those follows on its own. One Ctrl-C stops the whole
thing. (`specs site` without `dev` is the publish-once form, for scripts
and CI; `specs site build` is the static build.)

## Code emission is optional

Skip `specs react` and `specs webcomponents` entirely and everything still
works: Foundations build from the fetched library data, and the component list
still carries each component's Overview. Seeing your system does not require
emitting code for it.

## If something refuses to run

- `specs site` before `init` explains what to scaffold rather than
  guessing for you.
- `specs site init` over an existing host refuses rather than overwriting
  your edits; `--force` rewrites the host files only, never your overrides.
