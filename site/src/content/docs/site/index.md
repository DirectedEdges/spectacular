---
title: "Site Overview"
description: "See your components, foundations, and analyses on one generated site, built from your workspace."
---

Everything the toolkit produces — components in every platform you emit, the
foundations they are built from, the analyses that describe them — is viewable in
one place: a design-system site generated into your workspace, organised the
way your design system is organised.

Two commands produce it, and you own everything they write:

```bash
specs site init        # once: scaffold the host
specs site dev         # the one process you run: the site + everything watching
```

We never ship or install the site's dependencies. `init` writes a `package.json`
that declares them — Astro, React, Lit — and you (or an agent helping you) run
`npm install` in `site/` once. Everything `specs site` does is free — no Pro
licence involved.

## What you get

| Section | Holds |
|---|---|
| **Home** | The Getting Started page, and the refresh loop |
| **Foundations** | [Color, Icons, Images, Typography](/site/foundations/) — generated from your library, never hand-written — plus the [Tokens and Props](/site/foundations/#tokens) reports |
| **Components** | [Inventory](/site/components/#inventory), Testing Status, and one page per component with an Overview and Visual Test Cases tab |

## How it stays current

Every page is generated from your workspace, so the loop after a library change
is the same pipeline you already run, plus one command:

```bash
specs fetch
specs generate
specs react
specs webcomponents
specs site       # refresh foundations, pages, nav
```

With `specs site dev` (or [`specs run`](/cli/commands/run/)) up, that last
command runs itself: the server republishes when `config/`, `specs/`, or
`assets/` change.

## A publishable build

`specs site build` writes a static site to `site/dist/`, with the data the
pages read — specs, assets, visual-testing results — copied in, so the output
is self-contained. Where it deploys is yours to decide.
