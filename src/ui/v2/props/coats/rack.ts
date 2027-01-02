// The cutting table: what every coat is cut with. A coat is drawn once, round the collar button (0, 0), in the portrait's units, for both
// the shop window (on a hanger, all of it) and whoever has it on (collar, shoulders and the top of the chest).
import { C, curve, dark, light, n2, type Body, type Cloth, type Pen, type Pt } from '../../../props/kit';
import { hairs, type Fur } from './fur';

export type Mat = (Cloth & { /** Stuffed: the outline goes in and out with the rows, this far apart. */ puff?: number }) | { fur: Fur };
export const isFur = (m: Mat): m is { fur: Fur } => 'fur' in m;
/** The same number every time, for the same number. */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
/** Several smooth runs, joined by straight seams, and closed. */
export type Shape = Pt[][];
export const path = (s: Shape) => s.map((r, i) => { const d = r.length > 1 ? curve(r) : `M${n2(r[0][0])} ${n2(r[0][1])}`; return i ? d.replace('M', 'L') : d; }).join('') + 'Z';
const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** The same outline, as a great many points. */
export function dense(s: Shape): Pt[] {
  const out: Pt[] = [];
  for (const r of s) { if (r.length < 3) { out.push(...r); continue; } const at = (i: number) => r[Math.max(0, Math.min(r.length - 1, i))]; for (let i = 0; i < r.length - 1; i++) for (let k = 0; k < 8; k++) out.push([cr(at(i - 1)[0], at(i)[0], at(i + 1)[0], at(i + 2)[0], k / 8), cr(at(i - 1)[1], at(i)[1], at(i + 1)[1], at(i + 2)[1], k / 8)]); out.push(r[r.length - 1]); }
  return out;
}
/** An outline with hair on it: `amp` is how long, `step` how far apart, `round` for curls and wool instead of points. */
export function tuft(s: Shape, amp: number, step: number, round = false, seed = 3): string {
  const q = dense(s); let area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1]; } const o = area > 0 ? 1 : -1;
  const p: Pt[] = []; let left = 0, prev = q[0]; p.push(prev);
  for (let i = 1; i <= q.length; i++) { const b = q[i % q.length]; let a = prev, l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (left + l >= step) { const t = (step - left) / l; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p.push(a); l = Math.hypot(b[0] - a[0], b[1] - a[1]); left = 0; } left += l; prev = b; }
  let d = `M${n2(p[0][0])} ${n2(p[0][1])}`;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (dy / l) * o, ny = (-dx / l) * o, h = amp * (0.65 + 0.7 * rnd(i * 3 + seed));
    if (round) d += `Q${n2((a[0] + b[0]) / 2 + nx * h * 2)} ${n2((a[1] + b[1]) / 2 + ny * h * 2)} ${n2(b[0])} ${n2(b[1])}`;
    else { const tx = (a[0] + b[0]) / 2 + nx * h, ty = (a[1] + b[1]) / 2 + ny * h + amp * 0.45; d += `Q${n2(a[0] + nx * h * 0.7)} ${n2(a[1] + ny * h * 0.7)} ${n2(tx)} ${n2(ty)}Q${n2((tx + b[0]) / 2)} ${n2((ty + b[1]) / 2)} ${n2(b[0])} ${n2(b[1])}`; }
  }
  return d + 'Z';
}
export const side = (g: 1 | -1, s: Shape): Shape => s.map((r) => r.map(([x, y]) => [g * x, y] as Pt));
export const G2: (1 | -1)[] = [-1, 1];

