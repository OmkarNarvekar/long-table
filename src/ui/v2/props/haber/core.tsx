// What the haberdasher draws with: a small picture set into a big one, ways to go round a neck, chains, beads, stones and petals.
import { C, curve, dark, light, n2, oval, Pen, poly, type Body, type Prop, type Pt } from '../../../props/kit';

/** A picture of one thing in a box from 0 to 100 each way. */
export type Art = (p: Pen) => void;
const lenses = new WeakMap<Pen, number>();
/** Draws with everything moved and made bigger or smaller, and keeps the lines as thick as they'd be on the page. `px` is how many units across the thing is, to know how much detail it can take. */
export function lens(p: Pen, k: number, tx: number, ty: number, fn: (q: Pen) => void, across = 100, rot = 0) {
  const n = (lenses.get(p) ?? 0) + 1; lenses.set(p, n);
  const px = (across * k) / p.unit, q = new Pen(`${p.uid}q${n}_`, px >= 60 ? 2 : px >= 15 ? 1 : 0, p.colour, (p.unit * (px >= 60 ? 1 : 1.1)) / k);
  fn(q); p.defs.push(...q.defs);
  p.group({ t: `translate(${n2(tx)} ${n2(ty)}) scale(${Math.round(k * 1e4) / 1e4})${rot ? ` rotate(${rot} 50 50)` : ''}` }, () => { p.items.push(<g key={`q${n}`}>{q.items}</g>); });
}
/** A small picture, its middle at x, y. */
export const set = (p: Pen, x: number, y: number, size: number, art: Art, rot = 0) => lens(p, size / 100, x - size / 2, y - size / 2, art, 100, rot);
/** A small picture hanging by the middle of its top edge. */
export const hang = (p: Pen, x: number, y: number, size: number, art: Art) => lens(p, size / 100, x - size / 2, y, art);

// ---------------------------------------------------------------- small shapes

export const at = (x: number, y: number, deg: number, r: number): Pt => [x + Math.cos((deg * Math.PI) / 180) * r, y + Math.sin((deg * Math.PI) / 180) * r];
export const mixPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** An oval lying at an angle. */
export const ell = (x: number, y: number, rx: number, ry: number, deg: number) => { const a = at(x, y, deg, rx), b = at(x, y, deg + 180, rx); return `M${n2(a[0])} ${n2(a[1])}A${n2(rx)} ${n2(ry)} ${n2(deg)} 1 1 ${n2(b[0])} ${n2(b[1])}A${n2(rx)} ${n2(ry)} ${n2(deg)} 1 1 ${n2(a[0])} ${n2(a[1])}Z`; };
/** The shadow on the right of something round. */
export const moon = (x: number, y: number, r: number, fat = 1.2) => `M${n2(x + r * 0.5)} ${n2(y - r * 0.866)}A${n2(r)} ${n2(r)} 0 0 1 ${n2(x - r * 0.5)} ${n2(y + r * 0.866)}A${n2(r * fat)} ${n2(r * fat)} 0 0 0 ${n2(x + r * 0.5)} ${n2(y - r * 0.866)}Z`;
/** Points out and in by turns: a star, a pinked edge, a frill. */
export const star = (x: number, y: number, out: number, inn: number, n: number, turn = -90): Pt[] => Array.from({ length: n * 2 }, (_, i) => at(x, y, turn + (i * 180) / n, i % 2 ? inn : out));
/** A petal or a leaf from the middle outwards: `a` and `b` are how far out it begins and ends, `w` is half its width. */
export const petal = (x: number, y: number, deg: number, a: number, b: number, w: number, tip = 0.62) => {
  const f = (r: number, s: number): Pt => { const q = at(x, y, deg, r); return at(q[0], q[1], deg + 90, s); };
  return curve([f(a, 0), f(a + (b - a) * 0.3, w * 0.7), f(a + (b - a) * tip, w), f(b - (b - a) * 0.08, w * 0.45), f(b, 0), f(b - (b - a) * 0.08, -w * 0.45), f(a + (b - a) * tip, -w), f(a + (b - a) * 0.3, -w * 0.7)], true);
};
/** A pointed leaf with a rib. */
export function leaf(p: Pen, x: number, y: number, deg: number, len: number, w: number, c: string, line = 1.4) {
  const f = (r: number, s: number): Pt => { const q = at(x, y, deg, r); return at(q[0], q[1], deg + 90, s); };
  const d = `${curve([f(0, 0), f(len * 0.4, w), f(len, 0)])}L${n2(f(len, 0)[0])} ${n2(f(len, 0)[1])}${curve([f(len, 0), f(len * 0.4, -w), f(0, 0)]).replace(/^M/, 'L')}Z`;
  p.fill(d, c, { line }); p.shade(`${curve([f(0, 0), f(len * 0.4, w), f(len, 0)])}Z`, 0.24); if (p.lod) p.line(poly([f(len * 0.08, 0), f(len * 0.85, 0)], false), line * 0.5, light(c, 0.35));
}
/** A cut stone: `n` sides. */
export function gem(p: Pen, x: number, y: number, rx: number, ry: number, c: string, n = 8, line = 1) {
  const ring = (k: number): Pt[] => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as Pt; });
  const o = ring(1), t = ring(0.58);
  p.fill(poly(o), c, { line });
  if (!p.lod) return;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ((i + 1) / n) * 360, d = poly([o[i], o[j], t[j], t[i]]); if (a < 130) p.shade(d, 0.3); else if (a > 190 && a < 290) p.shine(d, 0.5); }
  p.shine(poly([t[Math.floor(n * 0.5)], t[Math.floor(n * 0.62)], t[Math.floor(n * 0.75)], [x, y]]), 0.45);
}
export const shadeOval = (p: Pen, x: number, y: number, rx: number, ry: number, o = 0.25) => p.shade(ell(x + rx * 0.3, y + ry * 0.35, rx * 0.62, ry * 0.5, 40), o);

