// What bottles, glasses, labels, crates and cigars are made of. Everything stands on (0, 0) and a tall bottle is about 88 high.
import { box, C, curve, dark, light, n2, oval, poly, type Pen, type Pt } from '../../../props/kit';
import { at } from '../beasts/pelt';

export type Shape = 'claret' | 'burgundy' | 'champagne' | 'square' | 'squat' | 'tall' | 'rye' | 'flat' | 'jug' | 'moon';
/** Half the width, going up from the foot. Two points the same way apart keep a side straight. */
const SHAPE: Record<Shape, Pt[]> = {
  claret: [[12, 0], [12.6, -3], [12.6, -48], [11.6, -53], [5, -59], [4.2, -64], [4.2, -86]], burgundy: [[13.4, 0], [14, -3], [14, -38], [12.4, -46], [6.4, -60], [4.4, -70], [4.2, -84]],
  champagne: [[14, 0], [15, -3], [15, -38], [13, -48], [6.6, -62], [4.8, -72], [5, -86]], square: [[15, 0], [16, -2], [16, -50], [14.6, -55], [6, -58], [5, -60], [5, -74]], squat: [[18, 0], [20.5, -4], [21, -22], [17, -38], [7, -48], [5, -54], [5, -70]],
  tall: [[10, 0], [10.6, -3], [10.6, -50], [9, -58], [4.4, -68], [3.8, -74], [3.8, -90]], rye: [[13, 0], [14, -3], [14, -46], [12.4, -52], [7, -58], [5.4, -64], [5, -80]], flat: [[17, 0], [18.5, -4], [18.5, -44], [15, -51], [5.4, -55], [4.8, -58], [4.8, -68]],
  jug: [[15, 0], [22, -6], [24, -24], [18, -42], [7, -54], [5, -62], [5, -80]], moon: [[9, 0], [21, -9], [25, -26], [20, -42], [7, -52], [4.8, -58], [4.8, -76]],
};
const r = (x: number) => n2(x);
/** The outline of it: straight where it's straight, and round at the shoulder. */
export function outline(s: Shape, k = 1): string { const q = SHAPE[s].map(([x, y]) => [x * k, y] as Pt), half = (m: number) => { let d = ''; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], soft = Math.abs(a[0] - b[0]) > 1.2 && Math.abs(a[1] - b[1]) > 3; d += soft ? `C${r(m * a[0])} ${r(a[1] + (b[1] - a[1]) * 0.55)} ${r(m * b[0])} ${r(a[1] + (b[1] - a[1]) * 0.55)} ${r(m * b[0])} ${r(b[1])}` : `L${r(m * b[0])} ${r(b[1])}`; } return d; };
  const back = [...q].reverse(); let d = `M${r(-q[0][0])} 0${half(-1)}H${r(back[0][0])}`; for (let i = 1; i < back.length; i++) { const [a, b] = [back[i - 1], back[i]], soft = Math.abs(a[0] - b[0]) > 1.2 && Math.abs(a[1] - b[1]) > 3; d += soft ? `C${r(a[0])} ${r(a[1] + (b[1] - a[1]) * 0.45)} ${r(b[0])} ${r(a[1] + (b[1] - a[1]) * 0.45)} ${r(b[0])} ${r(b[1])}` : `L${r(b[0])} ${r(b[1])}`; } return `${d}Z`; }
export const topOf = (s: Shape) => SHAPE[s][SHAPE[s].length - 1][1];

