// How a coat goes together: two fronts, two sleeves, something round the neck, and then whatever was sewn on.
import { C, dark, luma, type Body, type Pen, type Prop, type Pt } from '../../../props/kit';
import { hide } from './fur';
import { flat, G2, isFur, path, Rack, side, type Mat, type Shape } from './rack';

type Side = 1 | -1;
/** The edge that a lapel rolls back along: from the side of the neck down to where the fronts meet. */
export interface Roll { A: Pt; B: Pt; x(y: number): number }
export interface Cut {
  m: Mat;
  /** The hem, below the collar button: 62 is a jacket, 95 the knee, 125 the shin. How much it spreads at the bottom, and goes in at the waist. */
  len?: number; flare?: number; nip?: number;
  /** How far down the fronts meet on the hanger, and how far one crosses the other. 9 and more is double-breasted. */
  depth?: number; lap?: number;
  /** On somebody: half the gap it's worn with. 0: shut, as it is on the hanger. */
  gap?: number;
  lining?: string; wide?: number;
  sleeve?: Mat; /** Half the width of a sleeve, more or less. */ full?: number; arm?: number;
  cuff?: (r: Rack, g: Side, c: Cuff) => void;
  collar?: (r: Rack, g: Side, R: Roll) => void;
  /** On each front, before the collar. On all of it, last. Behind his head. */
  front?: (r: Rack, g: Side, R: Roll) => void; parts?: (r: Rack) => void; back?: (r: Rack) => void;
  /** On the cloth of each front, and of each sleeve, cut off where it ends. On somebody the sleeves are part of the front. */
  inside?: (r: Rack, g: Side) => void; arms?: (r: Rack, g: Side) => void;
  /** A cape has no sleeves and hangs like a bell. A waistcoat has no sleeves, and his own show. */
  shape?: 'cape' | 'vest';
  /** See-through: how much of it there is, from 0 to 1. */
  clear?: number;
  /** In the window: how much smaller it has to be than its cloth, for what hangs off it. */
  room?: number;
  /** No seam at the shoulder. */
  raglan?: true; hook?: false;
}
export interface Cuff { xo: number; xi: number; y: number; band(h: number, out?: number): Shape }
const base = (m: Mat) => (isFur(m) ? hide(m.fur) : m.c);

