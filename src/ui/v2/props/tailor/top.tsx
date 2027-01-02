// Shirts, knitted things, track suits, tunics: whatever is worn without a jacket over it.
import { C, curve, dark, light, oval, poly, type Cloth, type Pen, type Prop, type Pt } from '../../../props/kit';
import { arms, collar, flank, inside, mi, outline, relief, rollneck, run, seam, sides, tw, wear, type Collar, type Draw, type Fit, type Sleeve } from './cut';

export interface Top {
  c: Cloth; neck: Collar | 'roll' | 'hood' | 'crew' | 'stand' | 'polo' | 'vest'; nc?: Cloth; throat?: number; sleeve?: Sleeve; arm?: Cloth;
  /** What runs down the front: buttons, a zip, or a strip of another colour. */
  front?: 'buttons' | 'zip' | 'none'; btn?: string; n?: number; hem?: 'rib' | 'tail' | 'flat'; hemC?: string; long?: number; waist?: number; wide?: number;
  first?: (p: Pen, f: Fit, body: string) => void; last?: (p: Pen, f: Fit, body: string) => void; under?: Draw;
  /** At the throat, over the collar. */
  tie?: Draw;
}
export function top(p: Pen, f: Fit, t: Top) {
  const k = f.k, s = f.sh, a = tw(f), bottom = t.long ?? 84, th = (t.throat ?? 0) * (f.full ? 1.25 : 1), cc = t.nc ?? t.c, sm = seam(t.c.c);
  const shut = t.neck === 'roll' || t.neck === 'stand' || t.neck === 'band' || (!t.throat && t.neck !== 'crew' && t.neck !== 'vest');
  if (f.full) { arms(p, f, t.arm ?? t.c, t.sleeve); if (!shut || t.neck === 'stand') inside(p, f, dark(cc.c, 0.42), t.neck === 'vest' ? 26 : Math.max(8, th)); }
  t.under?.(p, f);
  const R = flank(f, { waist: t.waist ?? (f.fem ? 0.7 : 0.77), hem: t.wide ?? 0.8, long: bottom });
  const hem: Pt[] = f.full ? (t.hem === 'tail' ? [[s * 0.66, bottom + 2], [s * 0.3, bottom + 7], [0, bottom + 7]] : [[s * 0.4, bottom + 1.6], [0, bottom + 2]]) : [[0, 46]];
  const N: Pt[] = t.neck === 'crew' ? [[-a, -4.4], [-a * 0.7, 0], [0, 3], [a * 0.7, 0], [a, -4.4]] : [[-a, -4.6], [0, shut ? -1 : th], [a, -4.6]];
  const body = run([R], [hem], [mi(hem).reverse()], [mi(R).reverse()], [N, t.neck !== 'crew']);
  p.cloth(body, t.c, { line: 0 });
  t.first?.(p, f, body);
  relief(p, f, body, t.c.c, { o: 0.19 });
  const e = f.full ? bottom + 2 : 46;
  if (t.front === 'buttons') { p.line(poly([[-1.9, th + 1], [-1.9, e]], false), 0.45 * k, sm, 0.8); p.line(poly([[1.9, th], [1.9, e]], false), 0.45 * k, sm, 0.8); if (p.lod) for (let y = th + 4, i = 0; y < e - 4 && i < (t.n ?? 9); y += f.full ? 12 : 8, i++) p.dot(0, y, f.full ? 1.3 : 0.85, t.btn ?? C.white, 0.35 * k); }
  if (t.front === 'zip') { const z = th > 0 ? th : -3; p.line(poly([[0, z], [0, e]], false), 1.9 * k, dark(t.c.c, 0.4)); p.line(poly([[0, z], [0, e]], false), 0.9 * k, C.silver); if (p.lod) { p.fill(poly([[-1, z + 0.5], [1, z + 0.5], [0.8, z + 4.6], [-0.8, z + 4.6]]), C.gold, { line: 0.4 * k }); } }
  if (f.full && t.hem === 'rib') { const w = (t.wide ?? 0.8) * s, d = poly([[-w, bottom - 7], [w, bottom - 7], [w * 0.97, bottom + 2], [-w * 0.97, bottom + 2]]); p.fill(d, t.hemC ?? dark(t.c.c, 0.16), { line: 0.8 * k }); if (p.lod) for (let i = -9; i <= 9; i++) p.line(poly([[i * w * 0.103, bottom - 6], [i * w * 0.101, bottom + 1]], false), 0.45 * k, seam(t.hemC ?? t.c.c), 0.7); for (const g of sides) p.fill(t.sleeve === 'short' ? poly([[g * (s - 6.6), 31.6], [g * (s + 8.4), 30], [g * (s + 9), 34.4], [g * (s - 6), 36.4]]) : poly([[g * (s - 5), 77.6], [g * (s + 9.4), 76], [g * (s + 9), 84.4], [g * (s - 4.4), 86]]), t.hemC ?? dark(t.c.c, 0.16), { line: 0.8 * k }); }
  t.last?.(p, f, body);
  neckOf(p, f, t, cc, th);
  if (!f.tied) t.tie?.(p, f);
  outline(p, f, R, f.full ? hem : undefined);
}
function neckOf(p: Pen, f: Fit, t: Top, c: Cloth, th: number) {
  const a = tw(f), k = f.k, sm = seam(c.c);
  if (t.neck === 'roll') rollneck(p, f, c);
  else if (t.neck === 'crew') { const d = run([[[-a - 0.6, -5], [-a * 0.72, -0.4], [0, 2.6], [a * 0.72, -0.4], [a + 0.6, -5]]], [[[a + 2.8, -3.4], [a * 0.95, 2.4], [0, 6], [-a * 0.95, 2.4], [-a - 2.8, -3.4]]]); p.cloth(d, c, { line: 0.7 * k }); if (p.lod > 1) for (let i = -5; i <= 5; i++) p.line(poly([[i * a * 0.16, 2.8 - i * i * 0.16], [i * a * 0.19, 5.4 - i * i * 0.17]], false), 0.35 * k, sm, 0.7); }
  else if (t.neck === 'vest') { /* only straps */ }
  else if (t.neck === 'stand') { const o = th; for (const g of sides) { const q: Pt[] = o ? [[a + 0.4, -6.8], [a * 0.72, -3], [1.2, o], [4.4, o + 1], [a + 3, 2], [a + 3.2, -3]] : [[a + 0.6, -7.4], [0, -5.2], [0, 1.4], [a + 2, 2.4]]; p.cloth(poly(g < 0 ? mi(q) : q), c, { line: 0.75 * k }); if (g > 0) p.shade(poly(q), 0.16); } }
  else if (t.neck === 'hood') {
    const d = run([[[-a - 0.4, -5.6], [-a * 0.6, 1], [0, 4.6], [a * 0.6, 1], [a + 0.4, -5.6]]], [[[a + 5.5, -6], [a + 7.6, 1], [a + 2, 7.4], [0, 9.6], [-a - 2, 7.4], [-a - 7.6, 1], [-a - 5.5, -6]]]);
    p.shade(run([[[-a - 7, 2], [0, 11], [a + 9, 3]]], [[[a + 4, 10], [0, 13], [-a - 2, 9]]]), 0.25); p.cloth(d, c, { line: 0.8 * k }); p.group({ clip: d }, () => p.shade(poly([[a * 0.4, -8], [a + 12, -8], [a + 12, 14], [a * 0.2, 14]]), 0.2));
    if (p.lod) for (const g of sides) { p.line(curve([[g * (a + 3.6), -4], [g * (a + 3.4), 1.6], [g * a * 0.6, 5.6]]), 0.45 * k, sm); p.line(curve([[g * 2.6, 6.4], [g * 3, 13], [g * 2.4, 19 + (g > 0 ? 2 : 0)]]), 1.1 * k, C.cream); p.dot(g * 2.6, 6.2, 0.8, C.silver, 0.3); }
  } else collar(p, f, c, t.neck === 'polo' ? 'open' : t.neck, th);
}
export const shirt = (t: Top, x: { fem?: boolean; tall?: number; pad?: number; k?: number } = {}): Prop => wear((p, f) => top(p, f, t), { tall: Math.max(t.sleeve === 'short' ? 78 : 90, (t.long ?? 84) + (t.hem === 'tail' ? 8 : 3)), ...x, open: t.throat || t.neck === 'crew' || t.neck === 'vest' ? { kind: t.neck === 'crew' || t.neck === 'vest' ? 'round' : 'v', deep: (t.throat ?? 2) + 1 } : undefined });

