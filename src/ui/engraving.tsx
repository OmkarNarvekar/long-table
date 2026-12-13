// The engraved plate under the street map: water-lining off every shore, the street grid, parks and marsh,
// piers along the working waterfront, the bridges as they were built, the title cartouche, the compass and the
// scale of miles. It changes only with the year, so it is drawn once per year and kept.
import { memo, type ReactNode } from 'react';
import { HOODS } from '../sim/data/places';
import { centroid, coasts, hashOf, inside, mainlandCoast, MILE, onLand, pathOf, rand01, VIEW, type Pt } from './map';

const DEG = Math.PI / 180;
const f1 = (n: number) => n.toFixed(1);
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const seg = (a: Pt, b: Pt) => `M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}`;
const turn = (p: Pt, deg: number): Pt => [p[0] * Math.cos(deg * DEG) - p[1] * Math.sin(deg * DEG), p[0] * Math.sin(deg * DEG) + p[1] * Math.cos(deg * DEG)];
const idOf = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-');

/** A closed curve through the points (Catmull-Rom as cubic Béziers), for parks and marsh that no surveyor ruled. */
function smooth(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d + 'Z';
}
/** An irregular oval, the shape of most open ground on an old plan. */
function blob(cx: number, cy: number, rx: number, ry: number, rot: number, seed: number, n = 14): string {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, k = 0.88 + 0.24 * rand01(seed, i);
    pts.push(add([cx, cy], turn([Math.cos(t) * rx * k, Math.sin(t) * ry * k], rot)));
  }
  return smooth(pts);
}
/** A ruled rectangle along a direction. */
function slab(cx: number, cy: number, len: number, wid: number, rot: number): string {
  return pathOf(([[-len / 2, -wid / 2], [len / 2, -wid / 2], [len / 2, wid / 2], [-len / 2, wid / 2]] as Pt[]).map((p) => add([cx, cy], turn(p, rot))));
}

// ---------------------------------------------------------------- the water

/** Distances of the water lines from the shore, closer together near the land the way an engraver cut them. */
const RINGS = [1.8, 3.9, 6.3, 9.1, 12.4, 16.2, 20.7, 26, 32.2];

function WaterLines({ d }: { d: string }) {
  const out: ReactNode[] = [];
  for (let i = RINGS.length - 1; i >= 0; i--) {
    const r = RINGS[i], lw = i < 3 ? 0.62 : i < 6 ? 0.52 : 0.42;
    out.push(<path key={`i${i}`} d={d} className="ring-ink" strokeWidth={2 * r + lw} />);
    out.push(<path key={`s${i}`} d={d} className="ring-sea" strokeWidth={2 * r - lw} />);
  }
  return <g aria-hidden>{out}</g>;
}

// ---------------------------------------------------------------- the streets

interface Grid { angle: number; a: number; b: number; majorA: number; majorB: number }
/** Each borough laid out on its own grid: the island's avenues run its length, the others follow their own shores. */
const GRIDS: Record<string, Grid> = {
  'Battery Isle': { angle: -75, a: 9, b: 6.4, majorA: 3, majorB: 7 },
  Northmoor: { angle: -60, a: 10, b: 7.5, majorA: 3, majorB: 5 },
  Ashgrove: { angle: -9, a: 11, b: 8.5, majorA: 4, majorB: 4 },
  Kingsferry: { angle: 17, a: 10, b: 8, majorA: 4, majorB: 5 },
};

function gridPaths(poly: Pt[], g: Grid): { minor: string; major: string } {
  const c = centroid(poly);
  let R = 0;
  for (const p of poly) R = Math.max(R, Math.hypot(p[0] - c[0], p[1] - c[1]));
  R += 4;
  const u: Pt = [Math.cos(g.angle * DEG), Math.sin(g.angle * DEG)];
  const n: Pt = [-u[1], u[0]];
  let minor = '', major = '';
  const na = Math.ceil(R / g.a), nb = Math.ceil(R / g.b);
  for (let k = -na; k <= na; k++) {
    const o = add(c, mul(n, k * g.a));
    const s = seg(add(o, mul(u, -R)), add(o, mul(u, R)));
    if (k % g.majorA === 0) major += s; else minor += s;
  }
  for (let k = -nb; k <= nb; k++) {
    const o = add(c, mul(u, k * g.b));
    const s = seg(add(o, mul(n, -R)), add(o, mul(n, R)));
    if (k % g.majorB === 0) major += s; else minor += s;
  }
  return { minor, major };
}

