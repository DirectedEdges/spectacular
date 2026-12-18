// Neutralising what a role's emitted element brings with it (specs#691).
//
// A role (ADR-067) can replace a `div` with a real `<button>`, `<a>` or
// `<input>`. The spec's declarations were authored against the plain box, so the
// user-agent styling the new tag carries has to go first — and the rules that do
// that must land before any spec declaration.
import { toKebab } from '../../naming.js';
import { rootSelector } from './selectors.js';
import type { RootForm } from '../types.js';

/**
 * Roles whose emitted element carries user-agent styling a `div` never had.
 *
 * Swapping the tag inherits the UA's own border, background, font and padding,
 * which the spec's declarations were authored without. The most visible symptom
 * is a size change between states: a state block that sets `border-width`
 * suppresses the UA border, and the state that does not set one keeps it, so the
 * control changes size when it changes state.
 */
export const UA_STYLED_ROLES = new Set(['button', 'togglebutton', 'link', 'disclosure', 'textbox', 'image']);

/** Neutralize the emitted element's UA styling so the spec's declarations govern. */
export function uaResetDecls(role: string): string[] {
  const decls = [
    'appearance: none',
    '-webkit-appearance: none',
    'background: none',
    'border: 0',
    'margin: 0',
    'padding: 0',
    'font: inherit',
    'color: inherit',
    'text-align: inherit',
  ];
  // An anchor is not a button: it carries link decoration rather than a border.
  if (role === 'link') decls.push('text-decoration: none');
  // An image carries none of the chrome above. What it carries is its own
  // INTRINSIC SIZE, which is the thing the box it replaced did not have, and
  // two consequences follow:
  //
  // - An inline replaced element sits on the text baseline and leaves descender
  //   space beneath it — a few unexplained pixels of gap under every picture.
  // - Its box is sized from the picture rather than from the layout. A `<div>`
  //   has no intrinsic size, so a flex container stretched it to the full cross
  //   axis and `background-size` had a real box to fit into; a replaced element
  //   is not stretched, so without these the box takes the asset's own
  //   proportions and `object-fit` has nothing left to do — `cover` and
  //   `contain` render identically, which is how this was found.
  //
  // A floor, not an override: these land before every spec declaration, so a
  // width, height or display the spec states still wins.
  if (role === 'image') decls.push('display: block', 'width: 100%', 'height: 100%');
  return decls;
}

/**
 * Every reset and injected-control rule the component's roles call for, in the
 * order the stylesheet needs them: non-root elements first, then proxy inputs,
 * then the root.
 */
export function roleResetLines(
  componentClass: string,
  rootAs: RootForm,
  elemRoles: Record<string, string>,
  /**
   * The element a collapsing role's native control is drawn at, where that is
   * not the annotated element itself. The reset belongs to the control, so a
   * wrapping role sends it to the value layer — written against the box it
   * erases the border, background and padding that make the field a field.
   */
  controlElement?: string,
  /**
   * Whether the component draws a focus state of its own, so the box already
   * shows focus and the platform default is not needed there.
   */
  declaresFocus?: boolean,
): string[] {
  const rootSel = rootSelector(componentClass, rootAs);
  const lines: string[] = [];

  // A non-root element whose role emits a native control needs the same
  // neutralization, scoped to its own selector — a disclosure trigger layer
  // becomes a real <button>, and browser chrome would paint over the design.
  for (const [elemKey, elemRole] of Object.entries(elemRoles)) {
    if (elemKey === 'root' || !UA_STYLED_ROLES.has(elemRole)) continue;
    const drawnAtChild = !!controlElement && controlElement !== elemKey;
    const target = drawnAtChild ? controlElement! : elemKey;
    lines.push(
      `/* ${elemRole} role: neutralize user-agent styling for the emitted element. */`,
      `.${componentClass}__${toKebab(target)} {`,
      ...uaResetDecls(elemRole).map(d => `  ${d};`),
      // The platform's focus ring belongs on the field, and the field is the
      // box. While the control WAS the box the default landed correctly; drawn
      // inside one it paints a second ring within the first, which is the
      // browser outlining a box the reader does not perceive as the control.
      ...(drawnAtChild ? ['  outline: none;'] : []),
      '}',
      '',
    );
    // Removing a focus ring without replacing it is how a field becomes
    // unusable by keyboard. Where the design draws its own focus state the box
    // already shows one and this would double it; where it draws none, the
    // platform default moves up to the box rather than disappearing.
    if (drawnAtChild && !declaresFocus) {
      lines.push(
        `/* ${elemRole} role: the platform focus ring, on the box the control sits in. */`,
        `.${componentClass}__${toKebab(elemKey)}:focus-within {`,
        '  outline: auto;',
        '}',
        '',
      );
    }
  }

  // A proxy-input role injects a hidden native control beside the visual
  // proxy, which is itself the click-target <label htmlFor> — its whole
  // footprint activates the input with no positioning involved. The input is
  // visually hidden but still focusable and announceable.
  for (const [elemKey, elemRole] of Object.entries(elemRoles)) {
    if (elemRole !== 'checkbox' && elemRole !== 'switch') continue;
    // The root's class is the bare block, not `block__root`, and the scaffold
    // names the injected input after the element's own class — so deriving
    // `block__root` here produces three selectors that match nothing and leave
    // the proxy input visible. The `host` form is untouched: its root is
    // `:host`, which cannot take an `-input` suffix.
    const base =
      elemKey === 'root' && rootAs !== 'host'
        ? rootSel()
        : `.${componentClass}__${toKebab(elemKey)}`;
    lines.push(
      `/* ${elemRole} role: the click-target proxy label and its injected input. */`,
      `${base} {`,
      '  cursor: pointer;',
      '}',
      `${base}-input {`,
      '  position: absolute;',
      '  width: 1px;',
      '  height: 1px;',
      '  margin: -1px;',
      '  padding: 0;',
      '  overflow: hidden;',
      '  clip: rect(0 0 0 0);',
      '  white-space: nowrap;',
      '  border: 0;',
      '}',
      // The platform focus ring draws around the focused element — the hidden
      // input, which has no visible box. Re-draw it on the visible proxy: the
      // input is injected immediately before the proxy, so the adjacent-sibling
      // selector holds by construction, and `outline-style: auto` asks for the
      // platform's own ring rather than imitating it.
      `${base}-input:focus-visible + ${base} {`,
      '  outline: auto;',
      '  outline-offset: 2px;',
      '}',
      '',
    );
  }

  const rootRole = elemRoles.root;
  if (rootRole && UA_STYLED_ROLES.has(rootRole)) {
    if (rootAs === 'host') {
      // The shadow root renders a real interactive element wrapping the root's
      // content, so the platform supplies keyboard activation and `disabled`.
      // It is styled to nothing and takes no box: the host keeps the root's
      // layout and appearance exactly as the rules below describe them.
      lines.push(
        `/* ${rootRole} role: the inner semantic element carries behavior, not appearance. */`,
        '[part="button"] {',
        ...uaResetDecls(rootRole).map(d => `  ${d};`),
        '  display: contents;',
        '}',
        '',
      );
    } else {
      lines.push(
        `/* ${rootRole} role: neutralize user-agent styling for the emitted element. */`,
        `${rootSel()} {`,
        ...uaResetDecls(rootRole).map(d => `  ${d};`),
        '}',
        '',
      );
    }
  }

  return lines;
}
