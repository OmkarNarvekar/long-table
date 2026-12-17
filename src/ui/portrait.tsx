// Engraved portraits.
//
// A face is drawn from what the simulation knows about it (sim/face.ts): the genes it got from its parents, the years,
// the life it has had, the decade its taste stopped in, and its station. The manner is the newspaper engraving of the
// period: contour lines that swell into the shadow side, stipple for the skin, hatching for cloth and hair, a ruled
// ground behind. Light comes from the upper left. At small sizes the lines give way to flat tones, because a line
// finer than a pixel only turns to grey.

import { memo, useId, type ReactElement, type SVGProps } from 'react';
import type { FaceView } from '../sim/face';
import { GENES, type GeneKey } from '../sim/facegenes';
import type { PersonRef } from '../sim/viewtypes';

type Pt = [number, number];
export type PortraitPerson = Pick<PersonRef, 'portraitSeed' | 'sex' | 'age' | 'alive' | 'intel'> & { face?: FaceView };

const INK = 'var(--pt-ink)';
const PAPER = 'var(--pt-paper)';

// ---------------------------------------------------------------- geometry

const f1 = (n: number) => Math.round(n * 100) / 100;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const c01 = (v: number) => clamp(v, 0, 1);

function hash(n: number) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function cr(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

/** Points along a smooth curve through `pts`. */
function along(pts: Pt[], per = 6, closed = false): Pt[] {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const at = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  const out: Pt[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) for (let s = 0; s < per; s++) out.push(cr(at(i - 1), at(i), at(i + 1), at(i + 2), s / per));
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** A smooth path through the points (Catmull-Rom, as cubic Béziers). */
function curve(pts: Pt[], closed = false): string {
  const n = pts.length;
  if (n < 2) return '';
  const at = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Straight segments. */
function poly(pts: Pt[], closed = true): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('') + (closed ? 'Z' : '');
}

function ellipse(x: number, y: number, rx: number, ry: number): string {
  return `M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
}

/** Pushed along the curve's normals: positive is to the left of the direction of travel (in screen space). */
function offset(pts: Pt[], d: (t: number, i: number) => number): Pt[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const k = d(n > 1 ? i / (n - 1) : 0, i);
    return [p[0] + ty * k, p[1] - tx * k] as Pt;
  });
}

/** A cut of the graver: a line that swells to `width` at `peak` and tapers at both ends. */
function cut(pts: Pt[], width: number, peak = 0.5, per = 5, ends = 0.12): string {
  const c = along(pts, per);
  const n = c.length;
  if (n < 2) return '';
  const w = (t: number) => (width / 2) * Math.max(ends, t < peak ? Math.sin((t / Math.max(peak, 0.01)) * Math.PI / 2) : Math.sin(((1 - t) / Math.max(1 - peak, 0.01)) * Math.PI / 2));
  const L = offset(c, (t) => w(t)), R = offset(c, (t) => -w(t));
  return poly([...L, ...R.reverse()]);
}

const mir = (pts: Pt[], cx = 50): Pt[] => pts.map(([x, y]) => [2 * cx - x, y] as Pt);

/** A wavy edge: the curve with small bumps along it, for curls and fur. */
function bumpy(pts: Pt[], amp: number, every = 2.6): Pt[] {
  const c = along(pts, 8);
  let len = 0;
  const out: Pt[] = [];
  for (let i = 0; i < c.length; i++) {
    if (i) len += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    out.push(c[i]);
  }
  return offset(out, (_t, i) => {
    let l = 0;
    for (let j = 1; j <= i; j++) l += Math.hypot(out[j][0] - out[j - 1][0], out[j][1] - out[j - 1][1]);
    return Math.abs(Math.sin((l / every) * Math.PI)) * amp;
  });
}

// ---------------------------------------------------------------- the plate

type Kind = 'a' | 'b' | 'x' | 'v' | 's';

/** Collects the marks of one portrait. */
class Plate {
  items: ReactElement[] = [];
  defs: ReactElement[] = [];
  private n = 0;
  constructor(readonly lod: 0 | 1 | 2, readonly U: number, readonly uid: string) {}
  private k() { return this.n++; }
  path(d: string, a: SVGProps<SVGPathElement>) { if (d) this.items.push(<path key={this.k()} d={d} {...a} />); }
  dot(x: number, y: number, r: number, a: SVGProps<SVGCircleElement>) { this.items.push(<circle key={this.k()} cx={f1(x)} cy={f1(y)} r={f1(r)} {...a} />); }
  text(x: number, y: number, s: string, a: SVGProps<SVGTextElement>) { this.items.push(<text key={this.k()} x={f1(x)} y={f1(y)} {...a}>{s}</text>); }
  group(a: SVGProps<SVGGElement>, fn: () => void) {
    const saved = this.items;
    this.items = [];
    fn();
    const inner = this.items;
    this.items = saved;
    if (inner.length) this.items.push(<g key={this.k()} {...a}>{inner}</g>);
  }
  /** A clip path made once, used by reference. */
  clip(name: string, d: string): string {
    const id = `${this.uid}${name}`;
    this.defs.push(<clipPath key={this.k()} id={id}><path d={d} /></clipPath>);
    return `url(#${id})`;
  }
  mask(name: string, children: ReactElement[]): string {
    const id = `${this.uid}${name}`;
    this.defs.push(<mask key={this.k()} id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="120">{children}</mask>);
    return `url(#${id})`;
  }
  /** Width in viewBox units of a line `px` pixels wide at this size. */
  px(px: number) { return px * this.U; }
  /** A feature line: `u` units on a big plate, never thinner than about two thirds of a pixel. */
  w(u: number) { return this.lod === 0 ? this.px(0.9) : Math.max(u, this.px(this.lod === 1 ? 0.8 : 0.6)); }
  stroke(w: number, extra: SVGProps<SVGPathElement> = {}): SVGProps<SVGPathElement> {
    return { fill: 'none', stroke: INK, strokeWidth: f1(w), strokeLinecap: 'round', strokeLinejoin: 'round', ...extra };
  }
  /** A tone: engraved lines where there is room for them, a flat grey where there is not. */
  tone(level: number, kind: Kind = 'a'): SVGProps<SVGPathElement> {
    const l = clamp(Math.round(level), 1, 4);
    if (this.lod === 0) return { fill: INK, fillOpacity: [0, 0.14, 0.3, 0.52, 0.8][l] };
    return { fill: `url(#eng-${kind}${l}${this.lod === 1 ? 'c' : ''})` };
  }
  /** A named pattern (stripes, checks, dots) where there is room, else a tone. */
  pat(name: string, level: number): SVGProps<SVGPathElement> {
    return this.lod === 0 ? this.tone(level) : { fill: `url(#eng-${name})` };
  }
}

// ---------------------------------------------------------------- faces

type Genes = Record<GeneKey, number>;
function genesOf(f: FaceView): Genes {
  const o = {} as Genes;
  GENES.forEach((k, i) => { o[k] = (f.g[i] ?? 50) / 99; });
  return o;
}

type Tex = 'part' | 'slick' | 'wave' | 'curl' | 'straight' | 'crop';
interface HairSpec {
  vol: number;          // height of the hair above the crown
  wide: number;         // extra width at the temples
  hl: number;           // hairline at the centre
  hlT: number;          // hairline at the temple corners
  hlTx: number;         // how far out the temple corners sit (fraction of the temple half-width)
  part: -1 | 0 | 1 | null; // side, centre, or combed straight back
  ends: number;         // where the side hair ends: the sideburn, or the shoulders
  endsOut: number;      // flip, roll or fullness at the ends
  cover: boolean;       // over the ears
  fringe: number;       // bangs: the lower edge, or 0
  back: number;         // hair seen behind the neck: where it ends, or 0
  backW: number;
  tex: Tex;
  scallop: number;      // a curly edge
  bun?: [number, number, number];
  bald?: boolean;
  braids?: boolean;
}

type Neck = 'v' | 'round' | 'high' | 'boat' | 'turtle' | 'square' | 'closed';
interface Outfit {
  neck: Neck;          // what the neckline shows: 'closed' = a shirt collar at the throat
  nlW: number;         // half width of an open neckline at the shoulders
  nlB: number;         // its lowest point
}

export function engrave(p: PortraitPerson, f: FaceView, size: number, uid: string): { defs: ReactElement[]; items: ReactElement[] } {
  const G = genesOf(f);
  const lod: 0 | 1 | 2 = size >= 140 ? 2 : size >= 64 ? 1 : 0;
  const S = new Plate(lod, 100 / size, uid);
  const hi = lod === 2, lo = lod === 0;
  const seed = p.portraitSeed;
  const rr = (i: number) => hash(seed * 31 + i * 7 + 1);
  const mk = (k: string) => f.marks.includes(k);
  const male = p.sex === 'm';
  const age = p.age;
  const child = age < 13, teen = !child && age < 18, adult = !child && !teen;
  const ea = age + (adult ? f.wear : 0); // the age the face shows
  const st = f.style;
  const dress = f.dress;
  const heavy = mk('heavy') && adult, gaunt = mk('gaunt') && adult;
  const ow = lo ? S.px(1.1) : S.px(lod === 1 ? 1.05 : 1.15); // outline
  const cx = 50;

  // ---------------------------------------------------------- the head
  const H = 1.08 * (child ? 40 + G.head * 4 : teen ? 46 + G.head * 5 : (male ? 50 : 48) + G.head * 6);
  const eyeY = child ? 59 : teen ? 54.5 : 52;
  const top = eyeY - H * (child ? 0.56 : teen ? 0.5 : 0.48);
  const chinY = top + H + (adult ? (G.chin - 0.5) * 1.6 : 0);
  const browY = eyeY - H * 0.075;
  const noseY = eyeY + H * (child ? 0.15 + G.noseLen * 0.03 : teen ? 0.185 + G.noseLen * 0.04 : 0.2 + G.noseLen * 0.05);
  const mouthY = noseY + H * (child ? 0.085 : 0.095);
  const hwCheek = H * (0.33 + G.cheek * 0.04) * (child ? 1.06 : 1) * (heavy ? 1.04 : 1) * (gaunt ? 0.97 : 1);
  const hwTemple = hwCheek * (child ? 0.97 : 0.92);
  const jawK = child ? 0.8 : teen ? 0.74 + G.jaw * 0.14 : 0.7 + G.jaw * 0.2;
  const hwJaw = hwCheek * jawK * (male ? 1 : 0.92) * (heavy ? 1.1 : 1) * (gaunt ? 0.95 : 1);
  const sag = adult ? c01((ea - 55) / 30) : 0;
  const jawY = mouthY + H * (adult ? 0.02 + (heavy ? 0.02 : 0) : 0) + sag * 1.2;
  const hwChin = hwCheek * (0.24 + G.chin * 0.12) * (male ? 1 : 0.88) * (child ? 1.1 : 1);
  const RS: Pt[] = [
    [cx + hwTemple * 0.7, top + H * 0.055],
    [cx + hwTemple, top + H * 0.24],
    [cx + hwCheek, eyeY + H * 0.045],
    [cx + hwCheek * 0.5 + hwJaw * 0.5 + sag * 0.6, noseY + H * 0.015],
    [cx + hwJaw + sag * 0.5, jawY],
    [cx + hwChin * 1.5 + sag, chinY - H * 0.05 + sag * 0.8],
    [cx + hwChin * 0.7, chinY - H * 0.008],
  ];
  const facePts: Pt[] = [[cx, top], ...RS, [cx, chinY], ...mir(RS).reverse()];
  const faceD = curve(facePts, true);

  // features
  const eyeDX = H * (child ? 0.19 : 0.172 + G.eyeSet * 0.04);
  const ew = H * (child ? 0.1 : teen ? 0.09 + G.eyeSize * 0.015 : 0.084 + G.eyeSize * 0.02);
  const eh = ew * (child ? 0.6 : 0.42 + G.eyeSize * 0.1) * (1 - G.lid * 0.2) * (ea > 60 ? 0.9 : 1);
  const nw = H * (child ? 0.055 : 0.062 + G.noseW * 0.034) * (male ? 1 : 0.9);
  const mw = H * (child ? 0.1 : 0.112 + G.mouthW * 0.05) * (male ? 1 : 0.95);
  const upL = H * (0.011 + G.lips * 0.015) * (male ? 0.8 : 1.15) * (ea > 60 ? 0.75 : 1);
  const loL = H * (0.017 + G.lips * 0.02) * (male ? 0.85 : 1.1) * (ea > 60 ? 0.8 : 1);

  // the body
  const neckW = hwJaw * (child ? 0.62 : male ? 0.72 : 0.6) * (heavy ? 1.15 : 1) * (gaunt ? 0.9 : 1);
  const nb = chinY + (child ? 8 : 11);
  const padded = adult && ((st >= 1938 && st < 1950) || (st >= 1980 && st < 1992));
  const sh = child ? 30 : teen ? (male ? 38 : 34) : male ? 44 + (heavy ? 3 : 0) + (padded ? 2 : 0) : 36 + (padded ? 3 : 0);

  // ---------------------------------------------------------- the years
  const greyStart = 33 + G.grey * 26 - (mk('didtime') ? 3 : 0);
  const grey = adult ? c01((ea - greyStart) / 26) : 0;
  const dark = lerp(G.hairTone, 0.06, grey * 0.94);
  const hairLevel = dark > 0.78 ? 4 : dark > 0.55 ? 3 : dark > 0.3 ? 2 : 1;
  const rec = male && adult ? c01((ea - (22 + G.hairline * 50)) / 28) : 0;
  const skinLevel = G.skin < 0.16 ? 0 : G.skin < 0.32 ? 1 : G.skin < 0.52 ? 2 : G.skin < 0.72 ? 3 : 4;

  // ---------------------------------------------------------- the decade and the station: hat, hair, beard, clothes
  const inside = dress === 'prison';
  type Hat = 'fedora' | 'homburg' | 'cap' | 'police' | 'cloche' | 'tilt' | 'pillbox' | null;
  let hat: Hat = null;
  if (!child && !inside && dress !== 'priest' && dress !== 'robe' && !mk('hiding')) {
    const h = rr(20);
    if (male) {
      if (dress === 'uniform') hat = h < 0.8 ? 'police' : null;
      else if (dress === 'work' || dress === 'street') hat = h < (st < 1950 ? 0.5 : st < 1970 ? 0.18 : 0.04) ? 'cap' : null;
      else if (dress !== 'child') {
        const ch = st < 1950 ? 0.48 : st < 1962 ? 0.3 : st < 1970 ? 0.1 : 0.03;
        if (h < ch) hat = dress === 'boss' && rr(21) < 0.55 ? 'homburg' : 'fedora';
      }
    } else if (!mk('mourning') && (dress === 'lady' || dress === 'office' || dress === 'plain')) {
      if (st >= 1918 && st < 1934) hat = h < 0.42 ? 'cloche' : null;
      else if (st >= 1934 && st < 1960) hat = h < 0.2 ? 'tilt' : null;
      else if (st >= 1960 && st < 1968) hat = h < 0.14 ? 'pillbox' : null;
    }
  }
  const brimY = hat === 'cloche' ? browY - 1.2 : hat === 'cap' || hat === 'police' ? top + H * 0.17 : top + H * 0.2;

  // hair
  const partSide: -1 | 1 = rr(3) < 0.5 ? -1 : 1;
  const hl0 = top + H * (male ? 0.155 : 0.14) + (child ? H * 0.03 : 0);
  const spec: HairSpec = { vol: 1.4, wide: 0, hl: hl0, hlT: hl0 + H * 0.03, hlTx: 0.66, part: partSide, ends: browY + H * 0.05, endsOut: 0, cover: false, fringe: 0, back: 0, backW: 0, tex: 'part', scallop: 0 };
  if (male) {
    if (child || teen) {
      spec.vol = 1.9;
      if (st >= 1965 && st < 1986) Object.assign(spec, { fringe: browY - H * 0.05, part: 0, cover: true, ends: eyeY + H * 0.03, tex: 'straight', vol: 2.4 });
      else if (st >= 1990) Object.assign(spec, { tex: 'crop', vol: 1.3, part: null });
    } else if (st < 1915) Object.assign(spec, { vol: 2.2, part: rr(4) < 0.35 ? 0 : partSide, ends: eyeY + H * 0.03 });
    else if (st < 1946) Object.assign(spec, { vol: 1.3, part: rr(4) < 0.12 ? 0 : rr(4) > 0.8 ? null : partSide, tex: 'slick' });
    else if (st < 1962) Object.assign(spec, { vol: 2.8, part: rr(4) < 0.3 ? null : partSide, tex: 'slick' });
    else if (st < 1968) Object.assign(spec, { vol: 2.2, ends: eyeY, tex: 'part' });
    else if (st < 1983) Object.assign(spec, { vol: 3.3, part: rr(4) < 0.4 ? 0 : rr(4) < 0.75 ? partSide : null, cover: true, ends: noseY + H * 0.04, endsOut: 1.2, back: chinY + 1, backW: 1.5, tex: 'straight' });
    else if (st < 1993) Object.assign(spec, { vol: 2.6, part: rr(4) < 0.45 ? null : partSide, ends: eyeY, tex: 'slick' });
    else if (st < 2006) Object.assign(spec, rr(4) < 0.3 ? { vol: 1.0, part: null, tex: 'crop' } : { vol: 1.8, part: rr(4) < 0.7 ? partSide : null });
    else Object.assign(spec, rr(4) < 0.45 ? { vol: 1.0, part: null, tex: 'crop' } : { vol: 1.7 });
    if (G.curl > 0.55 && spec.tex !== 'crop') { spec.vol += (G.curl - 0.55) * 5; spec.scallop = G.curl * 0.9; spec.tex = 'curl'; spec.part = null; }
    if (adult && G.curl > 0.78 && st >= 1966 && st < 1985 && rr(5) < 0.55) Object.assign(spec, { vol: 7.5, wide: 5.5, cover: true, ends: noseY + H * 0.02, endsOut: 1.5, scallop: 1.4, tex: 'curl', part: null, back: 0 });
    if (inside) Object.assign(spec, { vol: 0.7, tex: 'crop', cover: false, ends: browY + H * 0.05, back: 0, part: null, scallop: 0, wide: 0 });
    if (dress === 'uniform' || dress === 'agent' || dress === 'priest') Object.assign(spec, { vol: Math.min(spec.vol, 1.7), cover: false, ends: Math.min(spec.ends, eyeY), back: 0, endsOut: 0, wide: Math.min(spec.wide, 1) });
    if (rec > 0) {
      spec.hl = hl0 - rec * H * 0.1;
      spec.hlT = hl0 + H * 0.03 - rec * H * 0.16;
      spec.hlTx = 0.66 - rec * 0.24;
      if (rec > 0.72) spec.bald = true;
    }
  } else {
    const old = age >= 58;
    const curly = G.curl > 0.75 && st >= 1966 && st < 1986 && rr(5) < 0.6;
    if (child || teen) {
      if (st < 1946) Object.assign(spec, { vol: 2, wide: 2, cover: true, ends: jawY - 1, endsOut: 0.6, fringe: rr(6) < 0.6 ? browY - H * 0.045 : 0, part: partSide, tex: 'straight' });
      else if (st < 1966) Object.assign(spec, rr(6) < 0.45 ? { vol: 1.6, wide: 0.6, ends: top + H * 0.36, tex: 'part', part: 0, braids: true } : { vol: 2.2, wide: 1.5, cover: true, ends: chinY + 4, endsOut: 1, back: chinY + 4, backW: 2, part: partSide, tex: 'straight' });
      else Object.assign(spec, { vol: 1.6, part: 0, wide: 1.2, cover: true, ends: nb + 10, endsOut: 1, back: nb + 10, backW: 2.5, tex: 'straight' });
    } else if (curly) Object.assign(spec, { vol: 8.5, wide: 8.5, cover: true, ends: chinY - 3, endsOut: 2.5, scallop: 1.5, tex: 'curl', part: null });
    else if (st < 1915 || (old && st < 1935) || (old && rr(7) < 0.3) || mk('mourning')) Object.assign(spec, { vol: st < 1915 && !old ? 4.6 : 3, wide: 1.5, cover: false, ends: top + H * 0.36, part: rr(4) < 0.5 ? 0 : partSide, tex: 'wave', bun: [cx, top - (st < 1915 && !old ? 4.6 : 3) - 1.4, old ? 3.6 : 4.4] });
    else if (old && st >= 1935) Object.assign(spec, { vol: 4, wide: 3.6, cover: true, ends: noseY + H * 0.02, endsOut: 1, scallop: 0.9, tex: 'curl', part: partSide });
    else if (st < 1932) Object.assign(spec, { vol: 2.2, wide: 2.4, cover: true, ends: jawY - 1, endsOut: 0.8, fringe: rr(6) < 0.4 ? browY - H * 0.05 : 0, part: partSide, tex: rr(8) < 0.6 ? 'wave' : 'straight' });
    else if (st < 1950) Object.assign(spec, { vol: 3, wide: 3.5, cover: true, ends: chinY + 6, endsOut: 3, back: chinY + 7, backW: 4, part: partSide, tex: 'wave' });
    else if (st < 1960) Object.assign(spec, { vol: 4.4, wide: 4.2, cover: true, ends: noseY + H * 0.03, endsOut: 1.5, scallop: 1, tex: 'curl', part: partSide });
    else if (st < 1968) Object.assign(spec, { vol: 7.5, wide: 3.2, cover: true, ends: jawY + 2, endsOut: 3.2, fringe: rr(6) < 0.3 ? browY - H * 0.04 : 0, part: partSide, tex: 'straight' });
    else if (st < 1980) Object.assign(spec, { vol: 1.6, part: 0, wide: 1.2, cover: true, ends: 117, endsOut: 1.8, back: 117, backW: 3, tex: 'straight' });
    else if (st < 1991) Object.assign(spec, { vol: 6.5, wide: 7, cover: true, ends: chinY + 9, endsOut: 4.5, back: chinY + 9, backW: 6, scallop: 1.5, tex: 'curl', part: partSide });
    else Object.assign(spec, { vol: 2.4, part: partSide, wide: 2, cover: true, ends: chinY + 8, endsOut: 1.2, back: chinY + 8, backW: 2.5, tex: 'straight' });
    if (inside) Object.assign(spec, { vol: 1.5, wide: 1, cover: false, ends: top + H * 0.36, back: 0, bun: undefined, tex: 'part', scallop: 0, fringe: 0, part: 0 });
  }

  // the beard
  type Beard = 'pencil' | 'chevron' | 'walrus' | 'handlebar' | 'horseshoe' | 'goatee' | 'full' | 'short' | null;
  let beard: Beard = null;
  if (male && adult) {
    const base = st < 1915 ? 0.75 : st < 1925 ? 0.3 : st < 1946 ? 0.16 : st < 1965 ? 0.07 : st < 1975 ? 0.35 : st < 1990 ? 0.45 : st < 2005 ? 0.3 : 0.4;
    const k = dress === 'priest' || dress === 'agent' ? 0.2 : dress === 'boss' ? 0.6 : dress === 'uniform' && st >= 1965 && st < 1992 ? 1.4 : inside ? 0.6 : 1;
    if (rr(30) < base * (0.35 + G.beard) * k) {
      const r = rr(31);
      if (st < 1915) beard = ea > 50 && r < 0.3 ? 'full' : r < 0.7 ? 'walrus' : 'handlebar';
      else if (st < 1965) beard = r < 0.55 ? 'pencil' : 'chevron';
      else if (st < 1975) beard = r < 0.5 ? 'chevron' : r < 0.75 ? 'full' : 'horseshoe';
      else if (st < 1990) beard = r < 0.7 ? 'chevron' : r < 0.88 ? 'horseshoe' : 'full';
      else if (st < 2005) beard = r < 0.6 ? 'goatee' : r < 0.8 ? 'chevron' : 'short';
      else beard = r < 0.55 ? 'short' : r < 0.8 ? 'goatee' : 'full';
    }
  }
  const stubble = male && adult && (mk('stubble') || (!beard && st >= 2005 && rr(32) < 0.25 * (0.5 + G.beard)));
  const beardLevel = clamp(lerp(G.hairTone, 0.08, c01(grey * 1.15)) > 0.7 ? 4 : lerp(G.hairTone, 0.08, c01(grey * 1.15)) > 0.45 ? 3 : 2, 1, 4);

  // clothes: what the neckline shows decides how much neck and chest is drawn
  const outfit: Outfit = { neck: 'closed', nlW: neckW * 1.05, nlB: nb };
  if (!male || child) {
    if (!male && !child) {
      const r = rr(40);
      if (mk('mourning') || inside) outfit.neck = inside ? 'v' : 'high';
      else if (st < 1915) outfit.neck = 'high';
      else if (dress === 'lady') outfit.neck = st < 1932 ? (r < 0.5 ? 'v' : 'round') : st < 1950 ? 'v' : st < 1962 ? (r < 0.5 ? 'boat' : 'square') : st < 1970 ? 'boat' : st < 1980 ? 'v' : st < 1991 ? 'v' : (r < 0.5 ? 'v' : 'round');
      else if (dress === 'office') outfit.neck = st >= 1965 && st < 1980 ? 'v' : 'closed';
      else outfit.neck = st < 1935 ? 'round' : st < 1965 ? (r < 0.5 ? 'closed' : 'round') : st < 1985 ? (r < 0.5 ? 'turtle' : 'round') : 'round';
    } else outfit.neck = male ? 'closed' : 'round';
    const deep = outfit.neck === 'v' ? 15 + rr(41) * 6 : outfit.neck === 'square' ? 10 : outfit.neck === 'boat' ? 3 : outfit.neck === 'round' ? 7 : 0;
    outfit.nlW = outfit.neck === 'boat' ? sh * 0.62 : outfit.neck === 'square' ? neckW * 1.7 : outfit.neck === 'round' ? neckW * 1.45 : neckW * 1.3;
    outfit.nlB = nb + deep;
  }
  const open = outfit.neck === 'v' || outfit.neck === 'round' || outfit.neck === 'boat' || outfit.neck === 'square';

  // ---------------------------------------------------------- the ground
  S.path('M0 0H100V120H0Z', { fill: PAPER });
  if (!lo) S.path('M0 0H100V120H0Z', { fill: `url(#eng-h1${lod === 1 ? 'c' : ''})`, opacity: 0.55 });

  // ---------------------------------------------------------- hair behind
  const hairTone = (shift = 0) => S.tone(clamp(hairLevel + shift, 1, 4), 'v');
  if (spec.back > 0 && !spec.bald) {
    const bw = spec.backW;
    const R: Pt[] = [[cx + hwCheek + bw * 0.6, eyeY - H * 0.12], [cx + hwJaw + bw + 1.5, lerp(eyeY, spec.back, 0.55)], [cx + neckW + bw * 0.9 + 2.5, spec.back]];
    S.path(curve([...mir(R).reverse(), ...R, [cx + neckW * 0.4, spec.back - 1], [cx - neckW * 0.4, spec.back - 1]], true), { ...hairTone(1), stroke: INK, strokeWidth: f1(ow * 0.6) });
  }
  if (spec.bun && hat !== 'cloche' && hat !== 'pillbox') {
    const [bx, by, br] = spec.bun;
    S.path(ellipse(bx, by, br * 1.15, br * 0.85), { ...hairTone(), stroke: INK, strokeWidth: f1(ow * 0.8) });
    if (!lo) S.path(curve([[bx - br * 0.7, by + 0.2], [bx - br * 0.2, by - br * 0.5], [bx + br * 0.5, by - br * 0.2], [bx + br * 0.3, by + br * 0.35]]), S.stroke(S.w(0.3), { stroke: PAPER, opacity: 0.8 }));
  }

  // ---------------------------------------------------------- neck and chest
  const neckR: Pt[] = [[cx + neckW, jawY - 3], [cx + neckW * 1.02, lerp(jawY, nb, 0.6)], [cx + neckW * 1.14, nb + 1]];
  if (open) {
    neckR.push([cx + outfit.nlW + 2.5, nb + 3], [cx + outfit.nlW, outfit.nlB + 4]);
  } else neckR.push([cx + neckW * 1.2, nb + 3]);
  const neckD = curve([...mir(neckR).reverse(), ...neckR], true);
  S.path(neckD, { fill: PAPER });
  const neckClip = S.clip('n', neckD);
  S.group({ clipPath: neckClip }, () => {
    if (skinLevel) S.path(neckD, S.tone(skinLevel, 's'));
    // the shadow the head throws, and the turned side
    S.path(curve([[cx - neckW * 1.3, jawY - 1], [cx, chinY + (heavy ? 1.5 : 0.4)], [cx + neckW * 1.3, jawY - 1], [cx + neckW * 1.3, jawY + 4.5], [cx, chinY + 4.2 + (heavy ? 1.2 : 0)], [cx - neckW * 1.3, jawY + 4.5]], true), S.tone(3, 'b'));
    S.path(poly([[cx + neckW * 0.55, jawY], [cx + neckW * 1.3, jawY], [cx + neckW * 1.4, nb + 6], [cx + neckW * 0.7, nb + 6]]), S.tone(2, 'a'));
    if (open) S.path(curve([[cx - outfit.nlW, nb + 2], [cx, nb + 0.5], [cx + outfit.nlW, nb + 2], [cx + outfit.nlW, nb + 5], [cx, nb + 3.4], [cx - outfit.nlW, nb + 5]], true), S.tone(1, 'b'));
    if (hi && male && adult) S.path(curve([[cx - 1.1, chinY + 5.6], [cx, chinY + 4.5], [cx + 1.2, chinY + 5.7]]), S.stroke(S.w(0.3)));
    if (!lo && ea >= 62) for (const g of [-1, 1]) S.path(curve([[cx + g * neckW * 0.5, jawY + 3], [cx + g * neckW * 0.42, lerp(jawY, nb, 0.6)], [cx + g * neckW * 0.3, nb + 1]]), S.stroke(S.w(0.28)));
  });
  S.path(curve(mir(neckR.slice(0, 3)).reverse()), S.stroke(ow * 0.8));
  S.path(curve(neckR.slice(0, 3)), S.stroke(ow * 0.8));

  // ---------------------------------------------------------- clothes
  drawClothes();

  // ---------------------------------------------------------- ears
  for (const g of [-1, 1] as const) {
    if (spec.cover && !spec.bald && hat !== 'cloche') continue;
    const root = cx + g * (hwCheek - 0.8);
    const eTop = browY + H * 0.005, eBot = noseY + H * 0.012;
    const out = (child ? 3.2 : 2.3) + G.ears * 2.8;
    const X = (k: number) => cx + g * (hwCheek + out * k);
    const pts: Pt[] = [[root, eTop + 1.5], [X(0.75), eTop - 0.8], [X(1), lerp(eTop, eBot, 0.3)], [X(0.8), lerp(eTop, eBot, 0.72)], [X(0.35), eBot], [root - g * 0.2, eBot - 1.5]];
    const cauli = mk('ear') && (rr(51) < 0.5 ? -1 : 1) === g;
    const d = curve(cauli ? bumpy(pts, 0.5, 2.2) : pts, true);
    S.path(d, { fill: PAPER });
    if (skinLevel) S.path(d, S.tone(skinLevel, 's'));
    if (g === 1 || cauli) S.path(d, S.tone(cauli ? 2 : 1, 'a'));
    if (!lo) {
      S.path(curve([[X(0.22), eTop + 1.7], [X(0.62), eTop + 0.7], [X(0.74), lerp(eTop, eBot, 0.42)], [X(0.46), lerp(eTop, eBot, 0.68)]]), S.stroke(S.w(0.3)));
      S.path(ellipse(X(0.32), lerp(eTop, eBot, 0.5), out * 0.2, (eBot - eTop) * 0.16), S.tone(3, 'b'));
    }
    S.path(d, S.stroke(ow * (cauli ? 1.3 : 0.9)));
  }

  // ---------------------------------------------------------- the face
  S.path(faceD, { fill: PAPER });
  const faceClip = S.clip('f', faceD);
  // highlights left bare of the skin's stipple
  const hl = (x: number, y: number, rx: number, ry: number) => <ellipse key={`${x}${y}`} cx={f1(x)} cy={f1(y)} rx={f1(rx)} ry={f1(ry)} fill="url(#eng-fade)" />;
  const skinMask = lo ? undefined : S.mask('m', [
    <rect key="r" x="0" y="0" width="100" height="120" fill="#fff" />,
    hl(cx - H * 0.05, browY - H * 0.12, H * 0.22, H * 0.09),
    hl(cx - 0.6, lerp(browY, noseY, 0.55), H * 0.035, H * 0.11),
    hl(cx - hwCheek * 0.55, eyeY + H * 0.085, H * 0.12, H * 0.065),
    hl(cx + hwCheek * 0.42, eyeY + H * 0.08, H * 0.06, H * 0.04),
    hl(cx - 0.8, chinY - H * 0.06, H * 0.07, H * 0.035),
  ]);
  S.group({ clipPath: faceClip }, () => {
    if (skinLevel && (hi || skinLevel >= 3)) S.group({ mask: skinMask }, () => S.path(faceD, S.tone(skinLevel, 's')));
    if (inside && !lo) S.path(faceD, { fill: INK, fillOpacity: 0.06 }); // the prison pallor, a dull grey over everything
    // the turned side: contour lines that follow the cheek, thickest at the edge
    const edge = along([RS[1], RS[2], RS[3], RS[4], RS[5], RS[6], [cx, chinY]], 5);
    const prof = (t: number) => (t < 0.14 ? lerp(0.35, 1, t / 0.14) : t < 0.68 ? 1 : lerp(1, 0.12, (t - 0.68) / 0.32));
    const depth = hwCheek * (child ? 0.3 : 0.36) * (gaunt ? 1.15 : 1);
    const n = lo ? 0 : child ? 3 : lod === 1 ? 3 : (male ? 6 : 4) + (skinLevel >= 3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const d = (i + 0.6) / n;
      const pts = offset(edge, () => d * depth * 1.02);
      let run: Pt[] = [];
      const runs: Pt[][] = [];
      edge.forEach((_, j) => {
        const t = j / (edge.length - 1);
        if (prof(t) >= d) run.push(pts[j]);
        else { if (run.length > 1) runs.push(run); run = []; }
      });
      if (run.length > 1) runs.push(run);
      const wd = lod === 1 ? S.px(lerp(1.1, 0.55, i / Math.max(1, n - 1))) : lerp(0.62, 0.16, i / Math.max(1, n - 1)) * (skinLevel >= 3 ? 1.15 : 1);
      for (const r of runs) S.path(poly(r, false), S.stroke(wd));
    }
    if (lo) S.path(poly([...offset(edge, () => depth * 0.8), ...edge.slice().reverse()]), S.tone(2));
    // reflected light on the near side: a few short lines at the jaw
    if (hi) {
      const near = along(mir([RS[3], RS[4], RS[5]]), 5);
      for (let i = 0; i < 2; i++) S.path(poly(offset(near, () => -(i + 0.7) * 0.9), false), S.stroke(lerp(0.3, 0.16, i)));
    }
    // the hollow under the cheekbone
    if (adult && !lo && (gaunt || ea >= (male ? 46 : 58))) {
      for (const g of gaunt ? [-1, 1] : [1]) {
        const k = g === 1 ? 1 : 0.6;
        for (let i = 0; i < (hi ? 4 : 2); i++) {
          const y0 = eyeY + H * 0.1 + i * 1.3;
          S.path(curve([[cx + g * hwCheek * 0.9, y0], [cx + g * hwCheek * 0.66, y0 + H * 0.06], [cx + g * (mw + 2.8), mouthY - H * 0.02 + i * 0.6]]), S.stroke(S.w((gaunt ? 0.4 : 0.2) * k * (1 - i * 0.15))));
        }
      }
    }
    // the sockets of the eyes
    for (const g of [-1, 1] as const) {
      const ex = cx + g * eyeDX;
      S.path(ellipse(ex - g * ew * 0.85, eyeY - eh * 0.6, ew * 0.38, eh * 1.6), S.tone(g === 1 ? 2 : 1, 'b'));
      if (g === 1 || gaunt) S.path(ellipse(ex + g * ew * 0.35, eyeY - eh * 1.4, ew * 0.95, eh * 0.85), S.tone(gaunt ? 2 : 1, 'a'));
      if (hi) for (let i = 0; i < 2; i++) {
        const y = eyeY - eh * (1.7 + i * 0.55);
        S.path(curve([[ex - g * ew * 0.95, y + 0.8 + i * 0.3], [ex, y - 0.2], [ex + g * ew * 1.05, y + 1]]), S.stroke(lerp(0.26, 0.16, i), { opacity: g === 1 ? 1 : 0.6 }));
      }
    }
    // the brim's shadow
    if (hat && hat !== 'tilt' && hat !== 'pillbox') {
      const y = brimY + (hat === 'cloche' ? 0.5 : 2);
      S.path(curve([[cx - hwCheek - 3, y - 1], [cx, y + 0.8], [cx + hwCheek + 3, y - 1], [cx + hwCheek + 3, y + H * 0.07], [cx, y + H * 0.1], [cx - hwCheek - 3, y + H * 0.06]], true), S.tone(hat === 'cloche' ? 2 : 3, 'b'));
    }
  });
  S.path(faceD, S.stroke(ow));

  // ---------------------------------------------------------- features
  drawEyes();
  drawNose();
  drawMouth();
  drawLines();
  drawMarks();
  drawBeard();

  // ---------------------------------------------------------- hair
  drawHair();
  drawHat();
  drawGlasses();

  // the plate mark
  if (hi) S.path('M1.6 1.6H98.4V118.4H1.6Z', S.stroke(0.25, { opacity: 0.45 }));
  return { defs: S.defs, items: S.items };

  // ============================================================ the parts

  function drawEyes() {
    const gaze = (rr(60) - 0.5) * ew * 0.25;
    for (const g of [-1, 1] as const) {
      const ex = cx + g * eyeDX, ey = eyeY;
      const tilt = (G.eyeSet - 0.5) * 0.5;
      const inner: Pt = [ex - g * ew, ey + eh * 0.12];
      const outer: Pt = [ex + g * ew, ey - eh * 0.05 - tilt];
      const upper: Pt[] = [inner, [ex - g * ew * 0.5, ey - eh * 0.88], [ex + g * ew * 0.15, ey - eh * 1.02], [ex + g * ew * 0.68, ey - eh * 0.62], outer];
      const lower: Pt[] = [outer, [ex + g * ew * 0.45, ey + eh * 0.6], [ex - g * ew * 0.3, ey + eh * 0.7], inner];
      const openD = curve([...upper, ...lower.slice(1, -1)], true);
      S.path(openD, { fill: PAPER });
      const ir = Math.min(eh * 1.02, ew * 0.5), icx = ex + gaze, icy = ey + eh * 0.12;
      const eClip = S.clip(g === 1 ? 'er' : 'el', openD);
      S.group({ clipPath: eClip }, () => {
        if (lo) { S.dot(icx, icy, ir * 0.9, { fill: INK }); return; }
        S.path(ellipse(icx, icy, ir, ir), S.tone(dark > 0.5 || G.skin > 0.3 ? 4 : 3, 'b'));
        S.path(ellipse(icx, icy, ir, ir), S.stroke(S.w(0.3)));
        S.dot(icx, icy, ir * 0.45, { fill: INK });
        S.dot(icx - ir * 0.32, icy - ir * 0.38, ir * 0.2, { fill: PAPER });
        // the lid's shadow on the eyeball
        S.path(curve([[inner[0], inner[1] - eh], [ex, ey - eh * 1.3], [outer[0], outer[1] - eh], [outer[0], outer[1] + 0.2], [ex + g * ew * 0.15, ey - eh * 0.55], [inner[0], inner[1] + 0.2]], true), S.tone(2, 'a'));
      });
      // the lash line, heavier toward the outer corner
      S.path(cut(upper, lo ? S.px(1.4) : S.w(lod === 1 ? 0.95 : 0.85), g === 1 ? 0.7 : 0.62), { fill: INK });
      if (!lo) {
        S.path(curve(lower.slice(0, 3)), S.stroke(S.w(0.24), { opacity: 0.85 }));
        // the crease, or the hood of the lid
        if (G.lid < 0.6) S.path(curve([[ex - g * ew * 0.55, ey - eh * 1.45], [ex + g * ew * 0.1, ey - eh * (1.95 - G.lid * 0.6)], [ex + g * ew * 0.85, ey - eh * 1.1]]), S.stroke(S.w(0.3)));
        else S.path(cut([[ex - g * ew * 0.25, ey - eh * 1.2], [ex + g * ew * 0.55, ey - eh * 1.08], [ex + g * ew * 1.05, ey - eh * 0.25]], S.w(0.5), 0.5), { fill: INK });
        if (hi && female()) S.path(cut([outer, [outer[0] + g * 0.8, outer[1] - 0.6]], 0.45, 0.2), { fill: INK }); // a flick of the lashes
      }
      // the brow
      const thin = !male && st >= 1925 && st < 1945;
      const bT = (male ? 1.25 + G.brow * 1.15 : thin ? 0.55 + G.brow * 0.25 : 0.75 + G.brow * 0.6) * (child ? 0.8 : 1);
      const arch = (male ? 0.5 : thin ? 2 : 1.3) + (1 - G.brow) * 0.5;
      const bIn: Pt = [ex - g * ew * 1.05, browY + 0.9 + G.brow * 0.3];
      const bPk: Pt = [ex + g * ew * 0.35, browY - arch];
      const bOut: Pt = [ex + g * ew * 1.32, browY + 0.7];
      const browOp = lerp(0.45, 1, c01(lerp(G.hairTone, 0.3, grey * 0.6)));
      S.path(cut([bIn, [lerp(bIn[0], bPk[0], 0.5), lerp(bIn[1], bPk[1], 0.62)], bPk, bOut], lo ? S.px(1.6) : bT, 0.3, 5, 0.25), { fill: INK, fillOpacity: browOp });
      if (hi && !thin) for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const x = lerp(bIn[0], bOut[0], t), y = lerp(bIn[1], bOut[1], t) - Math.sin(t * Math.PI) * arch * 0.9;
        S.path(poly([[x - g * 0.3, y + bT * 0.55], [x + g * 0.9, y - bT * 0.45]], false), S.stroke(0.22, { opacity: browOp }));
      }
    }
  }

  function female() { return !male; }

  function drawNose() {
    const broke = mk('nose') ? (rr(40) < 0.5 ? -1 : 1) : 0;
    const roman = (G.bridge - 0.5) * 1.6;
    const tipDrop = adult ? (G.bridge - 0.5) * 1.1 + sag * 0.6 : 0;
    const k = broke * 1.1;
    // the shadow side of the bridge
    const bridge: Pt[] = [[cx + 1.5, browY + 1.6], [cx + 1.9 + roman * 0.5 + k * 0.7, lerp(browY, noseY, 0.38)], [cx + 1.5 + nw * 0.3 + k * 0.35, lerp(browY, noseY, 0.72)], [cx + nw * 0.82, noseY - H * 0.035]];
    if (!lo) {
      S.path(cut(bridge, S.w(lod === 1 ? 0.7 : 0.55), 0.78, 5, 0.06), { fill: INK });
      if (hi) for (let i = 1; i <= 3; i++) S.path(poly(offset(along(bridge.slice(1), 4), () => -i * 0.75).slice(1, -1), false), S.stroke(lerp(0.34, 0.16, i / 3)));
      else S.path(poly([...offset(along(bridge.slice(1), 3), () => -2.2), ...along(bridge.slice(1), 3).reverse()]), S.tone(2, 'a'));
      if (broke && hi) S.path(curve([[cx - 1.3 + k * 0.2, lerp(browY, noseY, 0.33)], [cx - 0.6 + k * 0.6, lerp(browY, noseY, 0.45)], [cx - 1 + k * 0.4, lerp(browY, noseY, 0.55)]]), S.stroke(0.3));
      if (roman > 0.5 && hi) S.path(curve([[cx - 1.1, lerp(browY, noseY, 0.3)], [cx - 1.5, lerp(browY, noseY, 0.42)], [cx - 1.15, lerp(browY, noseY, 0.55)]]), S.stroke(0.22));
    }
    const tx = cx + k * 0.45;
    // the wings and the nostrils
    for (const g of [-1, 1] as const) {
      const wing: Pt[] = [[tx + g * nw * 0.72, noseY - H * 0.048], [tx + g * nw * 1.02, noseY - H * 0.016], [tx + g * nw * 0.8, noseY + 0.45], [tx + g * nw * 0.42, noseY + 0.55]];
      if (lo) { if (g === 1) S.path(curve(wing.slice(1)), S.stroke(S.px(0.9))); continue; }
      S.path(cut(wing, S.w(g === 1 ? 0.6 : 0.42), 0.45), { fill: INK });
      const snub = G.bridge < 0.3 ? 1.5 : 1;
      S.path(ellipse(tx + g * nw * 0.46, noseY + 0.05, nw * 0.25, nw * 0.12 * snub), { fill: INK, transform: `rotate(${g * 14} ${f1(tx + g * nw * 0.46)} ${f1(noseY)})` });
    }
    if (lo) return;
    // the tip, and the shadow under it
    S.path(curve([[tx - nw * 0.3, noseY + 0.4], [tx, noseY + 0.85 + tipDrop], [tx + nw * 0.32, noseY + 0.4]]), S.stroke(S.w(0.26)));
    S.path(curve([[tx + nw * 0.05, noseY + 1.1 + tipDrop], [tx + nw * 0.9, noseY + 0.75], [tx + nw * 0.6, noseY + 2.1], [tx - nw * 0.2, noseY + 2.2]], true), S.tone(2, 'b'));
    if (hi) for (const g of [-1, 1]) S.path(poly([[cx + g * 0.7, noseY + 2.3], [cx + g * 0.9, mouthY - upL - 0.3]], false), S.stroke(0.16, { opacity: 0.8 }));
  }

  function drawMouth() {
    const lipstick = !male && adult && ((st >= 1925 && st < 1966) || (st >= 1980 && st < 1995));
    const down = (adult ? sag * 0.8 : 0) + (G.jaw > 0.7 && male ? 0.2 : 0);
    const L: Pt = [cx - mw, mouthY + 0.25 + down], R: Pt = [cx + mw, mouthY + 0.25 + down];
    const line: Pt[] = [L, [cx - mw * 0.45, mouthY - 0.12], [cx, mouthY + 0.18], [cx + mw * 0.45, mouthY - 0.12], R];
    if (lo) { S.path(curve(line), S.stroke(S.px(1))); return; }
    // the upper lip turns down from the light
    const upper: Pt[] = [L, [cx - mw * 0.62, mouthY - upL * 0.6], [cx - mw * 0.28, mouthY - upL], [cx, mouthY - upL * 0.74], [cx + mw * 0.28, mouthY - upL], [cx + mw * 0.62, mouthY - upL * 0.6], R];
    S.path(curve([...upper, ...line.slice(1, -1).reverse()], true), S.tone(lipstick ? 3 : male ? 1 : 2, 'b'));
    if (lipstick || !male) S.path(curve(upper), S.stroke(S.w(0.2), { opacity: 0.8 }));
    if (lipstick && hi) S.path(curve([[cx - mw * 0.7, mouthY + 0.5], [cx, mouthY + loL * 0.95], [cx + mw * 0.7, mouthY + 0.5]], false), S.stroke(0.25, { opacity: 0.8 }));
    // the line between the lips, darkest in the middle
    S.path(cut(line, S.w(lod === 1 ? 0.95 : 0.8), 0.5, 5, 0.18), { fill: INK });
    // the shadow under the lower lip
    S.path(curve([[cx - mw * 0.55, mouthY + loL + 0.45], [cx, mouthY + loL + 1.15], [cx + mw * 0.62, mouthY + loL + 0.3], [cx + mw * 0.25, mouthY + loL + 2.1], [cx - mw * 0.3, mouthY + loL + 1.8]], true), S.tone(lipstick ? 3 : 2, 'b'));
    // the corners
    for (const g of [-1, 1]) S.path(poly([[cx + g * mw, mouthY + 0.25 + down], [cx + g * (mw + 0.7), mouthY + 0.55 + down * 1.3]], false), S.stroke(S.w(0.3)));
    // the chin
    if (adult || teen) {
      S.path(curve([[cx + hwChin * 0.5, chinY - H * 0.1], [cx + hwChin * 0.95, chinY - H * 0.06], [cx + hwChin * 0.55, chinY - H * 0.022]]), S.stroke(S.w(0.3)));
      if (male && G.chin > 0.82 && rr(41) < 0.6) S.path(poly([[cx + 0.1, chinY - H * 0.06], [cx, chinY - H * 0.03]], false), S.stroke(S.w(0.32)));
    }
    if (heavy) S.path(curve([[cx - hwChin * 1.7, chinY + 0.8], [cx, chinY + 2.4], [cx + hwChin * 1.7, chinY + 0.8]]), S.stroke(S.w(0.4)));
  }

  /** The years, in lines. */
  function drawLines() {
    if (!adult || lo) return;
    const t = c01((ea - 28) / 32);
    if (ea >= 28) for (const g of [-1, 1]) {
      const pts: Pt[] = [[cx + g * nw * 1.12, noseY - H * 0.045], [cx + g * (nw * 1.45 + 0.6), noseY + H * 0.015], [cx + g * (mw + 1.1), mouthY + H * 0.015], [cx + g * (mw + 1.4), mouthY + H * 0.05 + t * 1.6]];
      S.path(cut(pts, S.w((0.25 + t * 0.5) * (g === 1 ? 1.25 : 0.9)), 0.35), { fill: INK });
    }
    if (ea >= 38 && !spec.fringe && hat !== 'cloche') {
      const nLines = ea >= 62 ? 3 : ea >= 50 ? 2 : 1;
      for (let i = 0; i < nLines; i++) {
        const y = browY - H * (0.075 + i * 0.045);
        if (y < spec.hl + 1.5 && !spec.bald) continue;
        const w = S.w(lerp(0.28, 0.4, t) * (1 - i * 0.12));
        S.path(curve([[cx - hwTemple * 0.55, y + 0.6], [cx - hwTemple * 0.25, y - 0.25], [cx - 1.2, y - 0.1]]), S.stroke(w));
        S.path(curve([[cx + 1, y - 0.05], [cx + hwTemple * 0.28, y - 0.3], [cx + hwTemple * 0.58, y + 0.55]]), S.stroke(w));
      }
    }
    if (ea >= 44) for (const g of [-1, 1]) for (let i = 0; i < (ea >= 58 ? 3 : 2); i++) {
      const x0 = cx + g * (eyeDX + ew + 0.7), y0 = eyeY - 0.6 + i * 1.0;
      S.path(poly([[x0, y0], [x0 + g * (1.6 + i * 0.3), y0 - 0.7 + i * 0.9]], false), S.stroke(S.w(0.22)));
    }
    if (ea >= 50) for (const g of [-1, 1]) {
      const ex = cx + g * eyeDX;
      S.path(curve([[ex - g * ew * 0.6, eyeY + eh * 1.5], [ex, eyeY + eh * 2.3], [ex + g * ew * 0.85, eyeY + eh * 1.45]]), S.stroke(S.w(0.24)));
    }
    if (ea >= 56) for (const g of [-1, 1]) S.path(curve([[cx + g * (mw + 1.4), mouthY + H * 0.06], [cx + g * (mw + 2.1), chinY - H * 0.07], [cx + g * hwChin * 1.55, chinY - H * 0.025]]), S.stroke(S.w(0.28)));
    if (ea >= 52 || mk('didtime')) for (const g of [-1, 1]) S.path(poly([[cx + g * 1.1, browY - 1.2], [cx + g * 0.75, browY + 1.4]], false), S.stroke(S.w(0.26)));
  }

  function drawMarks() {
    if (mk('scar') && !lo) {
      const g = rr(50) < 0.5 ? -1 : 1;
      const pts: Pt[] = [[cx + g * hwCheek * 0.32, eyeY + H * 0.07], [cx + g * hwCheek * 0.55, noseY], [cx + g * hwCheek * 0.74, mouthY + H * 0.02]];
      S.path(curve(pts), S.stroke(S.w(1), { stroke: PAPER }));
      S.path(curve(offset(along(pts, 4), () => 0.4)), S.stroke(S.w(0.3)));
      if (hi) along(pts, 2).slice(1, -1).forEach(([x, y]) => S.path(poly([[x - 0.6, y - 0.4], [x + 0.6, y + 0.4]], false), S.stroke(0.2)));
    }
  }

  function beardRegion(vol: number): Pt[] {
    // from the sideburn, down around the jaw, back up to the other sideburn, under the cheeks
    const R: Pt[] = [[cx + hwCheek * 0.97, eyeY + H * 0.06], [cx + hwJaw + vol * 0.5 + sag * 0.5, jawY], [cx + hwChin * 1.6 + vol * 0.7, chinY - H * 0.04 + vol * 0.4], [cx + hwChin * 0.8, chinY + vol]];
    const up: Pt[] = [[cx + mw + 2.4, mouthY - H * 0.01], [cx + hwCheek * 0.62, noseY - H * 0.01]];
    return [...mir(up), ...mir(R).reverse(), [cx, chinY + vol * 1.05], ...R, ...up.slice().reverse()];
  }

  function drawBeard() {
    if (!male || !adult) return;
    if (stubble && !beard) {
      if (lo) return;
      const d = curve([...beardRegion(0), [cx + mw * 0.4, mouthY - upL - 1.2], [cx, noseY + 1.7], [cx - mw * 0.4, mouthY - upL - 1.2]], true);
      S.group({ clipPath: faceClip }, () => S.path(d, { ...S.tone(G.beard > 0.5 ? 3 : 2, 's'), opacity: 0.85 }));
      return;
    }
    if (!beard) return;
    const tone = S.tone(beardLevel, 'v');
    const st1 = S.stroke(S.w(0.35));
    if (beard === 'full' || beard === 'short') {
      const vol = beard === 'full' ? 2.2 + G.beard * 1.6 : 0.6;
      const outer = beardRegion(vol);
      // the mouth stays clear
      const mouthHole = ellipse(cx, mouthY + loL * 0.4, mw * 0.85, loL + 0.9);
      S.path(curve(outer, true) + mouthHole, { ...S.tone(beard === 'short' ? Math.max(1, beardLevel - 1) : beardLevel, 'v'), fillRule: 'evenodd' });
      if (!lo) S.path(curve(bumpy(outer.slice(2, -2), beard === 'full' ? 0.5 : 0.25, 1.6)), st1);
    }
    const mustache = beard !== 'short' && beard !== 'full' || beard === 'full';
    if (mustache) {
      const ext = beard === 'walrus' ? 1.6 : beard === 'handlebar' ? 0.8 : beard === 'pencil' ? 0 : 0.5;
      const droop = beard === 'walrus' ? 2.4 : beard === 'pencil' ? 0 : 0.4;
      const topY = beard === 'pencil' ? mouthY - upL - 0.5 : noseY + 1.6;
      const lowY = beard === 'walrus' ? mouthY + 0.8 : mouthY - 0.15;
      const R: Pt[] = [[cx + nw * 0.25, topY], [cx + nw * 0.95, topY + (beard === 'pencil' ? 0.2 : 0.3)], [cx + mw + ext, mouthY + droop], [cx + mw * 0.5, lowY + 0.1]];
      if (beard === 'pencil') {
        for (const g of [-1, 1]) S.path(cut([[cx + g * 0.8, mouthY - upL - 0.2], [cx + g * mw * 0.5, mouthY - upL - 0.35], [cx + g * (mw - 0.2), mouthY - 0.3]], S.w(0.75), 0.5), { fill: INK, fillOpacity: 0.85 });
      } else {
        const d = curve([...mir(R).reverse(), [cx, lowY + 0.2], ...R, [cx, topY + 0.3]], true);
        S.path(d, tone);
        S.path(d, S.stroke(S.w(0.3)));
        if (hi) for (let i = -4; i <= 4; i++) {
          const x = cx + (i / 4) * (mw + ext * 0.6);
          S.path(poly([[x, topY + 0.6], [x + Math.sign(i) * 0.5, lowY - 0.2 + Math.abs(i) * 0.12 * droop]], false), S.stroke(0.2, { stroke: beardLevel >= 3 ? PAPER : INK, opacity: 0.6 }));
        }
      }
      if (beard === 'handlebar') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 0.6), mouthY + 0.3], [cx + g * (mw + 2.6), mouthY - 0.2], [cx + g * (mw + 3.2), mouthY - 2.2]], S.w(0.9), 0.25), { fill: INK });
      if (beard === 'horseshoe') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 0.4), mouthY], [cx + g * (mw + 0.9), mouthY + loL + 2], [cx + g * (mw + 1), chinY - H * 0.03]], S.w(1.6), 0.4), tone);
    }
    if (beard === 'goatee') {
      const d = curve([[cx - mw * 0.7, mouthY + loL + 0.6], [cx, mouthY + loL + 0.9], [cx + mw * 0.7, mouthY + loL + 0.6], [cx + hwChin * 1.05, chinY - 1], [cx, chinY + 0.8], [cx - hwChin * 1.05, chinY - 1]], true);
      S.path(d, tone);
      S.path(d, S.stroke(S.w(0.3)));
    }
  }

  function hairOuter(g: number, v: number): Pt[] {
    const X = (dx: number) => cx + g * dx;
    const o: Pt[] = [
      [X(hwTemple * 0.42 + v * 0.1), top - v * 0.92],
      [X(hwTemple * 0.86 + v * 0.34 + spec.wide * 0.5), top + H * 0.06 - v * 0.22],
      [X(hwTemple + v * 0.3 + spec.wide), top + H * 0.22],
    ];
    if (!spec.cover) {
      o.push([X(hwTemple + v * 0.14 + spec.wide * 0.7), top + H * 0.33]);
      o.push([X(hwTemple * 0.99), spec.ends]);
    } else {
      o.push([X(hwCheek + 1.2 + spec.wide * 0.9), eyeY]);
      if (spec.ends > jawY + 2) o.push([X(Math.max(hwJaw + 2.5, neckW + 4) + spec.wide * 0.8), lerp(eyeY, spec.ends, 0.55)]);
      o.push([X(Math.max(hwJaw, neckW + 2) + 2 + spec.wide * 0.7 + spec.endsOut), spec.ends]);
    }
    return o;
  }

  function hairInner(g: number): Pt[] {
    const X = (dx: number) => cx + g * dx;
    const i: Pt[] = [];
    if (!spec.cover) {
      i.push([X(hwTemple * 0.9), spec.ends]);
      i.push([X(hwTemple * 0.9), top + H * 0.3]);
    } else {
      const endX = spec.ends > chinY ? neckW + 0.8 : lerp(hwCheek, hwJaw, c01((spec.ends - eyeY) / Math.max(1, jawY - eyeY))) - 1.2;
      i.push([X(endX + spec.endsOut * 0.4), spec.ends - (spec.endsOut > 2 ? 1.5 : 0)]);
      if (spec.ends > chinY) i.push([X(hwJaw * 0.94), jawY]);
      i.push([X(hwCheek * 0.93), eyeY]);
      i.push([X(hwTemple * 0.88), top + H * 0.27]);
    }
    if (spec.fringe) {
      i.push([X(hwTemple * 0.84), spec.fringe - 0.8]);
      i.push([X(hwTemple * 0.42), spec.fringe + 0.2]);
    } else {
      i.push([X(hwTemple * spec.hlTx), spec.hlT]);
      i.push([X(hwTemple * 0.3), lerp(spec.hlT, spec.hl, 0.78)]);
    }
    return i;
  }

  function drawHair() {
    const level = hairLevel - (rec > 0.4 && !spec.bald ? 1 : 0);
    const fill = S.tone(Math.max(1, level), 'v');
    const below = hat ? S.clip('hb', poly([[0, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, 120], [0, 120]])) : undefined;
    S.group({ clipPath: below }, () => {
      if (spec.bald) {
        for (const g of [-1, 1]) {
          const X = (dx: number) => cx + g * dx;
          const d = curve([[X(hwTemple * 0.99), spec.ends], [X(hwTemple + 0.7 + spec.vol * 0.2), top + H * 0.3], [X(hwTemple * 0.92 + 0.4), top + H * 0.16], [X(hwTemple * 0.84), top + H * 0.23], [X(hwTemple * 0.88), spec.ends - 0.5]], true);
          S.path(d, fill);
          S.path(d, S.stroke(ow * 0.6));
        }
        // the shine of the scalp
        if (!lo) S.path(curve([[cx - hwTemple * 0.5, top + H * 0.07], [cx - hwTemple * 0.2, top + H * 0.025], [cx + hwTemple * 0.15, top + H * 0.03]]), S.stroke(S.w(0.3), { opacity: 0.5 }));
        return;
      }
      const vR = spec.vol * (spec.part === 1 ? 0.85 : spec.part === -1 ? 1.12 : 1);
      const vL = spec.vol * (spec.part === -1 ? 0.85 : spec.part === 1 ? 1.12 : 1);
      const oR = hairOuter(1, vR), oL = hairOuter(-1, vL);
      const iR = hairInner(1), iL = hairInner(-1);
      const pk = spec.part ?? 0;
      const topC: Pt = [cx - pk * 1.2, top - spec.vol];
      const hlC: Pt = [cx + pk * hwTemple * 0.1, spec.fringe ? spec.fringe + 0.4 : spec.hl + (spec.part === 0 ? 0.7 : 0)];
      let outer: Pt[] = [...oR.slice().reverse(), topC, ...oL];
      if (spec.scallop > 0) outer = bumpy(outer, spec.scallop, 2.4);
      const loop: Pt[] = [...outer, ...iL, hlC, ...iR.slice().reverse()];
      const d = spec.scallop > 0 ? poly(outer) .slice(0, -1) + curve([outer[outer.length - 1], ...iL, hlC, ...iR.slice().reverse(), outer[0]]).replace(/^M[^C]*/, '') + 'Z' : curve(loop, true);
      S.path(d, fill);
      // texture
      if (!lo) {
        const clip = S.clip('h', d);
        S.group({ clipPath: clip }, () => hairTexture(oL, oR, iL, iR, topC, hlC));
      }
      S.path(d, S.stroke(ow * 0.75));
      if (spec.part !== null && spec.part !== undefined && !lo && spec.tex !== 'curl' && spec.tex !== 'crop') {
        const px = cx + pk * hwTemple * 0.42;
        S.path(curve([[px, spec.hl + 0.3], [px + pk * 0.5, lerp(spec.hl, top - spec.vol, 0.55)], [px + pk * 0.9, top - spec.vol * 0.85]]), S.stroke(S.w(0.5), { stroke: PAPER }));
      }
      if (spec.braids) for (const g of [-1, 1]) for (let i = 0; i < 6; i++) {
        const y = eyeY + H * 0.05 + i * 3.2, x = cx + g * (hwJaw + 1.6 + i * 0.35);
        S.path(ellipse(x, y, 1.6, 1.9), { ...fill, stroke: INK, strokeWidth: f1(ow * 0.6) });
      }
    });
  }

  function hairTexture(oL: Pt[], oR: Pt[], iL: Pt[], iR: Pt[], topC: Pt, hlC: Pt) {
    const light = hairLevel >= 3; // dark hair is cut with light lines, fair hair with dark ones
    const col = light ? PAPER : INK;
    const w = hi ? 0.28 : S.px(0.7);
    if (spec.tex === 'crop') { S.path(curve([...oR.slice().reverse(), topC, ...oL], false), S.stroke(hi ? 0.5 : S.px(1), { opacity: 0.3 })); return; }
    if (spec.tex === 'curl') {
      const n = hi ? 70 : 26;
      const x0 = cx - hwTemple - spec.wide - spec.vol, x1 = cx + hwTemple + spec.wide + spec.vol;
      const y0 = top - spec.vol, y1 = spec.cover ? spec.ends : top + H * 0.35;
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, hash(seed + i * 13)), y = lerp(y0, y1, hash(seed + i * 29 + 5)), r = 0.7 + hash(seed + i * 7) * 0.9;
        const a = hash(seed + i * 3) * Math.PI * 2;
        S.path(`M${f1(x + Math.cos(a) * r)} ${f1(y + Math.sin(a) * r)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(x + Math.cos(a + 4) * r)} ${f1(y + Math.sin(a + 4) * r)}`, S.stroke(w, { stroke: col, opacity: 0.8 }));
      }
      return;
    }
    // strands that run from the parting or the crown down each side, between the outline and the hairline
    const pk = spec.part ?? 0;
    const partX = cx + pk * hwTemple * 0.42;
    const sides: [Pt[], Pt[]][] = [];
    if (spec.part === null) {
      // combed back: lines from the hairline up over the crown
      const n = hi ? 11 : 5;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = lerp(cx - hwTemple * 0.9, cx + hwTemple * 0.9, t);
        S.path(curve([[x, spec.hl + 1.2 + Math.abs(t - 0.5) * 3], [lerp(x, cx, 0.3), lerp(spec.hl, top - spec.vol, 0.6)], [lerp(x, cx, 0.55), top - spec.vol + 0.3]]), S.stroke(w, { stroke: col, opacity: 0.85 }));
      }
      for (const g of [-1, 1]) sides.push([(g === 1 ? oR : oL).slice(2), (g === 1 ? iR : iL).slice().reverse().slice(-3).reverse()]);
    } else {
      const startTop: Pt = [partX + pk * 0.6, top - spec.vol * 0.9];
      const startHl: Pt = [partX, spec.hl + 0.5];
      for (const g of [-1, 1]) {
        const outer = g === 1 ? oR : oL, inner = (g === 1 ? iR : iL).slice().reverse(); // inner: from the hairline outward
        const far = g === -pk || pk === 0;
        const o = far ? [startTop, topC, ...outer] : [startTop, ...outer];
        const i = far ? [startHl, hlC, ...inner] : [startHl, ...inner];
        sides.push([o, i]);
      }
    }
    const n = hi ? 9 : 4;
    for (const [o, i] of sides) {
      const A = along(o, 6), B = along(i, 6);
      const m = Math.min(A.length, B.length);
      const a = resample(A, m), b = resample(B, m);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        let pts = a.map((p, j) => [lerp(p[0], b[j][0], t), lerp(p[1], b[j][1], t)] as Pt);
        if (spec.tex === 'wave') pts = offset(pts, (u) => Math.sin(u * Math.PI * 5 + k * 0.4) * 0.8);
        S.path(poly(pts, false), S.stroke(w * (light ? 1 : lerp(1.1, 0.7, t)), { stroke: col, opacity: light ? 0.75 : 0.9 }));
      }
    }
  }

  function drawHat() {
    if (!hat) {
      if (mk('mourning') && !male && adult) {
        // a black veil over the hair, falling to the shoulders
        const R: Pt[] = [[cx + hwTemple * 0.5, top - spec.vol - 1.8], [cx + hwTemple + spec.vol * 0.4 + spec.wide + 2.5, top + H * 0.15], [cx + hwCheek + 3.5, eyeY + H * 0.1], [cx + hwJaw + 4, chinY], [cx + neckW + 7, nb + 6], [cx + sh * 0.7, nb + 14]];
        const Ri: Pt[] = [[cx + neckW * 1.15, nb + 4], [cx + hwJaw * 0.98, jawY - 1], [cx + hwCheek * 0.97, eyeY], [cx + hwTemple * 0.9, top + H * 0.22], [cx + hwTemple * 0.4, spec.hl - 0.5]];
        const loop = curve([...mir(R).reverse(), [cx, top - spec.vol - 2.6], ...R, ...Ri, [cx, spec.hl - 1], ...mir(Ri).reverse()], true);
        S.path(loop, { ...S.tone(4, 'x'), opacity: 0.92 });
        S.path(loop, S.stroke(ow * 0.7));
      }
      return;
    }
    const tilt = (rr(22) - 0.5) * 6;
    const tr = `rotate(${f1(tilt)} ${cx} ${f1(brimY)})`;
    const hatLevel = rr(23) < 0.6 ? 3 : 2;
    const bw = hwTemple + 1.2;
    S.group({ transform: tr }, () => {
      if (hat === 'fedora' || hat === 'homburg') {
        const y = brimY;
        const crownTop = top - (hat === 'homburg' ? 8.5 : 7.2);
        const crown: Pt[] = [[cx - bw, y], [cx - bw * 0.99, y - 5.5], [cx - bw * 0.72, crownTop], [cx - 1.6, crownTop + (hat === 'homburg' ? 1.6 : 1.2)], [cx + 1.6, crownTop + (hat === 'homburg' ? 1.6 : 1.2)], [cx + bw * 0.72, crownTop], [cx + bw * 0.99, y - 5.5], [cx + bw, y]];
        S.path(curve(crown) + 'Z', S.tone(hatLevel, 'x'));
        S.path(curve(crown), S.stroke(ow));
        if (!lo) {
          S.path(curve([[cx - 2.4, crownTop + 0.8], [cx - 1.3, lerp(crownTop, y, 0.5)], [cx - 1.6, y - 3]]), S.stroke(S.w(0.3)));
          S.path(curve([[cx + 2.4, crownTop + 0.8], [cx + 1.3, lerp(crownTop, y, 0.5)], [cx + 1.6, y - 3]]), S.stroke(S.w(0.3)));
          S.path(poly([[cx + bw * 0.35, crownTop + 1], [cx + bw * 0.98, crownTop + 1], [cx + bw * 0.98, y], [cx + bw * 0.4, y]]), S.tone(1, 'a'));
        }
        // the band
        S.path(poly([[cx - bw, y + 0.2], [cx - bw * 0.995, y - 2.4], [cx + bw * 0.995, y - 2.4], [cx + bw, y + 0.2]]), S.tone(4, 'x'));
        if (mk('pocket') && dress === 'press') S.path(poly([[cx + bw * 0.3, y - 2.2], [cx + bw * 0.62, y - 2.6], [cx + bw * 0.65, y - 5.4], [cx + bw * 0.34, y - 5]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.25)) });
        // the brim, snapped down in front (or curled, on a homburg)
        const bx = bw + (hat === 'homburg' ? 7 : 8.5);
        const curl = hat === 'homburg' ? -2.2 : 0.6;
        const brim: Pt[] = [[cx - bx, y + curl], [cx - bw * 0.7, y - 1.6], [cx, y - 1.9], [cx + bw * 0.7, y - 1.6], [cx + bx, y + curl], [cx + bw * 0.75, y + 2.6], [cx, y + (hat === 'homburg' ? 2.6 : 4)], [cx - bw * 0.75, y + 2.6]];
        S.path(curve(brim, true), S.tone(hatLevel + 1, 'x'));
        S.path(curve(brim, true), S.stroke(ow));
        if (hat === 'homburg' && !lo) S.path(curve(brim.slice(4).concat([brim[0]])), S.stroke(S.w(0.7)));
      } else if (hat === 'cap') {
        const y = brimY;
        const crown: Pt[] = [[cx - hwTemple - 2.4, y + 0.5], [cx - hwTemple - 3.4, y - 3.4], [cx - hwTemple * 0.45, top - 3.2], [cx + hwTemple * 0.6, top - 3.6], [cx + hwTemple + 3.6, y - 3], [cx + hwTemple + 2.4, y + 0.5]];
        S.path(curve(crown, true), S.pat('check', 3));
        S.path(curve(crown, true), S.stroke(ow));
        S.path(curve([[cx - hwTemple * 0.8, y - 0.2], [cx, y + 4.2], [cx + hwTemple * 0.8, y - 0.2]], true), S.tone(4, 'x'));
        S.path(curve([[cx - hwTemple * 0.8, y - 0.2], [cx, y + 4.2], [cx + hwTemple * 0.8, y - 0.2]], true), S.stroke(ow * 0.9));
        if (!lo) S.path(curve([[cx - hwTemple * 0.5, y - 1.2], [cx + 0.5, top - 1.4], [cx + hwTemple * 0.9, y - 2]]), S.stroke(S.w(0.3)));
      } else if (hat === 'police') {
        const y = brimY;
        const w0 = hwTemple + 1;
        S.path(poly([[cx - w0, y - 3.6], [cx - w0 - 3.8, top - 4.6], [cx + w0 + 3.8, top - 4.6], [cx + w0, y - 3.6]]), S.tone(3, 'x'));
        S.path(poly([[cx - w0, y - 3.6], [cx - w0 - 3.8, top - 4.6], [cx + w0 + 3.8, top - 4.6], [cx + w0, y - 3.6]]), S.stroke(ow));
        S.path(poly([[cx - w0, y + 0.3], [cx - w0, y - 3.6], [cx + w0, y - 3.6], [cx + w0, y + 0.3]]), S.tone(4, 'x'));
        S.path(poly([[cx - w0, y + 0.3], [cx - w0, y - 3.6], [cx + w0, y - 3.6], [cx + w0, y + 0.3]]), S.stroke(ow));
        const visor = curve([[cx - w0 * 0.85, y], [cx, y + 4.4], [cx + w0 * 0.85, y]], true);
        S.path(visor, { fill: INK });
        if (!lo) S.path(curve([[cx - w0 * 0.5, y + 1.4], [cx, y + 2.9], [cx + w0 * 0.3, y + 1.8]]), S.stroke(S.w(0.35), { stroke: PAPER, opacity: 0.8 }));
        const by = y - 7.4;
        S.path(poly([[cx - 1.8, by - 1.6], [cx + 1.8, by - 1.6], [cx + 1.6, by + 1], [cx, by + 2.2], [cx - 1.6, by + 1]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
      } else if (hat === 'cloche') {
        const y = brimY;
        const R: Pt[] = [[cx + hwTemple * 0.6, top - 3.4], [cx + hwTemple + 2.8, top + H * 0.12], [cx + hwTemple + 3, y - 0.5]];
        const d = curve([...mir(R).reverse(), ...R, [cx + hwTemple * 0.5, y + 0.6], [cx, y + 1.2], [cx - hwTemple * 0.5, y + 0.6]], true);
        S.path(d, S.tone(hatLevel, 'x'));
        S.path(d, S.stroke(ow));
        const by = top + H * 0.24;
        S.path(curve([[cx - hwTemple - 2.9, by + 0.4], [cx, by - 0.6], [cx + hwTemple + 2.9, by + 0.4], [cx + hwTemple + 2.9, by - 1.8], [cx, by - 2.9], [cx - hwTemple - 2.9, by - 1.8]], true), S.tone(4, 'x'));
        if (!lo) S.path(ellipse(cx + hwTemple * 0.85, by - 0.9, 1.8, 1.4), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
      } else if (hat === 'tilt') {
        const g = rr(24) < 0.5 ? -1 : 1;
        const hx = cx + g * hwTemple * 0.45, hy = top - spec.vol * 0.6;
        S.group({ transform: `rotate(${g * 14} ${f1(hx)} ${f1(hy)})` }, () => {
          S.path(ellipse(hx, hy, 7.5, 2.2), S.tone(4, 'x'));
          S.path(ellipse(hx, hy, 7.5, 2.2), S.stroke(ow * 0.8));
          S.path(curve([[hx - 4, hy - 0.5], [hx - 3.5, hy - 4.2], [hx + 3.5, hy - 4.2], [hx + 4, hy - 0.5]]) + 'Z', S.tone(3, 'x'));
          S.path(curve([[hx - 4, hy - 0.5], [hx - 3.5, hy - 4.2], [hx + 3.5, hy - 4.2], [hx + 4, hy - 0.5]]), S.stroke(ow * 0.8));
          if (!lo) S.path(curve([[hx + 3, hy - 3.5], [hx + 6, hy - 8], [hx + 9, hy - 9.5]]), S.stroke(S.w(0.45)));
        });
      } else if (hat === 'pillbox') {
        const hy = top - spec.vol * 0.5;
        const d = poly([[cx - 7, hy + 1.2], [cx - 7.4, hy - 5], [cx + 7.4, hy - 5], [cx + 7, hy + 1.2]]);
        S.path(d, S.tone(2, 'x'));
        S.path(d, S.stroke(ow * 0.8));
        S.path(ellipse(cx, hy - 5, 7.4, 1.3), { fill: PAPER, stroke: INK, strokeWidth: f1(ow * 0.7) });
      }
    });
  }

  function drawGlasses() {
    if (!mk('glasses')) return;
    const gs = st;
    const kind = gs < 1935 ? 'round' : gs < 1950 ? 'shell' : gs < 1966 ? (male ? 'browline' : 'cateye') : gs < 1986 ? 'large' : gs < 2000 ? 'oval' : 'rect';
    const rx = ew * (kind === 'round' ? 1.22 : kind === 'large' ? 1.5 : kind === 'rect' ? 1.3 : 1.35);
    const ry = ew * (kind === 'round' ? 1.22 : kind === 'large' ? 1.32 : kind === 'rect' ? 0.78 : kind === 'oval' ? 0.95 : 1.05);
    const fw = kind === 'round' ? 0.32 : kind === 'shell' || kind === 'browline' || kind === 'cateye' ? 0.75 : kind === 'large' ? 0.55 : 0.4;
    const sw = lo ? S.px(1) : Math.max(fw, S.px(0.85));
    for (const g of [-1, 1] as const) {
      const ex = cx + g * eyeDX, ey = eyeY + 0.3;
      let d: string;
      if (kind === 'rect') d = `M${f1(ex - rx)} ${f1(ey - ry)}h${f1(rx * 2)}v${f1(ry * 2)}h${f1(-rx * 2)}Z`;
      else if (kind === 'cateye') d = curve([[ex - g * rx, ey - ry * 0.4], [ex, ey - ry * 0.95], [ex + g * rx * 1.15, ey - ry * 1.15], [ex + g * rx * 0.9, ey + ry * 0.5], [ex, ey + ry * 0.9], [ex - g * rx * 0.95, ey + ry * 0.4]], true);
      else d = ellipse(ex, ey, rx, ry);
      if (!lo) S.path(d, { fill: PAPER, fillOpacity: 0.12 });
      S.path(d, S.stroke(sw, { fill: 'none' }));
      if (kind === 'browline' && !lo) S.path(curve([[ex - rx * 1.02, ey - ry * 0.25], [ex, ey - ry * 1.1], [ex + rx * 1.02, ey - ry * 0.25]]), S.stroke(1.3));
      // the temple arms, back to the ears
      S.path(poly([[ex + g * rx, ey - ry * 0.35], [cx + g * (hwCheek + 0.4), eyeY - 0.6]], false), S.stroke(sw * 0.8));
      if (hi) S.path(poly([[ex - rx * 0.4, ey - ry * 0.1], [ex - rx * 0.05, ey - ry * 0.5]], false), S.stroke(0.35, { stroke: PAPER, opacity: 0.9 }));
    }
    // the bridge
    S.path(curve([[cx - eyeDX + rx * 0.98, eyeY - ry * 0.2], [cx, eyeY - ry * 0.55], [cx + eyeDX - rx * 0.98, eyeY - ry * 0.2]]), S.stroke(sw));
  }

  // ------------------------------------------------------------ clothes

  function drawClothes() {
    const bodyR: Pt[] = [[cx + neckW * 1.1, nb - 4], [cx + sh * 0.55, nb + (padded ? 1.5 : 2.5)], [cx + sh * (padded ? 0.94 : 0.88), nb + (padded ? 5 : 7)], [cx + sh, nb + 15], [cx + sh + 1, 124]];
    const bodyD = curve([...mir(bodyR).reverse(), ...bodyR], true);
    const body = (fill: SVGProps<SVGPathElement>) => { S.path(bodyD, fill); S.path(curve([...mir(bodyR).reverse(), ...bodyR]), S.stroke(ow)); };
    const shade = (level = 2) => S.group({ clipPath: S.clip('bd', bodyD) }, () => S.path(poly([[cx + sh * 0.5, nb - 6], [cx + sh + 4, nb - 6], [cx + sh + 4, 124], [cx + sh * 0.62, 124]]), S.tone(level, 'a')));
    const r = rr(70), r2 = rr(71);
    const vy = (depth: number) => Math.min(123, nb + depth);

    // a jacket over a shirt and tie
    const jacket = (o: { level: number; pat?: string; lapel: number; peak?: boolean; depth: number; collar: number; tie: 'tie' | 'bow' | 'loose' | 'none' | 'open'; tieW?: number; tiePat?: string; vest?: boolean; pocket?: boolean; shirt?: 'white' | 'dark' | 'turtle' | 'tee'; sport?: boolean }) => {
      body(o.pat ? S.pat(o.pat, o.level) : S.tone(o.level, 'x'));
      shade(1);
      const vb = vy(o.depth);
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.8], [cx + tw + 0.6, nb - 4.8], [cx + tw + 1.6, nb + 3], [cx, vb], [cx - tw - 1.6, nb + 3]];
      const shirtFill = o.shirt === 'dark' || o.shirt === 'turtle' ? S.tone(4, 'x') : { fill: PAPER };
      S.path(poly(V), shirtFill);
      if (o.vest) {
        const vestV: Pt[] = [[cx - tw * 0.72, nb - 1], [cx, nb + 11], [cx + tw * 0.72, nb - 1]];
        S.path(poly([[cx - tw - 1.6, nb + 3], ...vestV, [cx + tw + 1.6, nb + 3], [cx, vb]]), S.tone(Math.min(4, o.level + 1), 'b'));
        if (!lo) for (let i = 0; i < 3; i++) S.dot(cx, nb + 13 + i * 3.2, 0.45, { fill: PAPER, stroke: INK, strokeWidth: 0.2 });
      }
      if (o.shirt === 'turtle') {
        S.path(poly([[cx - neckW * 1.1, nb - 9], [cx + neckW * 1.1, nb - 9], [cx + neckW * 1.2, nb + 1], [cx - neckW * 1.2, nb + 1]]), S.tone(4, 'x'));
        if (!lo) for (let i = 0; i < 3; i++) S.path(poly([[cx - neckW * 1.1, nb - 8 + i * 2.6], [cx + neckW * 1.1, nb - 8 + i * 2.6]], false), S.stroke(S.w(0.3), { stroke: PAPER, opacity: 0.6 }));
      }
      if (o.shirt === 'tee') S.path(curve([[cx - tw - 0.4, nb - 4.4], [cx, nb + 1.5], [cx + tw + 0.4, nb - 4.4]]), S.stroke(S.w(0.6)));
      // the tie
      if (o.tie === 'tie' || o.tie === 'loose') {
        const tw2 = o.tieW ?? 3.4;
        const loose = o.tie === 'loose' ? 1.6 : 0;
        const tieClip = S.clip('t', poly(o.vest ? [[cx - tw * 0.72, nb - 5], [cx + tw * 0.72, nb - 5], [cx + tw * 0.72, nb - 1], [cx, nb + 11], [cx - tw * 0.72, nb - 1]] : V));
        S.group({ clipPath: tieClip }, () => {
          const knot: Pt[] = [[cx - 1.8, nb - 1.6 + loose], [cx + 1.8, nb - 1.6 + loose], [cx + 1.3, nb + 2.4 + loose], [cx - 1.3, nb + 2.4 + loose]];
          const blade: Pt[] = [[cx - 1.3, nb + 2.4 + loose], [cx + 1.3, nb + 2.4 + loose], [cx + tw2, nb + 30], [cx - tw2, nb + 30]];
          const tf = o.tiePat ? S.pat(o.tiePat, 3) : S.tone(4, 'x');
          S.path(poly(blade), tf); S.path(poly(blade), S.stroke(S.w(0.3)));
          S.path(poly(knot), tf); S.path(poly(knot), S.stroke(S.w(0.3)));
        });
      }
      // the shirt collar
      if (o.tie !== 'none' && o.shirt !== 'turtle' && o.shirt !== 'tee') {
        const cl = o.collar;
        const spread = o.tie === 'open' ? 3.2 : 0;
        for (const g of [-1, 1]) {
          const leaf: Pt[] = [[cx + g * (tw + 0.3), nb - 5.4], [cx + g * (1.7 + spread * 0.4), nb + 1 + (o.tie === 'loose' ? 1.4 : 0)], [cx + g * (3.8 + cl * 0.45 + spread), nb + 3.8 + cl], [cx + g * (tw + 1.6 + spread * 0.6), nb + 1.2]];
          S.path(poly(leaf), { fill: o.shirt === 'dark' ? undefined : PAPER, ...(o.shirt === 'dark' ? S.tone(4, 'x') : {}) });
          S.path(poly(leaf), S.stroke(S.w(0.35)));
        }
        if (o.tie === 'open') S.path(poly([[cx - 1.4, nb + 0.6], [cx + 1.4, nb + 0.6], [cx, nb + 7]]), { fill: PAPER }); // the throat
        if (o.tie === 'bow') {
          const bow = poly([[cx - 4, nb - 2.2], [cx - 0.8, nb - 0.6], [cx - 4, nb + 1.6]]) + poly([[cx + 4, nb - 2.2], [cx + 0.8, nb - 0.6], [cx + 4, nb + 1.6]]);
          S.path(bow, S.tone(4, 'x'));
          S.path(bow, S.stroke(S.w(0.3)));
          S.path(ellipse(cx, nb - 0.3, 0.9, 1.2), { fill: INK });
        }
      }
      // the lapels
      for (const g of [-1, 1] as const) {
        const X = (dx: number) => cx + g * dx;
        const gorgeY = nb + 6 + (st >= 1968 && st < 1980 ? 2 : 0);
        const notch: Pt = [X(tw + 1.6 + o.lapel), gorgeY + (o.peak ? -2.6 : 0)];
        const lap: Pt[] = [[X(tw + 1.6), nb + 3], notch, [X(o.lapel * 0.45 + 1.4), vb - 2.5], [X(0.2), vb]];
        S.path(poly(lap), o.pat ? S.pat(o.pat, o.level) : S.tone(o.level, 'b'));
        S.path(poly(lap), S.stroke(S.w(0.4)));
        // the collar of the jacket above the notch
        const col: Pt[] = [[X(tw + 0.4), nb - 5], [X(tw + 1.6 + o.lapel * (o.peak ? 0.55 : 0.75)), gorgeY - (o.peak ? 2.2 : 1.4)], [X(tw + 1.6), nb + 3]];
        S.path(poly(col), S.tone(o.level, 'b'));
        S.path(poly(col), S.stroke(S.w(0.35)));
        if (hi && o.lapel > 3) S.path(poly([[X(tw + 2.2), nb + 4.2], [X(0.8), vb - 1]], false), S.stroke(0.25, { stroke: PAPER, opacity: 0.6 }));
      }
      if (!lo) S.dot(cx + 0.8, vb + 2.4, 0.75, { fill: INK });
      if (o.pocket) {
        const x = cx + sh * 0.48, y = nb + 19;
        S.path(poly([[x - 2.4, y], [x - 1.4, y - 2], [x - 0.4, y - 0.7], [x + 0.6, y - 2.3], [x + 1.7, y]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
        S.path(poly([[x - 3, y + 0.1], [x + 2.6, y - 0.2]], false), S.stroke(S.w(0.4)));
      }
      if (o.sport && dress === 'boss' && st < 1960 && rr(72) < 0.25 && !lo) S.dot(cx - tw - 3.5, nb + 9, 1.1, { fill: PAPER, stroke: INK, strokeWidth: 0.3 });
    };

    const era = st < 1915 ? 0 : st < 1935 ? 1 : st < 1950 ? 2 : st < 1966 ? 3 : st < 1980 ? 4 : st < 1992 ? 5 : 6;
    const lapelW = [4.5, 5.5, 8, 5.5, 9.5, 7, 5.5][era];
    const tieW = [2.8, 3.2, 4.6, 3, 5.6, 3.6, 4][era];
    const depth = [20, 22, 27, 25, 29, 28, 26][era];
    const collar = [2.2, 3.2, 4.2, 3, 7, 4, 3.6][era];
    const tiePat = era === 2 || era === 4 ? (r < 0.5 ? 'stripe' : 'dots') : era === 1 && r < 0.3 ? 'stripe' : undefined;
    const pocket = mk('pocket');

    if (child) {
      if (male) {
        body(st < 1960 ? (r < 0.5 ? S.tone(2, 'x') : { fill: PAPER }) : S.tone(r < 0.5 ? 1 : 2, 'b'));
        shade(1);
        for (const g of [-1, 1]) S.path(poly([[cx + g * (neckW + 0.2), nb - 4.5], [cx + g * 1.2, nb + 1.6], [cx + g * 5.5, nb + 3.4], [cx + g * (neckW + 1.6), nb]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
        if (st < 1950 && r2 < 0.6) for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.42, nb + 1], [cx + g * sh * 0.48, 124]], false), S.stroke(S.w(1.4)));
      } else {
        body(st < 1965 ? S.pat(r < 0.5 ? 'dots' : 'check', 2) : S.tone(r < 0.5 ? 1 : 2, 'b'));
        shade(1);
        for (const g of [-1, 1]) S.path(curve([[cx + g * (neckW + 0.2), nb - 4], [cx + g * 0.6, nb + 0.5], [cx + g * 4.5, nb + 4.4], [cx + g * (neckW + 2.6), nb + 1.5]], true), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
      }
      return;
    }

    if (!male) { drawWomen(); return; }

    switch (dress) {
      case 'boss':
        jacket({ level: 4, pat: (era === 2 || era === 5) && r < 0.5 ? 'pin' : undefined, lapel: lapelW + 1, peak: era === 2 || era === 5 || r < 0.3, depth, collar, tie: era >= 6 && r2 < 0.3 ? 'open' : 'tie', tieW, tiePat: era === 4 ? undefined : tiePat, vest: era <= 1 && r2 < 0.7, pocket, sport: true });
        break;
      case 'suit':
        jacket({ level: r < 0.5 ? 3 : 2, pat: era === 2 && r2 < 0.3 ? 'pin' : undefined, lapel: lapelW, peak: era === 2 && r2 < 0.5, depth, collar, tie: 'tie', tieW, tiePat, vest: era <= 1 && r2 < 0.5, pocket });
        break;
      case 'agent':
        jacket({ level: 4, lapel: Math.min(lapelW, 5), depth: depth - 2, collar: Math.min(collar, 3.4), tie: 'tie', tieW: Math.min(tieW, 3), pocket: pocket && r < 0.4 });
        break;
      case 'detective':
        if (era >= 2 && era <= 3 && r < 0.4) {
          // a trench coat over the suit
          jacket({ level: 1, lapel: lapelW + 3, peak: true, depth: depth + 2, collar, tie: 'loose', tieW, tiePat });
        } else jacket({ level: 2, pat: r2 < 0.4 ? 'check' : undefined, lapel: lapelW, depth, collar, tie: 'loose', tieW, tiePat });
        break;
      case 'press':
        jacket({ level: 2, pat: r < 0.6 ? 'check' : undefined, lapel: lapelW, depth, collar, tie: era >= 5 && r2 < 0.5 ? 'open' : 'loose', tieW, tiePat });
        break;
      case 'clerk':
        if (r < 0.55) {
          // in his shirtsleeves and waistcoat
          body({ fill: PAPER });
          shade(1);
          const tw = neckW * 1.05;
          S.path(poly([[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx, nb + 12], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]]), S.tone(3, 'b'));
          S.path(poly([[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx, nb + 12], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]]), S.stroke(S.w(0.4)));
          if (!lo) for (let i = 0; i < 3; i++) S.dot(cx, nb + 14 + i * 3.4, 0.5, { fill: PAPER, stroke: INK, strokeWidth: 0.22 });
          const bow = r2 < 0.3 && era <= 3;
          const leafs = () => { for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.7, nb + 1], [cx + g * (3.8 + collar * 0.45), nb + 3.8 + collar], [cx + g * (tw + 1.6), nb + 1.2]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) }); };
          if (!bow) {
            const blade = poly([[cx - 1.3, nb + 2.4], [cx + 1.3, nb + 2.4], [cx + tieW * 0.8, nb + 11], [cx - tieW * 0.8, nb + 11]]);
            S.path(blade, S.tone(4, 'x'));
            S.path(poly([[cx - 1.8, nb - 1.6], [cx + 1.8, nb - 1.6], [cx + 1.3, nb + 2.4], [cx - 1.3, nb + 2.4]]), S.tone(4, 'x'));
            leafs();
          } else {
            leafs();
            const bw2 = poly([[cx - 4, nb - 2.2], [cx - 0.8, nb - 0.6], [cx - 4, nb + 1.6]]) + poly([[cx + 4, nb - 2.2], [cx + 0.8, nb - 0.6], [cx + 4, nb + 1.6]]);
            S.path(bw2, S.tone(4, 'x'));
          }
          // sleeve garters
          if (!lo) for (const g of [-1, 1]) S.path(poly([[cx + g * (sh - 1.5), nb + 21], [cx + g * (sh + 1), nb + 22]], false), S.stroke(S.w(1.2)));
        } else jacket({ level: 2, lapel: lapelW - 0.5, depth, collar, tie: r2 < 0.25 && era <= 3 ? 'bow' : 'tie', tieW: tieW * 0.9, vest: era <= 2 && r2 < 0.6 });
        break;
      case 'sport':
        if (era <= 2) jacket({ level: r < 0.5 ? 3 : 2, pat: r2 < 0.3 ? 'pin' : undefined, lapel: lapelW, peak: r2 < 0.3, depth, collar, tie: 'tie', tieW, tiePat: tiePat ?? 'stripe', vest: era <= 1 && r2 < 0.4, pocket });
        else if (era === 3) jacket({ level: 2, pat: r < 0.5 ? 'check' : undefined, lapel: lapelW, depth: depth + 2, collar: collar + 2, tie: 'open' });
        else if (era === 4) {
          if (r < 0.5) jacket({ level: 3, lapel: lapelW, depth: depth + 4, collar: collar + 1, tie: 'open', pocket });
          else openShirt(r2 < 0.5 ? 'dots' : 'stripe', 7);
        } else if (era === 5) jacket({ level: 3, lapel: lapelW, depth: depth + 2, collar, tie: r2 < 0.6 ? 'open' : 'tie', tieW, shirt: r2 > 0.85 ? 'dark' : 'white', pocket });
        else if (r < 0.55) track(); else leather();
        if (era >= 4 && !lo && (mk('cross') || rr(73) < 0.35)) chain();
        break;
      case 'street':
        if (era <= 2) vestOnly();
        else if (era === 3) leather('tee');
        else if (era === 4) leather();
        else if (era === 5) r < 0.5 ? track() : leather();
        else r < 0.5 ? hoodie() : track();
        break;
      case 'work':
        if (era <= 3) {
          if (r < 0.45) workShirt(true); else if (r < 0.7) jacket({ level: 3, pat: 'check', lapel: 4, depth: depth + 4, collar: collar + 1, tie: 'open' }); else workShirt(false);
        } else if (era === 4) r < 0.5 ? workShirt(false) : leather('tee');
        else r < 0.5 ? hoodie() : workShirt(false);
        break;
      case 'uniform':
        tunic();
        break;
      case 'robe':
        robe();
        break;
      case 'priest':
        cassock();
        break;
      case 'prison':
        prisonShirt();
        break;
      default:
        jacket({ level: 2, lapel: lapelW, depth, collar, tie: 'tie', tieW, tiePat });
    }

    // -------------------------------------------------------- the rest of the wardrobe

    function openShirt(p: string, cl: number) {
      body(S.pat(p, 2));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 2, nb + 9], [cx - 2, nb + 9]]), { fill: PAPER });
      for (const g of [-1, 1]) {
        const leaf: Pt[] = [[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 2.2, nb + 7], [cx + g * (7 + cl * 0.6), nb + 5 + cl], [cx + g * (tw + 3), nb + 1]];
        S.path(poly(leaf), S.pat(p, 2));
        S.path(poly(leaf), S.stroke(S.w(0.4)));
      }
    }
    function chain() {
      S.path(curve([[cx - neckW * 0.95, nb - 3.5], [cx, nb + 5.5], [cx + neckW * 0.95, nb - 3.5]]), S.stroke(S.w(0.35), { strokeDasharray: '0.5 0.35' }));
      if (mk('cross')) S.path('M' + f1(cx) + ' ' + f1(nb + 5.4) + 'v3.4M' + f1(cx - 1.1) + ' ' + f1(nb + 6.6) + 'h2.2', S.stroke(S.w(0.45)));
    }
    function track() {
      body(S.tone(r2 < 0.5 ? 3 : 2, 'b'));
      shade(1);
      const tw = neckW * 1.05;
      // a stand collar and the zip
      S.path(poly([[cx - tw - 1, nb - 6.5], [cx + tw + 1, nb - 6.5], [cx + tw + 2, nb + 1], [cx - tw - 2, nb + 1]]), S.tone(4, 'x'));
      S.path(poly([[cx - tw - 1, nb - 6.5], [cx + tw + 1, nb - 6.5], [cx + tw + 2, nb + 1], [cx - tw - 2, nb + 1]]), S.stroke(S.w(0.35)));
      S.path(poly([[cx, nb - 6.5], [cx + 0.3, 124]], false), S.stroke(S.w(0.5), { stroke: PAPER }));
      S.path(poly([[cx, nb - 6.5], [cx + 0.3, 124]], false), S.stroke(S.w(0.2), { strokeDasharray: '0.4 0.4' }));
      for (const g of [-1, 1]) for (let i = 0; i < 2; i++) S.path(curve([[cx + g * (sh * 0.5 + i * 1.6), nb + 2.5], [cx + g * (sh * 0.85 + i * 1.4), nb + 7], [cx + g * (sh + i * 0.9 - 1.2), 124]]), S.stroke(S.w(0.7), { stroke: PAPER }));
    }
    function leather(under: 'tee' | 'shirt' = 'shirt') {
      body(S.tone(4, 'x'));
      // the shine of leather
      if (!lo) for (const g of [-1, 1]) S.path(curve([[cx + g * sh * 0.3, nb + 9], [cx + g * sh * 0.45, nb + 20], [cx + g * sh * 0.4, 124]]), S.stroke(S.w(0.6), { stroke: PAPER, opacity: 0.45 }));
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.6], [cx + tw + 0.6, nb - 4.6], [cx + tw + 3, nb + 6], [cx + 2, 124], [cx - 2, 124], [cx - tw - 3, nb + 6]];
      S.path(poly(V), { fill: PAPER });
      if (under === 'tee') S.path(curve([[cx - tw - 0.4, nb - 4.4], [cx, nb + 1.5], [cx + tw + 0.4, nb - 4.4]]), S.stroke(S.w(0.6)));
      else for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 2.2, nb + 5], [cx + g * (6.5 + collar * 0.4), nb + 4 + collar], [cx + g * (tw + 2.6), nb + 1]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
      for (const g of [-1, 1] as const) {
        const X = (dx: number) => cx + g * dx;
        const lap: Pt[] = [[X(tw + 0.4), nb - 5.6], [X(tw + 9), nb + 1], [X(tw + 7), nb + 12], [X(tw + 3), nb + 6]];
        S.path(poly(lap), S.tone(4, 'b'));
        S.path(poly(lap), S.stroke(S.w(0.4)));
      }
    }
    function hoodie() {
      body(S.tone(2, 'b'));
      shade(2);
      const tw = neckW * 1.05;
      // the hood lies behind the neck, its edge showing around it
      S.path(curve([[cx - tw - 6, nb + 4], [cx - tw - 4.5, nb - 6], [cx, nb - 7.5], [cx + tw + 4.5, nb - 6], [cx + tw + 6, nb + 4], [cx + tw, nb + 1], [cx, nb + 2.5], [cx - tw, nb + 1]], true), S.tone(3, 'b'));
      S.path(curve([[cx - tw - 6, nb + 4], [cx - tw - 4.5, nb - 6], [cx, nb - 7.5], [cx + tw + 4.5, nb - 6], [cx + tw + 6, nb + 4]]), S.stroke(S.w(0.4)));
      if (!lo) for (const g of [-1, 1]) S.path(poly([[cx + g * 2.2, nb + 2.5], [cx + g * 2.6, nb + 14]], false), S.stroke(S.w(0.4)));
    }
    function workShirt(braces: boolean) {
      body(S.tone(1, 'b'));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 1.6, nb + 7], [cx - 1.6, nb + 7]]), { fill: PAPER });
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 5.5], [cx + g * (6 + collar * 0.4), nb + 4 + collar], [cx + g * (tw + 2.4), nb + 1]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
      if (!lo) {
        S.path(poly([[cx, nb + 7], [cx, 124]], false), S.stroke(S.w(0.3)));
        for (let i = 0; i < 3; i++) S.dot(cx + 0.8, nb + 11 + i * 4.5, 0.45, { fill: PAPER, stroke: INK, strokeWidth: 0.2 });
        for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.5, nb + 13], [cx + g * sh * 0.22, nb + 13], [cx + g * sh * 0.22, nb + 19], [cx + g * sh * 0.5, nb + 19]]), S.stroke(S.w(0.3)));
      }
      if (braces) for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.34, nb - 1], [cx + g * sh * 0.3, 124]], false), S.stroke(S.w(1.8)));
    }
    function vestOnly() {
      body({ fill: PAPER });
      shade(1);
      const tw = neckW * 1.05;
      const vest: Pt[] = [[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx - 2, nb + 15], [cx + 2, nb + 15], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]];
      S.path(poly(vest), S.pat('check', 3));
      S.path(poly(vest), S.stroke(S.w(0.4)));
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 3], [cx + g * (5 + collar * 0.4), nb + 3 + collar], [cx + g * (tw + 2.4), nb + 1]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
      if (r2 < 0.5) S.path(curve([[cx - tw, nb - 3], [cx, nb + 2], [cx + tw, nb - 3], [cx + 2, nb + 6], [cx - 2.5, nb + 9]], false), S.stroke(S.w(1.4))); // a neckerchief
    }
    function tunic() {
      body(S.tone(4, 'x'));
      shade(1);
      const tw = neckW * 1.05;
      if (era <= 1) {
        S.path(poly([[cx - tw - 0.6, nb - 7], [cx + tw + 0.6, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.tone(4, 'x'));
        S.path(poly([[cx - tw - 0.6, nb - 7], [cx + tw + 0.6, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.stroke(S.w(0.35)));
        if (!lo) for (let i = 0; i < 4; i++) S.dot(cx, nb + 4 + i * 4.5, 0.8, { fill: PAPER, stroke: INK, strokeWidth: 0.25 });
      } else jacket({ level: 4, lapel: 4.5, depth: depth - 3, collar: 3, tie: 'tie', tieW: 2.8, shirt: era >= 4 ? 'white' : 'dark' });
      // the shield
      const x = cx + sh * 0.45, y = nb + 15;
      const shield = poly([[x - 2, y - 2.6], [x, y - 3.4], [x + 2, y - 2.6], [x + 1.8, y + 0.8], [x, y + 2.6], [x - 1.8, y + 0.8]]);
      S.path(shield, { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
      if (!lo) S.dot(x, y - 0.4, 0.8, { fill: 'none', stroke: INK, strokeWidth: 0.25 });
      for (const g of [-1, 1]) if (!lo) S.path(poly([[cx + g * sh * 0.55, nb + 2.5], [cx + g * sh * 0.9, nb + 6.5]], false), S.stroke(S.w(0.9), { stroke: PAPER, opacity: 0.5 }));
    }
    function robe() {
      body(S.tone(4, 'x'));
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.8], [cx + tw + 0.6, nb - 4.8], [cx + tw + 1, nb + 2], [cx, nb + 12], [cx - tw - 1, nb + 2]];
      S.path(poly(V), { fill: PAPER });
      S.path(poly([[cx - 1.3, nb + 1.6], [cx + 1.3, nb + 1.6], [cx + 2.2, nb + 13], [cx - 2.2, nb + 13]]), S.tone(4, 'x'));
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.7, nb + 1], [cx + g * 4.6, nb + 4.5], [cx + g * (tw + 1.6), nb + 1.2]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
      // the gathered folds of the gown
      if (!lo) for (let i = -3; i <= 3; i++) if (i) S.path(curve([[cx + i * 5 + Math.sign(i) * 3, nb + 4], [cx + i * 5.6 + Math.sign(i) * 3, nb + 20], [cx + i * 6 + Math.sign(i) * 3, 124]]), S.stroke(S.w(0.5), { stroke: PAPER, opacity: 0.5 }));
    }
    function cassock() {
      body(S.tone(4, 'x'));
      shade(1);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw - 0.4, nb - 7], [cx + tw + 0.4, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.tone(4, 'x'));
      // the white of the collar
      S.path(poly([[cx - 1.4, nb - 6.2], [cx + 1.4, nb - 6.2], [cx + 1.4, nb - 3.6], [cx - 1.4, nb - 3.6]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.25)) });
      if (era <= 1) S.path(poly([[cx - tw - 0.4, nb - 7], [cx + tw + 0.4, nb - 7], [cx + tw + 0.4, nb - 5.6], [cx - tw - 0.4, nb - 5.6]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.25)) });
      if (!lo && era <= 2) for (let i = 0; i < 5; i++) S.dot(cx, nb + 3 + i * 4, 0.5, { fill: PAPER, opacity: 0.7 });
      if (mk('cross') && !lo) S.path(`M${f1(cx + sh * 0.4)} ${f1(nb + 10)}v5M${f1(cx + sh * 0.4 - 1.6)} ${f1(nb + 11.6)}h3.2`, S.stroke(S.w(0.6), { stroke: PAPER }));
    }
    function prisonShirt() {
      const striped = st < 1935;
      body(striped ? S.pat('pstripe', 2) : S.tone(1, 'b'));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 1.6, nb + 6], [cx - 1.6, nb + 6]]), { fill: PAPER });
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 5], [cx + g * 6.2, nb + 5], [cx + g * (tw + 2.4), nb + 1]]), { ...(striped ? S.pat('pstripe', 2) : { fill: PAPER }), stroke: INK, strokeWidth: f1(S.w(0.35)) });
      // the number
      const x = cx + sh * 0.44, y = nb + 16;
      S.path(poly([[x - 4.6, y - 2.2], [x + 4.6, y - 2.2], [x + 4.6, y + 2.2], [x - 4.6, y + 2.2]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
      if (!lo) S.text(x, y + 1.15, String(10000 + Math.floor(rr(74) * 89999)), { textAnchor: 'middle', fontFamily: 'var(--type)', fontSize: 3.1, fill: INK });
    }

    function drawWomen() {
      const r3 = rr(75);
      const nl = outfit;
      // simpler and sturdier: draw the dress as the whole body, then lay the open neckline back over it in skin
      const R: Pt[] = [[cx + neckW * 1.12, nb - 4], [cx + sh * 0.6, nb + 2.5], [cx + sh * (padded ? 0.95 : 0.9), nb + 7], [cx + sh, nb + 15], [cx + sh + 1, 124]];
      const dressD = curve([...mir(R).reverse(), ...R], true);
      const mourning = mk('mourning');
      let fill: SVGProps<SVGPathElement>;
      let jacketOver = false;
      if (mourning) fill = S.tone(4, 'x');
      else if (dress === 'prison') fill = S.tone(1, 'b');
      else if (dress === 'lady') fill = r3 < 0.3 && (st < 1965 || st >= 1970) ? S.pat(r3 < 0.15 ? 'dots' : 'stripe', 3) : S.tone(r3 < 0.7 ? 4 : 3, 'x');
      else if (dress === 'office') { fill = S.tone(r3 < 0.5 ? 3 : 2, 'x'); jacketOver = nl.neck === 'closed'; }
      else fill = st < 1935 ? S.pat('dots', 2) : st < 1965 ? S.pat('knit', 2) : S.tone(r3 < 0.5 ? 2 : 1, 'b');
      S.path(dressD, fill);
      S.path(curve([...mir(R).reverse(), ...R]), S.stroke(ow));
      shade(1);
      // the open neckline shows skin
      if (open) {
        let pts: Pt[];
        if (nl.neck === 'v') pts = [[cx - nl.nlW, nb - 3.5], [cx, nl.nlB], [cx + nl.nlW, nb - 3.5]];
        else if (nl.neck === 'square') pts = [[cx - nl.nlW, nb - 3.5], [cx - nl.nlW * 0.92, nl.nlB], [cx + nl.nlW * 0.92, nl.nlB], [cx + nl.nlW, nb - 3.5]];
        else if (nl.neck === 'boat') pts = [[cx - nl.nlW, nb - 1.5], [cx - nl.nlW * 0.5, nb + 1.4], [cx, nl.nlB], [cx + nl.nlW * 0.5, nb + 1.4], [cx + nl.nlW, nb - 1.5]];
        else pts = [[cx - nl.nlW, nb - 3.5], [cx - nl.nlW * 0.68, nl.nlB - 2.5], [cx, nl.nlB], [cx + nl.nlW * 0.68, nl.nlB - 2.5], [cx + nl.nlW, nb - 3.5]];
        const skin = (nl.neck === 'v' || nl.neck === 'square' ? poly(pts, false) : curve(pts)) + `L${f1(cx + nl.nlW * 0.6)} ${f1(nb - 6)}L${f1(cx - nl.nlW * 0.6)} ${f1(nb - 6)}Z`;
        S.path(skin, { fill: PAPER });
        if (skinLevel) S.path(skin, S.tone(skinLevel, 's'));
        S.path(nl.neck === 'v' || nl.neck === 'square' ? poly(pts, false) : curve(pts), S.stroke(S.w(0.5)));
        // the collarbones
        if (!lo && nl.neck !== 'boat') for (const g of [-1, 1]) S.path(curve([[cx + g * 2.2, nb + 1.2], [cx + g * neckW * 0.9, nb + 0.4], [cx + g * Math.min(nl.nlW - 1, neckW * 1.6), nb + 1.4]]), S.stroke(S.w(0.25)));
      }
      if (nl.neck === 'high') {
        // a high collar of lace, or of black for mourning
        const d = poly([[cx - neckW * 1.06, nb - 9.5], [cx + neckW * 1.06, nb - 9.5], [cx + neckW * 1.15, nb + 0.5], [cx - neckW * 1.15, nb + 0.5]]);
        S.path(d, mourning ? S.tone(4, 'x') : { fill: PAPER });
        if (!mourning && !lo) for (let i = -3; i <= 3; i++) S.path(poly([[cx + i * neckW * 0.3, nb - 9.3], [cx + i * neckW * 0.32, nb + 0.3]], false), S.stroke(0.2, { opacity: 0.6 }));
        S.path(d, S.stroke(S.w(0.35)));
        if (!mourning && !lo) S.dot(cx, nb - 2, 1.1, { fill: PAPER, stroke: INK, strokeWidth: 0.3 });
      }
      if (nl.neck === 'turtle') {
        const d = poly([[cx - neckW * 1.1, nb - 9], [cx + neckW * 1.1, nb - 9], [cx + neckW * 1.2, nb + 1], [cx - neckW * 1.2, nb + 1]]);
        S.path(d, S.tone(3, 'b'));
        S.path(d, S.stroke(S.w(0.35)));
        if (!lo) for (let i = 0; i < 3; i++) S.path(poly([[cx - neckW * 1.1, nb - 7.5 + i * 2.6], [cx + neckW * 1.1, nb - 7.5 + i * 2.6]], false), S.stroke(S.w(0.25), { stroke: PAPER, opacity: 0.7 }));
      }
      if (nl.neck === 'closed') {
        // a blouse collar: rounded before the war and in the fifties, pointed otherwise; a bow in the eighties
        const tw = neckW * 1.05;
        if (jacketOver) S.path(poly([[cx - tw - 1, nb - 4], [cx + tw + 1, nb - 4], [cx + tw + 3, nb + 4], [cx, nb + 16], [cx - tw - 3, nb + 4]]), { fill: PAPER });
        const round = st < 1940 || (st >= 1950 && st < 1966);
        for (const g of [-1, 1]) {
          const leaf: Pt[] = round
            ? [[cx + g * (tw + 0.2), nb - 4.6], [cx + g * 0.6, nb + 0.6], [cx + g * 3.6, nb + 4.2], [cx + g * (tw + 2.6), nb + 1.4]]
            : [[cx + g * (tw + 0.2), nb - 4.6], [cx + g * 0.8, nb + 0.8], [cx + g * (4 + (st >= 1966 && st < 1982 ? 4 : 1)), nb + 5.5 + (st >= 1966 && st < 1982 ? 3 : 0)], [cx + g * (tw + 2.6), nb + 1.4]];
          S.path(round ? curve(leaf, true) : poly(leaf), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
        }
        if (st >= 1980 && st < 1992 && !lo) {
          const bow = curve([[cx, nb + 1], [cx - 4, nb - 1.5], [cx - 4.4, nb + 2.6]], true) + curve([[cx, nb + 1], [cx + 4, nb - 1.5], [cx + 4.4, nb + 2.6]], true);
          S.path(bow, { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.35)) });
        }
        if (jacketOver) for (const g of [-1, 1] as const) {
          const lap: Pt[] = [[cx + g * (tw + 1.5), nb - 1], [cx + g * (tw + 5.5), nb + 5], [cx + g * 1.4, nb + 17], [cx + g * 0.2, nb + 16]];
          S.path(poly(lap), S.tone(3, 'b'));
          S.path(poly(lap), S.stroke(S.w(0.35)));
        }
        if (dress === 'plain' && st >= 1935 && st < 1965 && !lo) for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 3), nb + 3], [cx + g * 3.5, 124]], false), S.stroke(S.w(0.5))); // the cardigan's edges
      }
      if (dress === 'lady' && st >= 1932 && st < 1958 && rr(76) < 0.3 && !mourning) {
        // a fur over the shoulders
        const R2: Pt[] = [[cx + nl.nlW + 1, nb - 3], [cx + sh * 0.65, nb + 2], [cx + sh * 1.02, nb + 9], [cx + sh * 0.9, nb + 15], [cx + sh * 0.5, nb + 9], [cx + nl.nlW + 2, nb + 5]];
        for (const g of [-1, 1]) {
          const pts = g === 1 ? R2 : mir(R2);
          const d = curve(lo ? pts : bumpy(pts, 0.55, 1.8), true);
          S.path(d, S.tone(2, 'v'));
          S.path(d, S.stroke(S.w(0.35)));
        }
      }
      if (mk('pearls') && !mourning) {
        const y0 = open ? Math.min(nl.nlB - 3, nb + 4) : nb - 1;
        const long = st >= 1918 && st < 1932;
        const pts = along([[cx - neckW * 1.1, nb - 4], [cx - neckW * 0.7, y0 - 1], [cx, long ? nb + 20 : y0 + 1.6], [cx + neckW * 0.7, y0 - 1], [cx + neckW * 1.1, nb - 4]], long ? 6 : 4);
        if (lo) S.path(curve(pts), S.stroke(S.px(1.2), { stroke: PAPER }));
        else pts.forEach(([x, y]) => S.dot(x, y, 0.62, { fill: PAPER, stroke: INK, strokeWidth: 0.22 }));
      }
      if (mk('cross') && !mk('pearls') && !lo) {
        const y = open ? Math.min(nl.nlB - 2, nb + 6) : nb + 3;
        S.path(curve([[cx - neckW * 0.9, nb - 4], [cx, y - 2.2], [cx + neckW * 0.9, nb - 4]]), S.stroke(0.22));
        S.path(`M${f1(cx)} ${f1(y - 2.2)}v3.2M${f1(cx - 1)} ${f1(y - 1.2)}h2`, S.stroke(S.w(0.45)));
      }
      if (dress === 'prison') {
        const x = cx + sh * 0.44, y = nb + 16;
        S.path(poly([[x - 4.4, y - 2.1], [x + 4.4, y - 2.1], [x + 4.4, y + 2.1], [x - 4.4, y + 2.1]]), { fill: PAPER, stroke: INK, strokeWidth: f1(S.w(0.3)) });
        if (!lo) S.text(x, y + 1.1, String(10000 + Math.floor(rr(74) * 89999)), { textAnchor: 'middle', fontFamily: 'var(--type)', fontSize: 3, fill: INK });
      }
    }
  }
}

