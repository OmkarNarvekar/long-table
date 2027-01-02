// What a portrait is drawn with: curves, the crop, and the plate that collects its marks.
//
// A Plate is told what a mark is (a coat, a shirt, the wall behind him) and decides how it's printed. This one is the engraver's: lines and
// greys in the two inks of the page. `Litho` (colour.ts) is the same plate printed in colour, so nothing that draws a hat asks which it is.
import type { ReactElement, SVGProps } from 'react';

export type Pt = [number, number];
export const INK = 'var(--pt-ink)';
export const PAPER = 'var(--pt-paper)';
/** How a shape is filled. `over` is a weave laid over the colour. */
export type Look = SVGProps<SVGPathElement> & { over?: string };
/** What a shape is, for a plate that has a colour for each. */
export type Role = 'coat' | 'lapelL' | 'lapelR' | 'vest' | 'shirt' | 'shirt2' | 'collar' | 'tie' | 'square' | 'leather' | 'trim' | 'braces' | 'metal' | 'hat' | 'hatTop' | 'band' | 'dress' | 'blouse' | 'scarf' | 'fur' | 'pearl' | 'gown' | 'badge' | 'card';

// ---------------------------------------------------------------- geometry

export const f1 = (n: number) => Math.round(n * 100) / 100;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const c01 = (v: number) => clamp(v, 0, 1);

