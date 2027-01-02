// Dogs: a head and a way of sitting, and everything that makes one breed unlike the next as numbers.
import { both, box, C, curve, dark, light, mir, oval, poly, type Body, type Pen, type Pt } from '../../../props/kit';
import { at, beast, coat, collar, eye, fingers, lit } from './pelt';

export interface Dog {
  c: string; /** Muzzle, chest, ears, paws, and a mask round the eyes. */ m?: string; chest?: string; ear?: string; paws?: string; mask?: string; saddle?: string;
  ears: 'prick' | 'bat' | 'flop' | 'hang' | 'rose' | 'silk' | 'cocked'; /** Half the width and height of the head, and half the width of the muzzle. */ w: number; h: number; mw: number;
  jowl?: boolean; brows?: string; blaze?: string; eye?: string; spots?: string; shag?: number; beard?: string; folds?: number; tongue?: boolean; tuft?: string; patch?: string;
  /** The body: half its width, and how tall it sits. */ one?: boolean; bw?: number; sit?: number; tail?: 'curl' | 'up' | 'down' | 'plume' | 'none'; scale?: number;
  collar: string; tag?: 'disc' | 'bell' | 'bone' | 'heart' | 'stones' | 'bow' | 'cask' | 'none'; tagC?: string; tilt?: number; nose?: string;
}
const mirO = (p: Pt[]) => mir(p, 0), pair = (p: Pen, pts: Pt[], f: (d: string, right: boolean) => void) => { void p; f(curve(mirO(pts), true), false); f(curve(pts, true), true); };