function resample(pts: Pt[], m: number): Pt[] {
  if (pts.length === m) return pts;
  const out: Pt[] = [];
  for (let i = 0; i < m; i++) {
    const t = (i / (m - 1)) * (pts.length - 1);
    const a = Math.floor(t), b = Math.min(pts.length - 1, a + 1), u = t - a;
    out.push([lerp(pts[a][0], pts[b][0], u), lerp(pts[a][1], pts[b][1], u)]);
  }
  return out;
}

/** Someone the book knows only by name: an outline with a question mark. */
function silhouette(p: PortraitPerson, size: number, uid: string): { defs: ReactElement[]; items: ReactElement[] } {
  const lod: 0 | 1 | 2 = size >= 140 ? 2 : size >= 64 ? 1 : 0;
  const S = new Plate(lod, 100 / size, uid);
  const r = (i: number) => hash(p.portraitSeed * 31 + i);
  const child = p.age < 14;
  S.path('M0 0H100V120H0Z', { fill: PAPER });
  if (lod) S.path('M0 0H100V120H0Z', { fill: `url(#eng-h1${lod === 1 ? 'c' : ''})`, opacity: 0.55 });
  const rx = (child ? 12 : 14.5) + r(1) * 2.5, ry = rx * 1.24, cy = child ? 57 : 49;
  const sh = child ? 28 : p.sex === 'm' ? 42 : 36;
  const neckY = cy + ry - 3, sy = neckY + 10;
  const body = `M${50 - sh} 124C${50 - sh} ${sy + 8} ${f1(50 - sh * 0.6)} ${sy} 41 ${sy - 2}L43 ${neckY}L57 ${neckY}L59 ${sy - 2}C${f1(50 + sh * 0.6)} ${sy} ${50 + sh} ${sy + 8} ${50 + sh} 124Z`;
  S.path(body, S.tone(2, 'a'));
  S.path(ellipse(50, cy, rx, ry), S.tone(2, 'a'));
  S.path(ellipse(50, cy, rx, ry), S.stroke(S.px(1), { opacity: 0.5 }));
  S.text(50, cy + 8, '?', { textAnchor: 'middle', fontFamily: 'var(--cond)', fontSize: 24, fill: INK, opacity: 0.55 });
  return { defs: S.defs, items: S.items };
}

