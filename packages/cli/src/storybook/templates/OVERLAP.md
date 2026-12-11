# Template overlap analysis

> **Status (2026-12-10).** Extraction steps 1–4 below are implemented on this branch: `templates/lib/` exists with the files named here, the components concern emits it at `content/components/lib/`, and the four report pages consume it. Steps 5 (Section adoption on analysis pages) and 6 (`engine()` decomposition) are not started. `SignaturePill` is deferred with step 6: its only consumer is markup `engine()` builds as HTML strings, so it cannot become a React component until the engine decomposes. The emitted shapes typecheck clean (strict, React 18 types); no Storybook has rendered them yet.

What the generated Storybook page templates share today, measured on `component-overview-poc`, as input to splitting `OverviewRuntime.tsx.tpl` into a component library separate from page types. The overlap concentrates in four report-grade pages — `OverviewRuntime.tsx.tpl`, `AnalysisDependencies.stories.tsx.tpl`, `AnalysisStyling.stories.tsx.tpl`, `AnalysisProps.stories.tsx.tpl`. The foundations pages (Color, Typography, Icons, Images), VisualReport, ComponentTesting, and SpecConcern each style themselves with light inline rules and share nothing structural with this set.

## 1. Dependency butterfly — duplicated wholesale

The largest single overlap. `OverviewRuntime.tsx.tpl:1317-1715` is a second copy of most of `AnalysisDependencies.stories.tsx.tpl`, declared as such in its own header comment ("Same grouping, edge drawing, colors and legend as AnalysisDependencies").

Identical or near-identical in both files:

| Piece | Overview lines | Analysis lines | Drift risk |
|---|---|---|---|
| Types `EdgeKind`, `NodeKind`, `ExampleOrigin`, `Pair`, `GroupId`, `Row` | 1323-1370 | 11-14, 111-115, 146-147 | Low — stable |
| Constants `KINDS`, `KIND_RANK`, `KIND_COLOR`, `ID_FILL`, `ID_LINE` | 1329-1343 | 80-102 | **High — a palette tweak in one page silently diverges the other** |
| Pair-building loop over edges | 1350-1360 | 116-128 | Medium |
| `kindOf` / `isPartOf` / `pairKinds` / `dominantKind` | 1364-1367 | 138-144 | Low |
| `groupWing` grouping logic | 1372-1394 | 157-181 | **High — six-way classification rules; already differ only in how focus arrives (parameter vs closed-over `BF.focus`)** |
| `GROUP_ORDER`, `GROUP_TITLE` label tables | 1396-1414 | 183-203 | High — copy edits land in one place |
| `Dot`, `Swatch` components | 1494-1499 | 312-317 | Low |
| `draw()` bezier curve routine incl. the control-arm math and its explanatory comments | 1506-1561 | 357-405 | **High — the hardest-won code in either file, duplicated with comments** |
| Wing renderer (group → pills with dots, counts, hops, tooltips) | 1601-1649 | 471-515 | High |
| Center card (role, name, tags, 3-metric grid, stats dl) | 1657-1675 | 541-561 | Medium |
| Legend | 1695-1711 | 566-582 | Low |
| `.deps-report` CSS — canvas grid, wings, groups, pills, card, metrics, stats, legend, reduced-motion and narrow-viewport rules | 1439-1492 (`DEPS_CSS`) | 205-310 (`CSS`) | **High — ~80% the same rules, already drifted (Analysis has tabs/catalogue/finder rules; Overview added `lone`, docs-typography resets)** |

Real behavioral differences a shared component must carry as its contract, not lose:

- **Focus and navigation.** Analysis re-centres inline (`onClick={() => open(r.other)}`, plus a catalogue view, tabs, and search). Overview fixes focus on the page's component and pills deep-link to the other component's Overview page (`overviewHref`, `target="_top"`); pills without a page are inert.
- **Synthetic part edges.** Overview draws declared subcomponents with no edge pair (neutral `PART_COLOR` connector, `data-synth`), and gives the parent a dedicated "Subcomponent of" group. Analysis does neither.
- **Hover hit paths.** Analysis adds a wide transparent `.hit` path per curve for hover; Overview drives hover from the pills only.
- **Lone state.** Overview has a no-ties layout (`canvas.lone`); Analysis always has the catalogue to fall back to.
- **Data shape.** Analysis reads the full `GraphDoc` (all nodes and edges, summary, plus a `BY` per-component doc). Overview reads a per-component `DATA.graph` baked at publish with `focus`, `navs`, and transitive maps already trimmed in. **A shared Butterfly needs one normalized input shape — this is the real design decision, not the file split.**

## 2. Analysis table kit — duplicated between Props and Styling

`AnalysisProps` and `AnalysisStyling` share a near-verbatim interactive table system:

