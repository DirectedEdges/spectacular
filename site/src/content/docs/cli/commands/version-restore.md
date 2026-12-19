---
title: "version restore"
description: "Read a component's spec back at an older version"
---

Reads a component's spec back at an older version — resolved through the ledger to the release that shipped it, then read from that version folder.

```bash
specs version restore dsButton 0.3.0                 # concern files to stdout
specs version restore dsButton 0.3.0 --out ./tmp     # concern files into a directory
```

| Flag | Description |
|------|-------------|
| `--out <dir>` | Write the concern files into a directory instead of stdout |
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |

`restore` refuses to write into the live spec directory — it never overwrites your working specs.

Component arguments accept the spec folder name or the component title; versions accept `1.2.0` or `v1.2.0`. Versioning is free tier — no license key required.

## See Also

- [`version history`](/cli/commands/version-history/) — which versions exist to restore
- [Version History](/versioning/history/) — the folder layout it reads from