// ---------------------------------------------------------------- the component

interface Props { p: PortraitPerson; size?: number; x?: number; y?: number }

function PortraitImpl({ p, size = 64, x, y }: Props) {
  const uid = 'pt' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const known = p.intel > 0 && !!p.face;
  const { defs, items } = known ? engrave(p, p.face!, size, uid) : silhouette(p, size, uid);
  return (
    <svg className="portrait" x={x} y={y} width={size} height={size * 1.2} viewBox="0 0 100 120" aria-hidden="true" style={{ filter: p.alive ? undefined : 'sepia(.45) contrast(.9)' }}>
      {defs.length > 0 && <defs>{defs}</defs>}
      {items}
      {!p.alive && <path d="M72 0L100 0L100 28Z" fill="var(--pt-ink)" opacity=".85" />}
    </svg>
  );
}

const faceKey = (f?: FaceView) => (f ? `${f.year}|${f.style}|${f.dress}|${f.wear}|${f.marks.join(',')}|${f.g.join(',')}` : '');
export const Portrait = memo(PortraitImpl, (a, b) =>
  a.size === b.size && a.x === b.x && a.y === b.y && a.p.portraitSeed === b.p.portraitSeed && a.p.sex === b.p.sex && a.p.age === b.p.age &&
  a.p.alive === b.p.alive && (a.p.intel > 0) === (b.p.intel > 0) && faceKey(a.p.face) === faceKey(b.p.face));

