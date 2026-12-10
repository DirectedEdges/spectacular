# Template overlap analysis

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

A `lib/` emitted once alongside `overviewRuntime.tsx`, each component as script + css + contract:

| Module | Contents | Consumers today |
|---|---|---|
| `lib/tokens` | Font stacks, accent, hairline/wash variables, `KIND_COLOR`, `ID_FILL`/`ID_LINE`, type-color hues | All four pages |
| `lib/butterfly` | Types + grouping (`contract.ts`), curve drawing, wings/card/legend (`Butterfly.tsx`), `.deps-report` rules (`css.ts`). Props: normalized graph, focus, pill behavior (re-centre callback vs href resolver), feature flags for synth edges / hit paths / lone state | Overview, Analysis Dependencies |
| `lib/report-table` | Subgrid table CSS, `headCell`/sort/expand/show-more hooks | Analysis Props, Analysis Styling |
| `lib/chips` | `Dot`, `Chip`, `Swatch`, pill metrics | All four pages |
| `lib/nav` | `overviewHref`, `managerViewMode` | Overview (twice today), Dependencies (future) |

Emission is already compatible: the runtime is published verbatim once (`concerns/components/index.ts:464`) and imported by page modules, so the library is additional entries in the same emit list and ordinary relative imports. The analysis pages are emitted into a different folder than component pages, so the import path from each page to `lib/` must be settled once (a path variable in the template, or a fixed emit location).

## Order of extraction

1. `lib/tokens` + `lib/chips` + `lib/nav` — mechanical, no behavioral decisions, immediately de-duplicates the two in-file `overviewHref` copies.
2. `lib/butterfly` — the big win (~400 duplicated lines incl. the curve math), but requires the normalized graph-input contract first.
3. `lib/report-table` — mechanical between Props and Styling.
4. `engine()` decomposition — separate effort, page-internal, not blocked by any of the above.
