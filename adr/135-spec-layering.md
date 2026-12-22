# ADR: Spec Layering — Figma and Authored Sources Resolve into the Official Spec

**Branch**: `135-spec-layering`
**Created**: 2026-12-14
**Status**: DRAFT
**Summary**: *(written at implementation — see `/specs.adr.implement`)*
**Deciders**: Nathan Curtis (author)
**Supersedes**: ADR-106 (Spec Provenance Beyond Figma Capture) — its origin-discriminated `source` union is carried forward here with a `mixed` member; ADR-106 moves to SUPERSEDED when this ADR is accepted

---

## Context

A spec today is one set of concern documents (`api`, `variants`, `examples`) at one location, with one binary provenance signal: `metadata.source` present (captured from Figma) or absent (authored by hand). Generation overwrites wholesale, guarded by a per-component refusal when any existing file looks authored. There is no way to state "mostly generated, but this prop is redefined and that one removed" — the two origins can own a component, never share one.

A web-based spec editor is coming, and hand authoring will grow while Figma generation continues for an uncertain period. The two must comingle per component: a captured spec that a person has corrected, a captured spec with authored additions, and a spec authored from scratch all need to be valid, distinguishable, and safe to regenerate under.

This ADR records the layering model and the schema contract it requires: where the layers live, how they merge, how removal is expressed, and how the resolved spec states its provenance. The resolve command's behavior, watcher integration, and the web editor itself are downstream implementation, described here only as the observable contract.

---

## Decision Drivers

- **Regeneration must never destroy authored content** — structurally, not by a guard that inspects and refuses.
- **Never fabricate a fact**: an authored spec validates without inventing capture data (inherited from ADR-106).
- **Existing data stays valid**: captured specs carrying `source: {pageId, nodeId, nodeType}` need no migration.
- **One referenced artifact**: cross-component references (`instanceOf`, the `#/components/<key>/…` pointer namespace) resolve against a single official spec regardless of how it was sourced.
- **Deterministic resolution**: the same source layers always produce an identical official spec.
- **One authoring surface**: authoring from scratch and overlaying a captured spec must be the same file shapes, so no consumer or editor needs two modes.
- **Legible layering**: a person and a tool must both be able to tell, per entry, which layer contributed it — without a stored per-field provenance artifact that can drift.
- **Type–schema parity** and the constitution's minimal-API and no-logic gates.

---

## Options Considered

### Decision 1 — Where the layers live

#### Option A: Parallel source trees feeding a materialized official spec *(Selected)*

Two source trees, each owned wholesale by one writer, resolved by merge into the official spec tree that keeps today's path and meaning:

```
specs/
  sources/
    figma/components/button/{api,variants,examples}.yaml      # machine-owned; generate overwrites freely
    authored/components/button/{api,variants}.yaml            # person-owned; sparse overlay or complete spec
  components/button/{api,variants,examples}.yaml              # OFFICIAL — resolved output, what everything reads
```

**Pros**:

- Ownership by tree makes regeneration structurally safe: `generate` writes only `sources/figma/` and can replace it without reading anything.
- `specs/components/` keeps its current location, so every existing consumer and every cross-component reference is untouched.
- The official spec is materialized and committed — diffable, reviewable, and readable by consumers that know nothing of layering.
- The authored guard and its `--overwrite` escape hatch retire; the failure mode they defended becomes impossible.

**Cons / Trade-offs**:

- Three copies of a component's shape exist on disk; the official tree is derived output living beside source trees.
- A stale official spec is possible if resolution is skipped; resolution must run after every source write.

#### Option B: Sibling layer files in one component folder *(Rejected)*

`api.generated.yaml`, `api.authored.yaml`, and `api.yaml` side by side in `specs/components/button/`.

**Rejected because**: ownership becomes filename pattern-matching instead of tree boundaries — `generate` must read and classify a folder's contents before writing, which is the guard-and-inspect posture this ADR removes. It also clutters the official folder with files most consumers must learn to ignore.

#### Option C: No materialized official spec — merge at read time *(Rejected)*

Only the two source trees exist; every reader merges.

**Rejected because**: both existing resolution paths and every external transformer would need the merge logic, the official spec would never be diffable or referenceable as an artifact, and the schema package could not stay logic-free while being the one shared place to define the merge.

### Decision 2 — How a spec states its origin

Carried forward from superseded ADR-106, with one addition for resolved output.

#### Option A: Origin-discriminated `source` union with a legacy default, plus `mixed` *(Selected)*