const roll = (r: Rack, c: Cut): Roll => {
  const worn = !r.still && c.gap !== 0, A: Pt = [r.n * 1.14, -9.5], B: Pt = worn ? [c.gap ?? 7, 36] : [-(c.lap ?? 3), c.depth ?? 24];
  return { A, B, x: (y) => A[0] + (B[0] - A[0]) * Math.max(0, Math.min(1, (y - A[1]) / (B[1] - A[1]))) + Math.sin(Math.PI * Math.max(0, Math.min(1, (y - A[1]) / (B[1] - A[1])))) * 1.1 };
};
/** One front, and on somebody the sleeve too, which is all one shape from there. */
const front = (r: Rack, c: Cut, R: Roll): Shape => {
  const { n, w } = r, nip = c.nip ?? 1, hem = r.still ? r.len : 36, bw = w * 0.78, out: Pt[] = c.shape === 'cape'
    ? [[n * 1.14, -9.5], [w * 0.5, -4.6], [w * 0.84, r.still ? 1.6 : 0.4], [w, 10], [w * 1.06, 24], ...(r.still ? [[w * 1.14, hem * 0.55], [w * 1.16 + (c.flare ?? 4), hem - 3]] as Pt[] : [[w * 1.1, 36] as Pt])]
    : c.shape === 'vest' ? [[n * 1.14, -9.5], [w * 0.5, -5.4], [w * 0.76, r.still ? -0.6 : -3], [w * 0.69, 8], [w * 0.71, 19], [w * 0.82, 27], ...(r.still ? [[bw, 46], [bw + (c.flare ?? 4), hem - 1]] as Pt[] : [[w * 0.84, 36] as Pt])]
    : r.still
    ? [[n * 1.14, -9.5], [w * 0.5, -4], [w * 0.8, 1.5], [bw + 1, 12], [bw - 1, 28], [bw - 1.5 - nip, 46], [bw + (c.flare ?? 4) * 0.45, Math.max(54, hem * 0.72)], [bw + (c.flare ?? 4), hem - 1]]
    : [[n * 1.14, -9.5], [w * 0.5, -4.6], [w * 0.8, -0.6], [w * 0.95, 5], [w, 15], [w + 2, 36]];
  return [out, [[R.B[0], hem]], [R.B], [[R.x(8), 8]], [[R.x(-2), -2]]];
};
function sleeve(r: Rack, c: Cut, g: Side) {
  const { w } = r, m = c.sleeve ?? c.m, f = c.full ?? 1, y = c.arm ?? Math.min(73, r.len - 3), a = w * 0.64;
  const s: Shape = [[[a, -2.6], [w * 0.84, 0.6], [w * 0.98, 8], [w + 3 * f, 26], [w + 7 * f, 46], [w + 9 * f, y]], [[w - 5.5 * f, y + 1.5]], [[w - 7, 46], [w * 0.74, 26], [w * 0.66, 12], [a, -2.6]]];
  r.clip(path([[[g * w * 1.1, -10]], [[g * w * 1.1, r.len - 1]], [[0, r.len - 1]], [[0, -10]]]), () => r.shade(side(g, [[[w * 0.7, 20], [w - 8, 44], [w - 9, y + 3]], [[w - 12, y]], [[w * 0.6, 26]]]), 0.25));
  r.cut(side(g, s), m, 0.9, g * -8);
  r.clip(path(side(g, s)), () => {
    c.arms?.(r, g);
    // the far edge of each sleeve, and the breaks at the elbow
    r.shade(side(g, g > 0 ? [[[w * 0.9, -4], [w * 0.96, 24], [w + 4 * f, 44], [w + 3 * f, y + 3]], [[w + 16, y + 3]], [[w + 16, -4]]] : [[[w * 0.55, 4], [w * 0.78, 26], [w - 2, 46], [w - 2, y + 3]], [[w - 14, y + 3]], [[w * 0.55, 20]]]), 0.24);
    if (g < 0) r.shine(side(g, [[[w * 0.88, 4], [w * 0.97, 24], [w + 4.4 * f, 46]], [[w + 1.4 * f, 46], [w * 0.91, 24], [w * 0.88, 4]]]), 0.3);
    if (r.lod && !isFur(m)) { for (const [k, l] of [[36, 9], [41, 7], [46, 5]]) r.line([[g * (w - 4), k], [g * (w - 4 + l * 0.6), k + 2.4], [g * (w - 4 + l), k + 2]], 0.45, dark(m.c, 0.6), 0.8); }
  });
  const k: Cuff = { xo: w + 9 * f, xi: w - 5.5 * f, y, band: (h, o = 0.8) => side(g, flat([w - 5.6 * f - o, y + 1.9], [w + 9 * f + o, y + 0.4], [w + 8.8 * f + o, y - h], [w - 5.7 * f - o, y - h + 1.2])) };
  c.cuff?.(r, g, k);
}
function body(r: Rack, c: Cut) {
  const { n, w } = r, R = roll(r, c), ink = base(c.m), lit = luma(ink);
  if (r.still) {
    const l = c.lining ?? dark(ink, 0.5);
    if (c.hook !== false) { r.line(`M0 -10V-16Q0 -18 2.2 -18.6Q5 -19.6 4.4 -22Q3.4 -24.6 0.6 -24Q-1.6 -23.4 -1.8 -21.6`, 1.5, '#57504c'); r.fill([[[-n * 1.5, -7.6], [-n * 0.6, -10.6], [0, -11.6], [n * 0.6, -10.6], [n * 1.5, -7.6]], [[n * 1.5, -4]], [[-n * 1.5, -4]]], '#b98449', 0.6); }
    if (!c.clear) r.fill([[[-n * 1.2, -9.6], [-n * 0.5, -10.6], [0, -10.9], [n * 0.5, -10.6], [n * 1.2, -9.6]], [[w * 0.5, 0]], [[Math.max(3, c.lap ?? 3) + 3, (c.depth ?? 24) + 6]], [[-Math.max(3, c.lap ?? 3) - 3, (c.depth ?? 24) + 6]], [[-w * 0.5, 0]]], l);
    if (!c.clear) r.shade([[[-n * 1.2, -9.6], [0, -10.9], [n * 1.2, -9.6]], [[n, -4], [0, -1.5], [-n, -4]]], 0.35);
    if (r.hi && (c.depth ?? 24) > 8) r.fill(flat([-2.6, -7.4], [2.6, -7.4], [2.6, -4.2], [-2.6, -4.2]), C.cream, 0.3);
  }
  for (const g of G2) {
    const s = side(g, front(r, c, R)); r.cut(s, c.m, 1, g * 2);
    if (!r.still && c.sleeve) { const m = c.sleeve; r.clip(path(s), () => r.cut(side(g, [[[w * 0.72, -5], [w * 0.655, 5], [w * 0.64, 12], [w * 0.69, 40]], [[w * 1.3, 40]], [[w * 1.3, -5]]]), m, 0.8)); r.line(path(s), 1); }
    r.clip(path(s), () => {
      const H = r.still ? r.len : 36; c.inside?.(r, g); if (!r.still) c.arms?.(r, g);
      if (r.still) {
        r.shade(side(g, [[[w * 0.56, 22], [w * 0.5, 50], [w * 0.52, H + 3]], [[w * 1.3, H + 3]], [[w * 1.3, 22]]]), g > 0 ? 0.26 : 0.1);
        if (r.len > 80) for (const [x, y, o] of [[0.3, 62, 0.8], [0.46, 56, 0.9]] as const) r.line([[g * w * x, y], [g * w * (x + 0.02), (y + H) / 2], [g * w * (x + 0.07), H]], 0.6, dark(ink, 0.55), lit < 0.12 ? 0 : o);
        if (g < 0) r.shine(side(g, [[[w * 0.34, 34], [w * 0.36, H * 0.6], [w * 0.4, H]], [[w * 0.47, H], [w * 0.4, H * 0.6], [w * 0.34, 34]]]), 0.14);
      } else {
        if (g > 0) r.shade([[[w * 0.56, -6], [w * 0.62, 4], [w * 0.6, 16], [w * 0.62, 38]], [[w * 1.3, 38]], [[w * 1.3, -8]]], 0.24); else r.shade(side(g, [[[w * 0.64, 6], [w * 0.7, 14], [w * 0.72, 38]], [[w * 0.6, 38], [w * 0.62, 14], [w * 0.64, 6]]]), 0.3);
        if (g < 0) r.shine(side(g, [[[n * 1.3, -8.4], [w * 0.5, -3.6], [w * 0.8, 0.6], [w * 0.93, 6]], [[w * 0.86, 5], [w * 0.74, 1.8], [w * 0.5, -1.8], [n * 1.4, -6.8]]]), 0.26);
      }
    });
    if (!r.still && !isFur(c.m) && !c.shape) { if (c.raglan) r.clip(path(s), () => r.line([[g * n * 1.7, -9], [g * w * 0.5, 4], [g * w * 0.56, 14], [g * w * 0.6, 24]], 0.55)); else r.line([[g * w * 0.72, -2], [g * w * 0.655, 5], [g * w * 0.64, 12], [g * w * 0.69, 24]], 0.6); }
    c.front?.(r, g, R);
    if (r.still && !c.shape) sleeve(r, c, g);
    r.top?.(); r.top = undefined;
    c.collar?.(r, g, R);
  }
  c.parts?.(r);
}
/** Light along leather, oilskin and satin: it breaks where the arm bends. */
export const gleam = (o = 0.34) => ({
  inside: (r: Rack, g: Side) => { const { w } = r; if (r.still) { r.shine(side(g, [[[w * 0.52, 22], [w * 0.5, 34], [w * 0.55, 52]], [[w * 0.63, 50], [w * 0.57, 34], [w * 0.52, 22]]]), g < 0 ? o : o * 0.5); r.shine(side(g, [[[w * 0.3, r.len * 0.72], [w * 0.34, r.len * 0.86], [w * 0.38, r.len]], [[w * 0.46, r.len], [w * 0.38, r.len * 0.84]]]), g < 0 ? o : o * 0.5); } else { r.shine(side(g, [[[w * 0.46, 7], [w * 0.52, 2], [w * 0.62, 0.4]], [[w * 0.56, 5], [w * 0.52, 13], [w * 0.53, 20]], [[w * 0.47, 14]]]), g < 0 ? o : o * 0.45); r.shine(side(g, [[[w * 0.74, 3], [w * 0.86, 4.4], [w * 0.92, 12]], [[w * 0.86, 20], [w * 0.84, 9], [w * 0.74, 3]]]), g < 0 ? o : o * 0.4); } },
  arms: (r: Rack, g: Side) => { if (!r.still) return; const { w } = r; r.shine(side(g, [[[w * 0.84, 5], [w * 0.95, 14], [w * 1.0, 30]], [[w * 0.9, 29], [w * 0.88, 16], [w * 0.84, 5]]]), g < 0 ? o * 1.2 : o * 0.6); r.shine(side(g, [[[w + 1, 38], [w + 4, 50], [w + 4, 63]], [[w + 1, 62], [w, 50]]]), g < 0 ? o : o * 0.5); },
});
/** Stuffed in rows, each of which catches the light. */
export const rows = (c: string, dy = 8, o = 0.3) => {
  const run = (r: Rack, g: Side, x0: number, x1: number, y0: number, y1: number, dip: number) => { for (let y = y0; y < y1; y += dy) { r.shade(side(g, [[[x0, y - dy * 0.34], [(x0 + x1) / 2, y - dy * 0.34 + dip], [x1, y - dy * 0.34]], [[x1, y], [(x0 + x1) / 2, y + dip], [x0, y]]]), 0.2); r.shine(side(g, [[[x0, y + dy * 0.1], [(x0 + x1) / 2, y + dy * 0.1 + dip], [x1, y + dy * 0.1]], [[x1, y + dy * 0.34], [(x0 + x1) / 2, y + dy * 0.34 + dip], [x0, y + dy * 0.34]]]), g < 0 ? o : o * 0.6); r.line([[g * x0, y], [g * (x0 + x1) / 2, y + dip], [g * x1, y]], 0.75, dark(c, 0.7)); } };
  return { inside: (r: Rack, g: Side) => run(r, g, -8, r.w * 1.1, 1, r.len + dy, r.still ? 1.6 : 1), arms: (r: Rack, g: Side) => { if (r.still) run(r, g, r.w * 0.55, r.w + 16, 6, 72, 1.5); } };
};
/** Knitted bands at the wrists and the waist. */
export const ribs = (m: Mat, stripe?: string, waist = true) => ({
  cuff: (r: Rack, g: Side, c: Cuff) => { r.cut(c.band(7, -1.6), m, 0.8); if (stripe) for (const y of [2.4, 4.8]) r.line([[g * (c.xi + 2), c.y + 1.6 - y], [g * (c.xo - 1.6), c.y + 0.4 - y]], 1, stripe); },
  hem: (r: Rack) => { if (!r.still || !waist) return; const w = r.w * 0.78 + 1, y = r.len; r.cut([[[-w, y - 7], [0, y - 5.6], [w, y - 7]], [[w - 2, y + 1], [0, y + 2.4], [-w + 2, y + 1]]], m, 0.9); if (stripe) for (const k of [4.6, 2]) r.line([[-w + 1, y - k], [0, y - k + 1.4], [w - 1, y - k]], 1, stripe); if (r.lod) for (let i = -9; i < 10; i++) r.line([[i * w / 10, y - 6], [i * w / 10.4, y + 1.4]], 0.35, undefined, 0.55); },
});
/** What was drawn, hung up and put on. */
export function coat(c: Cut): Prop {
  const len = c.len ?? 122, top = c.back && !c.clear ? 31 : 25, W = 38 + (c.wide ?? 0);
  return {
    still(p) { const k = (c.room ?? 1) * Math.min(95 / (len + top + 2), 93 / (2 * (W + (c.shape === 'vest' ? 0 : c.shape ? W * 0.16 + (c.flare ?? 4) : 9.5 * (c.full ?? 1))))), r = new Rack(p, true, 10.5, W, len, k); r.clear = c.clear; p.group({ t: `translate(50 ${(50 - ((len - top + 1) / 2) * k).toFixed(2)})scale(${k.toFixed(3)})` }, () => { c.back?.(r); body(r, c); }); },
    on: { ...(c.back ? { back: worn(c, (r) => c.back!(r)) } : {}), coat: worn(c, (r) => { r.clear = c.clear; body(r, c); }) },
  };
}
export const worn = (c: { wide?: number; len?: number }, fn: (r: Rack) => void) => (p: Pen, b: Body) => { const r = new Rack(p, false, Math.max(9, b.neck), b.sh + 4 + (c.wide ?? 0), c.len ?? 122, 1, b); p.group({ t: `translate(${b.cx} ${(b.nb - [5, 3, 0][p.lod]).toFixed(2)})` }, () => fn(r)); };

