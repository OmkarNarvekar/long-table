// Birds: most of them are one bird, on a perch or on a shoulder, with another beak and another tail. The peacock and the rooster are their own.
import { box, C, curve, dark, light, n2, oval, poly, type Body, type Pen, type Pt } from '../../../props/kit';
import { at, beast, coat, eye, lit } from './pelt';

interface Bird { body: string; head: string; wing: string; flight: string; mid?: string; tail: string; tail2?: string; beak: string; kind: 'hook' | 'cone' | 'dagger'; face?: string; breast?: string; len?: number; crest?: string; wattle?: string; cheek?: string; bars?: string; eye?: string; slim?: number; stubby?: boolean; cap?: string; gloss?: string }
/** Side on, facing right. Its feet are at (0, 0), and it is about 70 high. */
function bird(p: Pen, g: Bird) {
  const L = 1.35, len = g.len ?? 26, sl = g.slim ?? 1;
  p.group({ t: 'translate(-52 -77)' }, () => {
    const tl: Pt[] = [[36, 66], [26, 78 + len * 0.3], [22, 78 + len], [29, 80 + len], [40, 78 + len * 0.3], [50, 72]], t = curve(tl, true); p.fill(t, g.tail, { line: L }); if (g.tail2 && p.lod) { p.fill(curve([[43, 70], [33, 78 + len * 0.3], [26, 79 + len * 0.94], [29, 80 + len], [40, 78 + len * 0.3], [50, 72]], true), g.tail2, { line: 0.8 }); }
    if (g.crest) for (let i = 4; i >= 0; i--) p.fill(curve([[54 + i * 2, 8], [44 + i * 3.4, -3 - i * 2.2], [41 + i * 4.4, -9 - i * 2.4], [49 + i * 3.4, -5 - i * 1.4], [61 + i * 1.4, 7]], true), i % 2 ? g.crest : light(g.crest, 0.25), { line: 1 });
    const bd = curve([[46, 12], [57, 5.5], [69, 9], [74.5, 20], [73, 32], [74 * sl, 48], [68 * sl, 64], [56, 75], [44, 72], [37, 60], [36, 42], [41, 26]], true); p.fill(bd, g.body, { line: L });
    p.group({ clip: bd }, () => { if (g.breast) p.fill(curve([[72, 26], [60, 34], [58, 54], [54, 80], [84, 70], [84, 30]], true), g.breast, { line: 0 }); p.fill(curve([[38, 30], [50, 31], [60, 28], [72, 33], [84, 20], [64, -4], [40, 2]], true), g.head, { line: 0 }); if (g.cap) p.fill(curve([[40, 2], [70, 0], [72, 11], [58, 12], [46, 22], [38, 24]], true), g.cap, { line: 0 }); if (g.face) p.fill(curve([[61, 13], [70, 11], [77, 18], [74, 28], [64, 26]], true), g.face, { line: 0 }); });
    lit(p, bd, 50, 32, 21, 42, 0.19); p.group({ clip: bd }, () => p.shine(oval(54, 10.5, 6, 2.4), 0.35));
    const wd = curve([[39, 32], [50, 31], [59, 39], [60, 54], [51, 70], [38, 84], [33, 84], [32, 62], [34, 44]], true); p.fill(wd, g.wing, { line: L });
    p.group({ clip: wd }, () => { if (g.mid) p.fill(curve([[30, 52], [46, 54], [62, 48], [62, 62], [44, 66], [28, 66]], true), g.mid, { line: 0 }); p.fill(curve([[28, 63], [44, 64], [62, 56], [60, 90], [28, 90]], true), g.flight, { line: 0 }); if (p.lod) { p.line('M49 64Q44 76 36 84M55 60Q51 70 42 80M43 65Q39 76 34 82', 0.9, dark(g.flight, 0.5)); p.line('M39 42q3 3 6 0M47 41q3 3 6 0M37 50q3 3 6 0M45 50q3 3 6 0M53 48q3 3 5 0', 0.9, g.bars ?? dark(g.wing, 0.4)); } if (g.bars && p.lod) p.line('M42 14q5 2 8 0M40 20q5 3 9 1M39 26q6 3 10 1M36 56q4 3 7 0M46 57q4 3 7 0', 1.1, g.bars); if (g.gloss) p.shine(curve([[37, 40], [47, 35], [54, 41], [44, 46]], true), 0.22); });
    lit(p, wd, 42, 50, 15, 32, 0.16);
    if (g.kind === 'hook') { p.fill(curve([[71, 24], [77, 25], [78, 30], [72, 31]], true), dark(g.beak, 0.35), { line: 1 }); p.fill(curve([[69, 11], [79, 12], [85, 20], [82, 31], [79, 25], [70, 24.5]], true), g.beak, { line: L }); p.shine(curve([[73, 13.5], [79, 15], [81.5, 20], [76, 17]], true), 0.5); }
    if (g.kind === 'cone') { p.fill(poly([[71, 13], [82, 19.5], [72, 24]]), g.beak, { line: 1.1 }); p.line('M72 19.5H81', 0.8); }
    if (g.kind === 'dagger') { const e = g.stubby ? 87 : 95, q = (e + 70) / 2; p.fill(curve([[70, g.stubby ? 12 : 10.5], [q, 13.4], [e, 21.5], [q + 1, 23.5], [71, 24.5]], true), g.beak, { line: L }); p.line(`M72 18.8Q${q} 19 ${e - 2} 21.4`, 1, light(g.beak, 0.4)); if (!g.stubby) p.shine(curve([[74, 12.5], [82, 14.5], [88, 18], [78, 15.5]], true), 0.3); }
    if (g.cheek) p.dot(66, 23.5, 3.4, g.cheek); if (g.wattle) p.fill(curve([[58, 17], [66, 20], [64, 24], [52, 23], [46, 18], [50, 15.5]], true), g.wattle, { line: 0.9 });
    eye(p, 65, 15.5, 2.3, g.eye ?? '#c9862f');
  });
}
const feet = (p: Pen, x: number, y: number, c: string, s = 1) => { for (const k of [-4, 4]) p.line(`M${n2(x + k * s)} ${n2(y - 3 * s)}v${n2(3 * s)}m${n2(-2.6 * s)} ${n2(2 * s)}q${n2(1 * s)} ${n2(-3 * s)} ${n2(2.6 * s)} ${n2(-2.4 * s)}q${n2(2 * s)} ${n2(-0.4 * s)} ${n2(3 * s)} ${n2(2.4 * s)}`, 2 * s, c); };
const perch = (p: Pen, y: number) => { p.fill(box(14, y, 76, 5.4, 2.6), C.tan, { line: 1.3 }); p.shade(box(15, y + 3, 74, 2.2), 0.25); for (const x of [14, 90]) p.dot(x, y + 2.7, 4.2, C.brass, 1.2); };
const perched = (g: Bird, leg: string = C.slate, s = 1, top = 76) => (p: Pen) => { const y = top; perch(p, y); at(p, 50, y, s, () => bird(p, g)); feet(p, 53, y + 1, leg, s); };
/** On the shoulder at the left of the picture, looking at whoever it belongs to. */
const shoulder = (g: Bird, s: number, leg: string = C.slate) => (p: Pen, b: Body) => { const x = Math.min(b.cx - b.sh * (b.child ? 0.86 : 0.7), b.cx - b.cheek + 4 - s * (g.kind === 'dagger' ? (g.stubby ? 36 : 42) : 32)), y = b.nb + (b.child ? 5 : 6.5); at(p, x, y, s, () => bird(p, g)); feet(p, x + 1, y + 0.2, leg, s); };
const parrot = (g: Bird, s = 0.5, big = 0.92, top = 72) => beast(perched(g, C.slate, big, top), shoulder(g, s));

