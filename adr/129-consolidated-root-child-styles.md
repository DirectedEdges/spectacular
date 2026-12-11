# ADR: Wrapper Collapse Eligibility and the Wrapper's Displaced Layout

**Branch**: `129-consolidated-root-child-styles`
**Created**: 2026-11-25
**Revised**: 2026-12-11
**Status**: DRAFT
**Summary**: *(written at implementation — see `/specs.adr.implement`)*
**Deciders**: Nathan Curtis (author)
**Supersedes**: *(none — refines ADR-058, ADR-083 and ADR-104)*

---

## Context

A component whose root layer wraps a single child is recorded with the wrapper gone. ADR-058 does it for a lone `text` or `glyph` child, ADR-083 for a lone slot. The child is promoted in the wrapper's place, so the spec carries **one** `elements` entry and **one** `styles` map where Figma had two layers.

`anatomy.<key>.type` becomes the child's type. A consolidated root therefore declares `type: slot`, `type: text` or `type: glyph` — never `container` — which is the fact every rule below turns on.

### The contract does not say what a type admits

`Element.styles` is a single `Styles` for every element type, and `AnatomyElement.type` does not constrain it. The schema does acknowledge the idea in one place: `TextContentStyles` and `GlyphContentStyles` are named, closed subsets describing what a text or glyph primitive filling a slot may be formatted with. But for an element's own `styles` there is no per-type bound, so each producer maintains its own.

That gap is why consolidation has no stated rule. With one map and no declared surface, the only available behaviour is to merge two layers and pick a winner per key — and a picked loser is a value the spec never records.

Bounding `Styles` by `ElementType` across the whole schema is a larger change and is **out of scope here**. This ADR states the surface only where consolidation depends on it.

### What the merge loses today

| Situation | Outcome |
|---|---|
| Both layers declare a layout key with different values | One value is kept, silently, with no record of which layer it came from |
| The parent declares a key the child's type cannot hold | Dropped entirely — a padded wrapper around a text layer loses its padding |
| Both layers declare a visual | One surface replaces the other |
| The child is absolutely positioned | Its offsets land on a root, where a position has no meaning |

### Two real components, as evidence of the shape

From a workspace generated at `specs-cli` 0.41.0, the only two consolidated roots in its catalogue:

`dsButtonComposed` — `type: slot`, collapsed child layer named `Slot`. Its root carries the wrapper's surface (`backgroundColor`, `cornerRadius`, `clipsContent`), the wrapper's `padding`, a `minHeight` bound to `DS Density/control/height/sm`, `HUG` on both axes, and `CENTER` on both alignment keys. Nothing in the map says which layer any of it came from.

`dsIcon` — `type: glyph`, collapsed child layer named `Glyph`. Its root carries `fillColor` and `width`/`height` bound to `DS Primitives/size/16`, all three the glyph's own. The library binds icon colour to `strokes` on the glyph (`conventions.platforms.figma.glyphs.colorProperty: strokes`), so a glyph's strokes are its content, not a border.

---

## Decision Drivers

- **Type ↔ schema parity (Principle I)** — a field added to `types/` has a counterpart in `schema/`, both ways.
- **No logic (Principle II)** — the schema declares where a value is recorded. It cannot express a merge rule, a precedence order, or a comparison between two maps.
- **The contract's own coherence (Principle III)** — the justification is that an element's declared `type` bounds what its `styles` can mean, and a consolidated root declares the child's type. No producer's internals are cited as a driver.
- **Minimal, stable API (Principle III)** — one additive optional field.
- **Reversibility is the claim being kept** — ADR-058 and ADR-083 both assert round-trip fidelity. A rule that records nothing and picks a winner does not deliver it.
- **Eligibility is cheaper than precedence** — a rule that requires agreement needs no per-key ranking, and a rule that ranks keys needs a new ranking every time a key is added.
- **Additive only** — the field is optional and absent from every spec generated to date.

---

## Options Considered — the eligibility model

### Option A: Require agreement; block where the two layers disagree *(Selected)*

Consolidation proceeds only when the two layers agree on every key both can hold, with three named exceptions (visuals, `padding`, `itemSpacing`). Disagreement blocks the collapse and the component keeps its wrapper.

**Pros**:

- No per-key precedence exists, so no value is silently discarded and no ranking has to be maintained.
- Round trip becomes exact rather than approximate — the current claim is "lossy but round-trip-identical by design," which holds only while the approximations happen to agree with the source.
- A blocked component is correct output, not an error: it is the two layers the designer drew.
- A key added to `Styles` later needs no decision here; it is shared or it is not.

