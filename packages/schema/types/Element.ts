import { Children } from "./Children.js";
import { ContentStyles, Styles } from "./Styles.js";
import { PropConfigurations } from "./PropConfigurations.js";
import { PropBinding } from "./PropBinding.js";
import { SubcomponentRef } from "./Anatomy.js";
import { SlotContentRef } from "./SlotContentRef.js";

/**
 * Represents elements within a component.
 */
export type Elements = Record<string, Element>;

/**
 * The theme an element selects for each token group, keyed by the group name as the
 * token source spells it (ADR-123).
 *
 * A token resolves to a different value under a different theme, and which theme
 * applies is a fact of the element rather than of the token.
 *
 * The key is verbatim rather than formatted to `spec.keys`, because a group name is
 * already verbatim everywhere else it appears — it leads a `TokenReference.$token`
 * path. A key spelled otherwise could not be matched against the references the
 * selection governs.
 *
 * `null` selects nothing for that group. It is how a layer removes a selection the
 * layer beneath made: an absent key inherits, where a `null` key overrides the
 * inherited selection with no selection — the same distinction `null` draws in a
 * prop configuration.
 *
 * @since 0.41.0
 */
export type Themes = Record<string, string | null>;

/**
 * Represents a single element within a component.
 */
export type Element = {
  children?: Children;
  parent?: string | null;
  styles?: Styles;
  /**
   * How primitive content filling this element is formatted — distinct from `styles`,
   * the element's own. Meaningful only on a slot element; the mechanics live on
   * {@link ContentStyles} (ADR-102).
   * @since 0.39.0
   */
  contentStyles?: ContentStyles;
  propConfigurations?: PropConfigurations;
  /**
   * The theme this element selects for each token group. Written only on the element
   * that selects it, so descendants inherit it and a key is never the effective
   * selection (ADR-123).
   * @since 0.41.0
   */
  themes?: Themes;
  /** The component or component set name, a prop binding for instance swaps, or a subcomponent reference. */
  instanceOf?: string | PropBinding | SubcomponentRef;
  /** The content for content-bearing elements: text string for text elements, glyph name for glyph elements, or a PropBinding reference. */
  content?: string | PropBinding;
  /** Platform extensions; `com.figma` carries capture provenance. @since 0.32.0 */
  $extensions?: ElementExtensions;
};

/**
 * Figma capture provenance for an element, plus the one authored render intent.
 *
 * The record members (`content`, `styles`, `children`, `multipleMatches`) are written
 * when a primitive layer in composed example content is promoted to an instance of a
 * design system component (ADR-074). Whether an element renders back as the primitive it
 * stood for is governed by the `conventions.primitives` table the consumer holds —
 * `elementType` names the kind, the entry's `map` reversed supplies values — with the
 * record as the value cache for what the current table cannot reverse (ADR-132).
 *
 * @since 0.32.0
 */
export interface FigmaElementExtension {
  /**
   * Authored render intent: `'instance'` pins this element to render as the component
   * instance `instanceOf` names, never restored as a primitive layer — overriding the
   * `conventions.primitives` table and any capture record.
   *
   * Absence means no statement: the table decides. The one member of this extension an
   * author writes; capture never does.
   *
   * @since 0.43.0
   */
  render?: 'instance';
  /**
   * This element was a primitive layer promoted to a component instance, rather than an
   * instance the designer placed.
   *
   * @deprecated Legacy records only (ADR-132). Capture no longer writes it: restoration
   * eligibility comes from the `conventions.primitives` table, so no per-element flag is
   * needed. A consumer still honors it on records written before 0.43.0, inferring the
   * layer kind from the consumed `styles` keys.
   */
  promotedPrimitive?: boolean;
  /**
   * More than one `conventions.primitives` entry resolved against this element, and the
   * highest-scoring one was chosen.
   *
   * A durable record rather than a warning that scrolls past. Two components claiming
   * one layer may be a legitimate description of a design system, or it may be a
   * conventions file that has drifted — either way the ambiguity is a property of this
   * element, and something a reader or a lint pass can act on later.
   *
   * Absent means exactly one entry resolved.
   */
  multipleMatches?: boolean;
  /**
   * The content the promotion consumed — a text layer's string or a glyph's name.
   *
   * Recorded beside `styles` rather than among them, because content is not a style.
   * The value cache's content half: a consumer restores from the current table's
   * reversed `map` first, and from this record where the table no longer maps the
   * value (ADR-132).
   */
  content?: string | PropBinding;
  /**
   * The styles the promotion consumed, recorded verbatim as captured.
   *
   * The value cache's style half. The current `conventions.primitives` entry is the
   * restoration authority; this record answers for what its reversed `map` cannot — a
   * removed values row, a renamed entry, an ambiguous reverse lookup (ADR-132).
   */
  styles?: Styles;
  /**
   * The hoisted slot fill of a promoted container — the subtree the frame held,
   * moved into `slotContentExamples` when the frame became an instance (ADR-076).
   *
   * The container analogue of `content`, and the one record the table cannot stand in
   * for: a `conventions.primitives` entry can name a container's kind and reverse its
   * props, but only this pointer says where the hoisted subtree went — so restoring a
   * hoisted container requires it under ADR-132 exactly as before (ADR-090).
   *
   * @since 0.33.0
   */
  children?: SlotContentRef;
  /**
   * The layout the collapsed wrapper layer declared that this element's own `styles`
   * cannot carry, recorded verbatim as captured (ADR-129).
   *
   * Wrapper collapse leaves one element where Figma has two layers, and the element
   * takes the child's `type`. Two things then have no home in `styles`: a layout key
   * the child's type does not admit — a `layoutMode` or `padding` on a `text` root —
   * and, where the child is a `slot`, the sizing or arrangement the wrapper declared
   * differently from the slot. Both belong to the wrapper, and both are applied to the
   * wrapper when it is rebuilt rather than to the recreated child.
   *
   * Distinct from `styles` above, which records what a *promotion* consumed. Both are
   * restoration records and they never describe the same layer.
   *
   * Absent means the wrapper declared nothing this element does not already state.
   *
   * @since 0.43.0
   */
  wrapperStyles?: Styles;
}

/**
 * DTCG-style platform extensions for an element.
 *
 * @since 0.32.0
 */
export interface ElementExtensions {
  'com.figma'?: FigmaElementExtension;
}

/**
 * Element types derived from Figma node analysis
 */
export type ElementType =
  | 'text'
  | 'glyph'
  | 'vector'
  | 'container'
  | 'slot'
  | 'instance'
  | 'line'
  | 'ellipse'
  | 'rectangle'
  | 'polygon'
  | 'star';
