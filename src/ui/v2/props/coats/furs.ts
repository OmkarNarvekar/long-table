// The cold room: everything that was once wearing it itself, and one or two that never were.
import { blend, C, oval, type Pen, type Prop, type Props, type Pt } from '../../../props/kit';
import { belt, buttons, coat, ruff, turned, worn } from './cut';
import { hide } from './fur';
import { G2, isFur, path, Rack, side, type Mat, type Shape } from './rack';

const M = (fur: 'mink' | 'ranch'): Mat => ({ fur });
const plain = (m: Mat, out: number, up = 4, down = 32) => ruff(m, { out, up, down });
/** A fox from the neck to the end of its nose, looking down somebody's front. Drawn nose down, its chin at (0, 0). */
function face(r: Rack, x: number, y: number, k: number, g: 1 | -1, m: Mat, dk: string, pale: string) {
  const s = (q: Pt[]) => q.map(([a, b]) => [x + (a * 0.96 + b * 0.16 * g) * k, y + (b - a * 0.1 * g) * k] as Pt), sh = (...q: Pt[][]): Shape => q.map(s);
  const plain: Mat = { c: blend(hide(isFur(m) ? m.fur : 'fox'), pale, 0.34) };
  for (const e of G2) { r.cut(sh([[e * 2.2, -12], [e * 5, -17.6], [e * 7.4, -19.4]], [[e * 7.6, -14], [e * 6.4, -9.6]]), plain, 0.8); r.fill(sh([[e * 4, -12.6], [e * 6.7, -17.2]], [[e * 6.5, -12], [e * 5.6, -10.4]]), dk, 0); }
  r.cut(sh([[0, -13.4], [4.4, -12.4], [7, -9], [5.4, -5.4], [2.4, -2.2], [1.5, 0.4], [0, 1.2], [-1.5, 0.4], [-2.4, -2.2], [-5.4, -5.4], [-7, -9], [-4.4, -12.4], [0, -13.4]]), plain, 1);
  r.fill(sh([[0, -12.6], [2, -8], [1.2, -3], [0, -1], [-1.2, -3], [-2, -8], [0, -12.6]]), dk, 0, 0.75);
  for (const e of G2) r.fill(sh([[e * 6, -8.2], [e * 3.2, -5.6], [e * 1.2, -1.6]], [[e * 2.2, -1.8], [e * 4.8, -5]]), pale, 0);
  for (const e of G2) { r.line(s([[e * 1.8, -7.4], [e * 3, -8.1], [e * 4.4, -8]]), 1, dk); const q = s([[e * 3, -7.1]])[0]; r.p.fill(oval(q[0], q[1], 0.85 * k, 0.75 * k), '#d99a2e', { line: 0.35 }); r.p.dot(q[0], q[1], 0.38 * k, C.ink); }
  const q = s([[0, 0.3]])[0]; r.p.fill(oval(q[0], q[1], 1.35 * k, 1.05 * k), '#16131a', { line: 0.3 }); if (r.hi) r.p.dot(q[0] - 0.4 * k, q[1] - 0.35 * k, 0.28 * k, '#f4efe4');
}
/** Two foxes round the shoulders, one over each, with their faces on and their tails behind. */
const foxes = (fur: 'silver' | 'fox', dk: string, pale: string): Prop => {
  const m: Mat = { fur };
  const draw = (r: Rack) => {
    const { n, w } = r, st = r.still;
    for (const g of G2) {
      const s: Shape = st ? [[[0, -24], [16, -22], [30, -10], [34, 8], [29, 26], [22, 38]], [[9, 36]], [[14, 20], [15, 6], [9, -3], [0, -6]]] : [[[n * 0.96, -16], [n * 1.5 + 6, -15], [w * 0.72, -7], [w * 0.86, 3], [w * 0.8, 14], [w * 0.66, 30]], [[w * 0.3, 32], [w * 0.28, 16], [n * 1.2, 2], [n * 0.96, -16]]];
      r.shade(side(g, s.map((q) => q.map(([a, b]) => [a + 1.4, b + 2.4] as Pt))), 0.32); r.cut(side(g, s), m, 0.9);
    }
    if (st) {
      for (const g of G2) { r.cut(side(g, [[[26, 18], [38, 30], [42, 50], [35, 70], [27, 78]], [[24, 66], [24, 46], [16, 30]]]), m, 0.9); r.cut(side(g, [[[41, 58], [37, 72], [26, 82]], [[25, 70], [32, 62]]]), { fur: 'rabbit' }, 0.8); for (const x of [13, 20]) { r.line([[g * x, 36], [g * (x + 1.6), 46], [g * (x + 1), 55]], 3.6, C.ink); r.line([[g * x, 36], [g * (x + 1.6), 46], [g * (x + 1), 55]], 2.2, dk); } }
      face(r, -11, 52, 1.65, 1, m, dk, pale); face(r, 12, 44, 1.65, -1, m, dk, pale); r.line([[-4, 26], [1, 29], [6, 25]], 1.2, C.gold);
    } else { const k = r.lod === 2 ? 1 : 0.9; face(r, -w * 0.43, 12.2, k, 1, m, dk, pale); face(r, w * 0.43, 12.2, k, -1, m, dk, pale); }
  };
  return { still(p: Pen) { const r = new Rack(p, true, 10, 40, 80, 0.92); p.group({ t: 'translate(50 25)scale(.89)' }, () => draw(r)); }, on: { coat: worn({}, draw) } };
};
/** A wrap with no sleeves: a great roll of it round the shoulders, open at the front. */
const wrap = (m: Mat, lining: string, o: { tails?: boolean; clasp?: string } = {}): Prop => {
  const draw = (r: Rack) => {
    const { n, w } = r;
    if (r.still) {
      r.fill([[[-17, -12], [0, -17], [17, -12]], [[12, 60]], [[-12, 60]]], lining, 0.7); r.shade([[[-15, -11], [0, -14], [15, -11]], [[6, 24]], [[-6, 24]]], 0.3);
      for (const g of G2) { const s: Shape = [[[9, -15], [24, -13], [39, 2], [47, 26], [49, 52], [45, 70]], [[30, 77], [14, 78], [2, 73]], [[3, 46], [6, 20], [12, 2], [9, -15]]]; r.shade(side(g, s.map((q) => q.map(([a, b]) => [a, b + 2] as Pt))), 0.3); r.cut(side(g, s), m, 1); r.clip(path(side(g, s)), () => { if (g > 0) r.shade([[[30, -14], [34, 20], [31, 80]], [[60, 80]], [[60, -14]]], 0.2); else r.shine(side(g, [[[20, -12], [36, 3], [43, 24]], [[36, 24], [29, 6]]]), 0.35); }); }
      for (const g of G2) { const q: Shape = [[[7, -17], [20, -18], [29, -8], [27, 10], [17, 26]], [[9, 24], [13, 8], [7, -17]]]; r.shade(side(g, q.map((z) => z.map(([a, b]) => [a + (g > 0 ? 2 : 1), b + 2] as Pt))), 0.35); r.cut(side(g, q), m, 1); }
      if (o.clasp) for (const g of G2) r.button(g * 4.4, 27, 3, o.clasp, false);
    } else for (const g of G2) {
      const s: Shape = [[[n * 1.1, -10], [w * 0.5, -8], [w * 0.86, -2], [w * 1.04, 8], [w * 1.1, 34]], [[n * 0.9, 36], [n * 1.05, 10], [n * 1.1, -10]]]; r.cut(side(g, s), m, 1); r.clip(path(side(g, s)), () => { if (g > 0) r.shade([[[w * 0.6, -12], [w * 0.68, 10], [w * 0.66, 36]], [[w * 1.3, 36]], [[w * 1.3, -12]]], 0.2); });
      const q: Shape = [[[n * 0.98, -17], [n * 1.5 + 5, -17.4], [w * 0.64, -9], [w * 0.68, 4], [w * 0.52, 20], [w * 0.36, 32]], [[n * 0.9, 34], [n * 1.1, 12], [n * 0.98, -17]]]; r.shade(side(g, q.map((z) => z.map(([a, b]) => [a + (g > 0 ? 2.4 : 1.2), b + 2] as Pt))), 0.34); r.cut(side(g, q), m, 1); if (g > 0) r.clip(path(q), () => r.shade([[[w * 0.5, -16], [w * 0.52, 2], [w * 0.38, 34]], [[w, 34]], [[w, -16]]], 0.18));
    }
  };
  return { still(p: Pen) { const r = new Rack(p, true, 10, 40, 80, 0.94); p.group({ t: 'translate(50 20)scale(.96)' }, () => draw(r)); }, on: { coat: worn({}, draw) } };
};