function ears(p: Pen, g: Dog, front: boolean) {
  const { w, h } = g, e = g.ear ?? dark(g.c, 0.25), inner = C.rose;
  const fold = (pts: Pt[], amp = 0) => { for (const q of [mirO(pts), pts]) { const d = coat(p, q, amp); p.fill(d, e, { line: 1.3 }); lit(p, d, q[0][0] - 3, q[0][1] + h * 0.2, w * 0.5, h * 0.9, 0.16); } };
  if (front) {
    if (g.ears === 'flop') fold([[w * 0.38, -h * 0.98], [w * 0.95, -h * 1.02], [w * 1.28, -h * 0.5], [w * 1.16, h * 0.06], [w * 0.92, -h * 0.02], [w * 0.68, -h * 0.5]], g.shag ? g.shag * 0.6 : 0);
    if (g.ears === 'hang') fold([[w * 0.62, -h * 0.86], [w * 1.08, -h * 0.7], [w * 1.42, h * 0.1], [w * 1.44, h * 0.85], [w * 1.16, h * 1.12], [w * 0.92, h * 0.7], [w * 0.86, -h * 0.1]]);
    if (g.ears === 'silk') fold([[w * 0.55, -h * 0.88], [w * 1.08, -h * 0.72], [w * 1.5, h * 0.15], [w * 1.66, h * 1.0], [w * 1.3, h * 1.35], [w * 0.98, h * 0.95], [w * 0.84, -h * 0.05]], 2.2);
    if (g.ears === 'cocked') { const a: Pt[] = [[w * 0.42, -h * 0.95], [w * 0.9, -h * 1.12], [w * 1.3, -h * 0.66], [w * 1.12, -h * 0.12], [w * 0.84, -h * 0.4]]; const d = coat(p, a, g.shag ? 1 : 0); p.fill(d, e, { line: 1.5 }); }
    return;
  }
  const up = (pts: Pt[], pink: Pt[]) => { if (g.one) { p.fill(curve(pts, true), e, { line: 1.3 }); p.fill(curve(pink, true), inner, { line: 0 }); const q = curve(mirO([[w * 0.66, -h * 0.84], [w * 0.92, -h * 0.98], [w * 1.04, -h * 0.72], [w * 0.95, -h * 0.5]]), true); p.fill(q, dark(g.c, 0.18), { line: 1.3 }); return; } pair(p, pts, (d) => p.fill(d, g.ears === 'prick' && g.saddle ? g.saddle : e, { line: 1.5 })); if (p.lod) pair(p, pink, (d) => p.fill(d, inner, { line: 0 })); pair(p, pts, (d, r) => { if (r) lit(p, d, w * 0.5, -h * 1.2, w * 0.28, h, 0.2); }); };
  if (g.ears === 'prick') up([[w * 0.2, -h * 0.8], [w * 0.5, -h * 1.5], [w * 0.74, -h * 1.84], [w * 0.95, -h * 1.3], [w * 0.98, -h * 0.4]], [[w * 0.44, -h * 0.9], [w * 0.7, -h * 1.56], [w * 0.82, -h * 0.8]]);
  if (g.ears === 'bat') up([[w * 0.2, -h * 0.75], [w * 0.38, -h * 1.5], [w * 0.72, -h * 1.95], [w * 1.08, -h * 1.7], [w * 1.16, -h * 1.0], [w * 0.98, -h * 0.35]], [[w * 0.5, -h * 0.95], [w * 0.6, -h * 1.45], [w * 0.8, -h * 1.66], [w * 0.98, -h * 1.3], [w * 0.88, -h * 0.75]]);
  if (g.ears === 'rose') up([[w * 0.5, -h * 0.85], [w * 0.95, -h * 1.22], [w * 1.34, -h * 1.0], [w * 1.22, -h * 0.72], [w * 0.95, -h * 0.4]], [[w * 0.85, -h * 0.88], [w * 1.05, -h * 1.05], [w * 1.18, -h * 0.92], [w * 0.98, -h * 0.66]]);
  if (g.ears === 'cocked') { const q = mirO([[w * 0.2, -h * 0.8], [w * 0.5, -h * 1.5], [w * 0.84, -h * 1.7], [w * 1.02, -h * 1.1], [w * 0.98, -h * 0.4]]); p.fill(coat(p, q, g.shag ? 1 : 0), e, { line: 1.5 }); if (p.lod) p.fill(curve(mirO([[w * 0.5, -h * 0.95], [w * 0.74, -h * 1.38], [w * 0.84, -h * 0.8]]), true), inner, { line: 0 }); }
}
/** A head from the front, round its own middle. Half its width is about 20. */
export function dogHead(p: Pen, g: Dog) {
  const { w, h, mw } = g, m = g.m ?? light(g.c, 0.35), ny = h * 0.34, line = 1.35;
  ears(p, g, false);
  const pts = both([[0, -h], [w * 0.55, -h * 0.97], [w * 0.95, -h * 0.5], [w, 0], [w * 0.86, h * 0.42], [Math.max(mw * 1.08, w * 0.5), h * 0.74], [mw * 0.8, h * 0.98], [0, h * 1.05]], 0);
  const d = coat(p, pts, g.shag ?? 0); p.fill(d, g.c, { line });
  p.group({ clip: d }, () => {
    if (g.saddle) p.fill(both([[0, -h * 1.2], [w * 1.3, -h * 1.2], [w * 1.2, -h * 0.1], [w * 0.62, -h * 0.42], [w * 0.2, -h * 0.1], [0, h * 0.2]], 0).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + 'Z', g.saddle, { line: 0 });
    if (g.patch) p.fill(curve([[w * 0.06, -h * 1.1], [w * 1.2, -h * 1.1], [w * 1.2, h * 0.3], [w * 0.5, h * 0.3], [w * 0.1, -h * 0.1]], true), g.patch, { line: 0 });
    if (g.mask) for (const k of [-1, 1]) p.fill(oval(k * w * 0.46, -h * 0.08, w * 0.34, h * 0.36), g.mask, { line: 0 });
    if (g.blaze) p.fill(curve(both([[0, -h * 1.1], [w * 0.16, -h * 0.9], [w * 0.13, -h * 0.3], [mw * 0.8, h * 0.3], [mw, h * 1.1]], 0), true), g.blaze, { line: 0 });
    if (!g.jowl) p.fill(curve(both([[0, -h * 0.02], [mw * 0.55, h * 0.06], [mw * 1.06, h * 0.46], [mw * 1.02, h * 0.9], [0, h * 1.2]], 0), true), m, { line: 0 });
    if (g.spots && p.lod) for (const [x, y, r] of [[-0.6, -0.55, 2.4], [0.1, -0.7, 1.9], [0.55, -0.66, 2.7], [-0.82, 0.05, 1.8], [0.82, 0.12, 2.2], [-0.16, -0.3, 1.4], [0.32, 0.42, 1.3], [-0.42, 0.56, 1.5]] as const) p.dot(x * w, y * h, r, g.spots);
    if (g.folds && p.lod) for (let i = 0; i < g.folds; i++) p.line(`M${(-w * (0.5 - i * 0.08)).toFixed(1)} ${(-h * (0.56 - i * 0.17)).toFixed(1)}Q0 ${(-h * (0.9 - i * 0.2)).toFixed(1)} ${(w * (0.5 - i * 0.08)).toFixed(1)} ${(-h * (0.56 - i * 0.17)).toFixed(1)}`, 1.1, dark(g.c, 0.5));
  });
  lit(p, d, -w * 0.28, -h * 0.25, w * 1.05, h * 1.2, 0.2); p.group({ clip: d }, () => p.shine(oval(-w * 0.42, -h * 0.72, w * 0.34, h * 0.14), 0.3));
  for (const k of [-1, 1]) { const x = k * w * 0.43, y = -h * 0.1, r = 2.45; if (g.brows) p.fill(oval(x, y - 6.2, 2.5, 1.7), g.brows, { line: 0 }); eye(p, x, y, r, g.eye ?? '#8a5526'); if (p.lod) p.line(`M${(x - 3.9).toFixed(1)} ${(y - 1 - (k < 0 ? 0 : 1)).toFixed(1)}Q${x.toFixed(1)} ${(y - 5.2).toFixed(1)} ${(x + 3.9).toFixed(1)} ${(y - 1 - (k > 0 ? 0 : 1)).toFixed(1)}`, 1); }
  if (g.tongue) p.fill(curve([[-3.4, ny + 8], [3.4, ny + 8], [3.8, ny + 16], [0, ny + 19], [-3.4, ny + 16]], true), '#d9707a', { line: 1 });
  if (g.jowl) {
    const drop = h * 0.5; p.fill(oval(0, ny + drop * 1.0, mw * 0.72, drop * 0.45), dark(m, 0.12), { line: 1.2 });
    for (const k of [-1, 1]) { const q: Pt[] = [[0, ny - 1], [k * mw * 0.6, ny - 3], [k * mw * 1.14, ny + drop * 0.45], [k * mw * 1.06, ny + drop * 1.15], [k * mw * 0.66, ny + drop * 1.2], [k * mw * 0.2, ny + drop * 0.62], [0, ny + drop * 0.5]], dd = curve(q, true); p.fill(dd, m, { line: 1.3 }); if (k > 0) lit(p, dd, 0, ny, mw * 0.8, drop, 0.16); if (p.lod === 2) for (const [x, y] of [[0.5, 0.3], [0.75, 0.5], [0.55, 0.62]]) p.dot(k * mw * x, ny + drop * y, 0.55, C.ink); }
  } else { p.line(`M0 ${(ny + 2).toFixed(1)}V${(ny + 5.6).toFixed(1)}M${(-mw * 0.78).toFixed(1)} ${(ny + 6).toFixed(1)}Q${(-mw * 0.4).toFixed(1)} ${(ny + 9).toFixed(1)} 0 ${(ny + 5.6).toFixed(1)}Q${(mw * 0.4).toFixed(1)} ${(ny + 9).toFixed(1)} ${(mw * 0.78).toFixed(1)} ${(ny + 6).toFixed(1)}`, 1.2); }
  if (g.beard) { const q: Pt[] = [[-mw * 1.15, ny + 2], [0, ny + 4], [mw * 1.15, ny + 2], [mw * 1.3, h * 1.15], [mw * 0.5, h * 1.5], [0, h * 1.58], [-mw * 0.5, h * 1.5], [-mw * 1.3, h * 1.15]], dd = coat(p, q, 1.6); p.fill(dd, g.beard, { line: 1.2 }); lit(p, dd, -4, h * 0.8, mw, h * 0.7, 0.16); for (const k of [-1, 1]) p.fill(coat(p, [[k * w * 0.14, -h * 0.5], [k * w * 0.5, -h * 0.68], [k * w * 0.9, -h * 0.4], [k * w * 0.8, -h * 0.2], [k * w * 0.42, -h * 0.4]], 1), g.beard, { line: 0.9 }); }
  const nw = Math.max(3.4, mw * 0.4); p.fill(curve([[-nw, ny - 1.6], [0, ny - 2.8], [nw, ny - 1.6], [nw * 0.55, ny + 2], [0, ny + 3], [-nw * 0.55, ny + 2]], true), g.nose ?? C.ink, { line: 0.8 }); p.dot(-nw * 0.4, ny - 1.1, 0.8, C.white);
  if (g.tuft) { const q: Pt[] = [[-w * 0.6, -h * 0.72], [-w * 0.55, -h * 1.35], [0, -h * 1.62], [w * 0.55, -h * 1.35], [w * 0.6, -h * 0.72], [0, -h * 0.55]], dd = coat(p, q, 1.6); p.fill(dd, g.tuft, { line: 1.3 }); lit(p, dd, -4, -h * 1.1, w * 0.55, h * 0.5, 0.15); }
  ears(p, g, true);
}
/** It sits and looks at you, in the box of a still. */
export function dogSits(p: Pen, g: Dog) {
  const s = g.scale ?? Math.min(1.2, 95 / (g.sit ?? 92)), bw = g.bw ?? 17, top = 100 - (g.sit ?? 92), headR = g.h, cy = top + headR * (g.ears === 'prick' || g.ears === 'bat' || g.tuft ? 1.75 : g.ears === 'cocked' ? 1.6 : 1.1), ny = cy + headR * 0.78, am = g.shag ?? 0, paws = g.paws ?? g.chest ?? g.c, L = 1.35;
  p.group({ t: s === 1 ? undefined : `translate(${50 - 50 * s} ${97 - 97 * s}) scale(${s})` }, () => {
    const x = 50, tail = g.tail ?? 'curl';
    if (tail === 'curl') p.fill(coat(p, [[x + bw + 2, 90], [x + bw + 14, 88], [x + bw + 19, 76], [x + bw + 14, 68], [x + bw + 11, 70], [x + bw + 13, 78], [x + bw + 8, 84], [x + bw, 84]], am), g.saddle ?? g.c, { line: L });
    if (tail === 'up') p.fill(coat(p, [[x + bw, 86], [x + bw + 9, 78], [x + bw + 11, 62], [x + bw + 15, 62], [x + bw + 14, 80], [x + bw + 4, 92]], am), g.saddle ?? g.c, { line: L });
    if (tail === 'down') p.fill(curve([[x + bw, 88], [x + bw + 12, 91], [x + bw + 24, 93], [x + bw + 23, 96], [x + bw + 8, 97], [x + bw - 2, 96]], true), g.saddle ?? g.c, { line: L });
    if (tail === 'plume') p.fill(coat(p, [[x + bw, 88], [x + bw + 10, 84], [x + bw + 15, 68], [x + bw + 22, 62], [x + bw + 25, 74], [x + bw + 20, 88], [x + bw + 6, 96]], 2.6), g.tuft ?? g.c, { line: L });
    for (const k of [-1, 1]) { const q: Pt[] = [[x + k * bw * 0.5, 70], [x + k * (bw + 4), 72], [x + k * (bw + 8), 84], [x + k * (bw + 6), 95], [x + k * bw * 0.6, 97], [x + k * bw * 0.4, 84]], d = coat(p, q, am); p.fill(d, g.saddle && k > 0 ? g.saddle : g.c, { line: L }); if (k > 0) p.shade(d, 0.2); p.fill(curve([[x + k * bw * 0.5, 97], [x + k * (bw * 0.5 + 3), 91.5], [x + k * (bw + 6), 91.5], [x + k * (bw + 9), 97]], false) + 'Z', paws, { line: L }); }
    const body: Pt[] = [[x, ny - 4], [x + bw * 0.72, ny], [x + bw, ny + (97 - ny) * 0.34], [x + bw * 0.94, ny + (97 - ny) * 0.66], [x + bw * 0.78, 96.5], [x, 97], [x - bw * 0.78, 96.5], [x - bw * 0.94, ny + (97 - ny) * 0.66], [x - bw, ny + (97 - ny) * 0.34], [x - bw * 0.72, ny]], d = coat(p, body, am);
    p.fill(d, g.c, { line: L });
    p.group({ clip: d }, () => {
      if (g.saddle) for (const k of [-1, 1]) p.fill(curve([[x + k * bw * 0.5, ny - 6], [x + k * bw * 1.4, ny - 4], [x + k * bw * 1.3, 84], [x + k * bw * 0.84, 74], [x + k * bw * 0.62, ny + 8]], true), g.saddle, { line: 0 });
      if (g.chest) p.fill(coat(p, [[x - bw * 0.56, ny - 3], [x + bw * 0.56, ny - 3], [x + bw * 0.6, ny + 10], [x + bw * 0.2, ny + 22], [x, ny + 27], [x - bw * 0.26, ny + 21], [x - bw * 0.6, ny + 10]], Math.max(am, 1.4)), g.chest, { line: 0 });
      if (g.spots && p.lod) for (const [a, t, r] of [[-0.6, 0.3, 3], [0.1, 0.24, 2.2], [0.66, 0.42, 3.2], [-0.24, 0.48, 2.4], [-0.7, 0.66, 2.4], [0.4, 0.66, 2], [0.62, 0.84, 2.4], [-0.42, 0.86, 2]] as const) p.fill(oval(x + a * bw, ny + t * (97 - ny), r, r * 1.15), g.spots, { line: 0 });
      const t = ny + (97 - ny) * 0.62; p.fill(poly([[x - bw * 0.1, 98], [x, t], [x + bw * 0.1, 98]]), dark(g.c, 0.72), { line: 0 }); p.line(`M${x} ${t - 5}V98`, 1.1);
      if (p.lod) p.line(`M${x - bw * 0.55} ${t + 2}Q${x - bw * 0.72} ${t - 8} ${x - bw * 0.5} ${t - 15}`, 0.9, dark(g.c, 0.45));
    });
    lit(p, d, x - bw * 0.35, ny + 16, bw * 0.95, 48, 0.2); if (am && p.lod === 2) p.line(`M${x - 5} ${ny + 15}q1 5 4 7M${x + 4} ${ny + 18}q0 4 2 6M${x - bw * 0.7} ${ny + 22}q0 4 2 7`, 0.9, dark(g.c, 0.35));
    for (const k of [-1, 1]) { const cx = x + k * bw * 0.46; p.fill(`M${cx - bw * 0.4} 97Q${cx - bw * 0.44} 90.5 ${cx} 90.5Q${cx + bw * 0.44} 90.5 ${cx + bw * 0.4} 97Z`, paws, { line: L }); if (p.lod) p.line(`M${cx - bw * 0.12} 97v-3M${cx + bw * 0.14} 97v-3`, 0.9); }
    collar(p, x, ny + 2, bw * 0.74, g.collar, { tag: g.tag, tagC: g.tagC });
    if (g.tag === 'cask') { const y = ny + 9; p.fill(box(x - 9, y, 18, 11, 3), C.tan, { line: 1.3 }); p.fill(box(x - 6.2, y, 2.6, 11), C.brass, { line: 0.8 }); p.fill(box(x + 3.6, y, 2.6, 11), C.brass, { line: 0.8 }); p.fill(box(x - 1.4, y + 3, 2.8, 5), C.red, { line: 0 }); p.fill(box(x - 2.8, y + 4.1, 5.6, 2.8), C.red, { line: 0 }); }
    at(p, x, cy, 0.93, () => dogHead(p, g), { rot: g.tilt ?? 0 });
  });
}
/** Only what's above the edge of the picture: the head, the neck and the top of the chest. x, y is the middle of the head. */
export function dogUp(p: Pen, g: Dog, x: number, y: number, s: number, o: { paw?: boolean; rot?: number } = {}) {
  at(p, x, y, s, () => {
    const bw = (g.bw ?? 17) * 1.05, ny = g.h * 0.78, am = g.shag ?? 0, q: Pt[] = [[0, ny - 6], [bw * 0.74, ny - 1], [bw * 1.16, ny + 15], [bw * 1.24, ny + 60], [-bw * 1.24, ny + 60], [-bw * 1.16, ny + 15], [-bw * 0.74, ny - 1]], d = coat(p, q, am);
    p.fill(d, g.c, { line: 1.7 }); p.group({ clip: d }, () => { if (g.saddle) for (const k of [-1, 1]) p.fill(curve([[k * bw * 0.5, ny - 8], [k * bw * 1.6, ny - 6], [k * bw * 1.6, 80], [k * bw * 0.84, 60], [k * bw * 0.66, ny + 10]], true), g.saddle, { line: 0 }); if (g.chest) p.fill(coat(p, [[-bw * 0.6, ny - 3], [bw * 0.6, ny - 3], [bw * 0.66, ny + 12], [0, ny + 40], [-bw * 0.66, ny + 12]], Math.max(am, 1.4)), g.chest, { line: 0 }); if (g.spots) for (const [a, t, r] of [[-0.8, 12, 3], [0.1, 15, 2.4], [0.8, 14, 3.2], [-0.3, 22, 2.6], [0.5, 25, 2.6]] as const) p.dot(a * bw, ny + t, r, g.spots); });
    lit(p, d, -bw * 0.3, ny + 16, bw * 1.1, 60, 0.2); collar(p, 0, ny + 2, bw * 0.8, g.collar, { tag: g.tag, tagC: g.tagC, h: 4.6 });
    if (g.tag === 'cask') { p.fill(box(-9, ny + 9, 18, 11, 3), C.tan, { line: 1.3 }); p.fill(box(-6.2, ny + 9, 2.6, 11), C.brass, { line: 0.8 }); p.fill(box(3.6, ny + 9, 2.6, 11), C.brass, { line: 0.8 }); p.fill(box(-1.4, ny + 12, 2.8, 5), C.red, { line: 0 }); p.fill(box(-2.8, ny + 13.1, 5.6, 2.8), C.red, { line: 0 }); }
    at(p, 0, 0, 1, () => dogHead(p, g), { rot: o.rot ?? g.tilt ?? 0 });
  });
}
/** A small one in the crook of an arm, with a paw over it. */
export function dogHeld(p: Pen, b: Body, g: Dog, s = 0.48) { const x = b.cx - 23, y = 88; dogUp(p, g, x, y, s); fingers(p, b, x + 7, y + 11.5, 0.86, 8); }
/** A big one that has sat down beside the chair. */
const beside = (g: Dog, s = 0.56, y = 84) => beast((p) => dogSits(p, g), (p, b) => dogUp(p, g, b.cx - (g.w > 19 ? 24 : 26.5), y, b.child ? s * 0.94 : s));
const inArms = (g: Dog, s?: number) => beast((p) => dogSits(p, g), (p, b) => dogHeld(p, b, g, s));

