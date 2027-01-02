// Caps, hats without a brim, and hats that came with a job.
import { C, type Cloth, type Props, type Pt } from '../../../props/kit';
import { band, bow, brim, curls, dark, feather, L, light, make, ring, shag, stitch, stone, sym, type Block, type Make } from './block';

/** A soft cap with a peak. `puff`: how far it hangs over. */
const soft = (o: { f: Cloth | string; puff: number; T: number; lop?: number; panels?: number; button?: string; peak: string | Cloth; tilt?: number; snap?: boolean; seam?: string; band?: string }): Make => ({
  tall: o.T + 2, reach: 20 + o.puff + 2, deep: 8, tilt: o.tilt ?? -4, lean: -6, cast: 0.34, depth: 7,
  draw(h) {
    const P = o.puff, T = o.T, lop = o.lop ?? 2, c = typeof o.f === 'string' ? o.f : o.f.c, q: Pt[] = [[-19.6, 1.5], [-20 - P * 0.8, -3.4], [-20 - P, -8], [-17 - P * 0.6, -T * 0.74], [-9, -T * 0.96], [lop, -T - 0.4], [12, -T * 0.94], [17.6 + P * 0.66, -T * 0.72], [20 + P, -7], [20 + P * 0.8, -2.6], [19.6, 1.5]], d = h.c(o.snap ? [...q, [10, 2.4], [0, 2.9], [-10, 2.4], [-19.6, 1.5]] : q) + 'Z';
    const pc = typeof o.peak === 'string' ? o.peak : o.peak.c, e = o.snap ? 1.2 : 0, v = h.c([[-19, -0.4], [-10, -2.8], [0, -3.6], [10, -2.8], [19, -0.4], [19, -0.4], [19.4 - e, 4.2], [11, 7.2], [0, 8.2], [-11, 7.2], [-19.4 + e, 4.2], [-19, -0.4]], true);
    const peak = () => { h.cloth(v, o.peak, 0); h.in(v, () => { h.shade(h.c([[-18, -1], [0, -3.4], [18, -1], [20, 7], [13, 5], [7, 0.8 + e * 1.6], [-6, -0.4 + e * 1.6]], true), 0.24); stitch(h, [[-18, 3.4], [-10, 5.9], [0, 6.8], [10, 5.9], [18, 3.4]], light(pc, 0.5)); }); h.line(v, 0.95); };
    if (o.snap) peak();
    h.solid(d, o.f, { sh: 11, inside: () => {
      if (o.panels) for (let i = 0; i < o.panels; i++) { const t = (i + 0.5) / o.panels * 2 - 1; h.line(h.c([[lop, -T + 0.6], [lop + t * (14 + P), -T * 0.68], [t * (22 + P), -3]]), 0.5, dark(c, 0.55)); }
      h.shade(h.c([[-20 - P, -5], [-15, -5.4], [-4, -7.4], [8, -6.6], [20 + P, -4], [20, 3], [-20, 3]], true), 0.24);
      if (h.mid && !o.panels) { h.line(h.c([[-18 - P * 0.6, -9], [-10, -8.4], [-3, -5.6]]), 0.4, dark(c, 0.6), 0.8); h.line(h.c([[19 + P * 0.5, -9], [12, -9], [5, -6]]), 0.4, dark(c, 0.6), 0.8); }
    } });
    if (o.band) h.fill(h.c([[-19.8, -4], [0, -2], [19.8, -4], [19.8, 1], [0, 2.4], [-19.8, 1]], true), o.band, 0.7);
    if (o.button) h.fill(h.o(lop, -T - 0.2, 2, 1.1), o.button, 0.7);
    if (!o.snap) peak();
  },
});
/** A cap with a hard dome and a long peak. */
const ball = (o: { c: string; peak: string; front?: string; side?: string; flat?: boolean; T?: number; tilt?: number; drop?: number; button?: string; badge?(h: Block): void; back?: Make['back'] }): Make => ({
  tall: (o.T ?? 20) + 2, reach: 24, deep: 9, tilt: o.tilt ?? -3, lean: -7, cast: 0.34, depth: 8, drop: o.drop ?? 1, back: o.back,
  draw(h) {
    const T = o.T ?? 20, d = h.c([[-20.4, 3], [-20.6, -5], [-18, -T * 0.64], [-11, -T * 0.94], [0, -T], [11, -T * 0.94], [18, -T * 0.64], [20.6, -5], [20.4, 3]]) + 'Z';
    h.solid(d, o.side ?? o.c, { inside: () => {
      if (o.side && h.mid) { let n = ''; for (let i = -24; i < 24; i += h.fine ? 1.5 : 2.6) n += h.q([[i, 4], [i, -30]], false) + h.q([[-24, i * 0.8 - 12], [24, i * 0.8 - 12]], false); h.line(n, 0.3, dark(o.side, 0.5), 0.8); }
      h.fill(h.c([[-14, 3], [-13.4, -7], [-9, -T * 0.82], [0, -T - 1], [9, -T * 0.82], [13.4, -7], [14, 3]]) + 'Z', o.front ?? o.c, 0.45);
      h.line(h.c([[0, -T], [0, -T * 0.5], [0, 0]]), 0.35, dark(o.front ?? o.c, 0.5)); stitch(h, [[-12.4, -4], [-8.4, -T * 0.78]], light(o.c, 0.4)); stitch(h, [[12.4, -4], [8.4, -T * 0.78]], light(o.c, 0.4));
      if (h.mid) for (const g of [-1, 1]) h.fill(h.o(g * 9.6, -T * 0.72, 0.6), dark(o.c, 0.6), 0);
    } });
    h.fill(h.o(0, -T - 0.1, 1.8, 0.9), o.button ?? o.peak, 0.7); o.badge?.(h);
    const v = o.flat ? h.c([[-19, -1], [-10, -3.4], [0, -4.2], [10, -3.4], [19, -1], [21.6, 3], [21.6, 3], [12, 4.4], [0, 5], [-12, 4.4], [-21.6, 3], [-21.6, 3]], true) : h.c([[-18, -2], [-10, -4.6], [0, -5.4], [10, -4.6], [18, -2], [20.6, 3], [19.6, 6.4], [19.6, 6.4], [11, 3.6], [0, 2.6], [-11, 3.6], [-19.6, 6.4], [-19.6, 6.4], [-20.6, 3]], true);
    h.fill(v, o.peak, 0); h.in(v, () => { h.shade(h.c([[6, -6], [22, -4], [24, 8], [14, 5], [10, 0]], true), 0.26); if (h.fine) for (const k of [0, 1.5]) h.line(h.c([[-18, 1.4 + k - (o.flat ? 1 : 0)], [-9, -1.4 + k], [0, -2.2 + k], [9, -1.4 + k], [18, 1.4 + k - (o.flat ? 1 : 0)]]), 0.25, light(o.peak, 0.4), 0.8); }); h.line(v, 0.95);
  },
});
/** A knitted hat, at the eyebrows. */
const wool = (o: { c: string; cuff: string; T: number; stripe?: string; top?(h: Block): void; slouch?: number }): Make => ({
  at: 'brow', drop: -4, tall: o.T + (o.top ? 9 : 1), reach: 25, deep: 6, cast: 0.22, depth: 4, lean: -4,
  draw(h) {
    const s = o.slouch ?? 0, d = h.c([[-21, 2], [-21.6, -8], [-18.6, -o.T * 0.66], [-10, -o.T * 0.95], [0 + s, -o.T], [10 + s, -o.T * 0.95], [18.8 + s * 0.4, -o.T * 0.66], [21.6, -8], [21, 2]]) + 'Z'; o.top?.(h);
    h.solid(d, { c: o.c, weave: 'knit', size: 0.9 }, { inside: () => { if (o.stripe) for (const v of [-15.6, -12]) h.line(h.c([[-22, v], [0, v + 1.6], [22, v]]), 1.9, o.stripe); if (h.mid) for (let i = -3; i <= 3; i++) h.line(h.c([[s + i * 1.4, -o.T], [i * 5 + s * 0.4, -o.T * 0.66], [i * 6.4, 0]]), 0.35, dark(o.c, 0.5), 0.8); } });
    const k = h.c([[-22.2, -6.4], [0, -4.4], [22.2, -6.4], [22.8, 0], [22, 3], [0, 5], [-22, 3], [-22.8, 0]], true); h.fill(k, o.cuff, 0);
    h.in(k, () => { if (h.mid) for (let i = -22; i <= 22; i += h.fine ? 1.9 : 3.4) h.line(h.q([[i, -8], [i, 7]], false), 0.45, dark(o.cuff, 0.45)); h.shade(h.q([[11, -10], [30, -10], [30, 10], [12, 10]]), 0.26); }); h.line(k, 0.95);
  },
});
/** An officer's sort of cap. */
const peaked = (o: { c: string; band: string; peak: string; wide?: number; badge?(h: Block): void; cord?: string; tilt?: number; soft?: boolean }): Make => ({
  tall: 20, reach: 29, deep: 8, tilt: o.tilt ?? -3, lean: -6, cast: 0.34, depth: 8, drop: 0.6,
  draw(h) {
    const W = o.wide ?? 26, d = h.c([[-19.6, -5], [-W, -11], [-W - 0.4, -13.6], [-15, -17.4], [0, -18.6], [15, -17.4], [W + 0.4, -13.6], [W, -11], [19.6, -5]]) + 'Z';
    h.solid(d, o.c, { sh: 12, inside: () => { h.shade(h.c([[-W, -11.6], [0, -9], [W, -11.6], [20, -3], [-20, -3]], true), 0.2); if (h.mid) h.line(h.c([[-W, -12.4], [0, -10.8], [W, -12.4]]), 0.4, dark(o.c, 0.5)); } });
    const b = h.c([[-19.8, -7.4], [0, -5], [19.8, -7.4], [20, 1.6], [0, 2], [-20, 1.6]], true); h.solid(b, o.band, { sh: 10, lit: false }); o.badge?.(h);
    const v = h.c([[-18, -1], [-9, 0.6], [0, 1], [9, 0.6], [18, -1], [18, -1], [17, 4], [9, 7.6], [0, 8.6], [-9, 7.6], [-17, 4], [-18, -1]], true); h.fill(v, o.peak, 0); h.in(v, () => { h.shade(h.c([[5, 0], [20, -2], [20, 9], [6, 9], [9, 4]], true), 0.24); h.shine(h.c([[-14, 2], [-8, 4.2], [-2, 5], [-8, 5.4], [-13.4, 3.6]], true), 0.4); }); h.line(v, 0.95);
    if (o.cord) { h.line(h.c([[-18.8, -1.8], [-9, 0.2], [0, 0.8], [9, 0.2], [18.8, -1.8]]), 1.9); h.line(h.c([[-18.8, -1.8], [-9, 0.2], [0, 0.8], [9, 0.2], [18.8, -1.8]]), 1.2, o.cord); for (const g of [-1, 1]) h.fill(h.o(g * 18.6, -1.8, 1.3), o.cord, 0.5); }
  },
});
const anchor = (h: Block, u: number, v: number, r: number, c: string) => { h.line(h.q([[u, v - r], [u, v + r]], false) + h.q([[u - r * 0.5, v - r * 0.5], [u + r * 0.5, v - r * 0.5]], false) + h.c([[u - r * 0.85, v + r * 0.2], [u - r * 0.5, v + r * 0.85], [u, v + r], [u + r * 0.5, v + r * 0.85], [u + r * 0.85, v + r * 0.2]]), r * 0.3, c); h.line(h.o(u, v - r * 1.25, r * 0.28), 0.5, c); };
const paisley: Cloth = { c: '#a92b2b', weave: 'paisley', with: '#fbf6ea', size: 0.9 };
/** Cloth tied tight round the skull. */
const tight = (o: { f: Cloth | string; T: number; seam?: boolean; knot?: boolean; tails(h: Block): void; lean?: number }): Make => ({
  at: 'brow', drop: -5.6, tall: o.T, reach: 29, deep: 20, cast: 0.2, depth: 3.6, lean: o.lean ?? -4, back: o.tails,
  draw(h) {
    const c = typeof o.f === 'string' ? o.f : o.f.c, d = h.c([[-20.6, 7], [-21, -4], [-18, -o.T * 0.68], [-10, -o.T * 0.95], [0, -o.T], [10, -o.T * 0.95], [18, -o.T * 0.68], [21, -4], [20.6, 7], [18.6, 3.4], [10, 1.2], [0, 0.4], [-10, 1.2], [-18.6, 3.4]], true);
    h.solid(d, o.f, { inside: () => { if (o.seam) { h.line(h.c([[0.6, -o.T], [0.9, -o.T * 0.5], [0, 1]]), 0.9, dark(c, 0.5)); h.shine(h.c([[-11, -o.T * 0.84], [-5, -o.T * 0.94], [-3.4, -o.T * 0.5], [-6, -4], [-10, -4.4], [-11.6, -o.T * 0.5]], true), 0.2); } h.line(h.c([[-21, 2], [-10, -3], [0, -3.8], [10, -3], [21, 2]]), 0.45, dark(c, 0.55)); if (h.mid) for (const g of [-1, 1]) h.line(h.c([[g * 20, 0], [g * 15, -5], [g * 8, -7]]), 0.4, dark(c, 0.55)); } });
  },
});
const tails = (c: string | Cloth, side = 1) => (h: Block) => { const g = side, hair = Math.max(20, h.face.cheek); for (const [a, b] of [[7, 20], [2.6, 27]]) { const d = h.c([[g * (hair - 3), 1], [g * (hair + a * 0.7), 5], [g * (hair + a), 12], [g * (hair + a * 0.5), b], [g * (hair + a * 0.5), b], [g * (hair + a - 4), b - 1.6], [g * (hair + a - 4), b - 1.6], [g * (hair - 1), 12]], true); h.cloth(d, c, 0.8); h.in(d, () => h.shade(h.c([[g * hair, 0], [g * (hair + 2), 10], [g * (hair + 1), 30], [g * (hair - 4), 30], [g * (hair - 4), 0]], true), 0.24)); } h.fill(h.o(g * (hair + 0.6), 2.6, 2.6, 2.2), typeof c === 'string' ? light(c, 0.1) : c.c, 0.8); };

