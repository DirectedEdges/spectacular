# ADR: Whether a Stroke Occupies Layout Space Is a Declared Fact

**Branch**: `134-stroke-layout`
**Created**: 2026-12-13
**Status**: ACCEPTED
**Summary**: A `strokeIncludedInLayout` boolean says whether a stroke occupies space in the element's box, beside weight and alignment.
**Deciders**: Nathan Curtis (author)
**Supersedes**: *(none)*

---

## Context

`Styles` carries four stroke members — `strokes` (paint), `strokeAlign` (where the stroke sits relative to the boundary), `strokeWeight` (how thick), and `strokeDashPattern` (dash geometry). Between them they describe what a stroke *looks like* and *where it is painted*. None of them says whether the stroke **costs the element any space**.

In Figma that fact is declared, not derived. Auto-layout frames carry `strokesIncludedInLayout: boolean` — available on `FrameNode`, `ComponentNode`, `ComponentSetNode`, `InstanceNode` and `SlotNode`, and applying exclusively to auto-layout frames. Figma's own documentation describes the enabled case as mirroring CSS `box-sizing: border-box`: the stroke does not overlap children, and it is factored into the frame's dimensions.

Two elements with identical `strokeAlign: INSIDE` and `strokeWeight: 1` therefore behave oppositely, and the spec records them identically:

```yaml
# Both specs are byte-identical in their stroke declarations
styles:
  strokes: "#cccccc"
  strokeAlign: INSIDE
  strokeWeight: 1
  padding: { top: 12, end: 4, bottom: 12, start: 4 }

# Frame A, strokesIncludedInLayout true  → 69 × 27, padding measured inside the stroke
# Frame B, property absent               → the stroke costs nothing on either axis
```

A consumer reading these specs has no way to tell them apart, so every consumer that must choose between a space-occupying stroke and a free one is choosing blind:

- A CSS emitter must pick `border` (in the box) or `outline` with a negative `outline-offset` (outside it). One answer is applied to both designs, and whichever is chosen is wrong for roughly half the elements in a library.
- `figma-from-specs` cannot restore the property it never received, so a rendered frame loses its author's declaration.
- Anything measuring emitted output against a Figma baseline sees a systematic size error it cannot attribute.

The gap is a missing declaration, not a mapping defect. This ADR adds the declaration. **Which platform construct each emitter chooses from it is out of scope** — that is a binding decision, taken in `mappings/bindings/*` and implemented downstream, and nothing in this ADR constrains it beyond requiring that the value be available to make it.

---

## Decision Drivers

- **A declared fact must not be derivable from the others** (Constitution III) — `strokeAlign` and `strokeWeight` describe the stroke's geometry; neither implies whether that geometry is charged to the element's box. Three properties already in the contract do not answer the question.
- **Naming governance order** (Constitution VI) — rule 1 requires two or more code platforms agreeing on a term; rule 2 falls back to one code platform; rule 3 defers to Figma only when no code platform expresses a strong opinion and deviating would be costly. The ADR must cite which rule applies and name the platforms.
- **Minimal property surface** (Constitution III) — one member carrying one fact, not a member per rendering mechanism.
- **Platform-neutral contract** (Constitution III and VI) — the schema states what the designer declared, never which API a generator should reach for. A value named after one platform's construct forces every other platform to translate at its own boundary.
- **Degrade only with data the spec carries** — where a runtime's payload does not expose the value, the key is omitted. A fabricated default is worse than an absent key, because absence is documented and a fabrication is not.
- **Additive only** — existing specs stay valid; the change class stays MINOR.
- **Type ↔ schema parity** (Constitution I).

---

## Options Considered

### Decision 1 — The shape of the value

#### Option A: A boolean, `strokeIncludedInLayout: boolean` *(Selected)*

A single binary member. `true` means the stroke's geometry is charged to the element's box; `false` or absent means it is not. How *much* space is charged stays where it already lives: `strokeWeight` gives the amount and `strokeAlign` gives the distribution, so `OUTSIDE` at weight 1 charges a full pixel per side and `CENTER` charges half.

```yaml
# After
styles:
  strokes: "#cccccc"
  strokeAlign: INSIDE
  strokeWeight: 1
  strokeIncludedInLayout: true   # optional — MINOR
```

**Pros**:
- The question is genuinely yes-or-no. The member answers exactly it and adds no second concept.
- Matches the three established binary structural members on `Styles` — `clipsContent`, `wrap` and `itemReverseZIndex` — each of which is a non-token-bindable yes/no fact about a container, reusing the existing `BooleanStyleValue` definition without introducing a new named definition.
- Faithful to the source declaration, which is itself a boolean, so capture neither widens nor narrows what the designer stated.
- Composes cleanly with the two members that supply the magnitude, keeping one fact per member.

