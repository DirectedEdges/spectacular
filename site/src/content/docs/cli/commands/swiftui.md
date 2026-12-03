---
title: "swiftui"
description: Emit the SwiftUI target — a Swift Package of views, design-token constants, example pages, and an explorer app.
---

<script>document.querySelector('#_top').insertAdjacentHTML('beforeend',' <span class="sl-badge experimental-badge">Experimental</span>')</script>

Emits the SwiftUI target: a native Swift view for every spec, the library's design tokens as compiled constants, an examples page per component, and an explorer app that browses them — into `swiftui/`, a Swift Package ready for `swift build`.

The third platform target, beside [`react`](/cli/commands/react/) and [`webcomponents`](/cli/commands/webcomponents/). The same specs drive all three; nothing is authored twice.

## Setup

The other targets need Node alone. This one also needs Apple's Swift toolchain, and nothing else:

| You want | You need |
|---|---|
| To emit the code | Nothing extra — emission is pure text |
| To compile it, and run the explorer as a Mac window | The Command Line Tools (`xcode-select --install`), or any Xcode |
| To run the explorer in the iPhone simulator | Full Xcode from the Mac App Store |

## Usage

```bash
specs swiftui [options]
```

No arguments. The target is the command. Then, from the workspace:

```bash
cd swiftui
swift build
```

A clean build is the target's verification — emitted Swift that does not compile is a defect, and the compiler reports it at the exact line.

## What it writes

```
swiftui/
├── Package.swift                   the manifest — written once, then yours
├── src/
│   ├── _Runtime.swift              shared helpers, one per tree
│   ├── tokens/
│   │   └── Tokens.swift            the library's design tokens as constants
│   ├── glyphs/
│   │   └── Glyphs.swift            the library's icons, compiled to Path code
│   └── components/
│       └── Badge/
│           ├── Badge.swift         the SwiftUI view
│           ├── BadgeExamples.swift its examples page
│           └── Indicator/
│               └── BadgeIndicator.swift   a subcomponent, nested as its spec is
└── explorer/
    ├── ExplorerApp.swift           the explorer shell
    └── Catalog.swift               the component index, derived from the tree
```

Every generated file opens with a `Generated. Do not edit` header and is overwritten on each run. `Package.swift` is the exception: seeded once, never touched again, so renames and platform floors you set there survive every run.

## The explorer

The explorer is this target's Storybook: a list of every component, each opening a page that renders its variants. It is generated with everything else — the demo is itself transform output.

```bash
swift run BadgeLibrarySwiftuiExplorer
```

opens it as a Mac window. (The binary is named after your tree — the run prints the exact command.) The same generated code runs in the iPhone simulator through Xcode once the iOS app target lands; today the window is macOS.

## Tokens become constants

The web targets emit CSS custom properties a browser resolves at runtime. Swift has no stylesheet, so the same definitions become compiled constants, aliases preserved as references:

```swift
public enum Tokens {
    public static let paletteNeutral_30 = Color(red: 0.1608, green: 0.1608, blue: 0.1608)
    public static let colorAlertBasicBackground: Color = paletteNeutral_30
    public static let spacePadding_0_5x: CGFloat = 8
    public static let bodyLarge: Font = .system(size: 19.68, weight: .regular)
}
```

Views reference `Tokens.colorAlertBasicBackground`, never a literal — the same name discipline the stylesheets keep. A token that cannot be resolved from the workspace's fetched data emits no constant, so a view referencing it fails its build loudly instead of rendering a guess.

## Options

The same surface as [`react`](/cli/commands/react/): `--components <keys...>`, `-o/--output`, `--config`, `--watch`, `--verbose`. A scoped `--components` run still regenerates the explorer's catalog from the whole tree.

## What is not here yet

Stated as gaps, not surprises:

- **An icon the glyph compiler cannot speak** (outside strokes, clipping, gradients) draws as a dashed placeholder box at the right size and color, and the run names it. Flat fill icons — the overwhelming majority of an icon set — compile to native `Path` code, tinted like any view.
- **Interaction states** (hover, press, disabled styling driven by a state machine) are not emitted; views render each configuration statically.
- **Themes** resolve at each collection's default mode; mode switching has no Swift surface yet.
- **Custom font families** fall back to the system font at the token's size and weight.

## See Also

- [react](/cli/commands/react/) and [webcomponents](/cli/commands/webcomponents/) — the peer targets
- [SwiftUI output](/code/swiftui/) — how spec concepts map to Swift, in detail