- The entire subgrid table CSS — `.xtable`, `.row-grid`, `.xhead`, `.hcell`(+`.num`), `.arrow`, `.xrow`, `.chev`, `.xdetail`, `.dlabel`, `.chips`, `.chip`, `.showmore` — byte-close between the two files (Props 90-114, Styling 101-129), including the subgrid rationale comment.
- The sort-state machinery: `sorts`/`toggleSort` with textual-vs-numeric initial direction, the `headCell` renderer with the fixed-width arrow slot and its flush-right-edge comment, `open`/`toggleOpen` expansion sets, `limits` + "Show all N" button.
- `Dot` and `Chip` components (Styling's Chip adds a count; Props' adds nothing — a superset signature covers both).
- The `head-row` + `ptabs` + `input[type=search]` header band CSS, also echoed in Dependencies (`.tabs`/`.tab` pill variant) and in Overview's `pivot-tabs`.
- Type color palettes: both define `TYPE_COLORS` maps that reuse the same hues for different keys (`#2a78d6`, `#4a3aa7`, `#1baf7a`, `#eda100`, `#e87ba4`, `#eb6834`, `#898781`), and Overview's `--t-*` custom properties repeat five of them again.

## 3. Cross-page design tokens held together by comments

Shared visual vocabulary exists only as repeated literals, in places guarded by a comment pointing at another file:

- Dependencies CSS, pill rule: "Sized to the chip Props and Styling share — 11.5px mono, 2px 7px, 6px gap — so a component name is the same object across all three reports." That contract is enforced by nothing.
- The Nunito Sans body stack (3 files), the `ui-monospace, SFMono-Regular, Menlo` mono stack (all 4 files), the `#256abf` selected-tab/accent bar (Props, Styling, Overview's `--bar`), the `--line` / `--line-strong` / `--wash` color-mix trio (Dependencies and Overview's `DEPS_CSS`, duplicated), `tabular-nums` on every count, and the hairline `rgba(0,0,0,0.08-0.15)` borders (Props/Styling) vs the color-mix equivalents (Dependencies).

## 4. Overlap inside OverviewRuntime itself

- `engineOverviewHref` (line 521) and `overviewHref` (line 1421) are the same derivation written twice in the same file, both leaning on the shared `managerViewMode`. Any future page that links to an Overview page (the Dependencies catalogue is the obvious candidate) needs this helper a third time.
- `StylingUsage` (1740-1815) re-expresses the Styling report's data model per component: `SU_KIND_LABEL` duplicates Styling's `KIND_LABEL`, `SuEntry` mirrors `ComponentRow` + `appliedAs`/`appliedTo`, and the applications-sum reduce appears in both. Less literal than the butterfly, same contract.
- The popover placement routine (`placePopover`) serves both the token picker and the glyph autocomplete — already factored within the file, extractable as-is.

## 5. What does not overlap

- `engine()` (289-1315, ~1,000 lines): the resolver, stage, anatomy tree, props panel, styling pane, annotations and spacing overlay. Overview-only, imperative DOM, one consumer. Splitting it is internal organization of the overview page type, not library extraction.
- Foundations pages, VisualReport, ComponentTesting, SpecConcern: self-contained light styling, no shared kit, no action needed.

## Proposed library shape

A `lib/` emitted once alongside `overviewRuntime.tsx`. **One file per component** — `Dot`, `Chip`, `Swatch`, and each pill case are separate files, never a category file. A component that needs them carries script + css + contract as sibling files (`Butterfly.tsx`, `butterfly.css.ts`, `butterfly.contract.ts`); a component small enough to hold its own rules inline is one file.

### Foundations

**`styles/text.css.ts` — concrete named text styles.** The vocabulary already exists as repeated literals; naming it consolidates. The eyebrow needs one reconciliation pass — its five spellings drifted in size.

| Style | Spec today | Current spellings |
|---|---|---|
| `identifier` | 13.5px mono 600 | `.tname`, `.pname`, `.ename`, pill/chip `.nm` (11.5px in pills — size varies by container, face does not) |
| `cardTitle` | 19px mono 600, tight tracking | `.card h2` (×2) |
| `sectionHeading` | 20px / 700 | `.pane h2`, `.su-head h2`, `.cat-head`, `.dep-head` |
| `eyebrow` | uppercase 10–12px, 0.05–0.09em tracking, 600–700 | `.role`, `.dlabel`, `.fld .fk`, `.su-colhead span`, pane `h3`, `.su-key .kindtag` |
| `count` | tabular-nums, reduced opacity | `.n`, `.ct`, `.deg`, `.hop`, `.metric .v` |
| `note` | 12–13px italic or 0.6–0.75 opacity | `.sub`, `.tab-note`, `.none-note`, `.lone-note`, `.no-hits` |
| Body/mono stacks | Nunito Sans body; `ui-monospace, SFMono-Regular, Menlo` mono | repeated in all four pages |