// ---------------------------------------------------------------- what goes round the neck

export interface Lapel { k?: 'notch' | 'peak' | 'shawl'; lw?: number; /** How high the point is. */ ty?: number; m?: Mat; top?: Mat; stitch?: string; edge?: string; /** How far the collar stands off the neck. */ cw?: number; up?: number }
/** A tailored collar and lapels, rolled back and lying thick on the chest. */
export const lapel = (m: Mat, o: Lapel = {}) => (r: Rack, g: Side, R: Roll) => {
  const lw = o.lw ?? 12, cw = o.cw ?? 3.6, face = o.m ?? m, top = o.top ?? face, bottom = Math.min(R.B[1], r.still ? 99 : 34), at = (y: number, d: number): Pt => [R.x(y) + d, y], up = o.up ?? 0;
  const B: Pt = [R.x(bottom), bottom], hi = -10.5 - up, soft = isFur(face);
  const roll: Pt[] = [at(-3, 0), at((bottom - 3) / 2, 0), B].reverse();
  let L: Shape, Co: Shape | null = null;
  if (o.k === 'shawl') L = [[[r.n * 1.06, hi], [r.n * 1.14 + cw, hi + 0.8], at(-3, cw + lw * 0.62), at(5, lw), at(bottom * 0.55, lw * 0.86), at(bottom * 0.85, lw * 0.32), B], roll.slice(1, 2), [at(-3, 0)]];
  else {
    const ty = o.ty ?? (o.k === 'peak' ? -4.6 : 0.4), G = at(1.4, 0), N = at(1.2, lw * 0.56), T: Pt = at(ty, lw);
    L = [[G], [N], [T, [T[0] - (o.k === 'peak' ? 1 : 0.1), T[1] + 4], at(bottom * 0.62, lw * 0.56), B], [at(bottom * 0.4, 0)]];
    Co = [[[r.n * 1.04, hi], [r.n * 1.14 + cw, hi + 1], at(-5, lw * 0.5 + cw * 0.6), at(o.k === 'peak' ? -3.4 : -2.8, lw * 0.76)], [N], [G], [at(-5, -0.2)]];
    if (o.k === 'peak') Co = [[[r.n * 1.04, hi], [r.n * 1.14 + cw, hi + 1], at(-5.6, lw * 0.42 + cw * 0.5), at(-3, lw * 0.66)], [N], [G], [at(-5, -0.2)]];
  }
  const low = (s: Shape): Shape => s.map((q) => q.map(([x, y]) => [x + (g > 0 ? 1.5 : 0.7), y + 1.3] as Pt));
  r.clip(path(side(g, [[[r.n * 1.14, -12], [r.w * 1.1, -9]], [[r.w * 1.1, 99]], [[R.B[0], 99]], [R.B]])), () => { if (Co) r.shade(side(g, low(Co)), 0.34); r.shade(side(g, low(L)), 0.34); });
  r.cut(side(g, L), face, soft ? 0.9 : 0.85, g * 14);
  if (!soft) { r.clip(path(side(g, L)), () => { if (g > 0) r.shade(side(g, [[at(-3, lw * 0.64), at(bottom * 0.5, lw * 0.5), B], [[R.x(2) + lw + 4, bottom]], [[R.x(2) + lw + 4, -5]]]), 0.16); r.shine(side(g, [[at(-9, 0), at(bottom * 0.4, 0), B], [at(bottom * 0.4, 1.5), at(-6, 1.6)]]), g < 0 ? 0.3 : 0.14); }); }
  if (o.edge) r.line(path(side(g, L)), 1.1, o.edge);
  if (o.stitch) r.stitch([at(1.9, lw * 0.55), at(ty2(o) + 1.9, lw - 1.5), at(bottom * 0.45, lw * 0.62), at(bottom * 0.85, 1.6)].map(([x, y]) => [g * x, y] as Pt), o.stitch);
  if (Co) { r.cut(side(g, Co), top, 0.85, g * 24); if (!isFur(top)) r.clip(path(side(g, Co)), () => { r.shine(side(g, [[[r.n * 1.1, hi], [r.n * 1.14 + cw, hi + 1], at(-5, lw * 0.5 + cw * 0.6), at(-2.8, lw * 0.76)], [at(-5, lw * 0.3 + cw * 0.4), [r.n * 1.14 + cw * 0.5, hi + 2]]]), g < 0 ? 0.32 : 0.15); }); if (o.edge) r.line(path(side(g, Co)), 1.1, o.edge); }
};
const ty2 = (o: Lapel) => o.ty ?? (o.k === 'peak' ? -4.6 : 0.4);

