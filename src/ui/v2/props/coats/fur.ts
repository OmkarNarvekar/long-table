// Fur. Each animal has its own colour, its own length and its own way of lying, so that nobody could take a mink for a beaver.
import { dark, light } from '../../../props/kit';
import { dense, path, rnd, tuft, type Rack, type Shape } from './rack';

export type Fur = 'mink' | 'ranch' | 'fox' | 'silver' | 'raccoon' | 'leopard' | 'astrakhan' | 'grey' | 'chinchilla' | 'ermine' | 'sable' | 'beaver' | 'wool' | 'rabbit' | 'pinkfur' | 'buffalo' | 'coyote' | 'seal';
/** Its colour; how long the hair at the edge is, how far apart the tufts are, and whether they are curls. */
const HIDE: Record<Fur, { c: string; amp: number; step: number; curl?: boolean }> = {
  mink: { c: '#6a3f28', amp: 0.9, step: 1.9 }, ranch: { c: '#3a2620', amp: 0.9, step: 1.9 }, fox: { c: '#c2602c', amp: 3.2, step: 3.4 }, silver: { c: '#3a3a44', amp: 3.2, step: 3.4 },
  raccoon: { c: '#b39468', amp: 2, step: 2.7 }, leopard: { c: '#dfa64e', amp: 0.6, step: 1.7 }, astrakhan: { c: '#2b2a33', amp: 0.8, step: 2.2, curl: true }, grey: { c: '#8b8e98', amp: 0.8, step: 2.2, curl: true },
  chinchilla: { c: '#b9c0cb', amp: 1.5, step: 2.6, curl: true }, ermine: { c: '#f8f2e2', amp: 0.9, step: 2.2 }, sable: { c: '#4a2a1c', amp: 2, step: 2.5 }, beaver: { c: '#70452a', amp: 1.3, step: 2 },
  wool: { c: '#efdfb9', amp: 1, step: 2.6, curl: true }, rabbit: { c: '#f6eedd', amp: 1.8, step: 2.5 }, pinkfur: { c: '#e4699a', amp: 3.4, step: 2.9 }, buffalo: { c: '#4b3022', amp: 3, step: 3, curl: true },
  coyote: { c: '#c8a671', amp: 3.6, step: 2.7 }, seal: { c: '#272229', amp: 0.4, step: 2 },
};
export const hide = (f: Fur) => HIDE[f].c;
/** To one place: there's a great deal of hair, and nobody will miss the second. */
const n2 = (n: number) => Math.round(n * 10) / 10;
/** One lock of hair: a leaf that hangs from (x, y). */
const lock = (x: number, y: number, w: number, h: number, lean: number) => `M${n2(x - w / 2)} ${n2(y)}Q${n2(x - w * 0.5 + lean * 0.3)} ${n2(y + h * 0.6)} ${n2(x + lean)} ${n2(y + h)}Q${n2(x + w * 0.6 + lean * 0.5)} ${n2(y + h * 0.5)} ${n2(x + w / 2)} ${n2(y)}Z`;

