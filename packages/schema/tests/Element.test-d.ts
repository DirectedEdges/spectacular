/**
 * Type-level tests for Element.content field.
 *
 * These files are intentionally never executed — they are compiled with tsc
 * to assert that the type shape is correct.
 */
import type { Element, PropBinding, SubcomponentRef, Themes } from '../types/index.js';

// ─── Element.content accepts string | PropBinding ───────────────────────────

const contentString: Element = { content: 'Submit' };
const contentGlyph: Element = { content: 'caret-down' };
const contentBound: Element = { content: { $binding: '#/props/label' } };

// ─── Element.instanceOf accepts string | PropBinding | SubcomponentRef ──────

const instanceString: Element = { instanceOf: 'Button' };
const instanceBound: Element = { instanceOf: { $binding: '#/props/icon' } };
const instanceSubRef: Element = { instanceOf: { $ref: '#/subcomponents/formLabel' } };

// content is optional — empty element is valid
const emptyElement: Element = {};

// Old { $ref } shape must NOT compile as Element.content
// @ts-expect-error: { $ref } is not valid for content
const _oldContent: Element = { content: { $ref: '#/props/label' } };

// ─── Element.text has been removed ──────────────────────────────────────────

// @ts-expect-error: text property no longer exists on Element
const _removedText: Element = { text: 'Submit' };

// ─── Capture provenance for a promoted element (ADR-084) ──────────────────────

// A promoted layer records that it was promoted, and the styles the promotion consumed
const promoted: Element = {
  instanceOf: 'dsTypography',
  propConfigurations: { color: 'On surface', size: 400 },
  styles: { layoutSizingHorizontal: 'FILL' },
  $extensions: {
    'com.figma': {
      promotedPrimitive: true,
      multipleMatches: true,
      styles: { textColor: { $token: 'Color/On surface', $type: 'color' } },
    },
  },
};

// Both members are independent: a promotion that consumed no styles records the flag alone
const promotedNoResidue: Element = {
  instanceOf: 'dsIcon',
  propConfigurations: { name: 'add' },
  $extensions: { 'com.figma': { promotedPrimitive: true } },
};

// A promoted container records the hoisted fill it held, beside the consumed styles (ADR-090)
const promotedContainer: Element = {
  instanceOf: 'dsLayout',
  propConfigurations: {
    direction: 'VERTICAL',
    children: { $slotContent: '#/components/dsCard/slotContentExamples/dsCard__content__children' },
  },
  $extensions: {
    'com.figma': {
      promotedPrimitive: true,
      children: { $slotContent: '#/components/dsCard/slotContentExamples/dsCard__content__children' },
      styles: { layoutMode: 'VERTICAL' },
    },
  },
};

const inlineExtensionChildren: Element = {
  // @ts-expect-error — the extension's children is a SlotContentRef, never inline content
  $extensions: { 'com.figma': { children: ['label'] } },
};

// @ts-expect-error — the extension namespace is closed
const unknownNamespace: Element = { $extensions: { 'com.example': { promotedPrimitive: true } } };

// @ts-expect-error — the figma extension is closed to its declared members
const unknownMember: Element = { $extensions: { 'com.figma': { promotedFrom: 'text' } } };

// ─── Authored render intent (ADR-132) ─────────────────────────────────────────

// An author pins a hand-authored or promoted instance to render as the instance
const pinnedInstance: Element = {
  instanceOf: 'dsIcon',
  propConfigurations: { name: 'add' },
  $extensions: { 'com.figma': { render: 'instance' } },
};

// The intent coexists with a legacy record — explicit intent outranks it
const pinnedOverRecord: Element = {
  instanceOf: 'dsTypography',
  $extensions: { 'com.figma': { render: 'instance', promotedPrimitive: true, content: 'Heading' } },
};

// 'instance' is the only authored value — primitive kinds are the table's to name
// @ts-expect-error: render admits only 'instance'
const _renderGlyph: Element = { $extensions: { 'com.figma': { render: 'glyph' } } };

// @ts-expect-error: render is a literal, not an open string
const _renderOpen: Element = { $extensions: { 'com.figma': { render: 'primitive' } } };

