// What the coachbuilder has in his shed: wheels, wings, glass and chrome, and the two ways of putting them together. Cars face left, towards the light.
import { box, C, curve, dark, light, luma, n2, oval, type Pen, type Prop, type Pt } from '../../../props/kit';

/** A corner: where it is, and how round. */
export type R = [number, number, number?];
/** A shape with straight sides and rounded corners, which is what a car is. */
export function rp(p: R[], shut = true): string {
  const n = p.length, at = (i: number) => p[((i % n) + n) % n]; let d = '';
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = p[i], end = !shut && (i === 0 || i === n - 1);
    if (!r || end) { d += `${d ? 'L' : 'M'}${n2(x)} ${n2(y)}`; continue; }
    const to = ([a, b]: R) => { const l = Math.hypot(a - x, b - y) || 1, k = Math.min(r, l / 2) / l; return [n2(x + (a - x) * k), n2(y + (b - y) * k)]; }, a = to(at(i - 1)), b = to(at(i + 1));
    d += `${d ? 'L' : 'M'}${a[0]} ${a[1]}Q${n2(x)} ${n2(y)} ${b[0]} ${b[1]}`;
  }
  return d + (shut ? 'Z' : '');
}
/** Drawn small: thicker lines and less fuss. */
export function small(p: Pen, unit: number, fn: () => void) { const q = p as unknown as { unit: number; lod: number }, u = q.unit, l = q.lod; q.unit = unit; q.lod = Math.min(l, 1); fn(); q.unit = u; q.lod = l; }

export const CH = '#dfe4e2', TYRE = '#2b2628', PANE = '#8fb3b8', HIDE = '#a4442e';
export const ground = (p: Pen, x0: number, x1: number, y: number) => { p.fill(oval((x0 + x1) / 2 + 2, y, (x1 - x0) / 2 + 1, 2.9), '#2a1a20', { line: 0, o: 0.3 }); p.fill(oval((x0 + x1) / 2 + 1, y - 0.3, (x1 - x0) / 2 - 5, 1.5), '#2a1a20', { line: 0, o: 0.45 }); };
/** A strip of chrome: dark under, bright on top. */
export function chrome(p: Pen, pts: R[] | string, w = 1.1, c: string = CH) { const d = typeof pts === 'string' ? pts : rp(pts, false); p.line(d, w + 0.9); p.line(d, w, c); if (p.lod === 2 && w > 1) p.group({ t: 'translate(0 -0.25)' }, () => p.line(d, w * 0.35, '#ffffff')); }