**Cons / Trade-offs**:

- How often a wrapper and its single child agree is **not measured**, and cannot be measured from existing specs because the merge has already flattened the evidence. If agreement is rare, this un-collapses a large part of a catalogue, changing anatomy keys, `$slotContent` pointer paths, and every emitted platform tree.
- Blocking is invisible unless producers report it.

---

### Option B: Keep merging, with a stated precedence per key group *(Rejected)*

Declare which layer wins each key group, and record the loser's value.

**Rejected because**: the precedence has to be stated for every group and restated whenever `Styles` grows, and it only works if the displaced value is recorded — which means a field holding an entire second style map on every consolidated root. It also keeps the failure mode where a correct-looking spec describes a box the designer never drew.

---

### Option C: Narrow consolidation to layers that carry nothing *(Rejected)*

Collapse only a wrapper with no styles at all.

**Rejected because**: it removes the transform for essentially every real component. Both evidence components carry a styled wrapper.

---

## Options Considered — which layer owns the visuals

A container visual is any of `clipsContent`, `cornerRadius`, `cornerSmoothing`, `strokes`, `strokeAlign`, `strokeWeight`, `strokeDashPattern`, `effects`, `backgroundColor`, `backgroundImage`.

### Option A: Ownership inverts on the child's type *(Selected)*

| Consolidated root declares | The parent's visuals | The child's visuals |
|---|---|---|
| `type: slot` | **Kept** on the collapsed root; the wrapper claims them again on the way back | **Must be absent**, or the collapse blocks |
| `type: text`, `type: glyph` | **Must be absent**, or the collapse blocks | **Kept** on the collapsed root |

**Pros**:

- It follows from what each type admits, rather than adding a rule. A `slot` admits the whole container surface, so a wrapper's background survives on the collapsed root and can be returned to the wrapper on the way back. A `text` or `glyph` admits none of it, so a wrapper's background has nowhere to go and collapsing would delete a visible box.
- Exactly one layer may claim a surface either way, so two nested visible boxes — which are genuinely two boxes — always block.
- It keeps a glyph's own `strokes`, which in at least one library is how icon colour is expressed. A rule barring the child's visuals uniformly would block every icon in that catalogue.

**Cons / Trade-offs**:

- The rule reads differently per type, so the obligation has to be stated three times rather than once.
- For `glyph`, barring the parent from `strokes`, `effects` and `cornerSmoothing` is stricter than necessary — a glyph can hold all three — but allowing them would reintroduce a precedence question for three keys.

---

### Option B: The parent always owns the visuals *(Rejected)*

**Rejected because**: a `text` or `glyph` root cannot carry `backgroundColor`, `cornerRadius` or `clipsContent`, so the values would have to live in an extension, invisible to every code platform. A button that renders without its background in React is not a lossless transform.

### Option C: The child always owns the visuals *(Rejected)*

**Rejected because**: for a slot it bars the wrapper's surface, and the wrapper *is* the component's outer surface — the evidence component's background, radius and clipping are all the wrapper's. It would block every button, badge, card and input with a surface.

---

## Options Considered — `padding` and `itemSpacing`

Both are spacing keys a container holds, and neither behaves like the rest.

### Option A: `padding` is the parent's; `itemSpacing` is the child's *(Selected)*

| Key | Owner | Why | If the other layer declares it |
|---|---|---|---|
| `padding` | **parent** | It insets the child from the component's outer edge, and the parent is that edge. Applied to both boxes it insets twice, so a declared 16 renders as 32. | A child declaring `padding` is a second inset — the collapse blocks |
| `itemSpacing` | **child** | It spaces siblings. A parent with exactly one child has no gap to space, so its value has no effect on any rendering. | The parent's value is **discarded**, not recorded — an inert value is not a loss |

**Pros**:

- Neither key needs an agreement test, which is why both are exceptions to the agreement rule rather than cases under it.
- `itemSpacing` is the one key where discarding is provably lossless, because a single-child parent cannot express it.
- Where the child's type cannot hold `padding`, the parent's travels in the extension and returns to the rebuilt wrapper — so a padded wrapper around a text layer consolidates, which it cannot today.

**Cons / Trade-offs**:

- A designer who set `itemSpacing` on the wrapper and expected it to survive a round trip will not find it. The value was already doing nothing.

### Option B: Both must agree, like every other shared key *(Rejected)*

