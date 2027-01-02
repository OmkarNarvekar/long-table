// The cutting table: how a jacket, its lapels, a shirt, a collar and a tie are made. Everything is drawn round the collar button, which is
// at (0, 0): x to the right of the picture, y down. On somebody only the chest is seen (`full` is false). By itself the whole garment is.
import { C, curve, dark, light, luma, n2, oval, poly, type Body, type Cloth, type Pen, type Prop, type Pt } from '../../../props/kit';

export interface Fit { neck: number; sh: number; full: boolean; fem: boolean; k: number; tied: boolean; coated: boolean; skin: string; skin2: string; /** How far everything has been moved up, to be seen. */ lift?: number }
export type Draw = (p: Pen, f: Fit) => void;
export const mi = (q: Pt[]): Pt[] => q.map(([x, y]) => [-x, y]);
export const sides = [-1, 1] as const;
/** One outline out of several runs of points, each smooth or straight. */
export const run = (...seg: [Pt[], boolean?][]) => seg.map(([q, straight], i) => { const d = straight ? poly(q, false) : curve(q); return i ? `L${d.slice(1)}` : d; }).join('') + 'Z';
export const seam = (c: string) => (luma(c) < 0.28 ? light(c, 0.34) : dark(c, 0.5));
/** Half the neck, in a collar. */
export const tw = (f: Fit) => f.neck * 1.05;
/** How high the shoulder is, so far out. */
export const shY = (f: Fit, x: number) => { const a = f.neck * 1.1, b = f.sh * 0.55, c = f.sh * 0.9; return x < a ? -4 : x < b ? -4 + ((x - a) / (b - a)) * 6.4 : 2.4 + ((x - b) / (c - b)) * 4; };

/** A wearing, and a shop window, from one way of drawing. `tall` is how far down the whole thing goes. */
export function wear(draw: Draw, x: { tall?: number; fem?: boolean; pad?: number; open?: Prop['open']; k?: number; top?: number; dx?: number } = {}): Prop {
  const top = x.top ?? 9, s = Math.min(1, 92 / ((x.tall ?? 92) + top)) * (x.k ?? 1);
  return {
    still(p) { p.group({ t: `translate(${50 + (x.dx ?? 0)} ${n2(4 + top * s)}) scale(${n2(s)})` }, () => draw(p, { neck: x.fem ? 8.6 : 10, sh: (x.fem ? 33 : 38) + (x.pad ?? 0), full: true, fem: !!x.fem, k: Math.min(1.9, 1.15 / s), tied: false, coated: false, skin: C.cream, skin2: C.ash })); },
    on: { clothes(p, b) { p.group({ t: `translate(${n2(b.cx)} ${n2(b.nb)})` }, () => draw(p, fitOf(b, x.pad ?? 0))); } },
    ...(x.open ? { open: x.open } : {}),
  };
}
const fitOf = (b: Body, pad: number): Fit => ({ neck: b.neck, sh: b.sh + pad * 0.6, full: false, fem: !b.male, k: 1, tied: b.tied, coated: b.coated, skin: b.skin, skin2: b.skin2 });

// ---------------------------------------------------------------- bodies

/** The right side of whatever covers the shoulders, from the neck down. */
export const flank = (f: Fit, x: { waist?: number; hem?: number; long?: number } = {}): Pt[] => f.full
  ? [[f.neck * 1.1, -4], [f.sh * 0.55, 1.4], [f.sh * 0.87, 5], [f.sh * 0.78, 24], [f.sh * (x.waist ?? (f.fem ? 0.58 : 0.69)), 50], [f.sh * (x.hem ?? 0.84), x.long ?? 89]]
  : [[f.neck * 1.1, -4], [f.sh * 0.55, 2], [f.sh * 0.9, 6.2], [f.sh, 15], [f.sh + 1, 46]];