/** Whoever is drawing it, and on what: a hanger in the window, or a pair of shoulders. */
export class Rack {
  /** How much bigger a line has to be to look the same. */
  private k: number;
  constructor(readonly p: Pen, readonly still: boolean, /** Half the neck, and half the shoulders. */ readonly n: number, readonly w: number, /** The hem. */ readonly len: number, scale = 1, readonly b?: Body) { this.k = scale; }
  clear?: number;
  /** What goes on over the sleeve, and under the collar. */
  top?: () => void;
  get hi() { return this.p.lod === 2; }
  get lod() { return this.p.lod; }
  L(w: number) { return this.still ? Math.max(w * 1.35, this.p.unit * w * 0.9) / this.k : w; }
  /** Cut from a stuff: woven, or an animal's. */
  cut(s: Shape, m: Mat, line = 0.9, angle = 0) {
    const d = path(s);
    if (isFur(m)) return hairs(this, s, m.fur, line);
    if (this.clear) { this.p.fill(d, m.c, { line: line ? this.L(line) : 0, o: this.clear }); return; }
    if (m.puff) { this.p.cloth(tuft(s, 0.75, m.puff, true), { c: m.c }, { line: line ? this.L(line) : 0 }); return; }
    this.p.cloth(d, this.still ? { ...m, size: (m.size ?? 1) * (0.9 / this.k) } : m, { line: line ? this.L(line) : 0, angle });
  }
  fill(s: Shape | string, c: string, line = 0.6, o?: number) { this.p.fill(typeof s === 'string' ? s : path(s), c, { line: line ? this.L(line) : 0, o }); }
  line(pts: Pt[] | string, w = 0.5, c?: string, o?: number) { this.p.line(typeof pts === 'string' ? pts : curve(pts), this.L(w), c, o); }
  both(pts: Pt[], w = 0.5, c?: string, o?: number) { for (const g of G2) this.line(pts.map(([x, y]) => [g * x, y] as Pt), w, c, o); }
  shade(s: Shape | string, o = 0.22) { this.p.shade(typeof s === 'string' ? s : path(s), o); }
  shine(s: Shape | string, o = 0.3) { this.p.shine(typeof s === 'string' ? s : path(s), o); }
  clip(d: string, fn: () => void) { this.p.group({ clip: d }, fn); }
  /** A row of stitches. */
  stitch(pts: Pt[], c: string, w = 0.35) { if (this.hi) { const q = dense([pts]); let d = ''; for (let i = 0; i < q.length - 1; i += 2) d += `M${n2(q[i][0])} ${n2(q[i][1])}L${n2(q[i + 1][0])} ${n2(q[i + 1][1])}`; this.p.line(d, this.L(w), c); } }
  button(x: number, y: number, r: number, c: string, eyes = true) { const p = this.p; p.fill(round(x + r * 0.25, y + r * 0.35, r), '#2a1430', { line: 0, o: 0.4 }); p.fill(round(x, y, r), c, { line: this.L(0.5) }); if (this.hi) { p.line(`M${n2(x - r * 0.55)} ${n2(y - r * 0.3)}Q${n2(x - r * 0.3)} ${n2(y - r * 0.7)} ${n2(x + r * 0.2)} ${n2(y - r * 0.62)}`, this.L(0.3), light(c, 0.6)); if (eyes) for (const g of G2) p.dot(x + g * r * 0.25, y + r * 0.1, r * 0.14, C.ink); } }
  /** A zip, along a line: the tape and the teeth. */
  zip(pts: Pt[], c: string = C.silver, w = 1.5) { this.line(pts, w + 0.9, C.ink); this.line(pts, w, c); if (this.lod) { const q = dense([pts.length < 3 ? [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]] : pts]); let d = ''; for (let i = 0; i < q.length - 1; i++) for (const t of [0.25, 0.75]) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, nx = (-(b[1] - a[1]) / l) * w * 0.5, ny = ((b[0] - a[0]) / l) * w * 0.5; d += `M${n2(x - nx)} ${n2(y - ny)}L${n2(x + nx)} ${n2(y + ny)}`; } if (this.hi) this.p.line(d, this.L(0.3), dark(c, 0.6)); } }
  pocket(g: 1 | -1, x: number, y: number, w: number, h: number, m: Mat, tilt = 0) { const q = (o: number): Shape => side(g, flat([x + o, y + o], [x + w + o, y - tilt + o], [x + w + o, y + h - tilt + o], [x + o, y + h + o])); this.shade(q(1), 0.3); this.cut(q(0), m, 0.6); }
}
export const round = (x: number, y: number, r: number) => `M${n2(x - r)} ${n2(y)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(-2 * r)} 0Z`;
/** The corners of a flat piece. */
export const flat = (...p: Pt[]): Shape => p.map((q) => [q]);
