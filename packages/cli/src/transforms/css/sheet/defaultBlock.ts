// The base rules: what every element looks like before any variant (specs#691).
import { styleToCSS } from '../style/styleToCSS.js';
import { layoutToCSS } from '../style/layoutToCSS.js';
import { coversParent } from '../analysis/layoutQueries.js';
import { toKebab } from '../../naming.js';
import { composedSelector, elemSelector, rootSelector, splitChildrenLayout } from './selectors.js';
import {
  TEXT_PROPERTIES, EMPTY_MASK, backgroundImageDecls, gradientRingRule, inlineBlockIfBoxed, isGlyphLike,
  overlapRule, preserveLineBreaks,
} from './elementRules.js';
import { imageRoleTakesFill, imageElementFitDecls } from './imageRole.js';
import { decorationIsHitTransparent, DECORATION_HIT_DECL } from './decorationRole.js';
import { defaultContentStylesLines, slotAdmitsComponents } from './contentRules.js';
import { resolveContentStyles } from '../analysis/contentStylesRead.js';
import type { ImagesCssContext, RootForm } from '../types.js';
import type { SpecAnalysis } from '../analysis/analyzeSpec.js';

export interface DefaultBlockInput {
  componentClass: string;
  rootAs: RootForm;
  tokensFormat: string | undefined;
  elemTypes: Record<string, string>;
  elemRoles: Record<string, string>;
  images: ImagesCssContext | undefined;
  facts: SpecAnalysis;
  /** api.yaml's props, for an element whose content binds to one. */
  apiProps: Record<string, Record<string, unknown>>;
}

export interface DefaultBlockResult {
  lines: string[];
  /**
   * Elements whose default rule already states a `display`.
   *
   * The variant loop needs this: re-asserting the inline-block floor there
   * attaches a `display` to a rule whose only job is a size change, and that
   * rule then outranks the single-attribute rule that hid the element.
   */
  displayedInDefault: Set<string>;
}

