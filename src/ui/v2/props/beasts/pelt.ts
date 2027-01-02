// What every animal is drawn with: fur, feathers, a light from the upper left, a collar, and the hand of whoever is holding it.
import { box, C, curve, dark, light, n2, oval, type Body, type Pen, type Prop, type Pt } from '../../../props/kit';

/** Draws something made in its own coordinates somewhere else: its point (0, 0) goes to x, y. */
export const at = (p: Pen, x: number, y: number, s: number, fn: () => void, o: { rot?: number; flip?: boolean } = {}) =>
  p.group({ t: `translate(${n2(x)} ${n2(y)}) rotate(${o.rot ?? 0}) scale(${n2(o.flip ? -s : s)} ${n2(s)})` }, fn);
/** The shadow down the right of a shape: everything in it that an oval of light doesn't reach. */
export const lit = (p: Pen, d: string, x: number, y: number, rx: number, ry: number, o = 0.2) => p.group({ clip: d }, () => p.shade(box(-160, -160, 420, 420) + oval(x, y, rx, ry), o));
/** Points along a smooth shut curve. */
export function along(p: Pt[], per = 4, shut = true): Pt[] {
  const n = p.length, g = (i: number) => (shut ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), out: Pt[] = [];
  for (let i = 0; i < (shut ? n : n - 1); i++) for (let k = 0; k < per; k++) { const t = k / per, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  if (!shut) out.push(p[n - 1]); return out;
}
/** A shape with a shaggy edge: locks that lean the way the outline runs, `lean` of them to each stretch. */
export function shag(p: Pt[], amp: number, per = 3): string {
  const q = along(p, per), n = q.length, mx = q.reduce((s, a) => s + a[0], 0) / n, my = q.reduce((s, a) => s + a[1], 0) / n; let d = `M${n2(q[0][0])} ${n2(q[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let nx = dy / l, ny = -dx / l; if (nx * (a[0] - mx) + ny * (a[1] - my) < 0) { nx = -nx; ny = -ny; }
    // the locks hang: they lean down whichever way round the outline goes
    const k = amp * (0.75 + 0.5 * ((i * 7) % 5) / 4), down = dy >= 0 ? 1 : -1, tx = a[0] + dx * (0.5 + 0.45 * down) + nx * k, ty = a[1] + dy * (0.5 + 0.45 * down) + ny * k + amp * 0.25;
    d += `Q${n2(a[0] + dx * 0.3 + nx * k * 0.75)} ${n2(a[1] + dy * 0.3 + ny * k * 0.75)} ${n2(tx)} ${n2(ty)}Q${n2(b[0] - dx * 0.1 + nx * k * 0.2)} ${n2(b[1] - dy * 0.1 + ny * k * 0.2)} ${n2(b[0])} ${n2(b[1])}`;
  }
  return `${d}Z`;
}
/** The outline of something with fur on it or without. */
export const coat = (p: Pen, pts: Pt[], amp = 0) => (amp && p.lod ? shag(pts, amp) : curve(pts, true));
/** An eye: the colour round a pupil, a dark rim, a light in it. */
export function eye(p: Pen, x: number, y: number, r: number, c: string, o: { slit?: boolean; white?: boolean; lid?: number } = {}) {
  p.dot(x, y, r * 1.18, C.ink); if (p.lod) { p.dot(x, y, r * 0.92, c); if (o.slit) p.fill(oval(x, y, r * 0.3, r * 0.82), C.ink, { line: 0 }); else p.dot(x + 0.05 * r, y + 0.05 * r, r * 0.6, C.ink); }
  p.dot(x - r * 0.34, y - r * 0.38, r * 0.3, C.white);
}
/** A collar across a throat, with something hanging on it. */
export function collar(p: Pen, x: number, y: number, w: number, c: string, o: { h?: number; sag?: number; tag?: 'disc' | 'bell' | 'bone' | 'heart' | 'stones' | 'bow' | 'cask' | 'none'; tagC?: string } = {}) {
  const h = o.h ?? 4.2, s = o.sag ?? 4, g = o.tagC ?? C.gold, ty = y + s + h * 0.5;
  p.fill(`M${n2(x - w)} ${n2(y)}Q${n2(x)} ${n2(y + s * 2)} ${n2(x + w)} ${n2(y)}V${n2(y + h)}Q${n2(x)} ${n2(y + s * 2 + h)} ${n2(x - w)} ${n2(y + h)}Z`, c, { line: 1.1 });
  p.shine(`M${n2(x - w + 1)} ${n2(y + 1.1)}Q${n2(x - w * 0.5)} ${n2(y + s * 1.5 + 0.8)} ${n2(x)} ${n2(y + s + 1)}V${n2(y + s + 2)}Q${n2(x - w * 0.5)} ${n2(y + s * 1.5 + 1.8)} ${n2(x - w + 1)} ${n2(y + 2.2)}Z`, 0.4);
  if (o.tag === 'stones') { for (let i = -3; i <= 3; i++) { const t = (i / 3) * 0.86, yy = y + h / 2 + s * (1 - t * t); p.dot(x + t * w, yy, h * 0.3, C.white, 0.5); } p.dot(x, ty + h * 0.7, h * 0.6, g, 0.8); }
  else if (o.tag === 'bell') { p.dot(x, ty + h * 0.95, h * 0.85, g, 0.9); p.line(`M${n2(x - h * 0.75)} ${n2(ty + h * 1.0)}h${n2(h * 1.5)}M${n2(x)} ${n2(ty + h * 1.15)}v${n2(h * 0.5)}`, 0.8); p.shine(oval(x - h * 0.35, ty + h * 0.6, h * 0.22, h * 0.16), 0.8); }
  else if (o.tag === 'bow') { for (const k of [-1, 1]) p.fill(curve([[x, ty], [x + k * h * 1.3, ty - h * 1.15], [x + k * h * 2.1, ty - h * 0.2], [x + k * h * 1.5, ty + h * 1.1]], true), g, { line: 1 }); p.dot(x, ty, h * 0.55, dark(g, 0.2), 0.9); }
  else if (o.tag === 'heart') p.fill(`M${n2(x)} ${n2(ty + h * 2)}l${n2(-h)} ${n2(-h * 1.1)}q0 ${n2(-h)} ${n2(h)} ${n2(-h * 0.3)}q${n2(h)} ${n2(-h * 0.7)} ${n2(h)} ${n2(h * 0.3)}Z`, g, { line: 0.9 });
  else if (o.tag !== 'none') { p.dot(x, ty + h * 0.95, h * 0.72, g, 0.9); if (p.lod) p.shine(oval(x - h * 0.2, ty + h * 0.75, h * 0.26, h * 0.2), 0.7); }
}
/** Whoever's picture it is has hold of it: four fingers, from the right, across whatever is there. x, y is the tip of the first. */
export function fingers(p: Pen, b: Body, x: number, y: number, s = 1, rot = 0) {
  at(p, x, y, s, () => {
    p.fill(curve([[9, -3], [16, -1], [24, 6], [30, 18], [14, 18], [7, 10]], true), b.skin, { line: 0.8 });
    for (let i = 3; i >= 0; i--) { const d = `M${n2(11 + i * 0.4)} ${n2(i * 3.1)}Q${n2(5)} ${n2(-1 + i * 3.1)} ${n2([0, -1.6, -1, 1.2][i])} ${n2(1 + i * 3.25)}`; p.line(d, 4.4); p.line(d, 3.1, b.skin); p.line(`M${n2([0, -1.6, -1, 1.2][i] + 1.6)} ${n2(0.2 + i * 3.25)}l2.6 -.7`, 0.5, dark(b.skin, 0.3)); if (!b.male) p.dot([0, -1.6, -1, 1.2][i] - 0.1, 0.9 + i * 3.25, 1, C.red); }
    p.line('M12 -1.5Q17 1 20 8', 0.5, dark(b.skin, 0.35));
  }, { rot });
}
/** Most animals: one drawing, used by itself and at the lower left of a portrait. */
export const fur = { pale: (c: string) => light(c, 0.45), deep: (c: string) => dark(c, 0.4) };
/** For a prop with nothing but a picture of itself and a place in front. */
export const beast = (still: Prop['still'], front?: (p: Pen, b: Body) => void, room?: (p: Pen, b: Body) => void, back?: (p: Pen, b: Body) => void): Prop => ({ still, ...(front || room ? { on: { ...(back && { back }), ...(room && { room }), ...(front && { front }) } } : {}) });
