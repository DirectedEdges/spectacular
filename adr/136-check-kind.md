# ADR: A Check Says How It Works — Per-Check `kind`, from DSDS 0.25.1

**Branch**: `dsds-025-check-kind`
**Created**: 2026-12-31
**Status**: DRAFT
**Summary**: *(written at implementation — see `/specs.adr.implement`)*
**Decides**: none
**Deciders**: Nathan Curtis (author)
**Supersedes**: *(none; amends ADR-118 D7 and D8)*

---

## Context

ADR-118 adopted the guideline item shape from the Design System Documentation Specification (DSDS) 0.23.1, and named the version in the ADR, in both type files, in both JSON schemas, in the authoring templates and on both docs pages. Two of the adopted parts were `checkedBy` — `automated`, `assisted` or `manual` — and the rule that `checks` is required when `checkedBy` is `automated`.

DSDS has since changed that part. At 0.25.1 `checkedBy` is gone. Verification now lives entirely in `checks`, one entry per check, and each entry carries a `kind`: `programmatic` (code that returns the same answer every run), `discriminative` (a trained model that returns decisions), `generative` (a model that judges the statement, such as an LLM), or `manual` (a person). A `programmatic` or `discriminative` check must point at what runs it with an `href` (DSDS-03). A `manual` check may point at what guides the review, and may carry a `note` saying which cases it covers.

So the field we hold is no longer the field we adopted. ADR-118's third decision driver — adopt DSDS's name and value set where DSDS names the concept, and declare every departure in the open — is not satisfied by a field that drifted out of the specification it was taken from. The departure was never decided; it accumulated.

**`assisted` is the part that was always lossy, and 0.25.1 names the fix.** A tool flags candidates and a person judges them. One word covers both, so a reader cannot tell what the tool caught from what the person had to decide, and `checks` can only point at the tool. DSDS 0.25.1 states the shape plainly: "A person's review of an automated check's flagged cases is a second `manual` check, whose `note` says which cases it covers." Two checks, each pointing at its own verifier, and the `note` carrying the scope of the human half.

**Two of the four values have no counterpart in the current field at all.** `generative` — a model judging a statement — is what the component-authoring rounds actually do, and today it can only be recorded as `manual` or `assisted`. `discriminative` likewise.

**What the authored content holds.** Across the four clean rooms: 108 entries carry `checkedBy` in 37 files, 100 of them `manual` and 8 `assisted`. Not one is `automated`, so the schema's single conditional rule — `checks` required when `checkedBy` is `automated` — has never fired on real data. `checks` appears in 15 files. The 100 `manual` entries convert mechanically. The 8 `assisted` entries do not: each needs an author to say what the tool covered and what the person decided, which is the work this change exists to force.

---

## Decision Drivers

- **Adopt before inventing, and declare every departure** (ADR-118 D7). A field adopted from DSDS tracks DSDS, or stops claiming to be DSDS's.
- **One way to say a thing.** An entry must not state how it is checked in two places with nothing deciding which wins.
- **Evidence before generality** (ADR-118). A field with no authored instance behind it is deferred, not shipped.
- **Types and schema are the same contract** (Constitution I).
- **Mechanically verifiable** (Constitution IV). The kind set closes, so a validator checks it against a known value set.
- **The pointer shape is DSDS's.** `to` inside the project or `href` outside it, never both.

---

## Options Considered

Six decisions, each with its own alternatives. The Decision section introduces nothing not chosen here.

### D1 — Where the kind of a check is recorded

#### Option A: A required `kind` on every check *(Selected)*

Each item in `checks` carries `kind`, one of DSDS 0.25.1's four values. A rule verified by a lint rule and a human review is two checks, not one label.

**Pros**:
- Says what each verifier does, where the verifier is named, so the tool half and the human half cannot collapse into one word.
- Required rather than optional, because an optional `kind` is a field authors skip, which leaves the catalogue in both shapes at once.
- `generative` and `discriminative` become sayable; neither had a value before.

**Cons / Trade-offs**:
- Every existing check gains a field, so no authored check validates until it is migrated.
- A check is no longer a plain pointer, which forces a second reference type on the guidelines document — see the Notes under the Decision.

#### Option B: An optional `kind`, with `checkedBy` kept beside it *(Rejected)*

**Rejected because**: it is the two-ways-to-say-it failure written into the schema. An entry carrying `checkedBy: manual` whose only check is `kind: programmatic` is valid, and nothing decides which is true.

#### Option C: Keep `checkedBy`, widen it to the four DSDS values *(Rejected)*

