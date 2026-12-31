# Changelog

All notable changes to `@directededges/specs-cli` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.44.0] - Unreleased

### Added

- **The guidelines analysis reports `byCheckKind`**, counting checks rather than rules, so a catalogue says how much of its checking is code, how much is a model, and how much is a person reading.

### Changed

- **`specs validate` requires a `kind` on every check** in `supplemental.yaml` and `guidelines.yaml`, and rejects the removed `checkedBy`. A tool that flags cases and a person who judges them are two checks now, and the authoring templates and the component-author skill instruct both (ADR-136).
- The supplemental analysis's `verified` block counts `programmatic`, `discriminative`, `generative` and `manual` checks, with `unstated` still counting entries that name none. `unverifiable` in the guidelines analysis now means a rule naming no check.

### Removed


## [0.43.0] - 2026-12-18

**Your workspace UI is a generated site you run with `specs site`**, carrying Home, Foundations and per-component pages, a theme panel that dresses every example in the mode you pick, and a static build at `site/dist/` you can host anywhere. **A text field now emits as the design drew it** — the annotated box keeps its border, padding and row, and the native control is drawn at the value element inside it, so a leading glyph, an affordance or a label above the value renders where it was positioned. **Every page reaches a keyboard and a screen reader**, with announced tables, focusable anatomy trees, a skip link past the navigation rail, and contrast floors cleared.

### Added

- **A theme panel in the site's left nav sets the mode of every example.** The swatch-book icon opens it, with one control per variable collection carrying more than one mode — segmented where the options fit the column, a dropdown where they do not. The selection dresses the component and composition stages and the directory cards, lasts the browser session, and starts each session at every collection's default. No configuration: the controls come from the collections themselves, and a `modes.collections` list from an earlier release is no longer read.
- **`stage.surfaceColor` in `conventions/site.yaml` paints the stages with the library's own surface**, behind their dot grid. It names a variable rather than a colour, so the surface follows whichever mode the reader picked; a name the generated stylesheet does not declare is ignored with a warning naming both spellings.
- **`stage.darkMode` puts a light/dark button on the stage**, flipping the collection it names between its default and its dark mode. It and the theme panel drive one selection, so either moves the other.
- **A component or composition's stage controls are an icon bar at its bottom right** — dark mode, spacing, code — each naming itself on hover, each showing the same blue for on that a selected value takes in the props panel.
- Component pages carry a Show code viewer on the stage: the JSX for the configuration the props panel is driving, slot-filled content included, highlighted by Shiki in the VS Code dark theme.
- The Foundations landing page's Props, Tokens and Slots cards show the names occurring most often in each, as pills, instead of a count.
- **Emitted code reports the props a collapsing control leaves with nothing to govern.** Where a `textbox` consumes its subtree, a prop bound only by an element inside it stays on the contract while setting it has no effect; those props are now named alongside the elements that were dropped.

### Changed

- **The site's install is around 27 MB smaller, and it no longer typechecks the platform trees.** The scaffolded `tsconfig.json` covers the site's own source and stops there, so `@storybook/react` — and the `storybook` package and `@testing-library` it brought with it — are gone from the site's devDependencies. The emitted trees declare their own devDependencies and carry their own `tsconfig.json`, so they are typechecked after an install inside the tree. Existing workspaces pick this up with `specs site init --force`.
- **A composed instance's children-layout styles reach its content.** A gap, wrap, cross-axis alignment or justification declared on an instance now emits against the target component's own slot wrapper — the box the content actually lands in — rather than the instance root, which holds that wrapper and nothing else. A wrapping card grid gets its gutters and a bottom-aligned header row aligns, where both previously emitted CSS that governed one box and did nothing.
- **`specs site build` survives whatever sits in a mounted directory.** The static copy no longer walks symlinks or carries `node_modules`, so a self-referential link under `testing/visual/` stops aborting the build with "too many levels of symbolic links."
- **One owner per workspace.** `specs run` and `specs site dev` record themselves in a workspace pidfile and refuse to start while another is alive, naming it; the site's port is checked before anything starts; and the dev server and its watchers share one fate — either dying ends both. A narrow emit command (`react`, `webcomponents`, `site publish`) run under a live owner still runs, with one warning naming the owner and the habit that avoids racing it.
- **A slot element establishes its own positioning context** in the emitted stylesheet, so absolutely positioned slot content anchors to the slot the way Figma anchors an absolute child to its parent frame.
- The workspace UI is a generated Astro site at `site/`, replacing the Storybook host at `storybook/`. `specs site` (init/publish/dev/build) is the command — the `specs storybook` alias that carried the rename has been removed. `conventions/site.yaml` replaces `storybook.yaml`, and a workspace still carrying the old spelling is refused with an error naming the rename rather than having the file read as a platform declaration named `storybook`. The site carries a Home page, Foundations (Color, Typography, Icons, Images, Tokens, Props), and Components (Inventory, Testing Status, per-component Overview and Visual Test Cases pages), plus `specs site build` for a self-contained static build at `site/dist/`. The visual shoot drives the site's `/story/` route with JSON-encoded args, so overlay values carrying `:` `;` `,` now shoot instead of deferring, and workspace data directories are served per request, so a visual report created under a running server appears without a restart.

- **A `textbox` keeps the box it was annotated on, and the native control is drawn at the `#value` element inside it.** The field's border, radius, padding, row and gap stay where the design put them, and a leading glyph, affordance, focus ring, slot or label above the value renders in the box that positioned it. A control with no `#value` element still replaces its element outright.
- **A wrapping frame's uniform spacing becomes a spacing prop.** Where both axes of a two-axis gap carry the same value, the component's own prop states the spacing instead of a style override competing with it. Axes that differ promote nothing.
- **A promoted element keeps its axis sizing.** How an instance sizes inside its parent stays in the element's styles even when a value map read it into a prop, and the emitters translate it with the parent direction.
- **An instance example's declared size reaches its story.** The Default story's canvas takes the shown example's own width and height over the fallback, and every other example story carries the size the Examples frame drew it at.
- **The host that mounts Lit templates in emitted stories lands in the tree**, at `src/lib/LitHost.ts`, instead of a directory beside the emitted package. The Lit package taken from `src/components/` still carries no React, and a run that emits no component writes no host.

### Fixed

- **The site's pages carry their meaning to a keyboard and a screen reader**, with report tables announcing their columns and sort state, the component Overview's anatomy tree and pane divider taking focus, a skip link past the navigation rail, and the palette, annotation markers and logo clearing their contrast floor. The skip link and the logo live in the scaffolded shell, so an existing workspace picks them up with `specs site init --force`.
- **A composed instance a variant reveals keeps its own layout.** The reveal rule restores the display the target component declares on its own root, read from that component's spec, instead of assuming `block` — an instance whose root is a flex row stacked its children wherever a variant brought it into view, because the host's rule outranks the target's own by a doubled class and the variant's qualifiers.
- **A glyph with no name paints nothing.** Its mask falls back to a transparent image rather than `none`, which means *do not mask* and revealed the full `currentColor` box; an empty icon name now resolves to no icon rather than to an asset URL with an empty slug.
- **A glyph lifted into a control renders as an icon**, carrying the variable the stylesheet masks against and folding the per-variant swaps that override its content, rather than emitting the icon's name as text in an unmasked box.
- **A lifted part keeps the side of the control it was drawn on**, so a trailing glyph emits after the input instead of ahead of it.
- **A lifted description and error message are emitted**, so the control's `aria-describedby` names elements that exist in the shadow tree.
- **Image references in composition specs resolve to served asset URLs**, the same way component image references always have — an image instance inside a composition scaffold loads its registry asset instead of carrying the raw spec pointer.
- **A variant that clears a stroke validates.** `strokeIncludedInLayout` accepts the removed-by-this-variant form every other stroke property already took.

## [0.42.0] - 2026-12-14

**Every component's Storybook folder opens with an interactive Overview page** — the rendered component driven by its props, its anatomy tree, per-element styling, and its dependency diagram — and a new Dependencies catalogue lists the whole library, filterable and centred on any component you pick. **A component now survives the trip to Figma and back whole.** Six cards sharing layer names keep all six interiors, content nested inside a slot comes back rather than going missing, cached colours stay their own colour, and a theme an element pins carries its own values through a fetch. **A text-heavy component renders in seconds rather than minutes**, so components that previously could not be rendered at all now complete in under three.

### Specs from Figma

- **Fixed**: **A token duplicated by name keeps its resolved value in the foundations analysis.** When a library holds twin variables under one path and only one resolves, the resolving twin's value wins instead of whichever was read first.
- **Fixed**: **`specs scan` reports component names used by more than one component.** A spec names a target by `instanceOf`, which is the component's name formatted, so two components sharing a name collapse to one key and a render resolves it to whichever the manifest holds. Scan is the one place the whole component list is in hand; capture sees a single instance's main component and cannot know a second claims its name.
- **Fixed**: **A style's publishing key reaches the generator, so a spec names a style the same way whichever runtime read it.** The key was already in hand when foundations were loaded but was never recorded on the style, leaving `specs generate` to fall back to a node id that resolves only in the file it came from.
- **Fixed**: **Every spec `specs generate` writes carries its styling and themes documents**, alongside api, variants and examples — the same five files a workspace spec folder holds, whether the run came from a Figma file or from a bridge capture.
- **Added**: **A spec records whether a stacking container's stroke occupies layout space**, on the component, frame and slot types, wherever the frame stacks and carries a visible stroke (ADR-134).
- **Added**: **A collapsed primitive root records the layout its wrapper declared**, so sizing, padding and arrangement the element's own type cannot hold survive the collapse (ADR-129).
- **Changed**: **The `conventions.primitives` table decides whether a promoted element can be restored**, replacing the flag a spec used to carry. A promotion that consumes nothing records nothing (ADR-132).
- **Changed**: **A primitives entry declaring `match` claims only the layers it names**, and capture warns — naming the layer and the entry — when that exclusion left resolving rules unused (ADR-133).
- **Fixed**: **Every layer in a component's own space gets its own anatomy entry, including siblings sharing a layer name.** Six cards each contributing an `Image` now record six, where five were lost at capture. A component with repeated sibling names gains entries on its next generate.
- **Fixed**: **A slot inside a second instance of a component already crossed is detected**, so composed content beneath nested layout — a screen built from nested layout primitives — no longer goes missing.
- **Fixed**: **A theme an element pins survives a `specs fetch` over the REST path**, so a component selecting a dark mode carries its dark values rather than its light ones.
- **Fixed**: **A shape carrying a fill of its own keeps that colour** in a library declaring its glyphs are coloured by strokes; only a glyph or a fill-less element reads from strokes (ADR-131).
- **Fixed**: **An aspect ratio is recorded in lowest terms**, so a square lock reads `1:1` whichever size it was taken at and the same ratio no longer returns under new numbers each round trip.
- **Fixed**: **A filled default slot is recorded as slot content when the anatomy walk does not claim it**, so an instance's fill can no longer fall between the two walks unreported.
- **Fixed**: **A conditional `visible` is decided from the element's own reference**, so variants evaluated concurrently no longer emit a conditional naming another element's content prop.
- **Fixed**: **A component with one unreadable layer still resolves its other image fills**, rather than abandoning the search and leaving the image registry empty.
- **Fixed**: **A promotion decided only by authored order says so**, where two entries resolve the same number of rules against a layer and which one wins says nothing about it.

### Figma from Specs

- **Added**: **An author pins an element to render as its component instance** with `render: instance`, overriding the primitives table and any capture record (ADR-132).
- **Added**: **A stroke is written back occupying layout space where the spec says so**, applied after the layout mode and skipped on a frame that does not stack (ADR-134).
- **Changed**: **The `conventions.primitives` table states whether a composed instance renders back as a primitive**, its entry naming the layer kind and supplying values, with the capture record as the value cache for what the table cannot reverse (ADR-132).
- **Fixed**: **A text-heavy component renders in seconds rather than minutes.** A font loads once per plugin session instead of once per text write — a five-variant text input went from 204 seconds to 2.6, and three components that could not render at all now complete in under three seconds.
- **Fixed**: **A paint bound to a token carries the token's cached colour rather than black**, so a round trip no longer replaces every cached colour with black and a file that cannot bind the variable still paints the right colour.
- **Fixed**: **A slot reached through an instance is filled in place**, so a nested slot's subtree and the image fills on its layers survive into the re-capture.
- **Fixed**: **A single-variant component is built onto the render's target page**, so a subcomponent's parts and the component itself land together and capture still finds them.
- **Fixed**: **Every place a layout names an element gets its own node**, so six product cards sharing `image` and `content` layer names round-trip with all six interiors intact.
- **Fixed**: **A demoted layer keeps the record of how it diverges from the style it names**, so a struck-through price inside slot content stays struck through.
- **Fixed**: **A refused sizing or text setter names the layer, its layout mode, and its parent's** — one warning per failing layer, where identical failures used to collapse into one.

### React and Web Components

- **Changed**: **A stroke emits as a border when the spec says it occupies layout space**, and as an outline with a negative offset when it does not, read from `strokeIncludedInLayout` per element so one mechanism holds across every variant (ADR-134). A per-side weight stays a border, since an outline carries one width.
- **Changed**: **A variant that turns its parent from a column into a row re-states what its children's sizing means**, since the same `layoutSizingHorizontal: FILL` is a cross-axis fill in a column and a main-axis fill in a row.
  - Cross-axis FILL now cancels a dimension the element's own default rule states, because the stretch that does the filling loses to a stated size.
- **Fixed**: **An element the spec declares `visible: false` stays hidden when a variant's layout lists it.** Appearing in a variant layout is not a claim that the element is visible, so an element carrying text for something other than the eye — an accessible name is the common case — no longer has that text painted into the component. A variant that restates `visible: true` still reveals it.
- **Fixed**: **A composed instance that declares its own size keeps it when its parent hugs.** HUG on an instance means the component's natural size, so the parent now says nothing about an axis the target's own root pins — a glyph-painting element has no DOM content for `fit-content` to measure, and the parent's doubled class outranks the target's own rule.
- **Fixed**: **Checkbox and switch role components render their variants correctly in React**, with each state—hover, pressed, error, disabled, selected—displaying distinctly; hidden controls stay hidden and disabled cursor affordance matches.

### Analysis

- **Added**: **Color styles in the foundations analysis resolve to their hex value**, sampled from a node using the style — the same answer variables already carried. Gradients and multi-paint stacks still state no single value.
- **Added**: **`specs analyze dependencies` now reports what each node is** — component, composition, subcomponent, or external to the library — with the declaring parent for subcomponents and an origin (slot fill or documented usage) on example edges.
  - Dependencies declared inside a subcomponent's anatomy now belong to that subcomponent — a badge placed in a card's reviews block shows as the reviews depending on the badge, while the card itself only records composing its reviews block.

### Storybook

- **Added**: **Every component's Storybook folder opens with an interactive Overview page** — the rendered component driven by its props, the anatomy tree for the current variant, per-element styling with layered overrides, and its dependency diagram linking to neighbouring components.
- **Added**: **Storybook's Dependencies page opens as a four-column catalogue of every component**, filterable by All, Roots, Leaves, Isolated, or External, with each row opening an egocentric diagram centred on that component.
- **Changed**: **Report pages in the published Storybook draw their shared pieces from one source written once at publish** — dependency diagram, report table, chips and pills, color and text styles — with filter chips and tab pills now sharing one style.
- **Removed**: **Unbuilt analyses no longer appear in Storybook's sidebar as raw YAML under an empty Report tab.** They return once each gets a designed report page; Dependencies, Props, and Styling remain.

### Testing

- **Added**: **The fidelity report lists every spec scored against something other than the workspace default**, with the bar it was held to and the note that bought it, beneath the table. A raised bar carrying no note reads as "no note" rather than passing silently.
- **Fixed**: **A variant is no longer deferred over a value its story already renders.** Content resets that restate the resolved story's own arguments are dropped before the args URL is built, so a value carrying one of that URL's separators costs nothing.

### Skills and Rules

- **Changed**: **The authoring rules state how a collapsed primitive root carries its styles** — a `slot` root takes the whole container surface, a `text` or `glyph` root neither container layout nor a painted one, and a `text` root sizes `HUG` or `FILL` on both axes where a `glyph` root may be fixed. What the wrapper declared and the element's type cannot hold is the generator's to record, never an author's to write.
- **Fixed**: **The authoring skills raise the `slots.default` convention where default slot content is wanted.** Workspace setup offers naming the prop the library composes through as a sixth improvement pass, and the component author skill checks the convention before writing `defaultSlot: true` — the convention ships commented out while `defaultSlotContent` ships on, so a component could validate clean and emit no default content.



## [0.41.0] - 2026-12-02

- **The published Storybook reports on your system's styling and props** — sortable pivots over every token and prop with search, filters, and expandable detail rows, baked in at publish time, replacing raw data dumps.
- **The authoring rules now speak in obligations** — RFC 2119 levels with explicit replacements, examples, and reading lists — and `specs author start` scaffolds templates that carry no live data, so a round begins from something that validates.
- **Authored work is protected from the pipeline** — `specs generate` refuses to overwrite a spec you wrote unless explicitly told to, and a watch chain can never pass that flag.

### Specs from Figma

- **Added**: `glyphs.colorProperty` declares whether a library's icons carry colour on a fill or a stroke, and generation reads glyph colour from the property it names. Declaring it re-keys the icon cache, so the next run refetches that source's icons once.
- **Added**: `icons.setup` detects which paint property a library's icons carry their colour on and writes `colorProperty` with the membership form.
- **Changed**: A layered fill or stroke is recorded as a bottom-first stack of colors or gradients instead of collapsing to one value.
- **Changed**: A text layer that diverges from its typography style in one member keeps the token and records only the diverging members.
- **Changed**: `specs generate` refuses to overwrite authored specs — any spec without `metadata.source`. Replacing them requires an explicit `--overwrite`, which the `specs run` pipeline can never pass.

### Figma from Specs

- **Added**: A render writes its warnings to `.posture/render-warnings.log` in the workspace it ran from, named in the command's outcome.
- **Changed**: A render colours glyphs on the paint property `glyphs.colorProperty` names, and an element sized from its parent's edges keeps its dimension token.

### React and Web Components

- **Changed**: Storybook controls for open string props are text fields; only a prop declaring `enum` gets a select. A slot's plain text fill emits as the bare string a consumer would write.

### Analysis

