---
title: "version"
description: "Spec workspace versioning: diffs, semver cuts, ledgers, reports, and changelogs."
---
Version the spec workspace — compare versions, classify changes as MAJOR/MINOR/PATCH, record history, and generate reports and changelogs. Concepts are covered in the [Versioning](/versioning/) section; these pages are the command reference.

```bash
specs version <subcommand> [options]
```

| Subcommand | Purpose |
|------------|---------|
| [`diff`](/cli/commands/version-diff/) | What changed for a component between two versions |
| [`history`](/cli/commands/version-history/) | Every ledgered version of a component |
| [`cut`](/cli/commands/version-cut/) | Classify workspace changes, write the new version |
| [`tag`](/cli/commands/version-tag/) | Create the git tag for a cut version |
| [`restore`](/cli/commands/version-restore/) | Read a component's spec back at an older version |
| [`figmapremerge`](/cli/commands/version-figmapremerge/) | Pre-merge report for a Figma branch, from its URL |
| [`report`](/cli/commands/version-report/) | Pre-release report + itemized changelog |

Shared conventions:

- **`--workspace <dir>`** — the workspace containing `specs/` and `versions/`; defaults to the current directory.
- **`--rules <path>`** — override the built-in [severity rules](/versioning/change-classification/) with an external YAML file (on every subcommand that classifies).
- Component arguments accept the spec folder name or the component title; versions accept `1.2.0` or `v1.2.0`.
- Versioning is free tier — no license key required.

## See Also

- [Versioning Overview](/versioning/) — concepts, workflow, and where files live
- [Change Classification](/versioning/change-classification/) — the rules behind every grade
- [skills](/cli/commands/skills/) — install the premerge and release orchestration skills
