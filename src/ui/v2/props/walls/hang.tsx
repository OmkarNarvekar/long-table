// How a picture is framed, and how a thing stands in the room behind whoever owns it.
import { blend, box, C, curve, dark, light, n2, oval, Pen, poly, type Body, type Prop, type Pt } from '../../../props/kit';

export type Paint = (p: Pen) => void;
/** Number i of a list that is always the same. */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
/** Ground, water or a hill: a smooth top edge, filled down to `base`. */
export const land = (pts: Pt[], base = 102) => `${curve(pts)}L${n2(pts[pts.length - 1][0])} ${n2(base)}L${n2(pts[0][0])} ${n2(base)}Z`;
/** A smooth closed shape. */
export const blob = (pts: Pt[]) => curve(pts, true);
/** A limb or a band: a line with a thickness at each end. */
export const limb = (a: Pt, b: Pt, wa: number, wb: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = -dy / l, y = dx / l, P = (q: Pt, w: number) => `${n2(q[0] + x * w)} ${n2(q[1] + y * w)}`; return `M${P(a, wa)}L${P(b, wb)}A${n2(wb)} ${n2(wb)} 0 0 0 ${P(b, -wb)}L${P(a, -wa)}A${n2(wa)} ${n2(wa)} 0 0 0 ${P(a, wa)}Z`; };

// ---------------------------------------------------------------- behind somebody

/** A pen whose colours are let down with the colour of a wall, so that the sitter stands forward of what it draws. */
class Quiet extends Pen {
  override ink(c: string): string { return super.ink(c.startsWith('#') ? (this.colour ? blend(c, '#8b7a66', 0.2) : blend(c, '#e4dac4', 0.4)) : c); }
  override get edge(): string { return this.colour ? '#35281f' : 'color-mix(in srgb, var(--pt-ink) 62%, var(--pt-paper))'; }
}
export interface Place { /** Where the middle of it is, across. */ x: number; /** Where the bottom of its box is. */ foot: number; /** How big: 1 is a hundred units. */ s: number; /** What it stands on, if it isn't the floor. */ on?: 'shelf' | 'stand'; /** Its shadow on the wall, in the still's own coordinates. */ cast?: string; flip?: boolean;
  /** What is behind it. Most walls have a picture or a lamp there already, and this is what covers them up. A shelf has an alcove unless it says otherwise. */ back?: 'alcove' | 'panel' | 'drape' | 'tiles' | 'none'; tint?: string }
