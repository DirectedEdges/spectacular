// The anatomy marker — the numbered dot that ties an element in the anatomy
// list to the same element on the stage.
//
// One module because there are two of them. The list draws an HTML circle and
// the stage draws an SVG one, and while the size and the number's position
// lived in two files they drifted: the two read at different sizes, and the
// digit sat centred in one and a little high in the other. Nobody can name
// that difference looking at it, and everybody sees it.

/** Diameter in px. The list and the stage both read this. */
export const MARKER_SIZE = 20;

/** Radius, for the stage's SVG circle. */
export const MARKER_R = MARKER_SIZE / 2;

/** Type size inside the dot, in px. Scaled with the dot rather than pinned. */
export const MARKER_FONT = 12;

/**
 * Vertical centring for the SVG number.
 *
 * `dominant-baseline: central` is the obvious spelling and the unreliable one —
 * browsers disagree on where it puts a digit, and the stage's number sat high
 * against the list's flex-centred twin. A `dy` in ems off the default
 * alphabetic baseline lands the same everywhere.
 */
export const MARKER_TEXT_DY = '0.355em';

/** The anatomy list's marker, as a stylesheet rule. */
export const MARKER_CSS = `
.sxov .amark { width:${MARKER_SIZE}px; height:${MARKER_SIZE}px; border-radius:50%; background:var(--anno); color:#fff;
  font-family:system-ui,sans-serif; font-size:${MARKER_FONT}px; font-weight:700; font-variant-numeric:tabular-nums;
  display:inline-flex; align-items:center; justify-content:center; line-height:1; flex:none;
  position:absolute; top:50%; transform:translateY(-50%); }
`;

/** The stage's marker: the dot and its number, centred on (x, y). */
export function markerSvg(n: number | string, x: number, y: number): string {
  return (
    `<circle cx="${x}" cy="${y}" r="${MARKER_R}" fill="var(--anno)"></circle>` +
    `<text x="${x}" y="${y}" dy="${MARKER_TEXT_DY}" text-anchor="middle" fill="#fff"` +
    ` font-size="${MARKER_FONT}" font-weight="700" font-family="system-ui"` +
    ` style="font-variant-numeric:tabular-nums">${n}</text>`
  );
}
