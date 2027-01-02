// What a barber needs: a head to practise on, and ways of making hair lie down. Points are in heads: [0, 0] is the top of the skull,
// across in half-widths of the temples (1 is the edge of the head), down in heights of the head (0.15 the hairline, 0.48 the eyes, 1 the chin).
import { blend, box, C, curve, dark, light, luma, oval, Pen, poly, type Body, type Prop, type Pt } from '../../../props/kit';

export type UV = [number, number];
const sum = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Points close together along a smooth line. */
export function along(p: Pt[], per = 6): Pt[] {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))], out: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < per; k++) {
    const t = k / per, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([f(0), f(1)]);
  }
  out.push(p[p.length - 1]); return out;
}
/** The same line in `m` even steps. */
export function even(p: Pt[], m: number): Pt[] {
  const q = along(p, 8), L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const out: Pt[] = []; let j = 0;
  for (let k = 0; k < m; k++) { const want = (L[L.length - 1] * k) / (m - 1); while (j < L.length - 2 && L[j + 1] < want) j++; out.push(sum(q[j], q[j + 1], (want - L[j]) / Math.max(1e-6, L[j + 1] - L[j]))); }
  return out;
}
/** A lock: a line with a width, thickest at `peak`, and how thick the ends are. */
export function lock(p: Pt[], w: number, peak = 0.5, ends = 0.06): string {
  const q = along(p, 5), n = q.length - 1, a: Pt[] = [], b: Pt[] = [];
  q.forEach((v, i) => { const u = q[Math.max(0, i - 1)], x = q[Math.min(n, i + 1)], l = Math.hypot(x[0] - u[0], x[1] - u[1]) || 1, t = i / n, k = t < peak ? t / peak : (1 - t) / (1 - peak), h = (w / 2) * (ends + (1 - ends) * Math.sin((Math.min(1, k) * Math.PI) / 2)), nx = -(x[1] - u[1]) / l, ny = (x[0] - u[0]) / l; a.push([v[0] + nx * h, v[1] + ny * h]); b.push([v[0] - nx * h, v[1] - ny * h]); });
  return poly([...a, ...b.reverse()]);
}
/** An edge made of curls, bulging to the left of the way it runs (outwards, for hair drawn from his left ear over the top). */
export function ruffle(p: Pt[], r: number): string {
  const len = along(p, 6).reduce((s, v, i, a) => (i ? s + Math.hypot(v[0] - a[i - 1][0], v[1] - a[i - 1][1]) : 0), 0), q = even(p, Math.max(3, Math.round(len / (r * 1.5)) + 1));
  return q.map(([x, y], i) => (i ? `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}` : `M${x.toFixed(2)} ${y.toFixed(2)}`)).join('');
}
/** An edge made of points: spikes, chopped ends. `n` of them, `h` long, leaning by `lean`. */
export function spiky(p: Pt[], n: number, h: (t: number) => number, lean0 = 0): Pt[] {
  const q = even(p, n * 2 + 1), out: Pt[] = [];
  q.forEach((v, i) => { if (i % 2 === 0) return out.push(v); const a = q[i - 1], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = i / (n * 2), k = h(f) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3 + 1))), lean = lean0 * (f * 2 - 1 + Math.sin(i) * 0.5); return out.push([v[0] + ((b[1] - a[1]) / l) * k + lean * k, v[1] - ((b[0] - a[0]) / l) * k]); });
  return out;
}