**Cons / Trade-offs**:
- `BooleanStyleValue` admits no `null`, so a variant cannot drop the value its base element carried, the way it can for `strokeAlign` or `layoutSizingHorizontal`. This is the standing limitation of every boolean on `Styles`, not a new one.
- If per-side layout participation ever becomes expressible, the member changes shape. So would a string enum — the alternative that survives it is a `Sides` object, which Decision 1 Option C rejects on evidence grounds.

#### Option B: A two-valued string enum *(Rejected)*

A named `StrokeLayoutStyleValue` of `'INCLUDED' | 'EXCLUDED' | null`, following the structural-enum pattern of `StrokeAlignStyleValue` and `LayoutSizingStyleValue`.

**Rejected because**: the constitution's structural-enum rule governs properties with a *closed set of values carrying meaning the key cannot* — `FIXED`/`HUG`/`FILL` name three distinct mechanisms, so the key alone is uninformative. Here the key is already a complete question and the values restate it. The enum buys one thing, a `null` for variant removal, and pays for it with a new named definition, a new exported type, and an inconsistency with the three booleans already on `Styles` that answer questions of the same shape.

#### Option C: A per-side object, `Style | Sides` *(Rejected)*

Mirror `strokeWeight` and `padding`, which admit a scalar or a four-side object.

**Rejected because**: no platform in scope declares layout participation per side. Figma declares one value for the frame; CSS's `border` is per-side only in *width*, not in whether the border box exists. A per-side member would be a shape the capture path can never populate honestly, so three of its four values would always be fabricated.

---

### Decision 2 — What the member is called

#### Option A: `strokeIncludedInLayout` *(Selected)*

Figma's term, normalized to the singular `stroke*` prefix the schema's three stroke modifiers already use.

The naming rule that applies is **Constitution VI rule 3** — defer to Figma's vocabulary when no code platform expresses a strong opinion. Rules 1 and 2 are unavailable here, and the reason is worth stating plainly, because it is the opposite of the usual case:

| Platform | Stroke that occupies space | Stroke that costs nothing | Names the distinction? |
|---|---|---|---|
| CSS | `border` — part of the border box | `outline` — specified as not affecting layout | Yes, as a pair |
| SwiftUI | no property; the view is inset or padded to make room | `.border(_:width:)` and `.overlay(…stroke())` draw within the existing bounds | No |
| Jetpack Compose | no property; `Modifier.border` is combined with `padding` | `Modifier.border` alone draws inside the measured size | No |

Two or more platforms do not agree on a term, so rule 1 fails. Rule 2 would hand the naming to CSS, and CSS's pair are two *rendering constructs*, not a declaration — which is Decision 3's subject. What all three platforms do share is the word **layout**. A member named for layout participation is readable on every one of them; a member named for a construct is readable on one.

The rename from Figma's plural `strokesIncludedInLayout` to the singular `strokeIncludedInLayout` follows the family already in the contract — `strokeAlign`, `strokeWeight`, `strokeDashPattern`, the last of which the schema already renamed from Figma's bare `dashPattern`. The plural `strokes` names a paint list; a modifier of the stroke is singular.

**Pros**:
- Names the fact, in the one word every platform in scope shares.
- No abbreviation, and consistent with the three sibling modifiers.
- The round trip through `figma-from-specs` is a pass-through, with the plural restored by the binding table rather than by every consumer.

**Cons / Trade-offs**:
- Slightly long. The constitution forbids the abbreviations that would shorten it.
- Diverges by one character from the source property name, which the Figma binding declaration absorbs.

#### Option B: `strokeBox: 'BORDER' | 'OUTLINE'` *(Rejected)*

Name the member for the box the stroke belongs to, and name the values with CSS's pair.

**Rejected because**: it writes one platform's rendering mechanism into a platform-neutral contract. `OUTLINE` is meaningless on iOS and Android, which have no outline construct, and it pre-empts Decision 3 by deciding the CSS emitter's choice inside the schema. A spec is a record of what a designer declared, and no designer declared "outline."

#### Option C: `strokesIncludedInLayout`, Figma's exact spelling *(Rejected)*

**Rejected because**: the plural breaks the singular modifier family the contract has already established, for the sole benefit of a byte-identical match the binding table exists to record.

#### Option D: `strokeAffectsLayout` or `strokeOccupiesSpace` *(Rejected)*

Plainer English for the same fact.