export type Rim = 'wood' | 'wire' | 'disc' | 'cap' | 'steel' | 'mag' | 'alloy' | 'moon';
export interface Wheel { rim?: Rim; c?: string; white?: boolean | 'thin'; t?: number; knob?: string }
export function wheel(p: Pen, x: number, y: number, r: number, o: Wheel = {}) {
  const t = o.t ?? 0.3, rim = r * (1 - t), k = o.rim ?? 'cap', c = o.c ?? CH; p.dot(x, y, r, TYRE, 1);
  if (o.white === true) p.dot(x, y, r * 0.9, C.white); else if (o.white) { p.dot(x, y, r * 0.84, C.white); p.dot(x, y, r * 0.77, TYRE); }
  if (o.white === true) p.line(oval(x, y, rim + 0.15, rim + 0.15), 0.5);
  const spokes = (n: number, w: number, col: string, a0 = 0, from = 0.12, to = 0.95) => { let d = ''; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a); d += `M${n2(x + q * rim * from)} ${n2(y + s * rim * from)}L${n2(x + q * rim * to)} ${n2(y + s * rim * to)}`; } p.line(d, w, col); };
  if (k === 'wood') { p.dot(x, y, rim, dark(c, 0.72)); spokes(p.lod ? 10 : 6, r * 0.13, c); p.line(oval(x, y, rim - 0.3, rim - 0.3), r * 0.1, c); p.dot(x, y, r * 0.2, o.knob ?? C.brass, 0.5); }
  else if (k === 'wire') { p.dot(x, y, rim, dark(c, 0.68)); if (p.lod) { spokes(p.lod === 2 ? 18 : 10, 0.3, c, 0.1); } else spokes(6, 0.8, c); p.line(oval(x, y, rim - 0.3, rim - 0.3), r * 0.1, c); p.dot(x, y, r * 0.2, o.knob ?? CH, 0.5); }
  else if (k === 'disc') { p.dot(x, y, rim, c); p.shade(`M${n2(x + rim * 0.7)} ${n2(y - rim * 0.7)}A${n2(rim)} ${n2(rim)} 0 0 1 ${n2(x - rim * 0.7)} ${n2(y + rim * 0.7)}Q${n2(x + rim * 0.5)} ${n2(y + rim * 0.5)} ${n2(x + rim * 0.7)} ${n2(y - rim * 0.7)}Z`); p.dot(x, y, r * 0.34, o.knob ?? CH, 0.6); }
  else if (k === 'cap') { p.dot(x, y, rim, '#9aa5a8'); p.fill(`M${n2(x - rim)} ${n2(y)}A${n2(rim)} ${n2(rim)} 0 0 1 ${n2(x + rim * 0.5)} ${n2(y - rim * 0.86)}Q${n2(x - rim * 0.2)} ${n2(y - rim * 0.1)} ${n2(x - rim)} ${n2(y)}Z`, '#f4f4ec', { line: 0 }); p.dot(x, y, r * 0.3, c, 0.5); p.shine(oval(x - r * 0.1, y - r * 0.1, r * 0.1, r * 0.1), 0.9); }
  else if (k === 'steel') { p.dot(x, y, rim, c); if (p.lod) for (let i = 0; i < 6; i++) p.dot(x + Math.cos(i * 1.047) * rim * 0.68, y + Math.sin(i * 1.047) * rim * 0.68, r * 0.09, TYRE); p.dot(x, y, r * 0.24, o.knob ?? dark(c, 0.25), 0.5); }
  else if (k === 'mag') { p.dot(x, y, rim, '#39323a'); spokes(5, r * 0.24, c, -Math.PI / 2, 0.1, 0.86); p.line(oval(x, y, rim - 0.2, rim - 0.2), r * 0.09, c); p.dot(x, y, r * 0.17, o.knob ?? '#6d7376', 0.4); }
  else if (k === 'alloy') { p.dot(x, y, rim, '#39323a'); spokes(p.lod ? 10 : 5, r * 0.11, c, -Math.PI / 2, 0.1, 0.95); p.dot(x, y, r * 0.15, o.knob ?? '#6d7376', 0.4); }
  else { p.dot(x, y, rim, CH, 0.6); p.shade(`M${n2(x + rim * 0.7)} ${n2(y - rim * 0.7)}A${n2(rim)} ${n2(rim)} 0 0 1 ${n2(x - rim * 0.7)} ${n2(y + rim * 0.7)}Q${n2(x + rim * 0.5)} ${n2(y + rim * 0.5)} ${n2(x + rim * 0.7)} ${n2(y - rim * 0.7)}Z`, 0.3); p.shine(oval(x - rim * 0.35, y - rim * 0.35, rim * 0.3, rim * 0.2), 0.95); }
}
/** A painted panel with the light along its top edge and the shadow along its bottom one. */
export function panel(p: Pen, d: string, c: string, o: { in?: () => void; low?: number; line?: number } = {}) {
  p.fill(d, c, { line: 0 });
  p.group({ clip: d }, () => { if (o.low !== undefined) p.shade(box(-5, o.low, 115, 60), 0.2); o.in?.(); p.group({ t: 'translate(0.9 1.5)' }, () => p.line(d, 1, light(c, luma(c) > 0.7 ? 0.8 : 0.5), 0.75)); p.group({ t: 'translate(-0.8 -0.6)' }, () => p.line(d, 1.2, dark(c, 0.5), 0.4)); });
  p.line(d, o.line ?? 1);
}
export function pane(p: Pen, pts: R[], c = PANE, rimc?: string) {
  const d = rp(pts); p.fill(d, c, { line: 0 }); const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x = Math.min(...xs), w = Math.max(...xs) - x, y = Math.min(...ys), h = Math.max(...ys) - y;
  if (p.lod) p.group({ clip: d }, () => { p.shade(box(x, y + h * 0.68, w, h), 0.2); p.shine(`M${n2(x + w * 0.28)} ${n2(y)}h${n2(Math.min(5, w * 0.3))}L${n2(x + w * 0.1)} ${n2(y + h)}h${n2(-Math.min(5, w * 0.3))}Z`, 0.55); });
  if (rimc) { p.line(d, 1.5); p.line(d, 0.8, rimc); } else p.line(d, 0.7);
}
export const lamp = (p: Pen, x: number, y: number, rx = 1.6, ry = 2.4, c: string = C.cream) => { p.fill(oval(x, y, rx + 0.7, ry + 0.7), CH, { line: 0.6 }); p.fill(oval(x - 0.2, y, rx, ry), c, { line: 0 }); };
/** A big lamp on a stalk, seen from the side. */
export const drum = (p: Pen, x: number, y: number, r: number, c: string = CH) => { p.fill(`M${n2(x)} ${n2(y - r)}Q${n2(x + r * 1.9)} ${n2(y - r * 0.8)} ${n2(x + r * 1.9)} ${n2(y)}Q${n2(x + r * 1.9)} ${n2(y + r * 0.8)} ${n2(x)} ${n2(y + r)}Z`, c, { line: 0.8 }); p.shade(`M${n2(x)} ${n2(y + r)}Q${n2(x + r * 1.9)} ${n2(y + r * 0.8)} ${n2(x + r * 1.9)} ${n2(y)}L${n2(x)} ${n2(y + r * 0.2)}Z`, 0.3); p.fill(oval(x, y, r * 0.32, r), '#ffedb0', { line: 0.7 }); };
export const handle = (p: Pen, x: number, y: number, w = 3) => { if (p.lod) chrome(p, [[x, y], [x + w, y]], 0.7); };
export const seam = (p: Pen, d: string, c: string) => { if (p.lod) p.line(d, 0.5, dark(c, 0.62)); };
export const wood = (p: Pen, x: number, y: number, w: number, h: number, c: string) => { for (let i = 1; i < 5; i++) p.line(`M${n2(x)} ${n2(y + (h * i) / 5)}q${n2(w / 4)} ${i % 2 ? 0.8 : -0.8} ${n2(w / 2)} 0t${n2(w / 2)} 0`, 0.35, dark(c, 0.35), 0.8); };
/** Somebody's seat back, over the side of an open car. */
export const seat = (p: Pen, x: number, y: number, w: number, h: number, c = HIDE) => { const d = rp([[x, y + h], [x + 1, y, 2], [x + w, y, 2.4], [x + w + 1.2, y + h]]); p.fill(d, c, { line: 0.8 }); if (p.lod) { let q = ''; for (let i = 1; i < w / 1.8; i++) q += `M${n2(x + 0.6 + i * 1.8)} ${n2(y + 1)}v${n2(h)}`; p.line(q, 0.35, dark(c, 0.45)); } p.shine(rp([[x + 1.4, y + 2], [x + 1.8, y + 0.8, 1], [x + w - 1, y + 0.8], [x + w - 1, y + 2]]), 0.35); };
export const helm = (p: Pen, x: number, y: number, r = 4, c: string = C.ink) => { p.line(`M${n2(x - r * 0.5)} ${n2(y - r)}L${n2(x + r * 0.5)} ${n2(y + r * 0.7)}`, 1.1, c); p.line(`M${n2(x)} ${n2(y)}L${n2(x - r)} ${n2(y + r)}`, 0.7, c); };

