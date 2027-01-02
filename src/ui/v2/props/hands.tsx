// Hands. A portrait is a bust and has none, so whoever has a ring or a watch to show is given one, low in the picture and in front of everything.
// Every pose is drawn about its own middle and then put where it's wanted. They are all drawn for the right of the picture (the sitter's left hand)
// except `holdUp`, and `flip` turns them over for the other side. Only worth drawing on a large picture.
import { blend, C, curve, dark, n2, type Body, type Pen, type Pt } from '../../props/kit';

/** What a hand looks like: its skin, or a glove; the lacquer on the nails; the cuff it comes out of (none: a bare arm). `slim`: a woman's. */
export interface HandLook { skin: string; skin2: string; line: string; glove?: string; nails?: string; cuff?: string; sleeve?: string; slim: boolean; old: boolean }
/** Where a hand goes: where its middle is, how far it is turned (degrees, clockwise), how big, and whether it's the other hand. */
export interface Place { x: number; y: number; turn?: number; size?: number; flip?: boolean }
export type Finger = 'index' | 'middle' | 'ring' | 'little' | 'thumb';
/** Something worn on a finger: `draw` has the middle of the finger at 0 0, the finger pointing up, and `w` for how wide it is. */
export interface Worn { on: Finger; draw(p: Pen, w: number): void }

/** The hand that goes with a sitter. */
export const handOf = (b: Body, x: Partial<HandLook> = {}): HandLook => ({
  skin: b.skin, skin2: b.skin2, line: dark(b.skin2, 0.55), slim: !b.male, old: b.old,
  nails: b.male || b.child ? undefined : b.old ? C.rose : C.red, cuff: b.male || b.coated ? C.white : undefined, sleeve: b.male ? C.coal : C.umber, ...x,
  ...(x.glove ? { skin: x.glove, skin2: dark(x.glove, 0.35), line: dark(x.glove, 0.7), nails: undefined } : {}),
});

/** Draw inside a box that has been moved, turned and scaled, with the lines kept as thick as they'd be outside it. `lod`: how much detail is wanted in there. */
export function within(p: Pen, at: Place, fn: () => void, lod?: 0 | 1 | 2, unit?: number) {
  const s = at.size ?? 1, q = p as unknown as { unit: number; lod: 0 | 1 | 2 }, was = { unit: q.unit, lod: q.lod };
  q.unit = (unit ?? was.unit) / s; if (lod !== undefined) q.lod = lod;
  p.group({ t: `translate(${n2(at.x)} ${n2(at.y)}) scale(${n2(at.flip ? -s : s)} ${n2(s)}) rotate(${n2(at.turn ?? 0)})` }, fn);
  q.unit = was.unit; q.lod = was.lod;
}

const area = (q: Pt[]) => q.reduce((a, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return a + x * v - u * y; }, 0);
/** The shadow down the far side of a shape: what is left of it when the same shape is laid over it a little nearer the light. */
export function rim(p: Pen, q: Pt[], dx: number, dy: number, o = 0.2) {
  const on = q.map(([x, y]): Pt => [x - dx, y - dy]);
  p.group({ clip: curve(q, true) }, () => p.shade(`${area(q) > 0 ? 'M-300 -300V300H300V-300Z' : 'M-300 -300H300V300H-300Z'}${curve(on, true)}`, o));
}
/** Which way the dark side is, inside something turned. */
const lee = (at: Place, k: number): Pt => { const a = -((at.turn ?? 0) * Math.PI) / 180, x = at.flip ? -0.85 : 0.85, y = 0.5; return [k * (x * Math.cos(a) - y * Math.sin(a)), k * (x * Math.sin(a) + y * Math.cos(a))]; };

