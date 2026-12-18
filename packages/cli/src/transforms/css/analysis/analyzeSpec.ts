// Reading a whole spec once, and answering the questions both emission passes
// ask of it (specs#691).
//
// Several answers depend on *every* layout in the spec, not just the one being
// emitted: which elements only a variant introduces, and which need
// `position: relative` so stacking follows layout order. Neither can be known
// from the default layout alone. Working them out here once is what lets the
// default block and the variant loop be separate functions at all.
import { impliesAbsolute } from '../style/styleToCSS.js';
import { isGradient, isGradientToken } from '../values/gradients.js';
import { slotContentStylesOf, type SlotContentStyles } from './contentStylesRead.js';
import { NO_SLOT_DIRECTION, type SlotDirection, type SlotDirectionResolver } from './slotDirection.js';
import {
  NO_INSTANCE_ROOT_SIZE,
  NO_ROOT_SIZE,
  rootSizeOf,
  type InstanceRootSize,
  type InstanceRootSizeResolver,
} from './instanceRootSize.js';
import { parseLayout } from '../style/layoutTree.js';
import { collectLayoutKeys, collectParents, collectStackingFixes } from './layoutQueries.js';
import { COLLAPSING_ROLES } from '../../states.js';

export interface SpecAnalysis {
  defaultBlock: Record<string, unknown> | undefined;
  defaultElements: Record<string, Record<string, unknown>>;
  variantList: Array<Record<string, unknown>>;
  /** Element keys present in the default layout. */
  defaultKeys: Set<string>;
  /** Keys a variant layout adds that the default has not — hidden at base. */
  structuralKeys: Set<string>;
  /** Keys needing `position: relative` so stacking follows layout order. */
  needsRelative: Set<string>;
  /** Element key → parent key, from the default layout tree. */
  parentOf: Map<string, string>;
  /** Keys whose strokes are a gradient in any layer. */
  gradientStrokeKeys: Set<string>;
  /** Keys declaring their stroke included in layout in any layer. */
  strokeInLayoutKeys: Set<string>;
  /**
   * The parent's flex direction, for FILL sizing translation.
   *
   * `override` supplies a variant's own elements, so a variant that turns its
   * parent from a column into a row is read with that direction rather than the
   * default's. Without it a child's main and cross axes swap silently: a card
   * whose media is cross-axis FILL in the default read as main-axis FILL under
   * the horizontal variant and emitted `flex: 1 0 0`, which overrode the fixed
   * 200px the same variant declared.
   */
  parentLayoutMode(elemKey: string, override?: Record<string, Record<string, unknown>>): string | null;
  /** The parent's cross-axis alignment, which decides whether a flex child stretches. */
  parentCrossAxisAlignment(elemKey: string): string | null;
  /** Per-element flags `styleToCSS` needs. */
  styleOptions(elemKey: string): { inferAbsolute: boolean; resetBorderImage: boolean; gradientStroke: boolean; strokeIncludedInLayout: boolean };
  /**
   * The one collapsing control, where the component declares exactly one.
   *
   * More than one and the pairing is ambiguous: nothing is folded and nothing
   * suppressed, matching how part ownership resolves for a value-bearing concept.
   */
  collapseControl: string | undefined;
  /** The element the native control is drawn at — the `#value` layer where the control wraps. */
  controlElement: string | undefined;
  /** Elements a collapsing role consumes into the emitted control's attributes. */
  consumedByCollapse: Map<string, 'value' | 'placeholder'>;
  /**
   * The element's `contentStyles` read whole — the default block's entry plus
   * every variant overlay (ADR-102). Both emission passes ask for the same few
   * slot elements, so the read is cached per element.
   */
  contentStylesOf(elemKey: string): SlotContentStyles;
  /** Which axes a composed instance's own root pins (see ./instanceRootSize.ts). */
  instanceRootSize(elemKey: string): InstanceRootSize;
  /**
   * Where a composed instance's slot content actually lands: the target's
   * class and the element key binding its default slot, or null when this
   * element is not an instance or the target wraps nothing. A children-layout
   * declaration belongs on that box, not on the instance root.
   */
  slotHost(elemKey: string): { componentKey: string; slotKey: string } | null;
}