/** Roads that were never ruled: the island at the bottom of the bay is still farms and villages, and the far shore is the country. */
const ROADS: { land: string; d: string; major?: boolean }[] = [
  { land: 'Sorrel Island', d: 'M420,530C384,546 336,556 298,582S238,618 206,622', major: true },
  { land: 'Sorrel Island', d: 'M432,588C398,608 356,636 322,656S266,684 236,672', major: true },
  { land: 'Sorrel Island', d: 'M402,506C370,518 338,506 302,512S252,538 232,552' },
  { land: 'Sorrel Island', d: 'M346,492C342,532 330,576 336,616S354,662 352,690' },
  { land: 'Sorrel Island', d: 'M296,506C296,550 282,598 268,640S256,676 262,694' },
  { land: 'Sorrel Island', d: 'M226,566C258,580 300,596 330,618S392,640 420,630' },
  { land: 'mainland', d: 'M376,-12C362,70 342,150 318,226S262,340 186,432', major: true },
  { land: 'mainland', d: 'M246,-12C256,80 240,168 214,254', major: true },
  { land: 'mainland', d: 'M318,226C286,232 246,238 180,242' },
  { land: 'mainland', d: 'M342,150C306,140 260,132 180,136' },
  { land: 'mainland', d: 'M286,300C260,320 230,330 180,336' },
];
/** The railroad up the far shore, and the yards at Long Reach. */
const RAILS = 'M386,-12C390,70 398,160 398,250S384,360 344,416S240,478 176,506';

// ---------------------------------------------------------------- open ground

type Ground = 'park' | 'marsh' | 'ash' | 'cem' | 'sand' | 'dump';
interface Feature { kind: Ground; land: string; d: string; label?: string; at?: Pt; rot?: number; from?: number; to?: number }
const FEATURES: Feature[] = [
  { kind: 'park', land: 'Battery Isle', d: slab(566, 297, 64, 18, -75), label: 'Harrow Park', at: [566, 297], rot: -75 },
  { kind: 'park', land: 'Kingsferry', d: blob(738, 528, 21, 15, 12, 11), label: 'Parade Grounds', at: [738, 530] },
  { kind: 'park', land: 'Northmoor', d: blob(824, 70, 15, 10, -10, 12), label: 'the Gardens', at: [824, 72] },
  { kind: 'cem', land: 'Ashgrove', d: blob(705, 364, 15, 7.5, -20, 13), label: 'Cemeteries', at: [705, 366], rot: -20 },
  { kind: 'ash', land: 'Ashgrove', d: blob(824, 318, 15, 10, 4, 14), label: 'Ash Heaps', at: [824, 320], to: 1938 },
  { kind: 'park', land: 'Ashgrove', d: blob(824, 318, 15, 10, 4, 14), label: 'Fair Grounds', at: [824, 320], from: 1939 },
  { kind: 'marsh', land: 'Sorrel Island', d: blob(236, 630, 22, 15, 28, 15), label: 'Kill Marsh', at: [238, 632], rot: 28, to: 1947 },
  { kind: 'dump', land: 'Sorrel Island', d: blob(236, 630, 22, 15, 28, 15), label: 'the Landfill', at: [238, 632], rot: 28, from: 1948 },
  { kind: 'marsh', land: 'Kingsferry', d: blob(884, 548, 14, 19, 18, 17) },
  { kind: 'sand', land: 'Kingsferry', d: blob(716, 665, 36, 5, 1, 16) },
  { kind: 'park', land: 'Sorrel Island', d: blob(318, 584, 17, 10, -32, 18) },
];

/** Runways on the field at Ashgrove, once there are planes to land on them. */
const RUNWAYS = { from: 1939, d: slab(803, 223, 28, 3.2, 12) + slab(805, 226, 22, 3.2, -48) };
/** The racecourse by the Ozone Gardens fence. */
const TRACK = { cx: 866, cy: 384, rx: 17, ry: 8.5 };
/** The rail yards at Long Reach City: a fan of sidings. */
function yards(): string {
  let d = '';
  const base: Pt = [664, 304], u: Pt = [Math.cos(64 * DEG), Math.sin(64 * DEG)], n: Pt = [-u[1], u[0]];
  for (let k = -3; k <= 3; k++) d += seg(add(base, mul(n, k * 2.1)), add(add(base, mul(n, k * 2.6)), mul(u, 26)));
  return d;
}
/** Hachures round the hill on Sorrel Island, the old way of drawing height. */
function hachures(cx: number, cy: number): string {
  let d = '';
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * Math.PI * 2, r0 = 4.5 + rand01(77, i) * 1.5, r1 = r0 + 4 + rand01(78, i) * 4;
    d += seg([cx + Math.cos(t) * r0, cy + Math.sin(t) * r0 * 0.8], [cx + Math.cos(t) * r1, cy + Math.sin(t) * r1 * 0.8]);
  }
  return d;
}