// ─── Element.contentStyles — per-primitive formatting for a slot (ADR-102) ────

// A slot element carries its own styles and, separately, the formatting each primitive
// kind filling it takes on
const slotWithContentStyles: Element = {
  styles: { padding: 8, mainAxisAlignment: 'CENTER' },
  contentStyles: {
    $text: {
      typography: { $token: 'DS Type.Label.Medium', $type: 'typography' },
      textColor: { $token: 'DS Color.Text.OnPrimary', $type: 'color' },
    },
    $glyph: {
      fillColor: { $token: 'DS Color.Icon.OnPrimary', $type: 'color' },
    },
  },
};

// Either kind alone is valid — a text-only slot records only $text
const textOnlyContent: Element = {
  contentStyles: { $text: { textColor: '#FFFFFF', maxLines: 1 } },
};
const glyphOnlyContent: Element = { contentStyles: { $glyph: { fillColor: '#FFFFFF' } } };

// contentStyles is optional, and empty blocks at either level are valid
const emptyContentStyles: Element = { contentStyles: {} };
const emptyKindBlock: Element = { contentStyles: { $text: {} } };

// A per-variant override carries only what changes, per kind
const variantOverride: Element = {
  contentStyles: {
    $text: { textColor: { $token: 'DS Color.Text.Subtle', $type: 'color' } },
    $glyph: { fillColor: { $token: 'DS Color.Icon.Subtle', $type: 'color' } },
  },
};

// The keys are the marker vocabulary — nothing else
// @ts-expect-error: $image is not a primitive marker
const _unknownKind: Element = { contentStyles: { $image: { fillColor: '#FF0000' } } };

// @ts-expect-error: the sigil is part of the key
const _bareKindKey: Element = { contentStyles: { text: { textColor: '#FFFFFF' } } };

// Properties cannot be written at the top level — they belong under a kind
// @ts-expect-error: contentStyles is keyed by primitive, not a flat style block
const _flatBlock: Element = { contentStyles: { textColor: '#FFFFFF' } };

// Each kind's set is closed — a container's own styling cannot enter either
// @ts-expect-error: padding is not a content-formatting property
const _paddingInText: Element = { contentStyles: { $text: { padding: 8 } } };

// @ts-expect-error: backgroundColor is not a content-formatting property
const _backgroundInText: Element = { contentStyles: { $text: { backgroundColor: '#FF0000' } } };

// A glyph carries its own dimensions — it is sized, not laid out
const glyphSized: Element = {
  contentStyles: {
    $glyph: {
      fillColor: { $token: 'DS Color.Icon.OnPrimary', $type: 'color' },
      width: { $token: 'DS Size.Icon.Small', $type: 'dimension' },
      height: { $token: 'DS Size.Icon.Small', $type: 'dimension' },
    },
  },
};

// Text properties do not format a glyph
// @ts-expect-error: typography is not a glyph content-formatting property
const _typographyInGlyph: Element = { contentStyles: { $glyph: { typography: { fontSize: 14 } } } };

// @ts-expect-error: maxLines is not a glyph content-formatting property
const _maxLinesInGlyph: Element = { contentStyles: { $glyph: { maxLines: 1 } } };

// ...and the glyph members do not apply to text. A text run's measure comes from its
// container, so width is a glyph member and must not be a text one — the asymmetry only
// the keyed shape can express
// @ts-expect-error: fillColor is not a text content-formatting property
const _fillInText: Element = { contentStyles: { $text: { fillColor: '#FF0000' } } };

// @ts-expect-error: width is not a text content-formatting property
const _widthInText: Element = { contentStyles: { $text: { width: 100 } } };

// ─── Element.themes — the modes an element pins (ADR-123) ─────────────────────

// One collection, pinned by name; the key is the collection as the source spells it
const pinned: Element = { themes: { 'DE Color': 'Dark' } };

// Several collections at once, alongside the styles the pin governs
const multiplePins: Element = {
  themes: { 'DE Color': 'Dark', 'DE Space': 'Compact' },
  styles: { backgroundColor: { $token: 'DE Color/Surface/Primary', $type: 'color' } },
};