**Rejected because**: both are inventions where a faithful, equally neutral term exists, and rule 3 is a direction to defer, not a licence to paraphrase. Neither is clearer than the term it would replace.

---

### Decision 3 — Which elements carry the member, and what absence means

#### Option A: The stacking container element types, omitted when false *(Selected)*

The member is emitted on `container` and `slot`, and only where the element both stacks its children and carries a visible stroke. `false` is the declared default, so an absent key and `false` mean the same thing and the key is omitted when false, as `clipsContent` and `wrap` already are.

```yaml
# Declared in schema/styles.schema.json
strokeIncludedInLayout:
  $ref: "#/definitions/BooleanStyleValue"
  description: "Whether the stroke's weight counts toward the element's own size, on an element that lays out its children."
  default: false
```

An `instance` is excluded, and the reason is the contract's own, not a convenience. An instance records no stroke at all — not its paint, not its weight, not its alignment — because its appearance is inherited from the component it instantiates. A member stating whether *that* stroke occupies layout space would be the only stroke fact an instance carries, which a consumer could not act on. If an instance's appearance ever becomes recorded, this member joins it with the rest.

**Pros**:
- Presence tracks the source declaration exactly. The property applies only to auto-layout frames, so emitting it on a rectangle would state something no one declared.
- Absence is documented by `default`, and recorded in `mappings/bindings/_defaults.json` alongside the other three stroke defaults, so a consumer resolving an absent key has one place to look.
- Costs nothing in spec size for the common case.

**Cons / Trade-offs**:
- Two runtimes capture the same spec, and a value present from one and absent from the other reads as `false` rather than as unknown. The default makes that safe but not visible; verifying each runtime's coverage belongs to `/specs.adr.analyze`.

#### Option B: Every element that can carry a stroke *(Rejected)*

**Rejected because**: Figma declares the property on auto-layout frames only. For shapes and vectors there is no declaration to capture, so the value would be invented — and a key whose value is sometimes a record and sometimes a guess is worse than no key.

#### Option C: Emitted always, including when false *(Rejected)*

**Rejected because**: the schema omits members at their declared default throughout. Writing `false` on every stroked container adds bytes and says nothing the `default` does not already say.

---

## Decision

A single optional boolean joins `Styles`, named `strokeIncludedInLayout`, defaulting to `false`, present on the `container` and `slot` element types where the element stacks its children.

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Styles.ts` | Added optional member `strokeIncludedInLayout: boolean` to `Styles`, after `strokeDashPattern` | MINOR |
| `Styles.ts` | Added `'strokeIncludedInLayout'` to the `StyleKey` union | MINOR |

**Example — new shape** (`types/Styles.ts`):
```yaml
# Before
Styles:
  strokes: ColorStyle
  strokeAlign: StrokeAlign | null
  strokeWeight: Style | Sides
  strokeDashPattern: StrokeDashPattern | null

# After
Styles:
  strokes: ColorStyle
  strokeAlign: StrokeAlign | null
  strokeWeight: Style | Sides
  strokeDashPattern: StrokeDashPattern | null
  strokeIncludedInLayout: boolean   # optional — MINOR
```

No new exported type is introduced. The member reuses `boolean`, as `clipsContent`, `wrap` and `itemReverseZIndex` do.

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `styles.schema.json` | Added property `strokeIncludedInLayout` under `#/definitions/Styles/properties`, `$ref` to the existing `#/definitions/BooleanStyleValue`, with `default: false` | MINOR |

**Example — new shape** (`schema/styles.schema.json`):
```yaml
# New property under #/definitions/Styles/properties
strokeIncludedInLayout:
  $ref: "#/definitions/BooleanStyleValue"
  description: "Whether the stroke's weight counts toward the element's own size, on an element that lays out its children."
  default: false
  # not in required[] — optional member
```

No new definition is added, so Constitution I's named-definition obligation is not engaged.

### Binding and reference changes (`mappings/`)

| File | Change | Bump |
|------|--------|------|
| `mappings/bindings/_defaults.json` | Added `defaults.strokeIncludedInLayout` with `assumed: false`, declared by the schema property's `default` | PATCH |
| `mappings/bindings/figma.json` | Added `concepts.styles.strokeIncludedInLayout`, `bound`, targeting the node property on the `component`, `frame` and `slot` elements | PATCH |
| `mappings/bindings/css.json` | Added `concepts.styles.strokeIncludedInLayout`, `bound`, and added the key to `concepts.styleRules.strokeRendering` — its `keys`, its `inputs`, and a `strokeInLayout` predicate the `asOutline` case now reads | PATCH |
| `mappings/_style-page-content.json` | Added a `keys.strokeIncludedInLayout` entry so the generated reference page carries the member | PATCH |