/** One side of a head of hair: the outline, the edge next to the face, and anywhere between them. `s` runs from the parting to the ends, `t` from the outline to the face. */
export class Side {
  private a: Pt[]; private z: Pt[];
  constructor(readonly o: Pt[], readonly i: Pt[]) { this.a = even(o, 41); this.z = even(i, 41); }
  at(s: number, t: number): Pt { const x = Math.max(0, Math.min(1, s)) * 40, j = Math.min(39, Math.floor(x)), f = x - j; return sum(sum(this.a[j], this.a[j + 1], f), sum(this.z[j], this.z[j + 1], f), t); }
  /** A lock's line, along the hair. */
  run(s0: number, s1: number, t0: number, t1 = t0, wave = 0, turns = 3): Pt[] { const n = wave ? Math.ceil(turns * 5) : 7; return Array.from({ length: n + 1 }, (_, k) => { const f = k / n; return this.at(s0 + (s1 - s0) * f, t0 + (t1 - t0) * f + (wave ? Math.sin(f * Math.PI * 2 * turns) * wave : 0)); }); }
  /** A piece of it. */
  patch(s0: number, s1: number, t0: number, t1: number, bow = 0): string { const n = 8, r = Array.from({ length: n + 1 }, (_, k) => k / n); return poly([...r.map((f) => this.at(s0 + (s1 - s0) * f, t0)), ...r.map((f) => this.at(s1 + Math.sin(f * Math.PI) * bow, t0 + (t1 - t0) * f)), ...r.map((f) => this.at(s1 + (s0 - s1) * f, t1)), ...r.map((f) => this.at(s0 + Math.sin(f * Math.PI) * bow, t1 + (t0 - t1) * f))]); }
}
export interface Half { o: UV[]; i: UV[] }
export type Tex = 'down' | 'back' | 'curl' | 'wave' | 'finger' | 'crop' | 'none';
export interface Cut {
  R: Half; L?: Half;
  /** A dye, or a wig. Without one it's his own colour. */
  c?: string; tex?: Tex;
  /** The outline is made of curls this big. */
  curl?: number;
  /** Chopped ends, or spikes: how many on each side's outline, and how long (in heads). */
  spike?: [number, number];
  /** How many locks, how strong the shine is (1 is usual), how deep the waves are. */
  n?: number; gleam?: number; wavy?: number; turns?: number;
  /** It comes down over the ears. Or it leaves them bare. */
  covers?: boolean;
  before?: (p: Pen, b: Body, c: string) => void; inside?: (p: Pen, b: Body, c: string, L: Side, R: Side) => void; after?: (p: Pen, b: Body, c: string, L: Side, R: Side) => void;
}
export const U = (b: Body, u: number, v: number): Pt => [b.cx + u * b.temple, b.top + v * b.H];
export const UU = (b: Body, p: UV[]): Pt[] => p.map(([u, v]) => U(b, u, v));
export const flip = (p: UV[]): UV[] => p.map(([u, v]) => [-u, v]);
const SKULL: UV[] = [[0, 0], [0.25, 0.005], [0.48, 0.021], [0.7, 0.057], [0.87, 0.13], [1, 0.24], [1.045, 0.33], [1.06, 0.42], [1.05, 0.47]];
/** Close to the skull, `h` heads off it: from `from` (the parting) down to the sideburn. */
export function cap(h: (s: number) => number, from = 0, end = 0.47): UV[] {
  const pts: UV[] = [...flip(SKULL.slice(1, 4)).reverse(), ...SKULL].filter(([u]) => u > from + 0.08), top: UV = [from, Math.abs(from) ** 2 * 0.1];
  const all = [top, ...pts.filter((q) => q[1] < end - 0.03 || q[0] < 0.9), [1.05, end] as UV], nrm = (u: number, v: number): UV => { const x = u / 3.1, y = (v - 0.3) * 0.9, l = Math.hypot(x, y) || 1; return v > 0.28 ? [1, 0] : [x / l, y / l]; };
  return all.map(([u, v], k) => { const s = k / (all.length - 1), d = h(s), [nx, ny] = nrm(u, v); return [u + nx * d * 3.1, v + ny * d]; });
}
/** The edge of the hair on the forehead. `hl`: the middle of it, `dip`: how far it comes down at the temples. */
export const brow = (from = 0, hl = 0.15, dip = 0.05, end = 0.47): UV[] => [...([-0.45, -0.2, 0, 0.25, 0.5, 0.74] as number[]).filter((u) => u > from + 0.1).reduce<UV[]>((a, u) => [...a, [u, hl + dip * u * u]], [[from, hl + dip * from * from - 0.008]]), [0.88, 0.25], [0.93, 0.34], [0.95, end]];
export const mix2 = blend;