**Rejected because**: it keeps one label for a whole entry, which is exactly what cannot describe a rule checked two ways. `assisted` is unfixable at entry scope — splitting it requires two checks, and there is only one entry.

---

### D2 — What happens to `checkedBy`

#### Option A: Remove it in the same release, no deprecation period *(Selected)*

`GuidelinesCheckedBy` and `SupplementalCheckedBy` are deleted, along with the `checks`-required-when-`automated` conditional in both schemas.

**Pros**:
- No window in which an entry can say how it is checked twice.
- Matches how this package has always removed fields: a `### Removed` entry and a migration line. `styles.effectStyleId` was removed "with no deprecation period" in those words, and there is no deprecation-period precedent to follow.
- The package is pre-1.0 and the authored corpus is 37 files in rooms the author controls.

**Cons / Trade-offs**:
- Every authored document carrying `checkedBy` fails validation until migrated. That is the intended signal, and the 8 `assisted` entries need a decision rather than a rewrite.

#### Option B: Deprecate now, remove next minor *(Rejected)*

**Rejected because**: it buys a migration window nobody needs and holds both fields open meanwhile, which is the state D1 Option B was rejected for.

---

### D3 — Whether a check can say what the review covered

#### Option A: Adopt DSDS's `note` on a manual check *(Selected)*

A `manual` check may carry `note`, a sentence saying which cases the review covers.

**Pros**:
- It is the field that makes the `assisted` split legible: the programmatic check points at the tool, and the manual check's `note` says what the person looked at beyond it.
- It recovers part of a loss ADR-118 D8 accepted knowingly. `regenerationRisk` carried re-check instructions — "re-check the selector in `styles.css` after every re-emit" — which had nowhere to go. A manual check's `note` is a home for the scope of that re-check, though not for its rationale.
- DSDS's field and DSDS's meaning; nothing invented.

**Cons / Trade-offs**:
- Free text, so nothing validates what it says.
- DSDS permits it on `manual` only, so the schema carries one more conditional.

#### Option B: No `note` *(Rejected)*

**Rejected because**: a manual check with no scope is a person named with no account of what they checked, which is the condition `assisted` already left us in.

---

### D4 — What pointer each kind requires

#### Option A: DSDS-03 as written — `href` required on `programmatic` and `discriminative` *(Selected)*

A `programmatic` or `discriminative` check requires `href`. A `generative` or `manual` check may carry `to` or `href`, or neither. The existing rule that a pointer carries `to` or `href` and never both is unchanged, so requiring `href` on the two machine kinds excludes `to` on them by construction.

**Pros**:
- DSDS's normative rule, with its rule ID, rather than our paraphrase of it.
- A check that claims code runs it must name the code.

**Cons / Trade-offs**:
- `to` is the pointer an author reaches for when the test lives in the workspace, and the two machine kinds now reject it. That is DSDS's call, not this ADR's, and it is a real authoring cost on every in-repo test.

#### Option B: Allow `to` or `href` on every kind *(Rejected)*

**Rejected because**: it redefines an adopted rule quietly, which D7's driver forbids. If DSDS-03 is wrong for in-repo tests, that is a case to take to DSDS, not a divergence to ship unannounced.

---

### D5 — ADR-118's claim about `refs`

ADR-118's References section says `same-as` and `relates-to` "are available via `refs` and used as DSDS defines them." No `refs` field exists on either document, at 0.23.1 or now. At 0.25.1 the field is specified further: six relationship values live in `refs`, and a pointer there must carry a `rel`. Either way the sentence is false.

#### Option A: Delete the sentence *(Selected)*

The claim goes. No schema change. The documents keep `refines`, `alternatives` and `evidence`, and nothing else points anywhere.

**Pros**:
- Across 108 authored entries, not one has reached for a `same-as` or `relates-to` link. Adding the field now is inventing ahead of demand.
- Removes a false statement from the record at the cost of nothing.

**Cons / Trade-offs**:
- An exporter has no DSDS `refs` to populate, so a relationship an author does want has nowhere to go until the field exists.

#### Option B: Build `refs` now *(Rejected)*

**Rejected because**: it ships a field, a `rel` value set, its validation, two templates and two doc pages for a capability no authored entry has ever wanted. Evidence before generality.

---

### D6 — How DSDS version changes are tracked from here

#### Option A: Pin the version; amend by ADR when it moves *(Selected)*

Every artifact that cites DSDS names the exact version. A DSDS release that touches an adopted surface gets an ADR deciding whether to follow it.