export type Sleeve = 'long' | 'short' | 'pushed' | 'wide';
export function sleeve(f: Fit, g: number, kind: Sleeve = 'long'): string {
  const s = f.sh, y = kind === 'short' ? 34 : kind === 'pushed' ? 58 : 84, w = kind === 'wide' ? 7 : kind === 'short' ? 3 : 0;
  const t = (y - 20) / 64, ox = s + 3.5 + 6 * t + w, ix = s - 5.5 + 1 * t - w * 0.6;
  const q: Pt[] = [[s * 0.8, 4], [s * 0.97, 7.5], [s + 3.5, 20], [(s + 3.5 + ox) / 2 + 1.5, (20 + y) / 2], [ox, y]], r: Pt[] = [[ix, y + 1.6], [s - 6.5, (26 + y) / 2], [s * 0.76, 24], [s * 0.72, 10]];
  return run([g < 0 ? mi(q) : q], [g < 0 ? mi(r) : r]);
}
/** The light comes from the upper left: a shadow down the right, a light along the left shoulder, and the seams of the sleeves. */
export function relief(p: Pen, f: Fit, body: string, c: string, x: { arms?: boolean; o?: number } = {}) {
  const s = f.sh, k = f.k, sm = seam(c);
  p.group({ clip: body }, () => {
    p.shade(f.full ? run([[[s * 0.5, -4], [s * 0.52, 20], [s * 0.4, 50], [s * 0.56, 100]]], [[[s * 1.3, 100], [s * 1.3, -4]], true]) : run([[[s * 0.5, -6], [s * 0.62, 8], [s * 0.56, 20], [s * 0.66, 46]]], [[[s + 9, 46], [s + 9, -6]], true]), x.o ?? 0.2);
    if (p.lod && !f.full) p.shine(run([[[-s * 0.5, 3.2], [-s * 0.84, 7.4], [-s * 0.94, 16], [-s * 0.93, 30]]], [[[-s * 0.89, 30], [-s * 0.87, 16], [-s * 0.78, 9.4], [-s * 0.5, 4.8]]]), 0.2);
  });
  if (!p.lod) return;
  if (!f.full && x.arms !== false) for (const g of sides) { p.line(curve([[g * s * 0.76, 4.8], [g * s * 0.7, 12], [g * s * 0.73, 22], [g * s * 0.8, 32]]), 0.5 * k, sm, 0.9); if (p.lod > 1) p.line(curve([[g * s * 0.71, 18], [g * s * 0.62, 20], [g * s * 0.55, 24]]), 0.4 * k, sm, 0.6); }
  if (f.full) for (const g of sides) p.line(curve([[g * s * 0.77, 27], [g * s * 0.6, 31], [g * s * 0.5, 37]]), 0.5 * k, sm, 0.6);
}
/** Sleeves by themselves, behind the body of it. */
export function arms(p: Pen, f: Fit, c: Cloth, kind: Sleeve = 'long', cuff?: string, btn?: string) {
  if (!f.full) return;
  for (const g of sides) {
    const d = sleeve(f, g, kind), s = f.sh;
    if (cuff && kind === 'long') p.fill(poly([[g * (s - 3.6), 82], [g * (s + 9), 80], [g * (s + 9), 88.5], [g * (s - 3.4), 89.5]]), cuff, { line: 0.7 * f.k });
    p.cloth(d, c, { line: 1.1 * f.k, angle: -g * 5 });
    p.group({ clip: d }, () => p.shade(g > 0 ? poly([[s + 1, 0], [s + 20, 0], [s + 20, 92], [s + 4, 92], [s - 0.5, 40]]) : poly([[-s + 7, 20], [-s - 1, 24], [-s - 1, 92], [-s + 12, 92]]), 0.22));
    if (p.lod > 1 && kind === 'long') p.line(curve([[g * (s - 2), 46], [g * (s + 3), 49]]), 0.5 * f.k, seam(c.c), 0.7);
    if (btn && p.lod && kind === 'long') for (let i = 0; i < 3; i++) p.dot(g * (s + 6.4), 80 - i * 3.2, 0.95, btn, 0.3);
  }
}
/** What can be seen of the inside of the back, when there's nobody in it. */
export const inside = (p: Pen, f: Fit, c: string, deep = 9) => { if (f.full) { const t = tw(f); p.fill(run([[[-t - 1, -5], [0, -8.6], [t + 1, -5]]], [[[t + 2, 3], [0, deep], [-t - 2, 3]]]), c, { line: 0.9 * f.k }); if (p.lod > 1 && deep < 30) p.fill(poly([[-2.6, -5.6], [2.6, -5.6], [2.6, -3.2], [-2.6, -3.2]]), C.cream, { line: 0.3 * f.k }); } };

// ---------------------------------------------------------------- ties, and what's at the neck

