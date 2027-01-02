// The barber's, from the nose down. Each is drawn on him, and in the shop in a shaving mirror.
import { blend, box, C, curve, dark, light, oval, poly, type Body, type Pen, type Prop, type Props, type Pt } from '../../../props/kit';
import { BLOCK, head, lock, ruffle, Side, spiky, zoom } from './lib';

type Draw = (p: Pen, b: Body) => void;
const X = (b: Body, g: number, k: number) => b.cx + g * k;
const NUT = '#4a2e1f', JET = '#2a2120', GINGER = '#a8521f', GREY = '#a39b90', FAIR = '#bd8a42';

/** The hair of a beard: `o` is its outside edge on the right, from the ear down to under the chin, `i` the edge next to the face, from the ear in to under the lip. */
function beard(p: Pen, b: Body, o: Pt[], i: Pt[], c0: string, x: { rough?: number; n?: number; curl?: number; split?: boolean } = {}) {
  const c = c0, l = (q: Pt[]): Pt[] => q.map(([u, y]) => [2 * b.cx - u, y]), lo = l(o), li = l(i), whole = x.split ? [[o, i], [lo, li]] : [[[...lo, ...o.slice().reverse().slice(1)], [...i, ...li.slice().reverse().slice(1)]]];
  const ds = whole.map(([a, z]) => { const edge = x.curl ? ruffle(a, x.curl) : x.rough ? poly(spiky(a, Math.round(8 + a.length * 3), () => x.rough!, 0.2), false) : curve(a); return `${edge}L${curve(x.split ? z.slice().reverse() : z).slice(1)}Z`; });
  ds.forEach((d, k) => {
    p.fill(d, c, { line: 0.8 });
    p.group({ clip: d }, () => {
      for (const [g, S] of [[-1, new Side(lo, li)], [1, new Side(o, i)]] as [number, Side][]) {
        if (x.split && (k === 0 ? 1 : -1) !== g) continue;
        if (g > 0) p.shade(S.patch(0, 1, -0.3, 0.42), 0.24);
        p.shade(S.patch(0.3, 1, 0.86, 1.1), 0.25);
        const n = p.lod === 2 ? x.n ?? 13 : p.lod ? 6 : 0;
        for (let j = 0; j < n; j++) { const s = 0.06 + (j / n) * 0.94; p.fill(lock([S.at(s * 0.94, 0.92 - (j % 3) * 0.12), S.at(s * 0.98, 0.5), S.at(s, 0.08 + (j % 2) * 0.1)], b.H * 0.014, 0.4), j % 4 === 1 && g < 0 ? light(c, 0.38) : dark(c, 0.45), { line: 0 }); }
        if (g < 0) p.fill(lock([S.at(0.34, 0.6), S.at(0.5, 0.5), S.at(0.68, 0.5)], b.H * 0.032), light(c, 0.3), { line: 0 });
      }
    });
  });
}
const jaw = (b: Body, v: number, len: number, w = 0.42): Pt[] => [[b.cx + b.cheek + 0.3, b.eyeY + b.H * 0.02], [b.cx + (b.cheek + b.jaw) / 2 + v * 0.7 + 0.4, b.noseY], [b.cx + b.jaw + v, b.jawY], [b.cx + b.jaw * 0.76 + v, b.chinY - b.H * 0.02 + len * 0.3], [b.cx + b.jaw * w + v * 0.3, b.chinY + len * 0.86], [b.cx, b.chinY + len]];
const lip = (b: Body) => b.mouthY + b.H * 0.045;
const cheeks = (b: Body, k = 0): Pt[] => [[b.cx + b.cheek * 0.92, b.eyeY + b.H * 0.03], [b.cx + b.cheek * 0.8, b.noseY - b.H * 0.02 + k], [b.cx + b.mw + 2.9, b.mouthY - b.H * 0.03 + k], [b.cx + b.mw + 1.3, b.mouthY + b.H * 0.02], [b.cx + b.mw * 0.5, lip(b) + 0.4], [b.cx, lip(b) + 0.9]];
/** A moustache: a lock each way from under the nose. Offsets are from the middle of the lip, in half-mouths across and in heads down. */
function stache(p: Pen, b: Body, pts: Pt[], w: number, c: string, x: { peak?: number; ends?: number; n?: number; gap?: number } = {}) {
  const y0 = b.noseY + (b.mouthY - b.noseY) * 0.56;
  for (const g of [-1, 1]) {
    const q = pts.map(([u, v]): Pt => [X(b, g, u * b.mw + (x.gap ?? 0.15)), y0 + v * b.H]), d = lock(q, w * b.H, x.peak ?? 0.35, x.ends ?? 0.12); p.fill(d, c, { line: 0.65 });
    if (p.lod && w > 0.02) p.group({ clip: d }, () => { const n = p.lod === 2 ? x.n ?? 5 : 2; if (g > 0) p.shade(lock(q.map(([u, v]): Pt => [u, v + w * b.H * 0.35]), w * b.H * 0.5), 0.25); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n - 0.5; p.fill(lock(q.map(([u, v], i): Pt => [u, v + f * w * b.H * (1 - i / q.length)]), b.H * 0.007), k === 1 ? light(c, 0.4) : dark(c, 0.45), { line: 0 }); } });
  }
}
const patch: Draw = (p, b) => { const c = b.locks, y = lip(b); p.fill(curve([[b.cx - 1.6, y - 0.6], [b.cx + 1.6, y - 0.6], [b.cx + 0.9, y + 2.6], [b.cx - 0.9, y + 2.6]], true), c, { line: 0.5 }); };
/** The chin and no more. */
function chin(p: Pen, b: Body, w: number, len: number, point: number, c: string) { const y = lip(b); beard(p, b, [[b.cx + b.mw * 0.55, y - 0.4], [b.cx + b.mw * w, y + b.H * 0.05], [b.cx + b.mw * w * 0.9, b.chinY - 1], [b.cx + b.mw * (1 - point) * 0.7, b.chinY + len * 0.7], [b.cx, b.chinY + len]], [[b.cx + b.mw * 0.5, y - 0.5], [b.cx + b.mw * 0.34, y + 0.4], [b.cx + b.mw * 0.2, y + 0.6], [b.cx, y + 0.7]], c, { n: 7 }); }

