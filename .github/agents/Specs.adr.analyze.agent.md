---
description: Work out what adopting an ADR requires of every consumer package — read each one's source against the ADR's surface and write one workspace implementation analysis carrying the depth the ADR cannot.
handoffs:
  - label: Accept ADR
    agent: Specs.adr.accept
    prompt: Downstream analysis written — mark the ADR as ACCEPTED
    send: true
---

**Territory: schema, read-only everywhere else.** Before proceeding, read `CLAUDE.md` and `ARCHITECTURE.md` at the repo root if not already loaded this session.

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Purpose

One question: **if we adopt this ADR, what has to be built in each consumer package?**

The ADR cannot answer it. Constitution III forbids an ADR from describing any consumer's internals, so its Downstream Impact table names packages and observable surface only. This command is where the depth goes — it reads each consumer's actual source against the ADR's surface and writes **one implementation analysis** per ADR into the workspace: `specs-local-workspace/adr/NNN/plan.md`.

The deliverable is a work list an implementer can act on without rediscovering where the relevant code lives, plus the decisions the ADR left open that the work cannot proceed without.

Runs once the ADR's Decision section is settled. The schema need not have landed yet — say in the document which it was, since the `file:line` anchors are a snapshot either way.

**The analysis is never published to GitHub** — no issue, no PR body, no repo file. It cites file paths and internals of packages that are published obfuscated to protect IP; the workspace is the only home that keeps that detail private while staying at hand for adoption work.

## Scope — read everywhere, write only the workspace analysis

- **Read-only outside the workspace.** Inspect `specs-transforms` packages and `spectacular-plugin` freely; never edit, build, branch, or commit in them.
- **No fixes.** This command works out what is required; the building happens later, per package, in dependency order.
- The only writes are the analysis document at `specs-local-workspace/adr/NNN/plan.md` and the one-line pointer in the ADR (step 7).

## Outline

1. **Setup**: Run `scripts/check-prerequisites.sh --json --paths-only` from repo root. Derive `ADR_NAME` from `BRANCH` (must match `###-short-description`; halt otherwise). Read `adr/$ADR_NAME.md` in full.

2. **Extract the surface**: From the ADR's Decision section, list every new or changed type, field, schema key, and convention — these are the search terms for step 4. A surface reaches a consumer in two ways: through code that reads or writes it, and through an artifact that *describes* it — a Storybook page, an analysis report, a grading rule, a shipped authoring rule. Search for both; the second kind never appears in a type reference.

3. **Consumer roster** (the implement skill's dependency tiers; confirm against each package's `package.json` rather than assuming):
   - Tier 2 — `specs-from-figma`, `figma-from-specs`, `from-specs` (all in `specs-transforms`), and `spectacular-plugin` (compiles the first two from source)
   - Tier 2b — `react-from-specs`, `webcomponents-from-specs` (depend on `from-specs`)
   - Tier 3 — `specs-cli` (this repo)

   **The CLI is more than the generate path.** Each of its secondary surfaces carries its own copy of the schema's vocabulary, so a surface left unread ships a CLI that contradicts the ADR while the generate path honors it. Resolve every row — reached, or one line saying why not:

   | Surface | Where | What an ADR can reach there |
   |---|---|---|
   | Storybook page templates | `packages/cli/src/storybook/templates/pages/`, `src/storybook/concerns/` | A page that lists, renders or tabulates the new surface — Foundations, Components, Versions, Analysis, Visual Testing — or a concern registry entry deciding whether that page exists at all |
   | `specs analyze` reports | `packages/cli/src/analyze/` (`Props`, `Styling`, `Keys`, `Foundations`, `Themes`, `Roles`, `Dependencies`, `Guidelines`, `Supplemental`) | An analyzer that must count, group or report the new surface, or a report column whose meaning changes under it |
   | `specs version` reports and rules | `packages/cli/src/version/rules/` (`semver.ts` rules data, `grade.ts` engine), `src/version/report/`, `src/version/diff/` | A diff concern with no grading rule, so a breaking change grades as no bump; a report dataset that cannot describe the change |
   | Shipped skills, rules and references | `packages/cli/src/skills/` — `rules/*.yaml`, `references/*.md`, and the `*.md` skills themselves | Authoring guidance that still teaches the old shape, or a rules entry that forbids the new one |
   | Foundations data and caches | `packages/cli/src/utilities/loadFoundations.ts`, `src/bridge/knownFoundations.ts`, `src/cache/` | Foundations data the new surface must read, or a cache concern that has to carry a new field before render can resolve it |

