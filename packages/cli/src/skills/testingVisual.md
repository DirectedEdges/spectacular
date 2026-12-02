---
name: specs-cli.testing.visual
description: Set up and run visual testing in a spec workspace — scaffold, Figma baselines, screenshot the running Storybook, score the pairs, and report where the emitted code does not match the design. Uses the shipped `specs testing visual` stages; never builds a harness.
---
<!--
  Canonical skill emitted by `specs skills install` — overwritten on every
  refresh; do not edit in place. A local override layer (a separate file the
  refresh never touches) is planned but not yet implemented; until it exists,
  local customizations belong in your own separate skill.
-->

> **Prerequisite — read once per session.** If you have not already read
> `.claude/skills/specs-cli.primer/SKILL.md` in this session, read it now. It is
> what Specs is and why its data is structured, and this procedure assumes it.

# Visual testing

Measure the emitted Storybook against the design, variant by variant, and hand over a scored report. Two questions, and the workspace chooses which it is asking:

| Question | Baseline | Command |
|---|---|---|
| Does the code match the design? | Figma exports | `diff` (default) → `report/fidelity.<target>.md` |
| Did this change break what I had? | the renders you last accepted | `diff --against accepted` → `report/regression.<target>.md` |

A new workspace asks the first. The second only means something once a run has been reviewed and promoted.

## The feature exists — do not build one

`specs testing visual` owns every stage: the scaffold, the manifest, the Figma capture, the screenshots, the pixel scoring, the tolerance file, and the report. **Never write a Playwright script, a diff utility, a screenshot runner, or a report format for a workspace.** A hand-built harness is a second copy of a maintained feature, it scores differently from everything else in the ecosystem, and the user owns it from the moment it is written.

The one thing the CLI does not ship is a browser. `init` writes a `package.json` naming Playwright, pixelmatch and pngjs, and the user runs that install in their own workspace — by design, so the published CLI carries no browser dependency.

## Steps

1. **Check what the measurement needs.** Three things, and each failure has a different fix:

   - **A running Storybook**, serving the emitted trees. `specs run` or `specs storybook dev` — the shoot reads its index, and warns when that index does not match the manifest. A stale server measures code that no longer exists and reads as a pass.
   - **`FIGMA_TOKEN`** in the environment or the workspace `.env`, for the baseline capture only.
   - **Fetched payloads on disk.** The manifest locates each spec's Figma node in them; a workspace that has never fetched has nothing to build a manifest from.

2. **Scaffold, once.**

   ```bash
   specs testing visual init
   ```

   It writes `testing/visual/package.json` and a `.gitignore`, seeds `visual-ignore.yaml`, and **prints the install rather than running it**. Hand that line to the user and wait for it — `shoot` is the only stage that needs it, so the stages before can run meanwhile.

   `visual-ignore.yaml` is the user's file. `--force` rewrites the scaffold and never touches it, because every line in it is a judgment about this workspace's fixtures.

   **If Storybook was already running when you ran `init`, restart it now.** The host mounts `testing/visual/` as `/baselines` only when that directory exists *at boot* — a one-time `fs.existsSync` in `main.ts`. A Storybook started before the scaffold existed has no mount, serves nothing under `/baselines`, and says nothing about it: the report page loads and its data fetch 404s. Take the posture down and back up; this is the one stage in the procedure that needs it.

3. **Build the manifest, and drive its problems to zero.**

   ```bash
   specs testing visual manifest --check
   ```

   `--check` writes nothing and names the mapping problems: an unmapped Figma prop defers every variant that uses it, so a workspace with several reports a shootable count far below its real one. Read the problems before building for real — a number computed from half the variants is worse than no number, because it looks like a result.

   Then build it:

   ```bash
   specs testing visual manifest
   ```

   **Read a deferral by its status, because none of them carries a reason string.** The manifest records the kind and no explanation, so do not go comparing variant configs to work out why:

   | Status | What it means | The lever |
   |---|---|---|
   | `deferred-unmapped` | a Figma prop in that variant maps to no contract prop | the mapping — this is what `--check` lists |
   | `deferred-interaction` | the variant sets a hover/press/focus state away from its default, and the component has not opted into having it driven | `driveInteractions` for that component in `visual-ignore.yaml` |
   | `deferred-sampling` | the spec's `sampleVariants` cap skipped it on an even stride | `sampleVariants` |
   | `unsupported-combination` | the variant combination the design marks invalid | nothing — it is correctly excluded |

   A library weighted toward buttons and fields defers heavily on `deferred-interaction` and that is the expected reading, not a defect.

