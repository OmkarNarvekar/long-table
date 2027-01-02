// What the gun, tool and toy drawings share: a solid shape with the light on its upper left, and a few small parts that turn up everywhere.
import { box, C, curve, dark, oval, poly, type Cloth, type Pen, type Pt } from '../../../props/kit';

export const WOOD = '#8f4f2a', STEEL = '#46566a', NICKEL = '#c3cdd1', BLACK = '#33323a', TIN = '#b9c0bf', LEATHER = '#8a4b26';
/** A solid thing: its own colour, and one crescent of shadow down its right and its underside. `k` is how thick the shadow is. */
export function solid(p: Pen, d: string, c: string, k = 3, w = 1.5, t = 0.34) {
  if (!p.lod || !k) { p.fill(d, c, { line: w }); return; }
  p.fill(d, dark(c, t), { line: 0 });
  p.group({ clip: d }, () => p.group({ t: `translate(${-k} ${-k * 0.55})` }, () => p.fill(d, c, { line: 0 })));
  p.line(d, w);
}
/** The same cut from a cloth, or anything else with a pattern on it. */
export function clad(p: Pen, d: string, f: Cloth, at = 62, w = 1.5) { p.cloth(d, f, { line: 0 }); if (p.lod) p.group({ clip: d }, () => p.shade(box(at, -30, 160, 170), 0.2)); p.line(d, w); }
/** A streak of light. */
export const gleam = (p: Pen, pts: Pt[], w = 1.8, o = 0.6) => { if (p.lod) p.line(curve(pts), w, '#fff6dc', o); };
export const turn = (p: Pen, deg: number, fn: () => void, x = 50, y = 50, s = 1) => p.group({ t: `translate(${x} ${y}) rotate(${deg}) scale(${s}) translate(-50 -50)` }, fn);
export const at = (p: Pen, x: number, y: number, s: number, fn: () => void, deg = 0) => p.group({ t: `translate(${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}) rotate(${Math.round(deg * 10) / 10}) scale(${Math.round(s * 1000) / 1000})` }, fn);
export const ball = (p: Pen, x: number, y: number, r: number, c: string, w = 1.4) => { solid(p, oval(x, y, r, r), c, r * 0.3, w); if (p.lod && r > 2.4) p.shine(oval(x - r * 0.36, y - r * 0.4, r * 0.26, r * 0.2), 0.75); };
export function wheel(p: Pen, x: number, y: number, r: number, c: string, spokes = 8, tyre: string = C.coal, hub: string = C.brass) {
  p.fill(oval(x, y, r, r), tyre, { line: 1.4 }); p.fill(oval(x, y, r * 0.72, r * 0.72), c, { line: 0.9 });
  if (p.lod) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 + 0.2; p.line(poly([[x, y], [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7]], false), 0.8); }
  p.dot(x, y, r * 0.22, hub, 0.8);
}
/** A wheel with air to see through it. */
export function hoop(p: Pen, x: number, y: number, r: number, c: string, spokes = 12) {
  if (p.lod) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; p.line(poly([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]], false), 0.55, C.steel); }
  p.line(oval(x, y, r, r), 4.2); p.line(oval(x, y, r - 0.3, r - 0.3), 1.8, c); p.dot(x, y, 2, C.silver, 0.9);
}
export function star(x: number, y: number, r: number, n = 5, in_ = 0.44, turnBy = 0): string { return poly(Array.from({ length: n * 2 }, (_, i): Pt => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + turnBy, q = i % 2 ? r * in_ : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; })); }
/** A bow, as the shop ties it. */
export function bow(p: Pen, x: number, y: number, s: number, c: string) {
  for (const k of [-1, 1]) { solid(p, poly([[x, y], [x + k * 9 * s, y + 14 * s], [x + k * 13 * s, y + 9 * s]]), c, 1, 1.1); solid(p, curve([[x, y], [x + k * 8 * s, y - 8 * s], [x + k * 15 * s, y - 5 * s], [x + k * 13 * s, y + 5 * s]], true), c, 2 * s, 1.2); }
  solid(p, oval(x, y, 3 * s, 3.4 * s), c, 1, 1.2);
}
/** The engraver's shorthand for writing. */
export const lines = (p: Pen, x: number, y: number, w: number, n: number, gap: number, c: string = C.ink, lw = 0.7) => { if (p.lod) for (let i = 0; i < n; i++) p.line(`M${x} ${y + i * gap}H${x + w * (i === n - 1 ? 0.6 : i % 2 ? 0.92 : 1)}`, lw, c, 0.75); };