export function behind(p: Pen, still: Paint, a: Place) {
  const k = p.unit / a.s, q = new Quiet(`${p.uid}q${p.defs.length}x`, k > 1.1 ? 1 : 2, p.colour, k), x = a.x - a.s * 50, y = a.foot - a.s * 100;
  const w = new Quiet(`${p.uid}b`, 2, p.colour, p.unit), put = (e: Quiet, n: string) => p.items.push(...e.items.map((i, j) => <g key={`${n}${j}`}>{i}</g>)), back = a.back ?? (a.on === 'shelf' ? 'alcove' : 'none'); if (back !== 'none') { BACKS[back](w, a.x, a.foot, a.tint); put(w, 'b'); }
  if (a.cast) p.group({ t: `translate(${n2(x + 1.1)} ${n2(y + 1.3)}) scale(${n2(a.s * 100) / 100})` }, () => p.shade(a.cast!, 0.26));
  const r = new Quiet(`${p.uid}r`, 2, p.colour, p.unit);
  if (a.on === 'shelf') { for (const d of [-7, 7]) r.fill(poly([[a.x + d - 0.9, a.foot + 1], [a.x + d + 0.9, a.foot + 1], [a.x + d + 0.5, a.foot + 5.4], [a.x + d - 0.5, a.foot + 5.4]]), '#4f3322', { line: 0.4 }); r.fill(box(a.x - 12, a.foot - 0.4, 24, 2), '#7a5030', { line: 0.5 }); r.shade(box(a.x - 12, a.foot + 1.6, 24, 1.4), 0.2); }
  if (a.on === 'stand') { r.fill(box(a.x - 10, a.foot + 1, 2, 50), '#4f3322', { line: 0.4 }); r.fill(box(a.x + 8, a.foot + 1, 2, 50), '#43291b', { line: 0.4 }); r.fill(box(a.x - 12.5, a.foot - 0.4, 25, 2.2), '#7a5030', { line: 0.5 }); r.fill(box(a.x - 10.5, a.foot + 1.8, 21, 4.4), '#63402a', { line: 0.5 }); r.dot(a.x, a.foot + 4, 0.6, C.brass); }
  put(r, 'r');
  still(q); p.defs.push(...q.defs);
  p.group({ t: `translate(${n2(x + (a.flip ? a.s * 100 : 0))} ${n2(y)}) scale(${a.flip ? -n2(a.s * 100) / 100 : n2(a.s * 100) / 100} ${n2(a.s * 100) / 100})` }, () => { p.items.push(...q.items); });
}
const BACKS: Record<'alcove' | 'panel' | 'drape' | 'tiles', (p: Pen, x: number, foot: number, c?: string) => void> = {
  // a recess with a round top, as deep as a shelf, or down to the floor
  alcove(p, x, foot, c = '#6b5548') { const b = foot > 60 ? 110 : foot, d = (k: number) => `M${n2(x - 11.4 - k)} ${b}V${24 - k}A${n2(11.4 + k)} ${n2(11.4 + k)} 0 0 1 ${n2(x + 11.4 + k)} ${24 - k}V${b}Z`; p.fill(d(1.5), '#b39a78', { line: 0.5 }); p.fill(d(0), c, { line: 0.5 }); p.shade(`M${n2(x - 11.4)} ${b}V24A11.4 11.4 0 0 1 ${n2(x + 11.4)} 24L${n2(x + 10)} 27A10 11 0 0 0 ${n2(x - 7.4)} 27V${b}Z`, 0.34); },
  panel(p, x, _foot, c = '#5c4030') { p.fill(box(x - 11.2, 14.6, 22.4, 27), c, { line: 0.6 }); p.line(box(x - 9.9, 15.9, 19.8, 24.4), 0.4, '#b58a55'); p.shade(box(x - 11.2, 39.6, 22.4, 2), 0.25); },
  drape(p, x, _foot, c = '#7d5a4c') { const l = x - 12, r = x + 13; p.fill(`M${n2(l)} 8H${n2(r)}V110H${n2(l + 1.5)}Q${n2(l - 1)} 60 ${n2(l)} 8Z`, c, { line: 0.5 }); for (let i = 0; i < 5; i++) { const q = l + 2.6 + i * 5; p.shade(`M${n2(q)} 10Q${n2(q + 1.6)} 56 ${n2(q + 0.4)} 110H${n2(q + 2)}Q${n2(q + 3.4)} 56 ${n2(q + 1.8)} 10Z`, 0.24); p.line(`M${n2(q - 0.9)} 11Q${n2(q + 0.5)} 56 ${n2(q - 0.5)} 110`, 0.4, light(c, 0.35)); } p.line(`M${n2(l - 1)} 11H${n2(r)}`, 1.3, C.brass); for (let i = 0; i < 6; i++) p.dot(l + 1 + i * 4.8, 11, 0.9, C.gold, 0.3); },
  tiles(p, x, _foot, c = '#dfe3d4') { const l = x - 12; p.fill(box(l, 7, 27, 104), c, { line: 0.5 }); let d = ''; for (let i = 0; i < 18; i++) d += `M${n2(l)} ${7 + i * 6}h27`; for (let i = 1; i < 5; i++) d += `M${n2(l + i * 6)} 7v104`; p.line(d, 0.35, '#a7ad9f'); p.fill(box(l, 13, 27, 2.6), '#4f8a86', { line: 0.3 }); },
};
/** Something that stands, sits or hangs in the room. */
export const thing = (still: Paint, a: Place): Prop => ({ still, on: { room: (p) => behind(p, still, a) } });

// ---------------------------------------------------------------- frames

export interface Frame { /** How wide the moulding is. */ t: number; c: string; kind: 'plain' | 'ornate' | 'ripple' | 'thin' | 'bare'; /** Card between the frame and the picture. */ mat?: number; matC?: string; slip?: string }
export const GILT: Frame = { t: 13, c: C.gold, kind: 'ornate', slip: '#7a5320' };
export const GOLD: Frame = { t: 8, c: '#c9973a', kind: 'plain', slip: '#6b4a1c' };
export const DUTCH: Frame = { t: 15, c: '#33282a', kind: 'ripple', slip: C.gold };
export const OAK: Frame = { t: 9, c: '#8a5a32', kind: 'plain', slip: '#d9b36a' };
export const WALNUT: Frame = { t: 9, c: '#5d3826', kind: 'plain', slip: C.brass };
export const CHROME: Frame = { t: 3.4, c: '#b9c3c8', kind: 'thin' };
export const BLACK: Frame = { t: 4, c: '#2b2627', kind: 'thin' };
export const WHITE: Frame = { t: 5, c: '#efe8d8', kind: 'thin' };
export const BARE: Frame = { t: 0, c: '#d9ccb0', kind: 'bare' };
export const matted = (f: Frame, mat = 9, matC: string = C.cream): Frame => ({ ...f, mat, matC });

