// The ground plan of one neighbourhood, for the model of it: two streets across and one down, a lot for every place of business and every front
// door the player knows, and the rest of the block filled in with what such streets would have. The same neighbourhood is always laid out the same way.
import type { BlockHome, VenueView } from '../../sim/viewtypes';
import { rand01 } from '../map';

/** Tiles across and down. The streets take rows 3 to 4 and 8 to 9, and columns 7 to 8. */
export const W = 16, H = 12, ROAD_A = 3, ROAD_C = 8, ROAD_V = 7;
export interface Lot { x: number; y: number; w: number; face: 's' | 'n' | 'e' | 'w'; /** Its front can be seen. */ front: boolean; street: number; /** On the near side of its street: kept low, so that the street shows. */ near: boolean }
export type Fill = 'tenement' | 'row' | 'cottage' | 'yard' | 'trees' | 'works' | 'church' | 'sheds' | 'green';
export type Piece = { lot: Lot; seed: number } & ({ t: 'venue'; v: VenueView } | { t: 'home'; h: BlockHome } | { t: 'fill'; kind: Fill });
export interface Plan { pieces: Piece[]; water: boolean; streets: string[]; depth: number }

const BIG = new Set(['warehouse', 'yard', 'track']);
const onRoad = (x: number, y: number) => x === ROAD_V || x === ROAD_V + 1 || y === ROAD_A || y === ROAD_A + 1 || y === ROAD_C || y === ROAD_C + 1;

export function planOf(hood: number, venues: VenueView[], homes: BlockHome[], streets: string[], wealth: number, docks: boolean): Plan {
  const slots: (Lot & { far: number })[] = [], r = (a: number, b: number) => rand01(hood * 131 + a, b);
  for (let x = 0; x < W; x++) {
    if (x === ROAD_V || x === ROAD_V + 1) continue;
    const far = Math.abs(x - 7.5);
    slots.push({ x, y: ROAD_A - 1, w: 1, face: 's', front: true, street: 0, near: false, far }, { x, y: ROAD_A + 2, w: 1, face: 'n', front: false, street: 0, near: true, far },
      { x, y: ROAD_C - 1, w: 1, face: 's', front: true, street: 2, near: false, far }, { x, y: ROAD_C + 2, w: 1, face: 'n', front: false, street: 2, near: true, far });
  }
  [1, 6, 0, 11].forEach((y, i) => slots.push({ x: ROAD_V - 1, y, w: 1, face: 'e', front: true, street: 1, near: false, far: i }, { x: ROAD_V + 2, y, w: 1, face: 'w', front: false, street: 1, near: true, far: i }));
  const free = new Set(slots), at = (x: number, y: number) => [...free].find((s) => s.x === x && s.y === y);
  /** The best lot that is left: on its own street if there is one, showing its front if that is asked, and as near the crossing as it can be. */
  const take = (street: number, front: boolean | undefined, id: number) => {
    const score = (s: Lot & { far: number }) => (s.street === street ? 0 : street === 1 && Math.abs(s.x - 7.5) < 2 ? 2 : 9 + (s.street === 1 ? 6 : 0)) + (front === undefined || s.front === front ? 0 : 5) + s.far * 0.42 + r(id, s.x * 17 + s.y) * 3.2;
    let best: (Lot & { far: number }) | undefined, n = Infinity;
    for (const s of free) { const k = score(s); if (k < n) { n = k; best = s; } }
    if (best) free.delete(best);
    return best;
  };
  const idx = (name: string) => Math.max(0, streets.indexOf(name)), pieces: Piece[] = [], piers: VenueView[] = [];
  const put = (p: Piece) => pieces.push(p);
  const mine = homes.find((h) => h.tone === 'you');
  if (mine) { const lot = take(idx(mine.street), mine.grade < 2 ? true : undefined, 1); if (lot) put({ t: 'home', h: mine, lot, seed: 1 }); }
  for (const v of [...venues].sort((a, b) => Number(b.ours) - Number(a.ours) || b.tier - a.tier || a.id - b.id)) {
    if (v.kind === 'pier' && docks) { piers.push(v); continue; }
    const lot = take(idx(v.street), true, v.id + 50);
    if (!lot) continue;
    if (BIG.has(v.kind) && lot.face !== 'e' && lot.face !== 'w') { const out = at(lot.x + (lot.x < ROAD_V ? -1 : 1), lot.y); if (out) { free.delete(out); lot.x = Math.min(lot.x, out.x); lot.w = 2; } }
    put({ t: 'venue', v, lot, seed: v.id });
  }
  for (const h of homes) { if (h === mine) continue; const lot = take(idx(h.street), h.grade < 2 ? true : false, h.people[0].id + 900); if (lot) put({ t: 'home', h, lot, seed: h.people[0].id }); }
  // what is left of the streets, and the ground behind them
  for (const s of free) {
    const k = r(s.x + 3, s.y + 40), kind: Fill = s.near ? (k < 0.3 ? 'cottage' : k < 0.55 ? 'yard' : k < 0.8 ? (wealth >= 3 ? 'trees' : 'sheds') : 'row') : k < (wealth <= 2 ? 0.6 : 0.2) ? 'tenement' : k < 0.9 ? 'row' : 'yard';
    put({ t: 'fill', kind, lot: s, seed: s.x * 31 + s.y * 7 + hood });
  }
  let church = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (onRoad(x, y) || slots.some((s) => s.x === x && s.y === y)) continue;
    const k = r(x + 60, y + 9), lot: Lot = { x, y, w: 1, face: 's', front: false, street: -1, near: y === 11 || y === 6 };
    let kind: Fill;
    if (y <= 1) kind = !church && k > 0.86 && x > 1 && x < 14 ? (church = true, 'church') : k < (wealth <= 2 ? 0.5 : 0.25) ? 'tenement' : k < 0.62 ? 'works' : k < 0.85 ? 'row' : 'trees';
    else if (y === 6) kind = k < 0.4 ? 'sheds' : k < (wealth >= 3 ? 0.9 : 0.6) ? 'trees' : 'yard';
    else kind = wealth >= 4 ? (k < 0.7 ? 'green' : 'trees') : k < 0.35 ? 'yard' : k < 0.6 ? 'trees' : k < 0.8 ? 'sheds' : 'green';
    if (wealth <= 2 && y <= 1 && kind === 'works' && k > 0.55) kind = 'works';
    put({ t: 'fill', kind, lot, seed: x * 13 + y * 29 + hood });
  }
  // the piers stand in the water, past the last row
  piers.forEach((v, i) => put({ t: 'venue', v, lot: { x: [2, 10, 5, 13, 0][i % 5], y: H, w: 2, face: 's', front: true, street: idx(v.street), near: true }, seed: v.id }));
  pieces.sort((a, b) => a.lot.y - b.lot.y || a.lot.x - b.lot.x);
  return { pieces, water: docks, streets, depth: docks ? H + 3 : H };
}
