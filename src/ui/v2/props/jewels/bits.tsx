// What a jeweller has on the bench: metals, stones cut in facets, dials, chains.
import { box, C, curve, dark, light, n2, oval, poly, type Pen, type Pt } from '../../../props/kit';

export const METAL = { gold: '#dba63a', rose: '#d08a5e', silver: '#c4cbd0', steel: '#94a1a9', white: '#dfe6e8', black: '#34303a', brass: '#b5832c', nickel: '#b3b1a4' };
export const at = (x: number, y: number, r: number, deg: number, ry = r): Pt => { const a = (deg * Math.PI) / 180; return [x + Math.sin(a) * r, y - Math.cos(a) * ry]; };
export const ngon = (n: number, r: number, turn = 0, ry = r, x = 0, y = 0): Pt[] => Array.from({ length: n }, (_, i) => at(x, y, r, turn + (i * 360) / n, ry));
/** A circle with a hole in it (the hole is wound the other way, so it's really empty). */
export const annulus = (x: number, y: number, rx: number, ry: number, ix: number, iy: number, dy = 0) => `${oval(x, y, rx, ry)}M${n2(x - ix)} ${n2(y + dy)}a${n2(ix)} ${n2(iy)} 0 1 1 ${n2(ix * 2)} 0a${n2(ix)} ${n2(iy)} 0 1 1 ${n2(-ix * 2)} 0Z`;
/** The part of a circle that the light doesn't get to: a slice down the lower right. `k`: how thick. */
export const slice = (x: number, y: number, r: number, k = 0.3, turn = 125) => { const a = at(x, y, r, turn - 90), z = at(x, y, r, turn + 90), R = r * (1 + 0.9 * (1 - k)); return `M${n2(a[0])} ${n2(a[1])}A${n2(r)} ${n2(r)} 0 0 1 ${n2(z[0])} ${n2(z[1])}A${n2(R)} ${n2(R)} 0 0 0 ${n2(a[0])} ${n2(a[1])}Z`; };
/** A short bright arc on the side the light comes from. */
export const glint = (p: Pen, x: number, y: number, r: number, w: number, from = -75, to = -20, o = 0.75, c = '#fffaf0') => { const a = at(x, y, r, from), z = at(x, y, r, to); p.line(`M${n2(a[0])} ${n2(a[1])}A${n2(r)} ${n2(r)} 0 0 1 ${n2(z[0])} ${n2(z[1])}`, w, c, o); };