/** A finger along a line of points, as wide at each as it says, and round at the end. */
function limb(mid: Pt[], w: number[]): Pt[] {
  const a: Pt[] = [], z: Pt[] = [], n = mid.length;
  mid.forEach(([x, y], i) => { const [px, py] = mid[Math.max(0, i - 1)], [qx, qy] = mid[Math.min(n - 1, i + 1)], L = Math.hypot(qx - px, qy - py) || 1, ux = (qx - px) / L, uy = (qy - py) / L, h = w[i] / 2; a.push([x - uy * h, y + ux * h]); z.push([x + uy * h, y - ux * h]); if (i === n - 1) { a.push([x + ux * h * 0.72 - uy * h * 0.72, y + uy * h * 0.72 + ux * h * 0.72], [x + ux * h * 1.02, y + uy * h * 1.02]); z.push([x + ux * h * 0.72 + uy * h * 0.72, y + uy * h * 0.72 - ux * h * 0.72]); } });
  return [...a, ...z.reverse()];
}
interface Digit { mid: Pt[]; w: number[]; nail?: boolean | number; creases?: number[] }
const way = (d: Digit, t: number): { x: number; y: number; a: number; w: number } => { const n = d.mid.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, [x, y] = d.mid[i], [u, v] = d.mid[i + 1]; return { x: x + (u - x) * f, y: y + (v - y) * f, a: (Math.atan2(v - y, u - x) * 180) / Math.PI + 90, w: d.w[i] + (d.w[i + 1] - d.w[i]) * f }; };
function digit(p: Pen, h: HandLook, d: Digit, sh: Pt) {
  const q = limb(d.mid, d.w); p.fill(curve(q, true), h.skin, { line: 0.75 }); rim(p, q, sh[0], sh[1], 0.24);
  for (const t of d.creases ?? []) { const k = way(d, t), r = k.w * 0.24; within(p, { x: k.x, y: k.y, turn: k.a }, () => { p.line(`M${n2(-r)} -.3Q0 .25 ${n2(r)} -.3`, 0.3, h.line, 0.75); if (h.old) p.line(`M${n2(-r)} .6Q0 1.1 ${n2(r)} .6`, 0.25, h.line, 0.6); }); }
  if (d.nail && !h.glove) { const k = way(d, 1), r = k.w * 0.29, s = typeof d.nail === 'number' ? d.nail : 0; within(p, { x: k.x, y: k.y, turn: k.a }, () => p.fill(curve([[s - r, 0.6], [s - r, -k.w * 0.2], [s, -k.w * (h.slim ? 0.72 : 0.42)], [s + r, -k.w * 0.2], [s + r, 0.6], [s, 1.1]], true), h.nails ?? blend(h.skin, '#ffe9dc', 0.5), { line: 0.3, edge: h.line })); }
  if (h.glove) { const a = way(d, 0.3), z = way(d, 0.85); p.line(`M${n2(a.x)} ${n2(a.y)}L${n2(z.x)} ${n2(z.y)}`, 0.25, h.line, 0.5); }
}
function wear(p: Pen, ds: Partial<Record<Finger, Digit>>, worn: Worn[] | undefined, t: Partial<Record<Finger, number>>, only?: Finger) {
  for (const r of worn ?? []) { if (only && r.on !== only) continue; const d = ds[r.on]; if (!d) continue; const k = way(d, t[r.on] ?? 0.4); within(p, { x: k.x, y: k.y, turn: k.a }, () => r.draw(p, k.w)); }
}
/** The arm below the wrist, in its cuff: the wrist is at 0 0 and the arm goes down. `up`: how much of the wrist is bare. */
function arm(p: Pen, h: HandLook, sh: Pt, up = 2.5, w = 5.4) {
  const bare: Pt[] = [[-w, -3], [-w + 0.1, 4], [-w - 1.2, 20], [-w - 1.2, 34], [w + 1.2, 34], [w + 1.2, 20], [w - 0.1, 4], [w, -3]];
  p.fill(curve(bare), h.skin, { line: 0 }); p.group({ clip: curve(bare, true) }, () => p.shade(`M${n2(sh[0] > 0 ? w * 0.45 : -w * 0.45)} -4L${n2(sh[0] > 0 ? w * 0.6 : -w * 0.6)} 36H${sh[0] > 0 ? 14 : -14}V-4Z`, 0.2));
  p.line(curve(bare.slice(0, 4)), 0.75); p.line(curve(bare.slice(4)), 0.75);
  if (h.glove) { p.fill(curve([[-w - 0.9, up + 1], [-w - 1.5, up + 7], [0, up + 8], [w + 1.5, up + 7], [w + 0.9, up + 1], [0, up + 2]], true), h.glove, { line: 0.75 }); p.line(`M${-w - 1} ${up + 5.4}Q0 ${up + 6.6} ${w + 1} ${up + 5.4}`, 0.3, h.line); up += 7; }
  if (!h.cuff) return;
  const W = w + 1.5, sl: Pt[] = [[-W - 1.3, up + 6.4], [0, up + 7.7], [W + 1.3, up + 6.4], [W + 3, 40], [-W - 3, 40]];
  p.fill(`M${n2(-W)} ${up}Q0 ${up + 1.8} ${n2(W)} ${up}L${n2(W + 0.8)} ${up + 9}H${n2(-W - 0.8)}Z`, h.cuff, { line: 0.75 });
  const s = Math.sign(sh[0]) || 1; p.shade(`M${n2(W * 0.4 * s)} ${up + 1}L${n2(W * s)} ${up}L${n2((W + 0.8) * s)} ${up + 9}H${n2(W * 0.5 * s)}Z`, 0.16);
  if (h.sleeve) { p.fill(`M${n2(sl[0][0])} ${sl[0][1]}Q0 ${n2(up + 8.4)} ${n2(sl[2][0])} ${sl[2][1]}L${n2(sl[3][0])} 40H${n2(sl[4][0])}Z`, h.sleeve, { line: 0.8 }); p.shade(`M${n2(W * 0.4 * s)} ${up + 7.6}L${n2((W + 1.3) * s)} ${up + 6.4}L${n2((W + 3) * s)} 40H${n2(W * 0.5 * s)}Z`, 0.25); }
}

