# ADR: A Declared `match` Is a Precondition, Not a Second Door

**Branch**: `132-primitive-render-authority` *(shares the ADR-132 branch and PR by request — the two merge together)*
**Created**: 2026-12-03
**Status**: ACCEPTED
**Summary**: A declared `match` gates its entry — selected by name or not at all — and matchless entries score `values` rules only.
**Deciders**: Nathan Curtis (author)
**Supersedes**: *(none — amends the selection semantics of ADR-100)*

---

## Context

A `conventions.primitives` entry is selected for a captured layer in one of two ways (ADR-100): by **name**, when the layer's name starts with one of the entry's `match` prefixes, or by **evidence**, when no name matched — every entry of the layer's kind competes on how many of its `map` rules resolve against the layer, one resolving rule sufficing and authored key order breaking ties.

The two ways are a **union**: an entry that declares `match` and fails it still competes on evidence. The workspace's own fixture table asserts this deliberately (`dsScore`: "a declared-but-unresolved `match` is shown to still compete on score rather than opt out").

That union produces false claims no author intends:

- An entry `Section` with `match: ['DS Section', 'Section']` and a `layoutMode` rule claims **any vertical frame anywhere** in composed content — a layer named `Hero` becomes a `Section` because one rule resolved and nothing outbid it.
- A rule whose form is `prop` (pass-through) resolves on *every* layer carrying its source — a text entry with a `content` rule claims every raw text layer of the library. This occurred in practice during ADR-132's fixture work: adding a text entry scoped by `match` silently promoted unrelated raw text layers in another fixture's round trip.
- Ties between same-vocabulary entries fall to authored key order — a table edit changes which component claims a layer, recorded as `multipleMatches` but decided arbitrarily.

The union also destabilizes round trips: selection runs again when a rendered result is re-captured, and evidence selection is sensitive to style fidelity and table order, where name selection is stable — render writes layer names back deterministically through key reversal.

The author's intuition — writing `match` scopes the entry — is the better model, and this ADR adopts it. ADR-132's reverse direction is untouched: demotion keys on `instanceOf`, never on `match`.

---

## Decision Drivers

- **A table edit must not change unrelated layers' outcomes** — adding or reordering entries changing which component claims a layer the entry never named is the defect class to remove.
- **Round-trip stability** — selection re-runs on re-capture; the stable signal across render is the layer name, not the styles.
- **Declared intent wins over inference** — a `match` list is the author's statement of scope; honoring it as a gate matches what authors believe they wrote.
- **Every legitimate selection stays authorable** — evidence selection has a real use (a text layer identified by its typography token whatever a designer named it) and must survive.
- **Minimal surface** (Constitution III) — prefer semantics on the existing shape over a new field.
- **Fail loud on migration** — behavior removed silently is a trap; a layer that stops promoting must say why.

---

## Options Considered

The decisions were evaluated in a working session on 2026-12-03; each section records the alternatives considered there.

### Decision 1 — What a declared `match` means for selection

#### Option A: `match` is a precondition *(Selected)*

An entry that declares `match` is selected by name or not at all. An entry that declares no `match` is selected by evidence, as before.

**Pros**:
- Kills the false-claim class outright: `Hero` can never become `Section`, because `Section` declared names and `Hero` carries none of them.
- No new schema surface — the presence of `match` is the statement.
- Matches the model table authors already hold; the union surprised the author of the very table that exercised it.
- Stabilizes round trips: named selection is deterministic across render; evidence selection is not.

**Cons / Trade-offs**:
- One intent stops being authorable with a single entry: "layers named like this, *and also* any anonymous layer my rules recognize." It remains authorable as two components (one matched, one matchless catch-all), and the lost single-entry form is precisely the accident shape.
- Workspaces relying on evidence selection through matched entries lose those promotions on regeneration — mitigated by the warning in the Decision below.

#### Option B: Keep the union *(Rejected — status quo)*

**Rejected because**: its original rationale was migration comfort when `match` was introduced (adding a name must not remove score-won promotions), which is spent; what remains is a selection door nobody walks through on purpose, demonstrated by it claiming unrelated layers in this repo's own fixtures.

#### Option C: A per-entry `nameOnly: true` flag *(Rejected)*

**Rejected because**: it adds surface to opt *out* of dangerous behavior, leaving the default dangerous; Constitution III prefers the smaller contract, and Option A expresses the same intent with the field that already exists.

---

### Decision 2 — What counts as evidence for a matchless entry

#### Option A: Only `values`-form rules score *(Selected)*