/** A round mirror on a stand, with half a face in it. */
function mirror(draw: Draw, x: { c?: string; k?: number; y?: number; skin?: string; cloth?: string; metal?: string } = {}): Prop['still'] {
  return (p) => {
    const b = BLOCK(false, { locks: x.c ?? NUT, skin: x.skin ?? '#dda57c', skin2: '#a8643f', heavy: false }), k = x.k ?? 1.95, y = x.y ?? 66, m = x.metal ?? C.brass;
    p.fill(curve([[44, 82], [47, 90], [30, 95], [28, 98], [72, 98], [70, 95], [53, 90], [56, 82]]) + 'Z', m, { line: 1.3 }); p.fill(lock([[33, 95.6], [44, 93.4], [48.4, 88]], 1.4), light(m, 0.55), { line: 0 });
    p.fill(oval(50, 43, 42, 42), m, { line: 1.5 }); p.fill(lock([[14, 27], [24, 13], [42, 4.6]], 2.4), light(m, 0.6), { line: 0 }); p.fill(lock([[88, 54], [78, 75], [58, 83]], 2.6), dark(m, 0.4), { line: 0 });
    for (const g of [0, 100]) p.fill(oval(g ? 92.6 : 7.4, 43, 3.4, 4.6), dark(m, 0.15), { line: 1 });
    const g = oval(50, 43, 36.5, 36.5); p.fill(g, '#bcd2cc', { line: 1.1 });
    zoom(p, `translate(${50 - 50 * k} ${43 - y * k}) scale(${k})`, k, (q) => { q.fill(curve([[18, 116], [24, 92], [39, 86], [50, 97], [61, 86], [76, 92], [82, 116]]) + 'Z', x.cloth ?? C.cream, { line: 1 }); q.shade(poly([[56, 92], [61, 86], [76, 92], [82, 116], [60, 116]]), 0.16); head(q, { ...b, nb: 130 }); q.fill(lock([[43.4, b.mouthY + 0.2], [50, b.mouthY + 0.9], [56.6, b.mouthY + 0.2]], 2.6, 0.5), '#b0594a', { line: 0 }); q.line(curve([[43, b.mouthY], [50, b.mouthY + 0.4], [57, b.mouthY]]), 0.6); for (const s of [-1, 1]) q.fill(oval(50 + s * 1.9, b.noseY + 0.3, 0.9, 0.5), C.umber, { line: 0 }); q.line(curve([[46.6, b.noseY - 1.6], [46.2, b.noseY], [47.6, b.noseY + 0.9], [50, b.noseY + 1.5], [52.4, b.noseY + 0.9], [53.8, b.noseY], [53.4, b.noseY - 1.6]]), 0.5); draw(q, b); }, g);
    p.group({ clip: g }, () => { p.shine(poly([[16, 40], [44, 4], [52, 4], [14, 54]]), 0.28); if (p.lod) p.shine(poly([[12, 62], [58, 4], [61, 4], [14, 66]]), 0.28); }); p.line(g, 1);
  };
}
const face = (d: Draw, x: Parameters<typeof mirror>[1] = {}): Prop => ({ still: mirror(d, x), on: { beard: d } });

