---
title: "site init"
description: "Scaffold the workspace site host, once"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Writes the host, once:

```
site/
├── package.json          declares Astro, React, Lit (Node 20.19+); you run `npm install`
├── tsconfig.json
├── astro.config.mjs      port, data mounts, publish-on-change, lit alias
├── src/                  the layout, the shell, the story route
├── content/              seeded manifests so the host compiles before the first publish
├── public/index.json     the story index, seeded empty
└── content-overrides/    yours — no command ever writes here
```

Prints the install and next steps rather than running them. Refuses if `astro.config.mjs` already exists.

The CLI never ships or installs the site's dependencies: `init` writes a `package.json` that declares them, and you run the one install in your own workspace.

```bash
specs site init [--force] [--port <port>]
```

Accepts `--config <path>` for a workspace whose `config/` is not in the current directory.

## `--force`

Rewrite the host files deliberately — the upgrade path when a newer CLI ships newer templates (a stale host announces itself at every publish). Rewrites only what `init` owns; `content/` and `content-overrides/` are never touched.

## `--port <port>`

The dev-server port written into the scaffolded `astro.config.mjs`.

Normally you declare it instead, once, in [`conventions/site.yaml`](/site/customization/#host--where-this-workspace-serves):

```yaml
host:
  port: 6101
```

A declared port gives the workspace a localhost that stays put, and survives a `--force` rewrite. Without one, `init` keeps whatever port the existing scaffold already serves, falling back to `6006` for a fresh workspace. The flag overrides both, for that one run.

## Exit behavior

Exits non-zero on refusal or error, with the reason named.

## See Also

- [`site dev`](/cli/commands/site-dev/) — run everything, watching
- [`site publish`](/cli/commands/site-publish/) — regenerate content once
- [`site build`](/cli/commands/site-build/) — static output
- [Customization](/site/customization/) — what `conventions/site.yaml` declares