export function analyzeSpec(
  variantsYaml: Record<string, unknown>,
  elemRoles: Record<string, string>,
  /** How a composed instance lays its default-slot content out. */
  slotDirection: SlotDirectionResolver = NO_SLOT_DIRECTION,
  /** Which axes a composed instance's own root pins. */
  instanceRootSizeOf: InstanceRootSizeResolver = NO_INSTANCE_ROOT_SIZE,
): SpecAnalysis {
  // A component's variants document wraps its base state in `default`; a composition has
  // no variants to vary against, so its `elements` and `layout` sit at the top level
  // (ADR-109). Reading only `default` gave every composition an empty analysis, so every
  // composition emitted a stylesheet with nothing in it but `box-sizing` — the scaffold
  // wrote BEM classes that no rule ever matched.
  const defaultBlock = (variantsYaml.default ?? variantsYaml) as Record<string, unknown> | undefined;
  const defaultElements = (defaultBlock?.elements ?? {}) as Record<string, Record<string, unknown>>;
  const variantList = (variantsYaml.variants ?? []) as Array<Record<string, unknown>>;

  // Elements absent from the default layout but added by variant layouts are
  // hidden at base and un-hidden under each including variant's selector.
  const defaultKeys = new Set<string>();
  collectLayoutKeys(parseLayout(defaultBlock?.layout), defaultKeys);
  const structuralKeys = new Set<string>();
  // Parents of absolutely-positioned elements must establish a containing
  // block, or inset: 0 resolves against the viewport. Their non-absolute
  // siblings must also be positioned: layout order is Figma children order
  // (first = back-most, last on top), and only positioned siblings paint in
  // DOM order — an absolute element would otherwise jump above static ones.
  const needsRelative = new Set<string>();
  const parentOf = new Map<string, string>();
  {
    const layouts = [parseLayout(defaultBlock?.layout), ...variantList.map(v => parseLayout(v.layout))];
    for (const layout of layouts) {
      collectStackingFixes(layout, defaultElements, needsRelative);
      collectParents(layout, parentOf);
      if (layout !== layouts[0]) {
        const keys = new Set<string>();
        collectLayoutKeys(layout, keys);
        for (const k of keys) if (!defaultKeys.has(k)) structuralKeys.add(k);
      }
    }
  }

  /**
   * How the element's parent lays out, from the three places that can say so.
   *
   * The parent's own styles answer it outright. A promoted container states its
   * direction as a prop instead, with the style the promotion read moved to the
   * provenance record (ADR-084) so the reading reverses — treating such a parent as
   * unlaid-out silently drops every main-axis declaration its children need. And a
   * parent that is a composed instance keeps its direction in its own spec, where
   * the slot element declares it (see ./slotDirection.ts).
   */
  const parentAxes = (
    elemKey: string,
    override?: Record<string, Record<string, unknown>>,
  ): SlotDirection => {
    const parent = parentOf.get(elemKey);
    if (!parent) return {};
    const element = (defaultElements[parent] ?? {}) as Record<string, unknown>;
    // The variant's own styles for the parent win where it states a direction:
    // a delta that reorients its parent changes which axis is main for every
    // child under it. Anything the delta does not state falls back to the
    // default, which is what a delta means.
    const variantStyles = (override?.[parent]?.styles ?? {}) as Record<string, unknown>;
    const styles = { ...((element.styles ?? {}) as Record<string, unknown>), ...variantStyles };
    const consumed = ((element.$extensions as Record<string, Record<string, unknown>> | undefined)
      ?.['com.figma']?.styles ?? {}) as Record<string, unknown>;
    const own = (key: 'layoutMode' | 'crossAxisAlignment'): string | undefined => {
      if (typeof styles[key] === 'string') return styles[key] as string;
      return typeof consumed[key] === 'string' ? (consumed[key] as string) : undefined;
    };
    const layoutMode = own('layoutMode');
    if (layoutMode) return { layoutMode, crossAxisAlignment: own('crossAxisAlignment') };

    const instanceOf = element.instanceOf;
    if (typeof instanceOf !== 'string') return {};
    return (
      slotDirection(instanceOf, (element.propConfigurations ?? {}) as Record<string, unknown>) ?? {}
    );
  };
  /**
   * This element's own slot host, when it is an instance of a component that
   * wraps its default slot in an element of its own.
   */
  const slotHost = (elemKey: string): { componentKey: string; slotKey: string } | null => {
    const element = (defaultElements[elemKey] ?? {}) as Record<string, unknown>;
    const instanceOf = element.instanceOf;
    if (typeof instanceOf !== 'string') return null;
    const resolved = slotDirection(instanceOf, (element.propConfigurations ?? {}) as Record<string, unknown>);
    // `root` binds the slot on the instance root itself — already the box the
    // rule is written against, so there is nothing to retarget.
    if (!resolved?.slotKey || resolved.slotKey === 'root') return null;
    return { componentKey: instanceOf, slotKey: resolved.slotKey };
  };
  const parentLayoutMode = (
    elemKey: string,
    override?: Record<string, Record<string, unknown>>,
  ): string | null => parentAxes(elemKey, override).layoutMode ?? null;
  const parentCrossAxisAlignment = (elemKey: string): string | null =>
    parentAxes(elemKey).crossAxisAlignment ?? null;
  const parentIsAutoLayout = (elemKey: string): boolean => {
    const mode = parentLayoutMode(elemKey);
    return mode === 'HORIZONTAL' || mode === 'VERTICAL';
  };
  // Coordinates imply absolute placement per impliesAbsolute; roots never infer.
  const inferAbsolute = (elemKey: string): boolean =>
    parentOf.has(elemKey) &&
    impliesAbsolute(
      (defaultElements[elemKey]?.styles ?? {}) as Record<string, unknown>,
      parentIsAutoLayout(elemKey)
    );

  // Elements whose strokes are a gradient in any layer. Two things depend on
  // knowing this per element rather than per declaration set:
  //
  // - A solid stroke override has to reset what the gradient painted, or the
  //   earlier layer outranks the later one (see styleToCSS).
  // - A gradient ring takes its thickness from a transparent border, so a
  //   variant restating only `strokeWeight` must put that width on the border
  //   rather than on the outline a solid stroke would use. The variant does not
  //   restate `strokes`, so it cannot tell on its own.
  const gradientStrokeKeys = new Set<string>();
  for (const elements of [defaultElements, ...variantList.map(v => (v.elements ?? {}) as Record<string, Record<string, unknown>>)]) {
    for (const [k, elem] of Object.entries(elements)) {
      const strokes = ((elem.styles ?? {}) as Record<string, unknown>).strokes;
      if (isGradient(strokes) || isGradientToken(strokes)) gradientStrokeKeys.add(k);
    }
  }
  // The ring is an absolutely positioned ::before, so its host has to be the
  // containing block or it would size itself against some ancestor instead.
  for (const k of gradientStrokeKeys) needsRelative.add(k);

  // Which elements charge their stroke to their own box (ADR-134). Read per
  // element rather than per declaration set for the same reason as the gradient
  // above: a variant restating only `strokeWeight` does not restate this key, so
  // it cannot tell which mechanism its width belongs on. The union across layers
  // is deliberate — a border and an outline cannot override one another, so one
  // mechanism has to hold for every declaration set this element emits.
  const strokeInLayoutKeys = new Set<string>();
  for (const elements of [defaultElements, ...variantList.map(v => (v.elements ?? {}) as Record<string, Record<string, unknown>>)]) {
    for (const [k, elem] of Object.entries(elements)) {
      if (((elem.styles ?? {}) as Record<string, unknown>).strokeIncludedInLayout === true) strokeInLayoutKeys.add(k);
    }
  }

  const styleOptions = (elemKey: string) => ({
    inferAbsolute: inferAbsolute(elemKey),
    resetBorderImage: gradientStrokeKeys.has(elemKey),
    gradientStroke: gradientStrokeKeys.has(elemKey),
    strokeIncludedInLayout: strokeInLayoutKeys.has(elemKey),
  });

  // A collapsing role consumes its `value` and `placeholder` parts into the
  // emitted control's attributes, so those elements never reach the page and
  // every declaration written for them is dead. Their TEXT styling is not dead
  // though — it is what the field is supposed to look like — so it moves onto
  // the control, and the placeholder's onto `::placeholder`.
  const collapsingKeys = Object.entries(elemRoles)
    .filter(([, role]) => COLLAPSING_ROLES.has(role))
    .map(([key]) => key);
  const collapseControl = collapsingKeys.length === 1 ? collapsingKeys[0]! : undefined;
  // Where the native control is actually drawn. A collapsing control with a
  // `#value` element keeps its own box and draws the control at that element
  // instead of becoming it, so the two things written for the control — the
  // user-agent reset, and the text styling folded off the consumed layers — go
  // there. Written against the box they strip the field's own border and leave
  // the input with a font it does not inherit, because an input inherits none.
  const valueKey = Object.entries(elemRoles).find(([, role]) => role === 'value')?.[0];
  const controlElement =
    collapseControl && valueKey && valueKey !== collapseControl ? valueKey : collapseControl;
  const contentStylesCache = new Map<string, SlotContentStyles>();
  const contentStylesOf = (elemKey: string): SlotContentStyles => {
    let read = contentStylesCache.get(elemKey);
    if (!read) {
      read = slotContentStylesOf(variantsYaml, elemKey);
      contentStylesCache.set(elemKey, read);
    }
    return read;
  };
  // A reference is spelled two ways. A top-level component is named outright and
  // lives in its own folder; a subcomponent is a pointer into this same document,
  // so the answer is already in hand and no file is read for it.
  const SUBCOMPONENT_REF = '#/subcomponents/';
  const instanceRootSize = (elemKey: string): InstanceRootSize => {
    const instanceOf = (defaultElements[elemKey] ?? {}).instanceOf;
    if (typeof instanceOf === 'string') return instanceRootSizeOf(instanceOf);
    const ref = (instanceOf as { $ref?: unknown } | undefined)?.$ref;
    if (typeof ref !== 'string' || !ref.startsWith(SUBCOMPONENT_REF)) return NO_ROOT_SIZE;
    const subcomponents = (variantsYaml.subcomponents ?? {}) as Record<string, Record<string, unknown>>;
    const sub = subcomponents[ref.slice(SUBCOMPONENT_REF.length)];
    const elements = (((sub?.default ?? {}) as Record<string, unknown>).elements ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    return rootSizeOf(elements.root?.styles as Record<string, unknown> | undefined);
  };

  // Consumed means "folded into the control and never drawn", which is true of
  // both layers only in the full collapse.
  //
  // Where the control is drawn AT the value element, that element renders — it
  // IS the control — so it needs its own rule like any other: its sizing, its
  // track in the row, its text. Treating it as consumed emitted nothing but the
  // user-agent reset, leaving the input at the browser's intrinsic width. That
  // reads as a field that truncates typing part-way across, and as a smaller box
  // inset inside the one the design drew.
  const consumedByCollapse = new Map<string, 'value' | 'placeholder'>();
  if (collapseControl) {
    const drawnAtValue = controlElement !== collapseControl;
    for (const [elemKey, role] of Object.entries(elemRoles)) {
      if (role === 'value' && drawnAtValue) continue;
      if (role === 'value' || role === 'placeholder') consumedByCollapse.set(elemKey, role);
    }
  }

  return {
    defaultBlock,
    defaultElements,
    variantList,
    defaultKeys,
    structuralKeys,
    needsRelative,
    parentOf,
    gradientStrokeKeys,
    strokeInLayoutKeys,
    parentLayoutMode,
    parentCrossAxisAlignment,
    styleOptions,
    collapseControl,
    controlElement,
    consumedByCollapse,
    contentStylesOf,
    instanceRootSize,
    slotHost,
  };
}