/** The back of a hand, coming up from its cuff. The middle (0 0) is the wrist and the fingers point up before it's turned; the thumb is on the right.
 *  `reach`: 1 is fingers out straight, 0 is a loose fist seen from behind. `wrist` draws whatever is worn there, across the arm, and `bare` is how much of it shows. */
export function handBack(p: Pen, h: HandLook, at: Place, x: { worn?: Worn[]; reach?: number; wrist?(p: Pen): void; bare?: number; link?(p: Pen): void } = {}) {
  const k = x.reach ?? 1, s = (at.size ?? 1), fat = h.slim ? 0.86 : 1;
  within(p, { ...at, size: s }, () => {
    const sh = lee(at, 0.95), up = x.bare ?? 2.5;
    arm(p, h, sh, up, h.slim ? 4.7 : 5.4);
    x.link && within(p, { x: -3.2, y: up + 4.6 }, () => x.link!(p));
    const L = (n: number) => n * (0.36 + 0.64 * k), w = (a: number[]) => a.map((v) => v * fat), nail = k > 0.6;
    const ds: Record<Finger, Digit> = {
      thumb: { mid: [[4, -4], [8.6, -9], [10.8, -13.2], [10.6, -17.6]], w: w([6.5, 5.2, 4.5, 3.7]), nail: 0.3, creases: [0.68] },
      index: { mid: [[5.3, -14], [6.2, -14 - L(6)], [6.2, -14 - L(11)], [5.2, -14 - L(15.4)]], w: w([4.8, 4.5, 4.1, 3.4]), nail, creases: k > 0.5 ? [0.45, 0.74] : [] },
      middle: { mid: [[1.5, -15], [1.9, -15 - L(7)], [1.7, -15 - L(12.5)], [0.9, -15 - L(17)]], w: w([4.9, 4.6, 4.2, 3.5]), nail, creases: k > 0.5 ? [0.45, 0.74] : [] },
      ring: { mid: [[-2.4, -14.4], [-2.6, -14.4 - L(6.5)], [-2.7, -14.4 - L(11.6)], [-3, -14.4 - L(15.6)]], w: w([4.8, 4.5, 4, 3.3]), nail, creases: k > 0.5 ? [0.47, 0.74] : [] },
      little: { mid: [[-5.9, -12], [-7, -12 - L(5)], [-7.7, -12 - L(8.8)], [-8.2, -12 - L(12)]], w: w([4.3, 3.9, 3.5, 2.9]), nail, creases: k > 0.5 ? [0.5, 0.76] : [] },
    };
    digit(p, h, ds.index, sh); digit(p, h, ds.middle, sh); digit(p, h, ds.ring, sh); digit(p, h, ds.little, sh); digit(p, h, ds.thumb, sh);
    const W = h.slim ? 4.7 : 5.4, out: Pt[] = [[-W, 1.5], [-W - 0.6, -3], [-7.3, -8], [-8, -12.5], [-5.6, -14.6], [-2.4, -16.6], [1.5, -17.2], [5.4, -16.4], [7.5, -13.6], [7.3, -9.5], [7.4, -5.5], [W, 1.5]];
    p.fill(curve(out, true), h.skin, { line: 0 }); p.group({ clip: curve(out, true) }, () => { const r = sh[0] > 0 ? 1 : -1; p.shade(curve([[r * 3.4, 3], [r * 3.9, -4], [r * 4.9, -9], [r * 4.7, -14], [r * 6, -19], [r * 15, -19], [r * 15, 3]], true), 0.17); });
    p.line(curve([[-W, 1.5], [-W - 0.6, -3], [-7.2, -8], [-8.1, -12.3]]), 0.75); p.line(curve([[W, 1.5], [6.1, -2.4], [7.9, -5.2]]), 0.75); p.line(curve([[7.3, -9], [7.7, -12], [7.4, -14.6]]), 0.75);
    for (const [a, b] of [[3.5, -17.4], [-0.4, -17.6], [-4.3, -15.6]] as Pt[]) p.line(`M${a} ${b}q-.1 1.3 -.3 2.2`, 0.55);
    for (const [a, b] of [[5.3, -13.6], [1.4, -14.6], [-2.5, -13.9], [-5.8, -11.7]] as Pt[]) p.line(`M${a - 1.1} ${b + 0.3}q1 -1 2.1 0`, 0.35, h.line, 0.8);
    if (!h.slim || h.old || h.glove) for (const [a, b, c, d] of [[4.2, -11.6, 2.4, -6], [1, -12.4, 0.5, -6.4], [-2.5, -11.6, -1.5, -6]]) p.line(`M${a} ${b}L${c} ${d}`, 0.3, h.line, h.glove ? 0.9 : 0.45);
    wear(p, ds, x.worn, k > 0.5 ? { index: 0.24, middle: 0.24, ring: 0.26, little: 0.28, thumb: 0.5 } : { index: 0.45, middle: 0.45, ring: 0.45, little: 0.45, thumb: 0.55 });
    x.wrist?.(p);
  });
}

