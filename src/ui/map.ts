// Geometry for the street map: each borough's shore as the survey drew it, cut into neighbourhood cells
// around their centres (a Voronoi diagram clipped to the shore), computed once and kept.
import { BOROUGH_SHAPES, HOODS, MAINLAND } from '../sim/data/places';

export type Pt = [number, number];

/** The window onto the plate: the city with a margin of water for the frame. */
export const VIEW = { x: 176, y: -10, w: 840, h: 740 };
/** Map units to the mile, near enough: the long island is about thirteen miles from tip to tip. */
export const MILE = 42;

/** Keep the part of `poly` nearer to `a` than to `b` (Sutherland–Hodgman against the bisector). */
function clipToward(poly: Pt[], a: Pt, b: Pt): Pt[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const nx = b[0] - a[0], ny = b[1] - a[1];
  const side = (p: Pt) => (p[0] - mx) * nx + (p[1] - my) * ny; // <= 0 keeps
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const sp = side(p), sq = side(q);
    if (sp <= 0) out.push(p);
    if ((sp <= 0) !== (sq <= 0)) {
      const t = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

export function centroid(poly: Pt[]): Pt {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-6) return poly[0] ?? [0, 0];
  return [cx / (3 * a), cy / (3 * a)];
}

export const pathOf = (poly: Pt[]) => (poly.length ? 'M' + poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z' : '');

/** Is the point inside the polygon (ray casting)? */
export function inside(poly: Pt[], [x, y]: Pt): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** A small deterministic hash, so the same shore is drawn the same way every time. */
export function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** A deterministic number in [0, 1) from a seed and an index. */
export const rand01 = (seed: number, k: number) => (Math.imul(seed ^ Math.imul(k + 1, 2654435761), 2246822519) >>> 0) / 4294967296;

/** The plain outline broken up the way a surveyed shore is: small coves and points, never the same twice. */
function rough(poly: Pt[], seed: number, step = 3, amp = 1.7): Pt[] {
  const ph = [0, 1, 2, 3].map((k) => rand01(seed, k) * Math.PI * 2);
  const out: Pt[] = [];
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    const k = Math.max(1, Math.round(len / step));
    const nx = -dy / len, ny = dx / len;
    for (let j = 0; j < k; j++) {
      const at = s + (len * j) / k;
      const wave = 0.5 * Math.sin(at / 11 + ph[0]) + 0.3 * Math.sin(at / 4.3 + ph[1]) + 0.2 * Math.sin(at / 1.9 + ph[2]);
      const d = amp * wave * (0.7 + 0.3 * Math.sin(at / 23 + ph[3]));
      out.push([p[0] + (dx * j) / k + nx * d, p[1] + (dy * j) / k + ny * d]);
    }
    s += len;
  }
  return out;
}

/** The far shore, carried well past the edge of the plate so the frame never shows its corners. */
const MAINLAND_FULL: Pt[] = [[-160, -160], [366, -160], ...(MAINLAND.slice(1, -1) as Pt[]), [-160, 660]];

let coastCache: Record<string, Pt[]> | undefined;
/** Each borough's shore as the plate draws it. */
export function coasts(): Record<string, Pt[]> {
  if (coastCache) return coastCache;
  coastCache = Object.fromEntries(Object.entries(BOROUGH_SHAPES).map(([name, poly]) => [name, rough(poly as Pt[], hashOf(name))]));
  return coastCache;
}
let mainCache: Pt[] | undefined;
export const mainlandCoast = (): Pt[] => (mainCache ??= rough(MAINLAND_FULL, hashOf('the mainland'), 3, 2.2));

/** Is a point on any land at all, the far shore included? */
export const onLand = (p: Pt) => inside(mainlandCoast(), p) || Object.values(coasts()).some((c) => inside(c, p));

export interface Cell { id: number; path: string; poly: Pt[]; label: Pt; borough: string }

let cells: Cell[] | undefined;
/** One cell per neighbourhood, clipped to its borough's shore. */
export function hoodCells(): Cell[] {
  if (cells) return cells;
  const shores = coasts();
  cells = HOODS.map((h, id) => {
    let poly: Pt[] = shores[h.borough].slice();
    for (let k = 0; k < HOODS.length; k++) {
      const o = HOODS[k];
      if (k === id || o.borough !== h.borough) continue;
      poly = clipToward(poly, [h.x, h.y], [o.x, o.y]);
      if (!poly.length) break;
    }
    const c = poly.length ? centroid(poly) : ([h.x, h.y] as Pt);
    // labels sit between the centre of the cell and the neighbourhood's own point, which reads better on thin cells
    return { id, path: pathOf(poly), poly, label: [(c[0] + h.x) / 2, (c[1] + h.y) / 2] as Pt, borough: h.borough };
  });
  return cells;
}

export const boroughPaths = () => Object.entries(coasts()).map(([name, poly]) => ({ name, path: pathOf(poly), label: centroid(poly) }));
export const mainlandPath = () => pathOf(mainlandCoast());