// ---------------------------------------------------------------- the waterfront

/** Piers along the shore of every neighbourhood that works the water, a comb of them every few yards. */
function piers(year: number): string {
  let d = '';
  for (const [name, coast] of Object.entries(coasts())) {
    const hoods = HOODS.filter((h) => h.borough === name);
    const n = coast.length;
    let run = 0;
    for (let i = 0; i < n; i++) {
      const p = coast[i], q = coast[(i + 1) % n];
      run += Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (run < 6.4) continue;
      run = 0;
      let best = hoods[0], bd = Infinity;
      for (const h of hoods) { const dd = (h.x - p[0]) ** 2 + (h.y - p[1]) ** 2; if (dd < bd) { bd = dd; best = h; } }
      if (!best.docks || (best.from && year < best.from)) continue;
      const a = coast[(i - 3 + n) % n], b = coast[(i + 3) % n];
      const ul = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const u: Pt = [(b[0] - a[0]) / ul, (b[1] - a[1]) / ul];
      let nrm: Pt = [-u[1], u[0]];
      if (inside(coast, add(p, mul(nrm, 2.5)))) nrm = mul(nrm, -1);
      const len = 7 + rand01(hashOf(name), i) * 6;
      const tip = add(p, mul(nrm, len));
      if (onLand(tip) || onLand(add(p, mul(nrm, len + 7)))) continue;
      const w = 1.3, s0 = add(p, mul(nrm, -2));
      d += pathOf([add(s0, mul(u, w)), add(tip, mul(u, w)), add(tip, mul(u, -w)), add(s0, mul(u, -w))]);
    }
  }
  return d;
}

interface Crossing { name: string; kind: 'bridge' | 'suspension' | 'tunnel' | 'ferry'; from: number; a: Pt; b: Pt; via?: Pt }
/** The crossings, each from the year it opened. */
const CROSSINGS: Crossing[] = [
  { name: 'the Kingsferry Bridge', kind: 'suspension', from: 1883, a: [558, 464], b: [584, 457] },
  { name: 'the Harlan bridges', kind: 'bridge', from: 1881, a: [627, 87], b: [651, 88] },
  { name: 'the Harlan bridges', kind: 'bridge', from: 1881, a: [621, 172], b: [661, 177] },
  { name: 'the Ashgrove Bridge', kind: 'bridge', from: 1909, a: [598, 273], b: [650, 268] },
  { name: 'the river tunnel', kind: 'tunnel', from: 1927, a: [400, 318], b: [540, 312] },
  { name: 'the Palisade Bridge', kind: 'suspension', from: 1931, a: [392, 118], b: [591, 126] },
  { name: 'the Three Boroughs Bridge', kind: 'bridge', from: 1936, a: [698, 192], b: [702, 225] },
  { name: 'the Narrows Bridge', kind: 'suspension', from: 1964, a: [388, 650], b: [590, 634] },
  { name: 'the ferry', kind: 'ferry', from: 0, a: [412, 516], b: [456, 584], via: [446, 538] },
];

function CrossingMark({ c }: { c: Crossing }) {
  if (c.kind === 'ferry') {
    const v = c.via ?? [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2];
    return <path d={`M${c.a[0]},${c.a[1]}Q${v[0]},${v[1]} ${c.b[0]},${c.b[1]}`} className="ferry"><title>{c.name}</title></path>;
  }
  const dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) / DEG;
  const t = `translate(${f1(c.a[0])},${f1(c.a[1])}) rotate(${f1(ang)})`;
  if (c.kind === 'tunnel') {
    return (
      <g transform={t} className="tunnel"><title>{c.name}</title>
        <path d={`M0,-1.6H${f1(len)}M0,1.6H${f1(len)}`} />
      </g>
    );
  }
  const w = c.kind === 'suspension' ? 2.2 : 1.8;
  return (
    <g transform={t}><title>{c.name}</title>
      <rect x={0} y={-w} width={len} height={2 * w} className="bridge" />
      {c.kind === 'suspension' && [0.2, 0.8].map((k) => <rect key={k} x={len * k - 1.3} y={-w - 1.8} width={2.6} height={2 * w + 3.6} className="bridge-tower" />)}
      {c.kind === 'suspension' && <path d={`M0,0Q${f1(len * 0.2)},${f1(-w)} ${f1(len * 0.5)},0T${f1(len)},0`} className="bridge-cable" />}
    </g>
  );
}