export function defaultBlockLines(input: DefaultBlockInput): DefaultBlockResult {
  const { componentClass, rootAs, tokensFormat, elemTypes, elemRoles, images, facts, apiProps } = input;
  const rootSel = rootSelector(componentClass, rootAs);
  const {
    defaultElements, parentOf, needsRelative, structuralKeys, consumedByCollapse,
    collapseControl, controlElement,
  } = facts;

  /**
   * Whether this element's whole content in the spec is other elements.
   *
   * True only where it has at least one child and carries no text of its own,
   * which is what makes "nothing rendered inside it" the same as "it has
   * nothing to show".
   */
  const holdsOnlyElements = (elemKey: string): boolean => {
    let hasChild = false;
    for (const parent of parentOf.values()) if (parent === elemKey) { hasChild = true; break; }
    if (!hasChild) return false;
    const elem = defaultElements[elemKey] ?? {};
    if (elem.content !== undefined) return false;
    // Out of flow, and inside a control. Both conditions earn their place.
    //
    // In-flow is excluded because a box with nothing in it is often the point:
    // a checkbox's own box holds a check glyph that hides when unselected, and
    // the box must still draw its border. Hiding those made unselected
    // checkboxes vanish.
    //
    // Inside a control is excluded elsewhere because a positioned empty box is
    // often the point too: a slider's track, a card's overlay, a scrim. The
    // harm being fixed is specific — an affordance group pinned over a field
    // masks the value as it is typed, because it paints a surface across the
    // control with nothing in it.
    const position = ((elem.styles ?? {}) as Record<string, unknown>).position;
    if (position !== 'ABSOLUTE' || !collapseControl) return false;
    for (let p = parentOf.get(elemKey); p; p = parentOf.get(p)) {
      if (p === collapseControl) return true;
    }
    return false;
  };

  /**
   * The sizing a control takes, which is not the sizing its layer declared.
   *
   * A value layer is a text run: its width and height are where the sample text
   * happened to end, measured in a design at one width. A control is not a text
   * run — it takes the space the things beside it leave, and its height comes
   * from the box it sits in. Emitting the layer's own box made a field reserve
   * dead space to one side of a fixed-width input, and a shorter field than its
   * own minimum.
   *
   * So the control fills its track and the declared box is dropped. Everything
   * else the layer declares — its colour, its typography, its alignment — is
   * the field's text styling and is kept exactly.
   */
  const controlStyles = (elemKey: string, styles: Record<string, unknown>) => {
    if (!controlElement || elemKey !== controlElement || controlElement === collapseControl) {
      return styles;
    }
    // `visible` goes too. The layer's visibility says whether the design shows
    // that TEXT — a value layer gives way to a placeholder layer, and a design
    // drawing its empty state hides it outright — while the control is the
    // field itself and is always there. Honouring it emitted `display: none`
    // on the input.
    const { width: _w, height: _h, visible: _v, ...rest } = styles;
    return { ...rest, layoutSizingHorizontal: 'FILL' };
  };

  const lines: string[] = [];
  const displayedInDefault = new Set<string>();
  const foldedText = new Map<'value' | 'placeholder', string[]>();

  for (const [elemKey, elem] of Object.entries(defaultElements)) {
    const selector = elemKey === 'root'
      ? rootSel()
      : composedSelector(elemSelector(componentClass, elemKey), elemTypes[elemKey]);
    const styles = controlStyles(elemKey, (elem.styles ?? {}) as Record<string, unknown>);
    const decls = [
      ...layoutToCSS(styles, tokensFormat, facts.parentLayoutMode(elemKey), true, facts.parentCrossAxisAlignment(elemKey), elemTypes[elemKey] === 'instance', facts.instanceRootSize(elemKey)),
      ...styleToCSS(styles, tokensFormat, elemTypes[elemKey], { ...facts.styleOptions(elemKey), isDefaultBlock: true }),
    ];
    if ('backgroundImage' in styles) {
      decls.push(
        ...(imageRoleTakesFill(elemKey, elemRoles, elemTypes, styles, facts.parentOf)
          ? imageElementFitDecls(styles.backgroundImage)
          : backgroundImageDecls(styles.backgroundImage, images)),
      );
    }

    if (decorationIsHitTransparent(elemKey, elemRoles, facts.parentOf)) {
      decls.push(DECORATION_HIT_DECL);
    }

    // Ellipses are circular unless the spec sets an explicit radius.
    if (elemTypes[elemKey] === 'ellipse' && !decls.some(d => d.startsWith('border-radius:'))) {
      decls.push('border-radius: 50%');
    }
    // Glyphs/vectors paint their background-color through a mask image the
    // scaffold provides via --glyph (an unresolvable mask renders nothing).
    // Spans need block display; without a fill they tint with the inherited
    // text color.
    //
    // Element type decides this, and nothing else. An `instance` delegates its
    // appearance to the component it instantiates — that component masks its own
    // glyph in its own stylesheet — so a wrapper holding an instance draws
    // nothing and must not be given a mask. An earlier version also treated an
    // instance carrying a `name` propConfiguration as glyph-like, which inferred
    // meaning from a prop name and painted a solid `currentColor` box wherever
    // composition resolved the instance instead.
    inlineBlockIfBoxed(elemTypes[elemKey], decls);
    preserveLineBreaks(elem as Record<string, unknown>, apiProps, decls);
    if (decls.some(d => d.startsWith('display:'))) displayedInDefault.add(elemKey);
    if (isGlyphLike(elemTypes[elemKey])) {
      // The fallback masks everything OUT, not nothing. `mask: none` means "do
      // not mask", so a glyph whose name resolves to nothing painted its full
      // `currentColor` box — a solid square wherever an icon prop was left
      // empty. A transparent image is the only way to spell an empty mask, so
      // the element draws nothing until a glyph arrives.
      decls.push(`mask: var(--glyph, ${EMPTY_MASK}) no-repeat center / contain`);
      decls.push(`-webkit-mask: var(--glyph, ${EMPTY_MASK}) no-repeat center / contain`);
      if (!decls.some(d => d.startsWith('display:'))) decls.push('display: block');
      if (!decls.some(d => d.startsWith('background'))) decls.push('background-color: currentColor');
    }
    // A full-bleed absolute child visually IS its rounded parent's surface —
    // without inheriting the radius, its background paints square corners.
    if (
      !decls.some(d => d.startsWith('border-radius:')) &&
      coversParent(styles, (defaultElements[parentOf.get(elemKey) ?? '']?.styles ?? {}) as Record<string, unknown>) &&
      'cornerRadius' in ((defaultElements[parentOf.get(elemKey) ?? '']?.styles ?? {}) as Record<string, unknown>)
    ) {
      decls.push('border-radius: inherit');
    }
    // A slot's content arrives at compose time, and Figma anchors an absolute
    // child to its parent frame — so every slot element establishes the
    // containing block its content may need. Without this, absolutely
    // positioned slot content (an overlay badge pinned to a corner) resolves
    // its insets against the page.
    if (
      (needsRelative.has(elemKey) || elemTypes[elemKey] === 'slot') &&
      !decls.some(d => d.startsWith('position:'))
    ) {
      decls.push('position: relative');
    }
    if (structuralKeys.has(elemKey)) {
      decls.push('display: none');
    }

    const consumed = consumedByCollapse.get(elemKey);
    if (consumed) {
      // Keep the text styling for the control; drop the rest with the element.
      foldedText.set(consumed, decls.filter(d => TEXT_PROPERTIES.has(d.split(':')[0]!.trim())));
      continue;
    }

    // A composed instance's children-layout declarations land on the target's
    // own slot wrapper: the instance root holds that wrapper and nothing else,
    // so a gap or a wrap written there governs one box and is invisible.
    const host = facts.slotHost(elemKey);
    const split = host ? splitChildrenLayout(decls) : { onSlot: [], onRoot: decls };
    if (split.onRoot.length > 0) {
      lines.push(`${selector} {`);
      for (const d of split.onRoot) lines.push(`  ${d};`);
      lines.push('}');
      lines.push('');
    }
    if (host && split.onSlot.length > 0) {
      lines.push(`${selector} > ${elemSelector(toKebab(host.componentKey), host.slotKey)} {`);
      for (const d of split.onSlot) lines.push(`  ${d};`);
      lines.push('}');
      lines.push('');
    }
    // No `instanceFitRule` here any more. It pushed the instance node's size onto
    // a child of the wrapper that carried this class; the emitters now put the
    // class on the composed component's own root, so the size is already on the
    // element that needs it and `composedSelector` is what makes it win.
    lines.push(...overlapRule(selector, styles));
    lines.push(...gradientRingRule(selector, styles, tokensFormat));

    // An unfilled slot is still a flex item, so the parent's gap paints as
    // spacing around nothing. `:empty` covers the react scaffold, which renders
    // the slot's children directly; the webcomponents scaffold always holds a
    // `<slot>` element and so is never `:empty`, and sets data-empty instead.
    if (elemTypes[elemKey] === 'slot') {
      lines.push(`${selector}:empty,`);
      lines.push(`${selector}[data-empty] {`);
      lines.push('  display: none;');
      lines.push('}');
      lines.push('');
    }

    // A group that exists to hold things paints nothing of its own once they
    // are all hidden — but the box is still there, and where it carries a
    // background it covers whatever is behind it. A trailing affordance group
    // pinned over a field's right edge masked the value as it was typed, which
    // reads as the control refusing input rather than as an empty overlay.
    //
    // Scoped three ways, because an empty box is not always a mistake: the
    // element must hold only other ELEMENTS in the spec (a group with text of
    // its own is not empty when they hide), it must actually hold some (a
    // decorative layer with no children — a focus ring — paints by design and
    // must never be hidden), and the test is `:has(> *)` rather than `:empty`
    // so comment markers and template whitespace do not count as content.
    if (elemTypes[elemKey] === 'container' && holdsOnlyElements(elemKey)) {
      lines.push(`${selector}:not(:has(> *)) {`);
      lines.push('  display: none;');
      lines.push('}');
      lines.push('');
    }

    // Formatting for the slot's primitive content (ADR-102) — what the removed
    // anatomy children used to carry. See ./contentRules.ts for where each
    // property lands and the component-fill residuals.
    const contentRead = facts.contentStylesOf(elemKey);
    const content = resolveContentStyles(contentRead, {});
    if (Object.keys(content).length > 0) {
      lines.push(...defaultContentStylesLines({
        slotSel: selector,
        resolved: content,
        tokensFormat,
        // The whole read, not `content`: what the slot HOLDS is a fact about the
        // slot, and a variant may be the only block stating it (contentRules.ts).
        admitsComponents: slotAdmitsComponents(
          elem as Record<string, unknown>,
          apiProps,
          contentRead,
        ),
        rootAs,
        // The element's own rule above already wrote its flex-direction (if
        // any) against this same selector — the vertical-align box must not
        // restate a conflicting one later in the sheet (see contentRules.ts).
        ownHasFlexDirection: decls.some(d => d.startsWith('flex-direction:')),
      }));
    }
  }

  if (collapseControl && controlElement) {
    // The element the control is DRAWN at, which is the value layer wherever the
    // control keeps its own box. Writing an input's font against the box leaves
    // the input with the user-agent's, since an input inherits no font.
    const controlSel =
      controlElement === 'root' ? rootSel() : elemSelector(componentClass, controlElement);
    const valueText = foldedText.get('value') ?? [];
    if (valueText.length) {
      lines.push(
        `/* ${elemRoles[collapseControl]} role: text styling from the consumed value element. */`,
        `${controlSel} {`,
        ...valueText.map(d => `  ${d};`),
        '}',
        '',
      );
    }
    const placeholderText = foldedText.get('placeholder') ?? [];
    if (placeholderText.length) {
      lines.push(
        `/* ${elemRoles[collapseControl]} role: text styling from the consumed placeholder element. */`,
        `${controlSel}::placeholder {`,
        ...placeholderText.map(d => `  ${d};`),
        '}',
        '',
      );
    }
  }

  return { lines, displayedInDefault };
}