const clampT = (t: number) => Math.max(-1, Math.min(1, t));
const tone = (c: string, t: number) => (t > 0 ? light(c, t) : dark(c, -t));
/** A cut stone: an outline, a smaller flat top, and a facet from each side of the one to the other, each as bright as the way it faces. `fire`: how much the facets disagree. */
export function cut(p: Pen, q: Pt[], c: string, x: { table?: number; fire?: number; line?: number; rows?: 1 | 2 } = {}) {
  const t = x.table ?? 0.56, n = q.length, cx = q.reduce((a, v) => a + v[0], 0) / n, cy = q.reduce((a, v) => a + v[1], 0) / n, fire = x.fire ?? 0.22, R = Math.max(...q.map(([u, v]) => Math.hypot(u - cx, v - cy)));
  const ring = (k: number): Pt[] => q.map(([u, v]) => [cx + (u - cx) * k, cy + (v - cy) * k]); const mid = ring((1 + t) / 2), top = ring(t), fine = p.lod === 2;
  p.fill(poly(q), c, { line: 0 });
  const band = (a: Pt[], b: Pt[], k: number) => a.forEach((u, i) => { const v = a[(i + 1) % n], w = b[(i + 1) % n], z = b[i], mx = (u[0] + v[0]) / 2 - cx, my = (u[1] + v[1]) / 2 - cy, L = Math.hypot(mx, my) || 1, l = (-mx * 0.62 - my * 0.78) / L; p.fill(poly([u, v, w, z]), tone(c, clampT(l * 0.5 + ((i + k) % 2 ? fire : -fire))), { line: 0 }); });
  if (p.lod) { if (x.rows === 2) { band(q, mid, 0); band(mid, top, 1); } else band(q, top, 0); }
  p.fill(poly(top), light(c, 0.24), { line: 0 }); p.shine(poly([top[0], ...top.slice(Math.ceil(n / 2)), [cx, cy]].map(([u, v]): Pt => [u, v])), 0.42);
  if (fine) { const lw = R * 0.02, lc = dark(c, 0.45); p.line(poly(top), lw, lc, 0.6); q.forEach((u, i) => p.line(poly([u, top[i]], false), lw, lc, 0.45)); }
  p.line(poly(q), x.line ?? 1);
}
export const DIAMOND = '#cfe4ea';
/** The usual outlines. */
export const CUT = {
  round: (r: number, x = 0, y = 0) => ngon(12, r, 15, r, x, y),
  oval: (rx: number, ry: number, x = 0, y = 0) => ngon(14, rx, 360 / 28, ry, x, y),
  step: (w: number, h: number, k = 0.28, x = 0, y = 0): Pt[] => { const c = Math.min(w, h) * k; return ([[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]] as Pt[]).map(([u, v]) => [u + x, v + y]); },
  pear: (r: number, x = 0, y = 0): Pt[] => [[0, -1.5], [0.42, -0.85], [0.82, -0.25], [1, 0.3], [0.8, 0.8], [0.3, 1.05], [-0.3, 1.05], [-0.8, 0.8], [-1, 0.3], [-0.82, -0.25], [-0.42, -0.85]].map(([u, v]) => [x + u * r, y + v * r]),
  heart: (r: number, x = 0, y = 0): Pt[] => [[0, -0.5], [0.35, -0.9], [0.8, -0.85], [1.05, -0.4], [0.9, 0.15], [0.45, 0.7], [0, 1.1], [-0.45, 0.7], [-0.9, 0.15], [-1.05, -0.4], [-0.8, -0.85], [-0.35, -0.9]].map(([u, v]) => [x + u * r, y + v * r]),
};
/** A stone that isn't cut: a smooth dome, with a window of light in it. */
export function dome(p: Pen, rx: number, ry: number, c: string, x = 0, y = 0, line = 1) {
  p.fill(oval(x, y, rx, ry), c, { line: 0 }); p.group({ clip: oval(x, y, rx, ry) }, () => { p.fill(`M${n2(x - rx * 2)} ${n2(y - ry * 2)}H${n2(x + rx * 2)}V${n2(y + ry * 2)}H${n2(x - rx * 2)}Z${oval(x - rx * 0.24, y - ry * 0.2, rx * 0.98, ry * 0.98)}`, dark(c, 0.36), { line: 0 }); p.fill(oval(x - rx * 0.24, y - ry * 0.2, rx * 0.98, ry * 0.98), c, { line: 0 }); });
  p.shine(oval(x - rx * 0.36, y - ry * 0.42, rx * 0.3, ry * 0.2), 0.85); if (p.lod) p.shine(curve([[x + rx * 0.1, y + ry * 0.74], [x + rx * 0.55, y + ry * 0.5], [x + rx * 0.74, y + ry * 0.1], [x + rx * 0.5, y + ry * 0.38]], true), 0.3);
  p.line(oval(x, y, rx, ry), line);
}
/** Little diamonds in a row along some points. */
export function melee(p: Pen, q: Pt[], r: number, c = DIAMOND, line = 0.5) { for (const [x, y] of q) { p.dot(x, y, r, c, line); if (p.lod) { p.shade(slice(x, y, r * 0.95, 0.4), 0.3); p.dot(x - r * 0.28, y - r * 0.3, r * 0.36, '#ffffff'); } } }
/** Claws that hold a stone. */
export const claws = (p: Pen, q: Pt[], r: number, m: string) => { for (const [x, y] of q) { p.dot(x, y, r, m, 0.6); p.dot(x - r * 0.3, y - r * 0.3, r * 0.3, light(m, 0.7)); } };
/** A chain along a line of points. */
export function links(p: Pen, q: Pt[], r: number, m: string, gap = 1.45) {
  let left = 0, k = 0; p.line(curve(q), r * 0.5, dark(m, 0.5));
  const c: Pt[] = []; for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], d = q[i + 1], e = q[Math.min(q.length - 1, i + 2)]; for (let j = 0; j < 10; j++) { const t = j / 10, u = (v: 0 | 1) => 0.5 * (2 * b[v] + (d[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * d[v] - e[v]) * t * t + (3 * b[v] - a[v] - 3 * d[v] + e[v]) * t * t * t); c.push([u(0), u(1)]); } }
  c.push(q[q.length - 1]);
  for (let i = 0; i < c.length - 1; i++) { const [x, y] = c[i], [u, v] = c[i + 1], L = Math.hypot(u - x, v - y); if (!L) continue; while (left <= L) { const t = left / L, X = x + (u - x) * t, Y = y + (v - y) * t, a = (Math.atan2(v - y, u - x) * 180) / Math.PI; p.group({ t: `translate(${n2(X)} ${n2(Y)}) rotate(${n2(a)})` }, () => { if (k++ % 2) p.line(`M${n2(-r * 0.9)} 0H${n2(r * 0.9)}`, r * 0.7, m); else { p.fill(oval(0, 0, r, r * 0.72), m, { line: r * 0.28 }); p.fill(oval(0, 0, r * 0.42, r * 0.22), dark(m, 0.6), { line: 0 }); } }); left += r * gap; } left -= L; }
}

