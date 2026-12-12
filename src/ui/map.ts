// Geometry for the street map: each borough is cut into neighbourhood cells around their centres
// (a Voronoi diagram clipped to the shoreline), computed once and kept.
import { BOROUGH_SHAPES, HOODS, MAINLAND } from '../sim/data/places';

export type Pt = [number, number];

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

function centroid(poly: Pt[]): Pt {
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

export interface Cell { id: number; path: string; label: Pt; borough: string }

let cells: Cell[] | undefined;
/** One cell per neighbourhood, clipped to its borough. */
export function hoodCells(): Cell[] {
  if (cells) return cells;
  cells = HOODS.map((h, id) => {
    const shape = BOROUGH_SHAPES[h.borough] as Pt[];
    let poly: Pt[] = shape.slice();
    for (let k = 0; k < HOODS.length; k++) {
      const o = HOODS[k];
      if (k === id || o.borough !== h.borough) continue;
      poly = clipToward(poly, [h.x, h.y], [o.x, o.y]);
      if (!poly.length) break;
    }
    const c = poly.length ? centroid(poly) : ([h.x, h.y] as Pt);
    // labels sit between the centre of the cell and the neighbourhood's own point, which reads better on thin cells
    return { id, path: pathOf(poly), label: [(c[0] + h.x) / 2, (c[1] + h.y) / 2] as Pt, borough: h.borough };
  });
  return cells;
}

export const boroughPaths = () => Object.entries(BOROUGH_SHAPES).map(([name, poly]) => ({ name, path: pathOf(poly as Pt[]), label: centroid(poly as Pt[]) }));
export const mainlandPath = () => pathOf(MAINLAND as Pt[]);
