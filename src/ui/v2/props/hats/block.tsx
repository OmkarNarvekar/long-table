// The hatter's block: every hat is drawn once, on a wooden head, and the block puts it in the window or on somebody.
// Units: the crown's inside is 20 either way from the middle (u). v is 0 where the brim sits and goes down, so up is less than nothing.
import { box, curve, dark, light, n2, oval, poly, type Body, type Cloth, type Pen, type Prop, type Pt } from '../../../props/kit';

const RIM = 22;
export class Block {
  /** What's under the hat, in the hat's own units: half the widths of the face and of the hair, and how far down the jaw and the chin are. */
  readonly face: { temple: number; cheek: number; jaw: number; jawV: number; chin: number; hair: number; eye: number; nose: number; nb: number; sh: number; line: number };
  constructor(readonly p: Pen, readonly cx: number, readonly y: number, readonly s: number, readonly sy: number, readonly k: number, readonly b?: Body) {
    this.face = b ? { temple: b.temple / s, cheek: b.cheek / s, jaw: b.jaw / s, jawV: (b.jawY - y) / s, chin: (b.chinY - y) / s, hair: (b.temple + Math.min(8, b.wide + b.hair * 0.3)) / s, eye: (b.eyeY - y) / s, nose: (b.noseY - y) / s, nb: (b.nb - y) / s, sh: b.sh / s, line: (b.top + b.H * 0.1 - y) / s } : { temple: 18, cheek: 19, jaw: 15, jawV: 24, chin: 33, hair: 21, eye: 5, nose: 14, nb: 42, sh: 40, line: 6 };
  }
  get worn() { return !!this.b; }
  get fine() { return this.p.lod === 2; }
  get mid() { return this.p.lod > 0; }
  at = (u: number, v: number): Pt => { const a = Math.abs(u), x = a <= RIM ? u : Math.sign(u) * (RIM + (a - RIM) * this.k); return [this.cx + x * this.s, this.y + v * (v < 0 ? this.sy : this.s)]; };
  /** A smooth line. A point that is given twice is a corner. */
  c(q: Pt[], shut = false) {
    const t = q.map(([u, v]) => this.at(u, v)), same = (i: number) => i > 0 && t[i][0] === t[i - 1][0] && t[i][1] === t[i - 1][1], first = t.findIndex((_, i) => same(i));
    if (first < 0) return curve(t, shut);
    const r = shut ? [...t.slice(first), ...t.slice(0, first)] : t, runs: Pt[][] = [[r[0]]];
    for (let i = 1; i < r.length; i++) { if (r[i][0] === r[i - 1][0] && r[i][1] === r[i - 1][1]) runs.push([r[i]]); else runs[runs.length - 1].push(r[i]); }
    return runs.filter((x) => x.length > 1).map((x, i) => (i ? curve(x).replace('M', 'L') : curve(x))).join('') + (shut ? 'Z' : '');
  }
  q(q: Pt[], shut = true) { return poly(q.map(([u, v]) => this.at(u, v)), shut); }
  o(u: number, v: number, ru: number, rv = ru) { const [x, y] = this.at(u, v); return oval(x, y, ru * this.s, rv * this.s); }
  fill(d: string, c: string, w = 0.8, o?: number) { this.p.fill(d, c, { line: w * this.s, o }); }
  line(d: string, w = 0.5, c?: string, o?: number) { this.p.line(d, w * this.s, c, o); }
  cloth(d: string, f: Cloth | string, w = 0.9) { const g = typeof f === 'string' ? { c: f } : f; this.p.cloth(d, { ...g, size: n2((g.size ?? 1) * (this.worn ? 1 : 1.5)) }, { line: w * this.s }); }
  shade(d: string, o = 0.24) { this.p.shade(d, o); }
  shine(d: string, o = 0.3) { this.p.shine(d, o); }
  /** Cut to a shape. */
  in(clip: string, fn: () => void) { this.p.group({ clip }, fn); }
  turn(deg: number, u: number, v: number, fn: () => void) { const [x, y] = this.at(u, v); this.p.group({ t: `rotate(${deg} ${n2(x)} ${n2(y)})` }, fn); }
  /** A shape with its shadow on the right and its light on the left. `sh`: where the shadow begins. */
  solid(d: string, f: Cloth | string, x: { sh?: number; o?: number; w?: number; lit?: false; inside?: () => void } = {}) {
    const sh = x.sh ?? 9; this.cloth(d, f, 0);
    this.in(d, () => {
      x.inside?.();
      this.shade(`${this.c([[sh + 3, -60], [sh + 1.5, -22], [sh - 1, -10], [sh + 1.5, 8], [sh + 1, 60]])}L200 200L200 -100Z`, x.o ?? 0.26);
      if (x.lit !== false && this.mid) this.shine(this.c([[-17.5, -5], [-16.6, -13], [-13, -18.5], [-12.4, -17], [-14.6, -12], [-15.4, -5]], true), 0.22);
    });
    this.line(d, x.w ?? 0.95);
  }
  text(u: number, v: number, t: string, size: number, c: string, a = {}) { const [x, y] = this.at(u, v); this.p.text(x, y, t, n2(size * this.s), c, a); }
}