export const CAPS: Props = {
  cap: make(soft({ f: { c: '#8c7a58', weave: 'herring', with: '#3f3424', size: 0.9 }, peak: { c: '#7c6b4b', weave: 'herring', with: '#3f3424', size: 0.9 }, puff: 3, T: 15.8, lop: 6, tilt: -3, snap: true })),
  htnews: make(soft({ f: '#5f7389', peak: '#50647a', puff: 7.4, T: 21, lop: -2, panels: 8, button: '#394a5d', tilt: -6 })),
  htdonegal: make(soft({ f: { c: '#4f5f45', weave: 'tweed', with: '#e0a24a', size: 1.2 }, peak: { c: '#43523a', weave: 'tweed', with: '#e0a24a', size: 1.2 }, puff: 4.6, T: 18, lop: 0, panels: 3, button: '#a8502a', tilt: 5 })),
  htcord: make(soft({ f: { c: '#7c2a4c', weave: 'cord', size: 1.1 }, peak: { c: '#6a2240', weave: 'cord', size: 1.1 }, puff: 7, T: 23, lop: 4, panels: 6, button: '#7c2a4c', band: '#5b1c38', tilt: -7 })),
  ball: make(ball({ c: '#284a86', peak: '#b3302a', badge: (h) => { h.text(0, -7.4, 'H', 9.5, '#fbf6ea', { fontWeight: 700, stroke: C.ink, strokeWidth: 0.9 * h.s, paintOrder: 'stroke' }); } })),
  httrucker: make(ball({ c: '#f6ecd4', side: '#4f9a5a', peak: '#2f7a46', T: 23, button: '#2f7a46', badge: (h) => { h.fill(h.o(0, -11.6, 9, 5.4), '#d9792f', 0.7); h.fill(h.c([[-6.6, -11.4], [-3, -14.4], [2.4, -13.6], [4.6, -11.6], [7.6, -14], [7, -9.6], [4.6, -11], [1.6, -9], [-3.4, -9.2]], true), '#fbf6ea', 0.5); if (h.fine) h.fill(h.o(-3.8, -12.2, 0.55), C.ink, 0); } })),
  htfitted: make(ball({ c: '#2b2730', peak: '#2b2730', flat: true, T: 22, tilt: -9, button: '#9d86a8', badge: (h) => { h.text(0, -7.6, 'NH', 7.6, '#c9a0dc', { fontWeight: 700, stroke: '#fbf6ea', strokeWidth: 0.7 * h.s, paintOrder: 'stroke' }); h.fill(h.o(12, 1.2, 3.3, 2.2), '#e8c04a', 0.5); h.fill(h.o(12, 1.2, 2, 1.2), '#f6ecd4', 0.25); } })),
  httwins: make({ ...soft({ f: '#c9302c', peak: '#c9302c', puff: 2, T: 17 }), tall: 20, reach: 25, deep: 6, tilt: 7, cast: 0.16, drop: -0.5, draw(h) {
    const c = '#d23a33', d = h.c([[-20.6, 2], [-23, -4], [-21, -11], [-12, -17], [0, -18.6], [13, -17.6], [21.6, -12], [23, -4.6], [20.6, 2]]) + 'Z'; h.solid(d, { c, weave: 'knit', size: 0.7 }, { inside: () => { for (const [a, b] of [[-13, 0], [-7, 1.2], [0, 2], [7, 1.2], [13, 0]]) h.line(h.c([[a * 0.2, -19], [a, -11], [a * 1.5, 2 + b]]), 0.3, dark(c, 0.45), 0.8); h.shade(h.c([[-22, -4], [0, -5.4], [22, -4.6], [21, 3], [-21, 3]], true), 0.22); } });
    const k = h.c([[-20.8, -3.4], [0, -1.4], [20.8, -3.4], [20.6, 2.4], [0, 4.4], [-20.6, 2.4]], true); h.solid(k, c, { lit: false, sh: 10 }); if (h.mid) h.fill(h.c([[-3.4, -11], [0, -14], [3.4, -11], [2.4, -7.6], [0, -6.4], [-2.4, -7.6]], true), '#fbf6ea', 0.5); h.fill(h.o(0, -18.5, 1.6, 0.9), c, 0.6);
  } }),
  htdrive: make(soft({ f: '#9b5526', peak: '#7f421b', puff: 1.6, T: 16, lop: 0, panels: 2, tilt: -2, snap: true })),
  knitted: make(wool({ c: '#3f8f70', cuff: '#4ea583', T: 27, stripe: '#f6ecd4', top: (h) => h.fill(h.c(shag(ring(0, -28.6, 5.4, 5), 15, 1.3), true), '#f6ecd4', 0.9) })),
  htwatch: make(wool({ c: '#22324f', cuff: '#2c4064', T: 24.5 })),
  flaps: make({ tall: 21, reach: 31, deep: 22, lean: -3, cast: 0.26, drop: 1.4, tilt: -2, draw(h) {
    const j = h.worn ? h.face.cheek : 19, fur: Cloth = { c: '#8a5a34', weave: 'fur', size: 1.1 };
    for (const g of [-1, 1]) { const q = shag(g > 0 ? [[j - 2.4, 0], [j + 6, -3], [j + 8.4, 8], [j + 6, 20], [j + 0.4, 22], [j - 1, 12]] : [[-j + 2.4, 0], [-j + 1, 12], [-j - 0.4, 22], [-j - 6, 20], [-j - 8.4, 8], [-j - 6, -3]], 20, 1.2); const d = h.c(q, true); h.cloth(d, fur, 0.9); if (g > 0) h.shade(d, 0.24); h.line(h.q([[g * (j + 3), 21], [g * (j + 2), 31]], false), 0.7, '#43291b'); }
    const d = h.c([[-20, -3], [-20, -12], [-14, -18.6], [0, -20.4], [14, -18.6], [20, -12], [20, -3]]) + 'Z'; h.solid(d, '#3f5240', { inside: () => h.line(h.c([[0, -21], [0, -12], [0, 0]]), 0.5, '#1d2a20') });
    const f = h.c(shag([[-20, -12.6], [-8, -13.6], [8, -13.6], [20, -12.6], [23.4, -6], [21.6, 2.2], [8, 3.4], [-8, 3.4], [-21.6, 2.2], [-23.4, -6]], 30, 1.3), true); h.cloth(f, fur, 0); h.in(f, () => h.shade(h.q([[12, -20], [30, -20], [30, 9], [13, 9]]), 0.26)); h.line(f, 0.9); h.fill(h.q([[0, -9.4], [1.1, -6.6], [3.9, -6.5], [1.7, -4.7], [2.5, -1.9], [0, -3.6], [-2.5, -1.9], [-1.7, -4.7], [-3.9, -6.5], [-1.1, -6.6]]), '#b3302a', 0.5);
  } }),
  beret: make({ tall: 19, reach: 29, deep: 4, tilt: -6, lean: -4, cast: 0.16, depth: 4, draw(h) {
    const d = h.c([[-19.4, 2], [-20.6, -3], [-22, -10], [-15, -16], [-2, -18], [12, -17], [24, -11.6], [28, -4.6], [24.6, -0.6], [19.4, 1]]) + 'Z', c = '#2b2530'; h.solid(d, c, { sh: 13, inside: () => { h.shade(h.c([[-20, -2], [0, -5], [15, -4], [28, -5], [24, 2], [-20, 4]], true), 0.3); if (h.mid) { h.line(h.c([[19, -3], [13, -7], [4, -8.6]]), 0.4, '#6a6072'); h.line(h.c([[21, -6], [17, -10], [10, -12]]), 0.4, '#6a6072'); } } });
    h.line(h.c([[0, -17.8], [0.8, -19.6], [2, -20.6]]), 1.5); const k = h.c([[-19.8, -2], [0, -0.6], [19.8, -2.4], [19.6, 1.4], [0, 3.2], [-19.6, 1.8]], true); h.fill(k, '#4a4052', 0.7);
  } }),
  httam: make({ tall: 21, reach: 30, deep: 4, tilt: 5, lean: 4, cast: 0.16, depth: 4, draw(h) {
    const f: Cloth = { c: '#1f5b50', weave: 'tartan', with: '#e8c04a', size: 0.95 }, d = h.c([[-19.4, 1], [-26, -3], [-27.6, -8], [-20, -14.4], [0, -17], [20, -14.8], [27.6, -8.6], [26, -3], [19.4, 1]]) + 'Z'; h.solid(d, f, { sh: 13, inside: () => h.shade(h.c([[-28, -5], [0, -5.6], [28, -5], [20, 3], [-20, 3]], true), 0.26) });
    const k = h.c([[-20, -2.6], [0, -0.8], [20, -2.6], [19.8, 1.8], [0, 3.6], [-19.8, 1.8]], true); h.fill(k, '#b3302a', 0.8); h.in(k, () => { for (let i = -20; i < 21; i += 4) h.fill(h.q([[i, -4], [i + 2, -4], [i + 2, 5], [i, 5]]), '#fbf6ea', 0); h.shade(h.q([[10, -5], [24, -5], [24, 6], [10, 6]]), 0.24); }); h.line(k, 0.7); h.fill(h.c(shag(ring(0, -17.6, 4, 3.4), 13, 1.1), true), '#c9302c', 0.8);
  } }),
  htsailor: make({ sits: 'perch', tall: 17, reach: 24, deep: 4, tilt: -10, lean: -6, cast: 0.2, drop: -0.6, draw(h) {
    h.solid(h.c([[-19, -6], [-15, -14.4], [-5, -17], [5, -17], [15, -14.4], [19, -6]]) + 'Z', '#efe9da', { inside: () => { for (const u of [-9, 0, 9]) h.line(h.c([[u * 0.3, -18], [u, -12], [u * 1.2, -4]]), 0.4, '#a79f93'); } });
    const k = h.c([[-21.8, -10], [-21.8, -10], [0, -8], [21.8, -10], [21.8, -10], [20.4, 1.6], [20.4, 1.6], [0, 3.6], [-20.4, 1.6], [-20.4, 1.6]], true); h.solid(k, '#fbf8ee', { sh: 9, lit: false, inside: () => { for (const v of [-7.6, -5.2, -2.8, -0.4]) stitch(h, [[-22, v], [0, v + 2], [22, v]], '#8d979d', 0.35); } });
  } }),
  htcaptain: make(peaked({ c: '#fbf6ea', band: '#1d2b4a', peak: '#1a1720', cord: '#d9a63a', wide: 27, tilt: -5, badge: (h) => { for (const g of [-1, 1]) h.line(h.c([[g * 1, -0.6], [g * 5.2, -2.4], [g * 5.4, -7]]), 1.5, '#d9a63a'); h.fill(h.o(0, -4.4, 3.6, 4), '#b3302a', 0.5); anchor(h, 0, -3.9, 2.6, '#f2cf6b'); } })),
  htbiker: make(peaked({ c: '#2a252b', band: '#1a161b', peak: '#151115', wide: 25, tilt: -7, badge: (h) => { h.fill(h.c([[-9, -5], [-4, -7.4], [0, -6], [4, -7.4], [9, -5], [3.4, -2.6], [0, -0.6], [-3.4, -2.6]], true), C.silver, 0.5); for (let i = -17; i <= 17; i += 2.1) h.fill(h.o(i, 0.8 - Math.abs(i / 17) ** 2 * 2, 1), C.silver, 0.45); } })),
  htaviator: make({ at: 'brow', drop: -2.6, tall: 24.5, reach: 27, deep: 27, lean: -2, cast: 0.24, depth: 4, draw(h) {
    const k = h.face, j = k.cheek + 1.4, c = '#8a5128', d = h.c([[-j + 3.2, 24], [-j - 1, 14], [-22, -2], [-18.4, -16], [-9, -23.4], [0, -24.4], [9, -23.4], [18.4, -16], [22, -2], [j + 1, 14], [j - 3.2, 24], [j - 3.2, 24], [k.cheek - 2, 11], [18, 1.6], [8, 0], [-8, 0], [-18, 1.6], [-k.cheek + 2, 11], [-j + 3.2, 24]], true);
    h.solid(d, c, { sh: 10, inside: () => { h.line(h.c([[-5, -25], [-6, -12], [-6, 1]]) + h.c([[5, -25], [6, -12], [6, 1]]), 0.5, '#43291b'); if (h.fine) { stitch(h, [[-7.4, -23], [-7.6, -2]], '#e6c983'); stitch(h, [[7.4, -23], [7.6, -2]], '#e6c983'); } } });
    for (const g of [-1, 1]) { h.fill(h.o(g * (j - 0.4), 9.6, 2.9, 4), '#6b3a1a', 0.8); h.line(h.q([[g * (j - 2), 22], [g * (j - 1), 29]], false), 1.5, '#43291b'); h.fill(h.o(g * (j - 1.2), 28.4, 1.3), C.brass, 0.5); }
    h.line(h.c([[-22, -6.6], [0, -9.6], [22, -6.6]]), 4.8); h.line(h.c([[-22, -6.6], [0, -9.6], [22, -6.6]]), 3.8, '#3a3230');
    for (const g of [-1, 1]) { const q: Pt[] = [[g * 1.6, -13], [g * 7, -15.6], [g * 13.6, -13.6], [g * 15.6, -8], [g * 12, -3], [g * 5, -3], [g * 1.8, -6.6]]; h.fill(h.c(q, true), C.brass, 0.9); const z = h.c(q.map(([u, v]) => [(u - g * 8.6) * 0.74 + g * 8.6, (v + 9) * 0.74 - 9]), true); h.fill(z, '#8fc3c4', 0.6); h.in(z, () => { h.shine(h.q([[g * 8.6 - 6, -2], [g * 8.6 - 1, -16], [g * 8.6 + 2, -16], [g * 8.6 - 3, -2]]), 0.65); h.shade(h.q([[g * 8.6 + 3.4, -16], [g * 8.6 + 9, -16], [g * 8.6 + 9, -2], [g * 8.6 + 1.6, -2]]), 0.24); }); }
    h.fill(h.q([[-2, -10.8], [2, -10.8], [2, -7.6], [-2, -7.6]]), C.brass, 0.6);
  } }),
  htjockey: make({ ...ball({ c: '#e8c04a', peak: '#2b2530' }), draw(h) {
    const a = '#f0c437', z = '#a3245b', T = 21, d = h.c([[-20.4, 2], [-20.6, -5], [-18, -T * 0.64], [-11, -T * 0.94], [0, -T], [11, -T * 0.94], [18, -T * 0.64], [20.6, -5], [20.4, 2]]) + 'Z'; h.solid(d, a, { inside: () => { h.fill(h.c([[-6, 3], [-6.4, -8], [0, -T - 1], [0, -T - 1], [6.4, -8], [6, 3]]) + 'Z', z, 0.5); for (const g of [-1, 1]) h.fill(h.c([[g * 24, 4], [g * 22, -8], [g * 14, -T], [0, -T - 1], [0, -T - 1], [g * 11, -14], [g * 15, -4], [g * 15, 4]]) + 'Z', z, 0.5); } });
    h.fill(h.o(0, -T - 1, 2.6, 2), z, 0.8); h.line(h.c([[-20.4, -0.6], [0, 1.4], [20.4, -0.6]]), 2.2); h.line(h.c([[-20.4, -0.6], [0, 1.4], [20.4, -0.6]]), 1.3, '#2b2530');
    const v = h.c([[-16, -1], [0, -3], [16, -1], [16, -1], [17.4, 3], [13, 6.4], [0, 4], [-13, 6.4], [-17.4, 3], [-16, -1]], true); h.fill(v, '#2b2530', 0.95); h.in(v, () => h.shine(h.c([[-14, 1.4], [-6, -0.4], [2, -0.8], [-6, 1.2], [-13, 3.6]], true), 0.4)); bow(h, 0, -0.6, 4.6, 2, z, 1);
  } }),
  htbandana: make(tight({ f: paisley, T: 19, tails: tails(paisley, 1) })),
  htdurag: make(tight({ f: '#3a3bb0', T: 18.6, seam: true, tails: tails('#3a3bb0', -1), lean: 4 })),
  htpith: make({ tall: 22, reach: 33, deep: 10, tilt: -2, lean: -6, cast: 0.34, drop: 0.6, draw(h) {
    const c = '#eadfbd', d = h.c([[-19.6, 2], [-19, -8], [-14, -16.6], [-5, -20], [0, -20.4], [5, -20], [14, -16.6], [19, -8], [19.6, 2]]) + 'Z'; h.solid(d, c, { inside: () => { for (const u of [-13, 0, 13]) h.line(h.c([[0, -20.6], [u * 0.8, -13], [u * 1.1, 0]]), 0.45, '#a87b4b'); } }); h.fill(h.c([[-3, -20], [-1.6, -22.6], [1.6, -22.6], [3, -20]]) + 'Z', c, 0.7);
    band(h, d, -7.6, 0, { c: '#c39a5f', weave: 'stripe', with: '#a87b4b', size: 0.5 }); for (const v of [-5.4, -2.8]) h.in(d, () => h.line(h.c([[-20, v - 0.6], [0, v + 1.8], [20, v - 0.6]]), 0.45, '#6b4327'));
    const b = h.c([[-31, 4.4], [-25, -1], [-19.6, -2], [0, 0.8], [19.6, -2], [25, -1], [31, 4.4], [31, 4.4], [18, 6.4], [0, 8.8], [-18, 6.4], [-31, 4.4]], true); h.fill(b, light(c, 0.2), 0); h.in(b, () => { h.shade(h.c([[10, -2], [34, -2], [34, 9], [8, 10], [14, 4]], true), 0.24); h.line(h.c([[-31, 4], [-18, 5.2], [0, 7.4], [18, 5.2], [31, 4]]), 0.8, '#a87b4b'); }); h.line(b, 0.95);
  } }),
  htfez: make({ sits: 'perch', tall: 23, reach: 24, deep: 4, tilt: -5, lean: -5, cast: 0.18, depth: 4, draw(h) {
    const d = h.c([[-20, 1.6], [-20, 1.6], [-16, -20.6], [-16, -20.6], [0, -22], [16, -20.6], [16, -20.6], [20, 1.6], [20, 1.6], [0, 3.6]], true), c = '#a5232b'; h.solid(d, c, { sh: 7, inside: () => h.shade(h.c([[-17, -21], [0, -19.6], [17, -21], [17, -23], [-17, -23]], true), 0.2) });
    if (h.mid) { for (const g of [-1, 1]) for (let i = 0; i < 4; i++) { const t = 0.5 + i * 0.62; h.turn(g * (30 - i * 34), -1 + g * Math.sin(t) * 6.4, -9.6 + Math.cos(t) * 6.4, () => h.fill(h.o(-1 + g * Math.sin(t) * 6.4, -9.6 + Math.cos(t) * 6.4, 1.9, 1), '#e8c04a', 0.35)); } h.text(-1, -6.6, '9', 9, '#e8c04a', { fontWeight: 700 }); }
    h.line(h.c([[0, -22.4], [9, -22], [15.6, -19.4], [18.6, -10.6]]), 1.9); h.line(h.c([[0, -22.4], [9, -22], [15.6, -19.4], [18.6, -10.6]]), 1, '#e8c04a'); h.fill(h.q([[17.2, -11], [20.2, -11], [22, -0.4], [16.4, -0.4]]), '#3a2a5a', 0.7); h.fill(h.o(18.7, -11.2, 1.9, 1.6), '#e8c04a', 0.5);
  } }),
  htastra: make({ tall: 21, reach: 25, deep: 4, tilt: -3, lean: -6, cast: 0.24, draw(h) {
    const c = '#6f6a78', q: Pt[] = [[-20.4, 1.6], [-21.4, -8], [-19, -17.6], [-13, -20], [0, -14.8], [13, -20], [19, -17.6], [21.4, -8], [20.4, 1.6], [10, 3.4], [-10, 3.4]], d = h.c(shag(q, 30, 0.6), true);
    h.fill(h.c([[-18, -12], [-8, -19], [8, -19], [18, -12]], true), dark(c, 0.5), 0.8); h.solid(d, c, { lit: false, inside: () => { curls(h, -23, 24, -22, 5, '#2b2733', 1.25); h.shine(h.c([[-20, -14], [-13, -18.6], [-4, -13], [-12, -10], [-19, -6]], true), 0.16); } });
  } }),
  htdeer: make({ tall: 21, reach: 28, deep: 10, tilt: -3, lean: -6, cast: 0.3, drop: 0.6, draw(h) {
    const f: Cloth = { c: '#b08a52', weave: 'check', with: '#5a3a20', size: 1.15 }, d = h.c([[-20.4, 2], [-20.8, -6], [-17, -14.4], [-9, -18.6], [0, -19.6], [9, -18.6], [17, -14.4], [20.8, -6], [20.4, 2]]) + 'Z'; h.solid(d, f, { inside: () => h.line(h.c([[0, -20], [-1, -10], [-1, 0]]), 0.5, '#43291b') });
    for (const g of [-1, 1]) { const e = h.c([[g * 20.8, 0], [g * 22, -7], [g * 16, -15.4], [g * 1.4, -19.4], [g * 4, -13], [g * 9, -5], [g * 16, 0.6]], true); h.cloth(e, { ...f, c: g > 0 ? '#97733f' : '#bb955c' }, 0.8); } bow(h, 0, -19.4, 5, 2, '#6b4327', 1);
    const v = h.c([[-20, -0.6], [-9, -3], [0, -3.6], [9, -3], [20, -0.6], [20, -0.6], [18, 4.8], [9, 7.6], [0, 8.4], [-9, 7.6], [-18, 4.8], [-20, -0.6]], true); h.cloth(v, f, 0); h.in(v, () => h.shade(h.c([[-20, -1], [0, -3], [20, -1], [20, 9], [10, 8], [6, 1.4], [-10, 0.6]], true), 0.24)); h.line(v, 0.95);
  } }),
  htbucket: make({ tall: 19, reach: 28, deep: 12, tilt: -3, lean: -6, cast: 0.34, drop: 0, draw(h) {
    const f: Cloth = { c: '#e0b23e', weave: 'floral', with: '#fbf6ea', size: 1.25 }, d = h.c([[-20, 1], [-18.6, -10], [-16.6, -17], [-15.6, -17.8], [0, -18.6], [15.6, -17.8], [16.6, -17], [18.6, -10], [20, 1]]) + 'Z'; h.solid(d, f, { inside: () => h.line(h.c([[-17, -14.8], [0, -13.4], [17, -14.8]]), 0.45, '#8a5f1a') });
    const b = h.c([[-20, -2.4], [0, -0.4], [20, -2.4], [20, -2.4], [27, 8], [27, 8], [14, 9.6], [0, 10.4], [-14, 9.6], [-27, 8], [-27, 8], [-20, -2.4]], true); h.cloth(b, f, 0); h.in(b, () => { h.shade(h.c([[-20, -3], [0, -0.6], [20, -3], [22, 1], [0, 2.6], [-22, 1]], true), 0.2); h.shade(h.q([[12, -4], [32, -4], [32, 12], [16, 12]]), 0.24); for (const v of [3, 5.6, 8]) stitch(h, [[-26, v - 1], [0, v + 1], [26, v - 1]], '#8a5f1a', 0.4); }); h.line(b, 0.95);
  } }),
  htshade: make({ at: 'perch', tall: 6, reach: 27, deep: 18, sits: 'perch', lean: -7, cast: 0, draw(h) {
    const t = h.worn && h.b ? ((h.b.top + h.b.H * 0.17) - h.y) / h.s : 2, g = (u: number, v: number): Pt => [u, v + t], w = h.worn ? Math.max(20, h.face.hair - 1) : 21;
    if (h.worn) { const q = h.face.temple * 0.97; h.p.fill(h.c([[-q, t + 4], [0, t + 6], [q, t + 4], [q, t + 13], [0, t + 16], [-q, t + 13]], true), '#2f8a4d', { line: 0, o: 0.3 }); }
    const d = h.c([g(-w, -3), g(0, 0), g(w, -3), g(w, 2.2), g(0, 5.2), g(-w, 2.2)], true); h.solid(d, '#43291b', { lit: false, sh: 12 }); if (h.mid) for (const u of [-14, 14]) h.fill(h.o(u, t + 1, 1), C.brass, 0.4);
    const v = h.c([g(-18.4, 2.2), g(-9, 4), g(0, 4.6), g(9, 4), g(18.4, 2.2), g(18.4, 2.2), g(24, 9), g(16, 13.4), g(0, 15.6), g(-16, 13.4), g(-24, 9), g(-18.4, 2.2)], true); h.fill(v, '#3da35d', 0, 0.86); h.in(v, () => { h.shine(h.c([g(-15, 4.6), g(-7, 6), g(-10, 13), g(-17, 11)], true), 0.4); h.shade(h.c([g(9, 3), g(20, 2), g(26, 12), g(10, 17)], true), 0.2); }); h.line(v, 1); h.line(h.c([g(-22.6, 8.8), g(-15, 12), g(0, 13.9), g(15, 12), g(22.6, 8.8)]), 0.4, '#17502c');
  } }),
  hthard: make({ tall: 21, reach: 27, deep: 8, tilt: -2, lean: -6, cast: 0.34, drop: 0.8, draw(h) {
    const c = '#f0b429', d = h.c([[-21, 2], [-21.4, -5], [-18, -14], [-9.6, -19], [0, -20], [9.6, -19], [18, -14], [21.4, -5], [21, 2]]) + 'Z'; h.solid(d, c, { inside: () => { for (const u of [-5.4, 5.4]) h.line(h.c([[u * 0.7, -21], [u, -10], [u * 1.1, 1]]), 0.6, '#9a6a10'); h.shine(h.c([[-2.6, -19], [1, -19.4], [1.4, -6], [-3, -6]], true), 0.25); } });
    const b = h.c([[-24, 1], [-19, -2.6], [0, -0.6], [19, -2.6], [24, 1], [21, 4.2], [10, 7.6], [0, 8.6], [-10, 7.6], [-21, 4.2]], true); h.fill(b, light(c, 0.15), 0); h.in(b, () => h.shade(h.c([[8, -2], [26, -2], [26, 9], [4, 10], [9, 4]], true), 0.26)); h.line(b, 0.95);
    h.fill(h.o(-12.4, -7.4, 3.8, 3.9), '#fbf6ea', 0.5); if (h.mid) { h.line(h.o(-12.4, -7.4, 2.8, 2.9), 0.5, '#b3302a'); h.text(-12.4, -5.9, '19', 4, '#22324f', { fontWeight: 700 }); } h.fill(h.q([[9, -11.4], [16.4, -10.4], [16.4, -6.6], [9, -7.6]]), '#2f5d8c', 0.5); if (h.fine) { h.line(h.q([[10.4, -9.7], [15, -9]], false) + h.q([[10.4, -8.5], [13.6, -8]], false), 0.4, '#fbf6ea'); h.line(h.q([[-4, -17], [-1, -15.4], [0, -16.6], [3, -14]], false), 0.35, '#8a5f1a'); }
  } }),
  htfire: make({ tall: 28, reach: 32, deep: 11, tilt: -3, lean: -7, cast: 0.36, drop: 0.6, draw(h) {
    const c = '#a82a22', d = h.c([[-19.6, 2], [-19.4, -7], [-14.6, -16.4], [-6, -20.4], [0, -21], [6, -20.4], [14.6, -16.4], [19.4, -7], [19.6, 2]]) + 'Z'; h.solid(d, c, { inside: () => { for (const u of [-15, -8, 8, 15]) { h.line(h.c([[0, -21.4], [u * 0.85, -12], [u * 1.2, 1]]), 1.1, '#5a1512'); } } });
    const b = h.c([[-30, 7], [-24, -0.4], [-19, -2], [0, 0], [19, -2], [24, -0.4], [30, 7], [30, 7], [20, 6], [0, 9], [-20, 6], [-30, 7]], true); h.fill(b, light(c, 0.08), 0); h.in(b, () => { h.shade(h.c([[10, -2], [34, -2], [34, 9], [8, 10], [14, 4]], true), 0.26); h.line(h.c([[-30, 6.4], [-20, 5], [0, 7.8], [20, 5], [30, 6.4]]), 0.6, '#e8c04a'); }); h.line(b, 0.95);
    h.fill(h.c([[-7.4, 0.6], [-8.4, -9], [-7.4, -19], [-7.4, -19], [-3.6, -21.6], [0, -25.6], [0, -25.6], [3.6, -21.6], [7.4, -19], [7.4, -19], [8.4, -9], [7.4, 0.6], [7.4, 0.6], [0, 2]], true), '#f6ecd4', 1); h.fill(h.q([[-7.6, -16.4], [7.6, -16.4], [8, -12], [-8, -12]]), '#2b2530', 0.5); h.text(0, -3, '4', 10, '#a82a22', { fontWeight: 700 }); h.fill(h.o(0, -24.6, 1.8, 1.8), '#d9a63a', 0.6);
  } }),
  hthelmet: make({ at: 'brow', drop: -5, tall: 24, reach: 29, deep: 24, lean: -5, cast: 0.3, depth: 5, draw(h) {
    const k = h.face, j = Math.max(k.cheek + 3.4, 22), c = '#d9532b', d = h.c([[-j + 3, 21], [-j - 2, 15], [-25, -3], [-20.6, -15], [-10, -22.4], [0, -23.6], [10, -22.4], [20.6, -15], [25, -3], [j + 2, 15], [j - 3, 21], [j - 3, 21], [k.cheek - 0.6, 10], [18, 1.6], [8, 0], [-8, 0], [-18, 1.6], [-k.cheek + 0.6, 10], [-j + 3, 21]], true);
    h.solid(d, c, { sh: 11, inside: () => { h.fill(h.c([[-5.4, 2], [-5, -14], [-4, -26], [4, -26], [5, -14], [5.4, 2]]) + 'Z', '#fbf6ea', 0.5); h.fill(h.c([[-2, 2], [-1.8, -14], [-1.4, -26], [1.4, -26], [1.8, -14], [2, 2]]) + 'Z', '#22406e', 0); for (const g of [-1, 1]) h.fill(h.q([[g * 15, -13], [g * 16.1, -10], [g * 19.3, -9.9], [g * 16.9, -8], [g * 17.7, -5], [g * 15, -6.8], [g * 12.3, -5], [g * 13.1, -8], [g * 10.7, -9.9], [g * 13.9, -10]]), '#fbf6ea', 0.4); h.shine(h.c([[-20, -8], [-16.6, -15], [-10, -20], [-12, -15], [-17, -7]], true), 0.4); } });
    h.line(h.c([[-j + 2.6, 20], [-k.cheek + 0.2, 10], [-17.8, 1], [-8, -0.6], [8, -0.6], [17.8, 1], [k.cheek - 0.2, 10], [j - 2.6, 20]]), 1.5, '#2b2530'); for (const g of [-1, 1]) h.line(h.q([[g * (j - 2.6), 20], [g * (j - 6), 27]], false), 1.4, '#2b2530'); for (const u of [-12, 0, 12]) h.fill(h.o(u, u ? -2.2 : -3, 1), C.silver, 0.45);
  } }),
  htchef: make({ tall: 36, reach: 28, deep: 5, tilt: -4, lean: -4, cast: 0.2, draw(h) {
    const c = '#fbf8ee', d = h.c(shag([[-18, -12], [-26, -19], [-25, -28], [-16, -33], [-6, -35], [6, -35], [17, -33], [26, -27], [25.6, -18], [18, -12]], 11, 1.5), true); h.solid(d, c, { sh: 10, inside: () => { for (const u of [-16, -10, -4, 3, 9, 15]) h.line(h.c([[u, -10], [u * 1.16, -20], [u * 1.1, -29]]), 0.45, '#8d979d'); } });
    const k = h.c([[-19.8, -14], [-19.8, -14], [0, -12.6], [19.8, -14], [19.8, -14], [20, 1.4], [20, 1.4], [0, 3.2], [-20, 1.4], [-20, 1.4]], true); h.solid(k, '#f3ecd9', { sh: 8, inside: () => { if (h.mid) for (let u = -17; u < 18; u += 3.4) h.line(h.q([[u, -15], [u, 4]], false), 0.35, '#a79f93'); } }); if (h.mid) h.fill(h.c([[-14, -6], [-12, -8.4], [-10, -6.4], [-11, -3.6], [-13.4, -3.6]], true), '#b3302a', 0);
  } }),
  htcoon: make({ tall: 19, reach: 30, deep: 30, lean: -2, cast: 0.24, tilt: -2, drop: 0.8, back(h) {
    const x = Math.max(20, h.face.cheek + 1), q: Pt[] = [[x - 3, -3], [x + 4, -2], [x + 8, 6], [x + 9.4, 16], [x + 6.6, 26], [x + 3, 30], [x + 1, 26], [x + 2, 15], [x, 6]], d = h.c(shag(q, 24, 1.1), true); h.cloth(d, { c: '#9a7448', weave: 'fur' }, 0); h.in(d, () => { for (const v of [3, 11, 19, 27]) h.fill(h.q([[x - 5, v], [x + 14, v - 2.4], [x + 14, v + 1.8], [x - 5, v + 4.2]]), '#2f211b', 0); }); h.line(d, 0.9);
  }, draw(h) { const d = h.c(shag([[-20.6, 2], [-21.6, -8], [-17, -16], [-8, -18.6], [8, -18.6], [17, -16], [21.6, -8], [20.6, 2], [8, 4], [-8, 4]], 34, 1.3), true); h.solid(d, { c: '#9a7448', weave: 'fur', size: 1.2 }, { lit: false, inside: () => { h.fill(h.c([[-22, -7], [0, -5], [22, -7], [22, -3.4], [0, -1.4], [-22, -3.4]], true), '#3a2a20', 0, 0.75); h.shine(h.c([[-18, -10], [-12, -16], [-4, -17.4], [-10, -12], [-16, -7]], true), 0.2); } }); } }),
  htsanta: make({ tall: 25, reach: 31, deep: 11, lean: -2, cast: 0.2, drop: 0.6, draw(h) {
    const c = '#c42a2a', d = h.c([[-20, 1], [-19.6, -7], [-14, -17], [-3, -23.4], [10, -23.6], [20, -17.6], [26.4, -6], [28, 3], [24, 4], [20, -3], [19, 1]]) + 'Z'; h.solid(d, c, { sh: 12, inside: () => { h.shade(h.c([[8, -18], [15, -13], [19, -3], [22, -4], [18, -15], [11, -21]], true), 0.24); h.line(h.c([[-4, -21], [4, -18.6], [10, -13]]), 0.5, '#6a1216'); } });
    const w = h.c(shag([[-21, -5], [-10, -4], [10, -4], [21, -5], [23, -1], [21, 3.4], [8, 5], [-8, 5], [-21, 3.4], [-23, -1]], 20, 1.1), true); h.fill(w, '#fbf6ea', 0); h.in(w, () => h.shade(h.q([[10, -9], [30, -9], [30, 9], [12, 9]]), 0.18)); h.line(w, 0.9); h.fill(h.c(shag(ring(26, 5.6, 3.8), 11, 1), true), '#fbf6ea', 0.9);
  } }),
  htparty: make({ at: 'perch', tall: 20, worn: 12, reach: 24, deep: 5, drop: 0, cast: 0, tilt: -6, lean: -5, draw(h) {
    const v0 = h.worn && h.b ? (h.b.brimY + 1 - h.y) / h.s : 2, w = h.worn ? Math.max(h.face.temple + 1.4, h.face.hair * 0.8) : 21, top = h.worn ? -8.6 : -14, n = 7, q: Pt[] = [[-w, v0]]; for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 0.5)) / n; q.push([w * 1.06 * a, top + 7.4 - (1 - a * a) * 1.2], [w * 1.08 * b, top - 2 - (1 - b * b) * 2]); } q.push([w * 1.06, top + 7.4], [w, v0]);
    const c = '#8f3aa0', d = h.q([...q, [w * 0.5, v0 + 2.2], [0, v0 + 3], [-w * 0.5, v0 + 2.2]]); h.fill(d, c, 0); h.in(d, () => { for (const u of [-14, -5, 5, 14]) h.line(h.q([[u, -30], [u * 0.96, 30]], false), 0.4, '#5a1f68'); h.shade(h.q([[9, -40], [40, -40], [40, 40], [7, 40]]), 0.24); h.line(h.c([[-w, v0 - 2.6], [0, v0 + 0.2], [w, v0 - 2.6]]), 1.1, '#f0c437'); h.shine(h.q([[-12.6, -30], [-7, -30], [-7, 30], [-12.6, 30]]), 0.16); }); h.line(d, 0.95); if (h.fine) { h.line(h.q([[-16, v0 - 4], [-13.4, v0 - 6], [-15.4, v0 - 8]], false), 0.3, '#5a1f68'); h.line(h.c([[9, v0 - 9], [11, v0 - 7.4], [13, v0 - 9]]), 0.3, '#5a1f68'); }
  } }),
  htking: make({ at: 'perch', tall: 26, worn: 14.5, reach: 24, deep: 5, lean: -4, cast: 0.2, draw(h) {
    const e = h.worn && h.b ? (h.b.brimY + 1.4 - h.y) / h.s : 2, w = h.worn ? h.face.temple + 2 : 20, a = '#e0ab35', T = h.worn ? e - 22.5 : -18, V = (v: number) => e + ((v - 2) / 20) * (e - T);
    const vel = h.c([[-w * 0.96, V(-3)], [-w, V(-9)], [-w * 0.6, V(-15.4)], [0, V(-13.6)], [w * 0.6, V(-15.4)], [w, V(-9)], [w * 0.96, V(-3)]]) + 'Z'; h.solid(vel, '#8c1f3f', { lit: false, inside: () => { for (const u of [-10, 10]) h.shade(h.c([[u - 2, V(-3)], [u, V(-9)], [u + 1, V(-16)], [u + 4, V(-9)], [u + 3, V(-3)]], true), 0.2); } });
    for (const g of [-1, 1]) { const q = h.c([[g * w * 0.98, V(-4)], [g * w * 1.08, V(-10)], [g * w * 0.72, V(-16.6)], [g * 2, V(-14.4)], [0, V(-15.6)]]); h.line(q, 3); h.line(q, 2.1, a); if (h.mid) for (const [u, v] of [[1.04, -8.6], [0.94, -12.6], [0.72, -15.6], [0.45, -15.9]]) h.fill(h.o(g * w * u, V(v), 1), '#fbf6ea', 0.35); }
    { const q = h.c([[0, V(-4)], [0.4, V(-9)], [0, V(-15)]]); h.line(q, 3); h.line(q, 2.1, a); } h.fill(h.o(0, V(-16), 2.3), '#e0ab35', 0.7); h.line(h.q([[0, V(-22)], [0, V(-17.4)]], false) + h.q([[-2.3, V(-20.2)], [2.3, V(-20.2)]], false), 2.2); h.line(h.q([[0, V(-22)], [0, V(-17.4)]], false) + h.q([[-2.3, V(-20.2)], [2.3, V(-20.2)]], false), 1.2, '#f2cf6b');
    const r = h.c([[-w, V(-5)], [0, V(-3)], [w, V(-5)], [w, V(1)], [0, V(3.2)], [-w, V(1)]], true); h.solid(r, a, { lit: false }); for (const [u, c] of [[-13, '#1f7a4d'], [0, '#9c1b33'], [13, '#2450a0']] as [number, string][]) stone(h, u, V(-0.4 - (u / 14) ** 2 * 1.2), u ? 2 : 2.8, u ? 1.9 : 2.3, c, '#f2cf6b'); if (h.mid) for (const u of [-6.6, 6.6]) h.fill(h.o(u, V(-0.5), 1.1), '#fbf6ea', 0.4);
    const f = h.c(shag([[-w - 0.6, V(0)], [0, V(2)], [w + 0.6, V(0)], [w + 1, V(3)], [0, V(5.4)], [-w - 1, V(3)]], 20, 0.8), true); h.fill(f, '#fbf6ea', 0.8); if (h.mid) for (const u of [-15, -7.6, 0, 7.6, 15]) h.fill(h.q([[u - 0.6, V(2.2)], [u + 0.6, V(2.2)], [u, V(4.4)]]), C.ink, 0);
  } }),
  htadmiral: make({ tall: 27, reach: 37, deep: 8, tilt: -3, lean: -5, cast: 0.3, drop: 0.8, draw(h) {
    const c = '#1f2b4d', d = h.c([[-36, 3], [-29, -4], [-18, -14], [-8, -21], [0, -23.6], [8, -21], [18, -14], [29, -4], [36, 3], [36, 3], [30, 6.4], [18, 3.4], [0, 2.4], [-18, 3.4], [-30, 6.4], [-36, 3]], true);
    h.solid(d, c, { sh: 10, inside: () => { const e = [[-37, 2.6], [-28.6, -4.6], [-17.6, -14.6], [-8, -21.6], [0, -24.2], [8, -21.6], [17.6, -14.6], [28.6, -4.6], [37, 2.6]] as Pt[]; h.line(h.c(e), 5.4, '#e0ab35'); if (h.mid) h.line(h.c(e.map(([u, v]) => [u * 0.94, v * 0.9 + 0.8])), 0.5, '#8a5f1a'); } });
    h.line(h.q([[9, -17], [13, 1.6]], false), 3.4); h.line(h.q([[9, -17], [13, 1.6]], false), 2.3, '#e0ab35'); h.fill(h.c(shag(ring(8.8, -16.4, 4.4, 4.2), 12, 0.7), true), '#b3302a', 0.7); h.fill(h.o(8.8, -16.4, 2.7, 2.6), '#fbf6ea', 0.4); h.fill(h.o(8.8, -16.4, 1.3), '#e0ab35', 0.4); h.fill(h.o(13, 1, 1.7), '#f2cf6b', 0.6);
    for (const g of [-1, 1]) { h.fill(h.c(shag([[g * 33, 2], [g * 37, 3], [g * 37, 8.6], [g * 32.6, 8.6]], 8, 0.4), true), '#e0ab35', 0.7); }
  } }),
};
export { anchor, feather, L, brim, sym };