// ---------------------------------------------------------------- round the neck

/** How a chain hangs on him: from behind the sides of his neck, down to `d` below the collar button. `e`: 2 is a curve, 5 is long and straight-sided. */
export const drape = (b: Body, d: number, e = 2.2, w = 1.05, up = 6): Pt[] => Array.from({ length: 33 }, (_, i) => { const t = -1 + i / 16; return [b.cx + b.neck * w * t, b.nb - up + (d + up) * (1 - Math.abs(t) ** e)]; });
/** A necklace lying shut, in a shop window. */
export const loop = (bottom: number, w = 34, top = 7): Pt[] => Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2 - Math.PI / 2 + Math.PI / 2, k = -Math.cos(a), r = (bottom - top) / 2; return [50 + w * Math.sin(a) * (1 - 0.3 * Math.max(0, k) ** 2), top + r + r * k]; });
/** A necklace lying open. */
export const open = (bottom: number, w = 41, top = 8): Pt[] => Array.from({ length: 41 }, (_, i) => { const a = ((-122 + i * 6.1) * Math.PI) / 180, lo = Math.cos((122 * Math.PI) / 180), r = (bottom - top) / (1 - lo); return [50 + w * Math.sin(a), bottom - r + r * Math.cos(a)]; });
export interface Step { x: number; y: number; deg: number; /** 0 at the ends and 1 at the bottom. */ t: number; i: number }
/** Even steps along a line, the middle of it always being one of them. */
export function walk(pts: Pt[], step: number): Step[] {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const all = L[L.length - 1], n = Math.max(1, Math.floor(all / 2 / step)), out: Step[] = [];
  for (let k = -n, j = 0; k <= n; k++) { const s = all / 2 + k * step; while (j < L.length - 2 && L[j + 1] < s) j++; while (j > 0 && L[j] > s) j--; const u = (s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]), q = mixPt(pts[j], pts[j + 1], u); out.push({ x: q[0], y: q[1], deg: (Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]) * 180) / Math.PI, t: 1 - Math.abs(k) / n, i: k + n }); }
  return out;
}
type Strand = (p: Pen, pts: Pt[], u: number) => void;
/** Round beads. `r` may grow towards the middle. More than one colour goes round by turns. */
export const beads = (cols: string[], r: number | ((t: number) => number), gap = 1.86, line = 0.45): Strand => (p, pts, u) => {
  const rr = typeof r === 'number' ? () => r : r, s = walk(pts, (typeof r === 'number' ? r : r(0.6)) * gap * u);
  p.line(poly(pts, false), 0.5 * u);
  cols.forEach((c, k) => { const mine = s.filter((q) => q.i % cols.length === k); if (!mine.length) return;
    p.fill(mine.map((q) => oval(q.x, q.y, rr(q.t) * u, rr(q.t) * u)).join(''), c, { line: line * u });
    if (p.lod) { p.shade(mine.map((q) => moon(q.x, q.y, rr(q.t) * u * 0.94, 1.5)).join(''), 0.24); p.shine(mine.map((q) => oval(q.x - rr(q.t) * u * 0.32, q.y - rr(q.t) * u * 0.34, rr(q.t) * u * 0.28, rr(q.t) * u * 0.28)).join(''), 0.85); } });
};
/** A thin chain. */
export const fine = (c: string, w = 0.6): Strand => (p, pts, u) => { const d = poly(pts, false); p.line(d, (w + 0.5) * u); p.line(d, w * u, c); if (p.lod) p.line(walk(pts, 1.5 * u).map((s) => poly([at(s.x, s.y, s.deg + 90, w * 0.5 * u), at(s.x, s.y, s.deg - 90, w * 0.5 * u)], false)).join(''), 0.24 * u, dark(c, 0.5)); };
/** A thong or a ribbon. */
export const cord = (c: string, w = 0.7): Strand => (p, pts, u) => { const d = poly(pts, false); p.line(d, (w + 0.5) * u); p.line(d, w * u, c); };
/** Twisted gold rope. */
export const rope = (c: string, w: number): Strand => (p, pts, u) => {
  const d = poly(pts, false); p.line(d, (w + 0.9) * u); p.line(d, w * u, c);
  const s = walk(pts, w * 0.42 * u), tw = (o: number, a: number) => s.map((q) => { const m = at(q.x, q.y, q.deg, o * w * u); return curve([at(m[0], m[1], q.deg + 90 + a, w * 0.5 * u), at(m[0], m[1], q.deg, w * 0.1 * u), at(m[0], m[1], q.deg - 90 + a, w * 0.5 * u)]); }).join('');
  p.line(tw(0, -32), 0.34 * u, dark(c, 0.62)); if (p.lod) p.line(tw(0.16, -32), 0.3 * u, light(c, 0.65));
};
/** Flat links, one over the next. */
export const curb = (c: string, w: number, stones?: string): Strand => (p, pts, u) => {
  const s = walk(pts, w * 0.84 * u);
  p.line(poly(pts, false), w * 0.5 * u);
  for (const q of s) { p.fill(ell(q.x, q.y, w * 0.72 * u, w * 0.48 * u, q.deg + 24), q.i % 2 ? c : light(c, 0.16), { line: 0.4 * u }); }
  if (stones) { p.fill(s.map((q) => [-0.36, 0, 0.36].map((o) => { const m = at(q.x, q.y, q.deg + 24, o * w * u); return oval(m[0], m[1], w * 0.16 * u, w * 0.16 * u); }).join('')).join(''), stones, { line: 0.16 * u }); return; }
  if (p.lod) { p.fill(s.map((q) => ell(q.x, q.y, w * 0.34 * u, w * 0.13 * u, q.deg + 24)).join(''), dark(c, 0.68), { line: 0 }); p.shine(s.map((q) => { const m = at(q.x, q.y, q.deg - 66, w * 0.3 * u); return ell(m[0], m[1], w * 0.36 * u, w * 0.07 * u, q.deg + 24); }).join(''), 0.7); }
};