**`styles/color.css.ts` — concept-named color variables.** Two layers. Variables are named per concept, never per hue: the same hex serves different concepts today (`#2a78d6` is both prop-type `string` and token-type `color`), and hue-named variables would weld that coincidence into a dependency.

| Group | Variables | Today |
|---|---|---|
| Chrome | `--line`, `--line-strong`, `--wash`, `--accent` (#256abf), surface/ink set | color-mix trio duplicated in Dependencies + Overview `DEPS_CSS`; Props/Styling spell them as raw `rgba` literals; Overview has its own `--page`/`--surface`/`--ink` |
| Prop type | `--prop-enum`, `--prop-string`, `--prop-boolean`, `--prop-slot`, `--prop-number`, `--prop-image`, `--prop-object` | Overview `--t-*` + Props `TYPE_COLORS` |
| Token category / DTCG facet | `--token-color`, `--token-typography`, `--token-space`, `--token-size`, `--token-shape`, `--token-effects`, … | Styling `TYPE_COLORS` |
| Edge kind | `--edge-instance`, `--edge-slot`, `--edge-example`, `--edge-part` | `KIND_COLOR` (×2) + `PART_COLOR` |
| Node identity | `--node-*-fill` / `--node-*-line` for component / subcomponent / composition / foreign | `ID_FILL` / `ID_LINE` (×2) |
| Severity | `--critical`, `--serious` | Props `CRITICAL` / `SERIOUS` |

### Components, one file each

| File | Component | Contract | Consumers today |
|---|---|---|---|
| `Section.tsx` | The section shell: bordered, radiused card with header band (heading + optional controls slot) and body padding | heading, controls?, children | Overview stage/split, Graph, Styling Usage. **Analysis pages don't use the shell today — adopting it there is a visible change to those pages, not a free refactor** |
| `DataTable.tsx` (+css +contract) | Subgrid table: sortable `headCell` with fixed-width arrow slot, expandable detail subrows, show-more limit | column defs, rows, sort state, renderDetail?, limit | Analysis Props, Analysis Styling |
| `Butterfly.tsx` (+css +contract) | Egocentric graph: wings, grouped pills, center card, bezier curves, legend | normalized graph + focus; **navigation strategy** — href resolver (Overview: drives to the other component's page) vs. focus callback (Dependencies: re-centres inline); flags for synthetic part edges, lone state, hover hit paths | Overview, Analysis Dependencies |
| `Dot.tsx` | Color dot keyed to a concept variable | concept + key | All four pages |
| `Swatch.tsx` | Node-identity swatch (fill + line, dotted when foreign) | node kind | Dependencies, Overview |
| `ButterflyPill.tsx` | Navigable graph pill: name, kind dots, ×count, +hop, tooltip | row data, nav strategy | Butterfly (both consumers) |
| `DataChip.tsx` | Static data chip: optional dot, label, optional (count) | label, concept?, count? | Props, Styling detail rows |
| `FilterChip.tsx` | Pressed-state filter pill with count | label, pressed, count, disabled | Styling type pills, Props slot filters, Dependencies tabs |
| `SignaturePill.tsx` | Removable prop=value pill with type icon and ✕ | prop, value, onRemove | Overview styling pane |
| `PickRow.tsx` | Catalogue row: swatch, mono name, degree counts | name, kind, metrics, current, onPick | Dependencies catalogue + finder results |
| `Tag.tsx` | Small bordered label on the center card | children | Butterfly card |
| `nav.ts` | `overviewHref`, `managerViewMode` | — | Overview (written twice today), Dependencies (future deep-linking) |

### Page types consume the library

Pages keep what is theirs: Overview keeps `engine()` and its panes; Dependencies keeps the catalogue/tab/finder views and the full-graph document handling; Props and Styling keep their row models and detail renderers. Everything in the tables above moves out.

Emission is already compatible: the runtime is published verbatim once (`concerns/components/index.ts:464`) and imported by page modules, so the library is additional entries in the same emit list and ordinary relative imports. The analysis pages are emitted into a different folder than component pages, so the import path from each page to `lib/` must be settled once (a path variable in the template, or a fixed emit location).

## Order of extraction

1. `styles/text.css.ts` + `styles/color.css.ts` + `nav.ts` — mechanical except the eyebrow reconciliation; immediately de-duplicates the two in-file `overviewHref` copies.
2. `Dot`, `Swatch`, `DataChip`, `FilterChip`, `Tag`, `PickRow`, `SignaturePill` — small, independent, each lands alone.
3. `Butterfly` + `ButterflyPill` — the big win (~400 duplicated lines incl. the curve math); requires the normalized graph-input contract first.
4. `DataTable` — mechanical between Props and Styling.
5. `Section` adoption on the analysis pages — deliberate visual change, reviewed as such.
6. `engine()` decomposition — separate effort, page-internal, not blocked by any of the above.