/** A wing over a wheel. `h`: how far it stands off the tyre. `f`: how far forward of the wheel it starts. Then it runs back to `to`. */
export function wing(p: Pen, x: number, y: number, r: number, c: string, o: { h?: number; f?: number; drop?: number; to: Pt; t?: number; bulge?: number }) {
  const h = o.h ?? 1.4, f = o.f ?? 1.6, R0 = r + 0.9, drop = o.drop ?? -1, k = o.bulge ?? 0, t = o.t ?? 1.8, [bx, by] = o.to;
  const outer: Pt[] = [[x - R0 - f, y + drop], [x - R0 * 0.86 - f * 0.7, y - R0 * 0.6 - h * 0.3], [x - R0 * 0.15, y - R0 - h], [x + R0 * 0.72, y - R0 * 0.72 - h * 0.9 - k], [x + (bx - x) * 0.62, by + (y - R0 - by) * 0.3 - k], [bx, by]], inner: Pt[] = [[x + R0, Math.min(by + t, y + 3)], [x + R0 * 0.86, y - R0 * 0.5], [x, y - R0], [x - R0 * 0.86, y - R0 * 0.5], [x - R0, y + drop]];
  const d = `${curve(outer)}L${n2(bx)} ${n2(by + t)}L${curve(inner).slice(1)}Z`; panel(p, d, c, { line: 0.9 });
}

