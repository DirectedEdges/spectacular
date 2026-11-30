# ADR: Paint stacks — a layer's fills and strokes as an ordered list

**Branch**: `130-color-stacks`
**Created**: 2026-11-30
**Status**: DRAFT
**Summary**: *(written at implementation — see `/specs.adr.implement`)*
**Deciders**: Nathan Curtis (author)
**Supersedes**: ADR-063 in part — its *separate key* decision for image fills (`Styles.backgroundImage`). The `images` registry, `ImageValue`, `ImageProp` and `ImageBinding` that ADR-063 also established are unchanged.

---

## Context

Every paint-valued style property in the contract holds exactly **one** value. `backgroundColor`, `fillColor`, `textColor` and `strokes` are all typed `ColorStyle` — a color string, a `ColorObject`, a `TokenReference`, a `GradientValue`, or `null` — and `backgroundImage` is typed `ImageStyleValue`, a single `ImageValue`, a `TokenReference`, or `null`.

A design layer carries no such limit. In Figma a node's `fills` and `strokes` are each an ordered array of paints, composited bottom to top, and a designer uses that routinely: a translucent scrim gradient over a brand surface, two gradients blended, a dark gradient over a photograph. None of it is expressible. The transform that reads Figma keeps the first paint it can resolve and discards the rest, so the second paint is not degraded — it is absent, with nothing in the spec recording that it existed.

Three facts about the current contract shape the decision:

- **The umbrella type already exists.** `ColorStyle` is the shared value type for the four color-semantics properties, and it already admits a gradient alongside a solid color (ADR-003). What it does not admit is more than one of them.
- **An image fill is a sibling key, not a value form.** ADR-063 put image fills in their own `backgroundImage` property, with `ColorStyle` deliberately kept "color-only," reasoning that CSS exposes `background-color` and `background-image` as coexisting longhands. The consequence is that a layer whose Figma `fills` array holds a photograph *and* a gradient splits across two properties, and the order between them is lost. The published Figma binding records the fallout plainly: the image write "appends an image paint rather than replacing existing fills," so the stacking order a round trip produces is the writer's invention rather than the spec's record.
- **A shadow's color and a gradient stop's color are already single by construction.** Both are typed as `ColorStyle` minus the gradient and null arms, and both sit inside a structure that is itself a list — `effects.shadows` and a gradient's `stops`.

The gap is therefore not "colors cannot be layered." It is that the contract has no ordered paint list anywhere, while the data source, every target platform, and the designs themselves all have one.

---

## Decision Drivers

- **The single-paint case is the overwhelming majority and must not pay for the stacked case** — a spec carrying one color today should read identically after this change.
- **Order is data, not derivation** — Figma emits an ordered array; the contract must carry that order rather than leave each consumer to reconstruct it.
- **Type ↔ schema parity** — every new type lands in `types/` and in `styles.schema.json`, and every new named schema definition gets a named type (constitution I).
- **No logic in this package** — the contract carries the list; collapsing, reversing and compositing belong to the transform packages (constitution II).
- **Minimal public API** — a new type must name a genuine shared concept, and the property surface should shrink or hold rather than grow (constitution III).
- **Naming governance** — code platforms outrank Figma; a term two or more code platforms share wins (constitution VI).
- **Closed sets declare described `const` branches** — any new enumerated value follows ADR-114/DSPEC-48/49.
- **Every `Styles` property declares a `default`** — the contract states what an absent key means (ADR-113, DSPEC-44).
- **A platform binding declares a disposition for every `Styles` property** — a key added or removed is a `mappings/bindings/*.json` obligation, not an optional follow-up (DSPEC-41).
- **One concept lives in one place** — two properties that can each express the same paint is a contradiction a validator cannot resolve.

---

## Options Considered

