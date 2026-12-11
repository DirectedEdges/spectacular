---
title: "Analysis"
description: "A report page per analysis that has one, built from the data your last analyze run wrote."
---

The section appears when your workspace has an analysis with a report page —
run `specs analyze` and its output lands in `specs/analysis/`; the next
`specs storybook publish` adds an **Analysis** section. No such analysis, no
section.

Three analyses have a report today:

| Page | Reads |
|---|---|
| **Props** | The prop API surface across the catalogue — a type census that doubles as a filter, a By name / By component pivot, and the places two components disagree about a name's type or its allowed values |
| **Styling** | The token inventory, pivoted by token and by component |
| **Dependencies** | Which components hold which — a catalogue of every component, and an egocentric diagram for whichever one you choose |

An analysis without a report page is not published. Its data still lands in
`specs/analysis/` and is still the durable record; it simply has no page until
its report is built, rather than appearing in the sidebar as a YAML dump under
an empty Report tab.

Each report's data is baked into its page when you publish, so the page fetches
nothing and shows exactly what the last `specs analyze` wrote. Re-run the
analysis and re-publish to refresh it. The files under `specs/analysis/` stay
the durable record: diffable, readable in CI, greppable without a browser.

## Dependencies

The Dependencies report opens on the catalogue — every component in four
alphabetical columns, under pills that filter to roots, leaves, isolated
components, or names referenced but not specced here.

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
one component at a time. Every arrow points at the component being depended
upon, in both directions.
