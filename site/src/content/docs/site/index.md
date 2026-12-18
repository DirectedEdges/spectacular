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
| **Foundations** | [Color, Icons, Images, Typography](/site/foundations/) — generated from your library, never hand-written — plus the [Tokens, Props and Slots](/site/foundations/#tokens) reports |
| **Components** | [The card directory](/site/components/#the-directory), the dependency [Graph](/site/components/#graph), Testing Status, and one page per component |
| **Compositions** | [Whole screens](/site/compositions/), shown at the size they were drawn |
| **Versions** | Every version you have cut, with its release report and changelog — appears once `specs version cut` has run |

Each section's home page is a directory of cards whose artwork is generated
from that section's own data, so the landing page is never a list that has
drifted from what the workspace holds.

## Navigating

Three columns, and the outer two collapse:

| Column | Is |
|---|---|
| **The rail** | One icon per section on the left edge, the current one filled. The chevron at its foot opens the section's own list of pages beside it, and the choice follows you from page to page |
| **The page** | Whatever you opened, capped and centred |
| **Page contents** | A list icon on the right edge, on pages that have headings. It opens that page's table of contents; pages without headings — the card directories — have no column at all |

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