// A pin equal to the collection's default mode is still a pin
const explicitDefault: Element = { themes: { 'DE Color': 'Light' } };

// themes is optional, and an empty map is valid — an element that pins nothing omits it
const noPins: Element = { styles: { padding: 8 } };
const emptyThemes: Element = { themes: {} };

// The map stands alone — an element whose only authored fact is a pin
const pinOnly: Element = { themes: { 'DE Color': 'Dark' } };

// Themes is exported in its own right, for a consumer resolving pins across a tree
const themesAlone: Themes = { 'DE Shape': 'Subtle round' };

// A value is a mode name, never a binding — configuration-driven pins are deferred
// @ts-expect-error: a themes value is a string, not a PropBinding
const _boundPin: Element = { themes: { 'DE Color': { $binding: '#/props/theme' } } };

// ...and never an object carrying its own provenance: keys are names, nothing more
// @ts-expect-error: a themes value is a string, not an object
const _wrappedPin: Element = { themes: { 'DE Color': { mode: 'Dark' } } };

// @ts-expect-error: a themes value is a string, not a nested map of modes
const _nestedPins: Element = { themes: { 'DE Color': { Dark: true } } };

// ─── Element.themes — null selects nothing (ADR-123 Decision 7) ───────────────

// A layering variant removes a selection the default variant made
const removesSelection: Element = { themes: { 'DE Color': null } };

// Mixed in one map: one group re-themed, another withdrawn
const rethemeAndRemove: Element = { themes: { 'DE Color': 'Dark', 'DE Space': null } };

// The exported type admits it too
const nullableAlone: Themes = { 'DE Shape': null };

// Still not a binding — the deferral is unchanged by null
// @ts-expect-error: a themes value is a string or null, not a PropBinding
const _stillNoBinding: Element = { themes: { 'DE Color': { $binding: '#/props/theme' } } };

// And `undefined` is not the way to say it — an absent key is, which is a different fact
// @ts-expect-error: undefined is not a theme value; omit the key instead
const _undefinedNotNull: Element = { themes: { 'DE Color': undefined } };

// ─── $extensions['com.figma'].wrapperStyles (ADR-129) ─────────────────────────

// A text root records the wrapper's layout, which a text element cannot hold
const textWrapper: Element = {
  styles: { layoutSizingHorizontal: 'FILL', textColor: { $token: 'Color/Text', $type: 'color' } },
  $extensions: {
    'com.figma': {
      wrapperStyles: { layoutMode: 'HORIZONTAL', crossAxisAlignment: 'CENTER', padding: 8 },
    },
  },
};

// A slot root records the sizing and arrangement the wrapper declared differently
const slotWrapper: Element = {
  $extensions: {
    'com.figma': {
      wrapperStyles: { layoutSizingVertical: 'HUG', crossAxisAlignment: 'CENTER' },
    },
  },
};

// It takes the full Styles surface, including token-bound values
const tokenBound: Element = {
  $extensions: {
    'com.figma': {
      wrapperStyles: { minHeight: { $token: 'Density/control/height/sm', $type: 'dimension' } },
    },
  },
};

// It sits beside the promotion record without either standing in for the other
const bothRecords: Element = {
  $extensions: {
    'com.figma': {
      promotedPrimitive: true,
      styles: { fillColor: { $token: 'Color/Icon', $type: 'color' } },
      wrapperStyles: { layoutMode: 'VERTICAL' },
    },
  },
};

// Optional — a collapse where the wrapper added nothing records no key
const noWrapperStyles: Element = { $extensions: { 'com.figma': { promotedPrimitive: true } } };

// It is a Styles map, not a loose record
const _badWrapperValue: Element = {
  $extensions: {
    // @ts-expect-error: layoutMode takes a LayoutMode, not an arbitrary string
    'com.figma': { wrapperStyles: { layoutMode: 'SIDEWAYS' } },
  },
};

// ...and not a second element
const _wrapperAsElement: Element = {
  $extensions: {
    // @ts-expect-error: wrapperStyles holds styles, not an element's own members
    'com.figma': { wrapperStyles: { parent: 'root' } },
  },
};
