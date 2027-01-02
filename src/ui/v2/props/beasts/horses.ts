// Horses: by themselves, and looking in over somebody's shoulder.
import { both, C, curve, dark, light, oval, poly, type Body, type Pen, type Pt } from '../../../props/kit';
import { at, beast, coat, eye, lit } from './pelt';

interface Horse { c: string; mane: string; muzzle: string; blaze?: 'star' | 'stripe' | 'bald'; strap: string; band?: string; blinkers?: string; hat?: boolean; rosette?: string; fringe?: boolean; plait?: boolean; braid?: string; dapple?: boolean; eye?: string }
/** Full face, ears up. (0, 0) is between the eyes and it is about 84 from the ears to the lip. */
function face(p: Pen, g: Horse) {
  const L = 1.5; for (const k of [-1, 1]) { const q: Pt[] = [[k * 3.5, -20], [k * 5, -32], [k * 10, -41], [k * 13, -31], [k * 12, -18]]; p.fill(curve(q, true), g.c, { line: L }); p.fill(curve([[k * 6.5, -22], [k * 7.5, -31], [k * 10, -35.5], [k * 10.8, -29], [k * 10, -20]], true), dark(g.c, 0.55), { line: 0 }); }
  const d = curve(both([[0, -24], [9, -22], [15, -10], [15.5, 0], [12.5, 14], [9.5, 27], [10.5, 36], [9.5, 43], [5, 47], [0, 48]], 0), true); p.fill(d, g.c, { line: L });
  p.group({ clip: d }, () => {
    p.fill(curve([[-16, 33], [-6, 28], [0, 27], [6, 28], [16, 33], [16, 54], [-16, 54]], true), g.muzzle, { line: 0 }); if (g.dapple && p.lod) for (const [x, y, r] of [[-10, 5, 2], [-9, 13, 1.7], [10, 8, 2], [9, 16, 1.6], [-11, -12, 1.8], [11, -13, 1.9], [-7, 21, 1.5]]) p.dot(x, y, r, light(g.c, 0.35));
    if (g.blaze === 'star') p.fill(poly([[0, -12], [3, -5], [0, 4], [-3, -5]]), C.white, { line: 0 }); if (g.blaze === 'stripe') p.fill(curve([[0, -16], [3.4, -8], [1.8, 8], [2.6, 26], [5, 36], [-4, 36], [-2, 22], [-2.2, 6], [-3.6, -8]], true), C.white, { line: 0 }); if (g.blaze === 'bald') p.fill(curve([[0, -20], [7, -10], [6, 8], [7, 28], [9, 40], [-9, 40], [-7, 28], [-6, 8], [-7, -10]], true), C.white, { line: 0 });
  });
  lit(p, d, -6, 4, 16, 46, 0.22); p.line('M-6.5 6Q-5 18 -6 27M6.5 6Q5 18 6 27', 0.8, dark(g.c, 0.4));
  for (const k of [-1, 1]) { eye(p, k * 11.6, -2, 2.9, g.eye ?? '#5a3520'); p.line(`M${k * 7.6} ${-3}Q${k * 11} ${-8} ${k * 15} ${-3.6}`, 1.2); p.fill(curve([[k * 4, 36], [k * 6, 33], [k * 8.4, 35], [k * 7.6, 39.5], [k * 5, 39.5]], true), C.ink, { line: 0 }); } p.line('M-6 44Q0 46.6 6 44', 1);
  if (g.blinkers) for (const k of [-1, 1]) p.fill(curve([[k * 9, -9], [k * 17, -12], [k * 20, -2], [k * 16, 7], [k * 11, 5], [k * 14, -2]], true), g.blinkers, { line: 1.3 });
  const s = (q: string) => { p.line(q, 4); p.line(q, 2.5, g.strap); }; s('M-12 -14Q0 -11 12 -14'); s('M-10.6 23Q0 27 10.6 23'); s('M-13 -13Q-15 6 -10.6 23M13 -13Q15 6 10.6 23'); if (g.band) { const q = 'M-11 -13.6Q0 -10.8 11 -13.6'; p.line(q, 2.6, g.band); } for (const k of [-1, 1]) { p.dot(k * 10.8, 23, 2, C.brass, 0.8); p.dot(k * 13, -13, 1.8, C.brass, 0.8); } if (g.rosette) ros(p, 16, -12, 0.5, g.rosette);
  const f = coat(p, g.plait ? [[-3, -27], [3, -27], [2.6, -18], [0, -13], [-2.6, -18]] : [[-6, -25], [0, -30], [6, -25], [7, -13], [3, g.fringe ? 3 : -7], [-3, g.fringe ? 5 : -5], [-7, -12]], g.plait ? 0 : 1.6); p.fill(f, g.mane, { line: 1.2 }); if (p.lod && !g.plait) p.line('M-2 -25Q-4 -15 -3 -7M3 -25Q4 -16 3 -9', 0.8, light(g.mane, 0.3));
  if (g.hat) { p.fill(curve([[-25, -19], [-10, -25], [10, -25], [25, -19], [12, -14], [-12, -14]], true), C.straw, { line: 1.4 }); p.fill(curve([[-12, -21], [-9, -36], [0, -39], [9, -36], [12, -21], [0, -18]], true), C.straw, { line: 1.4 }); p.fill(poly([[-11.6, -25], [0, -22.4], [11.6, -25], [12.2, -20.5], [0, -17.6], [-12.2, -20.5]]), C.red, { line: 0.9 }); if (p.lod) p.line('M-8 -33q8 3 16 0M-9 -29q9 3 18 0', 0.7, C.camel); p.dot(-9, -22, 3, C.gold, 1); p.dot(-9, -22, 1.2, C.brown); }
}
/** The best thing that can be in a picture of somebody: a horse that has come to see what's going on. */
const behind = (g: Horse, s = 0.74) => (p: Pen, b: Body) => at(p, b.cx - 29.5, b.child ? 62 : 58, s, () => {
  const n: Pt[] = [[-10, -22], [-19, -4], [-22, 22], [-28, 90], [30, 90], [16, 20], [10, -18]], d = curve(n, true); p.fill(d, g.c, { line: 1.4 }); lit(p, d, -14, 10, 15, 60, 0.3); const m = coat(p, [[-8, -26], [-16, -14], [-20, 4], [-23, 30], [-25, 62], [-17, 50], [-15, 20], [-12, 0]], g.plait ? 0 : 2.4); p.fill(m, g.mane, { line: 1.2 }); face(p, g);
}, { rot: 4 });
function ros(p: Pen, x: number, y: number, s: number, c: string) { at(p, x, y, s, () => { p.fill(poly([[-5, 4], [-9, 26], [-4, 22], [-1, 27], [1, 5]]), dark(c, 0.15), { line: 1.2 }); p.fill(poly([[0, 5], [4, 27], [6, 21], [11, 24], [6, 3]]), c, { line: 1.2 }); const r: Pt[] = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, q = i % 2 ? 9 : 11.4; return [Math.cos(a) * q, Math.sin(a) * q]; }); p.fill(poly(r), c, { line: 1.3 }); p.dot(0, 0, 5.4, C.cream, 1); if (p.lod) p.text(0, 3.4, '1', 9, C.ink, { fontWeight: 700 }); }); }
/** Side on, the head and the neck, looking right. */
function bust(p: Pen, g: Horse) {
  const L = 1.5; p.fill(curve([[48, 16], [51, 4], [55, 1], [58, 14]], true), dark(g.c, 0.3), { line: L });
  const d = curve([[42, 17], [44, 4], [49, 1], [53, 13], [62, 21], [72, 37], [83, 55], [91, 64], [92, 73], [86, 79], [77, 77], [70, 73], [62, 66], [55, 64], [51, 72], [55, 86], [60, 99], [6, 99], [7, 74], [15, 47], [28, 25]], true); p.fill(d, g.c, { line: L });
  p.group({ clip: d }, () => {
    p.fill(curve([[82, 54], [98, 62], [96, 84], [76, 80], [76, 64]], true), g.muzzle, { line: 0 }); if (g.blaze) p.fill(curve(g.blaze === 'star' ? [[60, 18], [66, 26], [70, 36], [64, 31], [59, 24]] : [[56, 14], [66, 24], [78, 44], [92, 62], [86, 62], [72, 46], [62, 30]], true), C.white, { line: 0 });
    if (g.dapple && p.lod) for (const [x, y, r] of [[24, 52, 3], [33, 44, 2.6], [30, 62, 3.2], [20, 68, 3], [40, 58, 2.8], [38, 74, 3], [26, 80, 3.2], [46, 82, 2.8], [14, 84, 2.8], [56, 48, 2.4], [63, 54, 2], [50, 40, 2.2], [60, 38, 1.8]]) p.dot(x, y, r, light(g.c, 0.35));
    p.shade(curve([[96, 70], [84, 66], [70, 62], [58, 54], [46, 56], [42, 70], [44, 99], [80, 104], [100, 90]], true), 0.22); p.shine(curve([[20, 44], [30, 28], [34, 30], [24, 50], [16, 70], [14, 66]], true), 0.2);
  });
  p.line('M42 52Q43 64 54 64.5M66 44L76 60', 1, dark(g.c, 0.45));
  if (g.plait) { for (let i = 0; i < 7; i++) { const t = i / 6, x = 38 - 30 * t + 4 * Math.sin(t * 3), y = 15 + 66 * t - 9 * Math.sin(t * 3.1); p.dot(x, y, 4.2, g.mane, 1.2); if (g.braid) p.line(`M${x - 2.4} ${y}h4.8`, 1.6, g.braid); } p.fill(curve([[46, 8], [56, 12], [58, 20], [50, 18]], true), g.mane, { line: 1.1 }); }
  else { const m = coat(p, [[45, 5], [36, 12], [24, 22], [12, 42], [4, 68], [3, 92], [12, 90], [18, 72], [26, 50], [36, 34], [44, 20]], 2.6); p.fill(m, g.mane, { line: 1.3 }); if (p.lod) p.line('M36 16Q24 34 20 50M26 26Q14 48 11 70M18 42Q9 64 8 84', 1, light(g.mane, 0.3)); p.fill(coat(p, [[45, 4], [54, 8], [61, 22], [58, 30], [52, 20]], 1.4), g.mane, { line: 1.2 }); }
  eye(p, 61, 31, 3, g.eye ?? '#5a3520'); p.line('M56.6 29Q60 24.6 66 28.6', 1.3); p.fill(oval(87.4, 64.5, 2.2, 2.8), C.ink, { line: 0 }); p.line('M91 73.6Q84 74 80 70.5', 1.1);
  const s = (q: string, c = g.strap) => { p.line(q, 4.6); p.line(q, 3, c); }; s('M44 16Q46 30 52 44Q60 58 72 72'); s('M72 72Q79 62 79 50'); s('M45 18Q54 24 60 19', g.band ?? g.strap); s('M43 19Q40 44 54 62'); p.dot(53, 44, 2.6, C.brass, 0.9); p.dot(72, 71, 3.6, C.brass, 1.1); p.dot(72, 71, 1.6, g.muzzle, 0.7); s('M72 73Q58 84 30 88');
  if (g.blinkers) { const q = curve([[40, 18], [52, 14], [62, 22], [66, 33], [62, 42], [55, 44], [52, 34], [47, 30], [44, 42], [38, 34]], true); p.fill(q, g.blinkers, { line: 1.3 }); p.fill(curve([[56, 24], [66, 28], [66, 37], [58, 39], [60, 31]], true), light(g.blinkers, 0.2), { line: 1.2 }); eye(p, 64, 31, 2, g.eye ?? '#5a3520'); }
  if (g.rosette) ros(p, 42, 30, 0.86, g.rosette);
}
const still = (p: Pen, g: Horse) => at(p, 2.5, 4, 0.955, () => bust(p, g));
/** All of a horse, standing, looking right. `fat` is a pony. */
function whole(p: Pen, g: Horse, o: { fat?: boolean; blanket?: string } = {}) {
  const L = 1.4, leg = (x: number, y: number, c: string, back: boolean) => { p.fill(curve(back ? [[x, y], [x + 9, y], [x + 6, y + 14], [x + 7, 90], [x + 9, 94], [x + 1, 94], [x + 1.6, y + 16], [x - 3, y + 8]] : [[x, y], [x + 8, y], [x + 7, y + 14], [x + 6.4, 90], [x + 9, 94], [x + 1, 94], [x + 1.4, y + 14]], true), c, { line: L }); p.fill(poly([[x + 1, 91], [x + 7.6, 91], [x + 9.6, 96], [x, 96]]), C.coal, { line: 1 }); };
  const t = coat(p, [[14, 44], [6, 50], [2, 66], [3, 82], [9, 86], [12, 70], [17, 54]], 2.4); p.fill(t, g.mane, { line: 1.2 }); leg(25, 66, dark(g.c, 0.32), true); leg(56, 66, dark(g.c, 0.32), false);
  const by = o.fat ? 79 : 70, d = curve([[12, 52], [18, 40], [34, 41], [50, 42], [60, 33], [68, 19], [77, 11], [84, 14], [92, 26], [97, 32], [95, 39], [88, 40], [80, 34], [77, 42], [74, 56], [68, 70], [52, by], [32, by], [16, 70]], true); p.fill(d, g.c, { line: L }); p.group({ clip: d }, () => { if (g.blaze) p.fill(curve([[80, 10], [90, 22], [100, 34], [92, 32], [84, 20]], true), C.white, { line: 0 }); p.fill(curve([[92, 30], [100, 30], [98, 44], [86, 42]], true), g.muzzle, { line: 0 }); p.shade(curve([[8, 62], [24, 66], [46, 68], [64, 58], [72, 42], [80, 30], [100, 36], [80, 96], [10, 96]], true), 0.22); p.shine(curve([[20, 45], [32, 45], [46, 47], [30, 49]], true), 0.28); });
  if (o.blanket) { const q = curve([[14, 46], [24, 39], [44, 41], [57, 36], [64, 46], [62, 72], [40, 78], [15, 72]], true); p.fill(q, o.blanket, { line: L }); p.group({ clip: q }, () => { p.line('M10 68Q40 74 66 66', 3, C.cream); }); lit(p, q, 30, 48, 32, 24, 0.18); }
  leg(14, 64, g.c, true); leg(62, 62, g.c, false); p.fill(curve([[73, 16], [73, 5], [77, 3], [80, 13]], true), g.c, { line: 1.3 });
  const m = coat(p, [[78, 8], [70, 11], [62, 22], [54, 36], [52, 48], [60, 48], [66, 36], [74, 22]], 2.2); p.fill(m, g.mane, { line: 1.2 }); p.fill(coat(p, [[77, 7], [84, 11], [88, 21], [83, 22], [78, 15]], 1.3), g.mane, { line: 1 }); if (p.lod) p.line('M70 14Q62 28 58 44M76 12Q70 26 63 40', 0.9, light(g.mane, 0.3)); eye(p, 85, 21, 1.9, '#5a3520'); p.dot(94.4, 33, 1, C.ink);
  const s = 'M79 14Q84 26 89 37M89 37Q92 32 92 27M80 15L87 15'; p.line(s, 2.8); p.line(s, 1.6, g.strap);
}
function sulky(p: Pen, g: Horse) { at(p, 0, 0, 1, () => p.group({ t: 'translate(25 7) scale(.76)' }, () => { whole(p, g); p.fill(curve([[24, 41], [30, 40], [32, 78], [27, 79]], true), C.red, { line: 1.2 }); p.line('M28 58Q48 62 74 50', 3.6); p.line('M28 58Q48 62 74 50', 2.2, C.red); })); for (const [w, c] of [[2.6, C.ink], [1.4, C.cream]] as const) p.line('M12 79a13 13 0 1 0 26 0a13 13 0 1 0 -26 0', w, c); if (p.lod) p.line('M25 66V92M12 79H38M16 70L34 88M34 70L16 88', 0.8, C.ash); p.line('M25 79L16 60L78 52', 3.6); p.line('M25 79L16 60L78 52', 2, C.gold); p.fill(curve([[6, 56], [18, 56], [22, 60], [12, 63]], true), C.navy, { line: 1.3 }); p.dot(25, 79, 2.6, C.gold, 1); }