export interface Tie { c: Cloth; w?: number; knot?: 'four' | 'wind'; bow?: 'bat' | 'fly'; slack?: number; pin?: string; clip?: string; art?: (p: Pen) => void }
export function tie(p: Pen, f: Fit, t: Tie) {
  const k = f.k, e = f.full ? 62 : 46, w = t.w ?? 3.6, y = t.slack ?? 0, W = t.knot === 'wind' ? 3.1 : 2.2;
  if (t.bow) {
    const h = t.bow === 'bat' ? 1.7 : 3.1;
    for (const g of sides) { const q: Pt[] = [[g * 0.6, -1.2], [g * 3, -h], [g * 6.6, -h - 0.5], [g * 6, -0.1], [g * 6.7, h], [g * 3, h - 0.6], [g * 0.6, 0.8]]; p.cloth(curve(q, true), t.c, { line: 0.6 * k }); if (p.lod > 1) { p.line(curve([[g * 1.4, -0.3], [g * 3.4, -0.6]]), 0.35 * k, seam(t.c.c)); if (g > 0) p.shade(poly([[1, 0.2], [6.3, 0.6], [6.5, h], [3, h - 0.6]]), 0.25); } }
    p.cloth(curve([[-1.2, -1.5], [1.2, -1.5], [1.3, 1.2], [-1.3, 1.2]], true), t.c, { line: 0.5 * k }); return;
  }
  const blade = poly([[-1.5, 3 + y], [1.5, 3 + y], [w, e * 0.72], [w * 0.98, e], [-w, e], [-w, e * 0.72]]);
  p.cloth(blade, t.c, { line: 0.6 * k }); p.shade(poly([[0.5, 3 + y], [1.5, 3 + y], [w, e * 0.72], [w, e], [w * 0.35, e]]), 0.2); p.shade(poly([[-1.5, 3 + y], [1.5, 3 + y], [1.9, 5.4 + y], [-1.8, 4.6 + y]]), 0.25);
  const knot = curve([[-W, -2.3 + y], [W, -2.3 + y], [W * 0.95, 0 + y], [1.5, 3.3 + y], [-1.5, 3.3 + y], [-W * 0.95, 0 + y]], true);
  p.cloth(knot, t.c, { line: 0.6 * k, angle: 50 }); if (p.lod) p.shine(poly([[-W * 0.8, -1.5 + y], [-W * 0.2, -1.7 + y], [-0.9, 2.2 + y], [-1.3, 2.2 + y]]), 0.28);
  t.art?.(p);
  if (t.pin) p.dot(0, 7.5, 0.95, t.pin, 0.35);
  if (t.clip) p.fill(poly([[-w * 0.95, 15], [w * 0.7, 14.6], [w * 0.7, 16], [-w * 0.95, 16.4]]), t.clip, { line: 0.35 * k });
}
export type Collar = 'point' | 'spread' | 'long' | 'button' | 'club' | 'pinned' | 'wing' | 'band' | 'open' | 'camp';
/** A shirt's collar. `th` is how far down it's undone. */
export function collar(p: Pen, f: Fit, c: Cloth, kind: Collar, th = 0) {
  const t = tw(f), k = f.k, z = f.full ? 1.12 : 1;
  for (const g of sides) {
    if (kind === 'band' || kind === 'wing') {
      p.cloth(poly([[g * (t + 0.3), -7], [0, -4], [0, 1], [g * (t + 1.6), 2]]), c, { line: 0.6 * k });
      if (kind === 'wing') { p.cloth(poly([[g * 0.5, -4.2], [g * 5.2, -5.2], [g * 5.4, -0.4]]), c, { line: 0.6 * k }); p.shade(poly([[g * 2.2, -3], [g * 5.4, -0.4], [g * 5, 0.6]]), 0.3); }
      continue;
    }
    const q: Record<string, Pt[]> = {
      point: [[1.2, 0.6], [5 * z, 7.4 * z], [t + 1.9, 1.8]], pinned: [[1, 0.4], [3.9 * z, 6.8 * z], [t + 1.7, 1.8]], spread: [[1.5, 0.4], [8.4 * z, 5 * z], [t + 2, 0.6]], long: [[1.3, 0.6], [8.6 * z, 12.5 * z], [t + 4, 2]],
      button: [[1.2, 0.8], [3.4, 3.4], [4.8 * z, 7 * z], [t + 1.8, 2]], club: [[1.1, 0.5], [2, 4], [4 * z, 5.6 * z], [6.4 * z, 4.6], [t + 1.8, 1]],
      open: [[1.2, th * 0.82], [7.2 * z, 6.8 * z], [t + 3, 0.6]], camp: [[1.4, th * 0.9], [t + 2.5, th * 0.95], [t + 9 * z, 4.6 * z], [t + 3.6, -1.4]],
    };
    const leaf: Pt[] = [[t + 0.2, -6.2], ...q[kind]], d = poly(g < 0 ? mi(leaf) : leaf);
    p.shade(poly((g < 0 ? mi(leaf) : leaf).map(([x, y]) => [x + 0.9, y + 1.1])), 0.24);
    p.cloth(d, c, { line: 0.65 * k, angle: g * 25 });
    if (g > 0) p.shade(poly([[t + 0.2, -6.2], leaf[2], leaf[leaf.length - 1]]), 0.12);
    if (kind === 'button' && p.lod > 1) p.dot(g * 4.3 * z, 5.6 * z, 0.45, C.white, 0.25);
    if (kind === 'camp' && p.lod > 1) p.line(poly([[g * (t + 2.5), th * 0.95], [g * (t + 4.6), 3]], false), 0.4 * k, seam(c.c));
  }
}