/** The size, in the still's box, of a picture `w` by `h` in that frame. */
const scaleOf = (f: Frame, w: number, h: number, fit: number) => fit / (Math.max(w, h) + 2 * (f.t + (f.mat ?? 0)) + (f.kind === 'bare' ? 5 : f.kind === 'ornate' ? f.t * 0.3 : 0));
/** A picture in its frame. `paint` draws in a box `w` by `h`, and can go over the edges. */
export function picture(p: Pen, f: Frame, w: number, h: number, paint: Paint, at = { x: 50, y: 50, fit: 96 }) {
  const s = scaleOf(f, w, h, at.fit), m = f.mat ?? 0, t = f.t, X = w + m, Y = h + m, O = -m;
  p.group({ t: `translate(${n2(at.x - (s * w) / 2)} ${n2(at.y - (s * h) / 2)}) scale(${Math.round(s * 1000) / 1000})` }, () => {
    if (f.kind === 'bare') { p.fill(poly([[w, 0], [w + 4, 3], [w + 4, h + 4], [4, h + 4], [0, h]]), '#a4937a', { line: 1.6 }); p.line(`M${w} ${h}L${w + 4} ${h + 4}`, 1); } else {
      p.fill(box(O - t, O - t, X - O + 2 * t, Y - O + 2 * t), f.c, { line: 2 });
      p.fill(poly([[O - t, O - t], [X + t, O - t], [X, O], [O, O]]), light(f.c, 0.3), { line: 0 }); p.fill(poly([[O - t, O - t], [O, O], [O, Y], [O - t, Y + t]]), light(f.c, 0.12), { line: 0 });
      p.fill(poly([[X + t, O - t], [X + t, Y + t], [X, Y], [X, O]]), dark(f.c, 0.34), { line: 0 }); p.fill(poly([[O - t, Y + t], [O, Y], [X, Y], [X + t, Y + t]]), dark(f.c, 0.2), { line: 0 });
      if (f.kind !== 'thin' && p.lod) for (const [a, b] of [[[O - t, O - t], [O, O]], [[X + t, O - t], [X, O]], [[O - t, Y + t], [O, Y]], [[X + t, Y + t], [X, Y]]] as [Pt, Pt][]) p.line(poly([a, b], false), 0.8, dark(f.c, 0.5));
      if (f.kind === 'plain' && p.lod) p.line(box(O - t * 0.55, O - t * 0.55, X - O + t * 1.1, Y - O + t * 1.1), 1, dark(f.c, 0.4), 0.8);
      if (f.kind === 'ripple' && p.lod) for (const k of [0.78, 0.55, 0.32]) p.line(box(O - t * k, O - t * k, X - O + 2 * t * k, Y - O + 2 * t * k), 0.9, k === 0.55 ? '#7d6a62' : '#5a4a48', 0.9);
      if (f.kind === 'ornate') ornament(p, O - t / 2, O - t / 2, X + t / 2, Y + t / 2, t, f.c);
      p.line(box(O - t, O - t, X - O + 2 * t, Y - O + 2 * t), 2);
      if (f.slip) p.fill(box(O - 2, O - 2, X - O + 4, Y - O + 4), f.slip, { line: 0.8 });
      if (m) { p.fill(box(O, O, X - O, Y - O), f.matC ?? C.cream, { line: 1 }); p.shade(`${box(O, O, X - O, 2.4)}${box(O, O, 2.4, Y - O)}`, 0.18); }
    }
    p.group({ clip: box(0, 0, w, h) }, () => { paint(p); if (f.kind !== 'bare' && !m) p.shade(`${box(0, 0, w, 3)}${box(0, 0, 3, h)}`, 0.26); });
    p.line(box(0, 0, w, h), f.kind === 'bare' ? 1.6 : 1);
  });
}
/** Leaves at the corners and in the middles, and beads between them. */
function ornament(p: Pen, x0: number, y0: number, x1: number, y1: number, t: number, c: string) {
  const lt = light(c, 0.45), dk = dark(c, 0.5), r = t * 0.62;
  if (p.lod) { const n = Math.round((x1 - x0) / 7), m = Math.round((y1 - y0) / 7); for (let i = 1; i < n; i++) for (const y of [y0, y1]) p.dot(x0 + ((x1 - x0) * i) / n, y, 1.5, y === y0 ? lt : light(c, 0.15), 0.5); for (let i = 1; i < m; i++) for (const x of [x0, x1]) p.dot(x, y0 + ((y1 - y0) * i) / m, 1.5, x === x0 ? lt : c, 0.5); }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as Pt[]) { p.fill(blob([[x - r * 1.25, y - r * 0.5], [x - r * 0.8, y - r * 1.2], [x, y - r * 1.05], [x + r * 0.8, y - r * 1.2], [x + r * 1.25, y - r * 0.5], [x + r * 1.05, y + r * 0.4], [x + r * 0.9, y + r * 1.15], [x, y + r], [x - r * 0.9, y + r * 1.15], [x - r * 1.05, y + r * 0.4]]), light(c, 0.22), { line: 1.3 }); if (p.lod) { p.line(`M${n2(x - r * 0.7)} ${n2(y - r * 0.6)}Q${n2(x)} ${n2(y)} ${n2(x + r * 0.7)} ${n2(y + r * 0.6)}M${n2(x + r * 0.7)} ${n2(y - r * 0.6)}Q${n2(x)} ${n2(y)} ${n2(x - r * 0.7)} ${n2(y + r * 0.6)}`, 0.8, dk); p.dot(x, y, r * 0.3, lt, 0.5); } }
  for (const [x, y, rx, ry] of [[mx, y0, r * 1.5, r * 0.75], [mx, y1, r * 1.5, r * 0.75], [x0, my, r * 0.75, r * 1.5], [x1, my, r * 0.75, r * 1.5]]) { p.fill(oval(x, y, rx, ry), light(c, 0.18), { line: 1.2 }); if (p.lod) p.line(oval(x, y, rx * 0.5, ry * 0.5), 0.8, dk); }
}
/** A picture that goes on the wall: in the shop window, and up on the left behind whoever bought it. */
export function pic(f: Frame, w: number, h: number, paint: Paint, x: { wide?: number; side?: 1 } = {}): Prop {
  const still: Paint = (p) => picture(p, f, w, h, paint), s = scaleOf(f, w, h, 96), W = s * (w + 2 * (f.t + (f.mat ?? 0))), H = s * (h + 2 * (f.t + (f.mat ?? 0)));
  const k = Math.min((x.wide ?? 24) / W, 30 / H), at = hung(k, W, H, x.side); if (k * H < 23 || k * W < 18) at.back = 'panel'; if (at.back) at.x = x.side ? 79.6 : 21.2;
  return { still, on: { room: (p) => behind(p, still, at) } };
}
/** Where a picture that size hangs: its middle is level with a tall man's forehead. */
export const hung = (k: number, W: number, H: number, side?: 1): Place => ({ x: side ? 89.2 - (k * W) / 2 : 10.9 + (k * W) / 2, foot: 27.5 + k * 50, s: k, cast: box(50 - W / 2, 50 - H / 2, W, H) });

