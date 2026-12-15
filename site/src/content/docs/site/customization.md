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
| The shell — top nav, left nav, mode controls | `src/components/Shell.tsx`, a host file reading the published `content/nav.json` | Edit the host file; it is yours after `init` |
| Mode controls' contents | Generated `content/components/modes.json` | Which controls exist via `modes.collections` in the conventions file |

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
they belong to. (The retired `storybook.yaml` spelling is still read for one
release; when both exist, `site.yaml` wins with a warning.)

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

### `color` and `modes` — what the pages show

For colour:

```yaml
color:
  collections:           # which collections render, in this order
    - "Color"
    - "Color Primitives"
  groupLeaves:           # collapse values into one row per folder…
    - "Color Primitives" #   …for just these collections (true = all of them)
  rowGroup:              # a whole group as ONE row — for ramps
    - "Palette"
modes:
  collections:           # collections whose modes become header controls
    - "Color"
```

| Feature | Value | Effect |
|---|---|---|
| `color.collections` | ordered list of collection names | Which collections render, and their order. Absent = every local collection |
| `color.groupLeaves` | `true`/`false`, **or a list of keys** | One row per *folder* of variable names, side by side — for the listed collections, or everywhere with `true` |
| `color.rowGroup` | list of keys | The whole group as a single row — for ramps, whose steps mean something next to each other |
| `modes.collections` | list of collection names | Each becomes a header dropdown switching the attribute the generated stylesheet carries |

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
