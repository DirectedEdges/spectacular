---
title: "site dev"
description: "Run the workspace site and everything that feeds it, watching"
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Publishes once, then starts everything that reacts and keeps running until Ctrl-C:

```bash
specs site dev
```

| Child | Job |
|---|---|
| [`specs react --watch`](/cli/commands/react/#--watch) | Re-emits components when specs change — spawned when `react/` exists |
| [`specs webcomponents --watch`](/cli/commands/webcomponents/#--watch) | Same, for the Web Components tree |
| The workspace's own dev server | Serves, hot-reloads emitted output, and republishes generated pages when `config/`, `specs/`, or `assets/` change |

`fetch`, `generate`, and `render` stay yours to run; everything downstream of them follows. One interrupt stops all children.

:::note[Or run the whole workspace]
`dev` starts at `specs/` — you generate your specs yourself. [`specs run`](/cli/commands/run/) *(experimental)* starts at `data/` and serves the site as well, so a fresh fetch or a ticked checkbox flows all the way through without a second command. `dev` is unchanged and still the right choice when the site is what you're working on.
:::

While `dev` runs you never type [`site publish`](/cli/commands/site-publish/) — the server runs it for you.

Accepts `--config <path>` for a workspace whose `config/` is not in the current directory.

## Exit behavior

Runs until interrupted. A child that dies is reported and the rest keep running.

## See Also

- [`site init`](/cli/commands/site-init/) — scaffold the host first
- [`site publish`](/cli/commands/site-publish/) — the one-shot form
- [Technical Details](/site/technical-details/) — the mounts, the story route, and how the emitted trees are served