export function hairs(r: Rack, s: Shape, f: Fur, line = 0.9) {
  const h = HIDE[f], p = r.p, big = r.lod === 2, d = r.lod ? tuft(s, h.amp, h.step * (big ? 1 : r.still ? 2 : 1.4), h.curl) : path(s), q = dense(s);
  const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), E = r.still ? 999 : 43, x0 = Math.max(-E, Math.min(...xs) - 3), x1 = Math.min(E, Math.max(...xs) + 3), y0 = Math.min(...ys) - 3, y1 = Math.min(r.still ? 999 : 17, Math.max(...ys) + 3); // nothing that is off the edge of the picture
  p.fill(d, h.c, { line: 0 });
  r.clip(d, () => coatOf(r, f, h.c, x0, y0, x1, y1));
  if (line) p.line(d, r.L(line * 0.85), dark(h.c, 0.72));
}
/** Marks on a grid, a little out of step with each other. */
function sow(x0: number, y0: number, x1: number, y1: number, dx: number, dy: number, fn: (x: number, y: number, i: number, row: number) => void, loose = 0.5) {
  let row = Math.floor(y0 / dy); for (let y = row * dy; y < y1; y += dy, row++) { let k = Math.floor(x0 / dx); for (let x = k * dx + (row & 1 ? dx / 2 : 0); x < x1; x += dx, k++) { const i = k * 31 + row * 177; fn(x + (rnd(i) - 0.5) * dx * loose, y + (rnd(i + 9) - 0.5) * dy * loose, i, row); } }
}
function coatOf(r: Rack, f: Fur, c: string, x0: number, y0: number, x1: number, y1: number) {
  const p = r.p, big = r.lod === 2, st = (d: string, col: string, w: number, o = 1) => d && p.line(d, r.still ? w * 1.15 : w, col, o), fl = (d: string, col: string, o = 1) => d && p.fill(d, col, { line: 0, o });
  const thin = r.still ? (big ? 1.3 : 2.4) : 1, ticks = (dx: number, dy: number, l: number, lean: number, pick = 1) => { let d = ''; dx *= thin; dy *= Math.sqrt(thin); sow(x0, y0, x1, y1, dx, dy, (x, y, i) => { if (rnd(i + 4) < pick) d += `M${n2(x)} ${n2(y)}q${n2(lean + (rnd(i) - 0.5))} ${n2(l * 0.5)} ${n2(lean * 0.6 + Math.sign(x) * 0.4)} ${n2(l)}`; }); return d; };
  const locks = (dx: number, dy: number, w: number, l: number, pick: (i: number) => boolean) => { let d = ''; sow(x0, y0, x1, y1, dx, dy, (x, y, i) => { if (pick(i)) d += lock(x, y, w, l * (0.8 + rnd(i) * 0.4), Math.sign(x) * 0.8 + (rnd(i + 2) - 0.5) * 2); }); return d; };
  switch (f) {
    case 'mink': case 'ranch': {
      // long thin skins let into each other, each darker down the back
      const pw = 8; for (let k = Math.floor(x0 / pw); k * pw < x1; k++) { const x = k * pw + pw / 2, e = Math.sign(x) * 1.6, y = (t: number) => n2(y0 + (y1 - y0) * t), P = (o: number) => `M${n2(x + o - e)} ${y(0)}Q${n2(x + o)} ${y(0.3)} ${n2(x + o + e)} ${y(1)}`; st(P(0), dark(c, 0.55), 2.8, 0.8); st(P(-pw / 2 + 1.5), light(c, 0.34), 1.7, 0.75); st(P(pw / 2), dark(c, 0.75), 0.45, 0.9); }
      if (big) { st(ticks(2.2, 3.1, 2.2, 0), dark(c, 0.6), 0.28, 0.8); st(ticks(2.9, 3.7, 1.8, 0, 0.6), light(c, 0.55), 0.28, 0.8); } break;
    }
    case 'sable': {
      for (let y = Math.floor(y0 / 11) * 11; y < y1; y += 11) { let d = `M${n2(x0)} ${n2(y)}`; for (let x = x0; x < x1; x += 3) d += `L${n2(x + 1.5)} ${n2(y + 5 + rnd(x + y) * 2)}L${n2(x + 3)} ${n2(y + 2.4)}`; fl(`${d}L${n2(x1)} ${n2(y - 2)}L${n2(x0)} ${n2(y - 2)}Z`, dark(c, 0.55)); }
      if (r.lod) { st(ticks(2.4, 3, 3.2, 0.6), dark(c, 0.75), 0.35, 0.9); st(ticks(big ? 3 : 4.4, 4.2, 2.8, 0.5, 0.75), '#d9b88f', 0.38, 0.9); } break;
    }
    case 'beaver': case 'seal': { if (r.lod) { st(ticks(2, 2.6, 2.4, 0.3), dark(c, 0.55), 0.4, 0.85); st(ticks(2.6, 3.4, 2, 0.3, 0.6), light(c, f === 'seal' ? 0.25 : 0.45), 0.38, 0.8); } break; }
    case 'fox': case 'silver': case 'pinkfur': case 'coyote': case 'rabbit': {
      const [dk, lt, tip]: string[] = f === 'fox' ? ['#7d3418', '#e2894a', '#f8e6c4'] : f === 'silver' ? ['#1d1c24', '#76798a', '#eef0ee'] : f === 'pinkfur' ? ['#a83a6c', '#f39cbd', '#ffe0ea'] : f === 'coyote' ? ['#6d4e30', '#e6cd9b', '#fbf2da'] : ['#cdbfa6', '#fffdf4', '#ffffff'];
      const k = f === 'rabbit' ? 0.7 : 1; fl(locks(5 * k, 6 * k, 2.6 * k, 7 * k, (i) => rnd(i + 1) < 0.62), dk, f === 'rabbit' ? 0.5 : 0.85); fl(locks(5.4 * k, 5.4 * k, 2.3 * k, 6.5 * k, (i) => rnd(i + 5) < 0.7), lt, 0.95); if (r.lod) { fl(locks(7 * k, 7.6 * k, 1.5 * k, 5.5 * k, (i) => rnd(i + 7) < 0.6), tip); } if (big) st(ticks(3, 3.9, 3.4, 0.6, 0.7), dk, 0.3, 0.8); break;
    }
    case 'raccoon': {
      // rings, like the tail it came with
      const H = 15, z = r.still && !big ? 6.4 : 3.2; for (let y = Math.floor(y0 / H) * H; y < y1; y += H) { const band = (a: number, h: number, seed: number) => { const top = (x: number) => y + a + Math.abs(x) * 0.13 + Math.sin(x * 0.35 + y) * 0.9; let d = `M${n2(x0)} ${n2(top(x0))}`; for (let x = x0; x < x1; x += z) d += `L${n2(x + z / 2)} ${n2(top(x) + h + rnd(x * 3 + y + seed) * 3.6)}L${n2(x + z)} ${n2(top(x) + h * 0.62)}`; for (let x = x1; x > x0; x -= z) d += `L${n2(x)} ${n2(top(x))}L${n2(x - z / 2)} ${n2(top(x) - 1 - rnd(x + y) * 2)}`; return `${d}Z`; }; fl(band(-3, 8.5, 1), '#8a6a4a'); fl(band(-1.6, 4.6, 5), '#3a2a22'); fl(band(6.4, 2.2, 9), '#dcc494'); }
      if (r.lod) { st(ticks(2.6, 3.3, 3, 0.4), '#3c2c22', 0.35, 0.8); st(ticks(3.2, 3.9, 2.8, 0.3, 0.7), '#efdcb4', 0.38, 0.85); } break;
    }
    case 'leopard': {
      const u = big ? 1.28 : 1.5; let a = '', b = ''; sow(x0, y0, x1, y1, 5.2 * u, 4.7 * u, (x, y, i) => { const R = (1.35 + rnd(i) * 0.5) * u, t = rnd(i + 3) * 6.28; a += `M${n2(x - R * 0.7)} ${n2(y)}a${n2(R * 0.7)} ${n2(R * 0.6)} 0 1 0 ${n2(R * 1.4)} 0a${n2(R * 0.7)} ${n2(R * 0.6)} 0 1 0 ${n2(-R * 1.4)} 0Z`; for (const k of [0, 2.2, 4.3]) { const u0 = t + k, u1 = u0 + 1.25; b += `M${n2(x + Math.cos(u0) * R)} ${n2(y + Math.sin(u0) * R * 0.9)}A${n2(R)} ${n2(R * 0.9)} 0 0 1 ${n2(x + Math.cos(u1) * R)} ${n2(y + Math.sin(u1) * R * 0.9)}`; } }); fl(a, '#a9692b'); st(b, '#2a1a14', 1.05 * u); break;
    }
    case 'astrakhan': case 'grey': {
      const cu = r.still ? (big ? 1.25 : 1.7) : 1;
      let a = '', b = ''; sow(x0, y0, x1, y1, (big ? 3.3 : 4.6) * cu, (big ? 2.9 : 4) * cu, (x, y, i) => { const g = rnd(i) < 0.5 ? 1 : -1, R = (big ? 1.25 : 1.8) * cu * (0.8 + rnd(i + 2) * 0.4); const d = `M${n2(x - g * R)} ${n2(y + R * 0.5)}q${n2(g * R * 0.1)} ${n2(-R * 1.5)} ${n2(g * R * 1.2)} ${n2(-R * 1.1)}q${n2(g * R)} ${n2(R * 0.5)} ${n2(g * R * 0.3)} ${n2(R * 1.1)}q${n2(-g * R * 0.6)} ${n2(R * 0.2)} ${n2(-g * R * 0.6)} ${n2(-R * 0.4)}`; if (rnd(i + 5) < 0.55) a += d; else b += d; }); st(a, light(c, 0.42), 0.5); st(b, dark(c, 0.7), 0.6); break;
    }
    case 'chinchilla': {
      // smoke: each tuft dark above and white at the tip
      const u = big ? 1 : 1.35; let a = '', b = ''; sow(x0, y0, x1, y1, 5.4 * u, 4.3 * u, (x, y, i) => { const w = (2.5 + rnd(i) * 0.6) * u; a += `M${n2(x - w)} ${n2(y - 0.8)}Q${n2(x)} ${n2(y + 1.9 * u)} ${n2(x + w)} ${n2(y - 0.8)}`; b += `M${n2(x - w * 0.9)} ${n2(y + 1.2 * u)}Q${n2(x)} ${n2(y + 3.5 * u)} ${n2(x + w * 0.9)} ${n2(y + 1.2 * u)}`; }, 0.28); st(a, '#7f8899', 1.7 * u, 0.7); st(b, '#fbfaf3', 1.15 * u, 0.9);
      if (big) st(ticks(2.4, 2.9, 1.8, 0.3, 0.8), '#5a6272', 0.25, 0.7); break;
    }
    case 'ermine': {
      if (big) st(ticks(3.6, 4.4, 2, 0.3, 0.7), '#c9bd9f', 0.35, 0.9); let d = ''; sow(x0, y0, x1, y1, big ? 9 : 11, big ? 7.6 : 9, (x, y) => { d += `M${n2(x)} ${n2(y - 1.8)}q1 1.5 .9 3.4q-.3 1.7 -1 2.5q-.6 -1.1 -.9 -2.4q0 -2 1 -3.5Z`; }, 0.12); fl(d, '#1c171b'); break;
    }
    case 'wool': case 'buffalo': {
      const w = f === 'wool', dk = w ? '#c3a56c' : '#25150f', lt = w ? '#fffaea' : '#8a5f40', u = big ? 1 : r.still ? 2 : 1.5; let a = '', b = ''; sow(x0, y0, x1, y1, (w ? 3.4 : 4) * u, (w ? 2.9 : 4.4) * u, (x, y, i) => { const R = (w ? 1.1 : 1.5) * u * (0.8 + rnd(i) * 0.5); a += `M${n2(x - R)} ${n2(y)}a${n2(R)} ${n2(R)} 0 0 0 ${n2(R * 2)} ${n2(rnd(i + 1) * 0.5)}`; if (rnd(i + 3) < 0.6) b += `M${n2(x - R * 0.9)} ${n2(y - R * 0.3)}a${n2(R)} ${n2(R)} 0 0 1 ${n2(R * 1.5)} ${n2(-R * 0.3)}`; if (!w && rnd(i + 6) < 0.6) a += `q${n2(1 - rnd(i) * 2)} 2 0 ${n2(3 + rnd(i) * 2)}`; }); st(a, dk, w ? 0.55 : 0.8, 0.95); st(b, lt, 0.6, 0.9); break;
    }
  }
}