const waxed: Pt[] = [[0, 0], [0.55, 0.012], [1.05, 0.024], [1.45, 0.006], [1.62, -0.04], [1.46, -0.062]];
const falseOne: Draw = (p, b) => { const c = '#c4501f'; for (const g of [-1, 1]) { p.line(curve([[X(b, g, b.cheek - 1), b.noseY - 2], [X(b, g, b.cheek + 1.2), b.eyeY + 2], [X(b, g, b.cheek + 3.6), b.browY + 2], [X(b, g, b.cheek + 5.4), b.eyeY - 1], [X(b, g, b.cheek + 4), b.eyeY + 4]]), 1.5); p.line(curve([[X(b, g, b.cheek - 1), b.noseY - 2], [X(b, g, b.cheek + 1.2), b.eyeY + 2], [X(b, g, b.cheek + 3.6), b.browY + 2], [X(b, g, b.cheek + 5.4), b.eyeY - 1], [X(b, g, b.cheek + 4), b.eyeY + 4]]), 0.75, C.silver); } const o = jaw(b, 3.4, 11, 0.62).slice(1), i = cheeks(b, 1).slice(1); beard(p, b, [[b.cx + b.cheek + 0.6, b.noseY - 4], ...o], [[b.cx + b.cheek * 0.86, b.noseY - 4], ...i], c, { curl: 2, n: 12 }); stache(p, b, [[0, 0], [0.7, 0.02], [1.25, 0.06], [1.5, 0.1]], 0.085, light(c, 0.08)); };
const shaved: Draw = (p, b) => { const g = b.side; p.shine(lock([[X(b, -1, b.cheek * 0.8), b.noseY - 1], [X(b, -1, b.jaw * 0.84), b.jawY], [X(b, -1, b.jaw * 0.5), b.chinY - 3]], b.H * 0.045), 0.4); if (!p.lod) return; const x = X(b, g, b.jaw * 0.5), y = b.chinY - b.H * 0.075; p.fill(poly([[x - 1.6, y - 1.1], [x + 1.3, y - 1.5], [x + 1.7, y + 1], [x - 1.1, y + 1.5]]), C.white, { line: 0.4 }); p.dot(x, y, 0.62, C.red); };
const stub: Draw = (p, b) => { const o = jaw(b, 0, -0.3, 0.45).map(([x, y]): Pt => [x - 0.5, y]), l = (q: Pt[]) => q.map(([u, y]): Pt => [2 * b.cx - u, y]), i: Pt[] = [...cheeks(b, 0.6).slice(0, 3), [b.cx + b.mw * 0.9, b.noseY + b.H * 0.035], [b.cx, b.noseY + b.H * 0.03]], d = `${curve([...o, ...l(o).reverse().slice(1)])}L${curve([...l(i), ...i.slice().reverse().slice(1)]).slice(1)}Z`, hole = oval(b.cx, b.mouthY + b.H * 0.012, b.mw * 1.02, b.H * 0.03), c = blend(b.skin, b.locks, 0.42);
  p.group({ o: 0.8 }, () => p.fill(d, c, { line: 0 })); p.fill(hole, b.skin, { line: 0 }); const q = curve([[b.cx - b.mw, b.mouthY + 0.25], [b.cx, b.mouthY + 0.5], [b.cx + b.mw, b.mouthY + 0.25]]); p.fill(oval(b.cx, b.mouthY + b.H * 0.012, b.mw * 0.8, b.H * 0.016), blend(b.skin2, '#b0594a', 0.5), { line: 0 }); p.line(q, 0.85);
  if (p.lod) p.group({ clip: d }, () => { const n = p.lod === 2 ? 130 : 50; for (let k = 0; k < n; k++) { const x = b.cx + (((k * 0.7549) % 1) * 2 - 1) * b.cheek, y = b.noseY - 8 + ((k * 0.5698) % 1) * (b.chinY - b.noseY + 9); if (Math.abs(x - b.cx) < b.mw * 1.1 && Math.abs(y - b.mouthY - 0.6) < b.H * 0.034) continue; p.line(poly([[x, y], [x + (x - b.cx) * 0.02, y + 0.75]], false), 0.3, dark(b.locks, 0.2)); } }); };