/** A hand closed round something upright, seen from the front: the knuckles are on the right, the fingertips on the left. The middle is the middle of the fist.
 *  `what` draws the thing, behind the fingers; `thumb` is over the top of it ('top'), behind it ('back'), or shut down on the fingers when there is nothing in the hand ('shut'). */
export function handGrip(p: Pen, h: HandLook, at: Place, what: (p: Pen) => void, x: { worn?: Worn[]; thumb?: 'top' | 'back' | 'shut'; wide?: number } = {}) {
  within(p, at, () => {
    const sh = lee(at, 0.9), fat = h.slim ? 0.88 : 1, g = x.wide ?? 0, th = x.thumb ?? 'back';
    within(p, { x: 12.6, y: 12.5, turn: -24 }, () => arm(p, h, sh, 3, h.slim ? 4.8 : 5.6));
    const mass: Pt[] = [[3, -9.8], [8.4, -10.6], [12.6, -8.6], [15.4, -3.2], [17, 4], [18.2, 11.4], [12.5, 15.4], [7.4, 13], [4.6, 9.8]];
    p.fill(curve(mass, true), h.skin, { line: 0.75 }); rim(p, mass, 2.6, 1.3, 0.22);
    if (th !== 'top') digit(p, h, { mid: th === 'shut' ? [[8, -7.4], [3.4, -9.4], [-1, -9.6], [-4.2, -8.8]] : [[8, -8.6], [3.4, -11.6], [-1.4, -12.4], [-4.8 - g, -11.8]], w: [5.6, 5, 4.5, 3.7].map((v) => v * fat), nail: th === 'shut' ? undefined : -0.2, creases: [0.66] }, sh);
    what(p);
    if (th === 'top') digit(p, h, { mid: [[9, -7.4], [6, -11.4], [2.4, -14.6], [-1.2, -15.9]], w: [6, 5.2, 4.7, 3.8].map((v) => v * fat), nail: -0.2, creases: [0.66] }, sh);
    const f = (y: number, l: number, w: number, dy = 0): Digit => ({ mid: [[10.4, y + 0.4 + dy], [5.4, y - 0.2 + dy * 0.5], [-1.6 - g, y], [-6 - g + l, y + 0.5]], w: [w * 0.9, w, w * 0.98, w * 0.8].map((v) => v * (h.slim ? 0.94 : 1)), creases: [0.3, 0.72] });
    const ds: Partial<Record<Finger, Digit>> = { little: f(8.2, 1.6, 4.5, -0.4), ring: f(3.9, 0.3, 5), middle: f(-0.9, -0.5, 5.2), index: f(-5.8, 0.2, 5.1) };
    (['little', 'ring', 'middle', 'index'] as Finger[]).forEach((k) => digit(p, h, ds[k]!, [0.3, 1.1]));
    // the knuckles run into the back of the hand
    const kn: Pt[] = [[9, -8], [12, -7.8], [14, -3], [14.6, 4], [13.8, 9.6], [9.4, 9.8], [8.8, 5], [9.4, 0]];
    p.fill(curve(kn, true), h.skin, { line: 0 }); p.shade(curve([[12.6, -7.4], [14.2, -3], [14.8, 4], [14, 9.8], [12.2, 9.8], [12.8, 3], [12.2, -3]], true), 0.2);
    for (const y of [-3.4, 1.5, 6.1]) p.line(`M9.8 ${y}Q8.4 ${y} 7 ${y - 0.1}`, 0.6);
    for (const y of [-5.8, -1, 3.8, 8]) p.line(`M10.6 ${y - 1.3}q1.2 1.1 .2 2.3`, 0.35, h.line, 0.8);
    wear(p, ds, x.worn, { index: 0.5, middle: 0.5, ring: 0.5, little: 0.5 });
  });
}