// ---------------------------------------------------------------- jackets

export interface Under { kind: 'shirt' | 'open' | 'tee' | 'roll' | 'none'; c?: Cloth; collar?: Collar; throat?: number; tie?: Tie; front?: Draw; lining?: string }
export interface Jacket {
  c: Cloth; lapel: 'notch' | 'peak' | 'shawl' | 'none'; w?: number; deep?: number; drop?: number;
  /** Double-breasted: its fronts cross. Or they don't meet, and stand this far apart. */
  db?: boolean; open?: number;
  /** What the lapels and the collar are faced with, and what runs round their edge. */
  face?: Cloth; top?: Cloth; trim?: string;
  btn?: string; n?: number; vest?: { c: Cloth; deep?: number; db?: boolean; btn?: string; lapel?: Cloth; chain?: string };
  under: Under; square?: { c: string; kind?: 'flat' | 'puff' | 'points' }; pocket?: 'flap' | 'patch' | 'jet' | 'none'; breast?: boolean; sleeve?: Sleeve;
  tail?: 'swallow' | 'morning'; below?: 'trousers' | 'flares' | 'skirt' | 'plus' | 'pegs'; belowC?: Cloth; long?: number; waist?: number; short?: boolean;
  /** Drawn on the cloth, and on the lapels; then over the shirt; then over everything. */
  print?: Draw; first?: Draw; last?: Draw;
}
function legs(p: Pen, f: Fit, kind: NonNullable<Jacket['below']>, c: Cloth, y0: number) {
  const k = f.k, s = f.sh;
  if (kind === 'skirt') { const d = run([[[s * 0.72, y0 - 14], [s * 0.78, y0 + 8], [s * 0.66, y0 + 48]]], [[[0, y0 + 50], [-s * 0.66, y0 + 48]]], [[[-s * 0.78, y0 + 8], [-s * 0.72, y0 - 14]]]); p.cloth(d, c, { line: 1.1 * k }); p.group({ clip: d }, () => p.shade(poly([[s * 0.3, y0 - 20], [s, y0 - 20], [s, y0 + 60], [s * 0.36, y0 + 60]]), 0.22)); p.line(poly([[-s * 0.2, y0 + 24], [-s * 0.18, y0 + 49]], false), 0.6 * k, seam(c.c)); return; }
  for (const g of [-1, 1]) {
    const e = y0 + (kind === 'plus' ? 34 : 64), q: Record<string, [Pt[], Pt[]]> = {
      trousers: [[[s * 0.76, y0 - 16], [s * 0.72, y0 + 20], [s * 0.6, e]], [[s * 0.12, e + 1], [s * 0.06, y0 + 20], [0, y0 - 4]]], flares: [[[s * 0.74, y0 - 16], [s * 0.6, y0 + 22], [s * 0.94, e]], [[s * 0.1, e + 2], [s * 0.14, y0 + 22], [0, y0 - 4]]],
      pegs: [[[s * 0.8, y0 - 16], [s * 1.06, y0 + 16], [s * 0.78, y0 + 46], [s * 0.42, e]], [[s * 0.14, e + 1], [s * 0.1, y0 + 20], [0, y0 - 4]]], plus: [[[s * 0.76, y0 - 16], [s * 0.96, y0 + 12], [s * 0.94, y0 + 28], [s * 0.62, e]], [[s * 0.24, e], [s * 0.04, y0 + 22], [0, y0 - 4]]],
    };
    if (kind === 'plus') { p.cloth(run([[[g * s * 0.56, e - 3], [g * s * 0.6, e + 12], [g * s * 0.48, e + 30]]], [[[g * s * 0.26, e + 30], [g * s * 0.24, e + 12], [g * s * 0.28, e - 3]]]), { c: C.moss, weave: 'tartan', with: C.gold }, { line: 0.9 * k }); }
    const [a, b] = q[kind], d = run([g < 0 ? mi(a) : a], [g < 0 ? mi(b) : b]); p.cloth(d, c, { line: 1.1 * k }); p.group({ clip: d }, () => p.shade(g > 0 ? poly([[s * 0.46, y0 - 20], [s * 1.2, y0 - 20], [s * 1.2, e + 4], [s * 0.42, e + 4]]) : poly([[-s * 0.22, y0], [0, y0 - 4], [0, e], [-s * 0.2, e]]), 0.2));
    if (p.lod) p.line(poly([[g * s * 0.38, y0], [g * s * 0.36, e]], false), 0.5 * k, seam(c.c), 0.8);
    if (kind === 'plus') p.cloth(poly([[g * s * 0.22, e - 2], [g * s * 0.66, e - 2], [g * s * 0.62, e + 2.4], [g * s * 0.25, e + 2.4]]), c, { line: 0.7 * k });
  }
}
/** Something round at the front of a pocket. */
export function square(p: Pen, f: Fit, c: string, kind: 'flat' | 'puff' | 'points' = 'points') {
  const x = f.sh * 0.5, y = f.full ? 25 : 11.8, k = f.k;
  const d = kind === 'flat' ? poly([[x - 3.1, y], [x - 3.1, y - 1.9], [x + 3, y - 2.3], [x + 3, y]]) : kind === 'puff' ? curve([[x - 3.2, y + 0.4], [x - 3.1, y - 2.2], [x - 0.8, y - 3.9], [x + 1.6, y - 3.4], [x + 3.1, y - 2], [x + 3, y + 0.4]]) + 'Z' : poly([[x - 3, y], [x - 2.7, y - 3], [x - 1.1, y - 1.9], [x + 0.3, y - 4.4], [x + 1.2, y - 2], [x + 3.3, y - 2.9], [x + 3, y]]);
  p.fill(d, c, { line: 0.5 * k }); if (p.lod > 1 && kind !== 'flat') p.line(poly([[x - 0.6, y - 0.4], [x + 0.2, y - 2.8]], false), 0.35 * k, seam(c));
}
const btnDot = (p: Pen, f: Fit, x: number, y: number, c: string, r = 1.2) => { const z = f.full ? 1.5 : 1; p.shade(oval(x + 0.35 * z, y + 0.5 * z, r * z, r * z), 0.35); p.dot(x, y, r * z, c, 0.4 * f.k); if (p.lod > 1) for (const g of sides) p.dot(x + g * 0.32 * z, y, 0.2 * z, dark(c, 0.6)); };
export const buttons = (p: Pen, f: Fit, q: Pt[], c: string, r?: number) => { if (p.lod) for (const [x, y] of q) btnDot(p, f, x, y, c, r); };