const walrus: Draw = (p, b) => { const c = b.locks, y0 = b.noseY + b.H * 0.024, m = b.mw, r: Pt[] = [[b.cx, y0], [b.cx + m * 0.5, y0 - 0.2], [b.cx + m * 1.05, y0 + b.H * 0.03], [b.cx + m * 1.5, b.mouthY + b.H * 0.045], [b.cx + m * 1.36, b.mouthY + b.H * 0.075]], lw: Pt[] = [[b.cx + m * 1.36, b.mouthY + b.H * 0.075], [b.cx + m * 0.95, b.mouthY + b.H * 0.03], [b.cx + m * 0.5, b.mouthY + b.H * 0.012], [b.cx, b.mouthY + b.H * 0.006]], l = (q: Pt[]) => q.map(([u, y]): Pt => [2 * b.cx - u, y]), low = [...lw, ...l(lw).reverse().slice(1)], d = `${curve([...l(r).reverse(), ...r.slice(1)])}L${poly(spiky(low, 13, () => b.H * 0.018), false).slice(1)}Z`; p.fill(d, c, { line: 0.8 }); if (p.lod) p.group({ clip: d }, () => { p.shade(poly([[b.cx + m * 0.6, y0 - 2], [b.cx + m * 1.7, y0], [b.cx + m * 1.7, b.chinY], [b.cx + m * 0.9, b.chinY]]), 0.22); for (let k = 0; k < (p.lod === 2 ? 15 : 7); k++) { const f = (k / (p.lod === 2 ? 14 : 6)) * 2 - 1; p.fill(lock([[b.cx + f * m * 0.5, y0], [b.cx + f * m * 0.95, y0 + b.H * 0.04], [b.cx + f * m * 1.3, b.mouthY + b.H * 0.055]], b.H * 0.01), k % 4 === 1 ? light(c, 0.4) : dark(c, 0.45), { line: 0 }); } }); };