export interface Hung { /** How far below the collar button it comes, and how it gets there. */ d: number; e?: number; w?: number; chain: Strand; /** What hangs on it, and how big. */ pend?: Art; size?: number; still?: number; u?: number; lie?: 'open' | 'loop'; low?: number; more?: (p: Pen, pts: Pt[], u: number) => void }
/** Anything that hangs round a neck. It's hung high enough to be seen in the picture. */
export function hung(o: Hung): Prop {
  const size = o.size ?? 0, big = Math.min(64, (o.still ?? 40) + 7), u = o.u ?? 4, low = o.low ?? (o.pend ? 94 - big : 88);
  return {
    still(p) { const pts = o.lie === 'open' ? open(low) : loop(low, o.pend ? 27 : 34); o.chain(p, pts, u); o.more?.(p, pts, u); if (o.pend) hang(p, 50, low - big * 0.03, big, o.pend); },
    on: { neck(p, b) { const room = p.lod === 2 ? b.view.y1 - b.nb - size - 0.4 : 99, d = o.pend ? Math.max(2.5, Math.min(o.d, room)) : o.d, pts = drape(b, d, o.e, o.w), k = b.child ? 0.8 : 1; o.chain(p, pts, k); o.more?.(p, pts, k); if (o.pend) hang(p, b.cx, b.nb + d - size * 0.03, size, o.pend); } },
  };
}

/** Somebody who isn't there, for a thing that only has a shape when it's worn. */
export const NOBODY: Body = { cx: 50, top: 30, H: 50, browY: 52, eyeY: 57, noseY: 66, mouthY: 71, jawY: 74, chinY: 81, temple: 18, cheek: 18, jaw: 14, eyeDX: 9, ew: 5, eh: 2, mw: 6, nb: 92, neck: 9.6, sh: 40, hair: 2, wide: 2, ears: false, ends: 0, tied: true, coated: false, hatted: false, pin: [67, 105], brimY: 45, male: true, child: false, old: false, heavy: false, year: 1950, skin: '#e8c09a', skin2: '#c98d68', locks: '#1f1713', view: { x0: 0, x1: 100, y0: 0, y1: 200 }, side: 1, r: (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); } };
/** What he'd look like if only the thing could be seen: from `y0` above his collar button to `y1` below it. */
export const alone = (p: Pen, up: number, down: number, fn: (q: Pen, b: Body) => void) => { const k = 92 / (up + down); lens(p, k, 50 - 50 * k, 4 - (NOBODY.nb - up) * k, (q) => fn(q, NOBODY), 40); };
export const GOLD = C.gold, PEARL = '#fcf5e4';
