// Hats with a brim all the way round: felts, straws, bowlers and toppers.
import { C, type Cloth, type Props, type Pt } from '../../../props/kit';
import { band, bow, box, brim, brimBack, dark, feather, inWindow, L, light, make, stitch, sym, type Block, type Make } from './block';

type Shape = 'pinch' | 'gutter' | 'tear' | 'dome' | 'pork' | 'flat' | 'stove' | 'ridge' | 'west' | 'bell';
/** The crown, from the left round to the right. T is how tall it is. */
const CROWN: Record<Shape, (T: number) => Pt[]> = {
  pinch: (T) => [[-20, 2], [-20, -5], [-18.6, -T * 0.66], [-15.4, -T * 0.9], [-10.5, -T], [-4.5, -T + 1.2], [0.5, -T + 3], [5.5, -T + 0.6], [11.5, -T - 0.8], [15.8, -T * 0.88], [18.7, -T * 0.64], [20, -5], [20, 2]],
  gutter: (T) => [[-20, 2], [-19.6, -7], [-17.9, -T * 0.7], [-15, -T * 0.94], [-10.5, -T], [-5, -T + 0.8], [0, -T + 3.6], [5, -T + 0.8], [10.5, -T], [15, -T * 0.94], [17.9, -T * 0.7], [19.6, -7], [20, 2]],
  tear: (T) => [[-20, 2], [-19.8, -6], [-17.6, -T * 0.7], [-12, -T * 0.95], [-4, -T - 0.4], [3, -T + 0.4], [9, -T + 0.2], [14.5, -T * 0.9], [18.4, -T * 0.66], [20, -5], [20, 2]],
  dome: (T) => [[-20, 2], [-20.2, -6], [-18, -T * 0.6], [-12.4, -T * 0.88], [-5, -T * 0.99], [0, -T], [5, -T * 0.99], [12.4, -T * 0.88], [18, -T * 0.6], [20.2, -6], [20, 2]],
  pork: (T) => [[-20, 2], [-19.6, -6], [-19.2, -T * 0.86], [-17.6, -T], [-14, -T + 0.2], [0, -T + 1.5], [14, -T + 0.2], [17.6, -T], [19.2, -T * 0.86], [19.6, -6], [20, 2]],
  flat: (T) => [[-20, 2], [-19.6, -T + 1], [-19.3, -T], [-19.3, -T], [0, -T - 0.9], [19.3, -T], [19.3, -T], [19.6, -T + 1], [20, 2]],
  stove: (T) => [[-20, 2], [-18.8, -T * 0.34], [-19, -T * 0.72], [-20.6, -T], [-20.6, -T], [0, -T - 1.3], [20.6, -T], [20.6, -T], [19, -T * 0.72], [18.8, -T * 0.34], [20, 2]],
  ridge: (T) => [[-20, 2], [-20.2, -7], [-17.8, -T * 0.72], [-10, -T * 0.93], [-2.6, -T + 0.6], [0, -T - 1.2], [2.6, -T + 0.6], [10, -T * 0.93], [17.8, -T * 0.72], [20.2, -7], [20, 2]],
  west: (T) => [[-19.6, 2], [-19.4, -6], [-17.8, -T * 0.66], [-15, -T * 0.93], [-10.5, -T], [-5.5, -T + 2], [-2, -T + 2.8], [2, -T + 2.8], [5.5, -T + 2], [10.5, -T], [15, -T * 0.93], [17.8, -T * 0.66], [19.4, -6], [19.6, 2]],
  bell: (T) => [[-20, 2], [-17.8, -T * 0.3], [-18.6, -T * 0.74], [-20.2, -T], [-20.2, -T], [0, -T - 1.2], [20.2, -T], [20.2, -T], [18.6, -T * 0.74], [17.8, -T * 0.3], [20, 2]],
};
/** The dents. */
function dents(h: Block, k: Shape, T: number) {
  if (k === 'pinch') { h.shade(h.c([[-12.6, -T + 2.4], [-9, -T + 4.4], [-5.6, -T * 0.5], [-7.4, -T * 0.42], [-10.6, -T * 0.6]], true), 0.24); h.shade(h.c([[4.6, -T + 3.6], [11.6, -T + 2.2], [10.2, -T * 0.62], [6.6, -T * 0.4], [5, -T * 0.55]], true), 0.3); h.shade(h.c([[-9, -T - 1], [-4, -T + 3.4], [1, -T + 5.4], [6, -T + 2.8], [10, -T - 1.6]], true), 0.2); if (h.mid) h.shine(h.c([[-3.4, -T + 6], [1.2, -T + 7], [1.8, -T * 0.52], [-1.8, -T * 0.5]], true), 0.13); }
  if (k === 'gutter') { h.shade(h.c([[-11, -T - 1], [-4, -T + 2.4], [0, -T + 6.6], [4, -T + 2.4], [11, -T - 1]], true), 0.34); h.line(h.c([[-1.6, -T + 5], [0, -T * 0.62], [0.4, -T * 0.48]]), 0.5, undefined, 0.5); }
  if (k === 'tear') { h.shade(h.c([[-7, -T - 1], [0, -T + 3], [8, -T - 0.6], [5.6, -T * 0.62], [2.4, -T * 0.44], [0, -T * 0.7]], true), 0.26); h.shade(h.c([[-13.4, -T * 0.86], [-9.4, -T * 0.8], [-8, -T * 0.5], [-11, -T * 0.55]], true), 0.2); }
  if (k === 'pork') { h.shade(h.c([[-18, -T + 0.6], [0, -T + 2.1], [18, -T + 0.6], [17, -T + 3.4], [0, -T + 4.8], [-17, -T + 3.4]], true), 0.3); h.shine(h.c([[-18.6, -T + 3.6], [0, -T + 5.2], [8, -T + 4.8], [8, -T + 5.8], [0, -T + 6.2], [-18.6, -T + 4.8]], true), 0.3); }
  if (k === 'ridge') { h.line(h.c([[-1.1, -T + 0.6], [-0.9, -T * 0.6], [-0.5, -T * 0.36]]), 0.4); h.shade(h.c([[0, -T - 1], [1, -T * 0.6], [0.4, -T * 0.34], [3.8, -T * 0.55], [3.4, -T]], true), 0.24); }
  if (k === 'west') { h.shade(h.c([[-13, -T + 1], [-8, -T + 5], [-5.8, -T * 0.42], [-9, -T * 0.36], [-12, -T * 0.6]], true), 0.24); h.shade(h.c([[7, -T + 4], [13, -T + 1], [11.6, -T * 0.6], [7.4, -T * 0.36], [5.8, -T * 0.5]], true), 0.3); h.shade(h.c([[-8, -T], [0, -T + 2], [8, -T], [3, -T + 7], [0, -T + 9], [-3, -T + 7]], true), 0.22); }
  if (k === 'dome' && h.mid) h.shine(h.c([[-12.5, -T * 0.82], [-7, -T * 0.93], [-3, -T * 0.94], [-7.6, -T * 0.84], [-12, -T * 0.7]], true), 0.34);
}
interface Felt { k: Shape; T: number; c: string; cloth?: Cloth; band: string | Cloth; bw?: number; r: number; l?: number; up?: number; upL?: number; dip?: number; edge?: string; under?: string; tilt?: number; lean?: number; drop?: number; cast?: number; bow?: string | false; more?(h: Block, T: number): void; still?: Make['still'] }
const felt = (o: Felt): Make => ({
  tall: o.T + 2, reach: Math.max(o.r, o.l ?? 0) + 2, deep: (o.dip ?? 4) + 4, tilt: o.tilt, lean: o.lean, drop: o.drop, cast: o.cast, still: o.still,
  draw(h) {
    const b = { r: o.r, l: o.l, up: o.up, upL: o.upL, dip: o.dip, c: o.c, weave: o.cloth && { ...o.cloth, c: light(o.cloth.c, 0.07) }, edge: o.edge, under: o.under }, d = h.c(CROWN[o.k](o.T)) + 'Z', w = o.bw ?? 6;
    brimBack(h, b); h.solid(d, o.cloth ?? o.c, { inside: () => dents(h, o.k, o.T) }); if (w) band(h, d, -w, 0.6, o.band);
    if (o.bow !== false && w) { const c = o.bow ?? (typeof o.band === 'string' ? o.band : o.band.c); h.in(d + h.o(19, -w / 2, 1, w), () => bow(h, 14.6, -w / 2 + 0.9, 4.6, w * 0.46, light(c, 0.13), 0.9)); }
    o.more?.(h, o.T); brim(h, b);
  },
});
const F = (o: Felt) => make(felt(o));
const fern = (h: Block, u: number, v: number, a: string, b: string, n = 1) => { feather(h, [u, v], [u + 1.5, v - 6 * n], [u + 5, v - 12 * n], 1.5, a, { bars: b }); feather(h, [u - 0.6, v], [u - 0.6, v - 4 * n], [u + 1, v - 8.5 * n], 1.1, b); };
/** The plaiting of a straw, in rings. */
const plait = (h: Block, T: number, c: string, k: Shape = 'pinch') => { if (h.mid) h.in(h.c(CROWN[k](T)) + 'Z', () => { for (let v = -T + 2.6; v < -7; v += h.fine ? 1.9 : 3.2) h.line(h.c([[-20.5, v - 0.6], [0, v + 1], [20.5, v - 0.6]]), 0.3, c, 0.75); }); };
const straw: Cloth = { c: '#edd59a', weave: 'check', with: '#c79d4f', size: 0.42 };

