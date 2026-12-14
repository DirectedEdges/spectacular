# ADR: The Conventions Table Governs Rendering a Promoted Primitive Back

**Branch**: `132-primitive-render-authority`
**Created**: 2026-12-03
**Status**: ACCEPTED
**Summary**: A `render: 'instance'` opt-out joins the capture record, whose restoration authority passes to the `conventions.primitives` table.
**Deciders**: Nathan Curtis (author)
**Supersedes**: *(none — amends the restoration rationale of ADR-074/075/076/090; supersedes the solution direction of issue DirectedEdges/spectacular#1019)*

---

## Context

When capture promotes a primitive layer in composed content to a component instance (ADR-074), the element's `$extensions['com.figma']` records the promotion: `promotedPrimitive: true`, plus the `content` and `styles` the table's rules consumed. The contract's standing position — written into the `FigmaElementExtension` field descriptions and into `MetadataConventions`' exclusion rationale — is that restoring the layer must work *from that record alone*, because "the promotion table is already spent by the time a spec exists."

That position leaks in practice:

- A promotion that consumed only `content` carries no consumed `styles`, so a consumer restoring the layer has no record of what kind of layer it was. It stays an instance (issue #1019).
- An entry selected by name with an empty `map` (ADR-100) records the flag alone — same failure.
- A hand-authored instance has no record at all, so a spec-first author has no spelling for "this instance stands for a primitive."
- When the `conventions.primitives` table changes after capture, the record's cached values restore a layer the *current* table no longer describes — a stale snapshot wins over the living contract.

The decision this ADR records: the conventions tables are part of the system's contract and are available wherever specs are consumed, so the `primitives` table — not the per-element record — is the authority for whether a promoted element renders back as a primitive, what kind of primitive (`PrimitiveEntry.elementType`), and what values it carries (the entry's `map`, run in reverse). The per-element record becomes a value cache the table falls back to, and the only authored signal left on the element is an opt-out.

Issue #1019 proposed adding a `kind` member to the record; this ADR supersedes that direction — the table's `elementType` already names the kind, so no per-element kind is recorded.

---

## Decision Drivers

- **The conventions tables are contract, not consumable** — `conventions.primitives` is a declared part of the system a consumer may rely on at read time, the same way `conventions.specs` is. A design decision that treats it as spent contradicts how every other convention is treated.
- **Minimal property surface** (Constitution III) — one field carrying one authored intent beats a flag plus a kind plus an opt-out.
- **No logic in this package** (Constitution II) — the ADR states field semantics; all restoration behavior lives downstream.
- **Additive only** — existing specs carrying `promotedPrimitive` must stay valid and restorable; the change class stays MINOR.
- **Type ↔ schema parity** (Constitution I).
- **Justified by the contract's coherence** (Constitution III) — the driver is that two sources of truth (table and record) disagree about the same fact, not any one consumer's convenience.

---

## Options Considered

The decisions below were evaluated and settled in a working session on 2026-12-03; each section records the alternatives considered there.

### Decision 1 — Which artifact decides how a promoted element renders back

#### Option A: The `conventions.primitives` table *(Selected)*

The table is the authority for all three questions: *whether* an element with an `instanceOf` naming a table entry renders back as a primitive, *what kind* (`elementType`), and *what values* (the entry's `map` inverted: `propConfigurations` values reverse-looked-up to the `source` members that produced them).

**Pros**:
- One source of truth: the same table governs both directions, so a table edit changes capture and restoration together.
- Resolves every #1019 case — content-only promotions, empty-map name matches, and hand-authored instances all restore, because eligibility and kind come from the table, not the record.
- Deleting a table entry is a statement ("this component is no longer a primitive stand-in"), not drift.

**Cons / Trade-offs**:
- A spec consumed where the workspace's conventions are unavailable cannot restore any primitive. Under this decision that is correct behavior, but it makes delivering the table to consumers load-bearing.
- A `values` rule whose rows map to identical props is ambiguous in reverse — first row wins, with a warning.

#### Option B: The per-element capture record *(Rejected — status quo)*

Restoration reads only `$extensions['com.figma']`; the record must carry everything, including (per #1019's proposal) a new `kind` member.

**Rejected because**: the record is a snapshot that goes stale the moment the table changes, and three classes of element (content-only promotions, empty-map matches, hand-authored instances) have no usable record at all. Keeping the record authoritative requires growing it — the opposite of a minimal surface.

---

### Decision 2 — Where restored values come from when both sources can answer

#### Option A: Table inversion first, record cache as fallback *(Selected)*

A prop value the current table's `map` can invert restores from the table; a value the table no longer maps (removed row, renamed entry) restores from the record's cached `content`/`styles`.

**Pros**:
- The living contract wins: if the table now says `small` means a different width, the restored layer reflects the system as it is.
- The cache still rescues values the table has moved past, so old specs degrade gracefully instead of failing.

**Cons / Trade-offs**:
- A round trip across a table edit is deliberately not identity — the difference is the point, but baseline diffs will show it.

#### Option B: Record first, table as fallback *(Rejected)*

**Rejected because**: it preserves stale snapshots over the current contract. If the component's prop value is the same and the mapping changed, the mapping's current answer is the intended one.

---

### Decision 3 — The authored signal on the element

#### Option A: A single opt-out — `render: 'instance'` *(Selected)*

One optional member of `FigmaElementExtension`. Absence means the table decides; `'instance'` means "place the real component instance; never restore this one as a primitive." Capture writes nothing — with the table as authority, a promoted element needs no flag, and the cached `content`/`styles` members mark themselves by their presence.

**Pros**:
- Smallest possible surface: one field, one value, one meaning.
- No contradiction case — a flag saying "promoted" and an intent saying "stay an instance" cannot both exist, because there is no flag.
- Covers the spec-first author directly: write `instanceOf` bare to get table-governed behavior, or `render: instance` to pin the instance.

**Cons / Trade-offs**:
- `promotedPrimitive` becomes a legacy member: still read (a record written before this ADR restores by the existing consumed-styles inference), never written by current capture.

#### Option B: A kind-carrying enum — `render: 'text' | 'glyph' | 'container' | 'instance'` *(Rejected)*

Capture stamps the kind it promoted; authors override with any value.

**Rejected because**: it duplicates `elementType` onto every promoted element — the table already names the kind, and under Decision 1 the table is always consulted. A per-element kind only pays off if the record must stand alone, which Decision 1 rejects.

#### Option C: `render: 'primitive' | 'instance'` *(Rejected)*

**Rejected because**: `'primitive'` is meaningless under Decision 1 — restoration already happens whenever a table entry exists, and forcing it without an entry cannot work (no kind, no mapping). The only authored intent with any effect is the opt-out, which Option A expresses alone.

---

## Decision

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Element.ts` | Added optional `render?: 'instance'` to `FigmaElementExtension` | MINOR |
| `Element.ts` | Deprecated `promotedPrimitive` (JSDoc `@deprecated`; read-only legacy member, no longer written) | PATCH |
| `Element.ts` | Rewrote `FigmaElementExtension`, `content`, `styles`, `children` descriptions: the record is the value cache the table falls back to, not the sole restoration source | PATCH |
| `Conventions.ts` | Rewrote `MetadataConventions`' exclusion rationale for `primitives`: the table stays out of per-spec metadata because it is workspace-level contract stated once — not because it is "already spent" | PATCH |
| `Conventions.ts` | Extended `PrimitiveEntry` / `elementType` documentation: `elementType` also names the layer kind a promoted element restores to | PATCH |

**Example — new shape** (`types/Element.ts`):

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
  render?: 'instance'          # authored opt-out — place the instance; never restore as a primitive
  promotedPrimitive?: boolean  # deprecated: legacy records only; current capture writes nothing
  multipleMatches?: boolean
  content?: string | PropBinding   # the value cache — meaning unchanged, rationale rewritten
  styles?: Styles
  children?: SlotContentRef
```

**Example — the authored surface in a spec**:

```yaml
icon:
  instanceOf: Icon
  propConfigurations: { name: chevron-right, size: small }
  # absence of render: the primitives table decides — entry exists → restores as its elementType
  $extensions:
    com.figma:
      render: instance   # the one authored value: pin the real instance
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `component.schema.json` | Added `render` to `#/definitions/FigmaElementExtension/properties` — `const: "instance"` with description (single-value closed set per ADR-114) | MINOR |
| `component.schema.json` | Updated `FigmaElementExtension`, `promotedPrimitive`, `content`, `styles`, `children` descriptions to match the rewritten type documentation; `promotedPrimitive` description marks it legacy | PATCH |

### Notes

- `render` admits exactly one value today. It is typed as a literal union of one rather than `boolean` so a future authored value can join without a shape change — but no such value is proposed, per Decision 3.
- Naming (Constitution VI): the member lives inside the `com.figma` extension, a Figma-scoped namespace by construction, where rule 3 applies; `render` is the system's established name for the spec-to-Figma direction.
- `promotedPrimitive` is deprecated, not removed — removal is a MAJOR-class change deferred to a future major.
- The `multipleMatches` member is untouched.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes.
- **Parity check**: `FigmaElementExtension.render` in `types/Element.ts` ↔ `#/definitions/FigmaElementExtension/properties/render` in `component.schema.json`; every description edit lands in both artifacts; `MetadataConventions` and `PrimitiveEntry` edits are documentation-only on both sides.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-from-figma` | Update usage | Stop writing `promotedPrimitive`; keep writing the cached `content`/`styles`/`children`; honor nothing new at capture |
| `figma-from-specs` | Update usage | Restoration keyed on the `primitives` table (`elementType` for kind, inverted `map` for values, record cache as fallback); honor `render: instance`; keep the consumed-styles inference for legacy records |
| `specs-cli` | Update usage | Deliver the workspace's `primitives` table to the render path — the table's availability at render is load-bearing under this ADR |
| `specs-plugin-2` | Recompile | Render path receives the table through the same payload |
| `react-from-specs` | None | Emitters never read `$extensions['com.figma']` |
| `webcomponents-from-specs` | None | Same |
| `from-specs` (shared core) | None | Same |

Per-package implementation analysis: `specs-local-workspace/adr/132/plan.md` (maintained outside this repo).

---

## Semver Decision

**Target version**: `0.43.0` — the version of the active `release/next` branch this ADR merges into.

**Change class**: `MINOR` — the new `render` member is an additive optional field; the deprecation and every description rewrite are PATCH-class documentation changes riding the same release (Constitution: additive changes MINOR).

---

## Consequences

- Restoration applies within composed content only — slot fills, compositions, instance examples — mirroring promotion's eligibility; an instance in a component's own anatomy always renders as the instance.
- A promoted element whose `instanceOf` names a current `primitives` entry restores as that entry's `elementType` — including content-only promotions, empty-map name matches, and hand-authored instances, closing every acceptance case of issue #1019 without the `kind` member it proposed.
- Editing the `primitives` table changes how existing specs render back; a round trip across a table edit intentionally reflects the current table, not the captured snapshot.
- A consumer without access to the workspace's conventions restores nothing — correct under this contract, and a delivery obligation for consuming pipelines.
- When a restored primitive, the record cache, and a slot's `contentStyles` all carry the same style key, specificity wins: the element's own residual styles over table-inverted values over the slot's `contentStyles` baseline.
- Reversing a `values` rule whose rows map to identical props is ambiguous; the first row in authored order is taken, with a warning.
- `promotedPrimitive` survives as a read-only legacy signal; records that carry it without a matching table entry restore by the consumed-styles inference, unchanged.
- The "record alone, never the table" rationale is retired everywhere it is written; `MetadataConventions` still excludes `primitives`, now for the stated reason that a workspace-level table is declared once, not per spec.