/** A car with its wings separate from the rest of it: before the war. */
export interface Old { c: string; cw?: string; g?: number; w: Pt; r: number; bonnet: R[]; cabin: R[]; roof?: { c: string; d: R[] }; panes?: R[][]; rim?: Wheel; wf?: Partial<Parameters<typeof wing>[5]>; wr?: Partial<Parameters<typeof wing>[5]>; board?: number; lamp?: [number, number, number, string?]; louvre?: [number, number, number, number, number]; seams?: string; pin?: string; grille?: R[]; pre?: (p: Pen) => void; mid?: (p: Pen) => void; post?: (p: Pen) => void; paneC?: string; bumper?: [number, number]; spare?: [number, number]; tail?: number }
export function old(p: Pen, s: Old) {
  const g = s.g ?? 74, y = g - s.r, cw = s.cw ?? C.coal, by = s.board ?? g - 5.5, [f, b] = s.w; ground(p, f - s.r - 3, (s.tail ?? b + s.r) + 2, g); s.pre?.(p);
  p.fill(box(f - 1, by - 4, b - f + 4, 4.4), '#2b2427', { line: 0.6 });
  if (s.spare) wheel(p, s.spare[0], s.spare[1], s.r * 0.95, s.rim);
  const cab = rp(s.cabin); panel(p, cab, s.c, { low: by - 7, in: () => { if (s.roof) { p.fill(rp(s.roof.d), s.roof.c, { line: 0.6 }); } } });
  for (const q of s.panes ?? []) pane(p, q, s.paneC);
  panel(p, rp(s.bonnet), s.c, { low: by - 7 });
  if (s.grille) { p.fill(rp(s.grille), CH, { line: 0.8 }); }
  if (s.louvre && p.lod) { const [x0, x1, n, y0, y1] = s.louvre; let d = ''; for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1); d += `M${n2(x)} ${n2(y0)}L${n2(x + 0.8)} ${n2(y1)}`; } p.line(d, 0.6, dark(s.c, 0.6)); }
  if (s.seams) seam(p, s.seams, s.c); if (s.pin && p.lod) { const q = s.bonnet, a = q[0][1]; p.line(`M${n2(q[0][0] + 1)} ${n2(a + 3.2)}L${n2(s.cabin[0][0])} ${n2(s.bonnet[1][1] + 3.2)}`, 0.6, s.pin); p.group({ clip: cab }, () => p.line(`M${n2(s.cabin[0][0])} ${n2(s.bonnet[1][1] + 3.2)}H100`, 0.6, s.pin)); }
  s.mid?.(p);
  p.dot(f, y, s.r + 1, '#1f191c'); p.dot(b, y, s.r + 1, '#1f191c'); wheel(p, f, y, s.r, s.rim); wheel(p, b, y, s.r, s.rim);
  p.fill(rp([[f + s.r * 0.6, by, 0], [b - s.r * 0.5, by], [b - s.r * 0.5, by + 2], [f + s.r * 0.6, by + 2]]), cw, { line: 0.8 }); if (p.lod) p.line(`M${n2(f + s.r + 3)} ${n2(by + 0.5)}H${n2(b - s.r - 2)}`, 0.5, CH);
  wing(p, b, y, s.r, cw, { to: [b + s.r + 2.5, y + 3], ...s.wr }); wing(p, f, y, s.r, cw, { to: [f + s.r + 7, by], ...s.wf });
  if (s.lamp) drum(p, ...s.lamp); if (s.bumper) { p.line(`M${n2(s.bumper[0] + 1)} ${n2(s.bumper[1])}h6`, 1); chrome(p, [[s.bumper[0], s.bumper[1] - 2.4], [s.bumper[0], s.bumper[1] + 2.4]], 1.5); }
  s.post?.(p);
}