// ---------------------------------------------------------------- the long thin ones, from the side

/** Standing, facing right, all legs and worry. `jacket`: what it races in. */
export function hound(p: Pen, c: string, o: { jacket?: string; no?: string; chest?: string; collar: string; brindle?: boolean; scarf?: boolean }) {
  const far = dark(c, 0.35), L = 1.5; for (const q of [[[30, 52], [22, 64], [20, 74], [27, 84], [25, 92], [32, 93.5], [31, 84], [26, 74], [38, 60]], [[62, 56], [70, 72], [75, 84], [74, 92], [81, 93.5], [79, 83], [75, 70], [71, 54]]] as Pt[][]) p.fill(curve(q, true), far, { line: L });
  p.line('M13 46Q5 56 6 68Q7 76 2 80', 4.4); p.line('M13 46Q5 56 6 68Q7 76 2 80', 2.2, c);
  const d = curve([[97, 27], [90, 21.5], [82, 15.5], [75, 15], [69, 23], [62, 31], [48, 31], [32, 29], [18, 35], [10, 48], [10, 60], [4, 72], [10, 84], [8, 91], [16, 93.5], [17, 88], [13, 74], [23, 64], [31, 55], [42, 53], [54, 60], [60, 66], [61, 80], [59, 92], [67, 93.5], [67, 80], [71, 62], [75, 46], [79, 35], [87, 32], [95, 31.5]], true);
  p.fill(d, c, { line: L }); p.group({ clip: d }, () => { if (o.chest) p.fill(curve([[72, 38], [82, 34], [78, 60], [66, 70], [64, 58]], true), o.chest, { line: 0 }); if (o.brindle && p.lod) for (let i = 0; i < 9; i++) p.line(`M${12 + i * 6.6} 30q3 8 -1 15`, 1.2, dark(c, 0.55), 0.8); p.shade(curve([[10, 66], [14, 54], [34, 47], [56, 51], [70, 48], [78, 32], [98, 30], [90, 60], [70, 100], [0, 100]], true), 0.18); p.shine(curve([[22, 36], [34, 32], [48, 34], [34, 36]], true), 0.35); });
  if (o.jacket) { const j = curve([[67, 27], [60, 32], [46, 31], [31, 29.5], [27, 32], [29, 46], [33, 55], [46, 53], [57, 61], [67, 62], [73, 50], [74, 36]], true); p.fill(j, o.jacket, { line: 1.4 }); lit(p, j, 44, 34, 32, 18, 0.2); p.fill(oval(49, 43, 8, 8), C.white, { line: 1.1 }); if (p.lod) p.text(49, 47.4, o.no ?? '4', 12.5, C.ink, { fontWeight: 700 }); }
  p.fill(curve([[78, 17], [71, 13], [63, 16], [67, 20], [75, 21]], true), dark(c, 0.3), { line: 1.3 }); eye(p, 83.5, 20.5, 1.9, '#7a4a22'); p.dot(96.4, 27.4, 1.9, C.ink); if (p.lod) p.line('M95 30Q89 30.5 86 28.5', 0.9);
  if (o.scarf) { p.fill(curve([[66, 26], [73, 22], [81, 33], [77, 42], [68, 36]], true), o.collar, { line: 1.3 }); p.fill(poly([[69, 36], [76, 40], [72, 58], [62, 56]]), o.collar, { line: 1.3 }); if (p.lod) p.line('M68 27L77 38M70 25L79 35M66 47L74 49M65 51.5L73.5 53', 1.3, C.cream); }
  else { p.fill(poly([[68.5, 24], [72.5, 20], [80.5, 33.5], [77.6, 38.4]]), o.collar, { line: 1.1 }); p.dot(79.8, 38.6, 2, C.gold, 0.8); }
}
/** The same, as it looks up at somebody: the head and the long neck, x, y at the foot of the neck. */
export function houndUp(p: Pen, b: Body, c: string, collarC: string, chest: string = C.white, s = 0.62, hair?: string) {
  at(p, b.cx - 40, 108, s, () => {
    const q: Pt[] = [[-6, 0], [-4, -18], [3, -32], [10, -41], [17, -45], [26, -44], [36, -37], [44, -32], [45, -28], [38, -27], [28, -27], [22, -20], [24, -6], [30, 4], [-6, 4]], d = curve(q, true);
    p.fill(d, c, { line: 1.7 }); p.group({ clip: d }, () => { p.fill(curve([[20, -24], [26, -24], [34, 6], [14, 6], [14, -6]], true), chest, { line: 0 }); p.shade(curve([[46, -30], [28, -32], [20, -22], [18, -2], [18, 10], [50, 10]], true), 0.2); });
    eye(p, 27.5, -37.5, 2.2, '#7a4a22'); p.dot(44, -31, 2.3, C.ink); p.line('M43 -28.4Q35 -28.4 31 -31', 1.1);
    if (hair) { const e = coat(p, [[14, -46], [22, -47], [22, -36], [21, -18], [18, -4], [8, -2], [3, -12], [7, -32]], 2.4); p.fill(e, hair, { line: 1.3 }); lit(p, e, 8, -28, 10, 26, 0.18); p.line('M16 -40Q16 -24 12 -8M11 -34Q10 -20 7 -10', 1, dark(hair, 0.35)); } else { p.fill(curve([[19, -43], [13, -49], [5, -47], [3, -40], [10, -38], [16, -38]], true), dark(c, 0.3), { line: 1.5 }); }
    p.fill(poly(hair ? [[1, -12], [26, -8], [28, -2], [-1, -6]] : [[0, -24], [22.5, -17], [23.5, -10.5], [-3, -18]]), collarC, { line: 1.3 }); p.dot(hair ? 24 : 21, hair ? 0 : -8, 2.6, C.gold, 1);
  });
}
/** A dachshund, all of it. */
function long(p: Pen, g: Dog) {
  const L = 1.5, tan = g.brows!; p.line('M8 62Q0 54 3 42', 5.4); p.line('M8 62Q0 54 3 42', 2.8, g.c);
  for (const x of [20, 62]) p.fill(curve([[x, 72], [x + 9, 72], [x + 8, 84], [x + 11, 87], [x + 10, 90], [x + 1, 90]], true), dark(tan, 0.35), { line: L });
  const d = curve([[7, 60], [18, 55], [38, 57], [56, 55], [66, 44], [80, 46], [82, 62], [78, 76], [66, 82], [44, 79], [24, 81], [10, 76]], true); p.fill(d, g.c, { line: L }); p.group({ clip: d }, () => { p.fill(curve([[70, 54], [86, 52], [82, 76], [68, 82], [68, 66]], true), tan, { line: 0 }); p.shade(curve([[6, 74], [26, 72], [48, 72], [70, 72], [84, 56], [90, 90], [0, 90]], true), 0.24); p.shine(curve([[14, 60], [30, 58], [52, 60], [30, 62]], true), 0.3); });
  for (const x of [11, 70]) { p.fill(curve([[x, 72], [x + 11, 72], [x + 9, 85], [x + 13, 88.5], [x + 12, 92], [x + 1, 92]], true), g.c, { line: L }); p.fill(`M${x + 0.6} 84H${x + 9}Q${x + 14} 88 ${x + 12.5} 92H${x + 1}Z`, tan, { line: 1.1 }); }
  collar(p, 72, 46, 11, g.collar, { tag: 'bone' }); at(p, 75, 29, 1, () => dogHead(p, g), { rot: 6 });
}