/** A shirt-shaped collar: a leaf each side, `w` across and `h` down to its point. `up`: turned up against the weather. */
export const leaf = (m: Mat, o: { w?: number; h?: number; up?: number; stitch?: string; inside?: Mat; spread?: number } = {}) => (r: Rack, g: Side, R: Roll) => {
  const w = o.w ?? 11, h = o.h ?? 7, up = o.up ?? 0, x0 = Math.max(R.x(1), 1.2), n = r.n, sp = o.spread ?? 0;
  const s: Shape = [[[n * 1.02, -10.5 - up], [n * 1.2 + 2 + up * 0.5, -10.2 - up], [Math.min(n * 1.3 + w * 0.5, x0 + w * 0.9 + sp), -4.5 - up * 0.3], [x0 + w + sp, h - 2.5]], [[x0 + w * 0.72 + sp, h]], [[x0 + w * 0.3, h * 0.55], [x0, 1]], [[R.x(-4) * 0.98, -4]]];
  r.shade(side(g, s.map((q) => q.map(([x, y]) => [x + (g > 0 ? 1.5 : 0.6), y + 1.4] as Pt))), 0.34); r.cut(side(g, s), o.inside ?? m, 0.9, g * 20);
  if (!isFur(m)) r.clip(path(side(g, s)), () => { if (g < 0) r.shine(side(g, [[[n * 1.1, -10.5 - up], [n * 1.3 + w * 0.4, -4], [x0 + w + sp, h - 2]], [[x0 + w - 1.6 + sp, h - 2.4], [n * 1.2 + w * 0.3, -2.5], [n * 1.05, -8]]]), 0.3); else r.shade(side(g, [[[n * 1.3 + 2, -11 - up], [n * 1.3, -2], [x0 + w * 0.5, h + 1]], [[x0 + w + 9, h + 1]], [[x0 + w + 9, -11 - up]]]), 0.16); });
  if (o.stitch) r.stitch([[g * (n * 1.3 + w * 0.5 - 1.4), -3.6], [g * (x0 + w + sp - 1.6), h - 2.6], [g * (x0 + w * 0.7 + sp - 0.5), h - 1.5], [g * (x0 + w * 0.3), h * 0.55 - 1.2]], o.stitch);
};
/** A band that stands round the neck. `h`: how high; `gap`: open at the throat. */
export const stand = (m: Mat, o: { h?: number; gap?: number; rib?: string; wide?: number; trim?: string } = {}) => (r: Rack, g: Side, R: Roll) => {
  const h = o.h ?? 9, n = r.n, x = o.gap ?? Math.max(0, R.x(2)), q = o.wide ?? 0, worn = !r.still && x > 3, s: Shape = worn ? [[[n * 1.0, -10 - h * 0.6], [n * 1.4 + q * 0.8, -9.6 - h * 0.6], [n * 1.72 + q, -7], [x + 7 + q, 3.5]], [[x + 2, 8]], [[R.x(2), 2], [n * 1.06, -5], [n * 1.0, -10 - h * 0.6]]] : [[[n * 1.18 + q, -4 - h], [n * 0.7 + q * 0.5 + x * 0.3, -1.5 - h], [x, -0.4 - h * 0.92]], [[x * 0.9, 4.5]], [[n * 0.8, 2.6], [n * 1.5 + q, -2.6]]];
  r.cut(side(g, s), m, 0.9); r.clip(path(side(g, s)), () => { if (g > 0) r.shade(side(g, [[[n * 0.72, -12 - h], [n * 0.8, 6]], [[n * 2, 6]], [[n * 2, -12 - h]]]), 0.24); else r.shine(side(g, [[[n * 0.95, -4 - h], [n * 1.08, 1]], [[n * 0.8, 2]], [[n * 0.7, -3 - h]]]), 0.26); if ('puff' in m && r.lod) for (const t of worn ? [0.36, 0.68] : [0.4, 0.75]) r.line(worn ? [[g * n * 1.02, -11 + t * 12 - h * 0.3], [g * (n * 1.5 + q * 0.6), -12 + t * 17 - h * 0.3], [g * (n * 1.9 + q), -10 + t * 19]] : [[g * x, 4 - h * 1.3 * t], [g * (n * 0.9 + q), 1.6 - h * 1.3 * t], [g * (n * 1.6 + q), -3 - h * t]], 0.7, dark(base(m), 0.6));
    if (o.rib && r.lod && worn) for (let i = 0; i < 11; i++) r.line([[g * (n * 0.9 + i * 0.5), -12 + i * 1.9], [g * (n * 1.8 + q + 3), -14 + i * 2.1]], 0.4, o.rib, 0.8); else if (o.rib && r.lod) for (let i = 1; i < 9; i++) r.line([[g * i * n * 0.17 + g * x * 0.5, -14 - h], [g * i * n * 0.175 + g * x * 0.5, 6]], 0.4, o.rib, 0.8); });
  if (o.trim && worn) r.line([[g * n * 1.0, -10 - h * 0.6], [g * (n * 1.4 + q * 0.8), -9.6 - h * 0.6], [g * (n * 1.72 + q), -7], [g * (x + 7 + q), 3.5]], 1.1, o.trim); else if (o.trim) r.line([[g * (n * 1.18 + q), -4 - h], [g * (n * 0.7 + q * 0.5 + x * 0.3), -1.5 - h], [g * x, -0.4 - h * 0.92]], 1.1, o.trim);
};
/** Fur lying round the neck and down the fronts. `out`: how far it spreads. `up`: how high behind the ears. `down`: where it ends. */
export const ruff = (m: Mat, o: { out?: number; up?: number; down?: number; end?: number } = {}) => (r: Rack, g: Side, R: Roll) => {
  const out = o.out ?? 14, up = o.up ?? 4, y = Math.min(o.down ?? 30, r.still ? 200 : 36), n = r.n, e = o.end ?? 5, s: Shape = [[[n * 0.98, -9.5 - up], [n * 1.25 + out * 0.3, -10.4 - up], [n * 1.2 + out * 0.78, -5 - up * 0.5], [R.x(3) + out, 4], [R.x(y * 0.6) + out * 0.82, y * 0.6], [R.x(y) + e, y]], [[R.x(y) - 0.5, y + 1]], [[R.x(y * 0.5) - 0.6, y * 0.5], [R.x(-2) - 0.8, -3], [n * 0.98, -9.5 - up]]];
  r.shade(side(g, s.map((q) => q.map(([a, b]) => [a + (g > 0 ? 2.4 : 1.1), b + 2] as Pt))), 0.34); r.cut(side(g, s), m, 0.9);
  r.clip(path(side(g, s)), () => { if (g > 0) r.shade(side(g, [[[n * 1.2 + out * 0.5, -12 - up], [R.x(3) + out * 0.62, 4], [R.x(y * 0.6) + out * 0.5, y * 0.6], [R.x(y) + e * 0.5, y + 4]], [[R.x(0) + out * 2, y + 4]], [[R.x(0) + out * 2, -12 - up]]]), 0.2); else r.shine(side(g, [[[n * 1.2 + out * 0.3, -9 - up], [n * 1.15 + out * 0.72, -4 - up * 0.4], [R.x(4) + out * 0.9, 5]], [[R.x(4) + out * 0.68, 5], [n + out * 0.45, -3]]]), 0.22); });
};