**Rejected because**: it blocks on `itemSpacing` values that cannot affect any output, and it permits `padding` on both layers, which is the double-inset case.

---

## Options Considered — vocabulary for the new field

### Option A: `wrapperStyles` *(Selected)*

**Pros**:

- It names the layer whose values it holds. Under the ownership above the displaced layer is always the wrapper — the child's values are either kept on the collapsed root or they block.
- "Wrapper" is what ADR-058 and ADR-083 already call the collapsed layer, and `com.figma` already scopes the namespace, so nothing needs to say "original" or "figma".
- Unabbreviated, and correct for all three child types.

### Option B: `childStyles` *(Rejected)*

**Rejected because**: the child is the entry that exists. Naming the field for it describes the opposite of what it holds.

### Option C: `wrapperLayout` *(Rejected)*

**Rejected because**: it is accurate for the members defined here and would be wrong the moment the set grows. The field is scoped by which layer, not by which key group.

---

## Decision

### The rule set

1. **Structure.** Exactly one anatomy-visible child, in every variant, as today.
2. **Agreement.** Every key both layers' types can hold must carry the same value in every variant, except the visuals, `padding` and `itemSpacing` governed by rules 3–5. Disagreement blocks the collapse.
3. **Visuals.** Ownership inverts on the consolidated root's declared type — the parent's for `slot`, the child's for `text` and `glyph`. The non-owning layer must declare none.
4. **`padding`** is the parent's. A child declaring it blocks the collapse.
5. **`itemSpacing`** is the child's. The parent's is discarded.
6. **Positioning.** A child declaring `position` or any of the six offsets blocks the collapse. A root has no parent to be positioned within, so the value has no meaning once the child becomes the root — and the parent never carries one, because a spec's own root records `position: null`.
7. **Unholdable parent layout.** A layout key the parent declares and the child's type cannot hold is recorded in `$extensions['com.figma'].wrapperStyles`, and is applied to the rebuilt wrapper rather than to the recreated child.

### Comparing values under rule 2

Agreement is on the **effective** value, not the written one:

- **An absent sizing key means `FIXED`.** It is the documented default and is stripped from output, so a parent carrying `height` and no sizing key disagrees with a child carrying `HUG`, even though only one of them names the axis. Comparing what is written would read that as "not shared" and skip the test — which is the case that triggered this ADR.
- **A root's sizing may be declared rather than read.** A root reports `FIXED` on an axis whatever the component means inside a real layout, so `FILL` reaches a root only by declaration. The declared value is the one to compare.
- **Value identity includes the reference.** Two layers agree when both carry the same raw value, or both carry the same `$token`. A parent's `{$token: …/size/16}` and a child's raw `16` do **not** agree — they resolve alike today and diverge the moment the token changes.

### Per-combination surface

`•` the type admits the key. Groups use the schema's own property names.

| Keys | Container (parent) | `slot` | `text` | `glyph` |
|---|---|---|---|---|
| `rotation`, `visible`, `opacity`, `locked` | • | • | • | • |
| `width`, `height`, `minWidth`, `minHeight`, `maxWidth`, `maxHeight`, `aspectRatio` | • | • | • | • |
| `layoutSizingHorizontal`, `layoutSizingVertical` | • | • | • | • |
| `position`, `top`, `bottom`, `start`, `end`, `centerHorizontalOffset`, `centerVerticalOffset` | • | • | • | • |
| `effects` | • | • | • | • |
| `strokes`, `strokeAlign`, `strokeWeight`, `strokeDashPattern` | • | • | | • |
| `cornerSmoothing` | • | • | | • |
| `clipsContent`, `cornerRadius` | • | • | | |
| `backgroundColor`, `backgroundImage` | • | • | | |
| `layoutMode`, `primaryAxisSizingMode`, `mainAxisAlignment`, `crossAxisAlignment`, `wrap`, `wrapAlignment`, `gridColumns`, `itemReverseZIndex` | • | • | | |
| `padding`, `itemSpacing` | • | • | | |
| `textColor`, `typography`, `textAlignHorizontal`, `textAlignVertical`, `textOverflow`, `maxLines` | | | • | |
| `fillColor` | | | | • |

### What each combination does, key by key

**`container` + `slot`** — every key is holdable on both, so nothing is unholdable and `wrapperStyles` is **never written**.