export interface Make {
  /** How far it stands above v 0, how far it reaches to each side, and how far it hangs below. */
  tall: number; reach: number; deep?: number;
  /** Where v 0 is on a head: above the forehead (usual), at the eyebrows, or on top of the hair. */
  at?: 'brim' | 'brow' | 'perch'; drop?: number;
  /** Degrees it's tipped, on somebody and in the window. */
  tilt?: number; lean?: number;
  /** How dark a shadow it throws on the forehead, and how far down. */
  cast?: number; depth?: number;
  /** How tall it is on a head, if that isn't how tall it is in the window. */
  worn?: number;
  sits?: Prop['sits'];
  back?(h: Block): void; draw(h: Block): void;
  /** In the window, if it's shown differently. */
  still?(p: Pen): void;
}
export const inWindow = (p: Pen, m: Make, x = 50, y0 = 50, room = 94) => {
  const deep = m.deep ?? 7, s = Math.min(room / (2 * m.reach), (room * 0.97) / (m.tall + deep)), h = new Block(p, x, y0 + ((m.tall - deep) / 2) * s, s, s, 1);
  p.group({ t: `rotate(${m.lean ?? -5} ${x} ${y0})` }, () => { m.back?.(h); m.draw(h); });
};
function fit(p: Pen, b: Body, m: Make): Block {
  const at = m.at ?? 'brim';
  const w = b.temple + (at === 'brim' ? 1.5 + Math.min(3.4, b.wide * 0.32 + Math.max(0, b.hair - 3) * 0.14) : at === 'brow' ? 1.4 + Math.min(6, b.wide * 0.8 + b.hair * 0.22) : b.wide * 0.25);
  const s = w / 20, y0 = (at === 'brim' ? b.brimY + 2.2 * s : at === 'brow' ? b.browY - b.H * 0.03 : b.top - b.hair * 0.75 + 2.8 * s) + (m.drop ?? 0) * s;
  const tall = m.worn ?? m.tall, off = at === 'perch' ? Math.max(0, b.view.y0 + 1.6 + tall * s * 0.85 - y0) : 0, y = y0 + off; // no room on top of a lot of hair: further down it, then
  const up = y - b.view.y0 - 1.6, half = (b.view.x1 - b.view.x0) / 2 - 1, k = m.reach * s > half && m.reach > RIM ? Math.max(0.3, (half / s - RIM) / (m.reach - RIM)) : 1;
  return new Block(p, b.cx, y, s, Math.min(s, up / tall), k, b);
}
export function make(m: Make): Prop {
  const put = (p: Pen, b: Body, fn: (h: Block) => void) => { const h = fit(p, b, m); p.group({ t: m.tilt ? `rotate(${m.tilt} ${n2(h.cx)} ${n2(h.y)})` : undefined }, () => fn(h)); };
  const at = m.at, sits = m.sits ?? (m.at === 'brow' ? 'low' : m.at === 'perch' ? 'perch' : 'brim');
  return {
    sits, still: m.still ?? ((p) => inWindow(p, m)),
    on: {
      ...(m.back ? { back: (p: Pen, b: Body) => put(p, b, m.back!) } : {}),
      hat: (p, b) => put(p, b, (h) => {
        if (at === 'perch') { if (m.cast) h.shade(h.o(0, 8, 13, 3.6), m.cast); } else if (m.cast !== 0) { const t = h.face.temple * 0.98, d = m.depth ?? 6.5; h.shade(h.c([[-t, -1], [0, 1], [t, -1], [t, d - 1.6], [t * 0.4, d + 0.8], [-t * 0.4, d - 0.2], [-t, d - 3]], true), m.cast ?? 0.3); }
        m.draw(h);
      }),
    },
  };
}

// ---------------------------------------------------------------- the workroom

