---
title: "version report"
description: "Pre-release report and itemized changelog from the ledger"
---

Pre-release report and itemized changelog, built from ledger diffs accumulated since the last release. The same two files are also written into each version folder when the version is [cut](/cli/commands/version-cut/).

```bash
specs version report                     # since the previous library version, to stdout
specs version report --since 1.0.0 --out ./release-docs
```

| Flag | Description |
|------|-------------|
| `--since <version>` | Report library versions strictly after this one; defaults to the previous library version |
| `--out <dir>` | Write `report.md` and `changelog.md` into a directory instead of stdout |
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |
| `--rules <path>` | Override the built-in [severity rules](/versioning/change-classification/) with an external YAML file |

Versions accept `1.2.0` or `v1.2.0`. Versioning is free tier — no license key required.

## See Also

- [Reports & Changelogs](/versioning/reports/) — what the two files contain
- [`version cut`](/cli/commands/version-cut/) — writes the same pair into the version folder