// ---------------------------------------------------------------- what is sewn on

/** Buttons down the front: one column where the fronts cross, or two either side of it. */
export const buttons = (r: Rack, y0: number, dy: number, k: number, c: string, o: { x?: number; r?: number; two?: boolean; eyes?: boolean } = {}) => { for (let i = 0; i < k; i++) for (const g of o.two ? G2 : [1]) r.button((o.x ?? 0) * g, y0 + i * dy, o.r ?? 1.9, c, o.eyes); };
export const flaps = (r: Rack, m: Mat, y = 58, o: { x?: number; w?: number; h?: number; tilt?: number } = {}) => { if (r.still) for (const g of G2) r.pocket(g, o.x ?? 12, y, o.w ?? 13, o.h ?? 4.6, m, o.tilt ?? 0); };
/** A square of silk in the breast pocket. */
export const square = (r: Rack, c: string, x = 17, y = 17) => { if (!r.still) { x = r.w * 0.5; y = 11.5; } r.fill(flat([x - 3, y], [x - 2.3, y - 4], [x - 0.4, y - 2], [x + 1, y - 4.8], [x + 3.4, y]), c, 0.5); r.line([[x - 3.8, y + 0.3], [x + 4, y - 0.5]], 1); };
export const belt = (r: Rack, m: Mat, y = 46, o: { h?: number; buckle?: string; tie?: boolean; w?: number } = {}) => {
  if (!r.still) return; const h = o.h ?? 5, w = o.w ?? r.w * 0.76, s: Shape = [[[-w, y - 1], [0, y + 0.8], [w, y - 1]], [[w, y + h - 1], [0, y + h + 0.8], [-w, y + h - 1]]];
  r.shade(s.map((q) => q.map(([a, b]) => [a, b + 1.6] as Pt)), 0.3); r.cut(s, m, 0.8);
  if (o.tie) { r.cut([[[-1, y + 2], [5, y + 12], [4, y + 25]], [[9.5, y + 24], [9, y + 12], [4, y + 1]]], m, 0.7); r.cut([[[-2, y + 3], [-6, y + 12], [-10, y + 20]], [[-5, y + 22], [-1, y + 12], [3, y + 3]]], m, 0.7); r.cut([[[-4, y - 1.6], [0, y - 2.4], [4.4, y - 1.4]], [[4, y + h + 1.4], [0, y + h + 2], [-3.6, y + h + 1]]], m, 0.8); }
  else if (o.buckle) { const q = (k: number) => flat([-5 - k, y - 1 - k], [4 + k, y - 1 - k], [4 + k, y + h + 1.6 + k], [-5 - k, y + h + 1.6 + k]); r.line(path(q(0.2)), 2.1, C.ink); r.line(path(q(0.2)), 1.2, o.buckle); r.line([[-4.6, y + h / 2], [0, y + h / 2]], 1, o.buckle); }
};
/** A strap on the shoulder, buttoned at the neck end. */
export const epaulettes = (r: Rack, m: Mat, c: string = C.brass, o: { board?: boolean; fringe?: string } = {}) => {
  const { w } = r, y = r.still ? 1.6 : 0; for (const g of G2) {
    const h = o.board ? 3.3 : 2.2, s = side(g, [[[w * 0.42, -5.6 - h * 0.4 + y * 0.6], [w * 0.62, -3.4 - h * 0.5 + y * 0.7], [w * 0.88, 2.2 - h * 0.2 + y]], [[w * 0.84, 2.6 + h + y]], [[w * 0.6, h * 0.7 - 0.8 + y * 0.6], [w * 0.42, -4 + h * 0.8 + y * 0.6]]]);
    r.shade(s.map((q) => q.map(([a, b]) => [a + 0.6, b + 1.2] as Pt)), 0.35); r.cut(s, m, 0.8); if (g < 0) r.shine(side(g, [[[w * 0.45, -5.4 + y * 0.6], [w * 0.62, -3.4 + y * 0.6], [w * 0.84, 1.6 + y]], [[w * 0.62, -2.2 + y * 0.6], [w * 0.45, -4.2 + y * 0.6]]]), 0.3);
    r.button(g * w * 0.47, -3.7 + y * 0.6, 1.2, c, false);
    if (o.fringe) for (let i = 0; i < (r.hi ? 9 : 5); i++) { const t = i / (r.hi ? 8 : 4), x = w * (0.86 + 0.045 * (1 - t)), yy = 1.6 + y + t * 4.4; r.line([[g * x, yy - 1], [g * (x + 2.2), yy + 0.4], [g * (x + 2.9), yy + 5]], r.hi ? 1 : 1.6, i % 2 ? dark(o.fringe, 0.3) : o.fringe); }
  }
};
/** A cape on the shoulders, over the coat: `y` is where it ends. */
export const shoulderCape = (r: Rack, m: Mat, y = 30, o: { split?: number; edge?: string } = {}) => {
  const { n, w } = r, k = r.still ? 1.02 : 1.06; for (const g of G2) {
    const s = side(g, [[[n * 1.14, -9.8], [w * 0.5, -5.4], [w * 0.84, -0.4], [w * k, 8], [w * (k + 0.06), y * 0.66], [w * (k + 0.1), y - 3]], [[w * 0.8, y + 1.5], [w * 0.4, y + 2.6], [o.split ?? 2, y + 1]], [[n * 0.95, 2]]]);
    r.shade(s.map((q) => q.map(([a, b]) => [a, b + 2.2] as Pt)), 0.34); r.cut(s, m, 1, g * 10); r.clip(path(s), () => { if (g > 0) r.shade([[[w * 0.56, -8], [w * 0.64, 12], [w * 0.6, y + 4]], [[w * 1.4, y + 4]], [[w * 1.4, -8]]], 0.24); else r.shine(side(g, [[[n * 1.4, -9], [w * 0.5, -4.6], [w * 0.95, 5]], [[w * 0.86, 6], [w * 0.5, -2.2]]]), 0.26); for (const t of [0.5, 0.74]) r.line([[g * w * t, y * 0.35], [g * w * (t + 0.05), y * 0.7], [g * w * (t + 0.04), y + 3]], 0.6, undefined, 0.6); }); if (o.edge) r.line([[g * w * (k + 0.1), y - 3], [g * w * 0.8, y + 1.5], [g * w * 0.4, y + 2.6], [g * (o.split ?? 2), y + 1]], 1.2, o.edge);
  }
};
/** A hood lying on the shoulders, behind the head, with fur round the edge of it. */
export const hood = (m: Mat, lining: string, trim?: Mat, o: { out?: number; up?: number } = {}) => (r: Rack) => {
  const { n } = r, X = n * 1.5 + (o.out ?? 12), up = o.up ?? 9, s: Shape = [[[-X * 0.8, 4], [-X, -5], [-X * 0.88, -12 - up], [-X * 0.5, -18 - up], [0, -20 - up], [X * 0.5, -18 - up], [X * 0.88, -12 - up], [X, -5], [X * 0.8, 4]]];
  if (trim) r.cut([s[0].map(([x, y]) => [x * 1.1, y * 1.06 - 0.6] as Pt)], trim, 0.9); else r.cut(s, m, 1);
  const q = s[0].map(([x, y]) => [x * 0.78, y * 0.84 - 1] as Pt); r.fill([q], lining, 0.7); r.shade([q.map(([x, y]) => [x * 0.9 + 2, y * 0.94 + 2] as Pt)], 0.25);
  if (!trim) r.line(s[0].map(([x, y]) => [x * 0.9, y * 0.93] as Pt), 0.5);
};
export const turned = (r: Rack, g: Side, c: Cuff, m: Mat, h = 7, o = 1) => { r.shade(c.band(h + 1.4, o), 0.3); r.cut(c.band(h, o), m, 0.8); };