// ---------------------------------------------------------------- the furniture of the plate

function Compass({ x, y, r }: { x: number; y: number; r: number }) {
  const points: ReactNode[] = [];
  for (const major of [false, true]) {
    for (let i = major ? 0 : 1; i < 8; i += 2) {
      const a = i * 45 - 90, len = major ? r : r * 0.6, w = major ? r * 0.16 : r * 0.12;
      const tip = turn([len, 0], a), left = turn([0, -w], a), right = turn([0, w], a);
      points.push(<path key={`d${i}`} d={pathOf([[0, 0], tip, left])} className="dark" />);
      points.push(<path key={`l${i}`} d={pathOf([[0, 0], tip, right])} className="light" />);
    }
  }
  let ticks = '';
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 360, r1 = i % 8 === 0 ? r + 1.2 : r + 3.2;
    ticks += seg(turn([r1, 0], a), turn([r + 5, 0], a));
  }
  return (
    <g className="compass" transform={`translate(${x},${y})`} aria-hidden>
      <circle r={r + 5} /><circle r={r + 1.2} />
      <path d={ticks} className="tick" />
      {points}
      <circle r={1.6} className="hub" />
      <text y={-(r + 9)}>N</text>
    </g>
  );
}

function ScaleOfMiles({ x, y }: { x: number; y: number }) {
  const q = MILE / 4, h = 3.2;
  const cells: ReactNode[] = [];
  for (let i = 0; i < 4; i++) cells.push(<rect key={`q${i}`} x={x + i * q} y={y} width={q} height={h} className={i % 2 ? 'light' : 'dark'} />);
  cells.push(<rect key="m2" x={x + MILE} y={y} width={MILE} height={h} className="light" />);
  return (
    <g className="scale" aria-hidden>
      <text x={x + MILE} y={y - 4} className="cap">SCALE OF MILES</text>
      {cells}
      {[0, 0.5, 1, 2].map((m) => <text key={m} x={x + m * MILE} y={y + h + 8}>{m === 0.5 ? '½' : m}</text>)}
    </g>
  );
}

function Cartouche({ year }: { year: number }) {
  const x = 194, y = 6, w = 172, h = 96, cx = x + w / 2;
  return (
    <g className="cartouche" aria-hidden>
      <rect x={x} y={y} width={w} height={h} className="box" />
      <rect x={x + 3.5} y={y + 3.5} width={w - 7} height={h - 7} className="inner" />
      <text x={cx} y={y + 21} className="t1">A PLAN OF THE CITY OF</text>
      <text x={cx} y={y + 43} className="t2">NEW HARROW</text>
      <text x={cx} y={y + 57} className="t3">with its five boroughs, wards and waterfront</text>
      <path d={`M${cx - 44},${y + 67}H${cx - 6}M${cx + 6},${y + 67}H${cx + 44}`} className="rule" />
      <path d={`M${cx},${y + 64}L${cx + 3},${y + 67}L${cx},${y + 70}L${cx - 3},${y + 67}Z`} className="lozenge" />
      <text x={cx} y={y + 83} className="t4">SURVEYED 1898 · CORRECTED TO {year}</text>
    </g>
  );
}