export const FURS: Props = {
  fur: coat({ m: { fur: 'beaver' }, len: 96, depth: 30, lap: 4, gap: 8, flare: 6, full: 1.2, wide: 3, lining: '#c98b4a', collar: plain({ fur: 'beaver' }, 15, 3, 31), cuff: (r, g, k) => turned(r, g, k, { fur: 'beaver' }, 11) }),
  mink: coat({ m: M('mink'), len: 132, depth: 44, lap: 5, gap: 9, flare: 13, full: 1.35, wide: 4, lining: '#e2c9a0', collar: plain(M('ranch'), 17, 6, 46), cuff: (r, g, k) => turned(r, g, k, M('ranch'), 13) }),
  raccoon: coat({ m: { fur: 'raccoon' }, len: 124, depth: 32, lap: 6, gap: 8, flare: 7, full: 1.4, wide: 5, lining: '#7a4a2a', collar: plain({ fur: 'beaver' }, 16, 5), parts: (r) => buttons(r, 42, 18, 3, '#5a3a24', { r: 3.2 }) }),
  ctfox: coat({ m: { fur: 'fox' }, len: 74, depth: 30, lap: 1, gap: 9, flare: 5, full: 1.35, arm: 62, wide: 3, lining: '#7a2f1c', collar: plain({ fur: 'fox' }, 17, 8, 34) }),
  ctpair: foxes('silver', '#17151c', '#c9cdd2'),
  ctleopard: coat({ m: { fur: 'leopard' }, len: 94, depth: 26, lap: 9, gap: 8, flare: 9, full: 1.15, wide: 1, lining: '#2b1d17', collar: plain({ fur: 'seal' }, 12, 2, 28), cuff: (r, g, k) => turned(r, g, k, { fur: 'seal' }, 8), parts: (r) => { buttons(r, 37, 18, 2, '#1a1512', { x: 8, r: 3.2 }); } }),
  ctastra: coat({ m: { fur: 'astrakhan' }, len: 112, depth: 24, lap: 8, gap: 8, flare: 7, wide: 2, lining: '#6b2a3a', collar: plain({ fur: 'grey' }, 13, 4, 27), cuff: (r, g, k) => turned(r, g, k, { fur: 'grey' }, 10), parts: (r) => { for (const y of r.still ? [38, 55, 72] : []) { r.line([[-10, y], [0, y - 1.4], [10, y]], 2.2, '#77757f'); r.button(-7, y, 2.6, '#16141a', false); r.button(7, y, 2.6, '#16141a', false); } } }),
  ctchin: wrap({ fur: 'chinchilla' }, '#8f9bb0'),
  cterm: wrap({ fur: 'ermine' }, '#a3212f', { clasp: C.gold }),
  ctsable: coat({ m: { fur: 'sable' }, len: 130, depth: 36, lap: 7, gap: 9, flare: 10, full: 1.45, wide: 5, lining: '#c98f3a', collar: plain({ fur: 'sable' }, 18, 7, 38), cuff: (r, g, k) => turned(r, g, k, { fur: 'sable' }, 14, 2) }),
  ctbuffalo: coat({ m: { fur: 'buffalo' }, len: 116, depth: 20, lap: 9, gap: 7, flare: 6, full: 1.45, wide: 6, lining: '#1f2f56', collar: plain({ fur: 'buffalo' }, 15, 5, 24), parts: (r) => { buttons(r, 32, 18, 4, '#d8a23c', { x: 0, r: 3, eyes: false }); belt(r, { c: '#2a1c16' }, 54, { buckle: C.brass, h: 5, w: r.w * 0.8 }); if (!r.still) { const x = r.w * 0.56, y = 6; r.fill(path([[[x - 4, y - 4], [x, y - 5.4], [x + 4, y - 4]], [[x + 3.6, y + 2], [x, y + 6], [x - 3.6, y + 2]]]), C.silver, 0.7); r.p.dot(x, y, 1.5, C.navy); } else { r.fill(path([[[17, 16], [22, 14.4], [27, 16]], [[26.5, 23], [22, 28], [17.5, 23]]]), C.silver, 0.7); r.p.dot(22, 20.6, 2, C.navy); } } }),
  ctfake: coat({ m: { fur: 'pinkfur' }, len: 66, depth: 28, lap: 1, gap: 9, flare: 3, full: 1.35, arm: 64, wide: 2, lining: '#4f2a6a', collar: plain({ fur: 'pinkfur' }, 15, 6, 31) }),
};