export function hash(n: number) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function cr(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

/** Points along a smooth curve through `pts`. */
export function along(pts: Pt[], per = 6, closed = false): Pt[] {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const at = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  const out: Pt[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) for (let s = 0; s < per; s++) out.push(cr(at(i - 1), at(i), at(i + 1), at(i + 2), s / per));
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** A smooth path through the points (Catmull-Rom, as cubic Béziers). */
export function curve(pts: Pt[], closed = false): string {
  const n = pts.length;
  if (n < 2) return '';
  const at = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Straight segments. */
export function poly(pts: Pt[], closed = true): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('') + (closed ? 'Z' : '');
}

export function ellipse(x: number, y: number, rx: number, ry: number): string {
  return `M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
}

/** Pushed along the curve's normals: positive is to the left of the direction of travel (in screen space). */
export function offset(pts: Pt[], d: (t: number, i: number) => number): Pt[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const k = d(n > 1 ? i / (n - 1) : 0, i);
    return [p[0] + ty * k, p[1] - tx * k] as Pt;
  });
}

/** A cut of the graver: a line that swells to `width` at `peak` and tapers at both ends. */
export function cut(pts: Pt[], width: number, peak = 0.5, per = 5, ends = 0.12): string {
  const c = along(pts, per);
  const n = c.length;
  if (n < 2) return '';
  const w = (t: number) => (width / 2) * Math.max(ends, t < peak ? Math.sin((t / Math.max(peak, 0.01)) * Math.PI / 2) : Math.sin(((1 - t) / Math.max(1 - peak, 0.01)) * Math.PI / 2));
  const L = offset(c, (t) => w(t)), R = offset(c, (t) => -w(t));
  return poly([...L, ...R.reverse()]);
}

export const mir = (pts: Pt[], cx = 50): Pt[] => pts.map(([x, y]) => [2 * cx - x, y] as Pt);

/** A wavy edge: the curve with small bumps along it, for curls and fur. */
export function bumpy(pts: Pt[], amp: number, every = 2.6): Pt[] {
  const c = along(pts, 8);
  let len = 0;
  const out: Pt[] = [];
  for (let i = 0; i < c.length; i++) {
    if (i) len += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    out.push(c[i]);
  }
  return offset(out, (_t, i) => {
    let l = 0;
    for (let j = 1; j <= i; j++) l += Math.hypot(out[j][0] - out[j - 1][0], out[j][1] - out[j - 1][1]);
    return Math.abs(Math.sin((l / every) * Math.PI)) * amp;
  });
}

// ---------------------------------------------------------------- the crop

/** How much of the sitter the frame takes in. A small picture is nearly all face, because that is all it has room for. */
export const lodOf = (size: number): 0 | 1 | 2 => (size >= 128 ? 2 : size >= 64 ? 1 : 0);
export const CROP = [{ x: 20, y: 15.5, w: 60 }, { x: 16.5, y: 13.5, w: 67 }, { x: 9.5, y: 9, w: 81 }] as const;
/** In colour a small picture stands further back, so that there's room in it for a hat and a collar. */
export const cropOf = (lod: 0 | 1 | 2, colour: boolean) => (colour && lod < 2 ? [{ x: 17, y: 12.5, w: 66 }, { x: 13, y: 11, w: 74 }][lod] : CROP[lod]);

// ---------------------------------------------------------------- the plate

export type Kind = 'a' | 'b' | 'x' | 'v' | 's';
/** Ink let down with paper: the four greys of cloth and hair. */
export const mix = (k: number) => `color-mix(in srgb, ${INK} ${k}%, ${PAPER})`;
export const MIXP = [PAPER, mix(8), mix(15), mix(24), mix(36)]; // paler, for whatever is behind him
export const MIX = [PAPER, mix(16), mix(38), mix(66), mix(90)];

/** Collects the marks of one portrait. */
export class Plate {
  items: ReactElement[] = [];
  defs: ReactElement[] = [];
  private n = 0;
  /** Printed in colour. */
  readonly litho: boolean = false;
  constructor(readonly lod: 0 | 1 | 2, readonly U: number, readonly uid: string) {}
  private k() { return this.n++; }
  /** The two inks. */
  get ink() { return INK; }
  get paper() { return PAPER; }
  path(d: string, { over, ...a }: Look) { if (!d) return; this.items.push(<path key={this.k()} d={d} {...a} />); if (over) this.items.push(<path key={this.k()} d={d} fill={over} fillRule={a.fillRule} />); }
  dot(x: number, y: number, r: number, a: SVGProps<SVGCircleElement>) { this.items.push(<circle key={this.k()} cx={f1(x)} cy={f1(y)} r={f1(r)} {...a} />); }
  text(x: number, y: number, s: string, a: SVGProps<SVGTextElement>) { this.items.push(<text key={this.k()} x={f1(x)} y={f1(y)} {...a}>{s}</text>); }
  group(a: SVGProps<SVGGElement>, fn: () => void) {
    const saved = this.items;
    this.items = [];
    fn();
    const inner = this.items;
    this.items = saved;
    if (inner.length) this.items.push(<g key={this.k()} {...a}>{inner}</g>);
  }
  /** A clip path made once, used by reference. */
  clip(name: string, d: string): string {
    const id = `${this.uid}${name}`;
    this.defs.push(<clipPath key={this.k()} id={id}><path d={d} /></clipPath>);
    return `url(#${id})`;
  }
  mask(name: string, children: ReactElement[]): string {
    const id = `${this.uid}${name}`;
    this.defs.push(<mask key={this.k()} id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="120">{children}</mask>);
    return `url(#${id})`;
  }
  /** Width in viewBox units of a line `px` pixels wide at this size. */
  px(px: number) { return px * this.U; }
  /** A feature line: `u` units on a big plate, never thinner than about two thirds of a pixel. */
  w(u: number) { return this.lod === 0 ? this.px(0.9) : Math.max(u, this.px(this.lod === 1 ? 0.8 : 0.6)); }
  stroke(w: number, extra: SVGProps<SVGPathElement> = {}): SVGProps<SVGPathElement> {
    return { fill: 'none', stroke: this.ink, strokeWidth: f1(w), strokeLinecap: 'round', strokeLinejoin: 'round', ...extra };
  }
  /** A tone: engraved lines where there is room for them, a flat grey where there is not. */
  tone(level: number, kind: Kind = 'a'): SVGProps<SVGPathElement> {
    const l = clamp(Math.round(level), 1, 4);
    if (kind === 's') return { fill: INK, fillOpacity: [0, 0.07, 0.14, 0.27, 0.42][l] };
    // cloth and hair are solid, so nothing shows through them; shadow is laid over what is there
    if (kind === 'x' || kind === 'v') { if (this.lod === 0) return { fill: MIX[l] }; }
    else if (this.lod === 0) return { fill: INK, fillOpacity: [0, 0.08, 0.16, 0.3, 0.5][l] };
    return { fill: `url(#eng-${kind}${l}${this.lod === 1 ? 'c' : ''})` };
  }
  /** A named pattern (stripes, checks, dots) where there is room, else a tone. */
  pat(name: string, level: number): SVGProps<SVGPathElement> {
    return this.lod === 0 ? this.tone(level, 'x') : { fill: `url(#eng-${name})` };
  }
  /** Cloth of his, in lines or a grey, or in its own colour. */
  cloth(_what: Role, level: number, kind: Kind = 'x', pat?: string): Look { return pat ? this.pat(pat, level) : this.tone(level, kind); }
  /** Something pale: linen, a pearl, a badge. */
  pale(_what: Role): Look { return { fill: PAPER }; }
  /** The same cloth again, where the engraver leaves the paper bare. */
  worn(_what: Role): Look { return { fill: PAPER }; }
  /** A thin thing drawn as one line: braces, a chain. */
  line(_what: Role | string, engraved: string = INK): string { return engraved; }
  /** A fold in dark cloth. */
  fold(_what: Role): SVGProps<SVGPathElement> { return { stroke: PAPER, opacity: 0.5 }; }
  /** His own skin, where the clothes are open. */
  bare(): Look { return { fill: PAPER }; }
  /** The line down a seam, which is light on dark cloth. */
  seam(level: number): SVGProps<SVGPathElement> { return level >= 3 ? { stroke: PAPER, opacity: 0.55 } : {}; }
  /** The room behind him, from pale (0) to dark (4); `i` is which of many like it, a book or a bottle. */
  wall(k: number, _i?: number): string { return MIXP[k]; }
  /** A light in the room. */
  get lamp() { return PAPER; }
}