const TAN = '#b8763a', B: Record<string, Dog> = {
  mongrel: { c: '#8a5a33', m: '#c9a273', chest: '#e2c79a', ears: 'cocked', ear: '#5d3a22', w: 18.5, h: 18, mw: 9.5, shag: 1.5, tongue: true, collar: C.red, tag: 'disc', tilt: -7, tail: 'up', patch: '#5d3a22' },
  bulldog: { c: C.cream, m: C.white, chest: C.white, ears: 'rose', ear: '#c98a4e', patch: '#c98a4e', w: 24, h: 19, mw: 17, jowl: true, folds: 2, bw: 25, sit: 84, one: true, collar: C.wine, tag: 'disc', tail: 'none' },
  poodle: { c: C.white, m: C.cream, ears: 'silk', ear: C.white, w: 13.5, h: 18, mw: 7, tuft: C.white, shag: 1.3, bw: 15, collar: C.pink, tag: 'stones', tagC: C.pink, tail: 'plume', nose: C.ink },
  bepug: { c: '#dcb685', m: '#3b2d28', mask: '#4a3830', ears: 'flop', ear: '#3b2d28', w: 21, h: 17, mw: 13, folds: 3, jowl: true, bw: 18, sit: 80, collar: C.teal, tag: 'bell', tail: 'curl' },
  bescot: { c: '#37343a', m: '#47434a', ears: 'prick', ear: '#37343a', w: 16.5, h: 16.5, mw: 11, beard: '#57525a', shag: 1.8, bw: 18, sit: 84, collar: C.red, tag: 'bell', tail: 'up', tilt: 6 },
  bewolf: { c: '#c08a4c', m: '#3a2e2a', saddle: '#39302d', chest: '#dcb37a', ears: 'prick', w: 18, h: 20, mw: 8.5, bw: 19, shag: 0.9, collar: C.blue, tag: 'disc', tagC: C.silver, tongue: true, tail: 'down' },
  bedal: { c: C.white, m: C.white, spots: C.coal, ears: 'flop', ear: C.coal, w: 17, h: 19, mw: 9.5, bw: 17, collar: C.red, tag: 'bell', tail: 'down' },
  begrane: { c: '#7f8792', m: '#6c737e', chest: '#a9b0b8', ears: 'flop', ear: '#5d646f', w: 15, h: 21.5, mw: 11, jowl: true, bw: 17, sit: 96, collar: C.orange, tag: 'disc', tail: 'down', eye: '#c89a4a' },
  bemast: { c: '#5c5f6b', m: '#6d707c', ears: 'flop', ear: '#484a55', w: 24, h: 21, mw: 18, jowl: true, folds: 4, bw: 26, sit: 90, collar: C.brass, tag: 'none', tail: 'none', eye: '#c98a3a' },
  besaint: { c: C.white, m: C.white, blaze: C.white, patch: undefined, mask: '#a4602c', saddle: '#a4602c', ears: 'hang', ear: '#7a4520', w: 21, h: 20, mw: 14, jowl: true, shag: 1.8, bw: 24, sit: 90, collar: C.red, tag: 'cask', tail: 'none' },
  bechih: { c: '#d9a566', m: '#f0dcb8', chest: '#f0dcb8', ears: 'bat', ear: '#c48e50', w: 16, h: 13.5, mw: 5.5, bw: 10, sit: 78, collar: C.rose, tag: 'heart', tagC: C.red, tail: 'up', tilt: -5 },
  bespan: { c: '#b5702f', m: '#c98a48', chest: '#cf9555', ears: 'silk', ear: '#8f5322', w: 15, h: 18, mw: 9.5, bw: 17, shag: 1.5, collar: C.green, tag: 'disc', tail: 'none', tilt: 5, sit: 90 },
  bebass: { c: C.white, m: C.white, blaze: C.white, mask: '#8a4f27', saddle: '#8a4f27', ears: 'hang', ear: '#7a431f', w: 16, h: 21, mw: 12.5, jowl: true, folds: 1, bw: 19, sit: 88, collar: C.blue, tag: 'disc', tail: 'down', eye: '#6b3c1c' },
  becorgi: { c: '#d08a3f', m: C.white, blaze: C.white, chest: C.white, ears: 'prick', ear: '#c27c34', w: 18, h: 16.5, mw: 8, bw: 19, sit: 80, shag: 1, collar: C.navy, tag: 'disc', tongue: true, tail: 'none' },
  bedobe: { c: '#2e2a2c', m: TAN, brows: TAN, chest: TAN, paws: TAN, ears: 'prick', ear: '#2e2a2c', w: 14.5, h: 21, mw: 7.5, bw: 17, sit: 97, collar: C.silver, tag: 'disc', tagC: C.red, tail: 'none' },
  befrench: { c: '#4a4543', m: '#5d5755', chest: C.cream, ears: 'bat', ear: '#4a4543', w: 20, h: 16, mw: 13.5, jowl: true, folds: 1, bw: 20, sit: 82, collar: C.gold, tag: 'disc', tagC: C.teal, tail: 'none', tilt: 5 },
  beshiba: { c: '#d57d35', m: C.cream, chest: C.cream, brows: C.cream, ears: 'prick', ear: '#c26d29', w: 19, h: 16.5, mw: 8.5, bw: 18, sit: 86, shag: 1, collar: C.green, tag: 'bell', tail: 'curl' },
  bepom: { c: '#df9a4c', m: '#f2cf94', chest: '#f2cf94', ears: 'prick', ear: '#c97f35', w: 17, h: 14.5, mw: 6, bw: 20, sit: 76, shag: 3.4, collar: C.sky, tag: 'bow', tagC: C.sky, tail: 'plume', tongue: true },
  bedachs: { c: '#3a2a26', m: TAN, brows: TAN, chest: TAN, ears: 'hang', ear: '#2c1f1c', w: 13, h: 17, mw: 7, bw: 13, collar: C.red, tag: 'disc' },
};
export const DOGS = {
  mongrel: beside(B.mongrel), bulldog: beside(B.bulldog, 0.52, 89), poodle: inArms(B.poodle, 0.56),
  greyhound: beast((p) => hound(p, '#9aa0a8', { jacket: C.red, no: '1', collar: C.ink, chest: C.white }), (p, b) => houndUp(p, b, '#9aa0a8', C.red)),
  bedachs: beast((p) => long(p, B.bedachs), (p, b) => dogHeld(p, b, B.bedachs, 0.56)), bepug: inArms(B.bepug, 0.5), bescot: inArms(B.bescot, 0.52), bepom: inArms(B.bepom, 0.5), bechih: inArms(B.bechih, 0.54), befrench: inArms(B.befrench, 0.5),
  bewolf: beside(B.bewolf, 0.6, 84), bedal: beside(B.bedal, 0.6), begrane: beside(B.begrane, 0.66, 79), bemast: beside(B.bemast, 0.58, 84), besaint: beside(B.besaint, 0.56, 82), bespan: beside(B.bespan, 0.56, 85), bebass: beside(B.bebass, 0.56, 84), becorgi: beside(B.becorgi, 0.54, 87), bedobe: beside(B.bedobe, 0.62, 86), beshiba: beside(B.beshiba, 0.56, 85),
  bewhip: beast((p) => hound(p, '#d9b07a', { collar: C.teal, chest: C.white, scarf: true }), (p, b) => houndUp(p, b, '#d9b07a', C.teal)),
  beafgh: beast((p) => afghan(p), (p, b) => houndUp(p, b, '#ecd3a0', C.plum, '#f6e6c2', 0.72, '#d9a95c')),
};
/** An Afghan: a long face in curtains, sitting for its portrait. */
function afghan(p: Pen) {
  const c = '#ecd3a0', h = '#d9a95c', L = 1.6, body = coat(p, [[40, 40], [58, 42], [68, 60], [76, 84], [80, 96], [50, 98], [16, 97], [14, 80], [22, 62], [30, 50]], 3.4);
  p.line('M16 88Q4 84 6 72Q9 64 14 69', 5); p.line('M16 88Q4 84 6 72Q9 64 14 69', 2.8, h); p.fill(body, h, { line: L }); lit(p, body, 32, 66, 30, 44, 0.2); p.line('M34 58Q28 74 26 92M46 60Q44 78 42 94M56 58Q60 76 60 94M66 70Q69 82 70 92', 1.2, dark(h, 0.35));
  const d = curve([[38, 50], [40, 28], [46, 14], [56, 7], [66, 10], [76, 20], [88, 29], [90, 34], [84, 37], [72, 35], [62, 36], [58, 46]], true); p.fill(d, c, { line: L }); p.group({ clip: d }, () => { p.shade(curve([[92, 32], [74, 30], [60, 32], [54, 50], [92, 50]], true), 0.2); p.fill(curve([[80, 24], [92, 28], [92, 40], [78, 36]], true), '#4a3a34', { line: 0 }); });
  eye(p, 67.5, 18.5, 2.5, '#6b3c1c'); p.dot(89, 31, 2.5, C.ink); p.line('M87 35.4Q79 35.4 74 32', 1.2);
  const e = coat(p, [[48, 6], [58, 4], [60, 16], [58, 34], [60, 54], [50, 62], [38, 58], [34, 40], [38, 18]], 2.6); p.fill(e, h, { line: L }); lit(p, e, 42, 26, 14, 34, 0.2); p.line('M50 14Q50 34 46 54M43 20Q40 36 41 52M55 22Q54 38 55 50', 1.1, dark(h, 0.38)); p.fill(coat(p, [[48, 6], [56, 2], [63, 6], [60, 12], [52, 13]], 1.4), light(h, 0.25), { line: 1.2 });
}