export function jacket(p: Pen, f: Fit, j: Jacket) {
  const k = f.k, s = f.sh, t = tw(f), Z = f.full ? 1.22 : f.fem ? 0.88 : 1, vb = (j.deep ?? 24) * (f.full ? 1.78 : f.fem ? 0.74 : 0.76), W = (f.coated ? Math.min(j.w ?? 6, 5) : j.w ?? 6) * Z, a = t + 1.4, op = j.open ?? 0, vx = j.db ? -s * 0.16 : op;
  const btn = j.btn ?? (luma(j.c.c) < 0.4 ? dark(j.c.c, 0.55) : C.brown), ln = seam(j.c.c), u = j.under, bottom = f.full ? j.long ?? 89 : 46;
  const yc = j.db ? 2.6 + (vb - 2.6) * (a / (a + s * 0.16)) : vb; // where the two edges cross
  const V: Pt[] = op ? [[-a, 2.6], [-op, vb], [-op - 1, bottom + 2], [op + 1, bottom + 2], [op, vb], [a, 2.6]] : [[-a, 2.6], [0, yc], [a, 2.6]];
  // the body
  if (f.full) {
    if (j.below) legs(p, f, j.below, j.belowC ?? j.c, bottom);
    if (j.tail) { const e = j.tail === 'swallow' ? 92 : 90; for (const g of sides) p.cloth(run([[[g * s * 0.66, 44], [g * s * (j.tail === 'swallow' ? 0.52 : 0.74), e]]], [[[g * s * (j.tail === 'swallow' ? 0.2 : 0.42), e], [g * s * 0.14, 50]]]), { ...j.c, c: dark(j.c.c, 0.12) }, { line: 1 * k }); }
    arms(p, f, j.c, j.sleeve, u.kind === 'shirt' ? u.c?.c ?? C.white : undefined, j.pocket === 'none' ? undefined : btn);
    inside(p, f, u.lining ?? (u.kind === 'none' ? dark(j.c.c, 0.45) : dark(u.c?.c ?? C.white, 0.35)), u.kind === 'none' ? yc * 0.95 : 12);
  }
  const R = flank(f, { waist: j.waist, long: j.tail || j.short ? 54 : bottom, hem: j.tail ? 0.66 : j.short ? 0.7 : undefined });
  const hem: Pt[] = !f.full ? [[0, 46]] : j.tail || j.short ? [[s * 0.3, j.short ? 56 : 58], [Math.max(op, 1), 52]] : j.db || j.sleeve === 'wide' ? [[s * 0.4, bottom + 2], [0, bottom + 2]] : [[s * 0.5, bottom + 2.4], [Math.max(op + 1, 6), bottom + 1.4], [Math.max(op, 1), bottom - 9]];
  const body = run([R], [hem], [mi(hem).reverse()], [mi(R).reverse()], [[[-f.neck * 1.1, -4], ...V, [f.neck * 1.1, -4]], true]);
  // what's in the opening
  const hole = poly(V.length > 3 ? [[-t - 2.4, -6], [-a - 3, 2.6], ...V.slice(1, -1).map(([x, y]): Pt => [x + Math.sign(x) * 3, y]), [a + 3, 2.6], [t + 2.4, -6]] : [[-t - 2.4, -6], [-a - 3, 2.6], [-2, yc + 2], [2, yc + 2], [a + 3, 2.6], [t + 2.4, -6]]);
  const sc = u.c ?? { c: C.white }, th = u.kind === 'open' ? (u.throat ?? 10) * (f.full ? 1.3 : 1) : 0;
  p.cloth(body, j.c, { line: 0 });
  if (j.print) p.group({ clip: body }, () => j.print!(p, f));
  if (u.kind !== 'none') p.group({ clip: hole }, () => {
    const b2 = f.full && j.tail ? 62 : bottom + 4;
    p.cloth(u.kind === 'tee' ? run([[[-t, -6], [-t * 0.7, -1], [0, 2.4], [t * 0.7, -1], [t, -6]]], [[[t + 6, 2], [s, b2], [-s, b2], [-t - 6, 2]], true]) : poly([[-t, -6], [0, u.kind === 'open' ? th : -1.5], [t, -6], [t + 6, 2], [s, b2], [-s, b2], [-t - 6, 2]]), sc, { line: u.kind === 'open' ? 0.5 * k : 0 });
    if (u.kind === 'tee' && p.lod) p.line(curve([[-t - 0.6, -4.6], [-t * 0.66, 0.6], [0, 4], [t * 0.66, 0.6], [t + 0.6, -4.6]]), 0.45 * k, seam(sc.c));
    p.shade(poly([[t * 0.3, 1], [t + 8, -6], [s, b2], [1.5, b2]]), 0.13);
    if (!u.tie && u.kind !== 'tee' && u.kind !== 'roll' && p.lod) { p.line(poly([[0, th], [0, b2]], false), 0.4 * k, seam(sc.c)); for (let y = th + 4; y < b2; y += 7) p.dot(0.2, y, 0.55, light(sc.c, 0.5), 0.3 * k); }
    u.front?.(p, f);
    if (u.tie && !u.tie.bow && !f.tied) tie(p, f, u.tie);
    if (j.vest) waistcoat(p, f, j.vest, b2);
  });
  if (u.kind === 'roll') rollneck(p, f, sc);
  if (u.kind === 'shirt' || u.kind === 'open') collar(p, f, sc, u.collar ?? (u.kind === 'open' ? 'open' : 'point'), th);
  if (u.collar === 'pinned' && p.lod) p.line(poly([[-3.4, 4.4], [3.4, 4.4]], false), 0.7 * k, C.gold);
  if (u.tie?.bow && !f.tied) tie(p, f, u.tie);
  j.first?.(p, f);
  relief(p, f, body, j.c.c);
  if (!f.full || !op) p.line(poly(op ? [[op, vb], [op + 1, bottom]] : [[vx, vb], [vx + (f.full && !j.db ? 0.6 : 0), f.full ? (j.db ? bottom + 2 : bottom - 9) : 46]], false), 0.7 * k, ln); // the front edge
  if (op) for (const g of sides) p.line(poly([[g * op, vb], [g * (op + 1), f.full ? 56 : 46]], false), 0.8 * k);
  // the lapels: first the one underneath, as far as the edge that crosses it
  if (j.lapel !== 'none') {
    const edge = j.db ? poly([[a, 2.6], [vx, vb], [vx, 60], [-s * 2, 60], [-s * 2, -12], [a, -12]]) : undefined;
    for (const g of sides) p.group({ clip: g < 0 ? edge : undefined }, () => lapel(p, f, j, g, { a, W, Z, vb, vx: j.db ? vx : op, t }));
    if (j.db) p.line(poly([[a, 2.6], [vx, vb]], false), 0.8 * k);
  }
  // buttons and pockets
  if (p.lod && j.n !== 0) {
    if (j.db) { const x = s * 0.27, o = vx * 0.15; buttons(p, f, f.full ? [[x + o, vb + 2], [-x + o, vb + 2], [x + o, vb + 15], [-x + o, vb + 15], [x * 1.45, vb - 11], [-x * 1.45, vb - 11]] : [[x + o, vb + 1.2], [-x + o, vb + 1.2], [s * 0.42, 11.5], [-s * 0.42, 11.5]], btn); }
    else if (!op) buttons(p, f, Array.from({ length: j.n ?? 2 }, (_, i): Pt => [1.4, vb + 2 + i * (f.full ? 12 : 9)]), btn);
  }
  const px = s * 0.5, py = f.full ? 25 : 11.8;
  if (j.square && !f.coated) square(p, f, j.square.c, j.square.kind);
  if (p.lod && j.breast !== false && !f.coated) p.cloth(poly([[px - 3.6, py + 0.3], [px + 3.5, py - 0.4], [px + 3.5, py + 1.5], [px - 3.6, py + 2.2]]), { c: dark(j.c.c, 0.1) }, { line: 0.5 * k });
  if (f.full && j.pocket !== 'none' && !j.tail && !j.short) for (const g of sides) { const y = 62, x = s * 0.45; if (j.pocket === 'patch') p.cloth(box2(x * g, y + 5, 8, 9), j.c, { line: 0.6 * k }); else if (j.pocket === 'jet') p.line(poly([[g * x - 7, y], [g * x + 7, y - g]], false), 0.9 * k, ln); else p.cloth(poly([[g * x - 7, y - 1.5], [g * x + 7, y - 1.5], [g * x + 7, y + 3.5], [g * x - 7, y + 3.5]]), j.c, { line: 0.6 * k }); }
  j.last?.(p, f);
  outline(p, f, R, f.full ? hem : undefined);
}
const box2 = (x: number, y: number, w: number, h: number) => `M${n2(x - w)} ${n2(y - h)}H${n2(x + w)}V${n2(y + h - 2)}Q${n2(x + w)} ${n2(y + h)} ${n2(x + w - 2)} ${n2(y + h)}H${n2(x - w + 2)}Q${n2(x - w)} ${n2(y + h)} ${n2(x - w)} ${n2(y + h - 2)}Z`;
export const outline = (p: Pen, f: Fit, R: Pt[], hem?: Pt[]) => { for (const g of sides) { const q = hem ? [R, hem] : [R]; p.line(q.map((r, i) => (i ? 'L' : 'M') + curve(g < 0 ? mi(r) : r).slice(1)).join(''), 1.05 * f.k); } };
interface Cut { a: number; W: number; Z: number; vb: number; vx: number; t: number }
function lapel(p: Pen, f: Fit, j: Jacket, g: number, { a, W, Z, vb, vx, t }: Cut) {
  const k = f.k, gy = ((f.full ? 6 : 5) + (j.drop ?? 0) * (f.full ? 1 : 0.5)) * Z, end: Pt = [(j.db ? vx * g * (g < 0 ? -1 : 1) : vx), vb], face = j.face ?? j.c, top = j.top ?? j.face ?? j.c, flip = (q: Pt[]) => (g < 0 ? mi(q) : q);
  // in the mirror the crossing is the other way about
  const e: Pt = j.db ? [vx, vb] : end;
  const put = (d: string, c: Cloth, o = 20) => { p.cloth(d, c, { line: 0.75 * k, angle: g * o }); if (j.print && c === j.c) { p.group({ clip: d }, () => p.group({ t: `rotate(${g * o * 0.5})` }, () => j.print!(p, f))); p.line(d, 0.75 * k); } };
  const bez = (A: Pt, c1: Pt, c2: Pt, B: Pt): Pt[] => Array.from({ length: 9 }, (_, i) => { const u = i / 8, v = 1 - u; return [v * v * v * A[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * B[0], v * v * v * A[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * B[1]]; });
  const shadow = (q: Pt[]) => p.shade(poly(flip(q).map(([x, y]) => [x + 1.1, y + 1.5])), 0.26);
  if (j.lapel === 'shawl') {
    const out = bez([t + 2.4, -6.6], [a + W * 1.35, 0], [a + W * 1.15, vb * 0.5], e), q: Pt[] = [[t + 0.2, -6.6], ...out, [a, 2.6]];
    shadow(q); put(poly(flip(q)), face);
    if (p.lod) p.shine(poly(flip([[t + 1.2, -4], ...out.slice(2, 7).map(([x, y]): Pt => [x - W * 0.3, y]), ...out.slice(2, 7).reverse().map(([x, y]): Pt => [x - W * 0.46, y - 0.5])])), g < 0 ? 0.3 : 0.14);
    if (j.trim) p.line(curve(flip(out)), 0.9 * k, j.trim);
    return;
  }
  const pk = j.lapel === 'peak', nin: Pt = [a + W * 0.58, gy], ct: Pt = pk ? [a + W * 0.74, gy - 3.4 * Z] : [a + W * 0.74, gy - 2.9 * Z], tip: Pt = pk ? [a + W * 1.14, gy - 4.9 * Z] : [a + W * 1.02, gy - 0.5 * Z];
  const out = bez(tip, [a + W * (pk ? 1.02 : 1.06), gy + (vb - gy) * 0.3], [e[0] + W * 0.8 + (j.db ? 3 : 1), gy + (vb - gy) * 0.72], e), q: Pt[] = [[a, 2.6], nin, ...out];
  shadow([...q]); put(poly(flip(q)), face);
  const col: Pt[] = [[t + 0.2, -6.6], [t + 2.8, -5.2], ct, nin, [a, 2.6]];
  put(poly(flip(col)), top, 40);
  if (p.lod > 1) { p.line(curve(flip(out.map(([x, y], i): Pt => [x - 0.8 * (1 - i / 9), y - 0.1]))), 0.28 * k, seam(face.c), 0.7); if (g > 0 && !j.db) p.line(poly([[a + W * 0.66, gy + 2], [a + W * 0.9, gy + 1.2]], false), 0.45 * k, seam(face.c)); }
  if (j.trim) { p.line(curve(flip(out)), 0.9 * k, j.trim); p.line(poly(flip([col[1], ct, nin, tip]), false), 0.9 * k, j.trim); }
  if (p.lod && g < 0) p.shine(poly(flip([[a + 0.8, 4.4], [a + W * 0.5, gy + 1.2], [e[0] + W * 0.42, vb * 0.62], [e[0] + W * 0.25, vb * 0.64]])), 0.12);
}
function waistcoat(p: Pen, f: Fit, v: NonNullable<Jacket['vest']>, b2: number) {
  const t = tw(f), d = (v.deep ?? 13) * (f.full ? 1.55 : 1), k = f.k, q: Pt[] = [[-t - 9, -4], [-t + 0.6, 0.6], [0, d], [t - 0.6, 0.6], [t + 9, -4], [f.sh, b2], [-f.sh, b2]];
  p.shade(poly([[-t + 1.4, 1.4], [1, d + 1.5], [t, 1.4]]), 0.18); p.cloth(poly(q), v.c, { line: 0.7 * k }); p.shade(poly([[t - 0.6, 0.6], [0, d], [0.6, b2], [f.sh, b2], [t + 9, -4]]), 0.14);
  if (v.lapel) for (const g of sides) p.cloth(poly([[g * (t - 0.6), 0.6], [g * (t + 2.8), 3], [g * 3.8, d * 0.9], [0, d]]), v.lapel, { line: 0.6 * k });
  p.line(poly([[0, d], [0, b2]], false), 0.55 * k, seam(v.c.c));
  const c = v.btn ?? dark(v.c.c, 0.5), step = f.full ? 7 : 4.4;
  if (p.lod) for (let i = 0; i < 4; i++) { if (v.db) for (const g of sides) btnDot(p, f, g * 3.4, d + 2.5 + i * step, c, 0.8); else btnDot(p, f, 0.9, d + 2 + i * step, c, 0.75); }
  if (v.chain && p.lod) p.line(curve([[-12, d + 7 * (f.full ? 1.8 : 1)], [-5, d + 9.5 * (f.full ? 1.8 : 1)], [0.8, d + 2.2 + step]]), 0.9 * k, v.chain);
}
export function rollneck(p: Pen, f: Fit, c: Cloth) {
  const t = tw(f), q = run([[[-t - 1, -8.5], [0, -7], [t + 1, -8.5]]], [[[t + 2.2, -3], [t + 2, 1.6], [0, 4.6], [-t - 2, 1.6], [-t - 2.2, -3]]]);
  if (f.full) p.fill(oval(0, -8.4, t + 0.8, 2.2), dark(c.c, 0.45), { line: 0.8 * f.k });
  p.shade(run([[[-t - 1, 1], [0, 3], [t + 2, 1]]], [[[t + 2.6, 4], [0, 7], [-t - 1, 4]]]), 0.25);
  p.cloth(q, c, { line: 0.8 * f.k }); p.shade(run([[[t * 0.3, -7.4], [t + 1, -8.5]]], [[[t + 2.2, -3], [t + 2, 1.6], [t * 0.5, 4.2]]]), 0.22);
  if (p.lod) for (let i = -4; i <= 4; i++) p.line(curve([[i * t * 0.22, -6.4 - Math.abs(i) * 0.25], [i * t * 0.24, 3.8 - Math.abs(i) * 0.5]]), 0.35 * f.k, seam(c.c), 0.7);
}
