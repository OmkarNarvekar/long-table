// Dresses: a neckline, sleeves, and a shape down to the floor. Where there's no cloth her own shoulders are drawn.
import { curve, dark, light, oval, poly, type Cloth, type Pen, type Prop, type Pt } from '../../../props/kit';
import { mi, outline, run, seam, shY, sides, tw, wear, type Fit } from './cut';

export type Neckline = 'v' | 'round' | 'boat' | 'square' | 'sweet' | 'off' | 'halter' | 'high' | 'one' | 'slip';
export type Arm = 'none' | 'cap' | 'short' | 'long' | 'puff' | 'leg' | 'bell' | 'flutter';
/** Waist and hip by the width of the shoulders, then the points of the skirt as [width, how far down]. */
export const SHAPE = {
  drop: { waist: 0.72, skirt: [[0.78, 72], [0.84, 96], [0.86, 116]] }, bias: { waist: 0.53, skirt: [[0.72, 74], [0.62, 106], [0.78, 130], [1.3, 152]] }, full: { waist: 0.5, skirt: [[1, 68], [1.5, 94], [1.72, 116]] },
  sheath: { waist: 0.56, skirt: [[0.76, 74], [0.72, 94], [0.62, 116]] }, mini: { waist: 0.72, skirt: [[0.84, 70], [1.04, 97]] }, column: { waist: 0.58, skirt: [[0.74, 76], [0.72, 112], [0.8, 150]] },
  knee: { waist: 0.56, skirt: [[0.8, 72], [0.95, 94], [1.1, 114]] }, ball: { waist: 0.49, skirt: [[1.15, 68], [1.66, 100], [1.95, 146]] }, short: { waist: 0.56, skirt: [[0.74, 72], [0.72, 92]] },
} as const satisfies Record<string, { waist: number; skirt: readonly (readonly [number, number])[] }>;
export interface Gown {
  c: Cloth; neck: Neckline; nw?: number; deep?: number; arm?: Arm; armC?: Cloth; shape: keyof typeof SHAPE; skirt?: Cloth; belt?: { c: string; w?: number; y?: number; buckle?: string }; folds?: number; strap?: number;
  /** Under the cloth (sheer sleeves, a yoke), and over it. Given the outline, to cut things to. */
  first?: (p: Pen, f: Fit, body: string) => void; last?: (p: Pen, f: Fit, body: string) => void; hem?: (p: Pen, f: Fit, y: number, w: number) => void; lining?: string;
}
/** Her shoulders and arms. */
export function bare(p: Pen, f: Fit) {
  if (f.full) return;
  const s = f.sh, sk = p.colour ? f.skin : 'var(--pt-paper)', R: Pt[] = [[f.neck * 1.12, -2.4], [s * 0.55, 2.6], [s * 0.88, 7], [s * 0.98, 15], [s * 0.98, 46]];
  const d = run([R], [[[0, 46]], true], [mi(R).reverse()], [[[-f.neck * 1.12, -2.4], [-f.neck * 0.8, 0.6], [0, 2], [f.neck * 0.8, 0.6], [f.neck * 1.12, -2.4]]]);
  p.fill(d, sk, { line: 0 });
  p.group({ clip: d }, () => { p.fill(run([[[s * 0.6, 0], [s * 0.72, 12], [s * 0.66, 46]]], [[[s + 6, 46], [s + 6, 0]], true]), p.colour ? f.skin2 : 'var(--pt-ink)', { line: 0, o: p.colour ? 0.55 : 0.18 }); p.shine(run([[[-s * 0.6, 4.4], [-s * 0.86, 8.6], [-s * 0.91, 18]]], [[[-s * 0.85, 18], [-s * 0.8, 10], [-s * 0.6, 6]]]), 0.3); });
  if (p.lod) for (const g of sides) { p.line(curve([[g * f.neck * 0.3, 4.2], [g * f.neck * 1.1, 2.6], [g * s * 0.56, 4.6]]), 0.45, p.colour ? f.skin2 : undefined, 0.9); p.line(curve([[g * s * 0.69, 19], [g * s * 0.71, 25], [g * s * 0.7, 46]]), 0.5, p.colour ? dark(f.skin2, 0.3) : undefined, 0.8); }
  for (const g of sides) p.line(curve(g < 0 ? mi(R) : R), 0.95);
}
/** The neckline from left to right, as runs of points; and how far out the cloth starts on the shoulder. */
function necklineOf(f: Fit, g: Gown): { q: Pt[]; straight: boolean; out: number; free: boolean } {
  const s = f.sh, z = f.full ? 1.15 : 1, nw = (g.nw ?? 0.36) * s, d = (g.deep ?? 12) * z, y = shY(f, nw);
  switch (g.neck) {
    case 'v': return { q: [[-nw, y], [0, d], [nw, y]], straight: true, out: nw, free: false };
    case 'square': return { q: [[-nw, y], [-nw * 0.94, d], [nw * 0.94, d], [nw, y]], straight: true, out: nw, free: false };
    case 'boat': return { q: [[-nw, y], [-nw * 0.5, d * 0.85], [0, d], [nw * 0.5, d * 0.85], [nw, y]], straight: false, out: nw, free: false };
    case 'sweet': return { q: [[-s * 0.68, 13], [-s * 0.52, 9.5], [-s * 0.3, 8.8], [-s * 0.1, 11.4], [0, d], [s * 0.1, 11.4], [s * 0.3, 8.8], [s * 0.52, 9.5], [s * 0.68, 13]], straight: false, out: s * 0.68, free: true };
    case 'slip': return { q: [[-s * 0.64, 15], [-s * 0.36, 7.5], [-s * 0.18, d * 0.92], [0, d], [s * 0.18, d * 0.92], [s * 0.36, 7.5], [s * 0.64, 15]], straight: false, out: s * 0.64, free: true };
    case 'off': return { q: [[-s * 0.97, 9], [-s * 0.6, 10], [0, d], [s * 0.6, 10], [s * 0.97, 9]], straight: false, out: s * 0.97, free: true };
    case 'halter': return { q: [[-tw(f) * 0.96, -4.6], [0, d], [tw(f) * 0.96, -4.6]], straight: true, out: tw(f) * 0.96, free: false };
    case 'one': return { q: [[-s * 0.66, 14], [-s * 0.3, 12.5], [0, 9], [nw, y]], straight: false, out: nw, free: false };
    case 'high': return { q: [[-tw(f), -5], [0, -2.5], [tw(f), -5]], straight: false, out: tw(f), free: false };
    default: return { q: [[-nw, y], [-nw * 0.78, d * 0.62], [-nw * 0.34, d * 0.96], [0, d], [nw * 0.34, d * 0.96], [nw * 0.78, d * 0.62], [nw, y]], straight: false, out: nw, free: false };
  }
}
const covers = (a: Arm) => a !== 'none' && a !== 'cap' && a !== 'flutter';
export function gown(p: Pen, f: Fit, g: Gown) {
  const s = f.sh, k = f.k, c = g.c, arm = g.arm ?? 'none', N = necklineOf(f, g), sm = seam(c.c), sh = SHAPE[g.shape];
  const out = (x: number): Pt => [x, shY(f, x)];
  if (!f.lift) bare(p, f);
  // down the side, from the top edge of the cloth
  const lower: Pt[] = f.full ? [[s * 0.72, 24], [s * 0.72, 32], [s * sh.waist, 54], ...sh.skirt.map(([w, y]): Pt => [w * s, y])] : covers(arm) ? [] : [[s * 0.7, 24], [s * 0.72, 46]];
  const side = (q: number, one = false): Pt[] => {
    if (N.free || one) return f.full ? [[q, g.neck === 'off' ? 12 : 15], ...lower.slice(g.neck === 'off' ? 0 : 1)] : g.neck === 'off' ? [[q, 9], [s, 17], [s + 0.6, 46]] : [[q, 15], ...lower];
    if (covers(arm) && !f.full) return [out(q), ...(s * 0.55 > q + 2 ? [out(s * 0.55)] : []), [s * 0.9, 6.2], [s, 15], [s + 1, 46]];
    if (g.neck === 'halter') return [[tw(f) + 2.6, -3.6], [s * 0.4, 7], [s * 0.64, 18], ...lower];
    const e = covers(arm) ? s * 0.84 : Math.min(s * 0.84, q + (g.strap ?? 0.16) * s);
    return [out(e), [Math.max(e * 0.96, s * 0.52), 13], ...(f.full ? [[s * 0.69, 20] as Pt] : [[s * 0.64, 19] as Pt]), ...lower];
  };
  const R = side(N.out), L = g.neck === 'one' ? side(s * 0.66, true) : R, e = lower[lower.length - 1], hw = f.full ? e[0] : 0, hy = f.full ? e[1] : 46;
  const hem: Pt[] = f.full ? [[hw * 0.6, hy + 4], [hw * 0.2, hy + 2.6], [-hw * 0.2, hy + 4.4], [-hw * 0.6, hy + 3]] : [[0, 46]];
  const body = run([R], [hem], [mi(L).reverse()], [N.q, N.straight]);
  if (f.full) { // the back of it, seen through the neck
    if (!N.free && g.neck !== 'high') p.fill(run([[[-N.out, N.q[0][1]], [0, N.q[0][1] + 2], [N.out, shY(f, N.out)]]], [[[0, Math.max(g.deep ?? 12, 10) * 1.3]], true]), g.lining ?? dark(c.c, 0.42), { line: 0.8 * k });
    if (N.free && g.neck !== 'off') p.fill(run([[[-s * 0.64, 15], [0, 12.5], [s * 0.64, 15]]], [[[0, 24]], true]), g.lining ?? dark(c.c, 0.42), { line: 0.8 * k });
    sleeves(p, f, arm, g.armC ?? c);
  }
  g.first?.(p, f, body);
  p.cloth(body, c, { line: 0 });
  if (g.skirt && f.full) p.group({ clip: body }, () => p.cloth(poly([[-s * 2, 54], [s * 2, 54], [s * 2, 180], [-s * 2, 180]]), g.skirt!, { line: 0 }));
  p.group({ clip: body }, () => {
    if (f.full) {
      p.shade(run([[[s * 0.34, -4], [s * 0.42, 30], [s * 0.2, 54], [hw * 0.5, hy + 8]]], [[[s * 2.2, hy + 8], [s * 2.2, -4]], true]), 0.22);
      p.shine(run([[[-s * 0.55, 26], [-s * sh.waist * 0.8, 54], [-hw * 0.78, hy]]], [[[-hw * 0.62, hy], [-s * sh.waist * 0.6, 54], [-s * 0.45, 26]]]), 0.16);
      const n = g.folds ?? 3; if (p.lod) for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; p.line(curve([[u * s * sh.waist * 0.78, 60 + Math.abs(u) * 5], [u * (s * sh.waist * 0.5 + hw * 0.34), (60 + hy) / 2], [u * hw * 0.8, hy + 3]]), 0.6 * k, sm, 0.75); }
    } else {
      p.shade(run([[[s * 0.4, -6], [s * 0.5, 10], [s * 0.42, 22], [s * 0.5, 46]]], [[[s + 9, 46], [s + 9, -6]], true]), 0.2);
      if (covers(arm)) p.shine(run([[[-s * 0.55, 3.6], [-s * 0.84, 7.6], [-s * 0.94, 16], [-s * 0.94, 30]]], [[[-s * 0.88, 30], [-s * 0.87, 16], [-s * 0.78, 9.6], [-s * 0.55, 5.4]]]), 0.22);
      if (p.lod) for (const h of sides) { if (covers(arm)) p.line(curve([[h * s * 0.77, 4.8], [h * s * 0.69, 12], [h * s * 0.71, 22], [h * s * 0.76, 32]]), 0.5 * k, sm, 0.9); p.line(curve([[h * s * 0.64, 20], [h * s * 0.5, 23.5], [h * s * 0.3, 24.4]]), 0.45 * k, sm, 0.55); }
    }
  });
  if (g.belt && f.full) { const y = g.belt.y ?? 54, w = g.belt.w ?? 3, x = (y > 60 ? 0.78 : sh.waist + 0.02) * s; p.fill(poly([[-x, y - w], [x, y - w], [x, y + w], [-x, y + w]]), g.belt.c, { line: 0.8 * k }); p.shade(poly([[s * 0.24, y - w], [x, y - w], [x, y + w], [s * 0.24, y + w]]), 0.2); if (g.belt.buckle) { p.fill(poly([[-3.4, y - w - 0.8], [3.4, y - w - 0.8], [3.4, y + w + 0.8], [-3.4, y + w + 0.8]]), g.belt.buckle, { line: 0.6 * k }); p.fill(poly([[-1.5, y - w + 1], [1.5, y - w + 1], [1.5, y + w - 1], [-1.5, y + w - 1]]), g.belt.c, { line: 0.3 * k }); } }
  if (!f.full) cuffsOn(p, f, arm, g.armC ?? c);
  g.last?.(p, f, body);
  p.line(N.straight ? poly(N.q, false) : curve(N.q), 0.85 * k);
  if (f.full) p.line(body, 1.1 * k); else for (const h of sides) p.line(curve(h < 0 ? mi(L) : R), 1);
  if (f.full) g.hem?.(p, f, hy, hw);
}
function sleeves(p: Pen, f: Fit, arm: Arm, c: Cloth) {
  const s = f.sh, k = f.k, sm = seam(c.c); if (arm === 'none') return;
  const q: Record<Exclude<Arm, 'none'>, [Pt[], Pt[]]> = {
    cap: [[[s * 0.72, 3], [s * 0.98, 7], [s * 1.08, 15]], [[s * 0.92, 18], [s * 0.7, 17]]], short: [[[s * 0.76, 3.6], [s * 0.98, 7.5], [s * 1.08, 18], [s * 1.14, 32]], [[s * 0.84, 35], [s * 0.7, 21]]],
    long: [[[s * 0.76, 3.6], [s * 0.97, 7.5], [s * 1.06, 22], [s * 1.14, 48], [s * 1.16, 76]], [[s * 0.9, 77], [s * 0.86, 48], [s * 0.7, 21]]], puff: [[[s * 0.66, 2], [s * 0.92, -2], [s * 1.28, 6], [s * 1.34, 20], [s * 1.1, 29]], [[s * 0.84, 30], [s * 0.7, 21]]],
    leg: [[[s * 0.66, 2], [s * 0.96, -4], [s * 1.4, 6], [s * 1.38, 28], [s * 1.16, 46], [s * 1.14, 74]], [[s * 0.94, 75], [s * 0.9, 46], [s * 0.7, 21]]], bell: [[[s * 0.76, 3.6], [s * 0.98, 7.5], [s * 1.12, 28], [s * 1.36, 56], [s * 1.62, 74]], [[s * 1.1, 82], [s * 0.86, 50], [s * 0.7, 21]]],
    flutter: [[[s * 0.6, 2], [s * 1, 5], [s * 1.3, 18], [s * 1.36, 26]], [[s * 1.1, 24], [s * 0.96, 29], [s * 0.8, 23], [s * 0.6, 16]]],
  };
  for (const g of sides) {
    const [a, b] = q[arm], d = run([g < 0 ? mi(a) : a], [g < 0 ? mi(b) : b]); p.cloth(d, c, { line: 1.1 * k, angle: -g * 6 });
    p.group({ clip: d }, () => p.shade(g > 0 ? poly([[s * 1.04, -6], [s * 2, -6], [s * 2, 90], [s * 1.06, 90]]) : poly([[-s * 0.7, 14], [-s * 0.94, 20], [-s * 0.96, 90], [-s * 0.6, 90]]), 0.22));
    if (p.lod && (arm === 'puff' || arm === 'leg' || arm === 'flutter')) for (let i = 0; i < 3; i++) p.line(curve([[g * s * (0.8 + i * 0.07), 2 - i * 0.6], [g * s * (0.94 + i * 0.1), 10], [g * s * (0.98 + i * 0.1), 18]]), 0.5 * k, sm, 0.8);
  }
}
/** The sleeves that don't just go down the arm. */
function cuffsOn(p: Pen, f: Fit, arm: Arm, c: Cloth) {
  const s = f.sh, sm = seam(c.c); if (arm !== 'cap' && arm !== 'flutter' && arm !== 'puff' && arm !== 'leg') return;
  for (const g of sides) {
    const q: Pt[] = arm === 'cap' ? [[s * 0.6, 2.8], [s * 0.88, 5.8], [s * 1.02, 12], [s * 1.02, 16.5], [s * 0.86, 17.4], [s * 0.64, 18]] : arm === 'flutter' ? [[s * 0.5, 2], [s * 0.9, 5], [s * 1.1, 14], [s * 1.12, 22], [s * 0.96, 20.4], [s * 0.84, 24], [s * 0.72, 20], [s * 0.6, 17]] : [[s * 0.64, 3], [s * 0.82, -1.2], [s * 1.08, 3], [s * 1.2, 14], [s * 1.14, 27], [s * 0.9, 30], [s * 0.7, 20]];
    const d = curve(g < 0 ? mi(q) : q, true); p.cloth(d, c, { line: 0.95, angle: -g * 6 }); p.group({ clip: d }, () => { if (g > 0) p.shade(poly([[s * 0.86, -4], [s * 1.5, -4], [s * 1.5, 40], [s * 0.9, 40]]), 0.22); else p.shine(curve([[-s * 0.84, 2], [-s * 1.04, 6], [-s * 1.1, 14], [-s * 0.98, 10]], true), 0.25); });
    if (p.lod && arm !== 'cap') for (let i = 0; i < 4; i++) p.line(curve([[g * s * (0.69 + i * 0.05), 3.4 - i * 0.3], [g * s * (0.76 + i * 0.07), 9], [g * s * (0.78 + i * 0.08), 15]]), 0.45, sm, 0.8);
  }
}
/** Thin straps over the shoulders to whatever holds the front up. */
export const straps = (p: Pen, f: Fit, c: string, w = 1.3, x = 0.36, y = 8) => { for (const g of sides) { const a: Pt[] = [[g * f.sh * (x + 0.04), shY(f, f.sh * (x + 0.04)) - 0.4 + (f.lift ?? 0)], [g * f.sh * x, y]]; p.line(poly(a, false), (w + 0.9) * f.k); p.line(poly(a, false), w * f.k, c); } };
/** Little round things along a run of points. */
export const along = (p: Pen, q: Pt[], n: number, r: number, c: string, line = 0.3) => { for (let i = 0; i < n; i++) { const u = (i / Math.max(1, n - 1)) * (q.length - 1), j = Math.min(q.length - 2, Math.floor(u)), t = u - j; p.dot(q[j][0] + (q[j + 1][0] - q[j][0]) * t, q[j][1] + (q[j + 1][1] - q[j][1]) * t, r, c, line); } };
/** A flower of cloth. */
export function bloom(p: Pen, f: Fit, x: number, y: number, r: number, c: string) { const k = f.k; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.4; p.fill(oval(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.58, r * 0.58), i < 2 ? dark(c, 0.15) : c, { line: 0.5 * k }); } p.fill(oval(x, y, r * 0.42, r * 0.42), light(c, 0.25), { line: 0.4 * k }); p.line(curve([[x - r * 0.2, y], [x, y - r * 0.2], [x + r * 0.2, y + r * 0.1]]), 0.35 * k); }
/** A bow, with its ends hanging. */
export function bow(p: Pen, f: Fit, x: number, y: number, r: number, c: Cloth, tails = 1) {
  const k = f.k; if (tails) for (const g of sides) p.cloth(poly([[x + g * 0.4, y], [x + g * r * 0.75, y + r * 1.5 * tails], [x + g * r * 0.3, y + r * 1.85 * tails], [x - g * r * 0.1, y + r * 0.6]]), c, { line: 0.6 * k });
  for (const g of sides) { p.cloth(curve([[x, y - r * 0.12], [x + g * r * 0.6, y - r * 0.62], [x + g * r * 1.15, y - r * 0.5], [x + g * r * 1.1, y + r * 0.3], [x + g * r * 0.6, y + r * 0.42], [x, y + r * 0.14]], true), c, { line: 0.7 * k }); if (p.lod) p.line(curve([[x + g * r * 0.24, y], [x + g * r * 0.7, y - r * 0.16]]), 0.4 * k, seam(c.c)); }
  p.shade(curve([[x, y], [x + r * 0.6, y + r * 0.1], [x + r * 1.1, y], [x + r * 1.1, y + r * 0.3], [x + r * 0.6, y + r * 0.42]], true), 0.22); p.cloth(oval(x, y, r * 0.25, r * 0.3), c, { line: 0.6 * k });
}
const OPEN: Partial<Record<Neckline, NonNullable<Prop['open']>['kind']>> = { v: 'v', round: 'round', boat: 'boat', square: 'square', sweet: 'boat', slip: 'v', off: 'boat', halter: 'v', one: 'boat' };
export const dress = (g: Gown, x: { k?: number; dx?: number } = {}): Prop => { const k = OPEN[g.neck], tall = SHAPE[g.shape].skirt.at(-1)![1]; const up = g.neck === 'slip' ? 4.5 : g.neck === 'sweet' ? 3.6 : g.neck === 'off' ? 2.6 : 0;
  return wear((p, f) => { if (up && !f.full) { bare(p, f); p.group({ t: `translate(0 ${-up})` }, () => gown(p, { ...f, lift: up }, g)); } else gown(p, f, g); }, { fem: true, tall: tall + 4, top: g.neck === 'halter' || g.neck === 'high' ? 8 : 5, k: x.k, dx: x.dx, open: k ? { kind: k, w: 15, deep: (g.deep ?? 12) + 2 } : undefined }); };
export { outline };