**Pros**:
- The pin is what made this drift findable at all. The record says which text was adopted, so a comparison is possible.
- An ADR per relevant release keeps the departures declared, which is the only mechanism holding D7's driver up.

**Cons / Trade-offs**:
- Nothing watches for the release. Two versions passed unnoticed here, and this decision does not change that — it keeps the pin that makes the next drift detectable and nothing more. A standing check that compares the published specification against the pinned version was considered and is not decided here; it is a tooling question, not a schema one.

#### Option B: Stop naming versions — cite "DSDS as published" *(Rejected)*

**Rejected because**: the record then cannot say which text was adopted, and this drift becomes invisible rather than merely late.

---

## Decision

### Type changes (`types/`)

| File | Change | Bump |
|------|--------|------|
| `GuidelinesDocument.ts` | Remove `GuidelinesCheckedBy`; remove `GuidelineEntry.checkedBy` | MAJOR |
| `GuidelinesDocument.ts` | Add `GuidelinesCheckKind` (D1) and `GuidelineCheck` (D3, D4); `GuidelineEntry.checks` becomes `GuidelineCheck[]` | MAJOR |
| `SupplementalDocument.ts` | Remove `SupplementalCheckedBy`; remove `SupplementalEntry.checkedBy` | MAJOR |
| `SupplementalDocument.ts` | Add `SupplementalCheckKind` (D1); `SupplementalCheck` gains required `kind` and optional `note` | MAJOR |
| `index.ts` | Drop both `*CheckedBy` exports; add both `*CheckKind` exports and `GuidelineCheck` | MAJOR |

**On the second reference type.** `GuidelineReference` is shared by `refines`, `alternatives`, `evidence` and `checks`. Adding `kind` to it would put a verification field on a citation, so `checks` gets its own type. `GuidelineCheck` carries `kind`, `to`, `href` and `note`; `GuidelineReference` is untouched and keeps its three users. The supplemental document needs no equivalent split: `SupplementalCheck` already had exactly one user, so it is extended in place.

This adds a fourth instance of the repetition ADR-118 accepted knowingly — `GuidelinesCheckKind` and `SupplementalCheckKind` are the same four values twice, in two self-contained files, with nothing enforcing that a change reaches both. Same trade, same reasons, and this ADR is itself an instance of the hazard: a value set moved and two copies had to move with it.

**Example — new shape** (`types/GuidelinesDocument.ts`):
```yaml
# Before
GuidelineEntry:
  statement: string
  level: ObligationLevel
  checkedBy?: GuidelinesCheckedBy      # 'automated' | 'assisted' | 'manual'
  checks?: GuidelineReferences         # required when checkedBy is 'automated'

# After
GuidelineEntry:
  statement: string
  level: ObligationLevel
  checks?: GuidelineCheck[]            # one entry per check; no entry-scope label

GuidelineCheck:
  kind: GuidelinesCheckKind            # required
  to?: string                          # generative and manual only, never beside href
  href?: string                        # required on programmatic and discriminative (DSDS-03)
  note?: string                        # manual only — which cases the review covers

GuidelinesCheckKind: 'programmatic' | 'discriminative' | 'generative' | 'manual'
```

**Example — the `assisted` split, which is the point of the change**:
```yaml
# Before — one word for two checks, and only the tool can be named
- statement: "Set accessibilityLabel on a badge whose slot holds no text child."
  level: must
  checkedBy: assisted
  checks: [{ to: "react/src/components/Badge/a11y.test.tsx" }]

# After — the tool and the person, each named, with the human half scoped
- statement: "Set accessibilityLabel on a badge whose slot holds no text child."
  level: must
  checks:
    - kind: programmatic
      href: "https://github.com/acme/ds/blob/main/react/src/components/Badge/a11y.test.tsx"
    - kind: manual
      note: "Slots filled with a non-text child the test cannot classify."
```

### Schema changes (`schema/`)

| File | Change | Bump |
|------|--------|------|
| `guidelines.schema.json` | Remove `GuidelinesCheckedBy` and the `checkedBy` property; remove the `checks`-required-when-`automated` conditional | MAJOR |
| `guidelines.schema.json` | Add `GuidelinesCheckKind` and `GuidelineCheck`; `checks` becomes an array of `GuidelineCheck` | MAJOR |
| `supplemental.schema.json` | The same removals and additions, with `SupplementalCheckKind` and the extended `SupplementalCheck` | MAJOR |