- **Added**: `specs analyze styling` records each token reference's declared type — color, dimension, typography, shadow, colorStack, and the rest — on every analysis row.
- **Added**: `specs analyze props` counts a closed string as `enum` in the type census and writes each component's declared types into `props.yaml` (`propTypes`).
- **Changed**: `specs analyze` fails before writing any report when a source declares `variables` or `styles` but its fetched `<alias>.<kind>.json` is absent, naming each missing file and directing the reader to `specs fetch`.

### Storybook

- **Added**: The published Styling page is a report — sortable By token / By property / By component pivots with search, filter pills per token type, and expandable rows showing where each token lands. Dimension tokens split into space, size, and shape facets.
- **Added**: The published Props page is a report — a type census that doubles as a filter bar, By name / By component pivots with expandable rows for type and enum disagreements, and a slots table.

### Authoring

- **Added**: `specs author start` writes templates with no live data — metadata plus a commented guide — so validate reports only the required nodes still unwritten.

### Skills and Rules

- **Added**: The authoring rules speak RFC 2119 — `must`, `must-not`, `should`, `should-not`, `may` — with three new fields: `instead` (the replacement), `example` (an illustration), and `reads` (the artifacts to consult).
- **Added**: `rules/props.yaml` gains four rulings:
  - `stateProps` declares active states illegal while `disabled`, through `invalidPropCombinations`.
  - `codeOnly` is a three-way table — a control Figma can express is an ordinary prop, one only code can express is code-only, and only what no prop surface carries goes supplemental.
  - `enum` keeps a named step's name in a letter scale (`[XS, S, M, L, Lead]`).
  - State-settability defers to the `states` convention.
- **Added**: `rules/anatomy.yaml` and the slots reference settle the primitive-or-instance boundary:
  - Hand-authored `promotedPrimitive` blocks are ruled out; authored elements declare `instanceOf` and render as instances.
  - `primitiveOrInstance` is a four-row decision table — own internals stay primitive, composed content promotes to a mapped component, a pending target means author the primitive and report the gap, and a slot's `contentStyles` keeps its fill primitive.
  - The slots reference states the slot-only component shape — the root is the slot, and a container root is earned by a sibling element.
- **Added**: `rules/styles.yaml`, `rules/variants.yaml`, and `rules/examples.yaml` gain rulings:
  - `tokens` orders the token cascade — which artifact answers which question, from the per-type foundations reports down to the raw caches — and states that a zero in the foundations index means unseen, not absent.
  - `cornerRadius` has its own rule, apart from `padding`/`strokeWeight` — the corner and side vocabularies are different key sets.
  - `variantBudget` multiplies out the Figma variant cross product before deltas are written; a product over 100 stops for approval.
  - A resized instance example carries its own box styles — `layoutSizingHorizontal: FIXED` with a raw-px width (ADR-124).
- **Added**: `component.author` gains judgment steps:
  - The bindings read runs at element scope — a key scoped to element types that exclude the carrying element is skipped silently there.
  - Pattern-reading starts at the analysis reports, opening an individual sibling only when a specific question warrants it.
  - A named concept that resolves to nothing becomes a question in the report, never an invented literal.
  - The revision round is defined — what a reply re-enters, what re-points a story at a hand-authored platform file, and when another render is needed.
- **Added**: The primer requires a declaration to be cited entire — a binding's `notes`, a rule's `note`, a schema description.

### Roles

- **Changed**: Roles are proposed from your specs with no Figma connection, classifying each component's own control before its parts; the plugin is needed only to write the approved annotations back.

### Testing

- **Added**: Workspace setup offers visual testing as a fifth pass, driven by an installed skill — scaffold, Figma baselines, screenshots, scoring, and the report page — with baseline capture scoped before it spends Figma quota.
- **Changed**: A visual-testing report page that cannot read its data says so — at the scaffold, at the publishing diff, and at the host's boot. The fix is a Storybook restart.

### Validation

- **Added**: A promotion entry whose target has no spec folder still has its rows checked; the warning says the rows could not be checked against a declared prop surface.
- **Removed**: `specs validate` no longer reports platform style support — the advisory block and its `platformGaps` JSON field are gone. What a platform does with a key lives in the schema package's bindings.


## [0.40.0] - 2026-11-23

**The bridge now answers only you.** Connections come solely from your own machine, and the command line and the Figma plugin prove themselves with a pairing token the first time they connect — so nothing on your network, and no website you visit, can read or change your Figma file through the bridge. Pairing is a one-time paste per computer; everything else works exactly as before.

### Security

- **The bridge accepts connections from this machine only** — both ports bind the loopback interface, and the HTTP API additionally refuses requests from web pages, non-local Host headers, and non-JSON POST bodies.

- **The bridge requires a pairing token** — created at `~/.specs/bridge-token` on first start and printed by `bridge start` and `bridge status`; the CLI presents it automatically, and the plugin asks for it once per machine in its Bridge pane. Delete the file and restart the bridge to rotate it.

Reported privately by giuskywalkerxyz — thank you.


## [0.39.0] - 2026-11-23

### Added

- **`specs skills install` writes `specs-cli.component.compile`**, which renders a validated spec once, names the surfaces to observe, and sorts the render's warnings into spec defects, platform limits, and expected noise.

### Changed

- **The authoring skills stage their reading by concern file** — an api, a variants and an examples pack, where there were a "contract" and a "styling" pack. Each loads immediately before the file it serves.

- **Five references replace two**, one per mechanism: props, slots, subcomponents, layout, and styles. Props and subcomponents are new.

- **The layout rules and the style property map cover `GRID`**, with its templated axis and adaptive track counts.

- **A rules file governs wherever it and a reference overlap**, and both cite the installed schema rather than the docs site's generated pages, which track a different version.

### Removed

- **Delete `references/slots-layout.md` from the authoring primer after upgrading.** Install writes by name and removes nothing, so the file it replaced stays until you remove it.

### Dependency updates

- **A hidden element keeps a size it declares for itself.** Via `@directededges/specs-from-figma` 0.41.0, sizing is read from the default variant and consulted per axis: FILL or HUG drops the measured size, FIXED or no declaration keeps it.

- **A slot fill holding an instance whose own slot is filled records that inner fill.** Via the same release, every level of a chain through nested instances is recorded, and two variants whose fills differ only inside a nested instance each get their own entry.

- **The CSS and Web Components binding tables name the `theme` reference form.** Via `@directededges/specs-schema` 0.41.1, all four platform binding tables cover it.


## [0.38.0] - 2026-11-20

This release makes `specs validate` the authority on whether a spec conforms, and opens an authoring round in one command.

- **`specs validate` now checks the specification's own rule catalogue**, reports each failure by rule identifier, and extends its reach to the authored documents, the promotion table, and the style properties a platform cannot deliver.
- **`specs author start <key>` scaffolds a component folder and prints the startup digest**, so a round begins from something that already validates.
- **`specs analyze foundations` writes one file per token type**, leaving `foundations.yaml` as an index.

### Breaking

- **`instanceExamples` carries its examples under `items`** (ADR-125): regenerate an authored spec, or move its entries under `items`.

- **The cssvars stylesheet's theme override blocks are no longer anchored to `:root`.** A block is now `[data-<group>="<theme>"]`, so the attribute scopes whatever element carries it — the document for a whole-page switch, or one subtree for an element that selects a theme (ADR-123). A page that stamped the attribute on `:root` is unaffected; a consumer whose own CSS relied on the `:root` specificity may not be. A subscribed collection still emits no block, because its per-mode values are not in the workspace's data, and the run now names those collections instead of skipping them silently.

- **Two installed skills move under the `version` namespace they orchestrate**: `specs-cli.premerge` becomes `specs-cli.version.figmapremerge`, and `specs-cli.release` becomes `specs-cli.version.release`. Install writes by name and removes nothing, so delete the two old directories after upgrading.

### Added

- **`specs validate` checks the specification's semantic rule catalogue**, reporting each failure by rule identifier (e.g. `[DSPEC-29]`) alongside the schema and reference findings — on spec folders and on the authored documents beside them.

- **`specs bridge status` reports which page each connected plugin is on**, by name and id:

  ```
  Bridge running (pid 41414). 1 plugin connected:
    unsaved-lhe0t90miac (Design System UI kit) — connected
      page: Testing (74085:0)
  ```

  A plugin older than this answers with an id alone, and the line prints `(unnamed)`.

- **`specs validate` reports the style properties a platform declares it cannot deliver**, naming the platform and its reason, so a dash pattern that reaches no surface is visible while you author. These never fail a run — write a supplemental requirement for anything the design depends on.

- **`specs validate` warns when two slot fills in one spec hold the same elements**, naming the overlap, because a fill cannot include another fill and an edit to one otherwise has to be mirrored by hand.

- **The authoring startup digest reports `cache.stale`**, alongside analysis freshness and the posture, so a stale cache is dealt with before the first write instead of failing the render at the end of a round.

- **The authoring rules cover subcomponents**, deriving a part's key, title and the parent slot's `anyOf` from the library's own discovery patterns, with rules of their own for the visibility extension, visibility conditionals, and token-namespace lookup.

- **The authoring rules cover instance examples and the promotion table.** An example now shows only what the variants cannot reach, so a component whose every configuration is a variant has none — content that reads differently from the default is the exception that still earns one.

- **`specs author start <key>` opens an authoring round in one call**: a collision-checked component folder with all three concern templates — valid as shipped, so every validation error afterwards is the author's — plus the startup digest. `specs author status` prints the digest alone: catalogue, analysis freshness, conventions paths, and whether the pinned Storybook port answers.

- **`specs analyze themes` reports which themes a catalogue selects (ADR-123)** — a per-component file plus `themes.byComponent`, `themes.byTheme` and `themes.unused`, the last measured against the groups and themes `foundations` already declares. Authored selections only: the effective theme an element renders under is a merge over its ancestors', and computing that in a report would put a second implementation of the rule beside the emitters' own.

- **A theme change in `variants.yaml` is named in the version report.** A `themes-selection` rule grades it `patch`, as the broad variants rule already did — the rule exists so the cause is stated, since one key decides what every token reference in a subtree resolves to and otherwise arrives as a scatter of style diffs.

### Changed

- **The promotion table is cross-referenced against the workspace** by `specs validate`, which warns about a target with no spec folder, a `values` key naming a token the library does not hold, and a written prop the target does not declare. Warnings only — a table is often authored ahead of the components it names.

- **The authoring skills stage preparation reads by file lifecycle**: a contract pack loads before `api.yaml` and a styling pack at `variants.yaml`, each in one batched read that is never reopened, cutting the reading a session does before its first spec write.

- **`specs analyze foundations` writes one file per token type** under `analysis/foundations/`, with `analysis/foundations.yaml` reduced to an index of counts, theming collections, and the file map — a token lookup now reads that type's own small file. Icon glyphs move to `analysis/foundations/icons.yaml`, and the index's `summary.tokens` always enumerates every kind, a zero meaning the library has none.

### Fixed

- **`specs validate` now checks a composition against the composition schema.** It used the component definitions for every spec, so each composition reported three errors naming members it cannot have — a missing `props`, a missing `default`, and `elements` "not allowed here" — and no composition could be validated at all. The real findings were buried under them: a composition referencing a component the workspace does not have now surfaces instead.

- **`specs validate <key>` reaches zero errors when the spec you named is valid.** Findings from the catalogue scope and the foundation documents are still reported, under their own heading, but they no longer count toward the named spec's tally or fail the run — one unrelated broken foundation file used to put every component permanently at one error.

- **A render resolves another component to the node a render actually drew**, rather than to a stale id from the last fetch, so one authored component can be nested in another without recapturing the file. Recording a render also replaces that component's previous entry instead of accumulating one per overwrite.

- **A closed-vocabulary failure names the permitted values.** A property that admits a fixed set used to report one message per rejected branch, none of which said what was legal.

- **The styles rules route schema shape questions to the schema's own property descriptions**, replacing a pointer to a skill name that no longer exists.

- **An element roled `decoration` stops catching clicks when it has no children**, emitting `pointer-events: none` beside the `aria-hidden` it already carried, so a frontmost overlay no longer blocks the content behind it. A decoration with children keeps its hit-test, since its text would otherwise become unselectable.

### Dependency updates

- **A container can lay its children out as a grid, and your specs now record it.** Via `@directededges/specs-schema` 0.41.0 and `@directededges/specs-from-figma` 0.40.0, `layoutMode` takes a fourth value, `GRID`, with one axis templated into equal tracks by a count or by a minimum track size. Figma templates columns and never rows, so a fetch records the column count and the two gaps a grid actually uses — a grid frame previously came back with no gap at all. A grid slot is authored one layer inside the slot, named by the new `figma.slotGrid.match` convention, because Figma refuses grid layout on a slot frame itself.

- **A theme a layer selects survives into the spec and out the other side.** Via the same two releases plus `@directededges/figma-from-specs` 0.8.0, an element records the theme chosen per token group, written only where a designer set it and inherited by everything below. `specs render` re-applies the selection by name on the destination file, so a subtree resolves under the theme it was authored with rather than its destination's.

- **Instance examples are held differently, and this is a breaking change to your specs.** Via `@directededges/specs-schema` 0.41.0, `instanceExamples.<key>` moves to `instanceExamples.items.<key>`, beside an `orientation` saying which way the examples sit, and each example may record the box it was authored at. Regenerate your specs, or move existing entries under `items` by hand — a spec left on the old shape resolves to a single example keyed `items`.

- **`specs render` writes the examples it used to leave behind.** Via `@directededges/figma-from-specs` 0.8.0, a component's instance examples are placed beside it in an `Examples` section, named from each example's title so the keys survive a round trip, and a grid container renders with its tracks and gaps. Slot fills inside a placed instance now land correctly, which is what makes the examples show their own content rather than the component's defaults.

- **The generated code emits grids, themes and a story per example.** Via `@directededges/react-from-specs` 0.8.0 and `@directededges/webcomponents-from-specs` 0.8.0, a `GRID` container becomes `display: grid` with `repeat(n, minmax(0, 1fr))` for its templated axis, a theme selection becomes a `data-<group>` attribute the stylesheet's own theme blocks match, and each instance example gets its own story again now that the block is read from `items`.

- **`specs validate` is backed by a published reference validator.** `@directededges/specs-schema-core` 0.1.0 is a new package carrying the JSON Schema set plus the specification's rule catalogue, reporting each failure by rule identifier. It is the library behind the validation fixes in this release, and it is open (CC-BY-4.0) so a spec can be checked for conformance without this CLI.


## [0.37.0] - 2026-11-12

### Breaking

- **The designated image component is declared on `images.component`, not `images.match`** (ADR-117). Move the component's name to `component`; `match` now takes a `{i}` naming pattern for laid-out image assets, and a `match` without `{i}` is reported and ignored

### Added

- `specs analyze foundations` — the workspace's token language as one authoring-facing manifest (`analysis/foundations.yaml`): variables and named styles consolidated as ready-to-paste `{$token, $type}` objects carrying names only (alias targets by name, descriptions where the library wrote one, platform code-name presence — never resolved values), plus every icon glyph with its formatted key spelling beside the raw name. Each variable also carries its default-mode `defaultValue` (alias chains resolved, colors as hex) — for understanding a token, never for authoring. Reads the fetched data, not the catalogue, so it runs on a workspace with zero specs (#881)

- **An element annotated `role: image` emits a real image element**, with its fill carried on `src` and its fit stated as `object-fit` instead of painted as a background.

- **An element annotated `role: decoration` is hidden from assistive technology**, and both concepts are now recognised by `specs analyze roles`.

- **`specs fetch` downloads the images a library carries on published fill styles**, with a new `images` kind for a source's `fetch` list and for `--only`. Files land in `assets/images/` alongside what `generate --get-images` downloads, and neither path re-fetches the other's

- **`data/cache/images.yaml` lists every image the workspace holds**, keyed by image hash and carrying the file path, the Figma style name where there is one, and whether the image lives on a fill style, on a component, or both — so you can use any library image in a spec you write by hand without reading the spec tree to find it

- **Storybook gains a Foundations Images page** showing every image in the workspace in a grid, named by its fill style where it has one, with the components that reference each and a list of any a spec references but nothing has downloaded

- **`specs fetch` also downloads the images a library lays out on a page**, declared with `images.match: 'Image / {i}'` in `config/conventions/figma.yaml` — the way `glyphs.match` declares icons. A qualifying frame is a direct page child, or a direct child of a section that is one, so a placeholder inside a component is never taken for a library asset

- **`specs generate --get-images` records the images it finds on components**, so one lookup covers all three ways a library holds an image. A scoped run never removes what a fuller run recorded, and the cache is rebuilt as the command's last step so a render straight after needs no manual refresh

- **`specs skills install` emits `specs-cli.images.setup`**, which finds a library's images, writes the `images` convention, refetches, and proves what resolved — the images counterpart to `icons.setup`. Workspace setup offers it as a fourth improvement pass

- **`specs render --grid` arranges the rendered components into a 4:3 block instead of a row running off the canvas.** Each render lands 100px to the right of whatever is already on the page, so rendering a catalogue walked the output into one very wide row that no zoom-to-fit could show usefully. With the flag, everything `render` has placed on that page is laid into rows 100px apart in canvas order — the block at least as wide as 4:3 and never taller — after each component lands, so a single render, a `--watch` rebuild and a full catalogue all end in the same correct arrangement. Only nodes `render` created are moved; anything else on the page keeps its position and the block anchors clear of it, and the components stay direct children of the canvas rather than being gathered into a frame. Off by default.

### Changed

- Authoring rules and `component.author` sharpened from the first marathon round: prop-shaped requirements (semantic tag, accessibility label) route to **code-only props**, never hand-authored platform files, with closed vocabularies as enums; code-only container and sub-layer names are config lookups (`figma.yaml` `codeOnlyProps.match` + `naming`), not judgment; `default` vs `examples` purposes stated (Figma renders `examples`; `default` is encoded in the component); FILL on a component root documented as consumer-context intent (captured via the `sizingHorizontal`/`sizingVertical` Dev Mode annotations); conventions lead the correlation step; a foundations-guideline-shaped guess may be drafted via `guidelines.propose` in the same pass

- **A component expands in the Storybook sidebar to one entry per view**, with React, Web component, API and Variants replacing the two rows of in-page tabs, plus Supplemental and Guidelines where those documents exist and a Testing entry per platform once a diff report exists

- **Web Components no longer has a top-level Storybook section.** Each platform's docs page is an entry under the component it documents, so a workspace emitting both platforms lists each component once

- **A component's docs page names the component in its heading**, not just the view — `DS Button / React` rather than a bare `React`, which read identically on every component

