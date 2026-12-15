---
// Scaffolded by `specs site init`. Yours after that — publish never touches it.
// The document shell every routed page shares: head, theme stylesheet, body.
// Page content arrives as one React island (shell + page) from src/islands/.
const { title = '{{WORKSPACE_NAME}}' } = Astro.props;
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title} · {{WORKSPACE_NAME}}</title>
    <link rel="stylesheet" href="/assets/cssvars/cssvars.css" />
    <style>
      html,
      body {
        margin: 0;
        padding: 0;
      }
    </style>
  </head>
  <body>
    <slot />
  </body>
</html>