4. **Scope the first run.** Pick two or three components and prove the loop on them before spending anything:

   ```bash
   specs testing visual baseline --components <a> <b>
   specs testing visual shoot    --components <a> <b>
   specs testing visual diff     --components <a> <b>
   ```

   **The baseline capture is the expensive stage and the only one that is never implicit.** It is rate-limited, it spends the user's Figma API quota, and no watcher, `build` or `run` triggers it. A full-catalogue capture on a first run, before anyone has seen whether the pairs even line up, is the one mistake here that cannot be taken back cheaply.

   `specs testing visual status` says which baselines exist, which changed, and which are missing — read it before capturing, and scope the capture to what it names.

5. **Read the report, then widen.** When the scoped rows look sane, capture and measure the rest. The bare command is `shoot` then `diff`, and never implies a capture:

   ```bash
   specs testing visual baseline
   specs testing visual
   ```

   Both platforms means two calls each, never one:

   ```bash
   specs testing visual shoot --target webcomponents
   specs testing visual diff  --target webcomponents
   ```

   One Storybook serves both, but each platform keeps its own renders, diffs and report. A stage that quietly did both would overwrite one platform's results with the other's.

6. **Read the published page's own warning.** `diff` publishes a Storybook page per report — one page for each mode and platform, `FidelityToFigmaReact` and its siblings, each carrying **one table for the whole library**, not a page per component. The page is a client-side fetch of its report JSON through the `/baselines` static mount, and `diff` now requests that path itself: a line saying Storybook answers 404 for it means the page is published and empty, and the fix is the restart from step 2, never another diff.

   Silence means it reached the data, or that nothing is serving to ask. When you need to confirm it by hand:

   ```bash
   curl -sf http://localhost:<port>/baselines/report/<reportName>.json | head -c 200
   ```

   Never take a title in `index.json` as proof. That the story exists says nothing about whether it can read anything, which is the mistake that reads as a working report page for as long as nobody opens it.

7. **Report what failed, not the pass rate.** A percentage tells the user nothing they can act on. For each failing component, name the component, the variant, and what the row says — a dimension delta is a different defect from a pixel difference at matching size, and the report separates them for that reason.

   Show one composite from `testing/visual/diff/`: the baseline, the render, and the mask side by side. It is the artifact that makes a row believable, and it is why the diff writes one for every failure.

8. **Never adjust a tolerance to make a run pass.** `visual-ignore.yaml` records what a workspace's fixtures genuinely cannot settle — font rasterization between Chrome and Figma, a quirk in the design file — and **every entry needs its `note` saying why**; the diff warns when one is missing. An entry without a note is indistinguishable from a bug someone hid.

   Prefer the narrowest key that works: a raised `passPct` over `skipVariants`, `skipVariants` over `skip`. A skipped component regresses invisibly from then on.

   The scoring keys re-score on a `diff` alone — seconds, no browser. `sampleVariants`, `pinWidth` and `driveInteractions` are read when the manifest is built, so they need a rebuild and a re-shoot before they mean anything.

   `specs testing visual report` is not the command for any of this. It rewrites the **markdown** views from the stored JSON — it re-scores nothing and it does not republish the Storybook page, so it cannot fix an empty report page or a changed tolerance.

9. **Promote only what a human reviewed.** `specs testing visual accept --components <keys…>` moves the current renders into the regression baseline, which is what later `--against accepted` runs compare to. Scope it explicitly; `--all` blesses every render on disk, including rows nobody opened.

   There is no accepting in fidelity mode by construction: the Figma export *is* the design, and `accept` can never write into it.

## What a failing row usually means

The order is diagnostic, not severity — check them in this order, because an early one explains the rest.

| Reading | Check first |
|---|---|
| Every variant of every component fails | The shoot warned about a stale index, or the Storybook is serving an older emit |
| One component fails at every variant, by the same amount | A dimension or font difference, not a per-variant defect |
| A dimension delta at a low pixel difference | The render measured the viewport rather than the component — check the width pin |
| Many variants missing rather than failing | Deferred in the manifest — read the status, per the table in step 3 |
| The report page in Storybook is empty, with a published line that said it was written | The `/baselines` mount, not the report — step 6 |
| A whole component ignored | An entry in `visual-ignore.yaml` — read its `note` |

## Where the numbers go

Report the scores. Never fix the emitters from here: a fidelity failure is evidence about the transform or the spec, and this skill's job ends at a report a human can act on.

## See also

- [Testing overview](https://spectacular.systems/testing/) — the two questions, the stages, and what each report holds
- [`specs testing visual`](https://spectacular.systems/cli/commands/testing/) — every flag, the ignore-file keys, and the per-stage costs