- **A component's visual diffs sit in a Testing folder under it**, as `React Fidelity`, `React Changes` and the Web Component pair, and a page publishes only when that component has results in the report — where every component used to get a page and most of them said it had none

- **`supplemental.yaml` and `guidelines.yaml` are sidebar views under the component**, below API and Variants, and only for a component that has the document

### Fixed

- **A custom token mapped to a published style now reaches every node bound to it**, including nodes bound to copies of that style pasted in from the published library — where only one copy per style resolved and the rest fell back to the Figma style name

- **The stylesheet now states a slot's `contentStyles` for component-admitting slots too — glyph rules included.** The emitters stamp primitive fills with `data-content="text"` / `data-content="glyph"` markers a composed component's root never carries, so the CSS transform's withholding gates are gone: glyph box/tint rules emit for every slot, and a mixed slot's box-level text properties (truncation, line-clamp) land on the text fill's own marker instead of being dropped. Pairs with the emitters ceasing to inline any governed formatting — the badge's label and icon now recolor per variant from the sheet, for stories and consumer fills alike

- **The posture no longer includes a render watch.** A render per save on a many-variant component cannot finish before the next save triggers the next render, and the loop breaks Figma. `specs-cli.posture` brings up `specs run` alone; `component.author` renders once per component (`specs render specs/components/<key> --overwrite`) after `api`, `variants`, and `examples` validate

- `specs skills install` now ships `templates/guidelines.yaml` with the component-author skill — the skill's step 8 referenced it, the file existed in source, and the installer never emitted it
- The images-convention migration warning (`images.match` without `{i}`, ADR-117) no longer prints on every command — it is deferred at config load and surfaces where the convention is consumed (`specs fetch`), so a declared-but-unused convention stays quiet on validate and analyze
- **Storybook shows components emitted after the server started.** The scaffold's story globs were guarded by `fs.existsSync` on the platform trees, so a server that booted before the first emit silently never registered any component — `storybook publish` reported current and validation passed while the sidebar stayed empty. The globs are now unconditional and `specs storybook init` creates the platform story directories so they are valid at boot. Re-run `specs storybook init --force` in an existing workspace to pick up the new `main.ts`

- `specs validate` no longer prints "unknown format" lines — the schemas' standard formats (`date-time`, `uri`) are now registered via `ajv-formats` and actually validate, instead of being ignored with a warning on every compile (~30 lines per run)

- The unreachable-authored-file warning names the platform file it is about, as a workspace-relative path, instead of attributing it to `supplemental.yaml /checks` — a location that was fabricated when no supplemental file existed. It also no longer fires on generated files: `metadata.ts` joined the emitters' output after the validator's roster was written, and any file stamped with the emitters' "Generated. Do not edit" header is now recognized regardless of the roster