const fino = felt({ k: 'ridge', T: 20.5, c: '#f8edcf', band: C.ink, bw: 5, r: 32, l: 32, up: 4, dip: 4.4, tilt: -4, edge: '#efdcae' });
export const FELTS: Props = {
  felt: F({ k: 'pinch', T: 21, c: '#8a8f93', band: '#4d535a', r: 31, l: 32, up: 3, upL: 4.5, dip: 4.6, tilt: -4 }),
  hom: F({ k: 'gutter', T: 21, c: '#35313a', band: '#15121a', bw: 6.6, r: 28.5, up: 7.4, dip: 2.6, edge: '#5a5263', tilt: 0, lean: -4, cast: 0.24 }),
  whitefedora: F({ k: 'pinch', T: 22, c: '#f7efdc', band: '#1d181c', bw: 7.4, r: 35, l: 36, up: 2, upL: 6, dip: 5.4, tilt: -6, under: '#a89c86', edge: '#fffaf0' }),
  fine: F({ k: 'tear', T: 22, c: '#a7b0bb', band: '#2f3d5c', bw: 6.6, r: 33, l: 33, up: 3.6, upL: 5, dip: 5, tilt: -5, edge: '#2f3d5c', more: (h) => { const f: [string, string] = ['#b3302a', '#2b1f2b']; feather(h, [13.4, -3], [13, -7], [14.6, -11.5], 1.3, f[0], { tip: f[1] }); } }),
  trilby: F({ k: 'pinch', T: 18.5, c: '#b9863f', cloth: { c: '#c6954c', weave: 'check', with: '#6a3d1e', size: 0.85 }, band: '#7b2a1f', bw: 4.6, r: 25.5, up: 5.5, dip: 2.2, tilt: 5, drop: -1, cast: 0.16, more: (h) => fern(h, 13, -2, '#d9a63a', '#2f5d3f', 0.8) }),
  straw: F({ k: 'flat', T: 15.5, c: straw.c, cloth: straw, band: { c: '#25406b', weave: 'plain' }, bw: 8, r: 31, up: 0.6, dip: 2.2, tilt: -5, lean: -7, bow: '#b3302a', more: (h) => { h.in(h.c(CROWN.flat(15.5)) + 'Z', () => h.line(h.c([[-22, -4.8], [0, -3], [22, -4.8]]), 2.2, '#b3302a')); h.fill(h.q([[13.4, -8], [18.8, -8.6], [18.8, -0.2], [16, -2.2], [13.4, 0.4]]), '#b3302a', 0.5); } }),
  panama: F({ k: 'pinch', T: 20, c: '#f2e2b5', cloth: { c: '#f2e2b5', weave: 'check', with: '#d9bd7c', size: 0.34 }, band: '#6b4327', bw: 5, r: 33, l: 34, up: 1, upL: 3, dip: 6, tilt: -4, more: (h, T) => plait(h, T, '#c9a75d') }),
  bowler: F({ k: 'dome', T: 22.5, c: '#2f2a2e', band: '#131014', bw: 4.4, r: 27, up: 6.8, dip: 2, edge: '#4b434b', tilt: -2, lean: -6 }),
  top: F({ k: 'stove', T: 31, c: '#2a2630', band: '#121015', bw: 6, r: 27.5, up: 5.2, dip: 2.2, tilt: -4, lean: -7, edge: '#4a4453', more: (h, T) => { const d = h.c(CROWN.stove(T)) + 'Z'; h.in(d, () => { h.shine(h.c([[-14.5, -T - 1], [-13.4, -T * 0.6], [-14, -6], [-10.4, -6], [-9.6, -T * 0.6], [-10, -T - 1]], true), 0.34); h.shine(h.c([[-7.6, -T - 1], [-7, -T * 0.6], [-7.4, -6.4], [-6.3, -6.4], [-5.9, -T * 0.6], [-6.4, -T - 1]], true), 0.24); }); } }),

  htsnap: F({ k: 'tear', T: 21, c: '#8b5a33', band: '#3c2417', r: 30.5, l: 31, up: 4.6, upL: 2, dip: 6.4, tilt: 5, more: (h) => fern(h, 12.6, -1, '#c39a5f', '#43291b', 0.9) }),
  htwide: F({ k: 'pinch', T: 24, c: '#c7c9c4', band: '#55304f', bw: 9, r: 38, l: 39, up: 1, upL: 6.5, dip: 7, tilt: -7, under: '#7f8480', drop: 0.4 }),
  htstingy: F({ k: 'pinch', T: 16.5, c: '#4f6a63', cloth: { c: '#4f6a63', weave: 'tweed', with: '#a3b9a5', size: 0.8 }, band: { c: '#1f2e2d' }, bw: 4.2, r: 24.6, up: 2.6, dip: 2.2, tilt: -5, more: (h) => feather(h, [12.6, -2], [12.4, -6], [14.4, -10], 1.2, '#d9792f', { tip: '#2f5d8c' }) }),
  htholed: F({ k: 'dome', T: 22.5, c: '#704528', band: '#3a2216', bw: 4.6, r: 27.5, up: 7.2, dip: 2, edge: '#3a2216', tilt: 4, more: (h) => { h.fill(h.c([[-8.4, -12], [-6.4, -14.2], [-3.6, -13.4], [-2.8, -10.8], [-4.6, -8.8], [-7.6, -9.2]], true), '#c9986a', 0.5); h.fill(h.o(-5.4, -11.5, 1.9, 2), '#140b0e', 0.4); if (h.mid) h.line(h.q([[-7.8, -13], [-9, -15.4], [-8.4, -17]], false) + h.q([[-3, -10], [0.4, -8.4]], false) + h.q([[-7.6, -9.2], [-10, -7.8]], false), 0.45); } }),
  htbeaver: F({ k: 'gutter', T: 22.5, c: '#20503f', cloth: { c: '#22594a', weave: 'moire', with: '#3c7a66', size: 0.7 }, band: '#10241f', bw: 7.2, r: 33, up: 5, dip: 4.6, tilt: -5, edge: '#d9a63a', more: (h) => { feather(h, [13, -2], [11.6, -9], [14.4, -16], 1.7, '#e6c983', { bars: '#6b4327' }); } }),
  htcrooner: F({ k: 'tear', T: 18, c: '#33445f', band: '#d9792f', bw: 5.4, r: 26.5, up: 1.6, upL: 5, dip: 4, tilt: -10, lean: -9, drop: 0.6 }),
  htcoconut: F({ k: 'tear', T: 19.5, c: '#a9713b', cloth: { c: '#a9713b', weave: 'check', with: '#6b4327', size: 0.5 }, band: { c: '#1f6b6a', weave: 'rep', with: '#efe3c8', size: 0.6 }, bw: 8.6, r: 29.5, up: 3.4, dip: 4.2, tilt: -5, bow: false, more: (h) => { if (h.mid) h.in(h.c(CROWN.tear(19.5)) + 'Z', () => { for (const v of [-5.6, -3]) h.line(h.c([[-22, v - 0.6], [0, v + 1.4], [22, v - 0.6]]), 0.45, '#123f40'); }); } }),
  htoptimo: F({ k: 'ridge', T: 22, c: '#e6cb8b', cloth: { c: '#e6cb8b', weave: 'check', with: '#bb9246', size: 0.5 }, band: '#2f5d3f', bw: 6, r: 38, up: -1, dip: 6.6, tilt: -3, more: (h, T) => plait(h, T, '#a87b3c', 'ridge') }),
  htfino: make({ ...fino, still(p) {
    p.fill(box(8, 66, 84, 26, 1.5), '#c39a5f', { line: 1.6 }); p.fill(box(8, 66, 84, 6), '#dcb87a', { line: 1.2 }); p.shade(box(74, 66, 18, 26), 0.2); if (p.lod) { p.line('M14 79Q34 76 60 80T88 78M14 87Q40 84 70 88', 0.5, '#8a5f31'); p.text(44, 85, 'Nº 1', 9, '#6b2a1c', { fontWeight: 700 }); }
    inWindow(p, { ...fino, lean: -4 }, 50, 36, 72);
  } }),
  htpork: F({ k: 'pork', T: 14.6, c: '#5b2b3c', band: '#1e1218', bw: 6, r: 28.6, up: 4.2, dip: 2.8, tilt: -5, edge: '#85506a', more: (h) => feather(h, [14, -2], [15, -7], [19, -10.6], 1.3, '#d9a63a', { tip: '#b3302a' }) }),
  httyrol: F({ k: 'tear', T: 20.5, c: '#4c6b3a', cloth: { c: '#4f7040', weave: 'moire', with: '#6f9159', size: 0.6 }, band: '#a8502a', bw: 4.4, r: 25, l: 27, up: 1.6, upL: 6.4, dip: 3.6, tilt: -6, bow: false, more: (h) => {
    const d = h.c(CROWN.tear(20.5)) + 'Z'; h.in(d, () => { for (const v of [-4, -2.4]) h.line(h.c([[-22, v - 0.8], [0, v + 1], [22, v - 0.8]]), 0.55, '#efe3c8'); });
    const q: Pt[] = Array.from({ length: 13 }, (_, i) => [13.5 + (i - 6) * (i % 2 ? 0.95 : 0.72), -22 - (i % 2 ? 2.5 : 0) + Math.abs(i - 6) * 0.9] as Pt);
    h.fill(h.q([[12.6, -3.4], ...q, [14.8, -3.4]]), '#43291b', 0.6); h.in(h.q([[12.6, -3.4], ...q, [14.8, -3.4]]), () => h.fill(h.q([[4, -30], [24, -30], [24, -18.6], [13.5, -20], [4, -18.6]]), '#efe3c8', 0)); h.fill(h.c([[11.4, -4.6], [13.6, -6.4], [16, -4.6], [15.4, -1.6], [12, -1.6]], true), C.silver, 0.6);
  } }),
  htstetson: F({ k: 'west', T: 25, c: '#e8d3a6', band: '#6b4327', bw: 3.6, r: 38, up: 13, dip: 7, tilt: -3, under: '#a88c5c', edge: '#c39a5f', bow: false, more: (h) => { h.fill(h.q([[11.6, -4.6], [17.6, -5.2], [17.6, -0.4], [11.6, 0.4]]), C.silver, 0.6); if (h.mid) h.fill(h.o(14.6, -2.6, 1), '#1f6b6a', 0.3); } }),
  htpink: F({ k: 'west', T: 24, c: '#e8799f', band: '#fbf6ea', bw: 4, r: 37, up: 14, dip: 6.4, tilt: -6, under: '#a04468', edge: '#fbf6ea', bow: false, more: (h) => {
    h.in(h.c(CROWN.west(24)) + 'Z', () => { for (let u = -18; u <= 18; u += h.fine ? 3 : 6) h.fill(h.o(u, -1.9 + 1.7 * (1 - (u / 20) ** 2), 0.95), '#9ed3dd', 0.3); });
    h.fill(h.q([[-7, -8.4], [-8.4, -15.4], [-4.4, -12.4], [-2.2, -17], [0, -12.6], [2.2, -17], [4.4, -12.4], [8.4, -15.4], [7, -8.4]]), C.silver, 0.6); if (h.mid) for (const [u, v] of [[-8.4, -15.6], [-2.2, -17.2], [2.2, -17.2], [8.4, -15.6], [0, -10.2]]) h.fill(h.o(u, v, 0.9), '#fffdf6', 0.35);
  } }),
  htbolero: F({ k: 'flat', T: 15.6, c: '#2b2629', band: '#0f0c0e', bw: 5, r: 35, up: -0.4, dip: 3.4, tilt: -6, edge: '#b3302a', bow: '#b3302a', more: (h) => { if (!h.worn) return; } }),
  htcard: F({ k: 'bell', T: 29, c: '#5a2440', band: { c: '#d9a63a', weave: 'stripe', with: '#a5702a', size: 0.7 }, bw: 8, r: 28, up: 6.4, dip: 2.6, tilt: 6, lean: 6, edge: '#d9a63a', bow: false, more: (h, T) => {
    h.in(h.c(CROWN.bell(T)) + 'Z', () => h.shine(h.c([[-13, -T], [-11.6, -T * 0.6], [-12.4, -9.6], [-9.2, -9.4], [-8.4, -T * 0.6], [-9, -T]], true), 0.2));
    h.turn(14, 9, -8, () => { h.fill(h.q([[4, -18.6], [14, -18.6], [14, -4], [4, -4]]), '#fbf6ea', 0.7); h.fill(h.c([[9, -15], [11.8, -11.2], [10, -9.6], [9, -10.6], [8, -9.6], [6.2, -11.2]], true) + h.q([[9, -11], [10.2, -7.6], [7.8, -7.6]]), C.ink, 0); if (h.fine) h.text(5.6, -15.6, 'A', 3, C.ink, { fontWeight: 700 }); });
    band(h, h.c(CROWN.bell(T)) + 'Z', -5, 0.6, { c: '#d9a63a', weave: 'stripe', with: '#a5702a', size: 0.7 });
  } }),
  httopgrey: F({ k: 'bell', T: 27, c: '#b3b5b6', band: '#1d181c', bw: 9, r: 28, up: 6, dip: 2.4, tilt: -3, edge: '#8b8e92', under: '#77797d', more: (h, T) => h.in(h.c(CROWN.bell(T)) + 'Z', () => h.shine(h.c([[-13.6, -T], [-11.8, -T * 0.66], [-12.4, -10], [-8.6, -10], [-7.6, -T * 0.66], [-8.6, -T]], true), 0.45)) }),
  htslouch: make({ ...felt({ k: 'tear', T: 21.5, c: '#7a3157', band: '#3a1830', bw: 5.4, r: 31, l: 35, up: 7, upL: -5, dip: 7.6, tilt: -8, lean: -3, under: '#45182f', bow: false, drop: 1, cast: 0.34, more: (h) => feather(h, [14, -1], [20, -10], [17.4, -22], 2, '#d99a94', { tip: '#3a1830' }) }) }),
  htfloppy: make({ tall: 21, reach: 42, deep: 14, tilt: -3, lean: -3, cast: 0.34, drop: 0.6, back(h) { h.fill(h.c([[-41, 6], [-30, -4], [0, -7], [30, -4], [41, 6], [30, 11], [-30, 11]], true), '#57201a', 0.9); }, draw(h) {
    const d = h.c(CROWN.dome(20)) + 'Z', c = '#a8402a'; h.solid(d, c, { inside: () => { h.shade(h.c([[-3, -20], [0, -14], [5, -19], [3, -11], [-1, -12]], true), 0.2); } }); band(h, d, -6, 0.6, { c: '#e6c983', weave: 'floral', with: '#6d7a3c', size: 0.8 });
    const low: Pt[] = [[41, 6.4], [36, 11], [27, 7], [17, 6.4], [7, 7.4], [-4, 6.2], [-16, 6.6], [-27, 9.4], [-36, 12], [-41, 7]], e = h.c([[-41, 6], [-30, -0.6], [-20, -1], [0, 1.4], [20, -1], [30, -0.4], [41, 5.6], ...low], true);
    h.fill(e, light(c, 0.06), 0); h.in(e, () => { h.shade(h.c([[18, -2], [30, 0], [42, 6], [37, 12], [29, 6], [20, 3.4], [4, 3.4], [-10, 2.4], [-20, -1]], true), 0.24); h.shade(h.c([[-30, 0], [-27, 4], [-31, 12], [-24, 10], [-22, 2]], true), 0.2); stitch(h, low.map(([u, v]) => [u * 0.96, v - 1.3]), '#e6c983', 0.35); }); h.line(e, 0.95);
  } }),
};
export { CROWN, F, felt, fern, L, plait, straw, sym };
