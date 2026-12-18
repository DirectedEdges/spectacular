---
title: "site build"
description: "Publish, then build the static site with its data mounts copied in"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Publishes, then builds the static site to `site/dist/` with the data mounts — specs, assets, visual-testing state — copied in, so the output is self-contained. Where `dist/` goes afterward is the workspace owner's business.

```bash
specs site build
```

Accepts `--config <path>` for a workspace whose `config/` is not in the current directory.

## Exit behavior

Exits non-zero on refusal or error, with the reason named.

## See Also

- [`site publish`](/cli/commands/site-publish/) — the publish half, on its own
- [`site dev`](/cli/commands/site-dev/) — the watching form
- [Technical Details](/site/technical-details/) — what the mounts are and how they are served