- `--authored` no longer reports the missing `metadata.source` it exists to forgive — three guaranteed warnings per spec on every clean run trained sessions to filter warnings, which is how a real one gets lost. The durable fix is authored provenance (ADR-106, #873); this removes the noise until it lands

- `analysis/foundations.yaml` lists each variable collection's modes — the library's theming axes, previously discoverable only by accident in emitted CSS

- `specs validate` reports what each used dimension token resolves to in the default mode (`strokeWeight: …/2x → 16`) — a multiplier name read as pixels shipped a 16px outline with 0 errors. Orientation only: values are themed, and nothing passes or fails on them

- `specs validate` warns when an authored platform file sits beside the scaffold that no supplemental entry mentions — the emitters load an authored `component.*` only when `platforms.<tree>` names it, so an unmentioned file is dead while everything reports clean

- `specs validate` resolves image pointers against the spec's own `images` registry — a dangling `#/images/<key>`, or a file-qualified spelling the schema doesn't define, previously shipped a grey image with 0 errors

- `specs validate` checks `instanceExamples` configurations against the contract — declared props, boolean types, enum membership — exactly as it already checked a variant's `configuration`. Unchecked, a stale example (`size: Large` after the enum dropped it) validated clean and reached Storybook as a silently wrong story

- `specs render --watch` over a directory re-renders **only the specs whose files changed** — it previously re-rendered the whole catalogue on every event, onto whatever page the plugin had open. The start-up pass now renders nothing (a watch means re-render *on change*), and only concern-file events trigger at all, so `specs analyze` writing its reports no longer causes renders (#884)

- **A variant that sets an aspect ratio now changes the element's shape.** The ratio was emitted alongside the width and height the default block fixed, which CSS ignores, so every ratio option rendered as the default.

- **`specs analyze` runs on a workspace with no specs in it**, writing every report with zero counts and empty collections rather than failing — so a catalogue you are authoring from scratch has an analysis surface before it has a spec, and `specs build` and `specs run` get through

- **Analysis reports take the format `spec.format` declares even when the run read no specs**, where an empty catalogue in a YAML workspace previously wrote all seven as `.json`

- **`specs analyze keys` now measures the Figma name behind each object-prop member** (ADR-111), under a `margin.compact` key and one segment at a time, so a declared separator is never flagged. A divergent row carries `segment`, naming the half to fix

- **`specs analyze keys` reports every bad half of a folded name, not just the first.** A group name and a member name are two edits in two places, so a cleanup no longer takes one pass per bad segment. `summary.detections` counts edits where `divergentNames` counts names

- **`specs analyze keys` groups `byName` by name and cause**, so a name that folds in one component and stays flat in another gets a row for each rather than one row carrying whichever cause was reached first

### Removed

- **A component's Storybook views no longer include Examples**

- **`storybook/.storybook/ComponentDocs.tsx` is no longer part of the scaffold**, and nothing imports it; `specs storybook init --force` reports an existing copy as orphaned instead of deleting it, since the file is yours

- **`content/components/tabs.json` is gone**, and no `views.json` replaces it. The order the views read in lives in the `storySort` parameter in `.storybook/preview.tsx`, which Storybook requires to be self-contained — edit the `VIEWS` list there to change it

### Dependency updates

- **Every style property now says what it means when you leave it out.** Via `@directededges/specs-schema` 0.40.0, each `Styles` property declares a default, five properties that took any string now take a closed set of values, and the two fraction-valued properties are bounded to 0–1 — so no transform decides on your behalf, and `specs validate` tells you when a value is outside what the property allows. The same release adds the schemas behind the two hand-authored documents this CLI now shows in Storybook, `supplemental.yaml` and `guidelines.yaml`, and moves the designated image component to `images.component`.

- **A component root can state how it sizes itself.** Via `@directededges/specs-from-figma` 0.39.0, a `sizingHorizontal:` / `sizingVertical:` Dev Mode annotation on the root is read into the spec, which is the only way a FILL root can be recorded at all — Figma cannot report it for a node whose parent is the page. A value outside Figma's three warns rather than being dropped in silence.

- **Render writes that sizing back, and arranges a catalogue instead of marching it off-canvas.** Via `@directededges/figma-from-specs` 0.7.0, which also carries the fixes behind `specs render` in this release: a slot's formatting reaching its primitive content, a rounded rectangle arriving rounded, an unmatched glyph name warning instead of vanishing, and an overwrite re-render reclaiming the position it replaced.

- **The emitted code for the image and decoration roles.** Via `@directededges/react-from-specs` 0.7.0 and `@directededges/webcomponents-from-specs` 0.7.0, which produce the real image elements and `aria-hidden` output described above, and the per-view story titles the new Storybook sidebar reads. Story ids are pinned to their previous spelling, so your visual diff reports keep matching.


## [0.36.0] - 2026-10-29

### Breaking

- **A workspace that leaves a setting unset now resolves it to a new value** for `spec.format`, `spec.keys`, `spec.color`, `curation.preserveManualSelections` and `spec.collapsePrimitiveWrapper`. Every workspace `specs init` scaffolded already writes four of the five, so only a hand-written `settings.yaml` that omitted them sees a change (ADR-112)

### Added

- **Declaring `objectProps` in your figma conventions folds separator-named properties into one prop with named members** — `Margin.compact` and `Margin.expanded` become a single `margin` (ADR-111). `specs init` scaffolds the block commented out. Dependency and prop analysis, visual manifests, version grading and generated CSS all read members rather than skipping them

- **A slot whose default content holds a text layer or a glyph now says so** (ADR-102). The `slotPrimitives` figma convention is **on unless you turn it off**: `$text`/`$glyph` markers join the slot's `anyOf` wherever it already names a component, and the formatting that primitive content takes is recorded on the slot element. Set `slotPrimitives: false` in `config/conventions/figma.yaml` to stop; `specs init` scaffolds that off-switch commented out
  - The generated stylesheets carry that formatting, in both the React and custom-element sheets. Every rule is an ordinary declaration, never `!important` — it styles a slot's *unstyled* content, so anything you write for the content you pass in wins by ordinary cascade
  - On a slot that accepts a component as well as a primitive, only the inheriting properties are emitted — colour and typography. A glyph's fill and dimensions are withheld there, because nothing in the emitted markup distinguishes a component's own root from a primitive fill, and a rule strong enough to reach one would reshape the other. A mixed slot is the one case where the scaffolds still inline the formatting, because these withheld rules are the only ones that could have carried it

### Changed

- **`specs init` writes every setting with a comment saying what that setting decides**, rather than a comment describing the value you would get by changing it. Three settings are scaffolded on while the schema defaults them off, and the file says which three and why

### Fixed

- **An invalid `spec.collapsePrimitiveWrapper` now warns and falls back to the default** instead of silently turning the setting off

- **`specs analyze styling` lists tokens alphabetically** in every set of the by-token report — variables, color styles, text styles and effect styles — instead of in the order the catalogue happened to reach them

- **`specs analyze styling` now reads the token references a name-shaped `spec.tokens` emits.** Under `TOKEN_NAME` and `FIGMA_NAME` a reference serializes to the token's name alone, which the analysis skipped — so every styling report came out empty while the run reported success. Names are now matched against the fetched variables and styles, so these two profiles report what `TOKEN` reports

- **`specs analyze styling` says so when `spec.tokens` is a profile it cannot fully read.** `CUSTOM` and the three `FIGMA_SYNTAX_*` profiles serialize references into shapes the analysis cannot recognise without reproducing the generator, and `FIGMA_SYNTAX_*` falls back to `TOKEN` for tokens with no code syntax — so the reports were quietly partial rather than obviously empty. A warning now names the setting and what it costs. A name-shaped profile with no fetched data files warns too, and points at `specs fetch`

### Dependency updates

- **Your specs now record the formatting a slot's primitive content takes.** Via `@directededges/specs-from-figma` 0.38.0, a slot whose default content holds a text layer or a glyph carries that formatting on the slot element and marks the primitive kinds it accepts — which is what the generated stylesheets in this release read. A slot whose only content is primitives names no accepted types at all, because listing them would declare a restriction your design never stated

- **A prop whose Figma name was changed by key formatting keeps a record of the original spelling.** Via `@directededges/specs-from-figma` 0.38.0, that record is now written under `naming: NONE` as well, so a name is recoverable wherever formatting altered it. This matters more in this release than it used to: a separator-named property folded into an object prop puts a dot in the name, which no formatted key can reverse

- **A default slot is only marked on a slot that children actually go into.** Via `@directededges/specs-from-figma` 0.38.0, a well-named prop bound to a text, instance, glyph or vector element is refused as the default slot, and the run warns with the prop name and the rule

- **The types behind all of it.** Via `@directededges/specs-schema` 0.39.0: `ObjectProp` and its member-keyed values (ADR-111), `ContentStyles` for a slot's primitive formatting (ADR-102), and the five settings whose defaults changed (ADR-112)


## [0.35.0] - 2026-10-21

### Fixed

- **A composition's split-concern files now carry only what a composition has.** `api.yaml` drops the meaningless `props` key, `variants.yaml` holds `elements`/`layout` instead of `default`/`variants`, and `examples.yaml` uses `slotContent` (ADR-109)

### Dependency updates

- **A composition's generated output is correct end to end now.** Via `@directededges/specs-from-figma` 0.37.0, the engine itself emits a composition's flat shape — no `props`, no `default` — matching this release's file-writer fix, so neither layer reintroduces the old component-shaped output
- **Composition contract types got names and fields to match.** Via `@directededges/specs-schema` 0.38.0: new `CompositionApiDocument`/`CompositionVariantsDocument`/`CompositionExamplesDocument` types; the component-side equivalents renamed from `Spec*Document` to `Component*Document`


## [0.34.0] - 2026-10-20

**The CLI's documentation and repository links follow the repo's rename to DirectedEdges/spectacular.** No command behaves differently — this release repoints the README that npm renders and the package's repository link at the renamed home, and picks up the companion releases of the schema and the Figma transform. Every old `DirectedEdges/specs` link keeps resolving through GitHub's rename redirect.

### Changed

- **The README npm renders and the package's repository link point at `DirectedEdges/spectacular`**, the renamed home of the CLI and schema. Old links keep resolving via GitHub's redirect

### Dependency updates

- **Specs now name their schema's renamed home.** Via `@directededges/specs-from-figma` 0.36.0, every spec the CLI generates points its `$schema` URL at `DirectedEdges/spectacular`; specs you already generated keep validating through GitHub's redirect
- **`@directededges/specs-schema` 0.37.0** carries the same rename in its package metadata — no change to the types or the JSON Schema


## [0.33.0] - 2026-10-20

**Specs is now Spectacular, and the documentation lives at spectacular.systems.** Figma shipped a feature of its own called Specs, so the product takes a new name — but nothing you type changes. The command is still `specs`, and every package keeps its name on npm.

**Editing a convention regenerates your specs, not just what was built from them.** A convention change used to re-run the analysis and both platform trees against specs written under the old convention, producing a pass that looked clean and emitted from stale input. Declaring a glyphs convention no longer needs a manual `specs generate` to take effect. Alongside that, a chain now names the steps your workspace has nothing for and why, so three skipped steps of six read as a workspace that has not got there yet rather than a broken run.

### Changed

- **The product is Spectacular; the command is still `specs`.** Printed output and scaffolded config comments say Spectacular, and every documentation link now points at `spectacular.systems`. The old `specsplugin.com` links redirect, so nothing you have saved breaks. Package names are unchanged — `@directededges/specs-cli`, `@directededges/specs-schema` and the rest keep their names permanently, because npm has no rename

- **The bridge names the Figma plugin by role rather than by brand.** "Enable the CLI Bridge in the Figma plugin to connect" reads the same whether the plugin is listed as Specs 2 or Spectacular, so the guidance stays correct while the Figma Community listing catches up

- **`specs init` and `specs storybook init` print the chain the docs teach**, ending at `specs run` rather than at `specs generate`, and no longer offering a way of starting Storybook that the setup flow forbids.

- **The role-adoption skills say which page answers which question**, so a first sweep reads the two that carry the judgment and fetches precedence only when a role, a states classification and an action land on the same element. The apply step now names `conceptsInertInUse` as the way to tell a role that could not emit from one that failed to land, and the proposal step's parts checklist covers the slider, progressbar and live-region families.

### Fixed

- **Editing a convention now regenerates your specs, not just the reports and the code built from them.** `scan` and `generate` did not watch `config/`, so a convention change re-ran the analysis and both platform trees against specs written under the old convention — a pass that looked clean and emitted from stale input. Declaring a glyphs convention needed a manual `specs generate` to take effect; it no longer does. A convention edit re-derives the manifest from Figma's dev status, the same as new data arriving, so `settings.curation.preserveManualSelections` applies to it too.

- **`specs run` and `specs build` name the steps your workspace has nothing for, and why**, so a chain with three of its six steps reads as a workspace that has not got there yet rather than as a broken run: `not in this workspace: storybook (no Storybook host scaffolded)`.

- **`analyze keys` records in `keys.yaml` whether it measured anything.** Without a `naming` convention there is nothing to measure names against, so every name passes and zero divergence means "not checked" — indistinguishable in the file from a library that round-trips perfectly. `measured` and `namingConvention` now say which, where a reader opening the committed file will see them.

- **`specs generate` no longer warns that it overwrote files.** Overwriting is what it does on every run after the first, and warning about the expected case taught readers to skim the warnings that matter.



## [0.32.0] - 2026-10-14

A workspace is now a documented, tested library, and screens are first-class in it. Three themes:

- **The CLI specs compositions — the frames your library marks ready for dev** — so a screen or a pattern becomes a spec and working code the same way a component does.
- **`specs storybook` scaffolds and publishes a workspace Storybook**, with generated pages for your foundations, components, analyses and visual test results.
- **`specs testing visual` measures your emitted code against your designs**, and against the renders you last accepted.

### Breaking

- **`specs/` now names what each folder holds: `components/`, `compositions/` and `analysis/`.** A directory written before this release is read as legacy and says so once per run; re-run `specs generate` to write the current layout. Nothing migrates out of `_analysis/` (ADR-096).

- **`--combine-as-library` and `--combine-concerns` collapse a catalogue per kind**, writing `components/` and `compositions/` each their own set of documents, so a composition and a component of the same name can no longer overwrite each other.

- **`-o` names a directory, and a path ending in `.yaml`, `.yml` or `.json` is refused** unless both splits are off. A split run writes a folder per component, so a filename was never what you meant — it used to be honoured literally.

- **`specs scan` matches subcomponent patterns exactly**, every character outside `{C}` and `{S}` included, spaces and slashes among them. A library spelling a separator two ways now declares a pattern for each (ADR-094).

- **`specs fetch` writes each file payload as a page-split `<alias>.file/` directory** — `root.json` plus one JSON per Figma page — so a file of any size flows through the pipeline. Existing single-file payloads still read; only scripts opening `<alias>.file.json` directly need changing.

### Added

#### Compositions

- **`specs scan` lists compositions in a third manifest section, curated exactly as components are.** A frame earns a row by being marked ready for dev in Figma, and inside another marked frame the outermost wins, so one arrangement is never specced twice (ADR-095).

- **`specs generate` writes checked composition specs** to `specs/compositions/<key>/`, carrying `metadata.source.nodeType: FRAME` as the marker for what the spec describes. `-c` narrows to one by name, id or key, as it does for a component.

- **`specs react` and `specs webcomponents` emit a composition as one story in a `Compositions` nav group**, at `<tree>/src/compositions/<Name>/`, so screens browse separately from the component list. Compositions are Pro; the free tier skips them with a note (ADR-097).

- **`--compositions` and `--no-compositions` scope a run to one kind**, on `specs generate`, `specs react` and `specs webcomponents`, so iterating on component output no longer pays for the slowest specs in the catalogue. A scoped run never prunes the kind it excluded.

- **Compositions reach `specs analyze` and `specs version`.** `dependencies` and `styling` read them, so which components a screen is built from shows in the blast radius; `props` and `keys` stay component-only. Every change to a composition is a patch, because it declares no contract.

#### Storybook

- **`specs storybook` scaffolds and publishes a workspace Storybook.** `init` writes the host once and prints the one install you run yourself; a bare `specs storybook` rewrites the generated content per concern — `overview`, `foundations`, `components`, `analysis`, `versions`. The CLI ships no browser.

- **`specs storybook dev` is the one process a designer runs.** It publishes, re-emits each platform as specs change, serves Storybook, republishes when config or assets move, and recovers an index poisoned by a half-saved story file. One Ctrl-C stops it all.

- **Generated pages cover your foundations, components, analyses and visual test results.** Colour and typography read your library's own variables and styles, each component gets one entry with React · Web Components · Specs tabs, and a section appears only once its data exists.

- **Your pages win.** Copy any generated page to the same path under `storybook/content-overrides/` and it is used instead, live and in both directions. No command ever writes there, and publish reports which overrides are in effect.

- **A workspace can declare the port its Storybook serves on**, as `host.port` in `conventions/storybook.yaml`, so each workspace keeps a localhost you can bookmark. A `--port` flag outranks it, then the scaffolded npm script, then `6006` (ADR-098).

- **`conventions/storybook.yaml` declares how a page presents.** `modes.collections` turns each variable collection into a toolbar dropdown, `color.collections` narrows and orders which collections render, and `color.rowGroup` and `color.groupLeaves` decide what shares a row. An unknown concern or wrong value shape warns by name (ADR-098).

#### Visual testing

- **`specs testing visual` measures your emitted Storybook against two baselines.** Fidelity mode diffs each variant against a Figma export of the same node; regression mode diffs against the renders you last accepted. A composition is diffed as one full-page pair and reported as advisory, never deciding the run's exit status.

- **Each stage is its own subcommand, and each platform is measured separately.** `manifest` and `status` need neither browser nor network, `baseline` captures Figma exports and only ever runs when named, `shoot` screenshots, `diff` re-scores in seconds, and `accept` promotes reviewed renders. `--target <react|webcomponents>` selects the platform and keys every artifact.

- **`specs testing visual init` scaffolds the browser dependencies you install, and seeds `visual-ignore.yaml`.** Playwright, pixelmatch and pngjs are declared in `testing/visual/package.json` for you to install. The ignore file is seeded only when absent, and `--force` never touches it, because every line in it is a decision.

- **`specs testing visual baseline` scopes itself to what changed.** Each capture records a fingerprint of the Figma node it photographed, so `status` reports each baseline as current, changed or missing, and a recapture after a refetch covers only the designs that moved.

#### The workspace chain

- **`specs build` and `specs run` perform your whole workspace in order** — data, manifest, specs, each platform's code, then Storybook. `build` runs the chain once and exits non-zero at the first failure; `run` runs it once and then watches, redoing only what a change affects. Experimental (ADR-101).

- **`--render` adds rendering back into Figma as the last step of either command.** Off by default, because it is the only step that writes somewhere other than disk and it needs a running bridge. `specs run --render` overwrites the existing same-titled page; `specs build --render` treats a title collision as an error.

- **Having nowhere to render to is reported and skipped, not treated as a failure.** No bridge running, no Figma file connected, or several with nothing naming one — each says so in a line and the chain carries on. Both commands take `--file <fileKey>` rather than prompting.

#### Conventions and settings

- **`conventions/specs.yaml` can name your library's default slot, and a nested hierarchy then reads as one tree.** Declare `slots.default.match` and content you place in a nested instance's default slot is captured as that instance's children, in the spec's own anatomy, instead of a `$slotContent` reference. A non-default slot is unchanged (ADR-099).

- **Glyphs are detected by structure, not only by name.** The `glyphs` convention gains a `structure` form — child node shapes plus an optional shared fill — so a library whose icons are plainly named gets glyph detection without renames. A property-bearing component is never structurally claimed (ADR-103).

- **`settings.curation` decides which components a scan selects**, with `defaultSelection`, `preserveManualSelections` for whether your manifest edits outrank a changed Figma dev status, and `includeDependencies`. `--include-all` and `--keep-checks` override the first two for one run; every default matches previous behaviour (ADR-093).

- **`match` in `conventions/figma.primitives.yaml` names the layers that promote to a component**, for a layout family whose members share one set of styles and so cannot be told apart by them. An entry declaring none is chosen by its styles, as before (ADR-100).

- **`settings.yaml` rejects what the schema does not declare, out loud.** An unknown top-level key warns by name and is ignored; an invalid enum value warns with the valid list and uses the default. Nothing is silently transformed on a governed surface.

#### Analysis

- **`specs analyze` has a command reference, and runs every analyzer when you name none.** The reference covers its arguments, options and exit codes, including an unknown analyzer name as the warning that skips rather than a failure.

- **The props analysis flags a name that means two things.** `typeDiscordance` names which components hold which type for a prop they disagree on, and `enumDiscordance` now also reports a name some components close with an `enum` while others leave open, marked `openAndClosed`.

#### Roles

- **`specs analyze roles` reports which anatomy elements declare a role and which are bare**, with the concepts your library uses, the ones it has never reached for, and the concepts in use that nothing emits for yet. An unrecognized value is reported rather than refused, because a role is an open string and a near-miss is almost always a typo.

- **`specs skills install` ships two skills that carry role adoption across a library.** One proposes a role for every unannotated element as a table you mark up; the other adds the approved ones to your Figma file a page at a time, then regenerates so you can see what landed. Nothing reaches Figma before you have checked the table.

- **The bridge reads a component's structure as well as its spec.** `POST /inspect` describes a live component's anatomy elements keyed the way your specs key them, and `POST /annotate` adds role annotations to one page — appending, so notes and `action:` lines already on a layer survive, and an element that already carries a role is left alone.

#### Icons

- **`specs skills install` ships a skill that works out how your library marks a component as an icon glyph.** It reads your scan manifest, decides which of a file's populations are icons, derives a `glyphs` convention by name pattern or by child structure, and ends by proving the icon names resolve.

#### States

- **`specs skills install` ships a skill that proposes your `states` block from your own prop data**, sorting every variant prop into a state concept, a visibility toggle or a presentation flag. It hands you a block to paste and never edits your config.

#### Generate and render

- **A full `specs generate` run names spec folders it found but did not write**, so a deselected component or a reverted convention leaves nothing for you to discover later. Nothing is deleted, and the note says so.

- **`SPECS_RENDER_WARNINGS=1` prints the render warnings a run withholds.** They stay hidden by default, because they are dominated by known defects and by degradations you cannot act on.

- **Regenerating an unchanged design produces unchanged files**: each spec's `metadata.lastUpdated` carries the Figma file's `lastModified` instead of the run's wall clock, so spec diffs show real changes only.

#### Fetch and cache

- **No ingest failure is silent.** The cache reports what every source contributed and fails loudly when a payload cannot be read; `fetch` validates config before downloading, carries on past one source's failure, and exits non-zero on partial failure.

- **A transport-level fetch failure names the source, the data kind, the underlying cause chain and the exact `--only` retry command**, where it used to be a bare "fetch failed".

### Changed

- **The style mapping reference is published, and corrected.** Every spec style key and the declaration it produces is now an appendix page on the docs site, linked from [Styles](https://www.specsplugin.com/code/styles/). It had drifted badly: gradient strokes, logical padding sides, cross-axis fill and variant selectors were all documented wrongly.

- **`specs fetch` says "glyphs" wherever it used to say "icons"**, matching `scan` and the `glyphs.match` convention. The `icons` fetch kind and the `assets/icons/` directory are unchanged.

- **`specs init` scaffolds a settings file you can run**, with a Figma source to fill your file key into, YAML output, camelCase keys, HEXA colors and an assets directory. Every commented line is the opposite of its default, so uncommenting one always changes something.

- **`specs fetch` reports preparing and downloading as two stages, timed as one**, and estimates the preparing wait as a range from your previous fetch of that source. Figma builds the whole payload before sending any of it, so a long silence is now accounted for.

- **`specs fetch` gives up on a source after waiting 4 minutes for Figma to start sending.** The deadline covers that wait only; a download already underway is never cut off, however slow it runs.

- **A source's `key` accepts a Figma URL pasted from the browser**, not only a bare file key, which is what `--source` has always accepted. A branch URL resolves to the branch.

### Fixed

- **Figma node ids in a written spec are quoted, so a YAML 1.1 parser reads `42:2` as an id rather than the integer 2522.** Colon-separated digits are base-60 numbers in that version of the format, and a consumer on it received a plausible wrong value with no error. Nothing on the 1.2 spec, this CLI included, was affected.

- **A component swapped onto a nested instance renders.** A swap set two instances deep — an icon on a button inside a dialog's action row — was left out of what the plugin was told to look for, so the component arrived without it and nothing reported the omission.

- **`specs render` works with `SPECS_DIR` and `DATA_DIR` set and no workspace around the spec.** That pairing is the documented override for a layout that keeps specs and data apart, and it failed with a type error about a path argument instead of rendering.

- **Glyph slugs agree everywhere a digit follows a word.** `specs fetch` named a glyph from its raw Figma name (`brightness-1.svg`) while specs and emitted code carry the camel key (`brightness1`), so the scaffold requested a file fetch never wrote. Existing workspaces rename affected files on their next fetch.

- **A spec whose Figma name has no letters or digits is refused rather than written to a folder named `component`**, where the next such spec would overwrite it. The check that rejects the name and the writer that names the folder now share one derivation.

- **A concern a run stops generating is renamed to `*.yaml.stale` rather than left to contradict the files beside it.** Nothing is deleted, the run names every file it renamed, and a later run that generates the concern again clears it.

- **`specs analyze keys` finds divergent names again**, reading the declared Figma naming convention from the run document and the workspace config rather than only from per-spec metadata. A run that finds no declared convention now warns instead of reporting a clean result.

- **A style referencing a variable your fetch did not reach falls back to the value Figma last read for it**, instead of rendering as though the property were never declared. Requires the `TOKEN_FIGMA_EXTENSIONS` or `CUSTOM` tokens format, which is what carries that value.

- **`specs fetch` no longer reports success while a configured data kind is absent from disk.** A requested kind that did not land fails the run, a kind excluded by `--only` is called out, and cache counts are labelled as cache contents so they cannot read as this run's downloads.

- **A file payload that arrives incomplete fails the fetch instead of being saved as though it were whole.** Figma sends no length to check against, so a body that stopped early was written and reported as downloaded, surfacing only when another command could not read it.

- **A source with no key fails immediately, naming the source and the field**, instead of asking Figma for a file called `undefined` and blaming a key for being stale. Every unusable key in your settings is reported in one run.

- **A failed source's retry hint names every kind still missing**, not only the one that failed, so following it recovers the whole source in one run. A source that failed to download is no longer called "skipped" in the cache report.

- **A run whose license key cannot be checked stops at the first component** instead of failing every one into the same rate limit, and a rate-limited check says to wait the window out rather than to check your network.

- **The documentation links `specs init` and config errors print now reach a live page.** The domain they named stopped answering.

- **A scaffolded workspace fetches on the first try**, because `specs init` no longer asks for icons in the source it writes, which made `specs fetch` refuse to start until a glyphs convention was declared.

### Dependency updates

- **`@directededges/specs-schema` → `^0.35.0`.** A spec can now say which slot a library's nested layouts fill through, and records the conventions its run used, so a reader holding only a spec can resolve a nested instance's default slot. Specs also carry which components of a library a run selected, and glyph membership can be declared by child structure rather than by layer name.

- **`@directededges/specs-from-figma` → `^0.34.0`.** Content you place in a nested instance's default slot is captured as that instance's children instead of a separate registry entry, so a screen of nested layout components reads as one tree — one real card component drops from 56 slot-content entries to 22. Composition frames can be specced from fetched library data, and the license check now happens once per run rather than once per component, which stops a long catalogue from silently producing free-tier output when the license service throttles.

- **`@directededges/react-from-specs` → `^0.4.0` and `@directededges/webcomponents-from-specs` → `^0.4.0`.** Nested content emits inside the component that holds it rather than beside an empty element, compositions emit as a single story in their own nav group, and every generated file now names the command that rewrites it. A token reference in an emitted inline style carries the spec's captured value as a `var()` fallback.


## [0.31.0] - 2026-09-23

**The spec workspace now versions itself.** `specs version` grades every change, keeps full history under `versions/`, and generates the release report and changelog — all in the free tier.

### Breaking

- **A component's unsupported prop combinations are written to `api.yaml` as `invalidPropCombinations`**, rather than to `variants.yaml` as `invalidVariantCombinations`. Regenerate your specs; anything reading the old key or the old file finds nothing (ADR-092).

### Added

- **`specs version cut` gives the spec workspace a semantic version**, grading every change since the last version: `api.yaml` changes drive MAJOR or MINOR, while `variants.yaml` and examples never exceed PATCH. A first cut starts the workspace at 0.1.0; each version is stored in full under `versions/<version>/`, with `versions/latest/` mirroring the newest.
- **`specs version diff`, `history`, and `restore` answer what changed, how it happened, and what a component looked like at any version**, reading the history `cut` maintains. `restore` never overwrites the live spec.
- **`specs version figmapremerge` reports the impact of a Figma branch before you merge it**, from just the branch URL — it derives the main file, generates specs from both sides, and writes the graded comparison under `versions/diffs/`.
- **`specs version report` renders the release report and itemized changelog** for everything versioned since the last release; the same two files land in each version's folder when it is cut.
- **A recorded rename reports as one change with a `from → to` migration line**, never a removal plus an addition. Record component, prop, and enum value renames in `versions/renames.yaml`.
- **`--force-major`, `--force-minor`, and `--force-patch` override the computed grade** with a required reason, recorded permanently in the history.
- **`specs version tag` creates the annotated library git tag for any cut version**, at cut time or later, from the recorded history — never pushed.
- **`specs skills install` emits the premerge and release orchestration skills into `.claude/skills/`**, overwriting on refresh so the skills always match the CLI that ships them.

### Dependency updates

- `@directededges/specs-schema` ^0.34.0 — specs name disallowed prop combinations `invalidPropCombinations`, carried in `api.yaml`, and an element carrying positioning offsets always declares `position: ABSOLUTE`, so placement reads without consulting the parent's layout mode.
- `@directededges/specs-from-figma` ^0.33.0 — generated specs emit the renamed `invalidPropCombinations` key; entries and gating are unchanged.
- `@directededges/react-from-specs` ^0.3.0 and `@directededges/webcomponents-from-specs` ^0.3.0 — generated components no longer reference parts that were never drawn: ids referenced by `htmlFor` or `aria-describedby` always exist, collapsed controls take their name from the nominated accessibility prop, form controls emit the accessible name they resolved, and repeated indicators each render on the side the layout drew them. A rate-limited license check no longer locks a watch session into failure until restart.


## [0.30.0] - 2026-09-20

**A catalogue run states its metadata once.** The author, generator, schema, conventions and settings were identical in every file a run produced, and repeated again for every concern document and subcomponent inside it; they now live in one `latest.metadata.yaml` beside the specs.

**A watch keeps Storybook current without re-running a command.** `specs react --watch` and `specs webcomponents --watch` re-emit on every spec or config change, and a full run now prunes emitted directories no spec accounts for.

### Added

- **A manifest run writes its metadata once**, to `latest.metadata.yaml` beside the specs, leaving every spec with `metadata.source` alone (ADR-089).
- **`specs react --watch` and `specs webcomponents --watch` re-emit on every spec or config change**, watching `config/` alongside the specs directory. Each change re-emits the whole set and re-runs `finalize`; a failed component is logged and the watch continues.
- **A full `specs react` or `specs webcomponents` run removes emitted component directories no spec accounts for**, naming them in one warning line, so Storybook stops indexing a renamed component under its old name. A `--components` run never prunes.
- **`specs render` marks a component ready for dev in Figma**, using the status `specs scan` recorded for it. A component whose manifest row reads `NONE`, or has no row at all, renders unmarked as before.
- **`specs fetch --only variables --from-bridge` downloads a library's variables through the connected plugin**, so a workspace on any Figma plan gets variables without the Enterprise-only REST endpoint or a `FIGMA_TOKEN`. Needs the bridge running and the plugin connected in the library file.

### Changed

- **Every rule in a generated stylesheet is labelled with the spec statement that produced it**, so a variant block names its configuration and the cursor rules name the state that declared them.
- **A web components stylesheet selects on the attribute the element reflects**, `:host([appearance="filled"])` rather than a data attribute. A prop named after a global HTML attribute such as `hidden` or `title` keeps the data form. React stylesheets are unchanged.
- **A subcomponent's CSS class is namespaced by its parent**, so `deCard`'s `reviews` styles under `.de-card-reviews` rather than `.reviews`. Regenerate every platform tree together.
- **Emitted files no longer repeat the component's name**, so `DeFavoriteButton/` holds `scaffold.tsx`, `contract.ts`, `styles.css` and `stories.tsx`. Regenerate each platform tree from scratch: a run overwrites the new files but leaves the old prefixed ones, and Storybook would load both.
- **A per-concern spec file records its write time as `lastUpdated`**, the key the schema already defines for that fact, so `api.yaml`, `variants.yaml` and `examples.yaml` validate and an editor stops reporting an error on every spec file.
- **`specs render` reads the run's metadata document back**, so a spec carrying only `metadata.source` still renders under the conventions and settings it was generated with (ADR-089).

### Fixed

- **An unreachable license server reports differently from a failed check**: the first points at your network, any proxy, and TLS inspection; the second says to retry. Both say the key was not validated and no licensed output was written.
- **`analyze props` reports a prop with no declared `nullable` as accepting null** where its value set is open — a string, number, slot or image prop — and as not accepting null for an enum or boolean (ADR-065).
- **A classified state prop carrying a value no concept names now warns**, naming the prop, the value and the component, instead of dropping the styling declared for it from the stylesheet in silence.
- **`analyze dependencies` counts a slot relationship toward a component's totals**, so the roots and leaves lists no longer overlap and a component connected only through a slot is no longer reported as unconnected.
- **Focus styling follows the platform's keyboard-focus heuristic** — `:focus-visible` on a root that can hold focus, `:has(:focus-visible)` on a wrapper around its control — so a clicked button no longer keeps its focus ring after the click. A declared `focus-within` concept is untouched.
- **An image fills and centres itself in the element that displays it**, whatever its aspect ratio, instead of drawing at its natural size cropped to the top-left corner when a component takes its image from a source prop.
- **`specs scan` leaves a subcomponent unchecked when its parent is checked**, since a subcomponent is already specced as part of its parent. A separate component that a checked component instances is still selected.
- **A composed instance fills a slot that states its size through opposing insets.** A slot pinned to all four edges names no width yet is as wide as its container; the child used to paint at its own master's size.
- **A child filling its parent's cross axis keeps the parent's alignment.** Cross-axis FILL emits a dimension rather than `align-self: stretch`, so a child stopped from filling by a `min-width` or `max-width` is centred under a centring parent.
- **A variant styled on a state the component's own control announces keeps its rule**, selecting on the prop's data attribute rather than being dropped with a warning that no concept names the value.
- **The `not-allowed` cursor reaches a component whose disabled state lives on a control inside it**, selecting what the root actually carries instead of an attribute only the nested control has.
- **A text field keeps the font and colour the spec gave its value and placeholder**, carried onto the emitted input and its `::placeholder` rather than left on elements the control replaced.

### Dependency updates

- **specs-schema 0.33.0** — a run's shared facts (author, timestamp, generator, schema, conventions, settings) now have a document type of their own, so specs carry only their `source` and the run states the rest once. The three per-concern files a split run writes are each typed as their own document, and a component can record the image it was authored with.
- **specs-from-figma 0.32.0** — generated specs keep more of what designers composed: a plain frame inside an example can become a placed instance with its children as slot content, and an image reaches the spec through any instance carrying a configured source prop, not only a direct instance of the designated image component. License checking no longer degrades silently — a key that could not be checked fails the run and says so, rate-limited checks retry with backoff, and an unreachable server reports differently from a failed check.
- **react-from-specs 0.2.0 / webcomponents-from-specs 0.2.0** — an emitted platform tree is a self-contained package (its own `package.json` and `tsconfig.json`), generated files drop the component-name prefix, a subcomponent's exports are namespaced by its parent, and a long list of contract and render fixes makes emitted trees typecheck clean.

## [0.29.0] - 2026-09-12

**`specs react` and `specs webcomponents` replace `specs transform`**, each emitting one target whole — component, contract, stylesheet and stories. **Annotated elements emit real controls**: with `settings.spec.roles` on, a checkbox is a native input you can check and submit, a disclosure announces and flips its own state, and the accessibility wiring between a control and its parts is generated. **The emitted code is substantially better** — effects and directly-declared gradients are emitted for the first time, and strokes, gradient geometry, truncation and background images now paint what the design draws. **Configuration is reshaped**: conventions become one file per platform in `config/conventions/`, `config/pipeline.yaml` is retired, and a stale layout stops the run rather than silently generating with defaults — `specs migrate config` moves a workspace over.

### Breaking

**Conventions are one file per platform.** A single `config/conventions.yaml` is no longer read —
conventions now live in `config/conventions/`, the filename carrying the platform id
(`figma.yaml`, `react.yaml`, `web-components.yaml`), with each platform's block de-indented to the
root of its own file (ADR-073, ADR-078). The conventions that describe the spec rather than any
platform — the `states` classification, `accessibility.label`, `value` — move out of the Figma
block into `config/conventions/specs.yaml`, and the primitive promotion table is authored as
`config/conventions/figma.primitives.yaml` (ADR-075).

A workspace still holding `config/conventions.yaml` **stops with instructions** rather than being
silently ignored — in 0.28.0 it was not recognized as configured at all, so generation ran with
defaults and produced specs missing everything the file declared, without ever failing. The same
refusal covers the old `primitives.yaml` basename.

`specs migrate config` performs the whole move, including from the pre-0.28.0
`specs.config.yaml`, and seeds the code-platform files.

**`specs transform` is removed**, as is `config.pipeline` on the loaded config. `specs react` and
`specs webcomponents` replace it.

### Added

- **`specs react` and `specs webcomponents`** each emit one target whole — component, contract,
  stylesheet and stories — rather than asking for the pieces to be named in the right order.
  `--no-stories` omits the stories. Output lands in that target's own tree (`react/`,
  `webcomponents/`).
- **Roles emit native controls and their accessibility wiring** (ADR-067, ADR-068, ADR-086), for
  both targets. `settings.spec.roles` is the on-switch — off by default, so nothing changes until a
  workspace opts in. Controls (`button`, `togglebutton`, `link`, `disclosure`, `checkbox`, `switch`,
  `textbox`), announcements (`alert`, `status`, `progressbar`) and parts (`label`, `description`,
  `errormessage`, `indicator`, `panel`) are implemented; `value` and `placeholder` are concepts a
  `textbox` reads while collapsing, not roles that emit on their own. Any other role in the
  vocabulary stays inert rather than breaking. Roles that own a state — pressed, expanded,
  checked, value — generate real state management from the prop your `states` convention
  classifies, and degrade to a stub with a warning when no prop carries it. A part provided by a
  composed component (a field's label or error message) is wired across that boundary.
- **A Web Components target.** Lit custom elements with shadow DOM and native slots, driven by the
  same spec and the same CSS as React. Form controls participate in the page's `<form>` and take
  focus into the shadow root. Experimental; output shape may change without a breaking-change note.
- **`specs fetch --source <url>` fetches a Figma branch that is not in your config**, naming it
  after the branch and fetching the same data kinds as the file it branches from. Payloads land
  beside the library's as `<parent>-<branch>.file.json`, so a branch you compare a few times and
  throw away never needs a config edit.
- **CSS custom properties resolve from fetched library JSON** rather than from any one component.
- **Effects and gradients set on an element are emitted** — shadows, blurs and gradient fills
  declared directly rather than through a token, dropped until now.
- **`settings.spec.promotePrimitives` swaps raw layers in example content** for the design system
  components they stand in for. Off by default, and sent over `--from-bridge` so the plugin uses
  your table.
- **A primitive promotion table names which component each raw layer becomes** — matching a layer's
  style values against designated component props, so a text or container layer a designer drew by
  hand records as an instance of the component it stood for. Authored as
  `config/conventions/figma.primitives.yaml` (ADR-075).

### Changed

- **`css`, `cssvars`, `contract`, `stories` and `webcomponents-stories` are no longer names you
  invoke.** Each is part of what a target emits, and `css` in particular had no output location of
  its own once output moved into the platform trees.
- **`specs scan` retains the components a checked component composes.** A dependency is kept in the
  manifest even when its own dev status would not have selected it, so generating a checked
  component no longer produces a spec whose composed children are missing. The run reports how many
  were retained; `--include-all` bypasses the filtering entirely.
- **`specs scan --source <alias>` accepts a source fetched with `--source`**, resolving it from
  the payload on disk when config has no entry for it.
- **`specs generate --get-images` pulls images from the file the specs came from**, rather than
  always from the configured source — so specs generated from a branch get the branch's images.
- **The React and Web Components transformers now live in their own packages** —
  `@directededges/react-from-specs` and `@directededges/webcomponents-from-specs`, which the CLI
  consumes as dependencies. Both install with the CLI; there is nothing to add to a workspace.
- Emitted stylesheets and cssvars name the command that regenerates them, per target

### Removed

- **`specs transform`**, and `config.pipeline` on the loaded config. `specs react` and
  `specs webcomponents` replace it; `--no-stories` omits the stories.
- **`config/pipeline.yaml`.** `specs init` no longer seeds it and `specs migrate config` no longer
  writes one, dropping `config.transformers` rather than carrying it forward. A leftover
  `pipeline.yaml` produces a warning naming the commands that replaced it, and `specs migrate config`
  renames it out of discovery.
- Emit-time primitive binding resolution — `PlatformConventions.primitives` and its per-kind binding types. Which component a layer becomes is decided at capture (ADR-074)

### Fixed
- **A background image resolves from the stylesheet that references it.** Image assets moved to `assets/images/` at the workspace root when output split into platform trees, but the stylesheets kept emitting `url('../../_images/…')` — a path into the React or Web Components tree, where nothing has been written since. The depth is now derived from where each stylesheet lands, so a component and a subcomponent cannot drift apart
- **An angular gradient starts where the design starts it.** It was written with a 90-degree offset, on the premise that Figma's angular sweep begins at 3 o'clock and CSS's conic at 12. An angular gradient carries no angle (ADR-003) — the rotation it appears at is the node's, recorded as `rotation` and applied as a transform — so the offset turned the arc a second time and every gradient-stroked element painted its arc a quarter turn out
- **A gradient stroke paints the ring the design draws.** It was emitted as `border-color`, which cannot hold a gradient, so the surface painted flat — and `border-image`, the only gradient-capable border property, ignores `border-radius` and turns a circular element into a square frame. The ring is now a `::before` that covers the element, inherits its radius, and masks out its own middle: the element keeps its own background and declares no border, so the stroke costs no layout, the same as a solid one. A gradient arriving as a token reference is recognised by its `$type`, which previously said `color` for every styled paint
- A stroke no longer changes an element's size. Figma draws a stroke without costing the frame any space, at any alignment; a CSS border only stays inside when the element has an explicit size, so a component hugging its content came out as much as 2px larger than the design and its content sat a pixel in. Every stroke is an outline now, with an inside stroke pulled back over its own edge
- A text layer that truncates in the design truncates in the CSS. `maxLines` and `textOverflow` were carried in the spec and emitted nowhere: one line becomes `text-overflow: ellipsis` held on a single line, more than one becomes the line-clamp box

- Stylesheets no longer reference a variable Figma could not resolve. The engine writes a sentinel name for an unreadable variable, and that name derived into an ordinary custom property that nothing defines. A single property now writes `unset` instead — stating that the variant overrode it with something unreadable, so a base rule's value does not win — and a warning at the end of the run names the sentinel and its occurrence count
- Text components sized in the design now render at the height their type styles ask for, rather than a line short of it
- `scan` keeps the components a selected component is built from, instead of leaving them unchecked because they carry no dev status of their own
- `scan` leaves out the Examples sets and code-only-props sets a library keeps as authoring aids, including those filed in a hidden folder
- Loading a workspace with no `config/` no longer throws while resolving conventions

## [0.28.0] - 2026-09-04

Configuration is now three files that say different kinds of things — facts about your Figma library, choices your runs make, and the work your workspace runs — and `specs migrate config` moves an existing workspace over in one command. The split folder-per-component layout is now what `specs generate` writes without flags, since it is the shape every downstream command reads. And `scan` now records the dev status Figma actually set, so a component marked complete no longer looks identical to one nobody has touched.

### Breaking

**`specs.config.yaml` → a `config/` directory for conventions, settings and pipeline**, and
`specs migrate config` switches an existing workspace over.

The single file mixed two kinds of statement: facts about your Figma library that every
consumer of it must agree on, and choices this particular run makes. A wrong fact produces
incorrect output, while a different choice just produces different output — so they are
now three files that can be read, validated and reviewed apart. Every command that loads
configuration is affected, and a workspace that has not migrated gets an error naming the
file and the command that converts it rather than a silent fall back to defaults, because
the shape of your output depends on this file and ignoring it quietly would change what
you emit without saying so.

### Added

- **`specs migrate <subject>` — versioned workspace migrations.** `specs migrate config`
  reads `specs.config.yaml` (or `.json`) and writes `config/conventions.yaml`,
  `config/settings.yaml` and `config/pipeline.yaml`, then renames the source to
  `.migrated` so discovery stops finding it. `conventions.yaml` and `pipeline.yaml` are
  written only if the source configured them; `settings.yaml` is always written, because
  the layout flags have to be carried across explicitly (see below).
  - `--dry-run` reports what would change without writing.
  - `--source <path>` converts a file discovery would not find — a custom name, or one you
    pass to other commands via `--config`.
  - `--from <version>` pins the source version; `--list` shows what is registered.
  - The command is a registry, not a synonym for this one conversion: later migrations
    register alongside `config v1 → v2` rather than replacing it.
  - It writes to your workspace, which is why it is a command you run rather than
    something the loader does for you. Configuration is loaded by read-only commands and
    in CI, and a read path must not mutate a checkout.

### Changed

- **Configuration is discovered in `./config/`.** A directory is used when it holds at
  least one of `conventions`, `settings` or `pipeline` (`.yaml` or `.json`). `--config`
  now accepts that directory as well as a file path.
- **`specs init` scaffolds the three files** and refuses to run in a workspace that still
  has `specs.config.yaml`, pointing at `specs migrate config`. Scaffolding fresh defaults
  over a configured workspace would replace what it declares, and `migrate` would then
  refuse because `config/` exists.
- **The vocabulary changed with the split** — `format.figmaKeys` is now
  `conventions.figma.naming`, `processing.glyphNamePattern` is `conventions.figma.glyphs.match`,
  `format.output` is `settings.spec.format`, and the root `sources`, `dataDirectory`,
  `outputDirectory` and `output` blocks fold into `settings`. `specs migrate config`
  applies all of it; the [schema changelog](../schema/CHANGELOG.md) lists the mapping in full.
- **Spec metadata records conventions and settings separately**, so either half can be
  compared across specs on its own. Regenerating rewrites the `metadata` block of every
  spec file.
- **The split layout is now the default.** `specs generate` writes one folder per component
  holding `api`, `variants` and (when there are examples) `examples` files, without any
  flags. Everything downstream — `transform`, `analyze`, `render` — reads that layout, so
  it was the shape almost every workspace had to opt into by hand.
- **Layout flags are named for what they do.** `--split-components`, `--split-concerns` and
  `--use-subfolders` are replaced by `--combine-as-library`, `--combine-concerns` and
  `--no-subfolders`. Each turns a split off; an absent flag defers to the configured value
  rather than overriding it.
- **`specs migrate config` preserves the layout a workspace emits today.** The three flags
  defaulted to `false` in `specs.config.yaml` and default to `true` now, so migration
  writes all three out explicitly — including from a source that configured no `output`
  block. Deleting those three lines from `config/settings.yaml` is how a migrated
  workspace adopts the new default.
- **`specs init` no longer writes the three flags.** The generated `config/settings.yaml`
  shows them commented out at their defaults.
- **`transform`'s prerequisite tip** no longer names flags that no longer exist; running
  `specs generate` is now sufficient.

### Removed

- **`specs.config.yaml` and `specs.config.json` are no longer read.** They are still
  detected, but only to refuse with the command that converts them.
- **`~/.specs/config.yaml` — user-level configuration — has no equivalent.** Conventions
  describe a specific Figma library and settings describe a specific workspace; neither is
  a personal preference that should follow you between projects. Move what it declares
  into the workspace's `config/` directory and delete it.
- `--split-components`, `--split-concerns` and `--use-subfolders` on `specs generate`,
  replaced by the negative flags above.

### Fixed

- **`scan` records the dev status Figma actually set, including `COMPLETED`** — Every status
  on a node is carried through to the manifest's Dev Status column verbatim instead of being
  collapsed to `READY_FOR_DEV` or `NONE`, so a component marked complete is no longer
  indistinguishable from one nobody has touched. Selection is unchanged: `scan` still checks
  only `READY_FOR_DEV` rows by default, and `generate` still builds only what is checked.
- **A manifest row with an unfamiliar dev status is kept and left unselected, not dropped** —
  The parser previously accepted only two status values and silently discarded any row it
  could not match, so the component vanished from the run while the summary line still read
  as healthy. Such a row is now parsed, reported with a warning, and left unchecked.
- **`scan` and `generate` warn about manifest rows they cannot read** — Any line that looks
  like a component row but fails to parse now prints a warning naming the row instead of
  disappearing.

### Dependency updates

- **specs-schema 0.31.0** — the single `Config` type splits into `Conventions`, `Settings`
  and `Pipeline`, each authored and validated on its own; spec `metadata` records
  conventions and settings separately. A prop configuration can state `null` to leave a
  nullable prop unset, and a numeric variant prop now carries its closed set of values in
  authored order.
- **specs-from-figma 0.30.0** — a root that only wraps a slot now collapses when
  `collapsePrimitiveWrapper` is on; an instance example that hides a slot records it as
  unset rather than bound-and-hidden; and a code-only prop layer carrying both a content
  and a visibility binding is named from the binding it was extracted from, so a phantom
  prop no longer displaces the real one.



## [0.27.0] - 2026-08-17

Specs can now go back into Figma. `specs render` takes a spec you already have and builds
the component it describes in a connected Figma file — the reverse of `specs generate`, and
the other half of a round trip you can run and re-run as a spec changes.

### Added

- **`specs render` — build a component in Figma from a spec.** Point it at a spec file, a
  component folder, or a directory of them; with no argument it renders everything in your
  configured `outputDirectory`. Variants, styles, props, slots, subcomponents, and icons are
  all reconstructed, with tokens bound to the file's own variables and styles.
  - `--watch` re-renders on every save, so you can edit a spec and watch the component change.
  - `--overwrite` replaces a component of the same name. Without it, a name collision is an
    error rather than a silent deletion.
  - `--page <id>` renders onto a specific page instead of whichever one is open — worth using
    in any script, since the open page can move underneath you.
  - `--strict` fails the run when an element cannot be resolved, instead of producing a
    component with content missing.
  - `--timing` reports where the time went, phase by phase.
- **`specs bridge` — the connection render works over.** `start`, `stop`, and `status` for a
  local server the Figma plugin connects to. Figma cannot be reached from outside, so the
  plugin opens the connection and the CLI talks through it. Enable the CLI Bridge in the
  plugin, and `specs bridge status` will name the file it is connected to. Several Figma
  files can be connected at once; `--file <fileKey>` picks one, and in an interactive
  terminal you are offered a numbered list instead of an error.
- **`specs cache` — the lookup tables render needs.** Every component, icon, style, and
  variable name in your fetched data, resolved to what Figma needs to place it. Built from
  `specs fetch` output, refreshed with `--force`, or rebuilt in place with
  `specs render --refresh-cache`. A stale cache fails the render rather than rendering
  something subtly wrong.
- **`specs generate --from-bridge` — read a spec from what's selected in Figma.** A third
  source for `generate` alongside a fetched file and a manifest, with no REST fetch and no
  Figma token: select a component in a connected file and generate its spec directly. Your
  config governs the result, exactly as it does for a fetched generate, and the run leaves
  the Figma file untouched. Output follows the same `--output` / `--split-components` /
  `--split-concerns` resolution as every other source.
- **`specs fetch --only <name>` now narrows by data kind as well as by source.** `--only icons` re-downloads just the icon SVGs, deriving them from the file payload already on disk rather than pulling the whole file again; `--only variables,styles` skips the file entirely. A source alias still works as before, and the two combine (`--only library,icons`). A name that matches neither is an error listing both the configured aliases and the available kinds, rather than being quietly ignored.
- `format.figmaKeys` in the generated `specs.config.yaml` template — commented out at its `NONE` default, documenting the opt-in that enables the safe key grammar and Figma name preservation (ADR-066)
- `specs analyze keys` — reports Figma layer and property names a formatted key cannot reconstruct, written to `_analysis/keys.yaml`. Organized `byComponent` as a designer's checklist — each component splitting into `props` and `anatomy`, with an empty surface omitted — then `byCause` for systemic problems and `byName` for a name repeated across the library. Requires `format.figmaKeys` to declare a convention; empty under the `NONE` default (ADR-066)
- **`specs fetch` icons** — a fourth data kind alongside `file`, `variables`, and `styles`: fetch derives the library's icon glyphs from the downloaded file payload (no `scan` required) and downloads their SVG assets with stable kebab-case slugs.

### Changed

- CSS `overflow` output — keyed on the renamed `Styles.clipsContent`, so `overflow: hidden` / `overflow: visible` is emitted for the first time (ADR-069)

### Dependency updates

- **`@directededges/specs-schema` ^0.30.0** — specs can now record the name a designer sees in Figma alongside a formatted key, so a key that cannot reconstruct its original name no longer loses it. Number properties gained the same platform-extension capability every other property type already had, and the style that records whether an element clips its content is now spelled `clipsContent`.
- **`@directededges/specs-from-figma` ^0.29.0** — generated specs carry Figma names wherever a key diverges, and a name already well-formed in your key convention is kept as authored instead of being reformatted. Several sources of phantom variants are gone: slot content no longer records measured sizes or withdrawn host bindings as design intent, an invalid variant combination now names the combination that is actually missing, and elements that clip their content report it for the first time — expect regenerated specs to gain `clipsContent: true` on containers that clip, which is common rather than rare.


## [0.26.0] - 2026-08-07

Two new `specs analyze` reports help you understand a design system at scale. `specs analyze dependencies` maps how components compose one another — instances, slot constraints, and example compositions — so you can answer "what's the blast radius of changing this component?" and "which props does anyone actually use?" `specs analyze styling` now also flags tokens nobody references, surfacing dead variables and styles you can safely retire.

### Added

- **`specs analyze dependencies` — component dependency graph** — A new analyzer that builds a directed graph of how components compose one another from `instanceOf` references, answering "what is the blast radius of changing this component?" and "which of its props do consumers actually use?". Edges carry a kind — `instance` (placed instances), `slot` (`anyOf` constraints), `example` (`slotContentExamples` compositions) — and the blast-radius closure runs over `instance` edges only, with slot/example coupling reported separately as contract relations. Unmatched references become nodes flagged `external`; subcomponents collapse into their parent; split-concerns layouts (`variants.yaml`, `examples.yaml`) and `$nested` deep configurations are supported. Two aggregates land in `_analysis/` (extension follows `format.output`):
  - `dependencies.graph.{json|yaml}` — nodes with degrees, typed edges with element/slot/example labels, plus roots, leaves, cycles, and external counts.
  - `dependencies.byComponent.{json|yaml}` — per component: direct and transitive dependents/dependencies with min depth, contract relations, and `propUsage` — per prop: total configuration sites, per-consumer breakdown by section (`default`/`variants`/`examples`) with per-value site counts, and a value → consumers roll-up. Props no consumer configures appear with `configuredBy: 0`.
- **`specs analyze styling` now reports unused tokens** — A third aggregate report, `_analysis/styling.unused.{json|yaml}`, lists every token in the fetched foundations data (variables, color styles, text styles, effect styles) that no analyzed spec references, with a per-category `summary` of total/used/unused counts. Variables are matched by their collection-prefixed name (`Collection name/Variable name`), styles by name; grid styles are excluded. The report requires `{alias}.variables.json` / `{alias}.styles.json` in the data directory and is skipped when absent.

### Dependency updates

- **`@directededges/specs-schema` ^0.29.0** — Numeric properties can now be marked nullable (`NumberProp.nullable`), matching strings, slots, and images. Horizontal text alignment now uses logical inline-axis direction (`START`/`END`/`CENTER`/`JUSTIFY`) instead of physical `LEFT`/`RIGHT`/`JUSTIFIED`, so generated specs read correctly regardless of writing direction.
- **`@directededges/specs-from-figma` ^0.28.0** — Horizontal text alignment extraction now emits the new logical directions. Code-only text props whose default is only whitespace are recognized as empty placeholders instead of literal example content. Several extraction bugs are fixed: slot resolution for unpublished local components, gradient center coordinates, number-named layers, and anatomy/element ordering.

## [0.25.0] - 2026-07-16

Generated specs can now include the images your components actually use. Enable `processing.images` in config and image fills emit as typed `backgroundImage` values backed by a per-component `images` registry; then run `specs generate --get-images` to download each referenced image once into an `_images/` folder and point every registry entry at a real file. Text truncation (`textOverflow`, `maxLines`) is now captured on text elements, rotated elements keep their sub-degree precision, and `specs generate` output is quieter — per-file overwrite warnings collapse into a single summary line.

### Added

- **Image config surface (ADR-063)** — `processing.images` is validated when present (presence is the on-switch): `backgroundImage` coerces to a literal boolean, `sourceProps` must be a non-empty array of strings (trimmed), and `imageComponent` requires a non-empty `sourceProps` (its forwarding target is `sourceProps[0]`) — invalid members are dropped with warnings. The images registry joins the *examples* concern under `--split-concerns` (emitted in `examples.yaml`, counted toward whether that file is written).
- **`specs generate --get-images` (ADR-063 resolution phase)** — Resolves unresolved registry entries (Figma identity in `$extensions['com.figma'].imageHash`, no `src`) into real files. Calls Figma's Get Image Fills endpoint (requires `FIGMA_TOKEN` and a configured source key), downloads each distinct image once, writes `_images/<imageHash>.<ext>` inside the output directory (format detected from magic bytes: png/jpg/gif/webp), and adds `src` to each entry — a path relative to the referencing spec file (`_images/...`, or `../_images/...` in per-component-folder layouts). The Figma identity survives for reverse-direction tooling; `$image` pointers are untouched; temporary S3 URLs are never persisted; unresolvable hashes stay unresolved with a warning.

### Changed

- **`specs generate` write output simplified** — Per-file "Overwriting existing file" warnings now collapse into a single summary line instead of one per file, and the redundant "✓ Saved to"/"✓ Generated N files" success echo has been removed.

### Dependency updates

- **`@directededges/specs-schema` ^0.28.0** — Adds the image vocabulary generated specs now use: the `backgroundImage` style, the per-component `images` registry, image-typed props, image bindings for forwarding into nested instances, and the `Config.processing.images` block. Also adds `textOverflow`/`maxLines` for text elements, and fixes several false validation failures — color token references with resolved color values, subcomponent `source` identity, and collapsed-root `originalName` provenance now validate cleanly, while `$nested` configurations with an empty path are correctly rejected.
- **`@directededges/specs-from-figma` ^0.27.0** — Implements image detection: image fills on containers emit `backgroundImage` entries into the `images` registry instead of being silently dropped, image-source props re-type to image props, and a designated image component forwards images into the instances that render them. Text elements now carry `textOverflow` and `maxLines`, and rotated elements no longer lose sub-degree precision in CLI output (restoring parity with the plugin).

## [0.24.0] - 2026-07-04

`specs transform` gains two new transformers — `react` and `stories` — that scaffold a working React component and a matching Storybook page directly from the spec, plus a `--components` filter to scope a run to specific components. The `contract` and `css` transformers pick up complementary additions (slot visibility rules, structural CSS fixes) to support the new component scaffolding. Generated filenames are now prefixed with the component name for clarity outside the folder tree — a breaking change for any tooling that hardcodes the old unprefixed filenames.

### Added

- **`react` transformer** — Emits a working React component (`generated/react/{Component}.scaffold.tsx`) with BEM markup from the merged layout tree, `data-*` variant attributes, ARIA state attributes, and slot/element rendering gated on the visibility rules from `contract`. Also seeds a one-time authored copy into `src/react/{Component}.tsx` plus empty `{Component}.extensions.css` and `{Component}.proposed.css` files — created once, never overwritten on subsequent runs. Subcomponents get their own scaffold and seeded authored files under their own subfolder. Instance-typed elements render as a placeholder comment (not yet implemented). Requires `variants.yaml`; components without it are skipped with a warning.
- **`stories` transformer** — Emits a Storybook CSF page (`generated/react/{Component}.stories.tsx`) with a `Default` story plus one story per variant configuration expressible through props. Imports the **authored** component seeded by `react`, not the regenerated scaffold, so Storybook reflects implementation changes. Meta args combine the contract's `Defaults` with example values for string/slot props. Variants driven purely by browser-fired states (`:hover`, `:active`) are skipped, since they have no corresponding prop. Also requires `variants.yaml`. Subcomponents get their own stories file, importing their own authored component.
- **`contract` transformer emits `Slots` and `SlotRules`** — When `variants.yaml` is present, the contract now also emits a `{Component}Slots` interface and a `{Component}SlotRules` const describing which anatomy elements are content-injection points and when each renders (`always`, `whenTrue`, `whenNotNull`, `whenValue`). Consumed by the `react` transformer to gate element rendering. Slots come from anatomy `slot` elements (typed `unknown`) and bound `text` elements (typed `string`); a slot is required only when its rule is `always`.
- **`transform --components <keys...>`** — Scopes a `specs transform` run to specific component folders instead of every component discovered in the output directory. Unknown keys log a warning and are skipped.

### Changed

- **`css` transformer now handles structurally-absent elements and stacking/containing-block fixes** — Elements present in some variant layouts but absent from the default layout are now hidden at the base (`display: none`) and un-hidden only under the variant selectors that include them. Elements with `position: ABSOLUTE` now get their layout parent promoted to `position: relative` (establishing a containing block), and that parent's non-absolute siblings also get `position: relative` so DOM paint order matches Figma's layer order instead of the absolute element covering static siblings. Both derived automatically from comparing default vs. variant layouts — no configuration needed.
- **Generated transform output filenames are now prefixed with the component name** — `contract.ts` → `{Component}.contract.ts`, `styles.css` → `{Component}.styles.css`, and the new `react`/`stories` output follow the same convention (`{Component}.scaffold.tsx`, `{Component}.stories.tsx`). Subcomponent output is prefixed with just the subcomponent's own name (e.g. `Group.contract.ts`), not the parent's, since the subfolder already disambiguates it. This is a breaking rename for anything that reads the previous unprefixed filenames directly.
- **Clearer `transform` prerequisite guidance** — The "no specs directory" and "no component directories" error messages no longer suggest `--use-subfolders`, which has no effect once `--split-concerns` is set. The correct prerequisite is `specs generate --split-components --split-concerns`.

### Dependency updates

- **`@directededges/specs-from-figma` ^0.26.0** — Fixes a casing bug where variant `configuration` values, instance `propConfigurations`, and `invalidVariantCombinations` were being reformatted (e.g. `Error` → `error`) while enum values and defaults were not, causing per-variant style overrides and invalid-combination checks to silently fail to match. Also fixes default slot content being pruned away when the slot itself is hidden by a conditional visibility prop — generated specs no longer lose default content for these slots.


## [0.23.0] - 2026-07-01

Specs generated by the CLI now capture dashed stroke styling and record where each subcomponent lives back in the source Figma file — both come from upstream engine and schema updates, with no CLI-side changes required to pick them up.

### Changed

- **Generated specs now include dashed stroke data** — Any element with a dashed (not solid) stroke now emits `strokeDashPattern` in its styles, typed as `{ dash, gap }`. Previously dashed strokes fell through as unrecognized styling and were dropped from output.
- **Subcomponent entries now include their Figma source location** — Each entry under `subcomponents` in generated specs now carries a `source` field (`pageId`, `nodeId`, `nodeType`) pointing back to the originating Figma node.

### Dependency updates

- **`@directededges/specs-schema` bumped to `^0.27.0`** — Adds the `StrokeDashPattern` type backing dashed stroke output and `SubcomponentSource` backing the new subcomponent `source` field.
- **`@directededges/specs-from-figma` bumped to `^0.25.0`** — Implements dashed stroke extraction (ADR-059) and subcomponent source population (ADR-060). Also stops reformatting VARIANT enum values and defaults, so generated specs now match Figma's raw variant option strings exactly.


## [0.22.0] - 2026-06-22

Label and icon components can now produce cleaner specs when `collapsePrimitiveWrapper` is enabled — a plain frame wrapping a lone text or glyph element is stripped out and the primitive becomes the spec root. This release also fixes `specs fetch` crashing on large Figma files and adds clearer diagnostic output for 403 access errors.

### Added

- **`collapsePrimitiveWrapper` support wired into the CLI** — The config loader defaults `Config.processing.collapsePrimitiveWrapper` to `false` when absent, and the `init` template includes it as a commented-out option with a description of its behavior.

- **Improved 403 error guidance in `fetch`** — The access-denied error message now includes two additional diagnostic bullets: one for SAML/SSO-enforced orgs (personal access tokens are blocked; use OAuth or ask your admin to allow PATs — links to `https://www.figma.com/developers/api#oauth2`), and one clarifying that a 403 means the file exists but the account lacks access (e.g. file is in personal drafts or a restricted team). Running `specs fetch --verbose` now also prints the resolved file key in the error output.

### Fixed

- **`fetch` streams large Figma files to disk instead of buffering in memory** — Previously, `specs fetch` read the entire Figma API response into a JavaScript string before writing it. Files large enough to exceed Node's ~512 MB string limit crashed with `Cannot create a string longer than 0x1fffffe8 characters`. The response body is now streamed directly to a temporary file and renamed into place only on success, so arbitrarily large files are handled without memory pressure and a failed mid-download leaves no partial file behind.

### Dependency updates

- **`@directededges/specs-schema` bumped to `^0.26.0`** — Adds `Config.processing.collapsePrimitiveWrapper` (boolean, default `false`), enabling the new primitive wrapper collapse feature for label and icon components.
- **`@directededges/specs-from-figma` bumped to `^0.24.0`** — Implements wrapper collapse: strips plain container frames around a single text or glyph child and promotes the leaf to spec root. All-or-nothing per component — every variant must qualify.


## [0.21.0] - 2026-06-15

Two bugs in the `css` transformer and `analyze` command are fixed. The `css` transformer now correctly emits selectors for enum-valued state variants (previously silently skipped when no explicit `value` was set). The `analyze` command now respects `format.output` for the `props` and `styling` analyzers instead of hardcoding file formats. Upstream: `specs-schema` v0.25.0 renames `SlotProp.minItems`/`maxItems` to `minChildren`/`maxChildren` and `specs-from-figma` v0.23.0 reads slot constraints natively from Figma's `slotSettings` API.

### Fixed

- **CSS transform now emits styling for enum-valued state variants** — When a state in `config.processing.states` maps a prop without an explicit `value` (e.g. `selected: { prop: selected }`), variants whose enum value matches the concept name (case-insensitively, like `Selected=Selected`) now produce CSS selectors. Previously these variants were silently skipped, causing selected-state styling to be missing from `styles.css`.

- **`analyze` command respects `format.output` for props and styling (#151)** — `props` and `styling` analyzers now write `.json` or `.yaml` output files (and use the matching serializer) based on `config.format.output`. Previously both were hardcoded: `props` always wrote YAML, `styling` always wrote JSON.

### Dependency updates

- **`@directededges/specs-schema` bumped to `^0.25.0`** — `SlotProp.minItems`/`maxItems` renamed to `minChildren`/`maxChildren` (aligns with Figma's native `slotSettings` API). `Metadata.generator.version` corrected from `number` to `string`.
- **`@directededges/specs-from-figma` bumped to `^0.23.0`** — Slot constraints (`minChildren`, `maxChildren`, `anyOf`) now read from Figma's native `slotSettings` when present; libraries using Figma's built-in slot configuration no longer need code-only props for constraints. Legacy `{slot} minItems`/`maxItems` prop names still accepted.

## [0.20.0] - 2026-06-07

Introduces the `specs analyze` command with two analyzers: `props` (cross-library prop governance aggregate) and `styling` (token usage dictionary, moved from transforms). Extends the `css` and `contract` transformers with subcomponent support, a configurable CSS rule pipeline, and the `border-shift-inset-shadow` rule. Refines `css` output: boolean props emit presence selectors and disabled guards wrap hover/active.

### Added

- **`specs analyze` command** — New command for on-demand analysis passes over component specs. Accepts one or more analyzer names as positional arguments (`specs analyze props`, `specs analyze props styling`). Output goes to `_analysis/` by default; override with `--analysis <path>`. No config key — analyzers are run on demand, not as part of the regular transform pipeline.

- **`props` analyzer** — Reads every component's `api.yaml` and produces `_analysis/props.yaml`: a cross-library aggregate with six sections — summary counts, prop name frequency, enum discordance (same prop name, divergent value sets), boolean naming patterns, API surface per component, and a slot inventory. Designed as structured input for LLM-assisted API governance analysis.

- **`styling` analyzer** — Moved from the transform registry to the analyzer registry. Writes `_analysis/styling.byComponent.json` and `_analysis/styling.byToken.json` (previously written to `_dictionary/`). Invoke with `specs analyze styling`.

- **`css` transformer: subcomponent support** — For each entry in `variants.yaml`'s `subcomponents` map, emits a `styles.css` inside a dedicated subfolder named after the subcomponent key (e.g. `dsActionList/group/styles.css`). BEM selectors are scoped to the subcomponent's own kebab-case class name (e.g. `.group`, `.group__text`). Subcomponent subdirs are created automatically.

- **`contract` transformer: subcomponent support** — For each entry in `api.yaml`'s `subcomponents` map, emits a `contract.ts` inside a dedicated subfolder named after the subcomponent key (e.g. `dsActionList/group/contract.ts`). Interface and enum type names are prefixed with both the component and subcomponent name (e.g. `DsActionListGroupProps`). Subcomponent subdirs are created automatically.

- **`css` transformer: configurable rule pipeline** — The `css` transformer now accepts a `rules` list under its transformer options. Rules run as pre-passes on the structured variants data before CSS emission, enabling semantic rewrites that require cross-variant context. Configure per-component in `specs.config.yaml`:
  ```yaml
  transformers:
    - name: css
      rules:
        - border-shift-inset-shadow
  ```

- **`css` transformer: `border-shift-inset-shadow` rule** — Eliminates layout shift from border-width changes across variants. Detects elements whose `strokeWeight` or `strokes` change in any variant (INSIDE strokes only), rewrites the default block to reserve space with a transparent border (`border: Npx solid transparent`), and rewrites variant stroke changes to `box-shadow: inset 0 0 0 Npx <color>`. OUTSIDE and CENTER strokes are unaffected (they use `outline`, which is already layout-safe).

### Changed

- **`css` transformer: presence selectors for boolean props** — Data attribute selectors for variant props whose value is a JS boolean `true` now emit `[data-x]` (presence) instead of `[data-x="true"]` (value). String-valued props (e.g. `checked: "checked"`, `checked: "indeterminate"`) continue to emit value selectors. Matches the TSX idiom `data-x={value || undefined}`.

- **`css` transformer: `:not(:disabled)` guard on hover/active** — When the `disabled` concept is configured in `processing.states`, `:hover` and `:active` selectors (including compound variants like `[data-checked="checked"]:hover`) are automatically guarded with `:not(:disabled):not([aria-disabled="true"])` to prevent interaction styles from applying to disabled elements.

### Removed

### Dependency updates

- No upstream dependency changes since 0.19.0. Continues to reference `@directededges/specs-schema ^0.24.0` and `@directededges/specs-from-figma ^0.22.0`.

## [0.19.0] - 2026-06-05

Introduces the `specs transform` command and three transformers: `contract` (typed Props interface + Defaults), `css` (BEM stylesheet with token vars and concept-driven state selectors via `processing.states`), and `styling` (token usage dictionary). Specs generated by the CLI now correctly identify themselves in `metadata.generator` instead of reporting the Figma plugin. Upstream: `specs-from-figma` v0.22.0 adds `RestFoundations.generator` for caller identity and fixes `INSTANCE` width/height variable bindings; `specs-schema` v0.24.0 adds `Config.transformers`, `workspace.schema.json`, and `Config.processing.states`.

### Added

- **`specs transform` command** — Discovers component subfolders under the output directory (each must contain `api.yaml`) and runs one or more named transformers against every component. Transformer names resolve in priority order: positional arguments → `config.transformers` → CLI default (`contract`). Accepts `-o/--output`, `--config`, and `--verbose` options. Closes DirectedEdges/specs#137

- **`contract` transformer** — Emits `contract.ts` per component: a typed `Props` interface (enum union types, nullable types, slot props excluded) and a `Defaults` const (`satisfies Props`) for every prop with a declared default. Default transformer when none are specified. Closes DirectedEdges/specs#137

- **`css` transformer** — Emits `styles.css` per component from `variants.yaml`. Default element styles become root/BEM-child selectors; variant configurations become `[data-propName="value"]` attribute selectors (camelCase prop names kebabized); multi-prop configurations produce compound selectors. Token references resolve to `var(--)` based on `config.format.tokens`: path-derived kebab for `TOKEN`/`TOKEN_NAME`/`FIGMA_NAME`; verbatim for `FIGMA_SYNTAX_WEB` vars that already start with `--`; `$cssVar` field or path derivation for `CUSTOM`. Closes DirectedEdges/specs#139

- **`styling` transformer** — Emits `styling.json` per component: token/style usage grouped by category (`variables`, `colorStyles`, `textStyles`, `effectStyles`), each row recording `name`, `appliedAs`, and `appliedTo` (anatomy element → occurrence count). After all components run, `finalize()` writes two aggregate files to `_dictionary/`: `styling.byComponent.json` (all components combined) and `styling.byToken.json` (token-first index: token name → components/elements using it). Subcomponents appear as dot-separated keys. Closes DirectedEdges/specs#138

- **`config.transformers` block in `init` config template** — `specs init` now generates a commented-out `transformers:` block showing all three transformers, ready to uncomment.

- **`processing.states` support in `css` and `contract` transformers** — Both transformers now read `config.processing.states`, a concept-keyed map that classifies Figma variant props as semantic states. The `css` transformer emits real CSS pseudo-classes (`:hover`, `:active`, `:focus-within`) and ARIA attribute selectors (`[aria-disabled="true"]`, `[aria-invalid="true"]`) for classified props instead of `data-*` attribute selectors. The `contract` transformer omits browser-driven props from generated Props interfaces automatically — no additional config flag required. `prop` and `value` bridge any naming gap between library conventions (e.g. `isDisabled`, `pressed`) and canonical concept names. Absence of `processing.states` is backward-compatible: all props continue to emit as `data-*` selectors and appear in contracts unchanged.

### Fixed

- **`metadata.generator` now correctly identifies the CLI** — Previously, specs generated by the CLI reported the Figma plugin name, version, and URL in `metadata.generator`. The CLI now passes `{ name: '@directededges/specs-cli', version, url }` via `RestFoundations.generator`, and the version is stamped from `__SPECS_CLI_VERSION__` injected at build time. Closes DirectedEdges/specs#133

### Changed

### Removed

### Dependency updates

- **`@directededges/specs-schema` → `^0.24.0`** — adds `Config.transformers` (flat array, replaces `config.transform.transformers`), `workspace.schema.json` for IDE validation of `specs.config.yaml`, and `Config.processing.states` (`Record<string, VariantStateEntry>`) for concept-keyed variant state classification.
- **`@directededges/specs-from-figma` → `^0.22.0`** — `RestFoundations.generator` lets the CLI supply its own identity to `metadata.generator`; fixes `INSTANCE` width/height variable bindings; color `components` values rounded to 4dp.


## [0.18.0] - 2026-05-29

Hardens license-key validation to hard-fail on transient errors and improves actionable error messages for stale or inaccessible Figma file keys.

### Fixed

- **`generate` no longer silently produces free-tier output when a license key can't be validated (#119)** — if a key was supplied (via `-l`, `SPECS_LICENSE_KEY`, or `ANOVA_LICENSE_KEY`) but the license check could not be completed — a transient proxy/network failure or a rate-limit (e.g. the upstream validator returning 429) — the run previously fell back to FREE and wrote free-tier specs under a valid paid key, with only an easily-missed status line. `generate` now hard-fails on these transient states (`network-error`, `error`, and a future `rate-limited`) with an actionable message ("retry in a few seconds, or remove the key for free-tier output") and a retryable exit code (`NETWORK_ERROR`, or `RATE_LIMIT` once the validator distinguishes it). Definitive key rejections (`invalid`/`removed`/`expired`) still fall back to free-tier output as before.
- **Actionable `fetch`/`generate` error messages for stale or inaccessible Figma file keys (#125)** — a `fetch` that hit a 404 previously surfaced only `HTTP 404 while fetching <alias>.<kind>`, with no hint that the cause was the file key pinned in config. The 404 case now explains that the configured key is likely stale or out of reach (file moved/deleted/recreated, or the token can't open it) and points at `sources.<alias>.key` in the config file. Auth failures are split: 401 reports a missing/invalid/expired `FIGMA_TOKEN` and where to set it (`.env`), while 403 reports valid-but-no-access and points at the same config key. In `generate`, a missing source `.file.json` now tips the user to run `specs fetch` or check `sources.<alias>.key`.

### Dependency updates

- **`@directededges/specs-from-figma` ^0.20.0 → ^0.21.0** — SLOT elements now evaluate the same container-surface styles as frames: auto-layout config, strokes, padding, and corner-smoothing. Slot styling in generated specs is more complete.
- **`@directededges/specs-schema` ^0.22.0** — no version change.


## [0.17.0] - 2026-05-23

Surfaces the new composition/examples model to CLI users: config loading now accepts `include.defaultSlotContent` and the `processing.instanceExamples` block, so generated specs can include slot-content examples and pre-configured instance examples (both Pro-gated). `--split-concerns` gains a third `examples.yaml` output for these examples, and a fix ensures they're no longer silently dropped when splitting concerns.

### Added

- **Examples config (ADR-050)** — `ConfigLoader` now accepts the new `include.defaultSlotContent` flag (added to the include allowlist) and validates `processing.instanceExamples` (`scope` ∈ `PAGE`/`FILE` with `PAGE` fallback; `match` required; `exclude`/`parentNames` array-checked), passing them through to the engine. `instanceExamples` output is driven by the **presence** of `processing.instanceExamples` (no `include.instanceExamples` flag), mirroring `subcomponents`. Both example features are Pro-gated — silently omitted on the free tier. Surfaces `slotContentExamples`/`instanceExamples` generation to CLI users.

### Changed

- **`--split-concerns` now emits a third `examples.yaml`** — slot-content and instance examples are written to `examples.yaml` (per-concern mode) or `<component>/examples.yaml` (combined mode), alongside `api.yaml` and `variants.yaml`. The file is emitted only when at least one component has examples, and components without examples are omitted from it.

### Fixed

- **`--split-concerns` no longer drops examples** — `slotContentExamples` and `instanceExamples` (component- and subcomponent-level) were assigned to neither the `api` nor `variants` concern, so `--split-concerns` silently discarded them, leaving the `$slotContent` references in `default`/`variants` dangling. They are now routed into `examples.yaml`.

### Removed

### Dependency updates

- **`@directededges/specs-schema` ^0.21.0 → ^0.22.0** — adds the composition and slot-content model (ADR-042, 046–052): `Composition`, `SlotContent`, and the universal `SlotContentRef` (`{ $slotContent }`) pointer, plus `Component.slotContentExamples` and `Component.instanceExamples`. Specs can now carry named slot-content examples and documented instance examples, and `Config` gains `processing.instanceExamples` (example detection) and `include.defaultSlotContent` (output gate).
- **`@directededges/specs-from-figma` ^0.19.0 → ^0.20.0** — detects and emits slot-content examples (de-duplicated across variants and slots) and instance examples (pre-configured usages of a component), both Pro-gated. REST page/file-scoped discovery now correctly finds candidates under `CANVAS` nodes, and a plugin-only hashing bug that collapsed all slot fills into a single example is fixed.


## [0.16.0] - 2026-05-22

Adds the platform code-syntax token profiles (`FIGMA_SYNTAX_WEB/IOS/ANDROID`) to config loading and templates, so specs can emit each Figma variable's per-platform code syntax. Picks up upstream transformer improvements: conditional-visibility boolean prop exposure, detection of subcomponents nested inside sections/frames, and a fix for SLOT properties that previously leaked raw GUID objects into output.

### Added

- **Platform code-syntax token profiles (ADR-051, DirectedEdges/specs#103)** — `format.tokens` now accepts `FIGMA_SYNTAX_WEB`, `FIGMA_SYNTAX_IOS`, and `FIGMA_SYNTAX_ANDROID` in config loading and templates, surfacing the platform code-syntax profiles to CLI users. The transformer (specs-from-figma) emits each variable's Figma `codeSyntax` for the selected platform, falling back to the standard token output when a platform has no code syntax defined.

### Dependency updates

- **`@directededges/specs-schema` ^0.20.0 → ^0.21.0** — adds the `FIGMA_SYNTAX_WEB/IOS/ANDROID` `format.tokens` profiles.
- **`@directededges/specs-from-figma` ^0.18.0 → ^0.19.0** — serializes the new platform code-syntax profiles from Figma `codeSyntax`; specs now expose a boolean-prop reference for conditional visibility bindings; subcomponents nested inside sections/frames are now detected under `subcomponents.scope: PAGE`; SLOT properties no longer emit raw GUID objects into output.


## [0.15.1] - 2026-05-20

Patch release fixing the `scan` → `generate` round-trip. `generate` now accepts the v2 (markdown-table) manifests that `scan` has emitted since 0.15.0, restoring the documented workflow.

### Fixed

- **`generate` now accepts v2 (table) manifests** — `generate`'s source auto-detection only recognized the legacy v1 checkbox-list format (`- [`), so any manifest produced by `specs scan` in 0.15.0 failed with `Error: Unrecognized source format`, breaking the documented `scan && generate` round-trip. `generate` now detects v2 manifests via the `**Scan format version:**` header and dispatches to `ManifestParserV2`, while continuing to support v1 manifests and raw JSON files. ([#101](https://github.com/DirectedEdges/specs/issues/101))
- **Escaped pipes in component names round-trip** — `scan` escapes `|` as `\|` in manifest table cells; `ManifestParserV2` now unescapes them so names like `Toggle | On/Off` parse back to their literal form.

### Dependency updates

- No upstream dependency changes since 0.15.0. Continues to reference `@directededges/specs-schema ^0.20.0` and `@directededges/specs-from-figma ^0.18.0`.

## [0.15.0] - 2026-05-15

`scan` now drives curation from Figma's **Ready for Dev** signal and merges intelligently with prior manifests, preserving manual edits except where Figma's devStatus has changed. Introduces a new v2 manifest format with automatic migration from v1.

### Added

- **Ready-for-Dev curation in `scan`** — Components with `devStatus: READY_FOR_DEV` are now checked by default. Libraries with no devStatus signal anywhere fall back to the legacy heuristic.
- **Manifest merge on rescan** — Re-running `scan` preserves manual checkbox edits unless `devStatus` changed for a row (Figma wins on flips). `--keep-checks` locks manual edits regardless of devStatus changes; `--reset-checks` ignores the prior manifest entirely.
- **Glyphs section in scan manifest** — When `config.processing.glyphNamePattern` is set, top-level components matching the pattern are routed to a read-only `## Glyphs` section after `## Components`. Glyph rows have no checkboxes and are excluded from `specs generate`. The section is omitted when no matches are found. Pattern matching reuses the same `{i}`-placeholder semantics as the engine's glyph detection.
- **v2 manifest format** — New markdown-table format with a `Dev Status` column, `**Scan format version:**` header, and `**File last modified:**` metadata. Legacy v1 (checkbox-list) manifests are detected and migrated automatically.

### Changed

- **Docs updated** — `cli/commands/scan.md`, `cli/getting-started.md`, and `cli/workflows.md` reflect the new curation flow and manifest format.

### Dependency updates

- No upstream dependency changes since 0.14.0. Continues to reference `@directededges/specs-schema ^0.20.0` and `@directededges/specs-from-figma ^0.18.0`.


## [0.14.0] - 2026-05-15

Dependency-only release that picks up specs-from-figma 0.18.0. No CLI source changes.

### Dependency updates

- **@directededges/specs-from-figma 0.18.0** — Restores ~170 invalid variants previously dropped by the empty-variant filter, accounting for the bulk of test-round 0009 parity diffs. Fixes a `figma.mixed` Symbol crash on text nodes with mixed text styles. `TEXT` elements now emit explicit size styles (`width`, `height`, `minWidth`, `minHeight`, `maxWidth`, `maxHeight`); `GLYPH` elements now emit shadow/blur effects and aspect-ratio constraints alongside their fill color.

## [0.13.1] - 2026-05-08

Patch fix for `--split-concerns` output shape.

### Fixed

- **`props` defaults to `{}` instead of `[]` when a component has no props (#84)** — `splitComponentByConcern` and `extractApiFromSubcomponents` were filling missing `props` with an empty array, producing output that violated the schema (`Props` is an object). Components with no props (e.g. a divider) now emit `props: {}`. The `ComponentApiData` and `SubcomponentApiData` interfaces are corrected to type `props` as `Record<string, any>`.


## [0.13.0] - 2026-05-06

Adds configurable color output format (`config.format.color`) with nine options from hex strings to structured DTCG Color objects. Fixes EISDIR crash when outputDirectory targets a directory, and corrects config template URLs.

### Added

- `config.format.color` — validates and normalizes the new `ColorFormat` option (`HEX`, `HEXA`, `RGB`, `RGBA`, `HSLA`, `HSB`, `OKLCH`, `OKLAB`, `OBJECT`); defaults to `HEX`. Config template updated with inline docs. (ADR 043)

### Fixed

- **EISDIR when outputDirectory is a directory in single-file mode (#34)** — When `outputDirectory` pointed to an existing directory (e.g. from a prior `--split-components` run), `specs generate` without split flags crashed with EISDIR. Now appends `library.{format}` as the default filename.
- Config template URLs now point to the doc site (`directededges.github.io/specs/config/...`) instead of 404ing GitHub raw paths (#43)

### Dependency updates

- **@directededges/specs-schema 0.20.0** — New `Config.format.color` option typed as `ColorFormat`. `ColorValue` renamed to `ColorObject`. `ColorStyle`, `Shadow.color`, and `GradientStop.color` widened to accept formatted color strings alongside structured objects and token references.
- **@directededges/specs-from-figma 0.17.0** — Ten bug fixes: INSTANCE_SWAP prop resolution now correctly resolves names, strips glyph patterns, and formats keys; `visible: true` no longer leaks into default variant output; auto-layout fallback elements emit correct width/height; glyph fill colors on nested instances now resolve to token references instead of raw hex. RAW colors emit structured `ColorValue` objects per ADR-009.


## [0.12.2] - 2026-04-28

Dependency update: picks up constraint-based layout positioning from specs-schema 0.19.0 and specs-from-figma 0.16.0. Also fixes glyph `instanceOf` leaking into variant output.

### Dependency updates

- **@directededges/specs-schema 0.19.0** — Positioning properties `x`, `y`, and `layoutPositioning` are replaced by constraint-based equivalents: `position` (`'AUTO' | 'ABSOLUTE'`), `top`, `bottom`, `start`, `end`, `centerHorizontalOffset`, and `centerVerticalOffset`. Offset values are pixel numbers for MIN/MAX/CENTER/STRETCH constraints and percentage strings (e.g. `"25%"`) for SCALE constraints.
- **@directededges/specs-from-figma 0.16.0** — Specs now emit constraint-based positioning instead of raw pixel coordinates. A new `postEvaluate` pipeline step ensures positioning values are computed before variant differencing, so variant diffs correctly capture position changes. Fixes glyph elements incorrectly emitting `instanceOf` in variant output, and SCALE constraints now emit both start and end percentages.

---

## [0.12.1] - 2026-04-24

Dependency patch: picks up specs-from-figma 0.15.1 subcomponent indexer propagation fix.

### Dependency updates

- **@directededges/specs-from-figma 0.15.1** — Fixed subcomponent indexer propagation: `getMainComponentAsync()` now correctly sets the indexer on parent COMPONENT_SET nodes, eliminating "[RestInstanceNode] No indexer set" warnings during subcomponent discovery.

---

## [0.12.0] - 2026-04-24

Dependency update: picks up specs-schema 0.18.0 layout property renames and specs-from-figma 0.15.0 bi-axial spacing model.

### Dependency updates

- **@directededges/specs-schema 0.18.0** — Layout alignment properties renamed from Figma axis terminology to platform-neutral names: `primaryAxisAlignItems` → `mainAxisAlignment`, `counterAxisAlignItems` → `crossAxisAlignment`, `counterAxisAlignContent` → `wrapAlignment`, `layoutWrap` → `wrap`. `counterAxisSpacing` consolidated into a bi-axial `itemSpacing` model. `layoutMode` narrowed from generic style to strict `'NONE' | 'HORIZONTAL' | 'VERTICAL'` enum.
- **@directededges/specs-from-figma 0.15.0** — Wrap-enabled auto-layout frames now emit bi-axial `itemSpacing` with `horizontal`/`vertical` fields instead of separate `itemSpacing`/`counterAxisSpacing` keys. Alignment values remapped from Figma terminology (`MIN` → `START`, `MAX` → `END`). `wrapAlignment` is only emitted when `wrap: true`, stripped as dead otherwise.

## [0.11.0] - 2026-04-16

Fix: config file split options (`splitComponents`, `splitConcerns`, `useSubfolders`) were ignored because Commander's explicit `false` default shadowed the config values. Also makes `generate` and `scan` runnable with zero arguments using a default file path derived from config.

### Added

- **`generate` now runs without arguments.** When no source argument is provided, `generate` resolves the manifest path to `{dataDirectory}/{alias}.manifest.md` using the source alias from `specs.config.yaml` (prefers `library`, otherwise the first source alias whose `data` includes `file`). Running `specs generate` with no flags now uses this default manifest plus `outputDirectory` from config — matching the zero-arg ergonomics of `scan` and `fetch`. If no source alias has `data: [file]`, an error suggests running `specs scan` first.
- **`scan` now runs without arguments.** The `<file>` positional argument is now optional. With one source configured in `specs.config.yaml` (whose `data` includes `file`), `specs scan` auto-resolves `{dataDirectory}/{alias}.file.json`. An explicit file path still works and takes precedence.
- **`scan --source <alias>` flag.** When two or more sources in `specs.config.yaml` have `data: [file, ...]`, `scan` fails loudly with the list of available aliases and requires `--source <alias>` to disambiguate. Passing both `[file]` and `--source` is rejected as a conflict. This stricter convention (vs. `generate`'s preference-based fallback) prevents silent behavior changes when a second source is added to config.

### Fixed

- **Config file split options now take effect.** Commander boolean flags (`--split-components`, `--split-concerns`, `--use-subfolders`) previously defaulted to `false`, which caused the nullish coalescing chain (`options.flag ?? config.value ?? false`) to short-circuit before consulting `specs.config.yaml`. Removed the Commander defaults so the flags are `undefined` when absent, allowing config values to flow through.

### Docs

- Updated `docs/cli/` (index, getting-started, claude-onboarding, examples, commands/generate, commands/scan, commands/index, commands/apply-custom-tokens) to document and demonstrate the zero-arg `specs generate` workflow. Existing `specs generate components.md` examples are preserved where they document explicit-argument option behavior.

### Dependency updates

- No upstream package changes. Continues to target `@directededges/specs-schema ^0.17.0` and `@directededges/specs-from-figma ^0.14.2`.

## [0.10.2] - 2026-04-14

Dependency patch: picks up the DTCG-compliant token path separator fix from specs-from-figma.

### Changed

- **Bump `@directededges/specs-from-figma` to ^0.14.2** — Picks up the fix for `$token` path separators violating DTCG character restrictions.

### Dependency updates

- **@directededges/specs-from-figma 0.14.2** — Token references (`$token` values) in TOKEN, TOKEN_NAME, TOKEN_FIGMA_EXTENSIONS, and CUSTOM profiles now use `/` as the path separator instead of `.` (period). The DTCG spec (§5.1.1) prohibits `.` in token and group names, and this aligns all profiles with the existing FIGMA_NAME behavior.

## [0.10.1] - 2026-04-14

Dependency patch: picks up a fix from specs-from-figma for empty variant filtering in LAYERED mode.

### Changed

- **Bump `@directededges/specs-from-figma` to ^0.14.1** — Picks up the fix for empty variant filtering in LAYERED mode, where variants with configuration but no element or layout differences were not being excluded when `emptyVariants: false`.

### Dependency updates

- **@directededges/specs-from-figma 0.14.1** — Fixes the `emptyVariants: false` filter in LAYERED mode. Previously, variants that had a configuration object but no `elements` array (e.g., variants with only layout differences removed) were incorrectly retained in output. The filter now correctly excludes variants that lack both element and layout differences from their layered baseline.

## [0.10.0] - 2026-04-13

Renames `audit` → `scan`, `sourceDirectory` → `dataDirectory`, and the config file from `.specs.config.yaml` to `specs.config.yaml`. Adds a `--data-dir` flag and makes config format values case-insensitive. Config types now use `ResolvedConfig` for full default guarantees.

### Added

- **`--data-dir` flag on `fetch`, `scan`, and `generate`** — Override the config `dataDirectory` per run from the command line. On `fetch`, `--outDir` is retained as a deprecated alias.

### Changed

- **Config file renamed from `.specs.config.yaml` to `specs.config.yaml`** — The config file is no longer a hidden dotfile. Specs config is actively edited (Figma file keys, output directories, format options), so it belongs visible in the filesystem — consistent with `vite.config.ts`, `tailwind.config.js`, and other tools where config is a first-class part of the workflow. The JSON variant is also renamed from `.specs.config.json` to `specs.config.json`. The global config path (`~/.specs/config.yaml`) is unchanged since home-directory configs are conventionally hidden.
- **`audit` command renamed to `scan`** — Better describes the command's purpose: scan a file and produce a manifest for component curation. `specs audit` still works as a deprecated alias with a stderr warning.
- **`sourceDirectory` config field renamed to `dataDirectory`** — Aligns the field name with its default value (`./data`) and removes confusion with the `sources` config block. `sourceDirectory` still works as a deprecated alias with a stderr warning.
- **`generate` manifest mode falls back to `config.outputDirectory`** — `--output` is no longer required when `outputDirectory` is set in the config file, fixing the main flag/config inconsistency reported by users.
- Config types now distinguish partial input from resolved output — `CLIConfig.config` and `ConfigLoader.mergeConfig` use `ResolvedConfig` (all defaults guaranteed) instead of `Config` (which now permits omitted fields)
- **`init` template annotates license-gated configs** — The YAML config template generated by `specs init` now notes that `format.tokens` and `include.invalidCombinations` require a license key to produce output.

### Fixed

- **Config format values are now case-insensitive** — Lowercase values like `yaml`, `camel`, or `layout` in config files were silently rejected by validation and reset to defaults (e.g., `output: yaml` always produced JSON). All `format.*` values are now normalized to uppercase before validation, matching how the CLI flag already works.
- **YAML options type annotation includes `CreateNodeOptions`** — `FileWriter.YAML_OPTIONS` was typed without `ParseOptions & CreateNodeOptions`, causing a compile error for `aliasDuplicateObjects`
- **Config merge test references legacy `subcomponentNamePattern`** — Updated to use `subcomponents` (the current property shape) with `toEqual` instead of `toBe`
- **Vitest mock type mismatch in `GenerateCommand` tests** — Replaced `ReturnType<typeof vi.spyOn>` with `MockInstance` for vitest 3.x compatibility

### Deprecated

- **`sourceDirectory` config field** — Use `dataDirectory` instead. Will be removed in a future release.
- **`specs audit` command** — Use `specs scan` instead. Will be removed in a future release.
- **`fetch --outDir` flag** — Use `--data-dir` instead. Will be removed in a future release.

### Dependency updates

- **@directededges/specs-schema v0.17.0** — Introduces `ResolvedConfig` (fully-resolved config with all defaults guaranteed) alongside the now-more-permissive `Config` (optional fields with defaults). Removes unused `Variant.name` and `Variant.baseline` fields from output.
- **@directededges/specs-from-figma v0.14.0** — Fixes `format.keys` not applying when config values are lowercase and not formatting `invalidVariantCombinations` dimension names. Internal types updated to `ResolvedConfig`.

## [0.9.0] - 2026-04-09

Adds complete config template generation, better Figma rate-limit error messages, and fixes for YAML-only-comments config crashes, output format not being respected, and stale command references.

### Changed

- **`init` config template includes all settings** — The YAML template generated by `specs init` now includes every `Config` field and `output` section option: `codeOnlyPropsPattern`, `slotConstraints`, `inferNumberProps`, `emptyVariants`, `splitComponents`, `splitConcerns`, and `useSubfolders`. All new entries are commented out with their defaults. ([#16](https://github.com/DirectedEdges/specs/issues/16))
- **`fetch` rate-limit errors surface Figma response headers** — When Figma returns HTTP 429, the error message now includes the `Retry-After` duration (formatted as seconds, minutes, hours, or days), seat tier (`Viewer/Collab` or `Dev/Full`), plan tier, and a link to Figma's [rate limit documentation](https://developers.figma.com/docs/rest-api/rate-limits/).

### Fixed

- **Config validation crashes on YAML sections with only comments** — When `specs.config.yaml` contains sections like `include:` with only commented-out fields, the YAML parser produces `null` instead of an empty object. The config validator's `deepMerge` and `validateAndCorrectConfig` methods now guard against null values, preventing `TypeError: Cannot convert undefined or null to object` crashes. Null values from YAML parsing no longer overwrite defaults. ([spec-demo](https://github.com/DirectedEdges/spec-demo))
- **File output ignores `config.format.output`** — The `generate` command always wrote YAML files regardless of the `format.output` config setting. The `OutputFormat` type, `FileManifest` extensions, and all writers now respect the configured format (JSON or YAML). The `DEFAULT_OUTPUT_CONFIG.defaultFormat` is aligned with specs-schema's `DEFAULT_CONFIG.format.output` (JSON). ([#14](https://github.com/DirectedEdges/specs/issues/14))
- **`audit` and `init` terminal output references defunct `batch` command** — Post-run help text in `audit` and `init` told users to run `specs batch …`. The `batch` command was consolidated into `generate`; all references now point to `specs generate`.
- **`audit --variables` flag not writing to manifest header** — The `-v`/`--variables` flag was parsed but never passed to the manifest generator. The `**Variables:**` metadata line is now written when the flag is provided, and `ManifestParser` extracts it back into metadata. ([#18](https://github.com/DirectedEdges/specs/issues/18))

### Dependency updates

- **@directededges/specs-from-figma v0.13.0** — Slot `anyOf` values now respect the configured key format instead of using raw Figma component names. Width/height fallback warnings for rotated nodes are more informative when geometry data is absent.

## [0.8.0] - 2026-04-07

Adds fetch UX improvements (animated spinner, elapsed time, `--no-geometry`), renames the config key from `model` to `config`, and fixes style reconciliation and large-file fetch crashes.

### Added

- **`fetch` animated spinner with elapsed time** — The `fetch` command now displays an animated braille spinner with a live elapsed-time counter while downloading each payload. The final success line includes the total duration per request (e.g., `✓ Downloaded: kds file (14s)`). Non-TTY environments fall back to a static log line.
- **`fetch --no-geometry` flag** — Omits `?geometry=paths` from Figma file requests, reducing payload size by roughly half. Vector path data (`fillGeometry`, `strokeGeometry`, `size`, `relativeTransform`) is excluded; width/height fall back to `absoluteBoundingBox` during processing.
- **`audit` default output path** — `-o` is now optional. When omitted, the manifest writes to `{sourceDirectory}/{alias}.manifest.md` using the config's `sourceDirectory` and the input filename. Added `--config` flag for config file resolution.

### Changed

- **Config key rename: `model` → `config`** — The YAML key `model:` and internal property `CLIConfig.model` are renamed to `config:` / `CLIConfig.config` to align with the upstream `Config` type from @directededges/specs-schema. Updates source, tests, and all documentation.

### Refactored

- **Remove dead styles payload shapes from `loadFoundations`** — Removed two unused code paths: the `all_styles` simplified format and the `styles` object-map format. Only the Figma REST API format (`meta.styles`) is retained. Updated JSDoc to describe the two actual data sources (file seed + styles endpoint).
- **Comment out false-defaulting include fields in config template** — `invalidVariants` and `invalidCombinations` now have schema-level defaults and no longer need explicit values in the generated config template.

### Fixed

- **Style `$custom` reconciliation in `loadFoundations`** — Published Figma styles referenced by components use file-local IDs (e.g., `19108:2530`) that differ from the styles endpoint's `node_id` (e.g., `5115:6703`). The shared `key` hash now bridges these two sources, ensuring `$custom` token objects from the styles endpoint are available when resolving style references during spec generation.
- **`generate -c` uses component ID as output key** — In file mode (`generate <file> -c <id>`), the component's Figma node ID was used as the output key instead of its name. Now resolves the display name from the file's `componentSets` or `components` metadata.
- **`fetch` writes raw response directly to disk** — Previously, fetch parsed the Figma response into JSON and re-serialized it with pretty-printing before writing. This caused `Invalid string length` crashes on large files (400MB+). Now writes the raw response body straight to disk, eliminating unnecessary memory overhead.

### Dependency updates

- **@directededges/specs-from-figma v0.12.0** — When the REST API response lacks geometry data (e.g., when using `--no-geometry`), width and height fall back to `absoluteBoundingBox`. A console warning now surfaces when this fallback is used on a rotated node, where bounding box dimensions may be inflated.

## [0.7.0] - 2026-04-05

Rebrands from `anova-cli` to `specs-cli` and publishes to npmjs.org. Updates all dependencies to published npm packages. Removes the deprecated `variantNames` config field per specs-schema v0.16.0.

### Changed

- **Package rename** — `@directededges/anova-cli` → `@directededges/specs-cli`
- **Config file names** — `.anova.config.yaml` → `specs.config.yaml` (and `.json` variant)
- **Config search path** — `~/.anova/config.yaml` → `~/.specs/config.yaml`
- **Dependencies** — switched from local `file:` references to published npm packages: `@directededges/specs-schema@^0.16.0`, `@directededges/specs-from-figma@^0.11.0`
- **Publishing target** — npm registry (was GitHub Packages)

### Removed

- **`Config.include.variantNames`** — removed from config template, validation, and documentation per specs-schema v0.16.0 (ADR 034). Added `emptyVariants` to valid config include keys.

### Dependency updates

- **@directededges/specs-schema v0.16.0** — removes `variantNames`, adds optional `emptyVariants`, makes `invalidVariants` and `invalidCombinations` optional with defaults
- **@directededges/specs-from-figma v0.11.0** — renames from `anova-transformer`, adds pageId resolution, empty variant filtering, stroke align fix, license metadata in output

## [0.6.0] - 2026-03-25

Adds a new `applyCustomTokens` CLI command for injecting custom token objects into fetched foundation data, enabling the CUSTOM token profile in the transformer. Implements anova v0.15.0 schema with restructured subcomponent configuration and corrected typography types, and anova-transformer v0.10.0 with expanded subcomponent discovery and custom token support.

### Added

- **License key support** — `-l, --license <key>` flag and `ANOVA_LICENSE_KEY` environment variable for Pro features (token references, variable bindings, visibility bindings)
- **License status display** — shows `License: PRO (active)` or fallback reason (e.g., `License: FREE (invalid — key not recognized)`) when a key is provided
- **Manifest mode for `generate`** — `generate` now accepts markdown manifests directly, replacing the separate `batch` command; processes all `[x]` marked components in a single pass
- **`applyCustomTokens` command** — New CLI command that injects `$custom` token objects from a JSON mapping file into fetched variables and styles JSON files. Config-aware with `-v`/`-s` override flags. Supports idempotent re-application, status summary, and validation of mapping entries.
- **`$custom` passthrough in `loadFoundations`** — Variables and styles map entries now preserve `$custom` properties when loading from JSON files, enabling the transformer to read custom token objects.

### Changed

- **`generate` command unified** — accepts both JSON files (with `-c` for single component) and markdown manifests (for multiple components); all split flags (`--split-components`, `--split-concerns`, `--use-subfolders`) work in both modes
- **ManifestParser** — fixed regex to correctly parse component entries from manifest markdown
- **Documentation** — updated all docs to reflect unified `generate` command, removed `batch` references, added license setup guide and Free vs. Pro feature comparison

### Dependency updates

- **@directededges/anova v0.15.0** — Subcomponent configuration moves from a flat `subcomponentNamePattern` string to a structured `subcomponents` object supporting multiple match patterns, an exclude list, and a page-level search scope. Subcomponent references in anatomy and element output now use `$ref` pointers. Typography fields `leadingTrim`, `fontFamily`, and `fontStyle` are corrected to match actual Figma API values.
- **@directededges/anova-transformer v0.10.0** — Specs now support page-level subcomponent discovery (scanning beyond the component tree), multiple and excludable match patterns for subcomponent detection, and alphabetically ordered subcomponent output. Subcomponent references in `instanceOf` fields emit as `$ref` pointers. The new CUSTOM token profile uses `$custom` objects from variables and styles as style property values. Fixes detection of subcomponents nested as instances and inconsistent slash spacing in Figma component names.

### Removed

- **`batch` command** — consolidated into `generate`; use `anova generate manifest.md` instead of `anova batch manifest.md`

## [0.5.0] - 2026-03-18

Supports code-only props extraction: the transformer now detects a configurable container layer, excludes it from anatomy, and surfaces its children as props with `$extensions` provenance metadata. Slot constraint code-only props are promoted to `SlotProp.minItems`, `maxItems`, and `anyOf` fields. Also introduces `NumberProp` inference from text-based code-only props when enabled.

### Added

- `ConfigLoader` validation for new processing config fields: `codeOnlyPropsPattern` (string), `slotConstraints` (boolean), and `inferNumberProps` (boolean)

### Changed

- Compatible with `@directededges/anova` v0.14.0 and `@directededges/anova-transformer` v0.9.0

### Fixed

- `ConfigLoader` was validating `iconNamePattern` instead of `glyphNamePattern`, the field name used in `Config.processing` since v0.3.0. The validator now correctly references `glyphNamePattern`
- `BatchCommand` manifest parser regex now handles component names containing parentheses

## [0.4.0] - 2026-03-13

### Changed

- Compatible with `@directededges/anova` v0.13.0 and `@directededges/anova-transformer` v0.8.0

## [0.3.0] - 2026-03-08

### Added

- `iconNamePattern` config support for detecting icon content assets

### Changed

- Compatible with `@directededges/anova` v0.12.0 and `@directededges/anova-transformer` v0.7.1

## [0.2.0] - 2026-03-04

### Changed

- Updated for `@directededges/anova` v0.11.0 compatibility
- Config defect fix

## [0.1.0] - 2026-02-10

### Added

- Initial CLI and MCP server for design system operations
- `Component.fromRestApi` integration with anova-transformer
