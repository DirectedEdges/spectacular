---
title: "version cut"
description: "Classify every change in the workspace and write the new version"
---

Cuts the next version: compares the workspace against its last recorded version, grades every change, appends ledger entries, and writes the new version folder — `versions/<libraryVersion>/` with the full `specs/` tree plus that version's `report.md` and `changelog.md`, then refreshes `versions/latest/` (which also carries `assets/`). See [Version History](/versioning/history/) for the layout.

```bash
specs version cut
specs version cut --force-minor "visual break: brand background sweep"
```

| Flag | Description |
|------|-------------|
| `--force-major <reason>` / `--force-minor <reason>` / `--force-patch <reason>` | Override the computed class; mutually exclusive, reason required and recorded in the ledger |
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |
| `--rules <path>` | Override the built-in [severity rules](/versioning/change-classification/) with an external YAML file |

## Behavior worth knowing

- The **first cut** on an unversioned workspace initializes every component and the library at 0.1.0 as a baseline.
- An **untracked likely rename** (title changed, Figma node matches an existing ledger) stops the cut with nothing written — record the rename in [`renames.yaml`](/versioning/identity/) and re-run.
- An **asset removed while specs still reference it** also stops the cut — a broken reference is a defect, not a version. A `--force-*` flag proceeds anyway, downgrading these stops to recorded warnings.
- Components with no changes never move, even under `--force-*`.

## Compositions

Compositions are tracked, and **every change to one is patch-class** for the library — added, removed, or edited.

A composition declares no contract, so there is nothing a consumer can depend on and nothing for a rule like *a removed prop is breaking* to grade. Rather than invent a second severity vocabulary, every composition change is recorded at patch impact, so the report and the version roll-up always agree and you never see an entry marked breaking that moved the version by a patch.

Compositions carry **no version of their own**. The cut report names what moved — `added`, `removed`, `changed` — with no version transition, because a thing with no contract has no semver to carry.

## See Also

- [`version tag`](/cli/commands/version-tag/) — the git tag for a cut version
- [`version report`](/cli/commands/version-report/) — the pre-release report and changelog
- [Change Classification](/versioning/change-classification/) — the rules behind every grade
