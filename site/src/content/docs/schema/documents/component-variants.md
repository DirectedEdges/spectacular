---
title: "Component Variants"
description: "The variants.yaml file contract for a component — ComponentVariantsDocument"
---

A run with [`spec.splitConcerns`](/schema/settings/) writes `variants.yaml` as its own file. `ComponentVariantsDocument` is that file's type: it requires what the `variants` concern carries and permits nothing else — no `anatomy`, no `props`.

## Example

```yaml
default:
  layout: # nested layout array structure
    - root: # top node is always `root`
      - <element name>:
        - <element name>
      ...
  elements:
    <element name>: # every element gets an entry
      styles:
        width:
        layoutSizingHorizontal:
        backgroundColor:
        ... # style properties vary by element type
      content: # literal or $binding to a prop
      children: # reference to a slot property
      propConfigurations: # for nested instances
variants: # zero or more deltas from the default, applied in order
  - configurations:
      ... # key/value pairs, like disabled:true
    layout:
      ... # same schema as default, of a complete different tree
    elements:
      ... # same schema as default, for impacted elements only
```

Variants are a [sparse differential patch](/guides/variant-layering/): only the differences are stored. The default variant is the complete baseline — every element fully described, with styles, content and layout. Every entry in `variants` stores only what a [`configuration`](/schema/prop-configurations/) of prop(s) changes about the layout, styles and/or content. A component's resolved state is the default with every matching variant's deltas applied in declaration order, which resolves the same way every time.

## Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `metadata` | [`Metadata`](/schema/metadata/) | Yes | Must set `metadata.concern` to `variants` |
| `default` | [`Variant`](/schema/variants/#variant) | Yes | Default variant — the baseline appearance |
| `variants` | [`Variant[]`](/schema/variants/) | No | Layered variant overrides |
| `subcomponents` | `ComponentVariantsSubcomponent` map | No | Embedded child component definitions, sliced to this concern — see [Component](/schema/component/#concern-documents) |

## See Also

- [Component](/schema/component/#concern-documents) — the full `Component` shape and how it splits across concerns
- [Variants](/schema/variants/) — the `Variant` layering model this file's `default` and `variants` use
- [Component API](/schema/documents/component-api/) and [Component Examples](/schema/documents/component-examples/) — the other two files
- [Composition Variants](/schema/documents/composition-variants/) — the equivalent `variants.yaml` contract for a composition, which has no layering to hold
