---
title: "version figmapremerge"
description: "Pre-merge impact report for a Figma branch, from just its URL"
---

Pre-merge impact report for a Figma branch, from just its URL: the command derives the main file from the branch, downloads both sides, generates specs from each, and grades the differences. No version history involved, so it works before anything is versioned. The process end to end is covered in [Figma premerge check](/versioning/figma-premerge/), and the report format in [Reports & Changelogs](/versioning/reports/).

```bash
specs version figmapremerge "https://www.figma.com/design/<mainKey>/branch/<branchKey>/..."
```

Keep the quotes — a copied Figma URL carries `&` characters, which an unquoted shell command splits into separate background jobs.

| Flag | Description |
|------|-------------|
| `--workspace <dir>` | Workspace directory — needs `config/` (and your `FIGMA_TOKEN` in the environment or `.env`), since the command fetches and generates |
| `--keep-data` | Keep everything in the run folder: the full `main/` and `branch/` trees and the fetched payloads. By default only the report, the change data, and the impacted components' specs survive |
| `--rules <path>` | Override the built-in [severity rules](/versioning/change-classification/) with an external YAML file |

When past runs already sit in `versions/diffs/`, the command asks first — keep them, or remove them, with the count and total size shown. Keeping is the default, and the only answer a non-interactive run is given; there is no flag.

The two sides fetch and generate in parallel, with phase-level progress — a loading state while fetching resolves to one ✓ when both sides are fetched, then the same for generating, then the report. Each run gets its own dated folder under `versions/diffs/` — `<YYYY-MM-DD>-<branch name>`, with a number appended for repeat runs (` 2`, ` 3`) so an earlier run someone may have shared is never overwritten. The report header carries the date, the two sides, and `settings.author` from the workspace config. The report is written to the folder, not printed; the folder is then trimmed to `report.md`, `diff.json`, and `branch/specs/` for just the changed components — unless `--keep-data` is set.

## See Also

- [Figma premerge check](/versioning/figma-premerge/) — the process end to end
- [Reports & Changelogs](/versioning/reports/) — the report format
- [skills](/cli/commands/skills/) — install the premerge orchestration skill
