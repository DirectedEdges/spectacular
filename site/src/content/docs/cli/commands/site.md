---
title: "site"
description: "The four commands that scaffold, run, publish and build the workspace site"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Scaffolds, generates, runs, and builds the workspace design-system site — one site for the whole system, not one per framework. [The Site section](/site/) covers what you get; these pages are the command reference. `specs site` survives as a deprecated alias for one release.

Free on every tier. The CLI never ships or installs the site's dependencies: `init` writes a `package.json` that declares them, and you run the one install in your own workspace.

| Command | What it does |
|---|---|
| [`site init`](/cli/commands/site-init/) | Scaffold the host, once |
| [`site dev`](/cli/commands/site-dev/) | Run everything, watching, until Ctrl-C |
| [`site publish`](/cli/commands/site-publish/) | Regenerate the content tree once — whole, or one concern |
| [`site build`](/cli/commands/site-build/) | Static output at `site/dist/` |

```bash
specs site init [--force] [--port <port>]   # scaffold the host, once
specs site dev                              # run everything, watching
specs site build                            # static output at site/dist/
specs site [publish] [concern]              # regenerate content, once
```

Every form accepts `--config <path>` for a workspace whose `config/` is not in the current directory.

`init`, `publish`, and `build` exit non-zero on refusal or error with the reason named. `dev` runs until interrupted; a child that dies is reported and the rest keep running.

## See Also

- [Site section](/site/) — what each generated page shows, customization, the override tree
- [Technical Details](/site/technical-details/) — the mounts, the story route, and how the emitted trees are served
- [`react`](/cli/commands/react/) / [`webcomponents`](/cli/commands/webcomponents/) — the transforms whose output the site shows