const wide = (b: Body, h: UV[], covers?: boolean): UV[] => (covers && !b.ears ? h.map(([u, v]) => (v > 0.34 && v < 0.74 && Math.abs(u) > 1 ? [Math.sign(u) * Math.max(Math.abs(u), 1.42), v] : [u, v])) : h);
export function lay(p: Pen, b: Body, cut: Cut): void {
  const c = cut.c ?? b.locks, tex = cut.tex ?? 'down', lft: Half = cut.L ?? { o: flip(cut.R.o), i: flip(cut.R.i) }, oR = UU(b, wide(b, cut.R.o, cut.covers)), oL = UU(b, wide(b, lft.o, cut.covers)), iR = UU(b, cut.R.i), iL = UU(b, lft.i);
  const R = new Side(oR, iR), L = new Side(oL, iL), outer = [...oL.slice().reverse(), ...oR.slice(1)], inner = [...iR.slice().reverse(), ...iL.slice(1)];
  const edge = cut.curl ? ruffle(outer, cut.curl) : cut.spike ? poly(spiky(outer, cut.spike[0], () => cut.spike![1] * b.H, 0.35), false) : curve(outer), d = `${edge}L${curve(inner).slice(1)}Z`;
  const dk = dark(c, luma(c) > 0.5 ? 0.34 : 0.5), lt = light(c, luma(c) > 0.5 ? 0.45 : luma(c) < 0.16 ? 0.24 : 0.32), g = cut.gleam ?? 1, big = p.lod === 2;
  cut.before?.(p, b, c);
  p.fill(d, c, { line: 0 });
  p.group({ clip: d }, () => {
    const q = { line: 0 };
    if (tex === 'finger') for (const S of [L, R]) for (let k = 0; k < 6; k++) { const s = 0.1 + k * 0.155; p.fill(S.patch(s, s + 0.07, -0.3, 1.05, k % 2 ? 0.05 : -0.05), dk, q); p.fill(S.patch(s + 0.08, s + 0.115, 0.12, 0.72, k % 2 ? 0.05 : -0.05), lt, q); }
    if (tex !== 'crop' && tex !== 'none') { p.shade(R.patch(0.12, 1, -0.3, 0.3), 0.26); p.shade(L.patch(0.55, 1, 0.78, 1.1), 0.2); p.shade(R.patch(0.5, 1, 0.8, 1.1), 0.22); }
    const wv = tex === 'wave' ? cut.wavy ?? 0.07 : 0, tn = cut.turns ?? 2.5;
    if (tex === 'down' || tex === 'wave' || tex === 'finger') {
      if (tex !== 'finger' && g) { p.fill(lock(L.run(0.1, 0.62, 0.3, 0.34, wv, tn * 0.5), b.H * 0.055 * g, 0.45), lt, q); if (p.lod) p.fill(lock(R.run(0.06, 0.42, 0.42, 0.5, wv, tn * 0.4), b.H * 0.032 * g, 0.4), lt, q); }
      const n = big ? cut.n ?? 7 : p.lod ? 3 : 0;
      for (const S of [L, R]) for (let k = 0; k < n; k++) { const t = (k + 0.6) / n; p.fill(lock(S.run(0.02 + (k % 3) * 0.03, 1 - (k % 2) * 0.08, t, t, wv, tn), b.H * (big ? 0.011 : 0.017), 0.6, 0.15), dk, q); }
      if (big) for (const S of [L, R]) for (let k = 0; k < n - 2; k += 2) { const t = (k + 1.15) / n; p.fill(lock(S.run(0.14, 0.72, t, t, wv, tn * 0.66), b.H * 0.008, 0.5), lt, q); }
    }
    if (tex === 'back') {
      const n = big ? cut.n ?? 8 : p.lod ? 4 : 0;
      if (g) p.fill(lock([L.at(0.6, 0.62), L.at(0.42, 0.5), L.at(0.2, 0.46), L.at(0, 0.5), R.at(0.1, 0.56)], b.H * 0.045 * g, 0.4), lt, q);
      for (const S of [L, R]) for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * 0.94; p.fill(lock([S.at(s, 1.02), S.at(s * 0.95, 0.55), S.at(s * 0.82, -0.05)], b.H * (big ? 0.012 : 0.018), 0.35, 0.2), dk, q); }
      if (big) for (let k = 1; k < n - 2; k += 2) { const s = ((k + 1) / n) * 0.9; p.fill(lock([L.at(s, 0.9), L.at(s * 0.95, 0.5), L.at(s * 0.84, 0.12)], b.H * 0.008), lt, q); }
    }
    if (tex === 'curl') {
      const r = (cut.curl ?? 1.8) * 0.8, n = big ? cut.n ?? 46 : p.lod ? 16 : 0;
      if (g) p.fill(lock(L.run(0.12, 0.6, 0.25, 0.3), b.H * 0.05 * g, 0.5), lt, { line: 0, o: 0.55 });
      for (const [j, S] of [L, R].entries()) for (let k = 0; k < n / 2; k++) {
        const s = 0.03 + ((k * 0.7549 + j * 0.31) % 1) * 0.94, t = 0.1 + ((k * 0.5698 + 0.17) % 1) * 0.84, [x, y] = S.at(s, t), a = k * 2.4 + j, at = (f: number): Pt => [x + Math.cos(a + f) * r, y + Math.sin(a + f) * r];
        p.line(curve([at(0), at(1.3), at(2.6), at(3.9), [x + Math.cos(a + 5) * r * 0.45, y + Math.sin(a + 5) * r * 0.45]]), big ? 0.42 : 0.7, k % 3 === 0 ? lt : dk);
      }
    }
    if (tex === 'crop') { p.shade(R.patch(0.1, 1, -0.3, 0.4), 0.22); if (g) p.fill(L.patch(0.15, 0.5, 0.2, 0.42), lt, { line: 0, o: 0.5 }); if (p.lod) for (const [j, S] of [L, R].entries()) for (let k = 0; k < (big ? cut.n ?? 26 : 8); k++) { const s = ((k * 0.7549 + j * 0.4) % 1) * 0.96, t = 0.08 + ((k * 0.5698) % 1) * 0.8; p.fill(lock([S.at(s, t), S.at(s, t + 0.13)], b.H * 0.014), k % 3 ? dk : lt, q); } }
    cut.inside?.(p, b, c, L, R);
  });
  p.line(edge, 0.9);
  p.line(curve(inner), 0.45);
  cut.after?.(p, b, c, L, R);
}
/** Cropped close at the sides: the skin shows through. */
export function sides(p: Pen, b: Body, t = 0.5, o: { c?: string; v0?: number; end?: number; h?: number } = {}) {
  const c = blend(b.skin, o.c ?? b.locks, t), v0 = o.v0 ?? 0.08, h = o.h ?? 0.012, e = o.end ?? 0.47;
  for (const g of [-1, 1]) {
    const q = (u: number, v: number) => U(b, g * u, v), d = poly(along([q(0.72 + h, v0), q(0.94 + h * 3, 0.15), q(1.02 + h * 3, 0.24), q(1.055 + h * 3, 0.34), q(1.05, e)], 4).concat(along([q(0.95, e), q(0.93, 0.34), q(0.87, 0.24), q(0.62, 0.17)], 4)));
    p.fill(d, c, { line: 0 }); if (p.lod === 2) p.group({ clip: d }, () => { for (let k = 0; k < 16; k++) { const v = v0 + ((k * 0.7549) % 1) * (e - v0), u = 0.8 + ((k * 0.5698) % 1) * 0.26; p.fill(lock([q(u, v), q(u + 0.02, v + 0.03)], b.H * 0.01), dark(c, 0.35), { line: 0, o: 0.7 }); } });
    p.line(curve([q(0.72 + h, v0), q(0.94 + h * 3, 0.15), q(1.02 + h * 3, 0.24), q(1.055 + h * 3, 0.34), q(1.05, e)]), 0.8);
  }
}
/** The ears, for a cut that leaves them out in a year when most people's were covered. Goes behind the head. */
export function ears(p: Pen, b: Body) {
  for (const g of [-1, 1]) { const x = (k: number) => b.cx + g * (b.cheek + k), t = b.browY + 0.3, e = b.noseY + 0.6, y = (k: number) => t + (e - t) * k; p.fill(curve([[x(-2), y(0.1)], [x(1.8), y(-0.06)], [x(3.5), y(0.28)], [x(2.9), y(0.7)], [x(1.2), y(1)], [x(-2), y(0.9)]], true), b.skin, { line: 0.8 }); if (p.lod) { p.fill(curve([[x(0), y(0.3)], [x(1.8), y(0.18)], [x(2.1), y(0.45)], [x(1), y(0.7)], [x(0), y(0.7)]], true), b.skin2, { line: 0 }); } }
}
/** Hair that hangs behind the neck: the right-hand edge of it, from the crown down. */
export function behind(p: Pen, b: Body, r: UV[], c0?: string, o: { curl?: number; n?: number; l?: UV[]; wave?: number } = {}) {
  const c = dark(c0 ?? b.locks, 0.22), f = (x: UV[]) => UU(b, x.map(([u, v]) => [u, b.hatted ? Math.max(0.3, v) : v])), R = f(r), L = f(o.l ?? flip(r)), edge = [...L.slice().reverse(), ...R], d = `${o.curl ? ruffle(edge, o.curl) : curve(edge)}Z`;
  p.fill(d, c, { line: 0.9 });
  if (p.lod) p.group({ clip: d }, () => { const S = new Side(R, UU(b, r.map(([, v]) => [0.1, v]))), T = new Side(L, UU(b, r.map(([, v]) => [-0.1, v]))), n = p.lod === 2 ? o.n ?? 6 : 3; for (const s of [S, T]) for (let k = 0; k < n; k++) p.fill(lock(s.run(0.1, 1, (k + 0.5) / n * 0.7, undefined, o.wave ?? 0, 2.5), b.H * 0.012, 0.6, 0.2), dark(c, 0.4), { line: 0 }); });
}
/** A plait or a rope, from one end to the other. */
export function rope(p: Pen, pts: Pt[], w: number, c: string, o: { kind?: 'plait' | 'twist'; line?: number; thin?: number } = {}) {
  const d = lock(pts, w, 0.3, o.thin ?? 0.55); p.fill(d, c, { line: o.line ?? 0.6 }); if (!p.lod) return;
  const len = along(pts).reduce((s, v, i, a) => (i ? s + Math.hypot(v[0] - a[i - 1][0], v[1] - a[i - 1][1]) : 0), 0), q = even(pts, Math.max(3, Math.round(len / (w * (p.lod === 2 ? 0.75 : 1.2))))), dk = dark(c, 0.5), lt = light(c, 0.3);
  // all the dark marks are one line, and all the light ones another: a head of braids has a great many
  let D = '', T = '';
  for (let i = 0; i < q.length - 1; i++) {
    const [a, e] = [q[i], q[i + 1]], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, x = (e[0] - a[0]) / l, y = (e[1] - a[1]) / l, h = w * 0.42, at = (f: number, s: number) => `${(a[0] + x * f * l - y * s * h).toFixed(1)} ${(a[1] + y * f * l + x * s * h).toFixed(1)}`;
    if (o.kind === 'plait') { D += `M${at(0, -1)}L${at(0.55, -0.1)}L${at(0.95, 0)}M${at(0, 1)}L${at(0.55, 0.1)}`; T += `M${at(0.35, 0.75)}L${at(0.75, 0.4)}`; } else { D += `M${at(0.1, -1)}L${at(0.5, 0)}L${at(0.9, 1)}`; T += `M${at(0.5, -0.7)}L${at(0.75, -0.2)}`; }
  }
  p.line(D, w * 0.13, dk); if (p.lod === 2) p.line(T, w * 0.1, lt);
}
/** A flat coil: a roll seen from the end, a curl stuck to a cheek. */
export function coil(p: Pen, x: number, y: number, r: number, c: string, o: { turn?: number; dir?: 1 | -1; line?: number } = {}) {
  p.fill(oval(x, y, r, r), c, { line: o.line ?? 0.8 }); if (!p.lod) return; const dir = o.dir ?? 1, a0 = o.turn ?? 0, sp = (k0: number, k1: number, off: number): Pt[] => Array.from({ length: 14 }, (_, i) => { const f = k0 + ((k1 - k0) * i) / 13, q = a0 + dir * f * Math.PI * 4 + off; return [x + Math.cos(q) * r * (1 - f), y + Math.sin(q) * r * (1 - f)]; });
  p.fill(lock(sp(0.03, 0.86, 0), r * 0.2, 0.3), dark(c, 0.5), { line: 0 }); p.fill(lock(sp(0.12, 0.6, 0.6), r * 0.16, 0.5), light(c, 0.35), { line: 0 });
}