/** Gold cord across a chest, from a knot at each end. */
export function frogs(p: Pen, f: Fit, c: string, n: number, y0: number, step: number, w0: number, w1: number) {
  const k = f.k; for (let i = 0; i < n; i++) { const y = y0 + i * step, w = w0 + ((w1 - w0) * i) / Math.max(1, n - 1); for (const g of sides) { const d = curve([[0, y], [g * w * 0.5, y - 0.9], [g * w, y - 1.6]]); p.line(d, 2.3 * k); p.line(d, 1.4 * k, c); p.fill(curve([[g * w, y - 1.6], [g * (w + 2), y - 4], [g * (w + 4), y - 1.8], [g * (w + 2), y + 0.6]], true), c, { line: 0.5 * k }); if (p.lod > 1) p.dot(g * (w + 2), y - 1.7, 0.7, dark(c, 0.5)); } p.dot(0, y, f.full ? 1.9 : 1.3, light(c, 0.2), 0.45 * k); }
}
/** A shoulder board with a fringe. */
export function epaulette(p: Pen, f: Fit, c: string) { const s = f.sh, k = f.k; for (const g of sides) { const q: Pt[] = [[s * 0.5, 0.6], [s * 0.9, 4.2], [s * 1.02, 8], [s * 0.86, 9.4], [s * 0.5, 5]]; if (p.lod) for (let i = 0; i < 6; i++) p.line(poly([[g * s * (0.86 + i * 0.03), 9.4 - i * 0.3], [g * s * (0.88 + i * 0.034), 15 - i * 0.2]], false), 1.1 * k, i % 2 ? c : dark(c, 0.3)); p.fill(poly(g < 0 ? mi(q) : q), c, { line: 0.8 * k }); if (p.lod) { p.line(poly([[g * s * 0.56, 3.4], [g * s * 0.86, 6.6]], false), 0.6 * k, dark(c, 0.45)); p.dot(g * s * 0.57, 3, 0.9, light(c, 0.3), 0.3); } } }
export { oval };
