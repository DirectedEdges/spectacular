---
title: "version history"
description: "Every ledgered version of a component, with grades and reasons"
---

Layered listing: every ledgered version of a component, with grades, reasons, and any recorded overrides.

```bash
specs version history dsButton
specs version history dsButton 0.1.0..1.0.0    # inclusive range
```

| Flag | Description |
|------|-------------|
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |

Component arguments accept the spec folder name or the component title; versions accept `1.2.0` or `v1.2.0`. Versioning is free tier — no license key required.

## See Also

- [`version diff`](/cli/commands/version-diff/) — what changed between two of them
- [Version History](/versioning/history/) — where the ledger and version folders live