export const BEARDS: Props = {
  hrhot: {
    still(p) {
      // the mug, the brush and the razor
      p.fill(box(14, 50, 46, 42, 5), C.cream, { line: 1.6 }); p.fill(curve([[16, 60], [4, 60], [3, 80], [16, 82], [16, 76], [9, 75], [9, 66], [16, 66]], true), C.cream, { line: 1.4 }); p.shade(box(45, 51, 14.5, 40, 4), 0.22); p.fill(box(14.5, 62, 45, 5), C.blue, { line: 0 }); p.fill(box(14.5, 69, 45, 1.6), C.blue, { line: 0 }); p.fill(ruffle([[13, 51], [22, 41], [37, 38], [52, 41], [61, 51]], 6) + 'Z', C.white, { line: 1.3 }); if (p.lod) { p.line(curve([[22, 48], [27, 44], [32, 47]]), 0.9, C.ash); p.line(curve([[42, 47], [47, 44], [52, 48]]), 0.9, C.ash); }
      p.group({ t: 'rotate(24 40 40)' }, () => { p.fill(curve([[30, 38], [28, 18], [36, 13], [45, 18], [43, 38]]) + 'Z', '#d8c39a', { line: 1.4 }); for (let k = 0; k < (p.lod ? 5 : 0); k++) p.line(poly([[32 + k * 2.4, 36], [30.5 + k * 3.2, 19]], false), 0.7, '#8c6b43'); p.fill(box(29, 4, 15, 12, 3), C.wine, { line: 1.3 }); p.shine(box(31, 6, 3, 8, 1), 0.5); });
      p.group({ t: 'translate(-4 -24) rotate(-62 76 60)' }, () => { p.fill(curve([[52, 66], [56, 56], [92, 56], [96, 62], [92, 67]]) + 'Z', C.silver, { line: 1.4 }); p.fill(poly([[54, 65.6], [57, 62], [92, 62], [93, 65.8]]), C.white, { line: 0 }); p.fill(curve([[49, 69], [44, 62], [18, 65], [14, 71], [18, 75], [46, 73]], true), C.umber, { line: 1.4 }); p.dot(50, 65, 2.4, C.brass, 1); p.shine(lock([[20, 68.5], [32, 66.6], [42, 65.6]], 1.6), 0.5); });
    }, on: { beard: shaved },
  },
  hrstache: face((p, b) => stache(p, b, [[0, 0.018], [0.5, 0.016], [0.98, 0.038]], 0.017, dark(b.locks, 0.15), { peak: 0.5, ends: 0.35, gap: 0.5 }), { c: JET, k: 2.3, cloth: C.navy }),
  hrlamp: face((p, b) => { const c = b.locks, y = b.noseY + b.H * 0.026, e = b.mouthY - b.H * 0.016, d = poly([[b.cx - b.mw * 0.34, y], [b.cx + b.mw * 0.34, y], [b.cx + b.mw * 0.86, e], [b.cx - b.mw * 0.86, e]]); p.fill(d, c, { line: 0.7 }); if (p.lod) { for (let k = 0; k < 8; k++) { const f = (k / 7) * 2 - 1; p.line(poly([[b.cx + f * b.mw * 0.3, y + 0.3], [b.cx + f * b.mw * 0.78, e - 0.3]], false), 0.32, k % 3 === 1 ? light(c, 0.4) : dark(c, 0.5)); } p.line(poly([[b.cx, y], [b.cx, e]], false), 0.5, b.skin2); } }, { c: NUT, k: 2.3, cloth: '#7a8c6a' }),
  hrhandle: face((p, b) => stache(p, b, waxed, 0.062, b.locks, { peak: 0.25, ends: 0.1 }), { c: GINGER, k: 2, cloth: C.wine }),
  hrwalrus: face(walrus, { c: GREY, k: 2, cloth: C.slate }),
  hrthick: face((p, b) => stache(p, b, [[0, 0.002], [0.5, 0.008], [1, 0.03], [1.2, 0.055]], 0.075, b.locks, { peak: 0.3, ends: 0.4 }), { c: JET, k: 2, cloth: C.rust }),
  hrshoe: face((p, b) => { const y = b.chinY - b.H * 0.02, v = (y - (b.noseY + (b.mouthY - b.noseY) * 0.56)) / b.H; stache(p, b, [[0, 0], [0.6, 0.004], [1.12, 0.03], [1.3, 0.09], [1.28, v]], 0.062, b.locks, { peak: 0.5, ends: 0.6 }); }, { c: FAIR, k: 1.75, y: 68, cloth: C.coal }),
  hrgoatee: face((p, b) => { chin(p, b, 0.95, 1.6, 0.2, b.locks); stache(p, b, [[0, 0.006], [0.6, 0.01], [1.06, 0.034], [1.16, 0.09], [0.98, 0.125]], 0.042, b.locks, { peak: 0.4, ends: 0.5 }); }, { c: NUT, k: 1.75, y: 69, cloth: C.sky }),
  hrpoint: face((p, b) => { chin(p, b, 0.78, b.H * 0.15, 0.75, b.locks); stache(p, b, [[0, 0], [0.55, 0.012], [1.1, 0.018], [1.55, -0.022], [1.72, -0.05]], 0.045, b.locks, { peak: 0.25, ends: 0.08 }); }, { c: JET, k: 1.6, y: 71, cloth: C.cream }),
  hrfull: face((p, b) => { beard(p, b, jaw(b, 2.4, b.H * 0.15, 0.78), cheeks(b), b.locks, { rough: b.H * 0.014, n: 15 }); stache(p, b, [[0, 0], [0.7, 0.014], [1.25, 0.05], [1.42, 0.085]], 0.078, b.locks, { peak: 0.35 }); }, { c: GREY, k: 1.35, y: 70, cloth: C.moss }),
  hrmutton: face((p, b) => { const o = jaw(b, 3.4, 0, 0.5).slice(0, 4), e: Pt = [b.cx + b.jaw * 0.56, b.chinY - b.H * 0.03]; beard(p, b, [...o, e], [[b.cx + b.cheek * 0.84, b.eyeY + b.H * 0.02], [b.cx + b.cheek * 0.66, b.noseY - b.H * 0.01], [b.cx + b.mw + 2.2, b.mouthY - b.H * 0.015], [b.cx + b.mw + 1.8, b.mouthY + b.H * 0.06], e], b.locks, { curl: 1.5, n: 13, split: true }); }, { c: GINGER, k: 1.4, y: 66, cloth: C.plum }),
  hrstubble: face(stub, { c: JET, k: 1.6, y: 67, cloth: '#d9dcd2', metal: C.steel }),
  hroiled: face((p, b) => { const L = b.H * 0.48; beard(p, b, [[b.cx + b.cheek + 0.3, b.eyeY + b.H * 0.02], [b.cx + (b.cheek + b.jaw) / 2 + 1.6, b.noseY], [b.cx + b.jaw + 2.6, b.jawY], [b.cx + b.jaw + 2.2, b.chinY + L * 0.2], [b.cx + b.jaw * 0.78, b.chinY + L * 0.62], [b.cx + b.jaw * 0.34, b.chinY + L * 0.94], [b.cx, b.chinY + L]], cheeks(b), b.locks, { rough: b.H * 0.012, n: 17 }); stache(p, b, [[0, 0], [0.7, 0.01], [1.3, 0.03], [1.8, 0.01], [1.92, -0.025]], 0.066, b.locks, { peak: 0.3 }); }, { c: NUT, k: 1.12, y: 77, cloth: C.red, metal: C.coal }),
  hrfalse: { still(p) { const b = BLOCK(); zoom(p, 'translate(-35 -78) scale(1.7)', 1.7, (q) => falseOne(q, { ...b, cheek: 17 })); }, on: { beard: falseOne } },
};