const hash = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export { hash };
/** Points along a smooth shut line. */
export function trace(q: Pt[], n: number): Pt[] {
  const m = q.length, at = (i: number) => q[((i % m) + m) % m], out: Pt[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * m, j = Math.floor(t), f = t - j, [a, b, c, d] = [at(j - 1), at(j), at(j + 1), at(j + 2)]; const k = (x: 0 | 1) => 0.5 * (2 * b[x] + (c[x] - a[x]) * f + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * f * f + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * f ** 3); out.push([k(0), k(1)]); }
  return out;
}
/** A shut line with a ragged edge: fur, feathers, petals. Go round clockwise, as you look at it. */
export const shag = (q: Pt[], n: number, amp: number): Pt[] => { const t = trace(q, n * 2); return t.map(([x, y], i) => { const a = t[(i + t.length - 1) % t.length], b = t[(i + 1) % t.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = i % 2 ? amp * (0.6 + 0.8 * hash(i)) : 0; return [x + (dy / l) * k, y - (dx / l) * k]; }); };
export const ring = (u: number, v: number, ru: number, rv = ru, n = 12): Pt[] => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * 6.2832) * ru, v + Math.sin((i / n) * 6.2832) * rv]);
/** Two of a point make a corner. */
export const L = (q: Pt[]): Pt[] => q.map(([u, v]) => [-u, v] as Pt);
export const sym = (right: Pt[]): Pt[] => [...L(right).reverse(), ...right];