| Keys | Rule |
|---|---|
| Base, size, bounds, `aspectRatio`, sizing axes, `layoutMode`, alignment, `wrap*`, `gridColumns`, `itemReverseZIndex`, `primaryAxisSizingMode` | Must agree, or block |
| Visuals | The parent's are kept on the collapsed root; a child declaring any blocks |
| `padding` | The parent's; a child declaring it blocks |
| `itemSpacing` | The child's; the parent's discarded |
| Positioning | A child declaring any blocks |

**`container` + `text`**

| Keys | Rule |
|---|---|
| Base, size, bounds, `aspectRatio`, sizing axes, `effects` | Must agree, or block |
| `clipsContent`, `cornerRadius`, `cornerSmoothing`, `strokes*`, `backgroundColor`, `backgroundImage` | The parent must declare none, or block. The child cannot hold them. |
| `layoutMode`, `primaryAxisSizingMode`, `mainAxisAlignment`, `crossAxisAlignment`, `wrap`, `wrapAlignment`, `gridColumns`, `itemReverseZIndex`, `padding` | → `wrapperStyles` |
| `itemSpacing` | The parent's discarded |
| `textColor`, `typography`, `textAlign*`, `textOverflow`, `maxLines` | The child's; kept on the collapsed root |
| Positioning | A child declaring any blocks |

**`container` + `glyph`**

| Keys | Rule |
|---|---|
| Base, size, bounds, `aspectRatio`, sizing axes, `effects`, `strokes*`, `cornerSmoothing` | Must agree, or block |
| `clipsContent`, `cornerRadius`, `backgroundColor`, `backgroundImage` | The parent must declare none, or block |
| `strokes*`, `effects`, `cornerSmoothing` | The parent must declare none — stricter than the type requires, to avoid a precedence rule for three keys. A glyph's `strokes` may be its colour. |
| `layoutMode`, `primaryAxisSizingMode`, `mainAxisAlignment`, `crossAxisAlignment`, `wrap`, `wrapAlignment`, `gridColumns`, `itemReverseZIndex`, `padding` | → `wrapperStyles` |
| `itemSpacing` | The parent's discarded |
| `fillColor` | The child's; kept on the collapsed root |
| Positioning | A child declaring any blocks |

`cornerSmoothing` without `cornerRadius` on a glyph is an oddity of the existing surface — smoothing modifies a radius, and a glyph admits no radius. Recorded, not resolved here.

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Element.ts` | Added optional field `wrapperStyles?: Styles` to `FigmaElementExtension` | MINOR |

```yaml
# Before
FigmaElementExtension:
  promotedPrimitive?: boolean
  multipleMatches?: boolean
  content?: string | PropBinding
  styles?: Styles
  children?: SlotContentRef

# After
FigmaElementExtension:
  promotedPrimitive?: boolean
  multipleMatches?: boolean
  content?: string | PropBinding
  styles?: Styles
  children?: SlotContentRef
  wrapperStyles?: Styles     # optional — MINOR
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `component.schema.json` | Added property `wrapperStyles` to `#/definitions/FigmaElementExtension` | MINOR |

```yaml
# New property under #/definitions/FigmaElementExtension/properties
wrapperStyles:
  $ref: "#/definitions/Styles"
  description: "The layout the collapsed wrapper layer declared and this element's type cannot hold, applied to the wrapper when it is rebuilt."
  # not in required[] — optional field
```

`"additionalProperties": false` on `FigmaElementExtension` is unchanged; `wrapperStyles` is declared explicitly.

### Worked example

`dsButtonComposed`, a `slot` collapse. `wrapperStyles` is absent because a slot holds everything:

```yaml
default:
  elements:
    root:
      children:
        $binding: "#/props/slot"
      styles:
        backgroundColor: { $token: DS Theme/color/bg/default, $type: color }
        cornerRadius:    { $token: DS Primitives/radius/200,   $type: dimension }
        clipsContent: true
        minHeight:       { $token: DS Density/control/height/sm, $type: dimension }
        padding:         { top: 0, bottom: 0, start: {…}, end: {…} }
        layoutMode: HORIZONTAL
        layoutSizingHorizontal: HUG
        layoutSizingVertical: HUG
        mainAxisAlignment: CENTER
        crossAxisAlignment: CENTER
        itemSpacing:     { $token: DS Density/control/gap, $type: dimension }
```

It consolidates only if the slot layer agrees with the wrapper on `layoutMode`, both sizing axes and both alignment keys, and declares no visual and no `padding`. Whether it does is a fact about the Figma file that the current spec cannot answer.

A `text` collapse under the same wrapper would instead record:

