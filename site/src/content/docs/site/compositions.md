---
title: "Compositions"
description: "Whole screens, shown at the size they were drawn, with the anatomy that assembles them."
---

A composition is a screen rather than a component: a frame that assembles
components into a page. It has no prop surface to drive, so the site reads it
the way a reader does — as the tree it composes, at the size it was drawn.

## The directory

The section's home page, a directory of cards like the Components one, with
each card twice the size and at most three to a row. A composition's card
renders its own emitted React story, scaled to fit and anchored to the card's
top-left corner, so the card reads as a page thumbnail rather than a centred
specimen.

## A composition's page

The Overview tab is the composition, rendered. The stage carries the real
emitted React, and two toggles sit above it:

| Toggle | Does |
|---|---|
| **Spacing** | Hatches the padding and the gaps between children, down the composed tree — the same overlay a component's Overview draws, and it scales with the stage |
| **Scale** | Switches between fitting the composition to the page and rendering it at 100%. On by default, because a screen is wider than a page |

**Show code** sits below the stage and opens the emitted source underneath it
— the whole scaffold tree, not just the tag that mounts it, which for a
composition is the part worth reading.

The Specs tab carries the authored documents, as it does for a component.
Stories and Test Cases are deliberately absent: the Overview stage already
shows the one story a composition has, and the directory card shows it again.

## What a composition can reference

Anything the workspace holds — components, their subcomponents, and the images
and slot content its own registries declare. A reference to something the
workspace has not specced is reported by `specs validate` rather than rendered
as a gap, so an incomplete catalogue is visible before it reaches the page.
