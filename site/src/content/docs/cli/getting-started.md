---
title: "Getting Started"
---
Spectacular CLI generates component specifications from your Figma design system. This guide walks you through setup and your first spec generation.

:::tip[Using Claude Code?]
Skip the manual walkthrough. Install the CLI and its skills:

```bash
npm install -g @directededges/specs-cli
specs skills install
```

Then paste this into Claude Code:

```
Follow the specs-cli.workspace.setup skill to set up a Spectacular workspace here.
```

It handles install, config, token setup, fetch, curation, the first build, and a running site — asking only the decisions that actually need you. Two stops: which components to spec, and which improvement passes to run.

[What the skill does, step by step →](/cli/skills/workspace-setup/) · [What `skills install` writes →](/cli/commands/skills/)
:::

**Quick nav:**
1. [Install](#1-install)
2. [Initialize configuration](#2-initialize-configuration)
3. [Set up environment keys](#3-set-up-environment-keys)
4. [Fetch the Figma file](#4-fetch-the-figma-file)
5. [Scan Figma file(s)](#5-scan-figma-files)
6. [Select components, compositions, and icons](#6-select-components-compositions-and-icons)
7. [Generate specs](#7-generate-specs)
8. [Generate code](#8-generate-code)
9. [Generate a site](#9-generate-a-site)

---

## 1. Install

Spectacular CLI requires **[Node.js 20.19+](https://nodejs.org/)** (Node 22 LTS recommended — the site host `specs site init` scaffolds will not start on anything older). Install it if you haven't already, then install Spectacular CLI globally:

```bash
npm install -g @directededges/specs-cli
specs --version
```

## 2. Initialize configuration

Scaffold the `config/` directory with sensible defaults:

```bash
specs init
```

Four files, each answering one question: [`conventions/figma.yaml`](/schema/conventions/) for facts about the Figma library, [`conventions/specs.yaml`](/schema/conventions/) for conventions about the spec, [`conventions/react.yaml`](/settings/react/) and [`conventions/web-components.yaml`](/settings/web-components/) for what each platform calls things, and [`settings.yaml`](/schema/settings/) for choices about the run. The platform files are scaffolded fully commented, so they are inert until you uncomment a binding.

Then add your Figma file key — the string between `/design/` (or `/file/`) and the file name in your file's URL:

```
https://www.figma.com/design/AbCdEfGhIjKlMnOpQr/My-Design-System
                             ^^^^^^^^^^^^^^^^^^
```

It goes under [`data.sources`](/settings/data-sources/) in `config/settings.yaml`, which is scaffolded uncommented:

```yaml
data:
  directory: ./data
  sources:
    library:
      key: AbCdEfGhIjKlMnOpQr
      fetch: [file, variables, styles]
```

The rest of the defaults work for most setups. When you want to change them: [`folders`](/settings/folders/) for where data and specs land, [`output`](/settings/output/) for how spec files are split, [`glyphs`](/settings/glyphs/), [`images`](/settings/images/) and [`subcomponents`](/settings/subcomponents/) for how your library names things, and [`states`](/settings/states/) for classifying variant props.

:::note[Upgrading from a single config file?]
A pre-split `specs.config.yaml` is no longer read — every command stops with an error until it's converted, and `specs init` refuses to scaffold over it. Run one command to convert it:

```bash
specs migrate config
```

It writes `config/conventions/` and `config/settings.yaml` from your file, then renames the original to `specs.config.yaml.migrated`. See [`migrate`](/cli/commands/migrate/).
:::

## 3. Set up environment keys

Create a `.env` file in your project directory, and add it to `.gitignore`:

```
FIGMA_TOKEN=your_figma_token_here
SPECS_LICENSE_KEY=your_license_key_here   # optional
```

For the **token**, go to [Figma Settings → Tokens](https://www.figma.com/settings/tokens), click **Create a new token**, and select these scopes: `file_metadata:read`, `file_content:read`, `library_assets:read`, `library_content:read`, and `file_variables:read`.

The **license key** is optional — Spectacular works at a free tier without one. It unlocks the Pro features marked throughout these docs. See [Licensing](/overview/licensing/).

## 4. Fetch the Figma file

Download raw data from your configured Figma sources:

```bash
specs fetch
```

## 5. Scan Figma file(s)

Scan your fetched data to build a manifest of what the file holds:

```bash
specs scan
```

## 6. Select components, compositions, and icons

Open the generated manifest (`data/library.manifest.md`) and adjust the `✓` column for what you want:

```md
| ✓ | Name | ID | Type | Dev Status |
|------|------|------|------|------------|
| [ ] | _random Test experiment | 12:1 | COMPONENT | NONE |
| [x] | Button | 12:2 | COMPONENT_SET | READY_FOR_DEV |
| [x] | Card | 12:3 | COMPONENT_SET | READY_FOR_DEV |
| [ ] | InternalHelper | 12:4 | COMPONENT | NONE |
| [ ] | Slot utility | 12:5 | COMPONENT | NONE |
```

By default, `scan` checks only components marked **Ready for Dev** in Figma. If your file has no Dev Mode status set anywhere, it falls back to including every `COMPONENT_SET` and standalone `COMPONENT`. Re-running `scan` preserves your manual edits and only flips checkboxes when a component's `Dev Status` actually changes — pass `--keep-checks` to preserve them even then. See the [`scan`](/cli/commands/scan/) reference for full merge behavior.

Compositions — frames rather than components — and your icon glyphs are selected the same way, in the same manifest. [`icons.setup`](/cli/skills/icons-setup/) works out how your library marks its glyphs if the convention is not obvious.

## 7. Generate specs

By default, the `generate` command creates specs for all selected components.

```bash
specs generate
```

Once generated, open the specs file to review the results!

### Single component

Alternatively, generate a spec for one component directly from fetched data — useful when setting up or iterating:

```bash
specs generate data/library.file \
  -c "Button" \
  -o specs/
```

`-c` takes a single component. To generate a small subset without editing the manifest, run the command once per component.

## 8. Generate code

Specs are also the input to the experimental code generators. Each command emits a working component for every spec — its contract, stylesheet, and stories — into a directory shaped like the package it could become:

```bash
specs react            # React components into react/
specs webcomponents    # Lit custom elements into webcomponents/
```

No arguments — the target is the command. Both read the default file layout `generate` writes (the split flags at their `true` defaults), and both write the same platform-neutral `assets/cssvars/` tree, so running both is not a conflict. See [`react`](/cli/commands/react/) and [`webcomponents`](/cli/commands/webcomponents/) for what each file carries.

## 9. Generate a site

One site for the whole design system: your foundations, every component with a live stage and a props panel, your compositions, and both platforms' code side by side. This is the step where the workspace stops being a folder of YAML and starts being something you can show someone.

Scaffold the host once. The CLI writes the files and declares the dependencies; you run the install:

```bash
specs site init
cd site && npm install    # the only install — the CLI never ships these
cd ..
```

Then run it:

```bash
specs site dev
```

That publishes the content, starts the server, and watches: change a spec and the page updates, with the emitted React and Web Components re-emitted on the way. It prints the URL — `http://localhost:6006` unless you declared a port in `conventions/site.yaml`.

Leave it running while you work. You never run `specs site publish` by hand with `dev` up; the server does it for you.

The four commands are [`site init`](/cli/commands/site-init/), [`site dev`](/cli/commands/site-dev/), [`site publish`](/cli/commands/site-publish/), and [`site build`](/cli/commands/site-build/). The [Site section](/site/) covers what each page shows and how to make it yours.

## Additional capabilities

None is required to get the site running. Each is worth knowing exists before you need it.

| | | |
|---|---|---|
| [Analysis](/cli/analyze/) | Reports over the whole system | props, tokens, dependencies, keys |
| [Testing](/testing/) | Emitted components diffed against Figma | ranked worst first |
| [Versioning](/versioning/) | Semver for the spec workspace | classify, cut, changelog |
| [Roles](/roles/) | Turn a styled box into a real control | a `textbox` becomes an input |
| [Actions](/actions/) | Give an element a behavior | a close button that dismisses |
| [States](/settings/states/) | Classify variant props as states | hover, disabled, invalid |
| [Accessibility labels](/settings/accessibility/) | Name a control the design does not | the prop that becomes its label |

Analysis and testing publish into the site once their data exists, so they arrive as pages rather than files you have to go and read.

## Once you have done it the long way

Steps 5 to 9 are the same chain every time: scan, generate, emit each platform, publish the site. Two experimental commands do all of it in order, working out what your workspace has from what is on disk:

```bash
specs build    # run the chain once
specs run      # run it, then watch and redo whatever a change affects
```

`specs fetch` stays separate on purpose — it is the step that spends an API call, so you decide when. Everything after it follows from what lands in `data/`.

Learning the individual commands first is worth it: they are what the chain runs, and what you reach for when only one of them needs to happen. See [`build`](/cli/commands/build/) and [`run`](/cli/commands/run/).

##  Operationalize: CI/CD pipeline

To operationalize spec generation, teams use a github action script that runs at a specific cadence.

```yaml
# .github/workflows/generate-specs.yml
name: Generate Component Specs
on:
  schedule:
    - cron: '0 0 * * *'

jobs:
  generate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '22'

      - run: npm install -g @directededges/specs-cli

      - run: specs fetch
        env:
          FIGMA_TOKEN: ${{ secrets.FIGMA_TOKEN }}

      - run: specs generate
        env:
          SPECS_LICENSE_KEY: ${{ secrets.SPECS_LICENSE_KEY }}

      - run: |
          git config user.name "GitHub Actions"
          git config user.email "actions@github.com"
          git add specs/
          git commit -m "Update specs" || true
          git push
```
