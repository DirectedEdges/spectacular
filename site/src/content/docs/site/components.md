---
title: "Components"
description: "The card directory, the dependency Graph, Testing Status, and one page per component."
---

The Components section opens on a directory of cards — every component once,
not once per framework — and its left nav carries the section pages and the
component list.

## The directory

The section's home page. Each component gets a card rendering its own emitted
React default story, live: the real component, scaled down to fit, with its
title and a short line of metadata (story count, subcomponents, whether a
visual report covers it). Six cards to a row at full width, fewer as the
window narrows. Clicking one opens that component's page.

The cards are generated, so the directory is never out of step with the
catalogue: a component that gains a story or a subcomponent says so on its
next publish.

## Graph

The dependencies analysis, rendered. It opens on the catalogue — every
component in alphabetical columns, under pills that filter to roots, leaves,
isolated components, or names referenced but not specced here.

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
dependency documents.

## Testing Status

The React fidelity report — every component ranked against every other, from
the last `specs testing visual diff`. The page reads its report JSON live, so
a re-diff updates it on reload. It publishes once a report exists.

## A component's page

A row of tabs, each present when the workspace has produced what it shows:

| Tab | Shows | Present when |
|---|---|---|
| **Overview** | The interactive spec resolution — the rendered component, its anatomy, props, and styling panes, and its dependency diagram | The spec has a variants document |
| **Stories** | Every emitted React story, in the module's own order | The React tree holds stories for it |
| **Test Cases** | This component's variants diffed against its Figma exports (React) | The fidelity report covers this component |
| **Specs** | The authored documents themselves — api, variants, examples — read live | Always |

Guidelines and Supplemental appear inert, reserved for a later release.

The Test Cases tab shows one component's variants in full, where Testing
Status ranks every component against each other.

The emitted platform code itself — the React and Web Components story files —
stays valid CSF in the emitted trees (`react/`, `webcomponents/`), where any
Storybook of your own can read it; per-platform doc pages on this site return
in a later release.

## Subcomponents

A component with subcomponents (Alert with its Actions, say) nests them: each
subcomponent gets its own Overview page under the component's entry in the nav.

## Compositions

Compositions are their own section, not a tail on this one — see
[Compositions](/site/compositions/).
