// swiftglyphs — library-level transform compiling the workspace's fetched icon
// SVGs into generated SwiftUI Path code: one function per glyph, a registry
// keyed by the icon's slug. The web targets reference the SVG file by URL and
// let the browser rasterize it; Swift has no SVG renderer, so the path data
// itself becomes code — the same move swifttokens makes for token values.
//
// Output: <workspace>/swiftui/src/glyphs/Glyphs.swift. The emitter's _Runtime
// Glyph view draws from the registry and falls back to a drawn gap for any
// name not in it, so a skipped icon degrades visibly, never silently.
//
// Parsed: <path d> (all commands; arcs converted to cubics), <rect>, <circle>,
// <ellipse>, <polygon>, <polyline>. An icon using strokes, transforms, or
// anything else is skipped with a warning and keeps its fallback.
import fs from 'fs-extra';
import path from 'path';
import { writeAtomic } from './writeAtomic.js';
import type { Transformer, TransformerContext } from '../transforms/transformer.js';

interface GlyphOut {
  slug: string;
  fnName: string;
  lines: string[];
  evenOdd: boolean;
}

export class SwiftGlyphsTransformer implements Transformer {
  readonly name = 'swiftglyphs';

  private workspaceDir?: string;

  async run(_apiYaml: Record<string, unknown>, context: TransformerContext): Promise<void> {
    this.workspaceDir = context.workspaceDir ?? this.workspaceDir;
  }

  async finalize(): Promise<void> {
    const workspaceDir = this.workspaceDir;
    if (!workspaceDir) return;
    const iconsDir = path.join(workspaceDir, 'assets', 'icons');
    if (!fs.existsSync(iconsDir)) {
      console.warn('  [swiftglyphs] no assets/icons directory — skipping (run `specs fetch` first)');
      return;
    }

    const glyphs: GlyphOut[] = [];
    const skipped: string[] = [];
    for (const file of fs.readdirSync(iconsDir).filter((f) => f.endsWith('.svg')).sort()) {
      const slug = file.replace(/\.svg$/, '');
      try {
        const svg = fs.readFileSync(path.join(iconsDir, file), 'utf-8');
        const glyph = compileSvg(slug, svg);
        if (glyph) glyphs.push(glyph);
        else skipped.push(slug);
      } catch {
        skipped.push(slug);
      }
    }

    const source = emitGlyphsFile(glyphs);
    const outPath = path.join(workspaceDir, 'swiftui', 'src', 'glyphs', 'Glyphs.swift');
    await fs.ensureDir(path.dirname(outPath));
    await writeAtomic(outPath, source);

    if (skipped.length) {
      console.warn(
        `⚠ [swiftglyphs] ${skipped.length} icon${skipped.length === 1 ? '' : 's'} not compiled ` +
        `(strokes, transforms, or unparseable) — each renders its drawn-gap fallback: ${skipped.slice(0, 6).join(', ')}` +
        (skipped.length > 6 ? ', …' : ''),
      );
    }
    console.log(`  [swiftglyphs] ${glyphs.length} icons → swiftui/src/glyphs/Glyphs.swift`);
  }
}

// ---------------------------------------------------------------------------
// SVG → path commands
// ---------------------------------------------------------------------------

