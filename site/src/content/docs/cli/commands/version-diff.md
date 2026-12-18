---
title: "version diff"
description: "What changed for one component between two versions"
---

Jump comparison: what changed for one component between two versions.

```bash
specs version diff dsButton --from 0.1.0              # against the current working spec
specs version diff dsButton --from 0.1.0 --to 1.0.0   # between two ledgered versions
```

| Flag | Description |
|------|-------------|
| `--from <version>` | Base component version, from the ledger (required) |
| `--to <version>` | Target version; defaults to `current` — the live working spec |
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |
| `--rules <path>` | Override the built-in [severity rules](/versioning/change-classification/) with an external YAML file |

Output is the classified change list: every change with its path, old and new values, and grade.

Component arguments accept the spec folder name or the component title; versions accept `1.2.0` or `v1.2.0`. Versioning is free tier — no license key required.

## See Also

- [`version history`](/cli/commands/version-history/) — every ledgered version of a component
- [Change Classification](/versioning/change-classification/) — the rules behind every grade