// ---------------------------------------------------------------- people in pictures

export interface Look { skin?: string; hair?: string; beard?: string; /** How far he has turned, -1 to 1. */ turn?: number; shut?: boolean; brow?: number; lips?: string; bare?: boolean }
/** A small painted face: an egg, a shadow down the right of it, and as few marks as will do. `r` is half its height. */
export function face(p: Pen, x: number, y: number, r: number, l: Look = {}) {
  const sk = l.skin ?? '#e3b48c', w = r * 0.76, t = (l.turn ?? 0) * r * 0.22, e = r * 0.3;
  p.fill(blob([[x, y - r], [x + w * 0.85, y - r * 0.55], [x + w * 0.95, y + r * 0.1], [x + w * 0.55, y + r * 0.78], [x, y + r], [x - w * 0.55, y + r * 0.78], [x - w * 0.95, y + r * 0.1], [x - w * 0.85, y - r * 0.55]]), sk, { line: r * 0.07 + 0.3 });
  p.fill(blob([[x + w * 0.35 + t, y - r * 0.9], [x + w * 0.85, y - r * 0.5], [x + w * 0.93, y + r * 0.1], [x + w * 0.52, y + r * 0.76], [x + w * 0.1, y + r * 0.96], [x + w * 0.42 + t, y + r * 0.4], [x + w * 0.45 + t, y]]), dark(sk, 0.24), { line: 0 });
  if (l.bare) return;
  const ey = y - r * 0.06, ink = '#33211a', lw = Math.max(r * 0.075, 0.5);
  if (l.shut) p.line(`M${n2(x - e * 1.5 + t)} ${n2(ey)}q${n2(e * 0.5)} ${n2(e * 0.5)} ${n2(e)} 0M${n2(x + e * 0.5 + t)} ${n2(ey)}q${n2(e * 0.5)} ${n2(e * 0.5)} ${n2(e)} 0`, lw, ink);
  else for (const d of [-1, 1]) p.dot(x + d * e + t, ey, r * 0.085, ink);
  p.line(`M${n2(x - e * 1.6 + t)} ${n2(ey - r * 0.2)}L${n2(x - e * 0.5 + t)} ${n2(ey - r * (0.24 - (l.brow ?? 0) * 0.1))}M${n2(x + e * 0.5 + t)} ${n2(ey - r * (0.24 - (l.brow ?? 0) * 0.1))}L${n2(x + e * 1.6 + t)} ${n2(ey - r * 0.2)}`, lw, l.hair && l.hair !== '#fff' ? dark(l.hair, 0.3) : ink);
  p.line(`M${n2(x + t * 1.2 + r * 0.02)} ${n2(ey)}L${n2(x + t * 1.5 + r * 0.1)} ${n2(y + r * 0.3)}l${n2(-r * 0.14)} ${n2(r * 0.03)}`, lw * 0.9, dark(sk, 0.55));
  if (l.beard) p.fill(blob([[x - w * 0.8, y + r * 0.25], [x - w * 0.35 + t, y + r * 0.42], [x + t, y + r * 0.38], [x + w * 0.4 + t, y + r * 0.42], [x + w * 0.85, y + r * 0.25], [x + w * 0.62, y + r * 0.95], [x + t * 0.5, y + r * 1.4], [x - w * 0.6, y + r * 0.95]]), l.beard, { line: r * 0.05 + 0.2 });
  p.line(`M${n2(x - r * 0.17 + t)} ${n2(y + r * 0.56)}q${n2(r * 0.17)} ${n2(r * 0.07)} ${n2(r * 0.34)} 0`, lw * 1.2, l.lips ?? (l.beard ? '#7c3a30' : '#96453a'));
}
/** Four legs and a neck. In a box 100 by 92, looking right. `up`: one front leg is off the ground. */
export function horse(p: Pen, c: string, o: { mane?: string; up?: boolean; line?: number; sock?: string } = {}) {
  const d = dark(c, 0.36), w = o.line ?? 1.6, mane = o.mane ?? dark(c, 0.55);
  p.fill(curve([[18, 34], [8, 40], [6, 56], [9, 70], [14, 62], [16, 48], [21, 38]], true), mane, { line: w });
  p.fill(blob([[36, 52], [34, 64], [32, 72], [34, 86], [37, 91], [29, 91], [29, 74], [25, 62], [26, 50]]), d, { line: w });
  if (o.up) p.fill(blob([[66, 48], [80, 58], [85, 62], [82, 74], [85, 79], [79, 81], [77, 75], [78, 66], [66, 62], [60, 52]]), d, { line: w }); else p.fill(blob([[72, 48], [76, 62], [76, 73], [78, 87], [81, 91], [73, 91], [73, 86], [71, 72], [66, 56]]), d, { line: w });
  p.fill(blob([[80, 7], [84, 14], [90, 23], [94.5, 30], [92, 34.5], [87, 33.5], [80, 28], [77, 31], [75, 42], [71, 52], [70.5, 63], [69, 73], [70.5, 86], [73, 91], [65, 91], [66, 85], [64, 73], [62, 59], [50, 57.5], [36, 54], [31, 62], [25, 72], [26, 85], [28.5, 91], [20, 91], [21.5, 85], [19.5, 71], [20, 60], [15, 48], [16, 38], [23, 31], [37, 30.5], [50, 33], [60, 28], [68, 18], [75, 11]]), c, { line: w });
  p.shade(curve([[17, 46], [24, 52], [38, 49], [54, 52], [66, 50], [72, 40], [75, 42], [71, 52], [62, 59], [50, 57.5], [36, 54], [28, 64], [20, 60]], true), 0.24); p.shine(curve([[24, 33], [37, 32.5], [48, 35], [36, 38], [25, 38]], true), 0.3);
  p.fill(curve([[79, 8], [74, 9], [66, 17], [58, 27], [61, 30], [68, 25], [74, 17]], true), mane, { line: w * 0.7 });
  if (o.sock) for (const x of [64.6, 20]) p.fill(box(x, 80, 7, 6.6), o.sock, { line: w * 0.5 });
  p.dot(85, 20, 1.3, '#1c1412'); if (p.lod) { p.line('M91 31.5L88.5 31', w * 0.6); p.line('M79 24Q82 26 84 24', w * 0.5, d); }
}
export type { Body };
