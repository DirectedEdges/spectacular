---
title: "Components"
description: "Inventory, Testing Status, and one page per component with an Overview and a Visual Test Cases tab."
---

The Components section's left nav carries two section pages, then the component
list — each component once, not once per framework.

## Inventory

The dependencies analysis, rendered, and the section's home page. It opens on
the catalogue — every component in alphabetical columns, under pills that
filter to roots, leaves, isolated components, or names referenced but not
specced here.

Choosing one centres it. What that component holds sits on the left, what holds
it on the right, each wing grouped so the kinds of tie stay apart:

| Group | Holds |
|---|---|
| **Subcomponents** | The parts the component's own spec declares |
| **Nested Instances** | Components placed inside it, or admitted by one of its slots |
| **Composes** / **In compositions** | Composition membership, which is assembly rather than nesting |
| **In Figma slot defaults** | The fill a slot ships |
| **In ready made examples** | A usage documented under `instanceExamples` |

Clicking any neighbour re-centres the diagram on it, so a chain can be walked
one component at a time. It appears once `specs analyze` has written the
dependency documents; until then the section home is the plain component
directory.

## Testing Status

The React fidelity report — every component ranked against every other, from
the last `specs testing visual diff`. The page reads its report JSON live, so
a re-diff updates it on reload. It publishes once a report exists.

## A component's page

Two tabs for now:

| Tab | Shows | Present when |
|---|---|---|
| **Overview** | The interactive spec resolution — the rendered component, its anatomy, props, and styling panes, and its dependency diagram | The spec has a variants document |
| **Visual Test Cases** | This component's variants diffed against its Figma exports (React) | The fidelity report covers this component |

The Visual Test Cases tab shows one component's variants in full, where
Testing Status ranks every component against each other.

The emitted platform code itself — the React and Web Components story files —
stays valid CSF in the emitted trees (`react/`, `webcomponents/`), where any
Storybook of your own can read it; per-platform doc pages on this site return
in a later release.

## Subcomponents

A component with subcomponents (Alert with its Actions, say) nests them: each
subcomponent gets its own Overview page under the component's entry in the nav.

## Compositions

Compositions list after components in the left nav. A composition's page today
is its Visual Test Cases, published when the fidelity report covers it.
