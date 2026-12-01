// What paints the element's surface and its text (specs#691).
//
// One spec key can land on different CSS properties depending on what the
// element is: a glyph tints through a mask, a shape paints a background, and an
// untyped element keeps the legacy SVG `fill`.
import { colorValue } from '../values/colors.js';
import { gradientValue } from '../values/gradients.js';
import { colorStackValue, isColorStack } from '../values/stacks.js';

/**
 * A stacked value as one `background` declaration, or a warning.
 *
 * A stack reaching the solid branch resolved to nothing and emitted no
 * declaration at all — indistinguishable from a surface authored with no
 * paint. Null here is always reported, never silent.
 */
function stackBackground(value: unknown, tokensFormat: string, key: string): string | null {
  const layers = colorStackValue(value, tokensFormat);
  if (layers) return layers;
  console.warn(`⚠ ${key}: a stacked value had an item this transform could not render — no background emitted`);
  return null;
}

export function fillDecls(
  styles: Record<string, unknown>,
  tokensFormat: string,
  elemType: string | undefined,
): string[] {
  const decls: string[] = [];

  if ('backgroundColor' in styles) {
    if (isColorStack(styles.backgroundColor)) {
      const layers = stackBackground(styles.backgroundColor, tokensFormat, 'backgroundColor');
      if (layers) decls.push(`background: ${layers}`);
    } else {
      const g = gradientValue(styles.backgroundColor, tokensFormat);
      if (g) {
        decls.push(`background: ${g}`);
      } else {
        const v = colorValue(styles.backgroundColor, tokensFormat);
        if (v) decls.push(`background: ${v}`);
      }
    }
  }

  if ('textColor' in styles) {
    // Gradient text: paint the gradient as a background clipped to the glyphs.
    // A stack takes the same bundle — the layer list is still a background, and
    // clipping it to the glyphs is the only way any of it paints text.
    const clipped = isColorStack(styles.textColor)
      ? stackBackground(styles.textColor, tokensFormat, 'textColor')
      : gradientValue(styles.textColor, tokensFormat);
    if (clipped) {
      decls.push(`background: ${clipped}`);
      decls.push('-webkit-background-clip: text');
      decls.push('background-clip: text');
      decls.push('color: transparent');
    } else {
      const v = colorValue(styles.textColor, tokensFormat);
      if (v) decls.push(`color: ${v}`);
    }
  }

  if ('fillColor' in styles) {
    // Gradient fills paint as background-image — through the mask for
    // glyphs/vectors, directly for shapes. Untyped legacy `fill` (SVG paint)
    // has no inline-gradient equivalent and is skipped; a stack is a layer
    // list, so the same exclusion applies to it.
    const layered = isColorStack(styles.fillColor)
      ? stackBackground(styles.fillColor, tokensFormat, 'fillColor')
      : gradientValue(styles.fillColor, tokensFormat);
    if (layered) {
      if (elemType !== undefined) decls.push(`background: ${layered}`);
    } else {
      const v = colorValue(styles.fillColor, tokensFormat);
      if (v) {
        // Anatomy type decides the paint target: glyphs/vectors render as
        // mask-tinted boxes (background-color shows through the mask shape);
        // shape elements render as plain boxes; untyped keeps legacy fill.
        if (elemType === 'glyph' || elemType === 'vector') decls.push(`background-color: ${v}`);
        else if (elemType === undefined) decls.push(`fill: ${v}`);
        else decls.push(`background: ${v}`);
      }
    }
  }

  return decls;
}