const MACAW: Bird = { body: C.red, head: '#c5352c', wing: '#c5352c', mid: C.gold, flight: C.sapphire, tail: C.red, tail2: C.sapphire, beak: C.cream, kind: 'hook', face: C.white, len: 22, eye: '#e6c33a' };
const canary: Bird = { body: '#f0c23a', head: '#f3cb4a', wing: '#e0a92c', flight: '#b98a25', tail: '#d29d28', beak: '#e09a6a', kind: 'cone', len: 2, breast: '#f7da72', eye: C.ink };
const budge = (c: string, w: string): Bird => ({ body: c, head: w, wing: w, bars: C.coal, flight: C.coal, tail: dark(c, 0.3), beak: C.straw, kind: 'hook', cheek: C.sapphire, len: 14, breast: light(c, 0.15), eye: C.ink, slim: 0.96 });
const RAVEN: Bird = { body: '#2e3140', head: '#2a2c39', wing: '#333a50', flight: '#22222e', tail: '#22222e', beak: '#1e1b20', kind: 'dagger', len: 6, gloss: '1', eye: '#6b4a2a', slim: 0.98 };
const MYNA: Bird = { body: '#2c2a38', head: '#24222e', wing: '#35324a', flight: '#201e28', mid: C.white, tail: '#201e28', beak: '#e2812c', kind: 'dagger', stubby: true, wattle: C.gold, len: 4, gloss: '1', eye: '#5a3a22' };