/** A car all in one piece: since the war. `body` is everything below the windows and `top` everything above. */
export interface New { c: string; g?: number; w: Pt; r: number; body: R[]; top?: R[]; topC?: string; panes?: R[][]; paneC?: string; paneRim?: string; rim?: Wheel; two?: { c: string; d: R[]; trim?: string }; low?: number; seams?: string; handles?: Pt[]; strips?: [R[], number?, string?][]; arch?: number; spat?: boolean; lampAt?: [number, number, number?, number?, string?]; tail?: [number, number, number, number, string?]; bump?: [R[], R[]?]; bumpW?: number; bumpC?: string; sill?: number; pre?: (p: Pen) => void; mid?: (p: Pen) => void; post?: (p: Pen) => void; flare?: boolean; archC?: string }
export function car(p: Pen, s: New) {
  const g = s.g ?? 70, y = g - s.r, [f, b] = s.w, xs = s.body.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), sill = s.sill ?? Math.max(...s.body.map((q) => q[1])); ground(p, x0, x1, g); s.pre?.(p);
  p.fill(box(f, sill - 3, b - f, 4.6), '#2b2427', { line: 0 });
  if (s.top) panel(p, rp(s.top), s.topC ?? s.c); for (const q of s.panes ?? []) pane(p, q, s.paneC, s.paneRim);
  if (s.spat) wheel(p, b, y, s.r, s.rim);
  const ar = s.r + (s.arch ?? 1.3), d = rp(s.body);
  panel(p, d, s.c, { low: s.low ?? sill - 7, in: () => { if (s.two) { p.fill(rp(s.two.d), s.two.c, { line: 0 }); if (s.two.trim !== 'none') p.line(rp(s.two.d), 0.8, s.two.trim ?? CH); } for (const x of s.spat ? [f] : [f, b]) { p.dot(x, y, ar, '#1f191c'); if (s.flare !== false) p.line(oval(x, y, ar + 0.5, ar + 0.5), 0.8, s.archC ?? dark(s.c, 0.45)); } } });
  if (!s.spat) wheel(p, b, y, s.r, s.rim); wheel(p, f, y, s.r, s.rim);
  if (s.seams) seam(p, s.seams, s.c); s.mid?.(p);
  for (const [q, w, c] of s.strips ?? []) { if (c) p.line(rp(q, false), w ?? 1, c); else chrome(p, q, w ?? 0.8); }
  for (const [x, hy] of s.handles ?? []) handle(p, x, hy);
  if (s.lampAt) lamp(p, s.lampAt[0], s.lampAt[1], s.lampAt[2], s.lampAt[3], s.lampAt[4]); if (s.tail) p.fill(box(s.tail[0], s.tail[1], s.tail[2], s.tail[3], Math.min(0.8, s.tail[2] / 2.2)), s.tail[4] ?? C.red, { line: 0.6 });
  for (const q of s.bump ?? []) if (q) { if (s.bumpC) { p.line(rp(q, false), (s.bumpW ?? 2.2) + 0.9); p.line(rp(q, false), s.bumpW ?? 2.2, s.bumpC); } else chrome(p, q, s.bumpW ?? 2); }
  s.post?.(p);
}

// ---------------------------------------------------------------- seen from a room

