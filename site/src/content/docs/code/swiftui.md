---
title: "SwiftUI output"
description: How a spec's props, layout, styling, and content become a native SwiftUI view.
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

What [`specs swiftui`](/cli/commands/swiftui/) emits for one component, concept by concept. The spec is the same one the web targets read; only the spelling is Swift's.

## Props become the initializer

The component's API surfaces as a public memberwise initializer — the contract and the component are one artifact here, because Swift's type system carries what the web target's separate `contract.ts` carries.

| In the spec | In Swift |
|---|---|
| enum prop | a generated `enum … : String, CaseIterable` — raw values keep the spec's exact strings |
| boolean prop | `Bool` |
| number prop | `Double` |
| text prop | `String`, widened to `String?` when nullable |
| slot prop | a generic `@ViewBuilder` closure — SwiftUI's spelling of `ReactNode` |
| default value | the parameter's default — a caller writes only what differs |
| state-machine prop | absent, exactly as it is absent from the web contract |

```swift
public struct Badge<Content: View>: View {
    public init(
        appearance: BadgeAppearance = .basic,
        size: BadgeSize = .large,
        subtle: Bool = false,
        label: String? = nil,
        @ViewBuilder content: () -> Content
    )
}
```

A component with slots also gets a no-content initializer (`extension Badge where Content == EmptyView`), so filling nothing reads like a slotless call.

Enum values keep every spelling hazard intact: a value named `default` becomes ``case `default` ``, `20x20` becomes `_20x20`, `Very small` becomes `verySmall` — and each keeps its raw string exactly, so parity tooling compares the same values on every platform.

## Layout becomes stacks

The merged layout tree walks into `HStack`/`VStack`/`ZStack` by the spec's `layoutMode`, with `itemSpacing` as `spacing:`, `crossAxisAlignment` as `alignment:`, and `padding` as `EdgeInsets`. Elements map by anatomy type:

| Element type | Emits |
|---|---|
| `container` | a stack of its children |
| `text` | `Text`, bound to its prop or carrying its literal content |
| `glyph` | the icon's compiled `Path`, drawn from the generated registry and tinted by the spec's fill color |
| `instance` | the other view, called with the arguments its spec configures |
| `slot` | the stored content view, wrapped in the slot's own layout box |
| `rectangle` | a bare surface carrying its paint, radius, and border |

An element a variant's layout drops, or one gated by a visibility binding, wraps in `if` — the render condition the web target expresses as a CSS rule is a Swift condition here.

## The cascade becomes code

The web targets hand variant styling to a stylesheet and let the browser cascade resolve it. Swift has no cascade, so the transform spells it out: each style key a variant overrides becomes a private resolver, assignments ordered from fewest to most configuration conditions so the last match wins — the same answer the CSS specificity and source-order rules produce.

```swift
private var rootBackgroundColor: Color {
    var value = Tokens.colorAlertBasicBackground
    if subtle { value = Tokens.colorAlertBasicBackgroundSubtle }
    if appearance == .error { value = Tokens.colorAlertErrorBackground }
    if appearance == .error && subtle { value = Tokens.colorAlertErrorBackgroundSubtle }
    return value
}
```

This is the determinism claim made visible: the whole appearance-by-subtle matrix, derived from the spec, readable in one place.

A style key never varies? It inlines at the use site. A value the target cannot express applies nothing and warns — the transform never invents a value the spec does not carry.

## Tokens

Styling references tokens by name (`Tokens.colorAlertBasicBackground`); the definitions live in one generated `Tokens.swift` described on [the command page](/cli/commands/swiftui/#tokens-become-constants). Name derivation is shared with the CSS custom properties, so `--color-alert-basic-background` and `Tokens.colorAlertBasicBackground` are one name in two spellings.

## Examples pages

Each component gets a generated `…Examples.swift`: a Default row, then one row per variant-prop value with everything else at its defaults — the free tier's story set as a SwiftUI page. The explorer app indexes every page in the tree.

## See Also

- [swiftui](/cli/commands/swiftui/) — the command, setup, and what it writes
- [Scaffold](/code/scaffold/) and [Styles](/code/styles/) — the same concepts on the web targets