4. **Per-package requirements**: For each package, first settle **whether the ADR's surface reaches it at all**. A package the surface never touches gets one line saying why, and nothing more — that line is worth stating, because it tells an implementer not to open that package.

   For every package the surface does reach, produce:
   - **Work items phrased as observable behavior** — what the package must read, emit, render, or surface, including UI affordances such as plugin panels and settings controls. Never phrased as an internal refactor.
   - **A `file:line` anchor per item**, naming the function or declaration that has to change, so the item can be started without a search.
   - **The verification method** — which test suite, round-trip, parity check or manual check proves the item is done.

   For `specs-cli`, work the secondary-surface table in step 3 row by row before writing the section. A surface whose artifact is data rather than code — a rules YAML entry, a reference markdown page, a cache concern — still gets an anchor: the file plus the key or heading the item lands under.

   Read the code closely enough to find what the ADR could not know: a comparison that will not hold for the new value shape, a code path that loses an unrelated declaration, an adjacent capability the package never implemented that bounds what this one can mean. Those findings change the work, and they are the main reason this command reads source instead of reasoning from the ADR.

5. **Clarify requirements** — the reading will surface questions the ADR does not answer: presentation behavior, interaction between the new surface and existing output, precedence and defaults. These are requirements decisions, not findings. Collect them, then resolve each with `AskUserQuestion`, naming 2–4 concrete options with their consequences — never bury an open requirement in the document as a hedge or a "TBD". Example shape: *does each enum member of an object prop get its own output section, sweeping that member with every other prop — sibling members included — at its default?* Record each answer in the analysis under the owning package as a **Requirement** line the work items then honor.

6. **Write the implementation analysis** to `specs-local-workspace/adr/NNN/plan.md`:
   - Title: `ADR-NNN adoption: <topic>`, with an "Analyzed <date> against <branch>" line and whether the schema had landed
   - A framing paragraph linking the ADR and stating the total work: how many packages, how many items
   - A summary table: `Package | What has to be built | Items | Verification`
   - One `##` section per package, **opening with the work items** as a checklist with their anchors, then the verification line, then any `Requirement` lines that govern them. Current behavior appears only where it names the code an item must change. A package the surface does not reach gets one line
   - The `specs-cli` section additionally resolves each secondary surface from step 3 — Storybook page templates, `specs analyze` reports, `specs version` reports and rules, shipped skills/rules/references, foundations data and caches — as its own `###` subsection with items, or as one line saying the surface is untouched and why
   - An adoption-order section mapping the work to the dependency tiers, naming anything that jumps the queue — a missing fixture or an unbuilt capability that blocks everything downstream goes first, out of tier order
   - A cross-cutting section for what only emerges from reading every package together: a bug shape that recurs, a convention that must have exactly one owner, a failure that surfaces in generated code rather than in any package's suite

7. **Pointer in the ADR**: Append one line to the ADR's Downstream Impact section: `` Per-package implementation analysis: `specs-local-workspace/adr/NNN/plan.md` (maintained outside this repo). `` The path only — never any analysis content (Constitution III, and the IP rule above).

8. **Report**: A table — `Package | What has to be built | Items | Verification` — followed by the analysis file path and the total item count. Lead the prose with what the reading revealed that the ADR did not know. State that `/specs.adr.accept` is the next step.

## Key rules

- **The document answers "what has to be built."** Every section earns its place by contributing to that. A description of how a package behaves today belongs in the document only as the anchor for an item that changes it — never as a prediction of what would happen if the ADR shipped unimplemented, which is not a scenario anyone runs.
- The ADR stays internals-free (Constitution III); the workspace analysis is where internals live. One document per ADR, not per package.
- **Never copy analysis content into GitHub** — not into the ADR, an issue, a PR body, or a repo file. The cited packages are published obfuscated; their internals stay in the workspace. The ADR's pointer line (step 7) is the one sanctioned mention: the path, nothing more.
- **Say when a package needs nothing, and why in one line.** An absent row reads as an oversight; a stated "the surface never reaches this package, because …" is a finding.
- **A described surface counts as a consumer.** A Storybook page, an analysis report, a grading rule or a shipped authoring rule that still states the old shape is a defect the ADR introduced, not documentation drift to pick up later. It gets a work item like any code path.
- **A work item without an anchor is not a work item.** If the code that must change cannot be named, the reading is not finished.
- If fanning out read-only subagents to cover packages in parallel, state the cost expectation before launching and report actuals.
- Use absolute paths for all file operations.