const BAY = '#7c4526', H: Record<string, Horse> = {
  pony: { c: '#b98a55', mane: C.cream, muzzle: '#d9bd90', blaze: 'star', strap: C.red, fringe: true },
  trotter: { c: '#5b3626', mane: '#2b2023', muzzle: '#3a2622', blaze: 'star', strap: C.coal, blinkers: C.red },
  racehorse: { c: BAY, mane: '#2a1d1a', muzzle: '#3d241b', blaze: 'stripe', strap: '#3a2018', band: C.white, plait: true, braid: C.gold, rosette: C.sapphire },
  bequart: { c: '#a8642f', mane: '#c98a48', muzzle: '#c48c5a', blaze: 'bald', strap: C.green, eye: '#5a3520' },
  besteep: { c: '#8d8f98', mane: '#dcdcd8', muzzle: '#5c5c66', strap: '#4a2c1c', band: C.orange, dapple: true },
  bemilk: { c: C.cream, mane: '#cdbb98', muzzle: '#d8a99a', strap: C.brown, hat: true, fringe: true },
  bestud: { c: '#272129', mane: '#17131a', muzzle: '#453a42', blaze: 'star', strap: C.ruby, band: C.gold, plait: true, braid: C.ruby, rosette: C.gold },
};
export const HORSES = {
  pony: beast((p) => whole(p, H.pony, { fat: true }), undefined, behind(H.pony, 0.72)), trotter: beast((p) => sulky(p, H.trotter), undefined, behind(H.trotter)), racehorse: beast((p) => still(p, H.racehorse), undefined, behind(H.racehorse)),
  bequart: beast((p) => { whole(p, H.bequart, { blanket: C.green }); p.fill(poly([[5, 26], [30, 21], [32, 33], [7, 38]]), C.cream, { line: 1.2 }); p.line('M18 34L20 45', 1); p.text(19, 33, '1/4', 9.5, C.red, { fontWeight: 700, transform: 'rotate(-11 19 30)' }); }, undefined, behind(H.bequart)),
  besteep: beast((p) => still(p, H.besteep), undefined, behind(H.besteep)), bemilk: beast((p) => at(p, 50, 45, 1.06, () => { const n = curve([[-14, -16], [-22, 10], [-28, 50], [28, 50], [22, 10], [14, -16]], true); p.fill(n, H.bemilk.c, { line: 1.4 }); lit(p, n, -12, 10, 20, 50, 0.24); face(p, H.bemilk); }), undefined, behind(H.bemilk, 0.72)), bestud: beast((p) => still(p, H.bestud), undefined, behind(H.bestud)),
};