// ---------------------------------------------------------------- the patterns, defined once for every portrait

function Lines({ id, angle, gap, w, cross }: { id: string; angle: number; gap: number; w: number; cross?: boolean }) {
  return (
    <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      <line x1="0" y1={gap / 2} x2={gap} y2={gap / 2} stroke={INK} strokeWidth={w} />
      {cross && <line x1={gap / 2} y1="0" x2={gap / 2} y2={gap} stroke={INK} strokeWidth={w * 0.85} />}
    </pattern>
  );
}

function Stipple({ id, gap, r }: { id: string; gap: number; r: number }) {
  return (
    <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
      <circle cx={gap / 4} cy={gap / 4} r={r} fill={INK} />
      <circle cx={(gap * 3) / 4} cy={(gap * 3) / 4} r={r} fill={INK} />
    </pattern>
  );
}

export function EngravingDefs() {
  const sets: { k: Kind; angle: number; gap: number; w: number[]; cross?: boolean }[] = [
    { k: 'a', angle: -52, gap: 1.6, w: [0.2, 0.34, 0.52, 0.76] },
    { k: 'b', angle: 38, gap: 1.6, w: [0.2, 0.34, 0.52, 0.76] },
    { k: 'x', angle: -45, gap: 1.7, w: [0.2, 0.3, 0.46, 0.68], cross: true },
    { k: 'v', angle: 76, gap: 1.25, w: [0.18, 0.3, 0.46, 0.66] },
  ];
  const out: ReactElement[] = [];
  for (const s of sets) for (let i = 0; i < 4; i++) {
    out.push(<Lines key={`${s.k}${i}`} id={`eng-${s.k}${i + 1}`} angle={s.angle} gap={s.gap} w={s.w[i]} cross={s.cross || (s.k === 'v' && i === 3)} />);
    out.push(<Lines key={`${s.k}${i}c`} id={`eng-${s.k}${i + 1}c`} angle={s.angle} gap={s.gap * 2} w={s.w[i] * 1.9} cross={s.cross || (s.k === 'v' && i === 3)} />);
  }
  const dots = [0.16, 0.24, 0.32, 0.42];
  dots.forEach((r, i) => {
    out.push(<Stipple key={`s${i}`} id={`eng-s${i + 1}`} gap={1.45} r={r} />);
    out.push(<Stipple key={`s${i}c`} id={`eng-s${i + 1}c`} gap={2.6} r={r * 1.75} />);
  });
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {out}
        <Lines id="eng-h1" angle={0} gap={1.3} w={0.13} />
        <Lines id="eng-h1c" angle={0} gap={2.4} w={0.24} />
        <radialGradient id="eng-fade">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <pattern id="eng-pin" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="2.4" height="2.4" fill={INK} opacity=".82" />
          <line x1="1.2" y1="0" x2="1.2" y2="2.4" stroke={PAPER} strokeWidth=".2" opacity=".8" />
        </pattern>
        <pattern id="eng-stripe" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width="2.6" height="2.6" fill={INK} opacity=".78" />
          <line x1="0" y1="1.3" x2="2.6" y2="1.3" stroke={PAPER} strokeWidth=".6" />
        </pattern>
        <pattern id="eng-dots" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
          <rect width="2.2" height="2.2" fill={INK} opacity=".7" />
          <circle cx="0.55" cy="0.55" r=".38" fill={PAPER} />
          <circle cx="1.65" cy="1.65" r=".38" fill={PAPER} />
        </pattern>
        <pattern id="eng-check" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="2.4" height="2.4" fill={INK} opacity=".45" />
          <line x1="0" y1=".6" x2="2.4" y2=".6" stroke={INK} strokeWidth=".55" />
          <line x1=".6" y1="0" x2=".6" y2="2.4" stroke={INK} strokeWidth=".55" />
          <line x1="0" y1="1.8" x2="2.4" y2="1.8" stroke={PAPER} strokeWidth=".2" opacity=".6" />
        </pattern>
        <pattern id="eng-pstripe" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2" fill={INK} opacity=".72" />
        </pattern>
        <pattern id="eng-knit" width="1.6" height="1.4" patternUnits="userSpaceOnUse">
          <rect width="1.6" height="1.4" fill={INK} opacity=".3" />
          <path d="M0 .2L.8 1.2L1.6 .2" fill="none" stroke={INK} strokeWidth=".28" />
        </pattern>
      </defs>
    </svg>
  );
}