A `values` rule resolves only when the layer carries one of the exact values the entry declares — a recognizer. A `prop` rule resolves on any value — a translator. Selection counts recognizer hits; translators translate after selection, as they always did.

**Pros**:
- A matchless entry whose only rules are pass-throughs can no longer claim every layer of its kind — the remaining hole Option 1-A leaves open.
- Token-based identity survives, which is the legitimate evidence case: a layer wearing a declared token is standing in for that component.

**Cons / Trade-offs**:
- A matchless entry with only `prop` rules becomes unselectable — correct, and worth the capture warning naming it as a table defect.

#### Option B: All resolving rules score *(Rejected — status quo)*

**Rejected because**: "this layer has content" is true of every text layer and identifies nothing; counting it as evidence is how one entry claims a library.

---

## Decision

The selection semantics change; the `PrimitiveEntry` **shape does not**. All changes are documentation and specification.

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `Conventions.ts` | Rewrote `PrimitiveEntry` and `match` documentation: `match` present → name is a precondition; `match` absent → evidence selection counting `values`-rule hits only | PATCH (docs; semantics carried by the new DSPEC rows) |

**Example — the semantics on the existing shape**:

```yaml
Section:
  elementType: container
  match: ['DS Section', 'Section']   # declared ⇒ selected by these prefixes or not at all
  map:
    - source: layoutMode             # translates after selection; never selects
      values: { VERTICAL: { direction: column } }

bodyText:
  elementType: text                  # no match ⇒ selected by evidence…
  map:
    - source: typography             # …and only values rules are evidence
      values: { 'Type/Body': { style: body } }
    - source: content                # a prop rule translates; it never selects
      prop: text
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `conventions.schema.json` | `PrimitiveEntry` and `match` descriptions updated to the same semantics | PATCH |

### Specification changes (`SPECIFICATION.md`)

| Rule | Statement | Class |
|------|-----------|-------|
| DSPEC-90 | A producer selects a `primitives` entry that declares `match` by name prefix only; an entry whose declared `match` does not resolve MUST NOT be selected by rule evidence | producer |
| DSPEC-91 | A producer selects an entry declaring no `match` by rule evidence, counting only `values`-form resolutions; a `prop`-form rule MUST NOT count toward selection | producer |
| DSPEC-92 | A producer MUST warn, naming the layer and the entry, when an entry's rules resolved against a layer that its declared `match` excluded — the migration signal for behavior this amendment removes | producer |

### Notes

- Naming: no new identifiers (Constitution VI not engaged).
- The `dsScore`-style fixture premise ("declared-but-unresolved `match` still competes") reverses; the engine's tests change with the engine, not with this package.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes — documentation edits land in `types/Conventions.ts` and `conventions.schema.json` together; no shape changes on either side.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-from-figma` | Update usage | Selection honors the precondition and values-only scoring; emits the DSPEC-92 exclusion warning; fixture premises asserting the union reverse |
| `figma-from-specs` | None | Demotion keys on `instanceOf`; `match` is never read in reverse |
| `specs-cli` | Update usage | Authoring guidance that states or relies on the union semantics updates to the gate |
| `specs-plugin-2` | Recompile | Same engine, both runtimes |
| `react-from-specs` / `webcomponents-from-specs` / `from-specs` | None | Emitters never read the conventions tables |

Per-package implementation analysis: `specs-local-workspace/adr/133/plan.md` (maintained outside this repo).

---

## Semver Decision

**Target version**: `0.43.0` — the version of the active `release/next` branch this ADR merges into.

**Change class**: `MINOR` — no type or schema shape changes; the change is three new producer-binding rules in the specification catalogue, the same class as prior DSPEC additions, with the type/schema description edits riding as PATCH-class documentation.

**Justification**: additive normative rules, no breaking shape change (Constitution: additive → MINOR; the behavioral migration lives in the producing engine and is signalled per DSPEC-92).

---

## Consequences

- An entry that declares `match` can never claim a layer it did not name; a table edit no longer changes unrelated layers' outcomes.
- A matchless entry selects only through declared `values` — a translator-only entry selects nothing, and capture says so.
- On regeneration, promotions previously won by evidence through a matched entry stop, each with a DSPEC-92 warning naming the layer and entry — loud migration, not silent loss.
- Round trips gain determinism on the selection leg: re-capture selects by the names render deterministically restores, not by style survival or table order.
- The same-token tie between two matchless entries remains possible and remains recorded (`multipleMatches`) — genuinely ambiguous data stays ambiguous.
- ADR-100's union reading is retired; its name-precedence, longest-prefix, and empty-map-promotes rules stand unchanged.
