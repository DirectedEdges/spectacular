---
title: "Customization"
description: "What you can change, what survives a rebuild, and how to take over a page."
---

Three kinds of file live under `site/`, with three different rules:

| Where | Written by | Rewritten? |
|---|---|---|
| The host — `astro.config.mjs`, `package.json`, `src/layouts/`, `src/components/`, the story route | `specs site init`, once | Never touched again (`init --force` rewrites them on request) |
| The generated trees — `content/**`, `src/islands/**`, `src/pages/**` (except the story route) | `specs site`, every run | **Wholesale, every run.** Never edit here |
| `site/content-overrides/**` — your pages | You | Never. No command writes here |

## Taking over a generated page

Copy it to the same path under `content-overrides/` and edit the copy:

```bash
cp site/content/foundations/Color.tsx \
   site/content-overrides/foundations/Color.tsx
```

On the next publish pass — seconds, with the server running — the generated
twin is withdrawn and the page's route imports your copy instead. Deleting the
override brings the generated page back the same way. No restart in either
direction, and regeneration can never destroy your copy; no command writes
into that tree.

One consequence of taking a page over: its generated twin is withheld rather
than refreshed underneath, so publish's override report is what tells you when
the data your copy reads has moved.

Your copy still reads the generated data files under `content/`, and those
move when the library and the toolkit move. If a page you forked stops
matching its data, the publish output names the overrides it found so the
divergence is visible rather than a surprise.

## Which pages bend, which resist

| Page | Built from | To customize |
|---|---|---|
| Home, Foundations, Tokens, Props, Inventory, Testing Status | A `.tsx` page module under `content/` | Copy to `content-overrides/` — the mechanism above |
| A component's **Overview** and **Visual Test Cases** | A `.tsx` under `content/components/`, one per view per component | Copy to `content-overrides/` — the mechanism above, and the only per-component customization there is |
| The shell — top nav, left nav, theme panel | `src/components/Shell.tsx`, a host file reading the published `content/nav.json` | Edit the host file; it is yours after `init` |
| The theme panel's contents | Generated `content/components/modes.json` | Nothing to configure — every variable collection with more than one mode gets a control |

Host-file edits (`Shell.tsx`, `astro.config.mjs`) are yours until the next
`init --force`, which rewrites host files wholesale. Re-apply after an
upgrade; `content-overrides/` is the only tree no command ever writes.

## Editing the host

Everything `init` wrote — the Astro config, the shell, the port — is yours.
`specs site` never touches it. Re-running `init` refuses so it cannot clobber
your edits; `init --force` rewrites the host files deliberately, and still
never touches `content-overrides/`.

The port is the exception worth knowing, because `astro.config.mjs` is one of
the files `--force` rewrites. Declare it under the `host` concern below and it
survives the rewrite; otherwise `--force` keeps whatever port the scaffold is
already serving.

When a CLI upgrade ships newer host files, the next `specs site` run tells
you — the host is stamped at `init`, and a stale stamp prints the one command
that upgrades it. Nothing upgrades silently.

## Declaring conventions: `config/conventions/site.yaml`

Choices that are taste rather than library data, declared under the concern
they belong to. A workspace still carrying the retired `storybook.yaml`
spelling is refused with an error naming the rename — the contents, `host.port`
included, carry across unchanged.

### `host` — where this workspace serves

```yaml
host:
  port: 6101
```

One port per workspace, so each has a localhost you can remember and bookmark.
Every command that needs the address reads it: `init` writes it into the
generated Astro config, `dev` and [`specs run`](/cli/commands/run/) serve on it,
and [`specs testing visual shoot`](/cli/commands/testing/) points the browser
at it. A `--port` flag still wins for a single run.

If you add the declaration to a workspace that is already scaffolded, `dev`
says so and names the command that moves the host onto it — the running server
listens on whatever the Astro config says, not on what you just declared.

### `color` — what the colour page shows

```yaml
color:
  collections:           # which collections render, in this order
    - "Color"
    - "Color Primitives"
  groupLeaves:           # collapse values into one row per folder…
    - "Color Primitives" #   …for just these collections (true = all of them)
  rowGroup:              # a whole group as ONE row — for ramps
    - "Palette"
```

| Feature | Value | Effect |
|---|---|---|
| `color.collections` | ordered list of collection names | Which collections render, and their order. Absent = every local collection |
| `color.groupLeaves` | `true`/`false`, **or a list of keys** | One row per *folder* of variable names, side by side — for the listed collections, or everywhere with `true` |
| `color.rowGroup` | list of keys | The whole group as a single row — for ramps, whose steps mean something next to each other |

The theme panel takes no configuration. Every variable collection carrying
more than one mode becomes a control in it, switching the attribute the
generated stylesheet already declares; a collection with one mode has nothing
to choose between and is left out. A `modes.collections` list from an earlier
release is no longer read, and the publish output says so by name.

### `stage` — what a component stands on

The component and composition stages draw a dot grid over an unpainted
background. Name a variable and they paint it behind the dots, so a component
sits on its library's own surface instead of the page's.

```yaml
stage:
  surfaceColor: "DS Color/Surface/Primary"   # painted behind the dot grid
  darkMode: "DS Color/Dark"                  # what the stage's own button switches to
```

| Feature | Value | Effect |
|---|---|---|
| `stage.surfaceColor` | one variable name, as the library writes it | The stages paint it behind the dot grid |
| `stage.darkMode` | `"<collection>/<mode>"` | Puts a light/dark button on the stage beside Spacing, flipping that collection between its default and the named mode |

**A variable, not a colour.** The stages carry whatever the theme panel has
selected, so a literal `#FFFFFF` would stay white while the component on it
went dark. Naming a variable lets the surface switch along with everything
else — and means this setting never has to know modes exist.

The name is the variable's, slashes and all; publish converts it to the custom
property the stylesheet declares (`DS Color/Surface/Primary` →
`--ds-color-surface-primary`). A name the stylesheet does not carry is ignored
**with a warning naming both spellings**, and the stage keeps its default.

**Why `darkMode` is declared rather than guessed.** Which collection carries
the light/dark axis is not something a mode name can be trusted to say — a
library can easily have two collections offering Light and Dark, and nothing
in the data says which one the stage means. Declaring it also fixes the
direction, since the button needs to know which of the two is dark. Without
the line there is no button; the theme panel still offers every collection.
A collection or mode the workspace does not have is ignored **with a warning
naming it**, as is naming the collection's own default, which would leave the
button with one state.

**What a layout key may name** — exactly two shapes, nothing deeper:

- A **collection name** (`Color Primitives`) — applies to all of it.
- `Collection/Group`, where *Group* is the **first level** of the variable
  names (`Color/color`, `Color/elevation`). A deeper path like `Color/Neutral`
  names nothing — it is ignored **with a warning naming it** in the publish
  output.

**When an edit seems to do nothing**, in order:

1. Is `specs site dev` running? It republishes on save. If not, run
   `specs site` yourself.
2. Read the publish output. An unknown collection, feature, or layout key
   warns by name — never silently.
3. Silence plus "nothing changed" means the file genuinely matches what is
   already published.

## What is still taste rather than declared

How wide a colour row may grow before wrapping, and the shell's look. These
ship as defaults; they graduate to the conventions file the same way colour
layout did if they earn it.