export type Motif = 'ship' | 'stag' | 'castle' | 'star' | 'sun' | 'crown' | 'anchor' | 'bird' | 'moon' | 'cross' | 'lemon' | 'horse' | 'lion' | 'rose' | 'none';
export function motif(p: Pen, m: Motif, x: number, y: number, s: number, c: string, c2: string = C.gold) {
  at(p, x, y, s, () => {
    const f = (d: string, k = c) => p.fill(d, k, { line: 0 });
    if (m === 'ship') { f('M-9 3H9L6 8H-6Z'); f('M-1 2V-9L-8 1Z', c2); f('M1 2V-10Q9 -4 8 1Z', c2); p.line('M0 3V-11M-10 9.5q2.5 -2 5 0t5 0t5 0t5 0', 0.9, c); }
    if (m === 'stag') { f(curve([[-4, 9], [-4, 1], [-2, -2], [2, -2], [4, 1], [4, 9]], true)); p.line('M-1.6 -2Q-7 -4 -7 -10M-5 -5L-9 -6M-6.6 -8L-4 -10M1.6 -2Q7 -4 7 -10M5 -5L9 -6M6.6 -8L4 -10', 1.1, c); f(poly([[-4, 0], [-8, -1], [-4, 2.4]])); f(poly([[4, 0], [8, -1], [4, 2.4]])); }
    if (m === 'castle') { f('M-10 8V-4h2v2h2v-2h2V2h2V-9h1.4v2h1.2v-2h1.4V2h2V-4h2v2h2v-2h2V8Z'); f('M-1.8 8V4a1.8 1.8 0 0 1 3.6 0V8Z', c2); }
    if (m === 'star') { const q: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? 4 : 10; return [Math.cos(a) * k, Math.sin(a) * k]; }); f(poly(q)); }
    if (m === 'sun') { const q: Pt[] = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, k = i % 2 ? 6 : 10.5; return [Math.cos(a) * k, Math.sin(a) * k]; }); f(poly(q)); p.dot(0, 0, 5, c2); p.dot(-1.7, -1, 0.7, c); p.dot(1.7, -1, 0.7, c); p.line('M-2 1.4Q0 3.2 2 1.4', 0.7, c); }
    if (m === 'crown') { f('M-9 6L-10 -5L-5 0L0 -8L5 0L10 -5L9 6Z'); f(box(-9, 4, 18, 3), c2); for (const [a, b] of [[-10, -6], [0, -9], [10, -6]]) p.dot(a, b, 1.5, c2); }
    if (m === 'anchor') { p.line('M0 -7V8M-4 -3.4H4M-8 2Q-7 8 0 8.6Q7 8 8 2M-10 4L-8 1.6L-5.6 3.6M10 4L8 1.6L5.6 3.6', 1.8, c); p.line('M-2 -9a2 2 0 1 1 4 0a2 2 0 1 1 -4 0', 1.2, c); }
    if (m === 'bird') { f(curve([[-10, 3], [-3, -2], [3, -7], [7, -6], [10, -4], [7, -3], [5, 2], [-1, 5]], true)); f(curve([[-4, -1], [-8, -9], [0, -6], [3, -1]], true), c2); }
    if (m === 'moon') { f('M4 -9A9.4 9.4 0 1 0 8 6A8 8 0 0 1 4 -9Z'); p.dot(6, -2, 1.1, c2); p.dot(9, 1, 0.8, c2); }
    if (m === 'cross') f('M-1.6 -9H1.6V-4H6V-0.8H1.6V9H-1.6V-0.8H-6V-4H-1.6Z');
    if (m === 'lemon') { f(curve([[-10, 1], [-6, -5], [2, -6], [7, -2], [10, 0], [7, 4], [0, 7], [-7, 5]], true), '#e9c93a'); f(curve([[0, -6], [6, -12], [11, -9], [6, -5]], true), C.green); }
    if (m === 'horse') f(curve([[-8, 9], [-6, -1], [-1, -8], [2, -11], [3, -8], [7, -3], [9, 1], [6, 3], [2, 1], [3, 9]], true));
    if (m === 'lion') { const q: Pt[] = Array.from({ length: 20 }, (_, i) => { const a = (i * Math.PI) / 10, k = i % 2 ? 7.4 : 10; return [Math.cos(a) * k, Math.sin(a) * k]; }); f(poly(q)); p.dot(0, 0.6, 5.2, c2); p.dot(-2, -0.6, 0.8, c); p.dot(2, -0.6, 0.8, c); f(poly([[-1.4, 1.6], [1.4, 1.6], [0, 3.2]])); }
    if (m === 'rose') { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - 1.57; p.dot(Math.cos(a) * 4.4, Math.sin(a) * 4.4, 4, c); } p.dot(0, 0, 2.8, c2); }
  });
}
export interface Label { c: string; /** The colour of what's printed on it. */ ink?: string; ink2?: string; m?: Motif; t?: string; t2?: string; /** Its top and bottom, up from the foot, and half its width. */ y?: number; h?: number; w?: number; shape?: 'box' | 'oval' | 'arch' | 'tag' | 'diamond'; band?: string; torn?: boolean; tilt?: number }
export function label(p: Pen, g: Label, w0: number) {
  const w = g.w ?? w0 - 1.6, h = g.h ?? 26, y = -(g.y ?? 10) - h, ink = g.ink ?? C.ink, cy = y + h / 2;
  p.group({ t: g.tilt ? `rotate(${g.tilt} 0 ${cy})` : undefined }, () => {
    const d = g.shape === 'oval' ? oval(0, cy, w, h / 2) : g.shape === 'arch' ? `M${-w} ${y + h}V${y + w * 0.7}Q${-w} ${y} 0 ${y}Q${w} ${y} ${w} ${y + w * 0.7}V${y + h}Z` : g.shape === 'diamond' ? poly([[0, y - 1], [w, cy], [0, y + h + 1], [-w, cy]]) : g.torn ? poly([[-w, y], [w * 0.3, y], [w * 0.5, y + 3], [w, y + 2], [w, y + h - 5], [w * 0.6, y + h - 2], [w * 0.2, y + h], [-w, y + h]]) : box(-w, y, w * 2, h);
    p.fill(d, g.c, { line: 0.9 });
    p.group({ clip: d }, () => { if (g.band) p.fill(box(-w, y + h * 0.66, w * 2, h * 0.2), g.band, { line: 0 }); if (p.lod && g.shape !== 'tag' && g.shape !== 'diamond' && !g.torn) p.line(g.shape === 'oval' ? oval(0, cy, w - 1.5, h / 2 - 1.5) : g.shape === 'arch' ? `M${-w + 1.5} ${y + h - 1.5}V${y + w * 0.7}Q${-w + 1.5} ${y + 1.5} 0 ${y + 1.5}Q${w - 1.5} ${y + 1.5} ${w - 1.5} ${y + w * 0.7}V${y + h - 1.5}Z` : box(-w + 1.4, y + 1.4, w * 2 - 2.8, h - 2.8), 0.5, ink);
      if (g.m && g.m !== 'none') motif(p, g.m, 0, cy - (g.t ? h * 0.14 : 0), Math.min(w / 14, h / 30) * (g.t ? 1 : 1.25), ink, g.ink2 ?? C.gold);
      if (g.t && p.lod === 2) { p.text(0, y + h * (g.m && g.m !== 'none' ? 0.8 : 0.5), g.t, Math.min(h * 0.21, (w * 2.5) / g.t.length), g.band ? C.white : ink, { fontWeight: 700 }); if (g.t2) p.text(0, y + h * (g.m && g.m !== 'none' ? 0.93 : 0.74), g.t2, Math.min(h * 0.13, (w * 2.4) / g.t2.length), ink); } else if (g.t && p.lod) p.line(`M${-w * 0.6} ${y + h * 0.8}h${w * 1.2}`, 1.2, ink);
      p.shade(box(w * 0.5, y - 2, w, h + 4), 0.16); });
  });
}
export interface Bottle { s: Shape; glass: string; /** What's in it, if it can be seen, and how full it is (0 to 1). */ in?: string; full?: number; label?: Label; neck?: Label; top?: 'cork' | 'capsule' | 'foil' | 'wax' | 'cap' | 'stopper' | 'gold' | 'wire'; topC?: string; wide?: number; dust?: boolean; straw?: string; seal?: string; ribs?: string; pear?: boolean; worm?: boolean }
export function bottle(p: Pen, g: Bottle) {
  const w = SHAPE[g.s][2][0] * (g.wide ?? 1), top = topOf(g.s), d = outline(g.s, g.wide ?? 1), nw = SHAPE[g.s][SHAPE[g.s].length - 1][0] * (g.wide ?? 1), c = g.topC ?? C.red;
  if (g.top === 'cork' || g.top === 'wire') p.fill(box(-nw + 0.7, top - 6, nw * 2 - 1.4, 9, 1.4), C.tan, { line: 1.1 }); if (g.top === 'stopper') { p.fill(box(-nw + 1, top - 4, nw * 2 - 2, 6), C.glass, { line: 1 }); p.fill(poly([[-3, top - 3], [-7.5, top - 9], [-4.5, top - 17], [4.5, top - 17], [7.5, top - 9], [3, top - 3]]), C.glass, { line: 1.2 }); p.shade(poly([[1, top - 3], [2, top - 9], [4.5, top - 17], [7.5, top - 9], [3, top - 3]]), 0.2); p.line(`M-7.5 ${top - 9}H7.5`, 0.7); }
  p.fill(d, g.glass, { line: 1.5, o: g.in ? 0.5 : undefined });
  p.group({ clip: d }, () => {
    if (g.in) { const y = top * (g.full ?? 0.86); p.fill(box(-40, y, 80, 100), g.in, { line: 0 }); p.fill(oval(0, y, nw + 0.5, 1.2), light(g.in, 0.35), { line: 0 }); }
    if (g.pear) { p.fill(curve([[0, -42], [5, -37], [6, -28], [12, -18], [10, -7], [0, -4], [-10, -7], [-12, -18], [-6, -28], [-5, -37]], true), '#c9bd55', { line: 1.1 }); p.line('M0 -42Q1 -46 3 -48', 1.4, C.brown); p.fill(curve([[2, -46], [9, -50], [12, -46], [6, -44]], true), C.green, { line: 0.8 }); p.shade(curve([[4, -38], [6, -28], [12, -18], [10, -7], [2, -4], [7, -14], [3, -28]], true), 0.2); }
    if (g.worm) p.line('M-6 -5q3 -4 6 0t6 0', 2.6, C.cream);
    if (g.ribs && p.lod) for (let x = -w; x <= w; x += 4.2) p.line(`M${r(x)} 2V-46`, 0.8, g.ribs);
    p.shade(`M${w * 0.42} 4V${top * 0.55}Q${w * 0.34} ${top * 0.68} ${nw * 0.4} ${top * 0.78}V${top - 4}H60V4Z`, 0.24); p.shine(`M${-w * 0.74} -5V${top * 0.5}Q${-w * 0.7} ${top * 0.62} ${-nw * 0.5} ${top * 0.72}L${-nw * 0.5 + 1} ${top * 0.72}Q${-w * 0.44} ${top * 0.6} ${-w * 0.5} ${top * 0.48}V-5Z`, 0.42);
    if (g.dust) { p.shine(`M${-w} 0V-50Q0 -58 ${w} -50V-44Q${w * 0.2} -50 ${-w * 0.3} -44Q-3 -24 ${-w} 0Z`, 0.3); p.shine(oval(w * 0.5, -5, w * 0.4, 3), 0.25); }
  });
  if (g.straw) { const y = -34, q = curve([[-w - 1.4, y], [0, y - 2.5], [w + 1.4, y], [w + 1.8, -12], [w * 0.8, 1.6], [-w * 0.8, 1.6], [-w - 1.8, -12]], true); p.fill(q, g.straw, { line: 1.4 }); p.group({ clip: q }, () => { if (p.lod) { for (let x = -w - 6; x < w + 6; x += 3.6) p.line(`M${r(x)} -40q2.4 20 0 44`, 0.8, dark(g.straw!, 0.35)); } for (const yy of [-29, -17, -5]) p.line(`M${-w - 3} ${yy}Q0 ${yy + 4} ${w + 3} ${yy}`, 2.6, light(g.straw!, 0.35)); for (const yy of [-29, -17, -5]) p.line(`M${-w - 3} ${yy + 1.7}Q0 ${yy + 5.7} ${w + 3} ${yy + 1.7}`, 0.7, dark(g.straw!, 0.4)); p.shade(box(w * 0.4, -40, w, 46), 0.2); }); }
  if (g.top === 'capsule') { p.fill(box(-nw - 0.5, top - 1.6, nw * 2 + 1, 19, 1), c, { line: 1.2 }); p.shade(box(nw * 0.25, top - 1, nw * 0.9, 18), 0.22); p.line(`M${-nw} ${top + 3}h${nw * 2}`, 0.8, dark(c, 0.4)); }
  if (g.top === 'foil' || g.top === 'gold') { const k = `M${-nw - 1} ${top - 3}Q0 ${top - 8} ${nw + 1} ${top - 3}L${nw + 1.4} ${top + 6}L${nw + 2.6} ${top + 23}L${nw * 0.9} ${top + 20}L0 ${top + 24}L${-nw * 0.9} ${top + 20}L${-nw - 2.6} ${top + 23}L${-nw - 1.4} ${top + 6}Z`; p.fill(k, c, { line: 1.3 }); p.line(`M${-nw - 1.4} ${top + 5}h${nw * 2 + 2.8}`, 1); p.group({ clip: k }, () => { p.shade(box(nw * 0.3, top - 9, 12, 40), 0.22); p.shine(box(-nw * 0.7, top - 4, 1.8, 24), 0.5); }); }
  if (g.top === 'wax') { const k = curve([[-nw - 1.2, top - 3], [0, top - 5], [nw + 1.2, top - 3], [nw + 1.4, top + 12], [nw + 1, top + 21], [nw * 0.3, top + 15], [nw * -0.2, top + 25], [-nw * 0.7, top + 17], [-nw - 1.4, top + 20], [-nw - 1.3, top + 8]], true); p.fill(k, c, { line: 1.3 }); p.shine(box(-nw * 0.7, top, 1.9, 11), 0.5); p.shade(box(nw * 0.3, top - 2, nw * 0.7, 13), 0.24); }
  if (g.top === 'cap') { p.fill(box(-nw - 1.2, top - 5, nw * 2 + 2.4, 9, 1), c, { line: 1.2 }); if (p.lod) p.line(`M${-nw + 1} ${top - 4}v7M0 ${top - 4}v7M${nw - 1} ${top - 4}v7`, 0.6, dark(c, 0.4)); p.shade(box(nw * 0.3, top - 4.6, nw * 0.9, 8), 0.2); }
  if (g.top === 'wire') p.line(`M${-nw} ${top + 5}L${nw - 1} ${top - 6}M${nw} ${top + 5}L${-nw + 1} ${top - 6}M${-nw - 0.6} ${top + 5}h${nw * 2 + 1.2}`, 1, C.silver);
  if (g.label) label(p, g.label, w); if (g.neck) label(p, { h: 7, ...g.neck }, nw + 2.4);
  if (g.seal) { p.dot(w * 0.52, -44, 4.6, g.seal, 1.1); p.dot(w * 0.52, -44, 2.6, light(g.seal, 0.25), 0.6); }
}
export type Cup = 'tumbler' | 'coupe' | 'wine' | 'flute' | 'snifter' | 'shot' | 'cocktail' | 'cordial' | 'highball';
/** Something to drink it out of, with some of it in. The bowl is left empty without a colour. */
export function glass(p: Pen, k: Cup, c?: string, o: { ice?: boolean; olive?: boolean; bubbles?: boolean } = {}) {
  const G = '#e6f0ec', stem = (h: number, w: number) => { p.fill(oval(0, -1.2, w, 2), G, { line: 1.1 }); p.line(`M0 -2V${-h}`, 3); p.line(`M0 -2V${-h}`, 1.5, G); };
  const bowls: Record<Cup, [string, number]> = {
    tumbler: ['M-11 0L-12.5 -24H12.5L11 0Z', -14], shot: ['M-5.6 0L-7.6 -17H7.6L5.6 0Z', -13], highball: ['M-8.6 0L-10 -36H10L8.6 0Z', -28], coupe: ['M-15 -36Q-14 -24 0 -23Q14 -24 15 -36Z', -32.5], wine: ['M-10 -52Q-15 -24 0 -23Q15 -24 10 -52Z', -40], flute: ['M-5.6 -54Q-7.4 -22 0 -20Q7.4 -22 5.6 -54Z', -48], snifter: ['M-9 -42Q-21 -16 0 -11Q21 -16 9 -42Z', -24], cocktail: ['M-16 -40L0 -22L16 -40Z', -36.5], cordial: ['M-6 -32Q-7.6 -17 0 -16Q7.6 -17 6 -32Z', -27],
  }; const [d, y] = bowls[k];
  if (k === 'coupe') stem(23, 9); if (k === 'wine') stem(23, 9.5); if (k === 'flute') stem(20, 7.6); if (k === 'snifter') stem(11, 9); if (k === 'cocktail') stem(22, 9.5); if (k === 'cordial') stem(16, 6.6);
  p.fill(d, G, { line: 1.3, o: 0.55 }); p.group({ clip: d }, () => { if (c) { p.fill(box(-30, y, 60, 60), c, { line: 0 }); p.line(`M-30 ${y}H30`, 1, light(c, 0.45)); } if (k === 'tumbler') p.fill(box(-20, -3.4, 40, 6), G, { line: 0 }); if (o.ice && p.lod) { p.fill(poly([[-7, -15], [0, -17], [2, -9], [-5, -7]]), C.white, { line: 0.8, o: 0.8 }); p.fill(poly([[2, -13], [8, -12], [7, -5], [1, -6]]), C.white, { line: 0.8, o: 0.8 }); } if (o.bubbles && p.lod) for (const [a, b] of [[-3, 6], [2, 3], [0, 10], [4, 8], [-5, 2]]) p.dot(a, y + b, 0.8, C.white); p.shade(box(5, -70, 20, 72), 0.12); });
  p.line(d, 1.2); if (o.olive) { p.line('M-9 -43L5 -29', 1, C.tan); p.dot(0, -33, 2.8, C.moss, 0.9); p.dot(1.2, -33.4, 0.9, C.red); }
  if (k === 'tumbler' && p.lod) p.line('M-7.4 -3.6L-8 -13M-2.6 -3.6V-13M2.6 -3.6V-13M7.4 -3.6L8 -13', 0.7, C.white);
  p.line(k === 'wine' ? 'M-8.6 -45Q-10 -34 -7 -29' : k === 'snifter' ? 'M-9.5 -34Q-12 -25 -8 -18' : k === 'coupe' ? 'M-12 -33Q-10 -28 -6 -26.4' : k === 'tumbler' ? 'M-9.6 -21L-9 -15' : 'M0 0', 1.3, C.white);
}
/** A crate or a case, standing open with whatever is in it. 64 wide, 34 high. `heads` draws one neck, at its foot. */
export function crate(p: Pen, o: { c?: string; w?: number; h?: number; stamp?: (p: Pen) => void; heads?: (p: Pen, i: number) => void; n?: number; straw?: boolean; iron?: boolean }) {
  const c = o.c ?? C.camel, w = o.w ?? 39, h = o.h ?? 38, n = o.n ?? 5; p.fill(poly([[-w + 5, -h - 10], [w - 5, -h - 10], [w, -h], [-w, -h]]), dark(c, 0.6), { line: 1.3 });
  if (o.heads) { for (let i = 0; i < n - 1; i++) at(p, (i - (n - 2) / 2) * ((w * 1.72) / n), -h - 5, 0.9, () => o.heads!(p, i + 9)); for (let i = 0; i < n; i++) at(p, (i - (n - 1) / 2) * ((w * 1.78) / n), -h + 4, 1, () => o.heads!(p, i)); }
  if (o.straw) { const q: Pt[] = []; for (let i = 0; i <= 26; i++) q.push([-w + 2 + (i * (2 * w - 4)) / 26, -h - (i % 2 ? 7 + ((i * 5) % 7) : 1)]); p.fill(poly([...q, [w - 2, -h + 3], [-w + 2, -h + 3]]), C.straw, { line: 0.9 }); }
  const d = box(-w, -h, w * 2, h); p.fill(d, c, { line: 1.5 }); p.group({ clip: d }, () => { const k = Math.round(h / 12.5); for (let i = 1; i < k; i++) { p.line(`M${-w} ${-h + (i * h) / k}H${w}`, 1.4); p.line(`M${-w} ${-h + (i * h) / k + 1.3}H${w}`, 0.7, light(c, 0.4)); } if (p.lod) p.line(`M${-w + 8} ${-h + 5}h14M${w - 30} ${-h + 7}h18`, 0.7, dark(c, 0.3)); p.shade(box(w * 0.55, -h, w, h), 0.2); });
  for (const x of [-w, w - 6]) { p.fill(box(x, -h, 6, h), o.iron ? C.slate : light(c, 0.12), { line: 1.2 }); for (const y of [-h + 4, -4]) p.dot(x + 3, y, 1, C.ink); } o.stamp?.(p);
}
/** One cigar, lying down from (0, 0) to the right. */
export function cigar(p: Pen, len: number, c: string, band?: string, o: { lit?: boolean; w?: number } = {}) {
  const w = o.w ?? 4.6, d = `M0 ${-w * 0.55}Q${-w * 0.9} 0 0 ${w * 0.55}Q${len * 0.5} ${w * 1.12} ${len} ${w * 0.8}V${-w * 0.8}Q${len * 0.5} ${-w * 1.12} 0 ${-w * 0.55}Z`; p.fill(d, c, { line: 1.1 }); p.group({ clip: d }, () => { p.shade(box(-4, w * 0.25, len + 8, w), 0.25); p.shine(box(2, -w * 0.72, len - 4, w * 0.26), 0.28); if (p.lod) for (let x = len * 0.35; x < len; x += 7) p.line(`M${r(x)} ${-w}l4 ${w * 2}`, 0.5, dark(c, 0.35)); });
  if (band) { const x = len * 0.17; p.fill(box(x, -w * 0.96, 5.4, w * 1.92), band, { line: 0.8 }); p.dot(x + 2.7, 0, 1.6, C.gold, 0.5); } if (o.lit) { p.fill(box(len - 1, -w * 0.78, 4, w * 1.56, 1), C.ash, { line: 0.9 }); p.fill(box(len - 2, -w * 0.78, 1.5, w * 1.56), C.orange, { line: 0 }); }
}
/** A box of them with its lid up and a picture inside the lid. Stands on (0, 0), 84 wide. */
export function cigarBox(p: Pen, o: { c?: string; paper: string; cigar?: string; band?: string; m: Motif; t: string; ink?: string; edge?: string; missing?: number }) {
  const c = o.c ?? C.camel, W = 41; p.fill(poly([[-W + 3, -36], [W - 3, -36], [W, -74], [-W, -74]]), c, { line: 1.4 }); const q = poly([[-W + 6, -39], [W - 6, -39], [W - 3.6, -71], [-W + 3.6, -71]]); p.fill(q, o.paper, { line: 1 }); motif(p, o.m, 0, -57, 0.92, o.ink ?? C.wine, C.gold); if (p.lod === 2) p.text(0, -42, o.t, 6.4, o.ink ?? C.wine, { fontWeight: 700, letterSpacing: 0.6 }); for (const k of [-1, 1]) motif(p, 'star', k * 25, -56, 0.42, C.gold, C.gold); p.group({ clip: q }, () => p.shade(box(24, -80, 30, 50), 0.14));
  p.fill(poly([[-W + 3, -36], [W - 3, -36], [W, -20], [-W, -20]]), dark(c, 0.55), { line: 1.3 }); for (let i = 0; i < 9; i++) { if (o.missing === i) continue; const x = -34 + i * 8.5; p.fill(`M${x - 3.9} -20V-34Q${x} -39 ${x + 3.9} -34V-20Z`, o.cigar ?? '#7a4a28', { line: 1 }); p.shade(box(x + 1, -34, 2.7, 14), 0.2); p.fill(box(x - 3.9, -28.4, 7.8, 4), o.band ?? C.red, { line: 0.7 }); p.dot(x, -26.4, 1.2, C.gold); }
  const d = box(-W, -21, W * 2, 21); p.fill(d, c, { line: 1.4 }); p.line(box(-W + 2.4, -18.6, W * 2 - 4.8, 16.2), 2.2, o.edge ?? o.band ?? C.red); p.group({ clip: d }, () => p.shade(box(W * 0.55, -22, W, 24), 0.2)); if (p.lod === 2) p.text(0, -7.6, o.t, 7.6, C.umber, { fontWeight: 700, letterSpacing: 1 }); p.fill(box(-2.4, -23, 4.8, 4.4), C.brass, { line: 0.9 });
}