/** Parked outside: the window behind the sitter, with the thing in the street under it. */
function outside(p: Pen, still: (p: Pen) => void, at: 'street' | 'water' | 'air') {
  const x = 72.4, y = 14.5, w = 23, h = 30, glass = box(x, y, w, h), base = y + h - 4.5;
  p.fill(box(x - 2, y - 2, w + 4, h + 4), C.cream, { line: 0.8 });
  p.group({ clip: glass }, () => {
    p.fill(glass, '#a9cbd0', { line: 0 }); p.fill(box(x, y + 7, w, 12), '#f0d9a6', { line: 0 }); p.shine(oval(x + 5, y + 6, 5, 1.3), 0.7);
    if (at === 'street') {
      const bl: [number, number, number, string][] = [[0, 7, 6.4, '#b8674d'], [6.4, 4, 5.6, '#8c7a86'], [12, 9, 6, '#c99a62'], [18, 5.5, 6, '#7d8b84']];
      for (const [bx, by, bw, c] of bl) { p.fill(box(x + bx, y + by, bw, 24), c, { line: 0.25 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) p.fill(box(x + bx + 1 + j * (bw / 2.1), y + by + 1.6 + i * 3.4, 1.3, 1.9), (i * 3 + j + bx) % 4 < 1.5 ? '#ffe3a0' : '#4d4250', { line: 0 }); }
      p.fill(box(x, base - 3.4, w, 9), '#a39a92', { line: 0.25 }); p.fill(box(x, base - 2.2, w, 9), '#6f6a70', { line: 0 });
    } else if (at === 'water') { p.fill(box(x, base - 8, w, 20), '#4c8c9c', { line: 0.25 }); p.fill(curve([[x, base - 8], [x + 6, base - 10.5], [x + 13, base - 9], [x + 24, base - 11]]) + `V${base - 7.8}H${x}Z`, '#6d8a78', { line: 0.25 }); for (let i = 0; i < 5; i++) p.line(`M${x + ((i * 7.3) % 20)} ${base - 5 + i * 1.9}h4`, 0.3, '#cfe3e0'); }
    small(p, 2.4, () => p.group({ t: at === 'air' ? `translate(${x + 0.3} ${y + 4}) scale(.18)` : `translate(${x + 0.2} ${base - 12.2}) scale(.18)` }, () => still(p)));
    if (at === 'water') p.fill(box(x, base + 2.4, w, 6), '#3d7686', { line: 0 });
    p.shine(`M${x + 15} ${y}h4L${x + 7} ${y + h}h-4Z`, 0.13);
  });
  p.line(glass, 0.7); p.fill(box(x, y + 11.2, w, 1), C.cream, { line: 0.4 });
  p.fill(box(x - 3.2, y + h + 1.4, w + 8, 2.4), light('#d9c9a4', 0.2), { line: 0.7 });
  const cloth = (d: string) => { p.fill(d, '#9c4a3c', { line: 0.7 }); p.shade(d, 0.06); };
  cloth(`M${x - 4.4} ${y - 2.6}h6Q${x + 2} ${y + 13} ${x - 1.6} ${y + 20}Q${x - 0.4} ${y + 27} ${x - 1} ${y + h + 2}h-3.4Z`); p.line(`M${x - 2.4} ${y - 1}Q${x - 2} ${y + 12} ${x - 2.8} ${y + 19}M${x - 0.4} ${y - 1}Q${x} ${y + 11} ${x - 1.8} ${y + 19}`, 0.35, '#6d2a24'); p.fill(box(x - 4.4, y + 19.4, 3, 1.3), C.gold, { line: 0.4 });
  p.fill(box(x - 5.4, y - 4, w + 9, 2.2), C.brass, { line: 0.6 });
}
/** `up`: how far to lift it, so that it sits in the middle of the shop window. */
export const drives = (draw: (p: Pen) => void, at: 'street' | 'water' | 'air' = 'street', up = 0): Prop => { const still = (p: Pen) => p.group({ t: `translate(2.6 ${2 - up}) scale(.95)` }, () => draw(p)); return { still, on: { room: (p) => outside(p, draw, at) } }; };