/** A pen with a finer nib: outlines are `thin` times as thick. */
class Fine extends Pen {
  constructor(private thin: number, ...a: ConstructorParameters<typeof Pen>) { super(...a); }
  override fill(d: string, c: string, x: { line?: number; o?: number; edge?: string } = {}) { super.fill(d, c, { ...x, line: (x.line ?? 0.7) * this.thin }); }
  override line(d: string, w = 0.6, c?: string, o?: number) { super.line(d, !c && w <= 0.5 ? w * this.thin : w, c, o); }
}
/** A piece of the picture drawn bigger or smaller than the rest, with lines as thick as everybody else's. */
export function zoom(p: Pen, t: string, k: number, fn: (q: Pen) => void, clip?: string, thin = 1) {
  const i = p.items.length, q = new Fine(thin, `${p.uid}z${p.defs.length}_${i}`, p.lod, p.colour, p.unit / Math.abs(k)); fn(q); if (q.defs.length) p.defs.push(<g key={`z${p.defs.length}`}>{q.defs}</g>);
  const g = <g key={`z${i}`} transform={t}>{q.items}</g>; p.items.push(clip ? <g key={`zc${i}`} clipPath={p.clip(clip)}>{g}</g> : g);
}

// ---------------------------------------------------------------- the block

/** A head of nobody's. */
export const BLOCK = (f = false, x: Partial<Body> = {}): Body => ({
  cx: 50, top: 26, H: 54, browY: 47.9, eyeY: 52, noseY: 64.2, mouthY: 69.3, jawY: 70.4, chinY: 80, temple: 17.2, cheek: 18.7, jaw: f ? 13.2 : 15.2, eyeDX: 10.4, ew: 5.5, eh: 2.8, mw: 7.2, nb: 87.5, neck: f ? 7.8 : 10.5, sh: f ? 36 : 44,
  hair: 2, wide: 0, ears: true, ends: 50, tied: false, coated: false, hatted: false, pin: [68, 104], brimY: 37, male: !f, child: false, old: false, heavy: false, year: 1930, skin: f ? '#ecd3b4' : '#cf9f68', skin2: f ? '#c99f7c' : '#9d6a3c', locks: C.umber, view: { x0: 0, x1: 100, y0: 0, y1: 100 }, side: 1, r: (i) => (Math.sin(i * 12.9) * 43758.5) % 1, ...x,
});
export function head(p: Pen, b: Body) {
  const f = !b.male, c = b.skin, x = (k: number) => b.cx + k, wood = f ? '#7c4a2c' : '#4a2e1f';
  const nk = curve([[x(-b.neck), b.jawY - 2], [x(-b.neck), b.chinY + 3], [x(-b.neck - 2.5), b.nb + 1]]) + `L${x(b.neck + 2.5)} ${b.nb + 1}` + curve([[x(b.neck + 2.5), b.nb + 1], [x(b.neck), b.chinY + 3], [x(b.neck), b.jawY - 2]]).slice(1).replace(/^/, 'L') + 'Z';
  p.fill(nk, c, { line: 1 }); p.shade(poly([[x(-b.neck), b.chinY - 3], [x(b.neck), b.chinY - 3], [x(b.neck + 1.4), b.chinY + 6], [x(0), b.chinY + 4.4], [x(-b.neck), b.chinY + 1.5]]), 0.3);
  p.fill(box(x(-b.neck - 7), b.nb, (b.neck + 7) * 2, 4.6, 1.6), wood, { line: 1.1 }); p.shine(box(x(-b.neck - 5), b.nb + 1, b.neck, 1, 0.5), 0.3);
  const d = curve([[x(0), b.top], [x(b.temple * 0.7), b.top + b.H * 0.055], [x(b.temple), b.top + b.H * 0.24], [x(b.cheek), b.eyeY + 2.4], [x((b.cheek + b.jaw) / 2), b.noseY + 1], [x(b.jaw), b.jawY], [x(b.jaw * 0.6), b.chinY - 2.8], [x(b.jaw * 0.28), b.chinY - 0.4], [x(0), b.chinY], [x(-b.jaw * 0.28), b.chinY - 0.4], [x(-b.jaw * 0.6), b.chinY - 2.8], [x(-b.jaw), b.jawY], [x(-(b.cheek + b.jaw) / 2), b.noseY + 1], [x(-b.cheek), b.eyeY + 2.4], [x(-b.temple), b.top + b.H * 0.24], [x(-b.temple * 0.7), b.top + b.H * 0.055]], true);
  p.fill(d, c, { line: 1.1 });
  p.group({ clip: d }, () => {
    p.shade(curve([[x(b.cheek * 0.45), b.top], [x(b.cheek * 0.7), b.eyeY], [x(b.jaw * 0.35), b.chinY]]) + `L${x(40)} ${b.chinY + 3}L${x(40)} ${b.top}Z`, 0.2);
    p.shine(oval(x(-b.cheek * 0.5), b.eyeY + 1, 3.4, 8.5), 0.35);
    if (p.lod) { p.fill(lock([[x(1.4), b.browY - 1], [x(2.2), b.eyeY + 5], [x(4), b.noseY - 1], [x(0.4), b.noseY + 1.2]], 1.3, 0.75), b.skin2, { line: 0 }); p.fill(lock([[x(-15), b.eyeY - 2], [x(-9), b.eyeY - 4], [x(-4), b.eyeY - 1]], 1, 0.5), b.skin2, { line: 0, o: 0.6 }); p.fill(lock([[x(15), b.eyeY - 2], [x(9), b.eyeY - 4], [x(4), b.eyeY - 1]], 1, 0.5), b.skin2, { line: 0, o: 0.8 }); p.fill(lock([[x(-6), b.mouthY], [x(0), b.mouthY + 0.5], [x(6), b.mouthY]], f ? 1.8 : 1.1, 0.5), f ? '#b5554a' : b.skin2, { line: 0 }); }
    if (p.lod === 2 && !f) for (let k = 0; k < 4; k++) p.line(curve([[x(-13 + k * 8), b.top + 4 + Math.abs(k - 1.5) * 2], [x(-15 + k * 9), b.eyeY - 2], [x(-11 + k * 7), b.chinY - 3]]), 0.3, b.skin2, 0.5);
  });
}