/** The neat line: a heavy rule and a fine one, with the border between them barred like a scale. */
function Frame() {
  const o = { x: VIEW.x + 3, y: VIEW.y + 3, w: VIEW.w - 6, h: VIEW.h - 6 };
  const i = { x: o.x + 5, y: o.y + 5, w: o.w - 10, h: o.h - 10 };
  const bars: ReactNode[] = [];
  const step = 21;
  for (let k = 0, x = i.x; x < i.x + i.w; k++, x += step) {
    if (k % 2) continue;
    const ww = Math.min(step, i.x + i.w - x);
    bars.push(<rect key={`t${k}`} x={x} y={o.y} width={ww} height={5} />, <rect key={`b${k}`} x={x} y={i.y + i.h} width={ww} height={5} />);
  }
  for (let k = 0, y = i.y; y < i.y + i.h; k++, y += step) {
    if (k % 2) continue;
    const hh = Math.min(step, i.y + i.h - y);
    bars.push(<rect key={`l${k}`} x={o.x} y={y} width={5} height={hh} />, <rect key={`r${k}`} x={i.x + i.w} y={y} width={5} height={hh} />);
  }
  return (
    <g className="frame" aria-hidden>
      <rect x={o.x} y={o.y} width={o.w} height={o.h} className="outer" />
      <g className="bars">{bars}</g>
      <rect x={i.x} y={i.y} width={i.w} height={i.h} className="inner" />
    </g>
  );
}
/** The inside of the neat line, which everything on the plate is cut to. */
export const PLATE_INSIDE = { x: VIEW.x + 8, y: VIEW.y + 8, w: VIEW.w - 16, h: VIEW.h - 16 };

const WATER_NAMES: { name: string; x: number; y: number; rot?: number; size?: number }[] = [
  { name: 'THE TARRANT RIVER', x: 458, y: 222, rot: -80 },
  { name: 'SALT REACH', x: 618, y: 366, rot: -76, size: 8.5 },
  { name: 'HARROW BAY', x: 500, y: 690 },
  { name: 'THE LOWER BAY', x: 906, y: 702 },
  { name: 'KESTREL SOUND', x: 986, y: 170, rot: 90, size: 8.5 },
  { name: 'the Kill', x: 214, y: 514, rot: -26, size: 8.5 },
];

const BOROUGH_LABELS: { name: string; x: number; y: number; rot?: number }[] = [
  { name: 'Northmoor', x: 800, y: 13 }, { name: 'Ashgrove', x: 999, y: 306, rot: 90 }, { name: 'Kingsferry', x: 742, y: 699 },
  { name: 'Sorrel Island', x: 318, y: 715 }, { name: 'Battery Isle', x: 513, y: 300, rot: -74 },
];

// ---------------------------------------------------------------- the plate

/** Patterns for open ground and the far shore. */
export function PlateDefs() {
  const { x, y, w, h } = PLATE_INSIDE;
  return (
    <defs>
      <clipPath id="plate-inside"><rect x={x} y={y} width={w} height={h} /></clipPath>
      {Object.entries(coasts()).map(([name, poly]) => <clipPath key={name} id={`land-${idOf(name)}`}><path d={pathOf(poly)} /></clipPath>)}
      <clipPath id="land-mainland"><path d={pathOf(mainlandCoast())} /></clipPath>
      <pattern id="g-ruled" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0,1.7H3.4" className="g-rule" /></pattern>
      <pattern id="g-park" width="7" height="6" patternUnits="userSpaceOnUse"><circle cx="1.8" cy="1.8" r="1.05" className="g-tree" /><circle cx="5.3" cy="4.5" r=".85" className="g-tree" /></pattern>
      <pattern id="g-marsh" width="11" height="8" patternUnits="userSpaceOnUse"><path d="M1,6.5H6M3.5,6.5V4M2.3,6.5L1.4,4.6M4.7,6.5L5.6,4.6M6.5,2.6H10.5M8.5,2.6V.6M7.6,2.6L6.9,1M9.4,2.6L10.1,1" className="g-tuft" /></pattern>
      <pattern id="g-ash" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1.2" r=".5" className="g-dot" /><circle cx="3.4" cy="2.1" r=".38" className="g-dot" /><circle cx="2.2" cy="4" r=".55" className="g-dot" /><circle cx="4.4" cy="4.3" r=".3" className="g-dot" /></pattern>
      <pattern id="g-dump" width="6" height="5" patternUnits="userSpaceOnUse"><path d="M.5,4.2Q2,1.6 3.5,4.2M3.2,2.2Q4.4,.4 5.6,2.2" className="g-tuft" /></pattern>
      <pattern id="g-cem" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M3,1.3V4.7M1.9,2.4H4.1" className="g-cross" /></pattern>
      <pattern id="g-sand" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".34" className="g-dot" /><circle cx="2.6" cy="2.4" r=".26" className="g-dot" /></pattern>
    </defs>
  );
}