function compileSvg(slug: string, svg: string): GlyphOut | null {
  // Anything the compiler does not model changes what the icon looks like, so
  // its presence anywhere in the file disqualifies the icon rather than
  // producing a confident wrong shape.
  if (/\btransform\s*=/.test(svg) || /<(linearGradient|radialGradient|filter|image|text)\b/.test(svg)) {
    return null;
  }
  const vb = /viewBox\s*=\s*"([^"]+)"/.exec(svg);
  if (!vb) return null;
  const [vx, vy, vw, vh] = vb[1].trim().split(/[\s,]+/).map(Number);
  if (!(vw > 0 && vh > 0)) return null;

  // Figma's unsimplified-stroke idiom: the geometry lives in <defs>, a <use>
  // fills it, and an inside stroke is the same path masked to the shape's own
  // fill region — which adds nothing a single-tint render can see. Resolve
  // the defs, keep the fills, and drop a masked stroke only when it provably
  // matches that redundant pattern.
  const defs = new Map<string, Record<string, string>>();
  for (const m of svg.matchAll(/<path\b[^>]*\bid\s*=\s*"([^"]+)"[^>]*>/g)) {
    defs.set(m[1], attributesOf(m[0]));
  }
  const masks = new Map<string, string>();
  for (const m of svg.matchAll(/<mask\b[^>]*\bid\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/mask>/g)) {
    masks.set(m[1], m[2]);
  }
  const clipPaths = new Map<string, string>();
  for (const m of svg.matchAll(/<clipPath\b[^>]*\bid\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/clipPath>/g)) {
    clipPaths.set(m[1], m[2]);
  }
  // Scan only the drawable scene: defs, mask and clipPath interiors are
  // referenced, not drawn.
  const scene = svg
    .replace(/<defs>[\s\S]*?<\/defs>/g, '')
    .replace(/<mask\b[\s\S]*?<\/mask>/g, '')
    .replace(/<clipPath\b[\s\S]*?<\/clipPath>/g, '');
  // A clip to the full canvas is Figma's standard no-op wrapper; any other
  // clip is geometry this compiler does not model.
  for (const m of scene.matchAll(/\bclip-path\s*=\s*"url\(#([^)]+)\)"/g)) {
    if (!isFullCanvasClip(clipPaths.get(m[1]), vx, vy, vw, vh)) return null;
  }

  const emitter = new PathEmitter(vx, vy, vw, vh);
  let evenOdd = false;
  let sawShape = false;

  for (const tag of scene.match(/<(path|rect|circle|ellipse|polygon|polyline|use)\b[^>]*>/g) ?? []) {
    let attrs = attributesOf(tag);
    let kind = /^<(\w+)/.exec(tag)![1];
    if (kind === 'use') {
      const ref = (attrs['xlink:href'] ?? attrs['href'] ?? '').replace(/^#/, '');
      const def = defs.get(ref);
      if (!def) return null;
      attrs = { ...def, ...attrs };
      kind = 'path';
    }
    if (attrs['mask'] !== undefined) {
      if (redundantInsideStroke(attrs, masks, defs)) continue;
      return null;
    }
    if (attrs['stroke'] !== undefined && attrs['stroke'] !== 'none') return null;
    if (attrs['fill'] === 'none') continue;
    if ((attrs['fill-rule'] ?? attrs['clip-rule']) === 'evenodd') evenOdd = true;
    if (kind === 'path') {
      if (!attrs['d']) return null;
      if (!emitter.pathData(attrs['d'])) return null;
    } else if (kind === 'rect') {
      emitter.rect(num(attrs['x']), num(attrs['y']), num(attrs['width']), num(attrs['height']), num(attrs['rx']));
    } else if (kind === 'circle') {
      emitter.ellipse(num(attrs['cx']), num(attrs['cy']), num(attrs['r']), num(attrs['r']));
    } else if (kind === 'ellipse') {
      emitter.ellipse(num(attrs['cx']), num(attrs['cy']), num(attrs['rx']), num(attrs['ry']));
    } else {
      if (!emitter.poly(attrs['points'] ?? '', kind === 'polygon')) return null;
    }
    sawShape = true;
  }
  if (!sawShape) return null;

  return { slug, fnName: fnNameOf(slug), lines: emitter.lines, evenOdd };
}

/** True when the clipPath body is a single rect covering the whole viewBox. */
function isFullCanvasClip(body: string | undefined, vx: number, vy: number, vw: number, vh: number): boolean {
  if (body === undefined) return false;
  const inner = [...body.matchAll(/<(\w+)\b[^>]*>/g)];
  if (inner.length !== 1 || inner[0][1] !== 'rect') return false;
  const a = attributesOf(inner[0][0]);
  const close = (v: string | undefined, expected: number) => Math.abs(num(v) - expected) < 0.01;
  return close(a['x'], vx) && close(a['y'], vy) && close(a['width'], vw) && close(a['height'], vh);
}