export interface Doing { cut?: Cut; back?: (p: Pen, b: Body) => void; beard?: (p: Pen, b: Body) => void; over?: (p: Pen, b: Body) => void; paint?: (p: Pen, b: Body) => void; /** The ears show. */ bare?: boolean; f?: boolean; /** The hair on the block, and the top of the picture of it. */ c?: string; y0?: number; wide?: number }
/** A cut, on him and on the block. */
export function doing(x: Doing): Prop {
  // under a hat that comes down there is only what's below the brim. (A woman's small hats sit on top of it, after the close ones went out.)
  const hair = (p: Pen, b: Body) => p.group({ clip: b.hatted && (b.male || b.year < 1934) ? `M-20 ${b.brimY.toFixed(1)}H120V140H-20Z` : undefined }, () => { x.paint?.(p, b); if (x.cut) lay(p, b, x.cut); x.over?.(p, b); });
  return {
    still(p) { const b = BLOCK(x.f, x.c ? { locks: x.c } : {}), y0 = x.y0 ?? 20, y1 = 93, s = Math.min(98 / (y1 - y0), 96 / (x.wide ?? 60)); zoom(p, `translate(${(50 - 50 * s).toFixed(2)} ${(99 - y1 * s).toFixed(2)}) scale(${s.toFixed(3)})`, s, (q) => { x.back?.(q, b); if (x.bare) ears(q, b); head(q, b); x.beard?.(q, b); hair(q, b); }); },
    on: { hair, ...(x.back || x.bare ? { back: (p: Pen, b: Body) => { x.back?.(p, b); if (x.bare && b.ears) ears(p, b); } } : {}), ...(x.beard ? { beard: x.beard } : {}) },
  };
}