export interface Brim { r: number; l?: number; up?: number; upL?: number; dip?: number; c: string; weave?: Cloth; edge?: string; under?: string; far?: boolean }
/** The far side of it, which goes on before the crown. */
export function brimBack(h: Block, o: Brim) {
  const l = o.l ?? o.r, ur = o.up ?? 3, ul = o.upL ?? ur, e = h.worn ? 0 : 1.2;
  h.fill(h.c([[-l, -ul], [-l * 0.8, -ul - 1.8 - e], [0, -Math.max(ul, ur) - 3.4 - e], [o.r * 0.8, -ur - 1.8 - e], [o.r, -ur], [20, 1], [-20, 1]], true), o.under ?? dark(o.c, 0.42), 0.9);
}
/** The near side, which goes on after it. */
export function brim(h: Block, o: Brim) {
  const l = o.l ?? o.r, r = o.r, ur = o.up ?? 3, ul = o.upL ?? ur, D = (o.dip ?? 4) + (h.worn ? 0 : 2), mr = 20.5 + (r - 20.5) * 0.5, ml = 20.5 + (l - 20.5) * 0.5;
  const top: Pt[] = [[-l, -ul], [-ml, -0.4 - ul * 0.42], [-20, -0.6], [-10, 1.1], [0, 1.5], [10, 1.1], [20, -0.6], [mr, -0.4 - ur * 0.42], [r, -ur]];
  const low: Pt[] = [[r + 0.5, -ur + 1.7], [mr + 1.5, D * 0.3 - ur * 0.24 + 1], [17, D * 0.84], [6, D + 0.9], [-7, D + 1.1], [-18, D * 0.86], [-ml - 1.5, D * 0.3 - ul * 0.24 + 1], [-l - 0.5, -ul + 1.7]];
  const d = h.c([...top, ...low], true); h.cloth(d, o.weave ?? light(o.c, 0.07), 0);
  h.in(d, () => {
    h.shade(h.c([[-19, -1], [0, 1.2], [19, -1], [r, -ur - 1], [r + 2, -ur + 3], [mr, 1.4], [14, 3.4], [2, 3], [-10, 2.4]], true), 0.24);
    if (o.edge) h.line(h.c(low), 2.3, o.edge); else if (h.mid) h.line(h.c(low.map(([u, v]) => [u * 0.985, v - 0.8])), 0.35, light(o.c, 0.45), 0.8);
  });
  h.line(d, 0.95);
}
/** A band round the crown, cut to the crown. */
export function band(h: Block, crown: string, v0: number, v1: number, c: string | Cloth, sag = 1.6) {
  const d = h.c([[-24, v0 - 1], [-12, v0 + sag * 0.5], [0, v0 + sag], [12, v0 + sag * 0.5], [24, v0 - 1]]) + h.c([[24, v1], [12, v1 + sag], [0, v1 + sag * 1.4], [-12, v1 + sag], [-24, v1]]).replace('M', 'L') + 'Z';
  h.in(crown, () => { h.cloth(d, c, 0.55); h.in(d, () => h.shade(h.q([[9.5, -40], [30, -40], [30, 20], [8, 20]]), 0.28)); });
}
/** A flat ribbon bow. */
export function bow(h: Block, u: number, v: number, w: number, t: number, c: string, slim = 0.8) {
  h.fill(h.q([[u - w, v - t], [u, v - t * 0.55], [u + w * slim, v - t], [u + w * slim * 0.92, v + t], [u, v + t * 0.55], [u - w * 0.94, v + t]]), c, 0.6);
  h.fill(h.q([[u - w * 0.22, v - t * 0.85], [u + w * 0.2, v - t * 0.85], [u + w * 0.2, v + t * 0.85], [u - w * 0.22, v + t * 0.85]]), light(c, 0.14), 0.5);
}
/** A soft bow with loops and tails. */
export function loops(h: Block, u: number, v: number, r: number, c: string, tails = 1) {
  if (tails) for (const g of [-1, 1]) h.fill(h.q([[u, v], [u + g * r * 0.45, v + r * 1.25 * tails], [u + g * r * 0.7, v + r * 1.02 * tails], [u + g * r * 1.05, v + r * 1.05 * tails], [u + g * r * 0.3, v]]), dark(c, 0.15), 0.6);
  for (const g of [-1, 1]) { const d = h.c([[u, v], [u + g * r * 0.55, v - r * 0.75], [u + g * r * 1.25, v - r * 0.7], [u + g * r * 1.3, v + r * 0.1], [u + g * r * 0.7, v + r * 0.45]], true); h.fill(d, c, 0.7); h.fill(h.c([[u + g * r * 0.3, v - r * 0.05], [u + g * r * 0.8, v - r * 0.35], [u + g * r * 1.08, v - r * 0.2], [u + g * r * 0.8, v + r * 0.12]], true), dark(c, 0.35), 0.35); }
  h.fill(h.c(ring(u, v, r * 0.3, r * 0.36, 8), true), light(c, 0.15), 0.6);
}
/** A feather along a bend, from its root to its tip. `cut`: how many nicks it has. */
export function feather(h: Block, a: Pt, m: Pt, z: Pt, w: number, c: string, x: { tip?: string; quill?: string; cut?: number; bars?: string; fluff?: number } = {}) {
  const at = (t: number): Pt => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * z[i]) as Pt, N = x.fluff ? 15 : 7;
  const side = (g: number): Pt[] => Array.from({ length: N }, (_, i) => { const t = 0.08 + (i / (N - 1)) * 0.9, [u, v] = at(t), [p, q] = at(Math.min(1, t + 0.02)), l = Math.hypot(p - u, q - v) || 1, wide = w * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.07)) * (x.fluff ? (i % 2 ? 1 + x.fluff : 1) : 1); return [u - (g * (q - v) / l) * wide, v + (g * (p - u) / l) * wide]; });
  const d = h.c([at(0), ...side(1), at(1), ...side(-1).reverse()], true); h.fill(d, c, 0);
  h.in(d, () => {
    if (x.tip) { const [u, v] = at(0.97); h.fill(h.o(u, v, w * 2.1), x.tip, 0); }
    if (h.mid) for (let i = 1; i < (x.bars ? 8 : h.fine ? 12 : 6); i++) { const t = i / (x.bars ? 8 : h.fine ? 12 : 6), [u, v] = at(t), [e, f] = at(Math.min(1, t + 0.1)); for (const g of [-1, 1]) { const du = e - u, dv = f - v, l = Math.hypot(du, dv) || 1; h.line(h.q([[u, v], [e - (g * dv / l) * w * 1.2, f + (g * du / l) * w * 1.2]], false), x.bars ? w * 0.4 : 0.22, x.bars ?? dark(c, 0.4), x.bars ? 1 : 0.8); } }
    const e = side(-1); h.shade(h.c([at(0), ...e, at(1)]) + 'Z', 0.2);
  });
  h.line(d, 0.6); h.line(h.c([at(-0.04), at(0.3), at(0.6), at(0.93)]), 0.45, x.quill ?? dark(c, 0.5));
}
export function rose(h: Block, u: number, v: number, r: number, c: string) {
  h.fill(h.c(shag(ring(u, v, r * 0.9), 6, r * 0.26), true), dark(c, 0.18), 0.55);
  h.fill(h.c(ring(u - r * 0.12, v - r * 0.14, r * 0.66, r * 0.62, 7), true), c, 0.4);
  if (h.mid) { h.line(h.c([[u - r * 0.5, v], [u - r * 0.2, v + r * 0.32], [u + r * 0.3, v + r * 0.1], [u + r * 0.1, v - r * 0.35], [u - r * 0.25, v - r * 0.2], [u - r * 0.1, v + r * 0.05]]), 0.35, dark(c, 0.6)); h.fill(h.o(u - r * 0.35, v - r * 0.45, r * 0.18, r * 0.1), light(c, 0.5), 0); }
}
export function daisy(h: Block, u: number, v: number, r: number, c: string, eye: string, n = 6) {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + u; h.fill(h.o(u + Math.cos(a) * r * 0.6, v + Math.sin(a) * r * 0.6, r * 0.42), c, 0.35); }
  h.fill(h.o(u, v, r * 0.34), eye, 0.35);
}
export function leaf(h: Block, u: number, v: number, l: number, deg: number, c: string) { const a = (deg * Math.PI) / 180, [x, y] = [Math.cos(a), Math.sin(a)]; h.fill(h.c([[u, v], [u + x * l * 0.5 - y * l * 0.26, v + y * l * 0.5 + x * l * 0.26], [u + x * l, v + y * l], [u + x * l * 0.5 + y * l * 0.26, v + y * l * 0.5 - x * l * 0.26]], true), c, 0.5); if (h.mid) h.line(h.q([[u, v], [u + x * l * 0.8, v + y * l * 0.8]], false), 0.3, dark(c, 0.5)); }
/** A cut stone in a setting. */
export function stone(h: Block, u: number, v: number, ru: number, rv: number, c: string, set = '#d9a63a') {
  h.fill(h.o(u, v, ru * 1.3, rv * 1.25), set, 0.5); h.fill(h.q([[u - ru, v - rv * 0.45], [u - ru * 0.5, v - rv], [u + ru * 0.5, v - rv], [u + ru, v - rv * 0.45], [u + ru, v + rv * 0.45], [u + ru * 0.5, v + rv], [u - ru * 0.5, v + rv], [u - ru, v + rv * 0.45]]), c, 0.4);
  if (h.mid) { h.shade(h.q([[u + ru * 0.4, v - rv], [u + ru, v - rv * 0.4], [u + ru, v + rv * 0.5], [u - ru * 0.5, v + rv], [u + ru * 0.4, v + rv * 0.4]]), 0.28); h.fill(h.q([[u - ru * 0.7, v - rv * 0.3], [u - ru * 0.35, v - rv * 0.75], [u + ru * 0.05, v - rv * 0.7], [u - ru * 0.4, v - rv * 0.05]]), light(c, 0.65), 0); }
}
/** Net, over whatever shape you like. */
export function net(h: Block, d: string, c: string, x: { gap?: number; dots?: number; o?: number; hem?: number; w?: number } = {}) {
  h.p.fill(d, c, { line: 0, o: x.o ?? 0.13 });
  if (h.mid) h.in(d, () => { const g = (x.gap ?? 3) * (h.fine ? 1 : 1.5); let p = ''; for (let i = -70; i < 70; i += g) p += h.q([[i, -50], [i + 100, 50]], false) + h.q([[i, 50], [i + 100, -50]], false); h.line(p, x.w ?? 0.2, c, 0.75); if (x.dots && h.fine) for (let i = 0; i < 90; i++) { const q = Math.round(hash(i) * 24 - 12), r = Math.round(hash(i + 99) * 24 - 8); h.fill(h.o(q * g + ((q + r) % 2 ? 0 : 0), r * g, x.dots), c, 0); } });
  if (x.hem !== 0) h.line(d, x.hem ?? 0.5, c, 0.9);
}
/** Little curls, or spots, inside a shape. */
export function curls(h: Block, u0: number, u1: number, v0: number, v1: number, c: string, r = 1.5, o = 0.9) {
  const g = r * (h.fine ? 1.9 : 3); let p = '', i = 0;
  if (h.mid) for (let v = v0; v < v1; v += g) for (let u = u0; u < u1; u += g) { i++; const x = u + (hash(i) - 0.5) * g * 0.8, y = v + (hash(i + 500) - 0.5) * g * 0.8, a = hash(i + 900) * 6.28, q = (t: number, k: number): Pt => [x + Math.cos(a + t) * r * k, y + Math.sin(a + t) * r * k]; p += h.c([q(0, 1), q(1.4, 1), q(2.8, 1), q(4.1, 0.8), q(5, 0.3)]); }
  h.line(p, 0.38, c, o);
}
/** Stitches along a line. */
export function stitch(h: Block, q: Pt[], c: string, w = 0.3) { if (!h.fine) return; const t: Pt[] = []; for (let i = 0; i < q.length - 1; i++) for (let j = 0; j < 8; j++) t.push([q[i][0] + ((q[i + 1][0] - q[i][0]) * j) / 8, q[i][1] + ((q[i + 1][1] - q[i][1]) * j) / 8]); let p = ''; for (let i = 0; i < t.length - 1; i += 2) p += h.q([t[i], t[i + 1]], false); h.line(p, w, c); }
export { box, dark, light };
