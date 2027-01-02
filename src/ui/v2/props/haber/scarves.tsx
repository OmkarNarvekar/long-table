// Things that go round a neck and are warm, or are meant to look it.
import { box, C, curve, dark, light, n2, oval, poly, type Body, type Cloth, type Pen, type Prop, type Props, type Pt } from '../../../props/kit';
import { alone, at, drape, ell, petal, walk } from './core';

const shut = (d: string) => `${d}Z`;
const on_ = (d: string) => d.replace(/^M/, 'L');
const fringe = (p: Pen, x0: number, x1: number, y: number, len: number, c: string, n = 6) => { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n, d = `M${n2(x)} ${n2(y)}L${n2(x + (i % 2 ? 0.35 : -0.35))} ${n2(y + len)}`; p.line(d, 1.25); p.line(d, 0.7, c); } };

interface Wool { cloth: Cloth; ends: string; /** Bars across it: where they begin (from the end), how wide, and the colour. */ bars?: [number, number, string][]; /** All the way along, in turn. */ hoops?: string[]; long?: number }
/** Once round, with one end in front and one behind it. */
function wool(o: Wool): Prop {
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, end = still ? nb + 20 : nb + 34, X = (d: number) => cx + d;
    if (still) { const d = curve([[X(-n - 2), nb - 4], [X(-n * 0.6), nb - 9.4], [X(0), nb - 10.6], [X(n * 0.6), nb - 9.4], [X(n + 2), nb - 4]]); p.line(d, 4.6); p.line(d, 3.4, dark(o.cloth.c, 0.4)); }
    const tail = (x0: number, x1: number, y1: number, tone: number, tilt: number) => {
      const d = poly([[x0, nb + 1], [x1, nb + 1], [x1 + tilt, y1], [x0 + tilt, y1]]), c = tone ? dark(o.cloth.c, tone) : o.cloth.c;
      if (y1 < nb + 30) fringe(p, x0 + tilt, x1 + tilt, y1, 2.6, o.ends);
      p.cloth(d, { ...o.cloth, c }, { line: 0 });
      p.group({ clip: d }, () => { const t = (y: number, h: number, c2: string) => p.fill(poly([[x0 - 2, y], [x1 + 2, y - 0.5], [x1 + 2, y - 0.5 + h], [x0 - 2, y + h]]), tone ? dark(c2, tone) : c2, { line: 0 }); o.bars?.forEach(([at_, h, c2]) => t((still ? y1 : nb + 15) - at_ - h, h, c2)); if (o.hoops) for (let y = nb, i = 0; y < y1; y += 2.5, i++) t(y, 2.6, o.hoops[i % o.hoops.length]); if (o.hoops && p.lod) for (let x = x0; x < x1 + 1; x += 0.9) p.line(`M${n2(x)} ${n2(nb)}L${n2(x + tilt)} ${n2(y1)}`, 0.16, undefined, 0.3); p.shade(poly([[x1 - 2.1, nb], [x1 + 1, nb], [x1 + tilt + 1, y1], [x1 + tilt - 1.8, y1]]), 0.24); p.shade(poly([[x0 - 1, nb], [x1 + 1, nb], [x1 + 1, nb + 6.4], [x0 - 1, nb + 8.4]]), 0.22); });
      p.line(d, 0.65);
    };
    tail(X(0.6), X(7.4), still ? end - 3 : end, 0.2, 1.4); tail(X(-6.6), X(0.9), end, 0, -1.4);
    const ring = curve([[X(-n - 2.6), nb - 8], [X(-n * 0.72), nb - 4.9], [X(0), nb - 2.6], [X(n * 0.72), nb - 4.9], [X(n + 2.6), nb - 8], [X(n + 4.4), nb - 2.4], [X(n * 0.86), nb + 3.9], [X(0), nb + 6.6], [X(-n * 0.86), nb + 3.9], [X(-n - 4.4), nb - 2.4]], true);
    p.cloth(ring, o.cloth, { line: 0, angle: 8 });
    p.group({ clip: ring }, () => {
      if (o.hoops) { const H = o.hoops, s = walk(curve2(b), 2.5); s.forEach((q) => p.fill(poly([at(at(q.x, q.y, q.deg, -1.35)[0], at(q.x, q.y, q.deg, -1.35)[1], q.deg + 90, 7), at(at(q.x, q.y, q.deg, 1.35)[0], at(q.x, q.y, q.deg, 1.35)[1], q.deg + 90, 7), at(at(q.x, q.y, q.deg, 1.35)[0], at(q.x, q.y, q.deg, 1.35)[1], q.deg - 90, 7), at(at(q.x, q.y, q.deg, -1.35)[0], at(q.x, q.y, q.deg, -1.35)[1], q.deg - 90, 7)]), H[q.i % H.length], { line: 0 })); }
      p.shade(curve([[X(n * 0.5), nb - 7], [X(n + 5), nb - 9], [X(n + 5), nb], [X(0), nb + 8], [X(n * 0.62), nb + 1.4]], true), 0.24);
      p.shade(curve([[X(-n - 3), nb - 1.4], [X(-n * 0.6), nb + 2], [X(0), nb + 3.6], [X(0), nb + 7], [X(-n), nb + 5]], true), 0.18);
      p.shine(curve([[X(-n - 1.8), nb - 6.2], [X(-n * 0.7), nb - 3.3], [X(-2), nb - 1.4], [X(-n * 0.7), nb - 2.3]], true), 0.26);
    });
    p.line(ring, 0.7); if (p.lod) p.line(curve([[X(-n - 3.4), nb - 4.6], [X(-n * 0.6), nb - 0.4], [X(-1), nb + 1.7]]) + curve([[X(n + 3.4), nb - 4.4], [X(n * 0.7), nb - 0.6], [X(2.6), nb + 1.2]]) + curve([[X(-n * 0.5), nb + 1.9], [X(0), nb + 3.7], [X(n * 0.5), nb + 2.3]]), 0.38, undefined, 0.6);
  };
  return { still: (p) => alone(p, 13.4, 24, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
}
const curve2 = (b: Body): Pt[] => drape({ ...b, neck: b.neck + 4 }, 2, 2, 1, 7);

/** Two ends hanging down in front of everything, and nothing tied. */
function loose(cloth: Cloth, ends: string, mark?: (p: Pen, x: number, y: number) => void, wide = 7): Prop {
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, end = still ? nb + 19 : nb + 34;
    if (still) { const d = curve([[cx - n - 1.4, nb - 4], [cx - n * 0.7, nb - 9], [cx, nb - 10.6], [cx + n * 0.7, nb - 9], [cx + n + 1.4, nb - 4]]); p.line(d, 5.6); p.line(d, 4.4, dark(cloth.c, 0.32)); }
    for (const s of [1, -1]) {
      const X = (d: number) => cx + s * d, y1 = end - (s > 0 ? 2.4 : 0), d = shut(curve([[X(n * 1.02), nb - 8.4], [X(n * 0.82), nb - 2], [X(n * 0.6), nb + 7], [X(n * 0.62), y1]]) + on_(curve([[X(n * 0.62 + wide), y1], [X(n * 0.74 + wide), nb + 7], [X(n * 0.9 + wide * 0.72), nb - 1.4], [X(n * 1.02), nb - 8.4]])));
      if (still) { const a = X(n * 0.62), z = X(n * 0.62 + wide); fringe(p, Math.min(a, z), Math.max(a, z), y1, 3.2, ends, 7); }
      p.cloth(d, cloth, { line: 0 });
      p.group({ clip: d }, () => { const e = s > 0 ? X(n * 0.62 + wide) : X(n * 0.6); p.shade(poly([[e - 2.6, nb - 9], [e + 6, nb - 9], [e + 1, y1 + 1], [e - 2.2, y1 + 1]]), 0.2); p.shine(curve([[X(n * 0.95 + (s < 0 ? 2.6 : 0.6)), nb - 3], [X(n * 0.7 + (s < 0 ? 4.6 : 1.4)), nb + 6], [X(n * 0.66 + (s < 0 ? 4.6 : 1.4)), y1], [X(n * 0.66 + (s < 0 ? 3.6 : 2.2)), y1], [X(n * 0.72 + (s < 0 ? 3.6 : 2.2)), nb + 5]], true), 0.4); });
      p.line(d, 0.65); if (p.lod) p.line(curve([[X(n * 1.02), nb - 6], [X(n * 0.86 + wide * 0.4), nb + 2], [X(n * 0.68 + wide * 0.44), y1 - 3]]) + curve([[X(n * 1.04), nb - 5], [X(n * 0.92 + wide * 0.62), nb + 3], [X(n * 0.7 + wide * 0.74), y1 - 6]]), 0.34, undefined, 0.55);
      if (s < 0) mark?.(p, X(n * 0.66 + wide * 0.5), still ? y1 - 5 : nb + 9.5);
    }
  };
  return { still: (p) => alone(p, 14, 23.4, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
}

/** A square of silk or cotton folded into a triangle. `front`: the point hangs in front; otherwise it's tied there. */
function square(f: Cloth, edge: string, front: boolean, mark?: (p: Pen, X: (d: number) => number, y: number) => void): Prop {
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, X = (d: number) => cx + d, low = nb + (front ? 13.4 : 4);
    if (still) { const d = curve([[X(-n * 0.98), nb - 4], [X(-n * 0.7), nb - 8.6], [X(0), nb - 10.2], [X(n * 0.7), nb - 8.6], [X(n * 0.98), nb - 4]]); p.line(d, 5); p.line(d, 3.8, dark(f.c, 0.4)); }
    if (front) {
      const top: Pt[] = [[X(-n * 1.08), nb - 7.4], [X(-n * 0.5), nb - 3.6], [X(0), nb - 2.2], [X(n * 0.5), nb - 3.6], [X(n * 1.08), nb - 7.4]], d = curve(top) + on_(curve([[X(n * 1.16), nb - 2], [X(n * 0.72), nb + 4.4], [X(0), low]])) + on_(curve([[X(0), low], [X(-n * 0.72), nb + 4.4], [X(-n * 1.16), nb - 2]])) + 'Z';
      p.cloth(d, f, { line: 0 });
      p.group({ clip: d }, () => { const hem = curve([[X(n * 1.06), nb - 2], [X(n * 0.64), nb + 3.2], [X(0), low - 2]]) + on_(curve([[X(0), low - 2], [X(-n * 0.64), nb + 3.2], [X(-n * 1.06), nb - 2]])); p.line(hem, 0.55, edge); mark?.(p, X, nb); p.shade(curve([[X(n * 0.1), low + 1], [X(n * 0.5), nb + 1], [X(n * 0.5), nb - 5], [X(n * 1.3), nb - 8], [X(n * 1.2), nb + 6]], true), 0.24); p.shade(curve([[X(-n), nb - 4], [X(0), nb + 2.2], [X(n), nb - 4], [X(0), nb + 0.4]], true), 0.24); p.shine(curve([[X(-n * 0.9), nb - 4.6], [X(-n * 0.4), nb - 1.4], [X(-1), nb - 0.5], [X(-n * 0.45), nb - 2.3]], true), 0.3); });
      p.line(d, 0.65); if (p.lod) p.line(curve([[X(-n * 0.96), nb - 3], [X(-n * 0.3), nb + 2.4], [X(-1), nb + 4.4]]) + curve([[X(n * 0.96), nb - 3], [X(n * 0.36), nb + 2], [X(2), nb + 3.6]]), 0.36, undefined, 0.6);
      return;
    }
    for (const s of [1, -1]) { const pt = (dx: number, dy: number): Pt => [X(s * dx), nb + dy], d = curve([pt(0.6, 2.6), pt(4, 2), pt(9.6, 5.4)]) + on_(curve([pt(9.6, 5.4), pt(6.4, 8), pt(5.4, 12.6)])) + on_(curve([pt(5.4, 12.6), pt(2.4, 8), pt(0.2, 4)])) + 'Z'; p.cloth(d, { ...f, c: s > 0 ? dark(f.c, 0.14) : f.c }, { line: 0, angle: s * 24 }); p.line(curve([pt(8.8, 5.8), pt(6, 7.6), pt(5, 11.4)]), 0.9, edge); p.shade(curve([pt(0.4, 3), pt(3.4, 4.4), pt(5.6, 11.6), pt(2.2, 8)], true), 0.22); p.line(d, 0.65); if (p.lod) p.line(curve([pt(1, 3.4), pt(4, 4.6), pt(7.4, 6.4)]), 0.32, undefined, 0.6); }
    const ring = curve([[X(-n * 1.08), nb - 7.2], [X(-n * 0.5), nb - 3.4], [X(0), nb - 0.8], [X(n * 0.5), nb - 3.4], [X(n * 1.08), nb - 7.2], [X(n * 1.18), nb - 2.4], [X(n * 0.6), nb + 2], [X(0), nb + 4.6], [X(-n * 0.6), nb + 2], [X(-n * 1.18), nb - 2.4]], true);
    p.cloth(ring, f, { line: 0 }); p.group({ clip: ring }, () => { p.line(curve([[X(-n * 1.1), nb - 2.8], [X(-n * 0.58), nb + 1.1], [X(0), nb + 3.6], [X(n * 0.58), nb + 1.1], [X(n * 1.1), nb - 2.8]]), 1.1, edge); mark?.(p, X, nb); p.shade(curve([[X(n * 0.4), nb - 4], [X(n * 1.3), nb - 8], [X(n * 1.3), nb], [X(0), nb + 6], [X(n * 0.5), nb + 1]], true), 0.24); p.shine(curve([[X(-n * 0.95), nb - 5.2], [X(-n * 0.5), nb - 2], [X(-2), nb - 0.4], [X(-n * 0.5), nb - 2.8]], true), 0.35); }); p.line(ring, 0.65);
    if (p.lod) p.line(curve([[X(-n), nb - 4.8], [X(-n * 0.5), nb - 0.8], [X(-2), nb + 1.2]]) + curve([[X(n), nb - 4.8], [X(n * 0.5), nb - 0.8], [X(2), nb + 1.2]]), 0.34, undefined, 0.6);
    const k = curve([[X(-2.5), nb + 0.4], [X(0), nb - 0.6], [X(2.5), nb + 0.4], [X(2.3), nb + 4], [X(0), nb + 5], [X(-2.3), nb + 4]], true); p.cloth(k, f, { line: 0, angle: 50 }); p.shade(curve([[X(0.6), nb - 0.6], [X(2.5), nb + 0.4], [X(2.3), nb + 4], [X(0), nb + 5]], true), 0.24); p.line(k, 0.65); if (p.lod) p.line(curve([[X(-1.2), nb + 0.4], [X(-0.4), nb + 2.4], [X(-1), nb + 4.2]]), 0.32, undefined, 0.6);
  };
  return { tie: true, still: (p) => alone(p, front ? 12.6 : 12.6, front ? 14.6 : 14, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
}
const bridle = (p: Pen, X: (d: number) => number, y: number) => { for (const s of [-1, 1]) { const x = X(s * 6.3), yy = y - 1.2; p.line(`M${n2(x - 3.4)} ${n2(yy - s * 1.9)}L${n2(x + 3.4)} ${n2(yy + s * 1.9)}`, 0.8, C.cream); p.line(oval(x, yy, 1.5, 1.5), 0.6, C.gold); } };

const boa: Prop = (() => {
  const go = (p: Pen, b: Body, still: boolean) => {
    const c = '#e07f97', tuft = (x: number, y: number, r: number, i: number, tone: string) => { const pts: Pt[] = []; for (let k = 0; k < 13; k++) { const a = k * 27.7 + b.r(i) * 40; pts.push(at(x, y, a, r * (1 + b.r(i * 13 + k) * 0.3)), at(x, y, a + 14, r * 0.84)); } p.fill(curve(pts, true), tone, { line: 0.4, edge: '#6b2338' }); if (p.lod === 2) p.line([20, 110, 200, 290].map((a) => poly([at(x, y, a + b.r(i) * 50, r * 0.2), at(x, y, a + 12 + b.r(i) * 50, r * 0.85)], false)).join(''), 0.25, dark(c, 0.45), 0.8); };
    const n = b.neck, main = drape({ ...b, neck: n + 2.6 }, still ? 3 : 2, 2.6, 1, 5), back: Pt[] = [[b.cx - n - 2.6, b.nb - 5], [b.cx - n * 0.7, b.nb - 9.4], [b.cx, b.nb - 11], [b.cx + n * 0.7, b.nb - 9.4], [b.cx + n + 2.6, b.nb - 5]], end = still ? 19 : 30;
    const t1 = curvePts([[b.cx - 1, b.nb + 3], [b.cx - 4.6, b.nb + 9], [b.cx - 3.4, b.nb + 15], [b.cx - 6.4, b.nb + end]]), t2 = curvePts([[b.cx + 1, b.nb + 3], [b.cx + 5.4, b.nb + 8], [b.cx + 4.4, b.nb + 13], [b.cx + 7.4, b.nb + end - 4]]);
    let i = 0; const run = (pts: Pt[], r: number, a: string, z: string) => walk(pts, r * 0.95).forEach((q) => { i++; tuft(q.x + (b.r(i) - 0.5), q.y, r, i, i % 2 ? a : z); });
    if (still) run(curvePts(back), 2.5, dark(c, 0.35), dark(c, 0.25)); run(t2, 2.7, dark(c, 0.16), c); run(t1, 2.9, c, light(c, 0.3)); run(main, 3.1, c, light(c, 0.34));
  };
  return { still: (p) => alone(p, 14.6, 23, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
})();
function curvePts(p: Pt[]): Pt[] { const o: Pt[] = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, s = t * t * (3 - 2 * t); o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * s, p[i][1] + (p[i + 1][1] - p[i][1]) * t]); } o.push(p[p.length - 1]); return o; }

const fox: Prop = (() => {
  const red = '#b9592a';
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, w = still ? 13 : Math.min(b.sh * 0.5, n * 1.15 + 8), X = (d: number) => cx + d, fur: Cloth = { c: red, weave: 'fur', with: '#f0b070', size: 0.8 };
    if (still) { const d = curve([[X(-n - 2), nb - 3], [X(-n * 0.7), nb - 9], [X(0), nb - 10.8], [X(n * 0.7), nb - 9], [X(n + 3), nb - 3]]); p.line(d, 6.6); p.line(d, 5.4, dark(red, 0.42)); }
    // the tail, over the far shoulder
    const tail = curve([[X(n * 0.9), nb - 1], [X(w * 1.02), nb + 2], [X(w * 1.1 + 2), nb + 9], [X(w * 0.9 + 2), nb + 17], [X(w * 0.6 + 1), nb + 21.6], [X(w * 0.36), nb + 15], [X(n * 0.6), nb + 7]], true);
    p.cloth(tail, fur, { line: 0 }); p.group({ clip: tail }, () => { p.fill(curve([[X(0), nb + 15], [X(w * 0.5), nb + 13.4], [X(w * 0.8), nb + 15], [X(w * 1.3 + 2), nb + 12.6], [X(w * 1.4), nb + 24], [X(0), nb + 24]], true), C.cream, { line: 0.3 }); p.shade(curve([[X(w + 1), nb], [X(w * 1.3 + 2), nb + 8], [X(w), nb + 20], [X(w * 0.6), nb + 24], [X(w * 0.86), nb + 9]], true), 0.26); }); p.line(tail, 0.7);
    // the body of him
    const body = curve([[X(-n - 2.4), nb - 8], [X(-n * 0.72), nb - 3.6], [X(0), nb - 0.6], [X(n * 0.72), nb - 3.6], [X(n + 2.4), nb - 8], [X(n + 5.6), nb - 2], [X(n * 0.95), nb + 5], [X(0), nb + 8], [X(-n * 0.95), nb + 5], [X(-n - 5.6), nb - 2]], true);
    p.cloth(body, fur, { line: 0 }); p.group({ clip: body }, () => { p.shade(curve([[X(n * 0.5), nb - 4], [X(n + 6), nb - 9], [X(n + 6), nb + 2], [X(0), nb + 10], [X(-n), nb + 6], [X(0), nb + 4.6]], true), 0.25); }); p.line(body, 0.7);
    if (p.lod) for (let i = 0; i < 9; i++) { const t = -0.9 + i * 0.22, x = X(t * (n + 3)), y = nb + 7.4 * (1 - t * t) ** 0.7 - Math.abs(t) * 1.2; p.fill(poly([[x - 1, y - 1.4], [x + (t > 0 ? -0.6 : 0.6), y + 1.5], [x + 1, y - 1.4]]), i % 2 ? red : light(red, 0.2), { line: 0.35 }); }
    // the paws, then the head, biting
    for (const [x, y, a] of [[-5.4, 9, 96], [-1.6, 10.4, 84]]) { const q = petal(X(x), nb + y - 6, a, 0, 9, 1.4, 0.7); p.fill(q, '#4a2a1c', { line: 0.5 }); }
    const hx = X(-n * 0.98), hy = nb + 5.6, H = (dx: number, dy: number): Pt => [hx + dx, hy + dy];
    for (const s of [-1, 1]) { p.fill(poly([H(s * 1.6, -4.4), H(s * 5.4, -8), H(s * 4.9, -1.6)]), red, { line: 0.6 }); p.fill(poly([H(s * 2.8, -4.4), H(s * 4.7, -6.4), H(s * 4.4, -2.8)]), C.umber, { line: 0 }); }
    const head = curve([H(0, -5), H(3.4, -4.4), H(5.2, -1), H(3.4, 2.4), H(1.3, 6.6), H(0, 7.4), H(-1.3, 6.6), H(-3.4, 2.4), H(-5.2, -1), H(-3.4, -4.4)], true);
    p.fill(head, light(red, 0.08), { line: 0 }); p.group({ clip: head }, () => { for (const s of [-1, 1]) p.fill(curve([H(s * 5.6, -0.6), H(s * 2.6, 0.9), H(s * 0.7, 5), H(s * 0.5, 8), H(s * 5, 7)], true), C.cream, { line: 0.25 }); p.shade(poly([H(1.4, -6), H(6, -6), H(6, 9), H(0.8, 9)]), 0.2); }); p.line(head, 0.7);
    for (const s of [-1, 1]) { p.fill(ell(hx + s * 2.2, hy - 0.8, 1.15, 0.85, s * 24), C.gold, { line: 0.4 }); p.dot(hx + s * 2.2, hy - 0.8, 0.5, C.ink); if (p.lod) p.dot(hx + s * 2.2 - 0.35, hy - 1.1, 0.22, C.white); } p.fill(ell(hx, hy + 6.6, 1.15, 0.9, 0), C.ink, { line: 0 });
  };
  return { still: (p) => alone(p, 14.4, 22.4, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
})();

const garland: Prop = (() => {
  const cols = ['#f4f0df', '#e2617c', '#eebb3a', '#f4f0df', '#d8473a', '#9c6ab0'];
  const go = (p: Pen, pts: Pt[], r: number) => { p.line(poly(pts, false), r * 0.5, C.green); walk(pts, r * 1.34).forEach((q) => { const c = cols[q.i % cols.length]; for (let k = 0; k < 5; k++) p.fill(petal(q.x, q.y, q.deg * 1.3 + k * 72 + q.i * 23, 0, r * 1.1, r * 0.46, 0.6), c, { line: r * 0.13 }); p.fill(oval(q.x, q.y, r * 0.28, r * 0.28), c === '#eebb3a' ? C.rust : C.gold, { line: 0 }); }); };
  return { still(p) { const pts: Pt[] = Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return [50 + 36 * Math.sin(a), 49 - 38 * Math.cos(a)]; }); go(p, pts, 9); }, on: { neck(p, b) { go(p, drape({ ...b, neck: b.neck + 1.6 }, 11.5, 2.6, 1.1, 5), 2.5); } } };
})();

const shawl: Prop = (() => {
  const c = '#c9a27c', f: Cloth = { c, weave: 'paisley', with: '#8c2b3a', size: 0.95 };
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, w = still ? 18 : b.sh * 0.94, X = (d: number) => cx + d, low = still ? 17 : 34;
    if (still) { const d = curve([[X(-n), nb - 2], [X(-n * 0.7), nb - 7], [X(0), nb - 8.6], [X(n * 0.7), nb - 7], [X(n), nb - 2]]); p.line(d, 6); p.line(d, 4.8, dark(c, 0.4)); }
    const half = (s: number, over: boolean) => {
      const d = curve([[X(s * n * 1.06), nb - 6], [X(s * (n + 4)), nb - 1.6], [X(s * w * 0.72), nb + 1.2], [X(s * w), nb + 7], [X(s * (w + 1)), nb + low]]) + `L${n2(X(s * -4))} ${n2(nb + low)}` + on_(curve([[X(s * -6.5), nb + Math.min(low, 15)], [X(s * 1), nb + 7.4], [X(s * n * 0.8), nb]])) + 'Z';
      if (still) fringe(p, Math.min(X(s * -4), X(s * (w + 1))), Math.max(X(s * -4), X(s * (w + 1))), nb + low, 2.8, dark(c, 0.1), 11);
      p.cloth(d, over ? f : { ...f, c: dark(c, 0.16) }, { line: 0, angle: s * 20 });
      p.group({ clip: d }, () => { p.line(curve([[X(s * n * 0.94), nb - 1.6], [X(s * 2.4), nb + 7.6], [X(s * -5), nb + 15.4], [X(s * -4), nb + low]]), 1.5, '#8c2b3a'); if (s > 0) p.shade(poly([[X(w * 0.66), nb - 4], [X(w + 3), nb - 4], [X(w + 3), nb + low], [X(w * 0.7), nb + low]]), 0.24); else p.shine(curve([[X(-n - 3), nb], [X(-w * 0.6), nb + 3], [X(-w * 0.72), nb + 14], [X(-w * 0.6), nb + 14], [X(-w * 0.5), nb + 5]], true), 0.2); });
      p.line(d, 0.7); if (p.lod) p.line(curve([[X(s * (n + 1)), nb - 2.4], [X(s * (n * 0.9)), nb + 6], [X(s * 1.4), nb + 14.4]]) + curve([[X(s * (n + 4)), nb], [X(s * (n + 3.4)), nb + 8], [X(s * 5), nb + 17]]) + curve([[X(s * w * 0.72), nb + 3], [X(s * w * 0.66), nb + 10], [X(s * w * 0.5), nb + 17]]), 0.36, undefined, 0.5);
    };
    half(1, false); half(-1, true);
  };
  return { still: (p) => alone(p, 12, 25.4, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
})();

export const SCARVES: Props = {
  hbevening: loose({ c: '#f8f1df' }, '#f8f1df', (p, x, y) => { if (p.lod) { p.fill(box(x - 1.7, y - 1.9, 3.4, 3.8, 0.4), C.wine, { line: 0.35 }); p.line(poly([[x - 0.8, y + 1], [x - 0.8, y - 1], [x, y + 0.2], [x + 0.8, y - 1], [x + 0.8, y + 1]], false), 0.35, C.cream); } }),
  hbtartan: wool({ cloth: { c: '#a62a2a', weave: 'tartan', with: C.gold, size: 0.95 }, ends: '#a62a2a' }),
  hbhome: wool({ cloth: { c: C.cream, weave: 'knit', size: 0.9 }, ends: '#234f8f', hoops: ['#234f8f', '#234f8f', C.cream, C.cream] }),
  hbnine: wool({ cloth: { c: C.moss, weave: 'knit', size: 0.9 }, ends: C.orange, hoops: ['#c8702c', '#6d3a5c', '#d9aa3c', '#39706a', '#a8342c', '#e6cf9c', '#5a6e35'] }),
  hbbridle: square({ c: '#1f6f8b' }, '#f0c45a', false, bridle),
  hbbandana: square({ c: '#c1302b', weave: 'paisley', with: C.white, size: 0.72 }, C.white, true),
  hbboa: boa, hbfox: fox, hblei: garland, hbshawl: shawl,
};