```yaml
root:
  styles:
    layoutSizingHorizontal: HUG
    layoutSizingVertical: HUG
    typography: { $token: …, $type: typography }
    textColor:  { $token: …, $type: color }
  $extensions:
    com.figma:
      wrapperStyles:
        layoutMode: HORIZONTAL
        mainAxisAlignment: CENTER
        crossAxisAlignment: CENTER
        padding: { top: 0, bottom: 0, start: {…}, end: {…} }
```

— and only if the wrapper declared no `backgroundColor`, `cornerRadius` or `clipsContent`, since a text element cannot hold them.

### Notes

- **Optional, and absent for slots.** `wrapperStyles` is written only where the child's type cannot hold a layout key the parent declared, so a `slot` consolidation never carries it.
- **Not a diff.** It holds the wrapper's values outright. A field whose meaning depended on comparing it against the sibling `styles` map would be a comparison, which Principle II keeps out of this package.
- **Distinct from `FigmaElementExtension.styles`.** That member records the styles a *promotion* consumed (ADR-074) so a promoted layer can be rendered back as a layer. Both are restoration records and they never apply to the same element.
- **Variant diffs.** It participates on the same terms as the `styles` beside it: a variant that changes nothing about the wrapper carries no `wrapperStyles`.
- **Blocking needs to be visible.** A component that does not consolidate looks identical to one that was never eligible. Producers should report it; the shape of that report is not a contract concern.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes.
- **Parity check**: `FigmaElementExtension.wrapperStyles` in `types/Element.ts` ↔ `#/definitions/FigmaElementExtension/properties/wrapperStyles` in `schema/component.schema.json`, typed `Styles` ↔ `$ref: "#/definitions/Styles"`. `Styles` itself is unchanged, so no second parity obligation is created.
- The per-type surface in this ADR is stated, not enforced. `Element.styles` remains a single `Styles` for every type; constraining it by `ElementType` is the out-of-scope change named in Context.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-cli` | Recompile | Validates specs against the published schema; the new optional property must be accepted |
| `specs-from-figma` | Update usage | Applies the eligibility rules; writes the field where a parent layout key is unholdable on the child's type |
| `figma-from-specs` | Update usage | Applies the field to the rebuilt wrapper rather than deriving the wrapper's layout from the collapsed root's |
| `react-from-specs` | Recompile | Reads the element contract; a consolidated root's own `styles` are unchanged in meaning |
| `webcomponents-from-specs` | Recompile | Same as `react-from-specs` |
| `from-specs` | Recompile | Shared emitter core, same contract surface |
| `specs-plugin-2` | Recompile | Consumes the schema through the transform packages |

Components that stop consolidating under the eligibility rules gain an `elements` entry and an anatomy key, which moves `$slotContent` pointer paths and every emitted platform tree for those components. That is an output change across a catalogue, not a per-package upgrade.

Doc surfaces to revisit at implementation: the schema reference page for `Element`, and the plugin Output section where consolidated roots are described.

---

## Semver Decision

**Target version**: `0.42.0` — the version of `@directededges/specs-schema` on the active `release/next` branch.

**Change class**: `MINOR` — for CHANGELOG placement, not a version bump.

**Justification**: One additive optional field on an existing interface, with its declared schema counterpart. No type or property is removed, renamed, or made required, and no existing document becomes invalid. Constitution "Versioning": `MINOR` for additive types or new optional fields.

---

## Consequences

- Consolidation has a stated rule per child type, so a spec's consolidated root no longer depends on which layer happened to declare each key.
- A consolidated root's `styles` can be read against its declared `type` without a second condition, and the keys that type cannot hold are either absent or in `wrapperStyles`.
- A wrapper carrying `padding` around a `text` or `glyph` child consolidates, which it does not today.
- A component whose two layers disagree keeps its wrapper. That is correct output and a visible change: anatomy keys, element counts, `$slotContent` paths and emitted platform trees all move for those components.
- `itemSpacing` declared on a wrapper does not survive a round trip. It had no effect on any rendering, because a single-child parent has no gap to space.
- An absolutely positioned child blocks consolidation rather than recording offsets that a root cannot honour.
- **The block rate is unknown.** Existing specs cannot answer how often a wrapper and its single child agree, because the merge they were generated by has already flattened the evidence. Whether this rule set simplifies a catalogue or un-collapses a large part of one is unresolved, and should be measured before implementation.
- A producer that records no `wrapperStyles` is still valid, so specs generated before this field exists stay readable.
