---
title: "workspace.setup"
description: "Set up a Specs workspace from nothing, ending with your design system running in the browser"
---

The skill that takes a directory with nothing in it and leaves you looking at your own design system on a running site. It is the agent-driven equivalent of the whole of [Getting Started](/cli/getting-started/) — install, config, Figma sources, secrets, fetch, curation, code, and the site.

Installed by [`specs skills install`](/cli/commands/skills/) as `.claude/skills/specs-cli.workspace.setup/`, then invoked in Claude Code:

```
Follow the specs-cli.workspace.setup skill to set up a Spectacular workspace here.
```

## Prerequisites

- Node.js 20.19+ (Node 22 LTS recommended).
- [`specs-cli.primer`](/cli/commands/skills/) — what Specs is and the rules for reading its data. The skill reads it first if the session has not.
- A Figma file you can read, and a Figma access token. The skill walks you through the token if you do not have one.

Nothing else. It runs once per workspace, in an empty directory.

## What it does

| Step | What happens |
|---|---|
| Pre-flight | Confirms the directory, and recognises a previous setup or a pre-split config rather than writing over either |
| 1–2 | Confirms the CLI, scaffolds `config/` |
| 3 | Configures your Figma sources — the file key, and which pages to read |
| 4 | Secrets: writes `.env` with your Figma token |
| 5–6 | Fetches the Figma file, scans it for components |
| **7** | **Stop** — you pick which components to spec |
| 8 | Scaffolds the site host |
| 9 | Generates specs, then hands the rest to one command |
| **10** | **Stop** — you pick which improvement passes to run, now that you can see the site |
| 11 | Wrap-up |

By the end you have `config/`, a populated `.env`, generated specs, analysis reports, React and Web Components trees, icons and images resolved by name, states classified, and the site running in your browser.

## Your input

**Two stops, and they are the only two.** Which components to spec, and which improvement passes to run — the second after you can see your site working, so you are choosing with the result in front of you. Any combination, or none, is a normal answer.

Everything else has a correct default. The skill is explicit that a question it invents is friction, so it asks only what the procedure names.

## Doing it by hand instead

[Getting Started](/cli/getting-started/) is the same setup as a command-by-command walkthrough. The skill links back to it, and neither is behind the other — pick whichever suits how you work.

## Related

- [Getting Started](/cli/getting-started/) — the same path, run by you
- [`skills`](/cli/commands/skills/) — what `skills install` writes
- [`site init`](/cli/commands/site-init/) — the host the skill scaffolds at step 8
- [`component.author`](/cli/skills/component-author/) — what to run once the workspace exists