/** A brass cage with a dome, and somebody in it. x, y is the middle of its floor; it is 84 high. */
function cage(p: Pen) {
  p.line('M0 -84v-7', 1.6, C.brass); p.line('M-4 -91a4 4 0 1 1 8 0a4 4 0 1 1 -8 0', 2, C.brass); p.fill('M-27 -8V-50Q-27 -82 0 -84Q27 -82 27 -50V-8Z', C.glass, { line: 0, o: 0.35 });
  p.line('M-20 -32H20', 2.6, C.tan); at(p, -1, -33, 0.54, () => bird(p, canary)); feet(p, 0, -32.4, '#c98a6a', 0.55);
  for (const x of [-27, -18, -9, 0, 9, 18, 27]) { const d = `M${x} -8V-50Q${x} -76 ${x * 0.12} -84`; p.line(d, 2.1); p.line(d, 1.05, C.gold); } p.line('M-27 -50H27', 2.6); p.line('M-27 -50H27', 1.4, C.gold);
  p.fill(box(-31, -9, 62, 9, 2), C.brass, { line: 1.3 }); p.shade(box(2, -8.6, 28, 8.2), 0.22); p.shine(box(-28, -7.6, 30, 1.8), 0.5); p.fill(box(18, -22, 10, 7, 1.5), C.white, { line: 1 });
}
/** One of a loft of them, side on, walking about as if he'd paid for it. Feet at (0, 0), about 46 high, facing right. */
function pigeon(p: Pen, c: string, o: { bars?: boolean; white?: boolean; ring?: string } = {}) {
  const L = 1.4, w = o.white ? C.cream : light(c, 0.22); p.line('M-3 0V-9M5 0V-9M-7 1h9M1 1h9', 2.2, '#c25a52'); if (o.ring) p.line('M-3 -4.5v2', 3.4, o.ring);
  p.fill(poly([[-22, -18], [-46, -7], [-45, -2], [-20, -8]]), dark(c, 0.35), { line: L });
  const d = curve([[-30, -14], [-16, -30], [2, -34], [10, -42], [18, -47], [26, -43], [27, -36], [24, -28], [24, -18], [14, -7], [-4, -5], [-20, -8]], true); p.fill(d, c, { line: L });
  p.group({ clip: d }, () => { p.fill(curve([[2, -36], [14, -33], [28, -32], [30, -24], [16, -20], [4, -26]], true), o.white ? C.white : '#4f8a78', { line: 0 }); if (!o.white) p.fill(curve([[6, -25], [18, -21], [30, -25], [28, -17], [14, -16]], true), '#8a5a8c', { line: 0 }); }); lit(p, d, -4, -30, 32, 22, 0.18);
  const v = curve([[-34, -10], [-18, -28], [0, -29], [8, -20], [0, -11], [-16, -8]], true); p.fill(v, w, { line: L }); p.group({ clip: v }, () => { if (o.bars !== false) p.line('M-20 -30L-14 -6M-12 -32L-5 -6', 3.4, dark(c, 0.6)); p.fill(poly([[-40, -14], [-22, -18], [-22, -4], [-40, -2]]), dark(c, 0.45), { line: 0 }); });
  p.fill(poly([[26.5, -41], [34, -37], [26.5, -35.4]]), C.slate, { line: 1 }); p.dot(27.5, -40, 1.6, C.white, 0.6); eye(p, 21.5, -41, 1.9, '#e0752c');
}
function eyeFeather(p: Pen, x: number, y: number, r: number, rot: number) { at(p, x, y, r, () => { p.fill('M0 11Q-9 2 -6 -6Q0 -12 6 -6Q9 2 0 11Z', '#6f8f3a', { line: 0.9 }); p.fill(oval(0, -2, 4.4, 5), C.brass, { line: 0 }); p.fill(oval(0, -2.2, 3.2, 3.7), '#2f8f9a', { line: 0 }); p.fill(oval(0, -1.8, 1.8, 2.2), '#22306a', { line: 0 }); }, { rot }); }
/** His head and neck and the three pins on top, facing left or right. Foot of the neck at (0, 0). */
function peahead(p: Pen) {
  for (const [x, y] of [[-6, -52], [0, -55], [6, -53]]) { p.line(`M1 -41L${x} ${y}`, 1); p.fill(oval(x, y, 2, 2.6), '#2f8f9a', { line: 0.9 }); }
  const d = curve([[-9, 2], [-6, -12], [-5, -26], [-6, -35], [1, -41], [8, -39], [10, -33], [7, -27], [7, -14], [12, 2]], true); p.fill(d, '#2450a0', { line: 1.4 }); lit(p, d, -4, -20, 9, 26, 0.24); p.shine(curve([[-3, -32], [-1, -26], [-2, -12], [-4, -12], [-4, -26]], true), 0.25);
  if (p.lod) p.line('M-5 -8q3 3 6 0q3 3 6 0M-4 -14q3 3 5 0q3 3 5 0M-4 -20q3 3 5 0q2 3 4 0', 0.8, '#57a8b8'); p.fill(curve([[2, -38], [8, -37], [8, -33], [3, -32.6]], true), C.white, { line: 0 }); p.fill(poly([[9.4, -37], [18, -32.6], [9.6, -32]]), C.ash, { line: 1.1 }); eye(p, 5, -35.4, 1.7, '#7a4a22');
}
function rooster(p: Pen) {
  const L = 1.4; for (const [a, c] of [['M26 54Q2 44 6 16Q20 24 32 44Z', '#1f4f4a'], ['M28 50Q12 34 20 10Q32 24 38 44Z', '#2a6a5c'], ['M30 58Q4 60 2 36Q16 40 32 50Z', '#183a3c'], ['M32 62Q12 72 4 58Q16 54 32 56Z', '#1f4f4a']] as const) { p.fill(a, c, { line: L }); }
  p.line('M44 84V96M56 84V96M36 97l8 -3l8 3M49 97l8 -3l8 3M44 90l-6 -2M56 90l-5 -2', 2.4, '#d9a02e');
  const d = curve([[24, 56], [40, 52], [52, 42], [58, 24], [68, 17], [77, 22], [78, 34], [80, 54], [72, 74], [56, 86], [38, 82], [26, 70]], true); p.fill(d, '#8f3a22', { line: L }); p.group({ clip: d }, () => p.fill(curve([[62, 44], [90, 40], [80, 80], [54, 90], [58, 68]], true), '#2c2a30', { line: 0 })); lit(p, d, 48, 50, 30, 36, 0.18);
  const h = coat(p, [[60, 20], [70, 16], [78, 24], [79, 40], [76, 54], [62, 56], [48, 52], [54, 38]], 1.8); p.fill(h, '#dd9636', { line: L }); p.line('M66 30Q64 42 58 52M72 32Q72 44 68 53', 1, '#9a5a1e'); p.fill(curve([[28, 58], [44, 54], [58, 60], [54, 72], [40, 78], [26, 74]], true), '#b5532a', { line: L }); p.fill(curve([[24, 68], [40, 69], [52, 68], [42, 79], [26, 78]], true), '#1f4f4a', { line: L });
  p.fill(curve([[62, 20], [57, 10], [62, 11], [63, 4], [68, 10], [72, 3], [75, 10], [81, 7], [79, 16], [76, 21], [68, 18]], true), C.red, { line: L }); p.fill(curve([[74, 32], [80, 32], [82, 42], [76, 46], [72, 40]], true), C.red, { line: L }); p.fill(oval(71, 27, 5.4, 5), '#c9473c', { line: 0 }); p.fill(poly([[77, 23], [88, 28.5], [77, 32]]), '#e6b84a', { line: 1.1 }); eye(p, 71.5, 25.5, 2.1, '#e6a53a');
}
export const BIRDS = {
  parrot: parrot({ body: '#4b9a46', head: '#58a84c', wing: '#3c8440', mid: C.red, flight: '#2c5d78', tail: '#3c8440', tail2: '#c5452f', beak: C.cream, kind: 'hook', face: '#f0c73f', len: 10, breast: '#77b452', eye: '#e08a2c' }, 0.47),
  bemacaw: parrot(MACAW, 0.5, 0.86), becock: parrot({ body: C.white, head: C.white, wing: C.cream, flight: '#e6dcc2', tail: C.cream, tail2: '#f0d98a', beak: C.slate, kind: 'hook', crest: '#f0c23a', len: 6, eye: '#5a3a2a' }, 0.48, 0.78, 78),
  beraven: beast(perched(RAVEN, C.coal, 0.96, 76), shoulder(RAVEN, 0.46, C.coal)), bemyna: beast(perched(MYNA, '#d99a3a', 0.9, 76), shoulder(MYNA, 0.42, '#d99a3a')),
  canary: beast((p) => at(p, 50, 98, 1, () => cage(p)), (p, b) => at(p, b.cx - 26, 107, 0.52, () => cage(p))),
  bebudg: beast((p) => { perch(p, 76); at(p, 30, 76, 0.66, () => bird(p, budge('#4fa35a', '#e9d24a'))); at(p, 71, 76, 0.66, () => bird(p, budge('#4a93c4', C.white)), { flip: true }); feet(p, 31, 77, C.slate, 0.7); feet(p, 70, 77, C.slate, 0.7); }, (p, b) => { const x = b.cx - b.sh * 0.57, y = b.nb + 5.5; at(p, x - 7, y + 1.5, 0.3, () => bird(p, budge('#4fa35a', '#e9d24a'))); at(p, x + 5, y, 0.3, () => bird(p, budge('#4a93c4', C.white)), { flip: true }); }),
  pigeons: beast((p) => {
    p.fill(box(4, 86, 92, 7, 1), C.tan, { line: 1.3 }); p.fill(poly([[10, 42], [50, 10], [90, 42]]), C.rust, { line: 1.4 }); p.fill(box(16, 42, 68, 44), C.cream, { line: 1.4 }); p.shade(box(66, 42, 18, 44), 0.18); for (const [x, y] of [[27, 48], [60, 48]]) { p.fill(`M${x} ${y + 15}V${y + 7}a6.5 6.5 0 0 1 13 0V${y + 15}Z`, C.umber, { line: 1.1 }); p.fill(box(x - 2, y + 15, 17, 2.6), C.tan, { line: 1 }); } p.fill(`M43.5 35V29a6.5 6.5 0 0 1 13 0V35Z`, C.umber, { line: 1.1 }); p.line('M16 72H84M10 42H90', 1); at(p, 28, 86, 0.58, () => pigeon(p, '#8a97a6', { ring: C.red })); at(p, 72, 86, 0.58, () => pigeon(p, C.white, { white: true, bars: false, ring: C.blue }), { flip: true }); at(p, 50, 86, 0.4, () => pigeon(p, '#a5684a', {}));
  }, (p, b) => at(p, b.cx - b.sh * 0.68, b.nb + 7, 0.5, () => pigeon(p, '#8a97a6', { ring: C.red }))),
  bepeac: beast((p) => p.group({ t: 'translate(6 7) scale(.88)' }, () => {
    const at2 = (r: number, a: number): Pt => [50 + Math.sin(a) * r, 74 - Math.cos(a) * r]; p.fill(curve(Array.from({ length: 13 }, (_, i) => at2(58, -1.75 + i * 0.2917))) + 'L50 80Z', '#2f6a4a', { line: 1.3 }); for (let i = 0; i < 13; i++) { const [x, y] = at2(54, -1.72 + i * 0.2867); p.line(`M50 74L${n2(x)} ${n2(y)}`, 0.9, '#8fa84a'); }
    for (const [r, n, s] of [[54, 13, 0.72], [39, 10, 0.62], [26, 7, 0.5]] as const) for (let i = 0; i < n; i++) { const a = -1.66 + (3.32 * i) / (n - 1), [x, y] = at2(r, a); eyeFeather(p, x, y, s, (a * 180) / Math.PI); }
    p.line('M44 84V96M56 84V96M37 97l7 -3l7 3M49 97l7 -3l7 3', 2.2, C.slate); const d = curve([[38, 62], [50, 54], [62, 62], [66, 76], [58, 88], [42, 88], [34, 76]], true); p.fill(d, '#1f4a94', { line: 1.4 }); lit(p, d, 44, 66, 18, 20, 0.24); if (p.lod) p.line('M40 70q4 4 8 0q4 4 8 0M39 77q4 4 8 0q4 4 8 0M43 83q4 3 7 0q4 3 7 0', 0.9, '#57a8b8'); at(p, 49, 64, 0.95, () => peahead(p));
  }), undefined, (p, b) => { const x = b.cx - 29; for (const [dx, dy, s, r] of [[-7, -45, 1, -10], [1, -57, 1, 2], [9, -66, 1, 10]] as const) { p.line(`M${n2(x)} ${n2(b.nb + 8)}Q${n2(x + dx * 0.4)} ${n2(b.nb + dy * 0.6)} ${n2(x + dx)} ${n2(b.nb + dy)}`, 1, '#6f8f3a'); eyeFeather(p, x + dx, b.nb + dy, s * 0.8, r); } at(p, x, b.nb + 12, 0.82, () => peahead(p)); }),
  berooster: beast(rooster, (p, b) => at(p, b.cx - 46, 64, 0.5, () => rooster(p))),
};