**Example — new shape** (`schema/guidelines.schema.json`):
```yaml
GuidelineCheck:
  type: object
  additionalProperties: false
  required: [kind]
  properties:
    kind: { $ref: "#/definitions/GuidelinesCheckKind" }
    to: { type: string, minLength: 1 }
    href: { type: string, format: uri }
    note: { type: string, minLength: 1 }
  allOf:
    # DSDS-03 — a machine check names what runs it
    - if:
        properties: { kind: { enum: [programmatic, discriminative] } }
      then:
        required: [href]
    # note is DSDS's, on a manual check only
    - if:
        not: { properties: { kind: { const: manual } } }
      then:
        not: { required: [note] }
  # the pointer shape is unchanged: to or href, never both
  not:
    required: [to, href]
```

### Notes

`kind` is required on a check while `checks` itself stays optional. Most guidance is judged by people and names no verifier at all; an entry with no `checks` is ordinary and correct, and says nothing about how it is checked rather than saying `manual`.

The four values are described in the schema as DSDS describes them, one `oneOf` branch of `const` per value (DSPEC-48, DSPEC-49), never a bare `enum` array.

---

## Type ↔ Schema Impact

- **Symmetric**: Yes.
- **Parity check**: `GuidelinesCheckKind` ↔ `#/definitions/GuidelinesCheckKind`, `GuidelineCheck` ↔ `#/definitions/GuidelineCheck`, `SupplementalCheckKind` ↔ `#/definitions/SupplementalCheckKind`, `SupplementalCheck` ↔ `#/definitions/SupplementalCheck`. Both `*CheckedBy` definitions are removed from types and schema together.

---

## Downstream Impact

| Consumer | Impact | Highlights |
|----------|--------|------------|
| `specs-cli` — `validate` | Recompile | The shape check runs against the new contract; a document carrying `checkedBy` now fails |
| `specs-cli` — `analyze` | Update usage | `Guidelines`'s `unverifiable` counts rules with no `checks` rather than no `checkedBy`; `Supplemental` reports checks by kind instead of one label per entry |
| `specs-cli` — authoring skills | Update usage | `componentAuthor.md` and both `templates/*.yaml` instruct authors in the new shape |
| Docs site | Update usage | Both document pages carry the field tables, the examples and the DSDS version |
| Authored workspaces | Migration | 108 entries in 37 files across four clean rooms. The 100 `manual` entries convert to one check each; the 8 `assisted` entries need an author to split them |

---

## Semver Decision

**Target version**: `0.45.0` — the version of the active release branch this ADR merges into.

**Change class**: `MAJOR` — two fields and two value sets are removed, and `checks` changes item shape. Constitution: "`MAJOR` for any breaking change to a type signature, field name, field presence, or schema structure."

**Justification**: `checkedBy` is removed outright under D2 and `checks` items gain a required member, so a document valid under 0.44.0 can fail under this change. For CHANGELOG placement, not a version bump.

---

## Consequences

- A rule checked two ways is recorded as two checks, each naming its own verifier, and the human half can say which cases it covers.
- A model judging a statement has a value — `generative` — where previously it could only be filed as `manual`.
- Every authored document carrying `checkedBy` fails validation at this version. The 8 `assisted` entries cannot be migrated mechanically, by design.
- ADR-118 D7's adopted value set and D8's `checkedBy` decision are superseded here. 118's References claim about `refs` is deleted under D5; its departures — `may` on `ObligationLevel`, `instead` on `GuidelineEntry` — are re-checked against 0.25.1 and stand: DSDS still carries four levels and still has no counterpart for a prose remedy, `replacedBy` being a field of a deprecation status rather than a guideline remedy.
- DSDS's section requirements are unchanged, so the scope limit in 118 D7 holds: a `guidelines.yaml` item is a DSDS item, the document is not a DSDS document, and an exporter supplies `kind: guidelines` and `for: all` per concern. Nothing in this ADR writes that exporter.
- The version pin stays, and the next DSDS release that touches an adopted surface needs an ADR. Nothing watches for that release.

---

## References

- **Design System Documentation Specification (DSDS) 0.25.1** — [designsystemdocspec.org/specification](https://designsystemdocspec.org/specification). Source of the check model adopted here: the `checks` member, the `kind` field and its `programmatic` / `discriminative` / `generative` / `manual` value set, DSDS-03 requiring `href` on a programmatic or discriminative check, and `note` on a manual check.
- **ADR-118** — the adoption this amends. D7 (the guideline entry shape), D8 (`checkedBy` and `checks` replacing `regenerationRisk`), and the References claim deleted under D5.
- **Issue #1161** — the report that DSDS had moved.