/**
 * True exactly for Figma's inside-stroke construct: a stroked path whose mask
 * is the white-filled use of the same geometry it strokes. The stroke band
 * clipped to the shape's own fill region is a subset of the fill that is
 * painted anyway, so under a single tint it draws nothing new. Any other
 * mask (an outside stroke's inverted mask, a real clip) stays disqualifying.
 */
function redundantInsideStroke(
  attrs: Record<string, string>,
  masks: Map<string, string>,
  defs: Map<string, Record<string, string>>,
): boolean {
  if (attrs['stroke'] === undefined || attrs['d'] === undefined) return false;
  const maskId = /^url\(#([^)]+)\)$/.exec(attrs['mask'] ?? '')?.[1];
  const maskBody = maskId !== undefined ? masks.get(maskId) : undefined;
  if (maskBody === undefined) return false;
  // The mask must be exactly one use of a def whose path data is the stroked
  // path's own.
  const inner = [...maskBody.matchAll(/<(\w+)\b[^>]*>/g)];
  if (inner.length !== 1 || inner[0][1] !== 'use') return false;
  const useAttrs = attributesOf(inner[0][0]);
  const ref = (useAttrs['xlink:href'] ?? useAttrs['href'] ?? '').replace(/^#/, '');
  return defs.get(ref)?.['d'] === attrs['d'];
}

function attributesOf(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[m[1]] = m[2];
  return attrs;
}

const num = (v: string | undefined): number => (v === undefined ? 0 : Number(v) || 0);

function fnNameOf(slug: string): string {
  const words = slug.split(/[^A-Za-z0-9]+/).filter(Boolean);
  let out = 'glyph';
  for (const w of words) out += w.charAt(0).toUpperCase() + w.slice(1);
  return out;
}

/**
 * Accumulates Swift `Path` statements in viewBox coordinates. Points are
 * emitted through `pt(x, y)`, which the generated file defines to scale a
 * viewBox point into the target rect.
 */
class PathEmitter {
  readonly lines: string[] = [];
  private cx = 0;
  private cy = 0;
  private sx = 0;
  private sy = 0;
  private lastCubicCtrl: [number, number] | null = null;
  private lastQuadCtrl: [number, number] | null = null;

  constructor(
    private vx: number,
    private vy: number,
    readonly vw: number,
    readonly vh: number,
  ) {}

  private p(x: number, y: number): string {
    const r = (n: number) => String(Math.round(n * 10000) / 10000);
    return `pt(${r((x - this.vx) / this.vw)}, ${r((y - this.vy) / this.vh)})`;
  }

  private move(x: number, y: number): void {
    this.lines.push(`path.move(to: ${this.p(x, y)})`);
    this.cx = x; this.cy = y; this.sx = x; this.sy = y;
    this.lastCubicCtrl = null; this.lastQuadCtrl = null;
  }

  private line(x: number, y: number): void {
    this.lines.push(`path.addLine(to: ${this.p(x, y)})`);
    this.cx = x; this.cy = y;
    this.lastCubicCtrl = null; this.lastQuadCtrl = null;
  }

  private cubic(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void {
    this.lines.push(`path.addCurve(to: ${this.p(x, y)}, control1: ${this.p(x1, y1)}, control2: ${this.p(x2, y2)})`);
    this.cx = x; this.cy = y;
    this.lastCubicCtrl = [x2, y2]; this.lastQuadCtrl = null;
  }

  private quad(x1: number, y1: number, x: number, y: number): void {
    this.lines.push(`path.addQuadCurve(to: ${this.p(x, y)}, control: ${this.p(x1, y1)})`);
    this.cx = x; this.cy = y;
    this.lastQuadCtrl = [x1, y1]; this.lastCubicCtrl = null;
  }

  private close(): void {
    this.lines.push('path.closeSubpath()');
    this.cx = this.sx; this.cy = this.sy;
    this.lastCubicCtrl = null; this.lastQuadCtrl = null;
  }

  rect(x: number, y: number, w: number, h: number, rx: number): void {
    if (rx > 0) {
      // Rounded rects are rare in icon exports; approximate with quads at the corners.
      this.move(x + rx, y);
      this.line(x + w - rx, y); this.quad(x + w, y, x + w, y + rx);
      this.line(x + w, y + h - rx); this.quad(x + w, y + h, x + w - rx, y + h);
      this.line(x + rx, y + h); this.quad(x, y + h, x, y + h - rx);
      this.line(x, y + rx); this.quad(x, y, x + rx, y);
      this.close();
      return;
    }
    this.move(x, y); this.line(x + w, y); this.line(x + w, y + h); this.line(x, y + h); this.close();
  }

  /** An ellipse as four cubic arcs (kappa approximation). */
  ellipse(cx: number, cy: number, rx: number, ry: number): void {
    const k = 0.5522847498;
    this.move(cx + rx, cy);
    this.cubic(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry);
    this.cubic(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
    this.cubic(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry);
    this.cubic(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
    this.close();
  }

  poly(points: string, closed: boolean): boolean {
    const nums = points.trim().split(/[\s,]+/).map(Number);
    if (nums.length < 4 || nums.some((n) => !Number.isFinite(n))) return false;
    this.move(nums[0], nums[1]);
    for (let i = 2; i + 1 < nums.length; i += 2) this.line(nums[i], nums[i + 1]);
    if (closed) this.close();
    return true;
  }

  /** The `d` attribute: every SVG path command, arcs converted to cubics. */
  pathData(d: string): boolean {
    const tokens = d.match(/[MmLlHhVvCcSsQqTtAaZz]|[+-]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/g);
    if (!tokens) return false;
    let i = 0;
    let cmd = '';
    const next = (): number => Number(tokens[i++]);
    while (i < tokens.length) {
      if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
      const rel = cmd === cmd.toLowerCase() && cmd !== 'z' && cmd !== 'Z';
      const dx = rel ? this.cx : 0;
      const dy = rel ? this.cy : 0;
      switch (cmd.toUpperCase()) {
        case 'M': {
          this.move(next() + dx, next() + dy);
          // Subsequent pairs are implicit linetos.
          cmd = rel ? 'l' : 'L';
          break;
        }
        case 'L': this.line(next() + dx, next() + dy); break;
        case 'H': this.line(next() + dx, this.cy); break;
        case 'V': this.line(this.cx, next() + dy); break;
        case 'C': this.cubic(next() + dx, next() + dy, next() + dx, next() + dy, next() + dx, next() + dy); break;
        case 'S': {
          const [px, py] = this.lastCubicCtrl ?? [this.cx, this.cy];
          this.cubic(2 * this.cx - px, 2 * this.cy - py, next() + dx, next() + dy, next() + dx, next() + dy);
          break;
        }
        case 'Q': this.quad(next() + dx, next() + dy, next() + dx, next() + dy); break;
        case 'T': {
          const [px, py] = this.lastQuadCtrl ?? [this.cx, this.cy];
          const qx = 2 * this.cx - px;
          const qy = 2 * this.cy - py;
          this.quad(qx, qy, next() + dx, next() + dy);
          this.lastQuadCtrl = [qx, qy];
          break;
        }
        case 'A': {
          const rx = next(); const ry = next(); const rot = next();
          const large = next() !== 0; const sweep = next() !== 0;
          const x = next() + dx; const y = next() + dy;
          for (const seg of arcToCubics(this.cx, this.cy, x, y, rx, ry, rot, large, sweep)) {
            this.cubic(seg[0], seg[1], seg[2], seg[3], seg[4], seg[5]);
          }
          this.cx = x; this.cy = y;
          break;
        }
        case 'Z': this.close(); break;
        default: return false;
      }
    }
    return true;
  }
}

/**
 * Endpoint-parameterized elliptical arc → cubic Bézier segments (the standard
 * SVG implementation-notes conversion, one cubic per ≤90° sweep).
 */
function arcToCubics(
  x0: number, y0: number, x: number, y: number,
  rx: number, ry: number, rotDeg: number, large: boolean, sweep: boolean,
): Array<[number, number, number, number, number, number]> {
  if (rx === 0 || ry === 0) return [[x0, y0, x, y, x, y]];
  const phi = (rotDeg * Math.PI) / 180;
  const cosp = Math.cos(phi); const sinp = Math.sin(phi);
  const dx2 = (x0 - x) / 2; const dy2 = (y0 - y) / 2;
  const x1p = cosp * dx2 + sinp * dy2;
  const y1p = -sinp * dx2 + cosp * dy2;
  let rxs = rx * rx; let rys = ry * ry;
  const lambda = (x1p * x1p) / rxs + (y1p * y1p) / rys;
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s; ry *= s; rxs = rx * rx; rys = ry * ry;
  }
  const sign = large !== sweep ? 1 : -1;
  const sq = Math.max(0, (rxs * rys - rxs * y1p * y1p - rys * x1p * x1p) / (rxs * y1p * y1p + rys * x1p * x1p));
  const coef = sign * Math.sqrt(sq);
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cosp * cxp - sinp * cyp + (x0 + x) / 2;
  const cy = sinp * cxp + cosp * cyp + (y0 + y) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number): number => {
    const dot = ux * vx + uy * vy;
    const len = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy));
    let a = Math.acos(Math.min(1, Math.max(-1, dot / len)));
    if (ux * vy - uy * vx < 0) a = -a;
    return a;
  };
  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dtheta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dtheta > 0) dtheta -= 2 * Math.PI;
  if (sweep && dtheta < 0) dtheta += 2 * Math.PI;

  const segments = Math.max(1, Math.ceil(Math.abs(dtheta) / (Math.PI / 2)));
  const delta = dtheta / segments;
  const t = (4 / 3) * Math.tan(delta / 4);
  const out: Array<[number, number, number, number, number, number]> = [];
  let th = theta1;
  let px = x0; let py = y0;
  for (let s = 0; s < segments; s++) {
    const th2 = th + delta;
    const cos1 = Math.cos(th); const sin1 = Math.sin(th);
    const cos2 = Math.cos(th2); const sin2 = Math.sin(th2);
    const e = (c: number, si: number): [number, number] => [
      cx + rx * cosp * c - ry * sinp * si,
      cy + rx * sinp * c + ry * cosp * si,
    ];
    const [ex, ey] = e(cos2, sin2);
    const [d1x, d1y] = [-rx * cosp * sin1 - ry * sinp * cos1, -rx * sinp * sin1 + ry * cosp * cos1];
    const [d2x, d2y] = [-rx * cosp * sin2 - ry * sinp * cos2, -rx * sinp * sin2 + ry * cosp * cos2];
    out.push([px + t * d1x, py + t * d1y, ex - t * d2x, ey - t * d2y, ex, ey]);
    px = ex; py = ey; th = th2;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Swift emission
// ---------------------------------------------------------------------------

function emitGlyphsFile(glyphs: GlyphOut[]): string {
  const lines: string[] = [
    '// Generated. Do not edit — regenerate with `specs swiftui`.',
    '',
    'import SwiftUI',
    '',
    '/// The library\'s icons, compiled from their SVG path data. Each function',
    '/// builds its path scaled into the given rect; the registry keys are the',
    '/// icon slugs the specs reference.',
    'public enum Glyphs {',
    `    public static let paths: [String: @Sendable (CGRect) -> Path] = [`,
    ...glyphs.map((g) => `        ${JSON.stringify(g.slug)}: ${g.fnName},`),
    '    ]',
    '',
    '    /// Icons whose fill rule is even-odd rather than winding.',
    `    public static let evenOdd: Set<String> = [${glyphs.filter((g) => g.evenOdd).map((g) => JSON.stringify(g.slug)).join(', ')}]`,
  ];
  for (const g of glyphs) {
    lines.push('');
    lines.push(`    @Sendable static func ${g.fnName}(_ rect: CGRect) -> Path {`);
    lines.push('        let pt = scaled(rect)');
    lines.push('        var path = Path()');
    for (const l of g.lines) lines.push(`        ${l}`);
    lines.push('        return path');
    lines.push('    }');
  }
  lines.push('');
  lines.push('    /// A unit-space point mapped into the rect.');
  lines.push('    private static func scaled(_ rect: CGRect) -> (Double, Double) -> CGPoint {');
  lines.push('        { x, y in CGPoint(x: rect.minX + x * rect.width, y: rect.minY + y * rect.height) }');
  lines.push('    }');
  lines.push('}');
  lines.push('');
  return lines.join('\n');
}