/** A hand held up with the palm towards you and something flat in it, for you to look at. Drawn for the LEFT of the picture: the fingers come round the left of the thing
 *  and the thumb is on its right. The middle is the middle of the thing, and `hw` and `hh` are half its width and its height. */
export function holdUp(p: Pen, h: HandLook, at: Place, hw: number, hh: number, what: (p: Pen) => void, x: { worn?: Worn[]; tips?: number } = {}) {
  within(p, at, () => {
    const sh = lee(at, 0.9), fat = h.slim ? 0.88 : 1, n = x.tips ?? 4;
    within(p, { x: 1.5, y: hh + 11.5, turn: 3 }, () => arm(p, h, sh, 1.5, h.slim ? 4.9 : 5.7));
    const palm: Pt[] = [[-hw - 1.6, -hh * 0.35], [-hw - 2.6, hh * 0.5], [-hw * 0.9 - 1, hh + 4], [-4.6, hh + 11], [1, hh + 13], [7.2, hh + 11], [hw + 3.4, hh + 2.4], [hw + 3.6, hh * 0.2], [hw * 0.4, -hh * 0.3]];
    p.fill(curve(palm, true), h.skin, { line: 0.75 }); rim(p, palm, 1.6, 1.4, 0.22);
    p.line(curve([[hw * 0.25, hh + 1], [hw * 0.05 + 0.6, hh + 4.4], [2.6, hh + 9]]), 0.35, h.line, 0.7); p.line(curve([[-hw * 0.7, hh + 2.6], [-hw * 0.2, hh + 3.6], [hw * 0.3, hh + 2]]), 0.3, h.line, 0.6);
    const ds: Partial<Record<Finger, Digit>> = {};
    const gap = Math.min(4.9, (hh * 1.5) / 3), top = Math.min(0, hh * 0.35 - gap * 2);
    (['index', 'middle', 'ring', 'little'] as Finger[]).slice(4 - n).forEach((k, i) => { const y = top + gap * (i + 4 - n), w = [5, 5.1, 4.9, 4.3][4 - n + i] * fat; ds[k] = { mid: [[-hw + 0.6, y + 2.2], [-hw - 2, y + 1], [-hw - 0.4, y - 0.1], [-hw + [3.2, 3.9, 3.5, 2.4][4 - n + i], y]], w: [w * 0.9, w, w, w * 0.8], nail: true }; });
    what(p);
    for (const k of ['little', 'ring', 'middle', 'index'] as Finger[]) if (ds[k]) digit(p, h, ds[k]!, [0.35, 0.95]);
    digit(p, h, { mid: [[hw * 0.75 + 2, hh + 3.4], [hw + 2.8, hh * 0.5 + 0.6], [hw + 1.6, -hh * 0.05], [hw - 2, -hh * 0.05 - 3.6]], w: [7.4, 5.8, 5, 4.1].map((v) => v * fat), nail: 0, creases: [0.62] }, sh);
    wear(p, ds, x.worn, { index: 0.5, middle: 0.5, ring: 0.5, little: 0.5 });
  });
}
