---
// Scaffolded by `specs site init`. Yours after that — publish never touches
// it, and never prunes it: this is the one route publish does not own.
// Bare on purpose: no shell, no nav — the visual shoot measures what renders.
import StoryView from '../lib/storyRuntime';
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Story</title>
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
    <StoryView client:only="react" />
  </body>
</html>