Two points about the bindings, both settled by what the files already declare rather than by preference:

- **Only `figma.json` and `css.json` carry per-style-key rows.** DSPEC-41 obliges a binding to declare a disposition for every property of `Styles`, and these two are the bindings that do — `react.json` and `webcomponents.json` declare props and anatomy, and their style story is the CSS one. Neither gains a row.
- **The CSS rule gains an operand, not an output.** The `strokeRendering` rule in `css.json` is an ordered case table over a declared operand set (DSPEC-47). The member emits no declaration of its own; it enters as an input and as a `strokeInLayout` predicate the `asOutline` case reads, so the table now selects `border-*` or `outline-*` from the declared value rather than from the form of `strokeWeight` alone. The weight's form still decides the remaining case, because an outline cannot express four widths.

### Notes

- The member is optional because the fact is only declared on auto-layout frames. Making it required would oblige every element to answer a question most elements are not asked.
- `strokeAlign` and `strokeWeight` are unchanged. The distribution and the magnitude of the stroke stay where they are; this member states only whether that geometry is charged to the box.
- The member is not token-bindable, prop-bindable or conditional. It is a structural fact, in the same class as `clipsContent`.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes.
- **Parity check**: `Styles.strokeIncludedInLayout: boolean` in `types/Styles.ts` maps to `#/definitions/Styles/properties/strokeIncludedInLayout`, which `$ref`s `#/definitions/BooleanStyleValue` (`type: boolean`). The `StyleKey` union gains the matching literal. This is the same type-to-schema relationship `clipsContent`, `wrap` and `itemReverseZIndex` already hold, where a TypeScript `boolean` meets a schema `$ref` to the shared boolean definition.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-from-figma` | Capture the member | Record the declared value on the stacking container types. Both runtimes expose the property — the Plugin API on its auto-layout mixin, the REST payload on its frame-properties trait. |
| `figma-from-specs` | Restore the member | Write the value back when rendering a spec to the canvas, so a round trip no longer drops the declaration. |
| `react-from-specs` | None | Checked against its source: it declares no stroke styling of its own. The stroke story for both emitters is the CSS transform's. |
| `webcomponents-from-specs` | None | As above. |
| `from-specs` | None | As above — the shared core carries no stroke handling to extend. |
| `specs-cli` | Read the member in the CSS transform | The stroke rule selected between a space-occupying stroke and a free one from the form of `strokeWeight`; the declared value becomes its input instead, read per element so one mechanism holds across an element's variants. |
| `specs-plugin-2` | Recompile | No behavioral change; the member travels through the plugin's capture path with the rest of `Styles`. |

Required actions are stated in general terms. Per-package depth belongs to `/specs.adr.analyze`.

---

## Semver Decision

**Target version**: `0.43.0` — the version of `@directededges/specs-schema` on the active `release/next` branch this ADR merges into.

**Change class**: `MINOR` — for CHANGELOG placement, not a version bump.

**Justification**: every change is additive. One new optional member on `Styles`, one new literal in `StyleKey`, one new optional schema property referencing an existing definition, and additive binding entries. No member is removed, renamed, or made required, and no existing spec stops validating. Constitution III and the versioning rule classify additive optional fields as MINOR.

---

## Consequences

- A spec states whether an element's stroke occupies layout space, so each consumer that must act on the fact reads it instead of assuming it.
- A consumer reading an absent key resolves it to `false` through the schema `default` and the defaults table, which is the behavior every consumer already implements today.
- The choice of platform construct — a border, an outline, an inset shape, an added padding — becomes a binding decision per platform, recorded in `mappings/bindings/*`, and is not constrained by this ADR.
- A round trip through `figma-from-specs` preserves the declaration rather than dropping it.
- `BooleanStyleValue` admits no `null`, so a variant cannot remove an inherited `strokeIncludedInLayout`. Should variant-level removal of boolean members become necessary, it is a change to that definition affecting all four boolean members at once, not to this one.
- Per-side layout participation remains inexpressible. No platform in scope declares it, and admitting it would require a shape the capture path cannot populate.
- An element whose variants disagree resolves to one mechanism: where any layer declares the stroke included in layout, every declaration set that element emits uses the border. A border and an outline cannot override one another in the cascade, so mixing them within an element would leave an earlier layer painting under a later one.
- An `instance` still records no stroke facts. The exclusion is not a gap in this member; it follows from the appearance narrowing that governs every stroke key, and lifting it is a decision about instances, not about strokes.