`metadata.source` becomes a union discriminated by an optional `origin` member, where **absent `origin` means `figma`** — every existing captured spec stays valid without migration. The `figma` variant carries the capture facts flat, as today (ADR-106's Decision 2, also carried forward). Source-layer documents state `figma` or `authored`; a resolved official spec built from both layers states `mixed`.

```yaml
# Captured (today's data — unchanged, origin implied):
metadata:
  source:
    pageId: "12622:9"
    nodeId: "12642:26892"
    nodeType: COMPONENT_SET

# Authored layer:
metadata:
  source:
    origin: authored
    tool: web-editor         # optional free string

# Resolved official spec with contributions from both layers:
metadata:
  source:
    origin: mixed
```

**Pros**:

- Existing data valid as-is; the change class stays additive.
- Origins are an open vocabulary (`figma`, `authored`, `mixed`, …) tools can branch on — render overwrite protection reads node identity only from figma-origin specs.
- An authored spec validates with zero warnings; `specs validate --authored` retires.
- A consumer of the official spec learns the component's lifecycle state (`figma` → `mixed` → `authored`) from one field.

**Cons / Trade-offs**:

- The implied-default discriminator (absent `origin` = `figma`) is a reading rule consumers must learn.

#### Option B: Make `source` optional *(Rejected)*

**Rejected because**: absence says only "not captured" — it cannot distinguish authoring from mixing from migration, and it leaves no place for origin-specific facts. (ADR-106's rejection, unchanged.)

#### Option C: Keep `source` required and add a sibling `origin` field *(Rejected)*

**Rejected because**: Figma-shaped required members force the fabrication this model exists to end. (ADR-106's rejection, unchanged.)

#### Option D: Per-entry provenance stored in the official spec *(Rejected)*

Stamp each prop, element, and variant with the layer that contributed it.

**Rejected because**: it is a second artifact that must be kept true, and it can always be recomputed by diffing the two source trees. Tooling that wants per-entry badges derives them; the schema stores only the component-level origin.

### Decision 3 — How deep the merge goes

#### Option A: Entry-level replacement within top-level maps *(Selected)*

Within each concern document, the top-level maps (`props`, `anatomy`, `variants`, `slotContentExamples`, …) merge per key, authored over figma. An authored key that also exists in the figma layer **replaces that entry wholesale**.

```yaml
# figma layer
size: {type: enum, values: [s, m, l], default: m}

# authored layer
size: {type: enum, values: [s, m], default: s}

# official = the authored entry, verbatim
size: {type: enum, values: [s, m], default: s}
```

**Pros**:

- Predictable: what a person authored is exactly what ships — no blended entry that no single file shows.
- Regeneration cannot shift fields underneath an override; the authored entry is self-contained.
- The authored file reads as a statement of intent, reviewable on its own.

**Cons / Trade-offs**:

- Changing one field of a large entry means restating the whole entry in the authored layer.

#### Option B: Field-level deep merge *(Rejected)*

Authored fields merge recursively into the figma entry — override just `default`, inherit `values`.

**Rejected because**: the official entry becomes a blend no single file shows, and a regeneration that changes the figma entry's other fields silently changes the resolved result underneath a standing override — the exact surprise the layering model exists to prevent.

### Decision 4 — How removal is expressed

#### Option A: An explicit tombstone *(Selected)*

An authored-layer entry of `{$removed: true}` removes that key from the official spec.

```yaml
# authored layer — api document
props:
  iconOnly: {$removed: true}
```

**Pros**:

- Removal is a stated fact, diffable and reviewable like any other authored entry.
- Silence keeps its one meaning — inherit from the figma layer — so a sparse overlay stays sparse.
- The `$`-prefixed key follows the established pointer-keyword convention (`$binding`, `$slotContent`, `$token`, `$image`).

**Cons / Trade-offs**:

- A new keyword consumers of source-layer documents must know; it never appears in an official spec.

#### Option B: `null` means removed *(Rejected)*

**Rejected because**: `null` is too easy to produce by accident in YAML (an empty value parses as `null`), and some style values use `null` legitimately — overloading it makes an editing slip into a silent deletion.

#### Option C: A separate removals manifest *(Rejected)*

A `removals.yaml` listing pointers to delete.

**Rejected because**: it splits one authored intent across two files — the overlay says what changes, a manifest says what disappears — and pointer lists drift from the documents they prune. One surface, one file shape.

### Decision 5 — Whether the schema defines the source-layer document

#### Option A: A schema-defined source-layer concern document *(Selected)*

The schema gains a definition for the source-layer document: a concern document whose top-level maps are all optional and whose entries are either a valid entry or the tombstone. A complete authored spec is a valid instance, so the from-scratch case and the overlay case share one definition — one authoring surface, by construction.

**Pros**:

- The web editor, the CLI's resolve step, and validation all share one contract instead of a convention re-implemented per consumer.
- `specs validate` can check an authored layer before resolution, so a person gets errors at the file they edited.
- Precedent: ADR-118 already ships schema definitions for hand-authored documents beside a spec.

**Cons / Trade-offs**:

- A new document family in the schema package, with the type/schema parity obligation that carries.

#### Option B: Leave the source layer a CLI convention *(Rejected)*

**Rejected because**: the source-layer document is written by at least two consumers (web editor, CLI authoring) and read by a third (resolution) — a genuine shared concept, which the constitution says belongs in the schema. Unschematized, every writer invents its own tolerance for tombstones and sparseness.

#### Option C: Loosen the existing concern document schema to admit sparse documents and tombstones *(Rejected)*

**Rejected because**: it weakens validation of official specs — a resolved `api.yaml` missing `props` or carrying a `$removed` key must be an error, not a valid sparse document. The official spec and the source layer are different contracts and stay different definitions.

---

## Decision

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Metadata.ts` | `source` becomes a union discriminated by optional `origin`; absent `origin` reads as `figma`; capture facts stay flat on the figma variant | MINOR |
| `Metadata.ts` | New `SpecOrigin` string-union type: `'figma' \| 'authored' \| 'mixed'`, open to extension; `mixed` is valid only on resolved output | MINOR |
| New source-layer document type file | Per-concern source-layer document types: every top-level map optional; entries admit the tombstone; a complete concern document is a valid instance | MINOR |
| Same file | New tombstone type for `{$removed: true}` | MINOR |

**Example — new shape** (`types/Metadata.ts`):

```yaml
# Before
Metadata:
  source:               # required Figma capture facts
    pageId: string
    nodeId: string
    nodeType: COMPONENT | COMPONENT_SET | FRAME

# After
Metadata:
  source:               # union by optional origin; absent origin = figma
    # figma variant (legacy shape unchanged)
    origin?: figma
    pageId: string
    nodeId: string
    nodeType: COMPONENT | COMPONENT_SET | FRAME
    # authored variant
    origin: authored
    tool?: string
    # mixed variant (resolved output only)
    origin: mixed
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `component.schema.json` | `#/definitions/Metadata/properties/source` becomes the origin-discriminated union; absent `origin` validates as the figma variant; `mixed` added | MINOR |
| New source-layer schema file | Definitions for the per-concern source-layer documents, including the tombstone; self-contained per ADR-118's packaging precedent | MINOR |

### Notes

- Exact member sets of the non-figma variants (`tool`, author reference, timestamps) and the source-layer type names are settled at implementation against the minimal-API gate — this ADR fixes the discrimination model, the merge semantics, and the tombstone, not the full vocabulary.
- The merge itself (entry-level, authored over figma, tombstone deletes) is defined here as the contract of the resolved output; the schema package ships no merge code, per the no-logic gate. Resolution is downstream behavior against this contract.
- Resolution validates the merged result's internal references (`$binding` targets, element keys shared between `anatomy` and `variants`) and fails per component rather than writing a dangling official spec; the reference rules are the existing ones, unchanged by this ADR.
- ADR-106's deferred `source.figma.*` corral (capture facts namespaced under a `figma` key) remains on record as the next-MAJOR shape.
- Whether a workspace setting declares the source-tree locations is an implementation question for the layout authority established by ADR-096.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes — the `source` union is declared in `Metadata.ts` and compiled to the same discrimination in `component.schema.json` (overlapping variants compile to `anyOf` with `required` arrays carrying the discrimination, per ADR-105's principle); the source-layer document types pair with the new schema file.
- **Parity check**: `SpecOrigin` ↔ the `origin` property's value set; source-layer document types ↔ the new schema file's definitions; tombstone type ↔ its schema definition.

---

## Downstream Impact

| Consumer | Impact | Action required |
|----------|--------|-----------------|
| `specs-cli` | Generation writes the figma source tree; a resolve step produces the official spec; authoring scaffolds target the authored tree; `validate --authored` retires; the authored guard and `--overwrite` retire | Adopt the source-tree layout and resolve step; validate source-layer documents against the new schema |
| `specs-from-figma` | Output may begin stating `origin: figma` explicitly | Optional; existing output stays valid |
| `figma-from-specs` | Reads official specs only; render overwrite protection reads node identity only from figma-origin facts | Guard the `source` read by origin |
| `react-from-specs` | Reads official specs only, which keep their location and shape | Recompile |
| `webcomponents-from-specs` | Reads official specs only, which keep their location and shape | Recompile |
| `from-specs` (shared core) | `Metadata` type widens | Recompile |
| `specs-plugin-2` | Treats non-figma-origin specs as always-new on render | Guard the `source` read by origin |

---

## Semver Decision

**Target version**: `0.44.0` — the version of `release/next`, the branch this ADR merges into.

**Change class**: `MINOR` — additive union variants with a legacy default, a new open vocabulary member, and a new document family; every existing document remains valid.

**Justification**: No existing field changes meaning or requiredness for existing data; the tombstone and sparse documents exist only in the new source-layer definitions, never in the official spec contract. Additive optional types and new definitions → MINOR-class per constitution III and the versioning policy.

---

## Consequences

- A component can be captured, authored, or both — and every state validates with zero warnings and a stated origin.
- Regeneration is structurally incapable of destroying authored content; the authored guard's inspect-and-refuse posture retires.
- The official spec stays the single referenced artifact: cross-component references and every consumer are untouched by the layering.
- Authoring from scratch and overlaying a captured spec are one file shape in one tree, so editors need no mode switch, and a component's end state — detached from Figma — is reached by deleting its figma layer.
- Per-entry provenance is computed by diffing the source trees, never stored, so it cannot drift.
- An authored removal of an entry another document binds surfaces as a per-component resolution failure naming the dangling reference — never a silently half-merged official spec.
- ADR-106 is superseded; one provenance record remains in flight instead of two.
