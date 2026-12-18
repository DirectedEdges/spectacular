---
title: "component.author.textbox"
description: "Make a component that is meant to be a text field into one, adding the elements and roles it is missing"
---

:::caution[Not built yet]
This page describes a skill that does not exist. It is here so the shape is settled before it is written; nothing below can be run today. To annotate a text field by hand in the meantime, follow [the textbox role](/roles/textbox/).
:::

A skill that takes a component meant to be a text field and makes it one: it finds the box, finds or adds the value, works out where every other element in the box sits, and writes the spec.

Where [`component.author`](/cli/skills/component-author/) writes a new component from a request, this one finishes an existing component that is a field in appearance only — a box of styled text layers with no control in it.

## Prerequisites

- [`specs-cli.primer`](/cli/commands/skills/) — what Specs is and the rules for reading its data.
- [`specs-cli.authoring.primer`](/cli/skills/authoring-primer/) — the structural contract for writing a spec by hand.
- A component whose spec already exists. This skill revises one; it does not scaffold.

## Outline

- Reads `api.yaml` and `variants.yaml` only — never emitted code, because the component it is called on is usually one that does not generate cleanly yet.
- Finds **the box**: the element carrying the role, or the deepest container with a border, radius, background or padding that holds the field's text. Names the candidate and the reason when the role is absent or one level too high.
- Finds **the value**, or adds it. A box annotated as a field with no value layer is unfinished, and the skill writes the layer, the role and the binding rather than reporting the absence.
- Places every other element in the box by where it sits relative to the value, and reads how each pays for its space — a fixed width, hugging its content, or pinned and out of flow.
- Proposes the roles elements are missing for what they **are** — an operable affordance as `button`, a decorative glyph as `decoration` — never for where they go.
- Writes the spec, then reports what changed.

## What it will not do

- **Flatten a wrapper.** A grouping frame that carries a gap or a background is doing work. An empty one is noted, never removed by default.
- **Guess at a tree it cannot read.** Where an element has no sensible position, it says so and names the structure that would express what was drawn.
- **Read one library's conventions into another.** Every judgment comes from the declared shape — element type, styling, position — never from a layer's name.

## Your input

One gate. The skill shows the assembly as it stands and the changes it proposes, numbered, before it writes anything. Added elements and added roles are listed separately from moved ones, because they cost you different amounts to review.

## Scope

One component per run. A system's `password`, `searchbox` and `textarea` are the same assembly with a different emitted type, so the skill takes the concept as an argument rather than assuming `textbox`.

Selection controls are **not** in scope. A [checkbox](/roles/checkbox/), radio or switch is a visual proxy plus a hidden native input, which is a different assembly with its own rules.

## Related

- [textbox](/roles/textbox/) — the role this skill authors toward, and the authoring contract it applies
- [`component.author`](/cli/skills/component-author/) — writing a new component rather than finishing one
- [`authoring.primer`](/cli/skills/authoring-primer/) — its prerequisite
- [`validate`](/cli/commands/validate/) — the gate every written file passes
