---
title: "version tag"
description: "Create the annotated git tag for a cut version"
---

Creates the annotated library git tag `v<version>` for a cut version, with the per-component roll-up as the tag message — from the ledger's recorded data, so it works at cut time or any time after, without re-running [`cut`](/cli/commands/version-cut/). Never pushed; pushing the tag is always your call.

```bash
specs version tag           # tag the newest cut version
specs version tag 1.2.0     # tag an earlier cut version
```

| Flag | Description |
|------|-------------|
| `--workspace <dir>` | The workspace containing `specs/` and `versions/`; defaults to the current directory |

Versions accept `1.2.0` or `v1.2.0`. Versioning is free tier — no license key required.

## See Also

- [`version cut`](/cli/commands/version-cut/) — what makes a version taggable
- [Version History](/versioning/history/) — the ledger the message is built from
