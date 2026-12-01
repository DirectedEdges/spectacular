// Stacked paints (ADR-130).
import { colorValue } from './colors.js';
import { gradientValue, isGradient } from './gradients.js';
import { isTokenRef } from './tokens.js';

/** A stacked value: two or more paints, the bottom one first (DSPEC-82). */
export function isColorStack(v: unknown): v is unknown[] {
  return Array.isArray(v) && v.length > 1;
}

/**
 * A token reference whose value is a stacked fill or stroke style.
 *
 * The spec carries the reference, not the paints — those live in the style,
 * and reach CSS through the custom property the tokens transform writes.
 * `$type` is the only thing that says the reference resolves to more than one
 * paint, which is why ADR-130 added the member.
 */
export function isColorStackToken(v: unknown): boolean {
  return isTokenRef(v) && (v as { $type?: string }).$type === 'colorStack';
}

/**
 * Render a stack as a CSS `background` layer list.
 *
 * **CSS lists the top layer first**, where the spec lists the bottom one
 * first, so the list is reversed exactly here — the one place in the pipeline
 * that reverses it (DSPEC-83). A generator that reversed independently would
 * disagree with the one that did not, and only a visual diff would catch it.
 *
 * A solid item becomes a degenerate single-stop gradient, because `background`
 * layers are images: a bare colour in the comma list is not a layer, and
 * `background-color` can only hold the bottom one. An opaque solid above
 * anything therefore hides what is below it, which is what it does on the
 * canvas too.
 *
 * Returns null when any item fails to render, rather than a shorter stack:
 * dropping one layer silently changes what the surface looks like, and the
 * caller warns on null.
 */
export function colorStackValue(v: unknown, tokensFormat = 'TOKEN'): string | null {
  if (!isColorStack(v)) return null;
  const layers: string[] = [];
  for (const item of [...v].reverse()) {
    const layer = isGradient(item)
      ? gradientValue(item, tokensFormat)
      : solidLayer(colorValue(item, tokensFormat));
    if (!layer) return null;
    layers.push(layer);
  }
  return layers.join(', ');
}

/** A solid colour as a background layer — the degenerate gradient CSS needs. */
function solidLayer(color: string | null): string | null {
  return color ? `linear-gradient(${color} 0 0)` : null;
}