// ---------------------------------------------------------------- dials

export interface Dial {
  face?: string; ink?: string; /** Numbers. */ num?: 'arab' | 'roman' | 'bars' | 'dots' | 'gems' | 'none' | 'quarters' | 'lume';
  hands?: 'leaf' | 'baton' | 'sword' | 'spade' | 'none'; hand?: string; lume?: string; time?: [number, number]; rail?: boolean; /** The long thin one, and where it is. */ sec?: [string, number];
  /** Small dials in the big one: where (an hour), how big, what colour. */ subs?: [number, number, string][]; /** A square one: half its width and height instead of a radius. */ sq?: [number, number]; size?: number;
}
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
export function marks(p: Pen, x: number, y: number, r: number, d: Dial) {
  const ink = d.ink ?? C.ink, lod = p.lod, pos = (deg: number, k: number): Pt => { if (!d.sq) return at(x, y, r * k, deg); const a = (deg * Math.PI) / 180, s = Math.sin(a), c = -Math.cos(a), m = Math.max(Math.abs(s), Math.abs(c)), [w, h] = d.sq, e = r * (1 - k); return [x + (s / m) * (w - e), y + (c / m) * (h - e)]; };
  if (d.rail && lod === 2) { for (let i = 0; i < 60; i++) { const a = pos(i * 6, 0.97), b = pos(i * 6, i % 5 ? 0.92 : 0.89); p.line(poly([a, b], false), r * (i % 5 ? 0.012 : 0.026), ink); } }
  const num = lod === 0 && (d.num === 'arab' || d.num === 'roman' || d.num === 'lume') ? 'bars' : d.num ?? 'arab', k = d.rail && lod === 2 ? 0.74 : 0.79, fs = r * (d.size ?? (num === 'roman' ? 0.23 : 0.28)), skip = (h: number) => (d.subs ?? []).some(([at0, big]) => at0 === h && big > 0.19);
  for (let h = 0; h < 12; h++) {
    if (skip(h) && num !== 'dots') continue; const a = pos(h * 30, k);
    if (num === 'none' || (num === 'quarters' && h % 3)) { if (num === 'quarters') p.line(poly([pos(h * 30, 0.9), pos(h * 30, 0.76)], false), r * 0.035, ink); continue; }
    if (num === 'bars') p.line(poly([pos(h * 30, 0.92), pos(h * 30, h % 3 ? 0.74 : 0.66)], false), r * (h % 3 ? 0.045 : 0.08), ink);
    else if (num === 'dots') p.dot(...pos(h * 30, 0.82), r * (h % 3 ? 0.065 : 0.095), ink, r * 0.02);
    else if (num === 'gems') { const g = pos(h * 30, 0.8); p.dot(g[0], g[1], r * (h % 3 ? 0.065 : 0.1), '#eaf6f8', r * 0.025); }
    else { const s = num === 'roman' ? ROMAN[h] : String(h || 12); p.text(a[0], a[1] + fs * 0.35, s, fs, d.num === 'lume' ? d.lume ?? '#b9e29a' : ink, { fontWeight: 700, ...(num === 'roman' ? { transform: `rotate(${h * 30} ${n2(a[0])} ${n2(a[1])})` } : {}) }); }
  }
  for (const [h, big, c] of d.subs ?? []) { const [u, v] = at(x, y, r * (1 - big - 0.13), h * 30), R = r * big; p.dot(u, v, R, c, r * 0.02); if (lod === 2) for (let i = 0; i < 12; i++) p.line(poly([at(u, v, R * 0.92, i * 30), at(u, v, R * 0.72, i * 30)], false), r * 0.014, ink, 0.8); p.line(poly([[u, v], at(u, v, R * 0.75, h * 70 + 40)], false), r * 0.03, d.hand ?? ink); }
}
export function pointers(p: Pen, x: number, y: number, r: number, d: Dial) {
  const [H, M] = d.time ?? [10, 9], c = d.hand ?? d.ink ?? C.ink, hs = d.hands ?? 'leaf'; if (hs === 'none') return;
  const one = (deg: number, L: number, w: number) => p.group({ t: `translate(${n2(x)} ${n2(y)}) rotate(${n2(deg)})` }, () => {
    const l = -L * r, b = w * r, o = { line: r * 0.018, edge: dark(c, 0.5) };
    if (hs === 'baton') p.fill(box(-b * 0.5, l, b, -l + r * 0.13), c, o); else if (hs === 'sword') p.fill(poly([[-b * 0.45, r * 0.1], [-b * 0.8, l * 0.72], [0, l], [b * 0.8, l * 0.72], [b * 0.45, r * 0.1]]), c, o);
    else if (hs === 'spade') { p.line(`M0 ${n2(r * 0.14)}V${n2(l)}`, r * 0.045, c); p.fill(curve([[0, l], [b * 1.3, l * 0.76], [0, l * 0.66], [-b * 1.3, l * 0.76]], true), c, { line: 0 }); }
    else p.fill(curve([[-b * 0.25, r * 0.12], [-b * 0.85, l * 0.45], [0, l], [b * 0.85, l * 0.45], [b * 0.25, r * 0.12]]) + 'Z', c, o);
    if (d.lume && p.lod && hs !== 'spade') p.fill(poly([[-b * 0.3, l * 0.35], [0, l * 0.85], [b * 0.3, l * 0.35]]), d.lume, { line: 0 });
  });
  one((H % 12) * 30 + M / 2, 0.5, 0.11); one(M * 6, 0.76, 0.085);
  if (d.sec && p.lod) { const a = at(x, y, r * 0.84, d.sec[1]), b = at(x, y, r * -0.2, d.sec[1]); p.line(poly([b, a], false), r * 0.028, d.sec[0]); }
  p.dot(x, y, r * 0.065, d.sec?.[0] ?? c, r * 0.015);
}
/** A round dial: the face, the marks, the hands, and a bit of light on the glass. */
export function dial(p: Pen, x: number, y: number, r: number, d: Dial) {
  p.dot(x, y, r, d.face ?? C.bone, r * 0.03); p.shade(slice(x, y, r, 0.12), 0.12); marks(p, x, y, r, d); pointers(p, x, y, r, d);
  if (p.lod) p.shine(slice(x, y, r * 0.96, 0.3, -52), 0.3);
}