- [Decision 1: Representing a stack](#decision-1-representing-a-stack)
- [Decision 2: How many items an array holds](#decision-2-how-many-items-an-array-holds)
- [Decision 3: Array order](#decision-3-array-order)
- [Decision 4: Per-item opacity and visibility](#decision-4-per-item-opacity-and-visibility)
- [Decision 5: What a stack item admits](#decision-5-what-a-stack-item-admits)
- [Decision 6: `backgroundImage` once an image is a paint](#decision-6-backgroundimage-once-an-image-is-a-paint)
- [Decision 7: Naming the single-paint type](#decision-7-naming-the-single-paint-type)
- [Decision 8: Naming the stack type](#decision-8-naming-the-stack-type)
- [Decision 9: Naming the shared value type](#decision-9-naming-the-shared-value-type)
- [Decision 10: Naming the four paint properties](#decision-10-naming-the-four-paint-properties)
- [Decision 11: Which properties accept a stack](#decision-11-which-properties-accept-a-stack)
- [Decision 12: Shadow and gradient-stop colors](#decision-12-shadow-and-gradient-stop-colors)
- [Decision 13: A token reference to a multi-paint fill style](#decision-13-a-token-reference-to-a-multi-paint-fill-style)

---

### Decision 1: Representing a stack

#### Option A: An array arm on the shared value type *(Selected)*

A paint property accepts **either** a single paint **or** an ordered array of paints. The single form is byte-identical to today.

```yaml
# Single — unchanged
backgroundColor: '#FF6600FF'

# Stacked — new
backgroundColor:
  - { $token: 'Color/Surface', $type: color }
  - type: LINEAR
    angle: 180
    stops:
      - { position: 0, color: '#00000000' }
      - { position: 1, color: '#00000099' }
```

**Pros**:
- No existing spec changes, and no consumer handling one color changes behavior.
- A stack is available on every paint property without inventing a new property per surface.
- The array arm composes from types the contract already has.

**Cons / Trade-offs**:
- One concept now has two shapes, and every consumer branches on scalar versus array.
- Order is meaningful only in the array form.

#### Option B: Always an array *(Rejected)*

Every paint property is always a list, one paint or many.

**Rejected because**: it taxes the single-paint majority with a wrapper and rewrites every existing spec and every consumer for a feature a minority of layers use. It violates the first driver outright.

#### Option C: A sibling stack property per surface *(Rejected)*

Keep the scalar key and add `backgroundColorStack`, `strokesStack`, and so on.

**Rejected because**: one concept would live in two properties that can contradict each other when both are set, and it doubles the property surface against constitution III. It is the same contradiction Decision 6 removes from `backgroundImage`, deliberately reintroduced four times over.

---

### Decision 2: How many items an array holds

#### Option A: Two or more — `minItems: 2` *(Selected)*

A lone paint always uses the scalar form; an array is itself the signal that the value is a stack.

**Pros**:
- A single paint has exactly one representation, so diffs and equality checks have no normalization step.
- The presence of an array carries meaning, rather than being an incidental container.

**Cons / Trade-offs**:
- A producer reading a one-paint Figma array must collapse it to the scalar — a trivial step, but a step.

#### Option B: One or more — `minItems: 1` *(Rejected)*

**Rejected because**: a single paint would have two valid spellings, and every consumer, diff and validator would need to treat `'#FF6600FF'` and `['#FF6600FF']` as the same value. Determinism (same input, identical output) is a workspace convention, and two spellings for one value puts it at the producer's discretion.

---

### Decision 3: Array order

#### Option A: Bottom paint first *(Selected)*

Index 0 is the paint furthest back; the last item is on top.

```yaml
backgroundColor:
  - { $token: 'Color/Surface', $type: color }   # bottom — the surface
  - type: LINEAR                                # top — the scrim
    angle: 180
    stops:
      - { position: 0, color: '#00000000' }
      - { position: 1, color: '#00000099' }
```

**Pros**:
- Constitution VI rule 1 selects it: SwiftUI's `ZStack` children, Jetpack Compose's `Box` children, Android's `LayerDrawable` layers and UIKit's `CALayer` sublayers all paint in list order, back to front. Two or more code platforms agree, so the rule is satisfied without reaching for Figma.
- It is also the order the Figma plugin API emits, so the capture side records what it read and the order in the spec matches the order in the source file.
- Only the CSS target reverses, because the `background` layer list puts the top layer first.

**Cons / Trade-offs**:
- It is the reverse of the fill list a designer sees in Figma's properties panel, so a designer reading the panel top-down reads the spec bottom-up.

#### Option B: Top paint first *(Rejected)*

**Rejected because**: it matches CSS and the Figma panel but inverts the two mobile platforms and the capture side, so four surfaces reverse instead of one. Constitution VI rule 1 points the other way, and the panel is a rendering of the data, not the data.

---

### Decision 4: Per-item opacity and visibility

#### Option A: No envelope — an item is a paint and nothing more *(Selected)*

Transparency rides on a color's `alpha` or a gradient stop's color, exactly as it does for a single paint today.

**Pros**:
- A stack item is the same value a scalar paint property holds, so one grammar covers both forms.
- Nothing new is introduced that a single paint lacks, and the type stays composable from what exists.

**Cons / Trade-offs**:
- A paint's own opacity, distinct from its color's alpha, has no representation, so a layer that uses one is recorded with the alpha alone.
- A hidden paint has no representation. It is absent from the spec, and a round trip through the spec does not restore it to the design file.

#### Option B: An envelope carrying `opacity` and `visible` *(Rejected)*

Each item becomes `{ paint, opacity?, visible? }`, mirroring Figma's `Paint`.

**Rejected because**: it gives the stacked form a shape the scalar form does not have, and `opacity` would overlap a color's `alpha` with two ways to express one thing. It is also Figma's model rather than any code platform's, which constitution VI admits only where the alternative loses data — and the alpha channel carries the common case.

---

### Decision 5: What a stack item admits

#### Option A: A solid color, a gradient, or an image *(Selected)*

A stack item is any paint the contract can already describe: a color string, a `ColorObject`, a `GradientValue`, an `ImageValue`, or a `TokenReference` to any of them.

```yaml
# A photograph with a legibility scrim over it — one ordered list
backgroundColor:
  - { $image: '#/images/hero', objectFit: COVER }
  - type: LINEAR
    angle: 180
    stops:
      - { position: 0, color: '#00000000' }
      - { position: 1, color: '#000000B3' }
```

**Pros**:
- It matches the source model exactly: Figma's `fills` is one array holding all three paint kinds, so a layer's paints and their order survive capture whole.
- Image-under-gradient is the single most common layered background in product design, and it is expressible only if both kinds sit in one ordered list.
- It removes a contradiction rather than adding a capability: today an image paint and a color paint on one layer land in two properties with no order between them, and the Figma write side invents that order by appending.
- CSS supports the reading directly — `background-image` takes a comma-separated list mixing `url()` and gradient functions — so the richest target needs no approximation.

**Cons / Trade-offs**:
- It overturns ADR-063's "no color-semantics pollution" driver, which held that an image is not a color and must stay out of `ColorStyle`. Decision 9 answers the objection by renaming the type: the claim it makes is that the value is a paint, which an image is.
- It requires removing `backgroundImage` (Decision 6), which is a breaking change to the property surface.

#### Option B: A solid color or a gradient only *(Rejected)*

Images stay in `backgroundImage`; a stack is color-and-gradient.

**Rejected because**: it preserves ADR-063 at the cost of leaving the most common layered background inexpressible, and it keeps the ordering loss between an image paint and a color paint permanently in the contract. The driver "order is data, not derivation" is unmet for exactly the case designers reach for most.

#### Option C: Both properties take stacks, with `backgroundColor` beneath `backgroundImage` *(Rejected)*

`backgroundColor` holds a stack of colors and gradients, `backgroundImage` holds a stack of images, and the colors always paint beneath the images — a direct reading of CSS's two longhands.

**Rejected because**: it fixes the wrong half. The fixed precedence means a gradient over a photograph — the common case — remains inexpressible, while two properties now both carry ordered lists whose interleaving is fixed by the schema rather than recorded from the design. Letting `backgroundImage` also admit gradients to recover the case would make the two properties overlap, which is Option A with an extra key.

---

### Decision 6: `backgroundImage` once an image is a paint

#### Option A: Remove it; an image fill is a paint item *(Selected)*

`Styles.backgroundImage` and the `ImageStyleValue` type are removed. An image fill is written as an `ImageValue` paint — scalar when it is a layer's only paint, an item in the list when it is not.

```yaml
# Before — a single image fill
backgroundImage: { $image: '#/images/hero', objectFit: COVER }

# After — the same single image fill
backgroundColor: { $image: '#/images/hero', objectFit: COVER }
```

**Pros**:
- One paint surface has one property, so no two keys can describe the same paint and no validator rule is needed to keep them apart.
- The property surface shrinks by one key and one value type (constitution III).
- The Figma write side no longer has to decide where an image sits relative to a color — the spec says.

**Cons / Trade-offs**:
- Breaking. Every spec carrying `backgroundImage` regenerates, and every consumer reading that key reads the paint property instead.
- `backgroundColor` is left naming a property that can hold an image. Decision 10 keeps the name and states the cost.

#### Option B: Keep it, with a mutual-exclusion rule *(Rejected)*

`backgroundImage` stays for the single-image case, and a rule forbids an image item in a paint stack whenever `backgroundImage` is set.

**Rejected because**: it is a cross-member rule the JSON Schema cannot express, so it would need a specification row and a validator check to police a contradiction the shape itself could simply not have. Two spellings for one value also puts the choice at the producer's discretion, against the determinism convention.

#### Option C: Keep it as the shorthand for a lone image paint *(Rejected)*

`backgroundImage` means "the layer's only paint is this image"; anything stacked goes in the paint property.

**Rejected because**: the same image fill then has two valid spellings depending on what else is on the layer, so adding a second paint to a layer moves a value between properties. A consumer must read both keys to answer "what paints this surface."

---

### Decision 7: Naming the single-paint type

The item type is the one form a paint takes: a color, a gradient, or an image, raw or token-referenced.

#### Option A: `Paint` *(Selected)*

**Pros**:
- Constitution VI rule 1: `Paint` is the shared code-platform term for exactly this concept — `android.graphics.Paint`, Flutter's `Paint`, Skia's `SkPaint`, and SVG's `<paint>` as the value type of `fill` and `stroke`. Three or more code platforms agree, so the rule does not have to reach for Figma, which happens to use the same word.
- It is the only one-word name that is true of all three item kinds without naming any of them.

**Cons / Trade-offs**:
- A reader who knows only Figma may read it as a Figma import, though the code-platform case stands on its own.

#### Option B: `ColorLayer` *(Rejected)*

**Rejected because**: "layer" already means a node in Figma and a visual stacking context in CSS, so the term is overloaded in both of the contract's neighbouring vocabularies. "Color" is also wrong for an image item, which is the defect Decision 9 is fixing.

#### Option C: `Fill` *(Rejected)*

**Rejected because**: it is wrong for `strokes`, which takes the same item type.

---

### Decision 8: Naming the stack type

#### Option A: `PaintStack` *(Selected)*

**Pros**:
- "Stack" says what the ordering means — paints composited one over another — and distinguishes the list from the contract's other arrays, which are not stacks: a gradient's `stops`, a component's `variants`, an element's `children`.
- SwiftUI's `ZStack`, CSS's stacking contexts and Compose's stacked `Box` all use the word for back-to-front composition, so rule 1 applies again.

**Cons / Trade-offs**:
- It names a type whose TypeScript form is simply `Paint[]`, which is a named alias rather than a new structure.

#### Option B: `Paints` *(Rejected)*

**Rejected because**: a plural names a collection without saying that order is significant, and the contract's other plurals (`stops`, `variants`, `shadows`) are unordered or ordered-by-position rather than stacked.

#### Option C: `PaintLayers` *(Rejected)*

**Rejected because**: it carries the "layer" overload Decision 7 rejected, for no gain over `PaintStack`.

---

### Decision 9: Naming the shared value type

Once an item may be an image, `ColorStyle` names a type that is not about color.

#### Option A: Rename `ColorStyle` to `PaintStyle` *(Selected)*

`ColorStyle` becomes `PaintStyle`, and the schema definition `ColorStyleValue` becomes `PaintStyleValue`.

```yaml
# Before
ColorStyle: ColorString | ColorObject | TokenReference | GradientValue | null

# After
Paint:      ColorString | ColorObject | TokenReference | GradientValue | ImageValue
PaintStack: Paint[]        # two or more
PaintStyle: Paint | PaintStack | null
```

**Pros**:
- It is what makes Decision 5 legitimate rather than a violation. ADR-063's objection was that `ColorStyle` must stay color-only; a type that claims to hold a paint has no color-only claim to break.
- The name becomes true of every value the type admits, which `ColorStyle` no longer would.
- It is a mechanical rename of one exported type and one schema definition — cheap next to the property renames Decision 10 declines.

**Cons / Trade-offs**:
- Breaking: an exported type name changes, so every consumer importing `ColorStyle` updates the import (constitution III).
- The four properties keep color-named keys while their type is paint-named, which Decision 10 accepts.

#### Option B: Keep `ColorStyle` *(Rejected)*

**Rejected because**: it would leave the contract asserting that an image fill is a color style, which is precisely the claim ADR-063 refused. A name that is false about its own value set costs every future reader, where the rename costs one import line once.

---

### Decision 10: Naming the four paint properties

`backgroundColor`, `fillColor`, `textColor` and `strokes` are color-named but now paint-typed.

#### Option A: Keep the names *(Selected)*

**Pros**:
- ADR-009 and ADR-013 named these keys for the role the paint plays rather than the Figma property it came from, and that reasoning is untouched by this ADR — a text element's paint is still what the reader perceives as its text color.
- Rule 1 still selects them: CSS and the DOM share `background-color` and `color`, and `background-image` existing beside `background-color` does not make `background-color` the wrong name for the surface's paint.
- Renaming four keys would touch every spec, every platform binding row, every generated reference page and every emitter, for vocabulary alignment alone.

**Cons / Trade-offs**:
- `backgroundColor` can hold an image, so the key name under-describes its value set. The property description must say so, since the name will not.

#### Option B: Rename to `background`, `fill`, `text` and `stroke` *(Rejected)*

**Rejected because**: it buys naming consistency with the type at the cost of a second breaking rename across the whole contract and all of its generated documentation, and it drops the role-naming principle ADR-009 set deliberately. `background` and `fill` are also less specific than the keys they would replace, not more.

---

### Decision 11: Which properties accept a stack

#### Option A: Every paint property — the four, plus both content-style paints *(Selected)*

| Property | What it paints | Figma source |
|---|---|---|
| `backgroundColor` | A container's own surface, behind its contents | `fills` of a frame |
| `fillColor` | A glyph or vector shape itself | `fills` of a vector |
| `textColor` | A text element's glyphs | `fills` of a text node |
| `strokes` | The element's outline | `strokes` of a frame or vector |
| `ContentStyles.$text.textColor` | A text primitive filling a slot (ADR-102) | `fills` of a text node |
| `ContentStyles.$glyph.fillColor` | A glyph primitive filling a slot (ADR-102) | `fills` of a vector |

All six are typed by the same `PaintStyle`, so one grammar covers all of them.

**Pros**:
- It matches the source exactly: every Figma `fills` or `strokes` array maps to one of these, so no paint a designer applied has to be dropped for lack of a place to put it.
- The content-style paints are already the same type as their element-level counterparts, and keeping them in step costs nothing.
- An item grammar that varies by property would have to be learned per property.

**Cons / Trade-offs**:
- Some combinations are harder to render than others — a gradient `strokes` with rounded corners, or a gradient on text — so a spec can state a value a given target approximates.

#### Option B: `backgroundColor` only *(Rejected)*

**Rejected because**: Figma allows stacked paints on text fills, vector fills and strokes just as freely as on a frame's fills, so the capture side would still have paints with nowhere to go. Rendering difficulty is a target concern that changes release by release; encoding it in the contract makes every rendering improvement a schema change.

#### Option C: Item kinds vary by property *(Rejected)*

For example, gradients on `backgroundColor` and `fillColor` but solid colors only on `textColor` and `strokes`.

**Rejected because**: `textColor` already admits a gradient today (ADR-003), and the CSS binding already emits the four-declaration bundle that paints text with one, so the restriction would remove a working capability. It also makes the item grammar property-dependent for no contract-level reason.

---

### Decision 12: Shadow and gradient-stop colors

`Shadow.color` and `GradientStop.color` are each typed as a color string, a `ColorObject` or a `TokenReference` — the paint grammar without the gradient and null arms.

#### Option A: They stay a single solid color *(Selected)*

Neither type changes. Layering for both already exists one level up: `effects.shadows` is a list, and a gradient's `stops` is a list.

**Pros**:
- It matches every target and the DTCG format: one color per `box-shadow` layer, one color per `Gradient.Stop` in SwiftUI and Compose, one `color` per DTCG shadow and per DTCG gradient stop.
- The composition these fields need already works where it belongs — in the list of shadows and the list of stops.
- `Effects` and `Gradient` are untouched, so the change stays confined to the paint properties.

**Cons / Trade-offs**:
- A color field's admitted forms now depend on where it sits: `backgroundColor` takes a stack, a shadow's color does not.

#### Option B: They accept `PaintStyle` *(Rejected)*

**Rejected because**: no target renders a gradient or an image as a shadow color or a gradient stop, so a generator could only flatten the value or drop it — and constitution II puts flattening outside this package, while DSPEC-43 forbids inventing the data a flatten would need. It would also admit an image as a shadow color, which is meaningless.

---

### Decision 13: A token reference to a multi-paint fill style

A Figma fill style can itself hold several paints. A reference to one is a single `TokenReference`, and `$type` has to say what the token resolves to.

#### Option A: A new `$type` value, `paints` *(Selected)*

`TokenReference.$type` gains `'paints'`, joining the existing Specs extensions `'effects'` and `'image'`. A style with one paint keeps the `$type` it has today — `'color'`, `'gradient'` or `'image'` — so only a genuinely multi-paint style carries the new value.

```yaml
backgroundColor:
  $token: 'Overlay/Scrim on surface'
  $type: paints
```

**Pros**:
- The reference keeps the style's identity, so a spec cites the style rather than copying its paints, and a change to the style reaches every spec through the token.
- It follows the precedent already set: `'effects'` names a multi-shadow composite with no DTCG equivalent, in the plural, for exactly this reason.
- One-paint references are unaffected, so a consumer expecting `$type: color` to resolve to a solid color still gets one.

**Cons / Trade-offs**:
- A single token reference can now resolve to several paints, so a consumer learns the paint count only after resolving the token.
- A `paints` token is a whole value and cannot be an item inside another stack, which the schema must state rather than imply.

#### Option B: Reuse `$type: color` *(Rejected)*

**Rejected because**: it would make `$type: 'color'` resolve to something that is not a color, breaking the one guarantee the field exists to give. Every consumer would have to resolve the token before it could know what shape it has.

#### Option C: Inline the style's paints into the spec *(Rejected)*

**Rejected because**: the link to the style is lost — each use copies the paints, a change to the style reaches no spec, and a round trip cannot restore the style binding in the design file. It also defeats the purpose of a token reference, which is to name a shared decision once.

---

## Decision

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Styles.ts` | Added `Paint` — `ColorString \| ColorObject \| TokenReference \| GradientValue \| ImageValue` | MINOR |
| `Styles.ts` | Added `PaintStack` — `Paint[]`, two or more items | MINOR |
| `Styles.ts` | `ColorStyle` renamed `PaintStyle` and widened to `Paint \| PaintStack \| null` | MAJOR |
| `Styles.ts` | Removed `ImageStyleValue` | MAJOR |
| `Styles.ts` | `Styles.backgroundImage` removed; `backgroundColor`, `fillColor`, `textColor`, `strokes` retyped `PaintStyle` | MAJOR |
| `Styles.ts` | `TextContentStyles.textColor` and `GlyphContentStyles.fillColor` retyped `PaintStyle` | MAJOR |
| `Styles.ts` | `TokenReference.$type` gains `'paints'` | MINOR |
| `Styles.ts` | `StyleKey` drops `'backgroundImage'` | MAJOR |
| `Image.ts` | None — `ImageValue` is unchanged, and becomes reachable as a `Paint` arm | — |
| `Gradient.ts` | None — `GradientStop.color` stays a solid color (Decision 12) | — |
| `Effects.ts` | None — `Shadow.color` stays a solid color (Decision 12) | — |
| `index.ts` | Exports `Paint`, `PaintStack`, `PaintStyle`; drops `ColorStyle`, `ImageStyleValue` | MAJOR |

**Example — the new shape** (`types/Styles.ts`):

```yaml
# Before
ColorStyle:      ColorString | ColorObject | TokenReference | GradientValue | null
ImageStyleValue: ImageValue | TokenReference | null

Styles:
  backgroundColor: ColorStyle
  backgroundImage: ImageStyleValue
  fillColor:       ColorStyle
  textColor:       ColorStyle
  strokes:         ColorStyle

# After
Paint:      ColorString | ColorObject | TokenReference | GradientValue | ImageValue
PaintStack: Paint[]                       # two or more, bottom paint first
PaintStyle: Paint | PaintStack | null

Styles:
  backgroundColor: PaintStyle             # backgroundImage is gone; an image is a Paint
  fillColor:       PaintStyle
  textColor:       PaintStyle
  strokes:         PaintStyle
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `styles.schema.json` | Added `#/definitions/Paint` — `oneOf` of `ColorString`, `ColorObject`, `TokenReference`, `GradientValue`, `ImageValue` | MINOR |
| `styles.schema.json` | Added `#/definitions/PaintStack` — `array`, `items: $ref Paint`, `minItems: 2` | MINOR |
| `styles.schema.json` | `#/definitions/ColorStyleValue` renamed `PaintStyleValue`; its `oneOf` becomes `Paint`, `PaintStack`, `null` | MAJOR |
| `styles.schema.json` | Removed `#/definitions/ImageStyleValue` | MAJOR |
| `styles.schema.json` | `Styles.backgroundImage` removed; the four paint properties `$ref` `PaintStyleValue`, keeping `default: null` | MAJOR |
| `styles.schema.json` | `TextContentStyles.textColor` and `GlyphContentStyles.fillColor` `$ref` `PaintStyleValue` | MAJOR |
| `styles.schema.json` | `TokenReference.$type` gains a `'paints'` `const` branch with a description (ADR-114, DSPEC-48/49) | MINOR |
| `styles.schema.json` | The `Paint` token arm excludes `$type: 'paints'`, so a stack-valued token is never a stack item | MINOR |
| `styles.schema.json` | `GradientStop.color` and `Shadow.color` descriptions cite `PaintStyleValue` rather than `ColorStyleValue` | PATCH |
| `component.schema.json` | None — the element and variant `styles` blocks reach these definitions by `$ref` | — |
| `component-concern.schema.json`, `composition-concern.schema.json` | None — same, by `$ref` | — |
| `mappings/bindings/figma.json` | `backgroundImage` row removed; the four paint rows state their handling of the stack form, and the image write stops appending (DSPEC-41/42) | MAJOR |
| `mappings/bindings/css.json` | `backgroundImage` row removed; the four paint rows state their handling of the stack form and the list reversal (DSPEC-41/42) | MAJOR |
| `SPECIFICATION.md` | One new `DSPEC` row: a `PaintStack` lists the bottom paint first | MINOR |

**Example — what a spec carries**:

```yaml
default:
  elements:
    hero:
      styles:
        # a photograph with a legibility scrim over it
        backgroundColor:
          - { $image: '#/images/hero', objectFit: COVER }
          - type: LINEAR
            angle: 180
            stops:
              - { position: 0, color: '#00000000' }
              - { position: 1, color: '#000000B3' }
        # a two-paint stroke, both token-referenced
        strokes:
          - { $token: 'Color/Outline', $type: color }
          - { $token: 'Color/Outline variant', $type: color }
variants:
  - configuration: { disabled: true }
    elements:
      hero:
        styles:
          backgroundColor: { $token: 'Color/Surface disabled', $type: color }
```

### Notes

- **A variant replaces the whole value.** Nothing changes here, and nothing needs to: a style value is replaced wholesale by a variant, as gradients, `effects` and `typography` already are. A variant may therefore swap a stack for a single paint, change the number of paints, or clear the value with `null`. Merging a stack item-by-item by position is not introduced — no other style value merges that way, and a variant with fewer paints would leave the base's extra paints behind.
- **Defaults are unchanged.** All four paint properties keep `default: null` (ADR-113, DSPEC-44). `backgroundImage`'s `default` row is removed with the property.
- **Color notation is per item.** DSPEC-39 — when `settings.spec.color` is not `OBJECT`, every color-bearing value in the document is a string in that notation — applies to each item of a stack independently. Stacking introduces no new notation question.
- **Ordering is a semantic rule, so it needs a specification row.** JSON Schema can state that `PaintStack` is an array of two or more paints; it cannot state which end is on top. That is the one rule here the schema cannot express, which is what §1.5 of `SPECIFICATION.md` makes the test for a `DSPEC` row.
- **A stack-valued token is a whole value, stated structurally.** The `Paint` definition's `TokenReference` arm carries a `not` constraint on `$type: 'paints'`, so the exclusion is validated rather than described. No specification row is needed for it.
- **`'paints'`, not `'paintStack'`.** DTCG `$type` values are lowercase single words, and the contract's two existing extensions — `'effects'` and `'image'` — follow that. `'effects'` is the closer precedent: a plural naming a composite of several values with no DTCG equivalent, which is exactly what this is.
- **Hidden and dimmed paints have no representation**, per Decision 4. A spec records the paints that render, which means a paint hidden in the design file is absent from the spec and a round trip does not restore it. That is a stated limit of the contract, not a producer bug.
- **Blend modes, patterns and video paints remain unrepresented.** Nothing in this ADR adds them, and a stack does not imply them. A paint carrying a blend mode other than normal is recorded as a plain paint.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes.
- **Parity check**:
  - `Paint` (types) ↔ `styles.schema.json#/definitions/Paint`
  - `PaintStack` (types) ↔ `#/definitions/PaintStack`
  - `PaintStyle` (types) ↔ `#/definitions/PaintStyleValue`
  - `ImageStyleValue` and `ColorStyleValue` are removed from both sides together, and `Styles.backgroundImage` from both.
  - `TokenReference.$type` gains `'paints'` in the union and as a described `const` branch.
  - Every new named schema definition has a named exported type, and no new type lacks a definition (constitution I, both directions). `PaintStack` is a named alias rather than a new structure, and is named because the schema names the definition — leaving it anonymous in `types/` would be the drift constitution I forbids.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-cli` | Update usage | Validation fixtures and authoring templates carry the stack form; the `backgroundImage` key no longer validates, and the CSS transform reverses the list for the `background` layer order |
| `specs-from-figma` | Update usage | Capture emits the full ordered paint list instead of the first resolvable paint, collapses a one-paint list to the scalar, and routes image paints into the paint property rather than a separate key |
| `figma-from-specs` | Update usage | Render writes the whole list to `fills` or `strokes` in spec order, replacing the current single-paint write and the image append |
| `react-from-specs` | Update usage | Emitted styles carry a layered background or stroke where the spec has one |
| `webcomponents-from-specs` | Update usage | Same as React |
| `from-specs` (shared core) | Update usage | The shared style value handling branches on the array form and drops the `backgroundImage` key |
| `specs-plugin-2` | Recompile | Receives the merged spec; the paint behavior lives in `figma-from-specs` |

---

## Semver Decision

**Target version**: `0.42.0` — the version of the active `release/next` branch this ADR merges into.

**Change class**: `MAJOR` — an exported type is renamed (`ColorStyle` → `PaintStyle`), an exported type is removed (`ImageStyleValue`), a `Styles` property is removed (`backgroundImage`), and a `StyleKey` member is removed. Each is breaking to a type signature or field presence under constitution III and the versioning policy; the additive parts (`Paint`, `PaintStack`, the array arm, the new `$type` value) would be MINOR on their own.

---

## Consequences

- A spec can state that a surface is painted by more than one paint, and in what order — a layered fill or stroke that the contract previously had no way to carry.
- A photograph with a gradient over it is expressible, and the order between an image paint and a color paint comes from the design rather than from the write side's append.
- A single paint is written exactly as it is today, so no spec carrying one color changes, and no consumer reading one color changes behavior.
- Specs carrying `backgroundImage` no longer validate. They regenerate, or move the value to the paint property.
- Consumers importing `ColorStyle` or `ImageStyleValue` update to `PaintStyle`, and consumers reading a paint property branch on scalar versus array.
- `backgroundColor` names a property that may hold an image, which its description must state because its name does not.
- A token reference may resolve to several paints, so a consumer learns the paint count only after resolving it.
- A paint hidden in the design file, a paint opacity distinct from color alpha, and a non-normal blend mode remain unrepresentable, and a round trip does not preserve them.
- A stack of opaque solid colors is degenerate on every target — the top paint hides the rest — so which stacks render meaningfully stays an authoring judgment rather than a schema constraint.
