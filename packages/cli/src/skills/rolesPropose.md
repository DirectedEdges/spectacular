---
name: specs-cli.roles.propose
description: Propose a role for every component and every unannotated anatomy element in a library, as a markdown table a system designer marks up — then stop. Reads specs, needs no Figma access, and writes nothing to Figma.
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

# Propose roles

Produce `reports/<YYYY-MM-DD>.roles.proposal.md`: a per-component table proposing a [role](https://spectacular.systems/roles/) for each unannotated anatomy element, with the evidence behind it and a **Decision** column a system designer edits in place.

This skill **authors its report**, unlike the others here. Which role an element takes is a judgment — the discriminator between `checkbox`, `switch` and `togglebutton` is what the control does when operated, which no prop records. A rule that read `checked` + `indeterminate` and emitted `checkbox` would be right about `checkbox` and wrong about `toggle`, `switch` and `togglegroup`. Everything below exists to keep that judgment reviewable.

Nothing is written to Figma. The sweep is `specs-cli.roles.apply`, and it runs only after a human has marked this file up.

**The proposal runs on specs alone, and the plugin bridge is optional here.** Every fact the judgment needs — anatomy keys and element types, the Figma layer name behind each key in `$extensions['com.figma'].name`, props and their enums, which elements are instances of other components — is in the spec files and the analysis reports. A live bridge adds two things and no more: which variants witness each element, and annotations standing on a layer that the last `generate` did not read. Run without it rather than stopping, and say in the report that those two columns are unavailable.

The bridge is a gate on **writing**, not on proposing. `specs-cli.roles.apply` carries that gate, and a proposal made with no Figma access is reviewed and applied exactly like any other.

## Steps

1. **Check the preflight.** One hard requirement: `settings.spec.roles` must be `true` in `config/settings.yaml`, or generated specs carry no roles at all and the before-measure reads zero when it is really unmeasured.

   Then check the bridge, for enrichment only:

   ```bash
   specs bridge status
   ```

   - **Not running** → say so in one line and carry on. The report loses the variant-coverage and standing-annotation columns, and nothing else. Do not stop, do not ask the user to open the plugin, and do not offer to resume later — the proposal they are waiting for does not need it.
   - **Running** → confirm which file before you read a byte from it. When the printed key equals a `key` under `data.sources`, you are in the right file. A mismatch does not mean the wrong file: an unsaved document reports an id like `unsaved-1uzd9salubn (DE Library)` that can never equal a published key. Prove identity by reading instead — `/inspect` one component with its `pageId` and `nodeId` from `specs/latest.metadata.yaml`, and treat a returned name and anatomy matching that spec as proof. Anything else, drop the enrichment and proceed from specs alone.

   An unverified bridge is **ignored, never trusted**: this skill writes nothing to Figma, so a wrong file costs a wrong column rather than a wrong write. The file-identity gate that matters is in `specs-cli.roles.apply`, which is where the writing happens.

2. **Produce the inputs.**

   ```bash
   specs analyze
   ```

   `analysis/roles.yaml` is the before-measure and the list of bare elements with their types. `analysis/props.yaml` is the cross-library prop inventory. `analysis/dependencies.byComponent.yaml` says which elements are instances of other components.

3. **Read what is already annotated, first.** In `analysis/roles.yaml`, any component with a `roles` entry was annotated by hand, and it is the library's own convention. It calibrates everything else — one hand-annotated field component settles how every other field in the library should read. Check it for gaps too: a partial annotation is a likely oversight, and proposing the missing part is one of the most valuable rows in the report.

4. **Read the components — from their specs first.** Each `api.yaml` gives, per anatomy key: the element type, `instanceOf` where the element routes into another component, and **the Figma layer name in `$extensions['com.figma'].name`** wherever the key does not reconstruct it. That name is often the strongest evidence in the report — a layer named `Field.Label` says what `fieldLabel` only hints at, and `Required indicator` settles a key that could have been anything.

   Read the props too, from the same file: an enum of `Rest`/`Hover`/`Focus` beside a `value` text element describes a control more precisely than any layer name does.

   **Then enrich from the live file, if step 1 left you a verified bridge.** `POST /inspect` per component, with `pageId` and `nodeId` from each spec's `metadata.source`, and `conventions` / `settings` taken from `specs/latest.metadata.yaml` — that file records the resolved pair, so do not reconstruct it. It adds two facts the spec does not carry: which variants witness each element — a spec's `detectedIn` names one witness, not the set — and annotations standing on a layer since the last `generate`.

   Neither is load-bearing. A proposal built from specs alone is complete; it reports one fewer column.

5. **Read the vocabulary, in this order.** [Choosing a role](https://spectacular.systems/roles/choosing/) first — it is the differentials, which is where most of the judgment comes from. Then the per-role pages for the mechanics of each candidate, which also state **which parts each control accepts and on which element types**; a part proposed onto a type its control does not accept will not resolve.

   Two pages, not three. [Precedence](https://spectacular.systems/roles/precedence/) answers one question — how a role, a states classification and an action resolve when they land on the same element — and on a first sweep over a library that carries no roles yet, nothing competes. Fetch it when you hit that collision or when auditing a library that is already annotated. A 64-row first sweep used nothing from it.

6. **Name what each component is, before looking at any element.** Walk the component list — every spec, not every element — and write down one answer per component: the control role it takes, or that it takes none. Two passes, and this is the first, because the element-by-element walk cannot produce this answer and will not notice it is missing.

   The evidence is already in hand from step 4. A component whose anatomy holds a `value` text element under an `input` container, with a `state` enum carrying `Focus` and an `invalid` boolean, **is a `textbox`** — nothing else in the vocabulary fits that shape. A component whose anatomy is a label and a leading icon and whose props are `hierarchy` and `size` is a `button`. Say which, in the report, for all of them.

   Three habits that lose a whole component:

   - **Proposing parts without their control.** `label`, `value` and `errormessage` resolve *to a control in the same component*. A text field annotated with `label` on its label and nothing on the control emits a `<label>` pointing at a `<div>`, which is worse than no annotation.
   - **Treating "no annotation in Figma" as "no role to propose."** The before-measure counts what the library already declares; this report is what it should declare. A library at 3 of 40 annotated is where the obvious controls are all still missing.
   - **Skipping a component because its control is not implemented yet.** Propose the concept and mark it `(Not yet supported)` — the rule in step 7 — rather than leaving the row out.

   A component taking no control role is a normal answer and goes in the no-role list of step 8 with its reason. What is never acceptable is a component the report does not mention.

   **Then decide which element carries it — for a collapsing control, this is the whole ballgame.** `textbox` and its siblings collapse their subtree into a native control: annotated parts are consumed or lifted, and everything else is dropped. So the role goes on **the innermost element that represents the control**, never on the frame that holds its adornments.

   Measured on five libraries, the two that annotate the inner element lose nothing. The three that annotate the outer frame each lose their field's leading icon and clear button, and one lost the field's entire visual box — its background, border, radius and padding lived on the inner element the collapse discarded, so the input rendered bare while a stylesheet rule for a dropped element sat unused beside it.

   The tell is in the anatomy you already read: if the candidate element's own styles are layout alone — `layoutMode`, `itemSpacing`, a width — and a descendant carries `backgroundColor`, `strokes`, `cornerRadius` and `padding`, that descendant is the control and the candidate is its wrapper. Propose the descendant.

   Resolution warns about what a collapse will drop, so a proposal that trips those warnings is one to re-read before applying, not after.

   **Then check each control against the parts it accepts.** This is the half that can see what is *absent* — an element-by-element walk only ever looks at elements that exist, so a part the design never drew is invisible to it.

   Each control role's page carries a "Roles" table listing the parts it accepts. Read it as a checklist and ask, for every control you are proposing: does this component have an element for each part, and if not, why not?

   | Control | Parts it accepts |
   |---|---|
   | `textbox` family | `label`, `description`, `errormessage`, `value`, `placeholder` |
   | `checkbox`, `radio`, `switch` | `label`, `description`, `errormessage`, `indicator` |
   | `group` | `label`, `description`, `errormessage` |
   | `disclosure` | `label`, `panel`, `indicator` |
   | `button`, `togglebutton`, `link` | `label`, `description`, `indicator` |
   | `spinbutton` | `label`, `description`, `value`, `increment`, `decrement` |
   | `slider` | `label`, `description`, `value`, `indicator` |
   | `progressbar`, `meter` | `label`, `value`, `indicator` |
   | `status`, `alert` | `label`, `description`, `indicator` |

   The last three rows are the announcement and measurement families, and they were missing from this table while every other family had one — four rows on a live sweep rested on inference where the rest had a checklist. **A control not listed here accepts the value-bearing part set**: `label`, `description`, `value`, `indicator`. Take that as the default rather than proposing nothing, and say in the report that the row came from the default.

   An absence resolves one of two ways, and they want different outcomes:

   - **The element exists and you did not propose for it.** A defect in the proposal. Add the row.
   - **The design has no such element.** A finding about the library, reported and never proposed — there is nothing to annotate. State which components are affected and what the consequence is.

   The second is the one worth the pass. On a real 69-component library every field had a label and a description and **no component drew an error message at all**, so `errormessage` — fully implemented — went unproposed and unmentioned. Ten components could say what a value is for and none could say what was wrong with it. No per-element reading surfaces that; only asking what a control usually comes with does.

   Check the inverse too: a part with no control anywhere in its component is valid — that is a provider declaring what it offers — but a part whose control is a *deferred-vocabulary instance* will emit an id pointing at nothing. Report those rather than proposing them.

7. **Write the report, in this order.** The shape matters: a reviewer reads the decisions first and the exceptions after.

   **Intro.** Three sentences on what a role is and why it cannot be derived, then one sentence carrying every number — components, elements, roles proposed, roles that do not exist, Figma changes needed, components needing none — then the decision rule. No separate summary table; it duplicates the intro. Follow it with an anchor list of the sections.

   **Proposed roles.** One flat table for the whole library, not per-component tables. Reviewers do group by component, but the flat shape is what makes a library-wide inconsistency visible — eight `label` rows side by side is how a missing ninth gets noticed.

   | Column | Content |
   |---|---|
   | `✓` | `[x]` to apply, `[ ]` to skip. Default every row to `[x]` |
   | Component | spec key |
   | Element | anatomy key |
   | Role | the concept, linked to its page on spectacular.systems |
   | Rationale | the evidence, prefixed by a marker where one applies |

   Append `(Not yet supported)` to a role that emits nothing, and keep its link — a link is to documentation, not a claim that the concept works. **Take support from the Inventory's status, never from whether a page exists**: `group`, `radio` and `textarea` have complete pages and emit nothing. Only **Implemented** emits; **Specified** and a bare dash do not. Reading the link as the signal mislabels six rows on a library of this size, and the error only surfaces when someone runs the transform and finds a `<div>` where they expected a `<fieldset>`.

   `[x]` / `[ ]` rather than a checkmark-or-blank, so clearing a row is a positive act. Blank cannot distinguish "rejected" from "never read", and both would stop the sweep.

   No confidence column: on a real library it is one value for ninety per cent of rows, which is a column of noise that also hides the few rows worth arguing about. Put `⚠️ Lower confidence` at the front of those rows' Rationale instead.

   Prefix a row with `✏️ Figma change, see below` when it depends on an asset change. Propose the role on the element that **will** exist, so the table is the whole picture rather than the applicable part of it.

   Rationale carries **checkable evidence only** — `an open prop and a panel beside it`, `Field.Label, a text sibling of the control`. Never provenance:
   a rationale reading "library convention" on eleven rows tells a reviewer nothing they can verify, and it is really a pointer to a sentence below the table. Put that sentence below the table and let each row stand on its own evidence.

   **Figma asset changes**, below the proposal table. An element carries at most one role, so a component needing two semantics across its variants has to say so with two elements — a banner that interrupts as a danger and confirms as a success cannot do both on one. Show it as before and after layout trees, each node `<layer name> (<type>) ## comment where needed`, indented. Keep the prose to a few sentences; the trees carry the explanation.

   **Proposed new roles**, below that. Only concepts that are **not in the vocabulary at all** — a concept that exists but emits nothing is real vocabulary and belongs in the proposal table marked `(Not yet supported)`. Columns:
   `#`, Role, Apply to, Rationale (one or two sentences), Existing alternatives. Then any gaps that are not new roles as short bullets: a missing resolution rule, a concept with no page, concepts deferred by design.

   **Always propose the concept the element actually is**, even when nothing emits for it, and name the working alternative in the Existing alternatives column. A spec recording what an element is stays true as support arrives; one recording a near-miss has to be re-annotated, and nobody will remember which rows were compromises.

8. **Say where no role belongs.** Most elements take none, and that is a correct outcome rather than a gap. A table of component names grouped by reason:
   deferred concepts, concepts that do not exist, layout-only, blocked on something else. Then the elements inside *annotated* components left bare on purpose — those are the ones a reviewer will otherwise ask about. Three recurring traps:

   - A part cannot resolve to a control in **another** component — parts resolve by component. A trigger component and a panel component used together cannot pair, so do not propose the part; record the gap.
   - An `aria-label` text layer is not a `label`. That part emits a visible `<label>`; an accessible name with no visible text reaches the output as a contract prop.
   - A control's own text is its content, not a `label`. Proposing `label` on a button's or disclosure's text points a `<label>` at a button.

9. **Reconcile, then validate.** Every component must appear exactly once across the proposal table and the no-role list — compute it rather than trusting the prose, because a component addressed in neither is invisible, and that is how two whole components get missed. Then check every row: the element key exists in that component's anatomy, and the role is in the vocabulary. A row naming an element that is not there fails at write time, mid-sweep.

10. **GATE — human review.** Hand over the path and stop. The reviewer clears the `[x]` on anything they reject. If they question a proposal, settle it to apply or skip in conversation and edit the row — the report never carries a third answer, because the applier would have to interpret one.