/** Everything under the neighbourhoods: water, land, streets, open ground and the piers. */
export const PlateUnder = memo(function PlateUnder({ year }: { year: number }) {
  const shores = coasts();
  const main = pathOf(mainlandCoast());
  const all = main + Object.values(shores).map(pathOf).join('');
  const features = FEATURES.filter((f) => (f.from === undefined || year >= f.from) && (f.to === undefined || year <= f.to));
  return (
    <g aria-hidden>
      <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} className="sea" />
      <WaterLines d={all} />
      <path d={piers(year)} className="pier" />
      <path d={main} className="mainland" />
      <g clipPath="url(#land-mainland)">
        <path d={main} fill="url(#g-ruled)" />
        {ROADS.filter((r) => r.land === 'mainland').map((r, i) => <path key={i} d={r.d} className={`road${r.major ? ' major' : ''}`} />)}
        <path d={RAILS} className="rail" /><path d={RAILS} className="rail-ties" />
      </g>
      {Object.entries(shores).map(([name, poly]) => {
        const grid = GRIDS[name];
        const g = grid ? gridPaths(poly, grid) : undefined;
        return (
          <g key={name} clipPath={`url(#land-${idOf(name)})`}>
            <path d={pathOf(poly)} className="land" />
            {g && <><path d={g.minor} className="street" /><path d={g.major} className="street major" /></>}
            {ROADS.filter((r) => r.land === name).map((r, i) => <path key={i} d={r.d} className={`road${r.major ? ' major' : ''}`} />)}
            {features.filter((f) => f.land === name).map((f, i) => (
              <g key={i}>
                <path d={f.d} className="ground" />
                <path d={f.d} fill={`url(#g-${f.kind})`} />
                <path d={f.d} className="ground-edge" />
              </g>
            ))}
            {name === 'Ashgrove' && (
              <>
                <ellipse cx={TRACK.cx} cy={TRACK.cy} rx={TRACK.rx} ry={TRACK.ry} className="track" />
                <ellipse cx={TRACK.cx} cy={TRACK.cy} rx={TRACK.rx - 3.6} ry={TRACK.ry - 3.2} className="track-in" />
                <path d={yards()} className="yard" />
                {year >= RUNWAYS.from && <path d={RUNWAYS.d} className="runway" />}
              </>
            )}
            {name === 'Sorrel Island' && <path d={hachures(334, 562)} className="hill" />}
          </g>
        );
      })}
    </g>
  );
});

/** Everything over the neighbourhoods: the shoreline, the crossings, the names of the water and the furniture. */
export const PlateOver = memo(function PlateOver({ year }: { year: number }) {
  const shores = coasts();
  const features = FEATURES.filter((f) => f.label && (f.from === undefined || year >= f.from) && (f.to === undefined || year <= f.to));
  return (
    <g>
      <g aria-hidden className="no-hit">
        <path d={pathOf(mainlandCoast())} className="shoreline" />
        {Object.values(shores).map((poly, i) => <path key={i} d={pathOf(poly)} className="shoreline" />)}
        {features.map((f) => f.at && (
          <text key={f.label} x={f.at[0]} y={f.at[1] + 2.5} transform={f.rot ? `rotate(${f.rot} ${f.at[0]} ${f.at[1]})` : undefined} className="ground-label">{f.label}</text>
        ))}
        <text x={TRACK.cx} y={TRACK.cy + TRACK.ry + 7} className="ground-label">Racecourse</text>
        <text x={292} y={396} className="mainland-label">THE MAINLAND</text>
        {WATER_NAMES.map((w) => (
          <text key={w.name} x={w.x} y={w.y} transform={w.rot ? `rotate(${w.rot} ${w.x} ${w.y})` : undefined} className="water-label" style={w.size ? { fontSize: w.size } : undefined}>{w.name}</text>
        ))}
      </g>
      <g className="crossings">
        {CROSSINGS.filter((c) => year >= c.from).map((c, i) => <CrossingMark key={i} c={c} />)}
      </g>
      <g aria-hidden className="no-hit">
        {BOROUGH_LABELS.map((b) => <text key={b.name} x={b.x} y={b.y} transform={b.rot ? `rotate(${b.rot} ${b.x} ${b.y})` : undefined} className="borough-label">{b.name.toUpperCase()}</text>)}
        <Cartouche year={year} />
        <Compass x={962} y={494} r={24} />
        <ScaleOfMiles x={862} y={652} />
      </g>
    </g>
  );
});

export const PlateFrame = memo(Frame);
