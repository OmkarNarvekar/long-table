// Cats, the small ones and the two that were sold as small ones. One way of sitting, and everything else is the coat.
import { both, C, curve, dark, light, mir, oval, type Body, type Pen, type Pt } from '../../../props/kit';
import { at, beast, coat, collar, eye, fingers, lit } from './pelt';

export interface Cat {
  c: string; m?: string; eye: string; /** Stripes, a darker face and feet, patches, spots. */ stripes?: string; points?: string; patches?: [string, string]; spots?: string; bib?: string; paws?: string; rings?: string;
  shag?: number; /** Half the width and height of the head; how tall the ears are (1 is usual). */ w?: number; h?: number; ears?: number; round?: boolean; wrinkles?: boolean; stub?: boolean; nick?: boolean; bw?: number; flat?: boolean; cub?: boolean;
  collar?: string; tag?: 'disc' | 'bell' | 'stones' | 'bow' | 'none'; tagC?: string; tilt?: number; skinny?: boolean; nose?: string; brow?: string;
}
export function catHead(p: Pen, g: Cat) {
  const w = g.w ?? 19, h = g.h ?? 15.5, E = g.ears ?? 1, L = 1.35, e = g.points ?? g.patches?.[0] ?? g.c, am = g.shag ?? 0;
  const ear: Pt[] = g.round ? [[w * 0.3, -h * 0.7], [w * 0.5, -h * (1 + 0.42 * E)], [w * 0.86, -h * (1 + 0.46 * E)], [w * 1.08, -h * (0.9 + 0.1 * E)], [w * 0.98, -h * 0.3]] : [[w * 0.14, -h * 0.82], [w * 0.5, -h * (1.1 + 0.45 * E)], [w * 0.8, -h * (1 + 0.88 * E)], [w * 0.98, -h * (0.7 + 0.5 * E)], [w * 1.0, -h * 0.15]];
  const ins: Pt[] = g.round ? [[w * 0.5, -h * 0.9], [w * 0.64, -h * (1 + 0.24 * E)], [w * 0.88, -h * (1 + 0.22 * E)], [w * 0.92, -h * 0.68]] : [[w * 0.36, -h * 0.9], [w * 0.62, -h * (1.04 + 0.42 * E)], [w * 0.78, -h * (1 + 0.62 * E)], [w * 0.86, -h * 0.62]];
  for (const k of [-1, 1]) { const q = k < 0 ? mir(ear, 0) : ear, d = coat(p, q, am * 0.35); p.fill(d, k > 0 && g.patches ? g.patches[1] : e, { line: L }); if (k > 0) p.shade(d, 0.16); if (p.lod) p.fill(curve(k < 0 ? mir(ins, 0) : ins, true), g.round ? dark(g.c, 0.55) : C.rose, { line: 0 }); if (k < 0 && g.nick) p.fill(curve([[-w * 1.02, -h * 1.2], [-w * 0.8, -h * 1.08], [-w * 1.0, -h * 0.9]], true), C.ink, { line: 0 }); }
  const pts = both([[0, -h * 0.94], [w * 0.5, -h * 0.97], [w * 0.92, -h * 0.5], [w * (g.skinny ? 0.96 : 1.06), h * 0.14], [w * (g.skinny ? 0.7 : 0.9), h * 0.68], [w * 0.38, h * 1.0], [0, h * 1.08]], 0), d = coat(p, pts, am); p.fill(d, g.c, { line: L });
  p.group({ clip: d }, () => {
    if (g.patches) { p.fill(curve([[-w * 1.2, -h * 1.2], [-w * 0.1, -h * 1.2], [-w * 0.16, -h * 0.1], [-w * 0.5, h * 0.4], [-w * 1.3, h * 0.3]], true), g.patches[0], { line: 0 }); p.fill(curve([[w * 0.1, -h * 1.2], [w * 1.2, -h * 1.2], [w * 1.2, h * 0.1], [w * 0.52, h * 0.1], [w * 0.2, -h * 0.4]], true), g.patches[1], { line: 0 }); }
    if (g.points) p.fill(curve(both([[0, -h * 0.62], [w * 0.4, -h * 0.3], [w * 0.66, h * 0.2], [w * 0.5, h * 0.8], [0, h * 1.2]], 0), true), g.points, { line: 0 });
    if (g.brow) for (const k of [-1, 1]) p.fill(oval(k * w * 0.44, -h * 0.42, w * 0.3, h * 0.2), g.brow, { line: 0 });
    if (g.bib || g.cub) { p.fill(curve(both([[0, g.cub ? h * 0.1 : -h * 0.2], [w * 0.24, h * 0.3], [w * 0.62, h * 0.62], [w * 0.5, h * 1.2], [0, h * 1.3]], 0), true), g.bib ?? C.white, { line: 0 }); if (g.cub) for (const k of [-1, 1]) p.fill(curve([[k * w * 1.15, h * 0.05], [k * w * 0.72, h * 0.2], [k * w * 0.5, h * 0.7], [k * w * 0.9, h * 1.1], [k * w * 1.3, h * 0.6]], true), C.white, { line: 0 }); }
    if (g.stripes) { const s = (q: string, lw = 1.9) => p.line(q, lw, g.stripes); s(`M0 ${-h}V${-h * 0.5}M${-w * 0.24} ${-h * 1}Q${-w * 0.2} ${-h * 0.7} ${-w * 0.14} ${-h * 0.56}M${w * 0.24} ${-h * 1}Q${w * 0.2} ${-h * 0.7} ${w * 0.14} ${-h * 0.56}`); if (p.lod) for (const k of [-1, 1]) s(`M${k * w * 1.1} ${-h * 0.14}Q${k * w * 0.84} ${-h * 0.06} ${k * w * 0.74} ${h * 0.06}M${k * w * 1.12} ${h * 0.3}Q${k * w * 0.84} ${h * 0.26} ${k * w * 0.68} ${h * 0.34}${g.cub ? `M${k * w * 0.5} ${-h * 0.92}Q${k * w * 0.56} ${-h * 0.66} ${k * w * 0.34} ${-h * 0.56}M${k * w * 0.94} ${-h * 0.52}Q${k * w * 0.76} ${-h * 0.44} ${k * w * 0.66} ${-h * 0.5}` : ''}`, g.cub ? 2.3 : 1.7); }
    if (g.spots && p.lod) { for (const k of [-1, 1]) { p.line(`M${k * w * 0.16} ${-h * 0.94}V${-h * 0.5}M${k * w * 0.42} ${-h * 0.92}L${k * w * 0.36} ${-h * 0.62}M${k * w * 0.3} ${h * 0.08}Q${k * w * 0.34} ${h * 0.36} ${k * w * 0.5} ${h * 0.62}`, 1.5, g.spots); for (const [x, y] of [[0.84, -0.3], [0.92, 0.12], [0.74, 0.34], [0.84, 0.52]]) p.dot(k * w * x, h * y, 1.1, g.spots); } }
    if (g.wrinkles && p.lod) p.line(`M${-w * 0.4} ${-h * 0.7}Q0 ${-h * 0.98} ${w * 0.4} ${-h * 0.7}M${-w * 0.34} ${-h * 0.5}Q0 ${-h * 0.78} ${w * 0.34} ${-h * 0.5}M${-w * 0.9} ${h * 0.4}q3 1 4 4M${w * 0.9} ${h * 0.4}q-3 1 -4 4`, 0.9, dark(g.c, 0.45));
  });
  lit(p, d, -w * 0.26, -h * 0.28, w * 1.12, h * 1.18, 0.18); p.group({ clip: d }, () => p.shine(oval(-w * 0.5, -h * 0.66, w * 0.28, h * 0.13), 0.28));
  const ey = -h * 0.04, ex = w * 0.44; for (const k of [-1, 1]) {
    const x = k * ex, q = curve([[x - k * 3.6, ey + 1.5], [x - k * 1.4, ey - 2.3], [x + k * 2, ey - 2.9], [x + k * 4.1, ey - 1.5], [x + k * 2, ey + 2.1], [x - k * 1, ey + 2.6]], true);
    p.fill(q, g.eye, { line: 1.3 }); p.fill(oval(x, ey - 0.1, p.lod ? 0.95 : 1.5, 2.3), C.ink, { line: 0 }); p.dot(x - 1, ey - 1.1, 0.75, C.white); if (g.flat || g.cub) p.line(`M${x - k * 3.8} ${ey - 0.4}Q${x} ${ey - 3.6} ${x + k * 4.4} ${ey - 1.9}`, 1.5);
  }
  const ny = h * (g.flat ? 0.2 : 0.38); for (const k of [-1, 1]) p.fill(oval(k * w * 0.17, ny + 4, w * 0.21, h * 0.2), g.m ?? light(g.points ?? g.c, g.points ? 0.18 : 0.5), { line: 0 });
  p.fill(`M-2.5 ${ny - 1.3}Q0 ${ny - 2.1} 2.5 ${ny - 1.3}Q1.7 ${ny + 1} 0 ${ny + 1.8}Q-1.7 ${ny + 1} -2.5 ${ny - 1.3}Z`, g.nose ?? '#c9707a', { line: 0.8 }); p.line(`M0 ${ny + 1.8}V${ny + 3.6}M${-w * 0.2} ${ny + 4.4}Q${-w * 0.08} ${ny + 6.4} 0 ${ny + 3.6}Q${w * 0.08} ${ny + 6.4} ${w * 0.2} ${ny + 4.4}`, 1);
  if (p.lod && !g.wrinkles) { const t = g.c === C.white || g.bib ? C.ash : C.white, a = ny + 3; for (const k of [-1, 1]) p.line(`M${k * w * 0.4} ${a}L${k * w * 1.34} ${a - 3}M${k * w * 0.42} ${a + 1.4}L${k * w * 1.38} ${a + 1.5}M${k * w * 0.38} ${a + 2.8}L${k * w * 1.24} ${a + 6}`, 0.55, t); }
}
/** Sitting, with its tail round its feet. */
export function catSits(p: Pen, g: Cat) {
  const L = 1.35, x = 48, bw = g.bw ?? 17, am = g.shag ?? 0, paws = g.points ?? g.paws ?? g.c, tail = g.points ?? g.patches?.[1] ?? g.c, ny = 50, E = g.round ? 0.5 : g.ears ?? 1, cy = 12 + 15.5 * (1 + 0.8 * E) * 0.86;
  const q: Pt[] = [[x, ny - 6], [x + bw * 0.6, ny], [x + bw * 0.96, 64], [x + bw + 7, 80], [x + bw + 7, 93], [x + bw, 96.5], [x - bw, 96.5], [x - bw - 7, 93], [x - bw - 7, 80], [x - bw * 0.96, 64], [x - bw * 0.6, ny]], d = coat(p, q, am);
  p.fill(d, g.c, { line: L });
  p.group({ clip: d }, () => {
    if (g.patches) { p.fill(curve([[x + 4, 54], [x + bw + 12, 56], [x + bw + 14, 84], [x + bw, 84], [x + 9, 70]], true), g.patches[0], { line: 0 }); p.fill(curve([[x - bw - 14, 72], [x - bw * 0.7, 66], [x - bw * 0.5, 80], [x - bw, 98], [x - bw - 16, 98]], true), g.patches[1], { line: 0 }); }
    if (g.bib || g.cub) p.fill(coat(p, [[x - bw * 0.52, ny - 2], [x + bw * 0.52, ny - 2], [x + bw * 0.5, 62], [x, 78], [x - bw * 0.5, 62]], Math.max(1.2, am)), g.bib ?? C.white, { line: 0 });
    if (g.stripes) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) p.line(`M${x + k * (bw + 9)} ${58 + i * 9.5}Q${x + k * bw * 0.9} ${57 + i * 9.5} ${x + k * bw * (0.56 - i * 0.02)} ${62 + i * 9.5}`, g.cub ? 3 : 2.3, g.stripes);
    if (g.spots && p.lod) for (const k of [-1, 1]) for (const [a, y] of [[0.5, 56], [0.84, 60], [0.56, 66], [0.95, 71], [0.7, 77], [1.16, 81], [0.84, 87], [1.24, 91], [0.3, 72]] as const) { p.fill(oval(x + k * bw * a, y, 2.5, 2), g.spots, { line: 0 }); p.dot(x + k * bw * a, y, 0.9, dark(g.c, 0.12)); }
    if (g.wrinkles) p.line(`M${x - 11} 54q8 5 16 1M${x - 12} 60q9 5 20 1M${x - 15} 76q4 3 8 2M${x + 15} 76q-4 3 -8 2`, 0.9, dark(g.c, 0.42));
  });
  lit(p, d, x - 8, 68, bw + 7, 40, 0.19);
  p.fill(curve([[x - 9, 66], [x - 8.5, 82], [x - 10.5, 92], [x - 9, 96.5], [x, 96.5], [x + 9, 96.5], [x + 10.5, 92], [x + 8.5, 82], [x + 9, 66]]), g.bib && !g.patches && !g.cub ? g.c : g.c, { line: 0 }); p.line(`M${x - 9} 68Q${x - 8} 82 ${x - 10.5} 92M${x + 9} 68Q${x + 8} 82 ${x + 10.5} 92M${x} 78V96`, 1.1); if (g.stripes && p.lod) p.line(`M${x - 9} 76h5M${x - 9} 83h4.6M${x + 9} 76h-5M${x + 9} 83h-4.6`, 1.9, g.stripes);
  for (const k of [-1, 1]) { const a = x + k * 5.6; p.fill(`M${a - 6} 96.8Q${a - 6.6} 89.6 ${a} 89.6Q${a + 6.6} 89.6 ${a + 6} 96.8Z`, paws, { line: L }); if (p.lod) p.line(`M${a - 2} 96.6v-2.8M${a + 2} 96.6v-2.8`, 0.8); }
  if (g.stub) p.fill(curve([[x + bw + 3, 92], [x + bw + 11, 88], [x + bw + 17, 84], [x + bw + 19, 89], [x + bw + 10, 96]], true), tail, { line: L });
  else { const t: Pt[] = [[x + bw + 2, 86], [x + bw + 16, 84], [x + bw + 21, 92], [x + bw + 10, 98.4], [x - 4, 98.6], [x - 15, 97], [x - 14, 92.4], [x - 2, 92.8], [x + bw + 4, 92]], dd = coat(p, t, am); p.fill(dd, tail, { line: L }); p.group({ clip: dd }, () => { if (g.stripes) p.line(`M${x + bw + 13} 80l3 11M${x + bw + 7} 90l2 12M${x + 12} 90l1 12M${x + 2} 90l1 12`, 2.5, g.stripes); if (g.spots) p.line(`M${x + bw + 13} 80l3 11M${x + bw + 4} 90l1 12M${x + 8} 90l1 12`, 2.6, g.spots); if (g.paws || g.cub) p.fill(oval(x - 14, 95, 6, 6), g.cub ? g.stripes! : g.paws!, { line: 0 }); p.shade(curve([[x - 16, 97], [x + 20, 96.4], [x + bw + 20, 90], [x + bw + 24, 100], [x - 16, 101]], true), 0.2); }); }
  if (g.collar) collar(p, x, ny - 0.5, 11.5, g.collar, { tag: g.tag ?? 'bell', tagC: g.tagC, h: 3.8, sag: 3.2 });
  at(p, x, cy, 0.95, () => catHead(p, g), { rot: g.tilt ?? 0 });
}
/** In the crook of an arm, head up, one paw over the sleeve, and no intention of getting down. */
export function catHeld(p: Pen, b: Body, g: Cat, s = 0.54) {
  const x = b.cx - 24, y = 82, am = (g.shag ?? 0) * 0.6, paws = g.points ?? g.paws ?? g.c, L = 0.85;
  const tail: Pt[] = [[x + 25, 103], [x + 33, 100], [x + 36, 92], [x + 33, 88], [x + 31, 91], [x + 31, 96], [x + 23, 98]]; if (!g.stub) { const t = coat(p, tail, am); p.fill(t, g.points ?? g.patches?.[1] ?? g.c, { line: L }); p.group({ clip: t }, () => { if (g.stripes || g.spots) p.line(`M${x + 29} 89l8 2M${x + 29} 94l8 1M${x + 27} 96l4 8`, 1.5, g.stripes ?? g.spots); }); }
  const q: Pt[] = [[x - 7, y + 4], [x + 6, y + 4], [x + 15, y + 8], [x + 24, y + 13], [x + 29, y + 22], [x + 28, y + 32], [x - 14, y + 32], [x - 13, y + 18], [x - 10, y + 9]], d = coat(p, q, am); p.fill(d, g.c, { line: L });
  p.group({ clip: d }, () => {
    if (g.patches) { p.fill(curve([[x + 8, y + 6], [x + 22, y + 8], [x + 24, y + 20], [x + 14, y + 20]], true), g.patches[0], { line: 0 }); p.fill(oval(x - 10, y + 20, 6, 8), g.patches[1], { line: 0 }); }
    if (g.bib || g.cub) p.fill(coat(p, [[x - 6, y + 4], [x + 6, y + 4], [x + 7, y + 14], [x, y + 21], [x - 7, y + 14]], 1), g.bib ?? C.white, { line: 0 });
    if (g.stripes) p.line(`M${x + 12} ${y + 5}q-1 6 1 11M${x + 17} ${y + 7}q-1 6 1 11M${x + 22} ${y + 10}q-1 6 1 11M${x - 15} ${y + 14}q5 -1 7 2M${x - 15} ${y + 20}q5 -1 7 2`, 1.5, g.stripes);
    if (g.spots) for (const [a, t] of [[10, 9], [14, 13], [18, 11], [21, 16], [15, 18], [-10, 13], [-11, 19], [25, 20]]) p.fill(oval(x + a, y + t, 1.5, 1.2), g.spots, { line: 0 });
    if (g.wrinkles) p.line(`M${x + 10} ${y + 10}q5 1 7 6M${x + 15} ${y + 10}q5 1 7 6M${x - 7} ${y + 13}q7 3 13 0`, 0.5, dark(g.c, 0.42));
  });
  lit(p, d, x - 2, y + 12, 21, 16, 0.18); const c = g.collar; if (c) collar(p, x, y + 6.6, 7.2, c, { tag: g.tag ?? 'bell', tagC: g.tagC, h: 2.5, sag: 1.9 });
  at(p, x, y - 2, s, () => catHead(p, g), { rot: g.tilt ?? -4 });
  fingers(p, b, x + 13, y + 15.5, 0.84, 10);
  const a: Pt[] = [[x - 1, y + 15], [x + 7, y + 16], [x + 10, y + 20], [x + 7, y + 22.5], [x - 2, y + 22]], f = curve(a, true); p.fill(f, g.c, { line: L }); p.group({ clip: f }, () => p.fill(oval(x + 9.5, y + 20, 5, 6), paws, { line: 0 })); p.line(f, L); p.line(`M${x + 7.4} ${y + 18.4}l1.6 .5M${x + 6.8} ${y + 20.4}l1.6 .3`, 0.5);
}
const cat = (g: Cat) => beast((p) => catSits(p, g), (p, b) => catHeld(p, b, g));
/** One that's too big for an arm: it sits beside him, and looks out. */
const big = (g: Cat, s: number, extra?: (p: Pen, x: number, y: number) => void) => beast((p) => { catSits(p, g); if (extra) extra(p, 48, 57); }, (p, b) => {
  const x = b.cx - 25, y = 84, w = g.bw ?? 17; at(p, x, y, s, () => { const q: Pt[] = [[-w * 0.7, 8], [w * 0.7, 8], [w * 1.2, 26], [w * 1.25, 60], [-w * 1.25, 60], [-w * 1.2, 26]], d = curve(q, true); p.fill(d, g.c, { line: 1.5 }); p.group({ clip: d }, () => { if (g.cub || g.bib) p.fill(oval(0, 20, w * 0.62, 20), g.bib ?? C.white, { line: 0 }); if (g.stripes) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) p.line(`M${k * 24} ${15 + i * 9}Q${k * 16} ${15 + i * 9} ${k * 12} ${20 + i * 9}`, 3, g.stripes); if (g.spots) for (const k of [-1, 1]) for (const [a, t] of [[14, 18], [18, 26], [12, 30], [19, 35], [13, 40]]) p.fill(oval(k * a, t, 2.5, 2), g.spots, { line: 0 }); }); lit(p, d, -6, 22, w * 1.1, 40, 0.18); if (g.collar) collar(p, 0, 14, w * 0.74, g.collar, { tag: g.tag, tagC: g.tagC }); catHead(p, g); }); if (extra) extra(p, x, y + 9);
});
export const CATS = {
  cat: cat({ c: '#8d939b', stripes: '#575c66', eye: '#d8c24a', m: '#c9ccd0', collar: C.red }),
  begin: cat({ c: '#d98436', stripes: '#a9561c', eye: '#9fb04a', m: C.cream, bib: C.cream, paws: C.cream, stub: true, nick: true, tilt: 5, w: 20 }),
  beblack: cat({ c: '#2f2b33', eye: '#e0b93a', m: '#47424c', nose: '#1d181c', collar: C.emerald, ears: 1.1 }),
  bepers: cat({ c: C.white, eye: '#3f84b8', m: C.cream, shag: 2.3, ears: 0.62, w: 20, h: 15.5, flat: true, bw: 19, collar: C.sapphire, tag: 'stones', tagC: C.sapphire }),
  besiam: cat({ c: '#ead9bb', points: '#4f3a34', eye: '#4d9bd0', skinny: true, ears: 1.3, w: 17, h: 15.5, bw: 13.5, collar: C.ruby, tag: 'disc' }),
  becali: cat({ c: C.white, patches: ['#d1803a', '#3b3233'], bib: C.white, eye: '#a8b84e', m: C.white, collar: C.teal, tag: 'disc', tilt: 6 }),
  besphynx: cat({ c: '#e0b3a0', eye: '#6fb3a8', skinny: true, ears: 1.5, w: 17, h: 15, bw: 13, wrinkles: true, m: '#eccabb', collar: C.coal, tag: 'stones', tagC: C.gold }),
  tiger: big({ c: '#dd8a34', stripes: '#2f2422', eye: '#c9b24a', cub: true, round: true, w: 21, h: 17.5, bw: 21, m: C.white, paws: C.cream, collar: C.red, tag: 'none' }, 0.56),
  beocel: big({ c: '#d8a65a', spots: '#3a2a22', bib: C.cream, eye: '#8fa34a', round: true, ears: 1.25, w: 18, h: 16, bw: 16, m: C.cream, brow: C.cream, collar: C.gold, tag: 'none', skinny: true }, 0.6, (p, x, y) => { let ax = x + 7, ay = y + 2; for (let i = 0; i < 9; i++) { p.fill(oval(ax, ay, 1.9, 1.2), C.gold, { line: 0.7 }); ax += 3.2; ay += i < 4 ? 2.6 - i * 0.6 : -0.6 - (i - 4) * 0.7; } }),
};
