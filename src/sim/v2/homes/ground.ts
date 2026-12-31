// The ground an outfit stands on. It grows the way that a shopkeeper does: what's left on its own streets first, then the next street, and only
// from somewhere that it holds properly. Nobody crosses the city for a bar. The brains ask through `rules` (ext.ts), and none of this has any dice.
import { nextDoor } from '../../connected';
import { members } from '../../outfits';
import type { Outfit, Person, Venue, World } from '../../types';

/** The neighbourhoods round the corner. One with nothing within a walk has the two that are nearest to it. */
const NEAR = new WeakMap<object, Map<number, Set<number>>>();
export function beside(w: World, hood: number): Set<number> {
  let m = NEAR.get(w.hoods); if (!m) NEAR.set(w.hoods, (m = new Map()));
  let s = m.get(hood); if (s) return s;
  const a = w.hoods[hood]; s = new Set(nextDoor(w, hood));
  if (s.size < 2) for (const b of w.hoods.filter((x) => x.id !== hood).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y)).slice(0, 2)) s.add(b.id);
  m.set(hood, s); return s;
}
interface Holds { key: string; held: Map<number, number>; men: Map<number, number>; spare: boolean }
const LAST = new WeakMap<World, Holds>();
function holds(w: World, o: Outfit): Holds {
  const held = new Map<number, number>(); for (const v of w.venues) if (v.owner === o.id) held.set(v.hood, (held.get(v.hood) ?? 0) + 1);
  const key = `${o.id}|${w.day}|${[...held].join()}`, had = LAST.get(w); if (had?.key === key) return had;
  const men = new Map<number, number>(); for (const p of members(w, o)) men.set(p.hood, (men.get(p.hood) ?? 0) + 1);
  // whoever has no places yet begins on the street where the boss lives
  if (!held.size && o.boss !== undefined && w.people[o.boss]) held.set(w.people[o.boss].hood, 0);
  const x = { key, held, men, spare: w.venues.some((v) => v.owner === undefined && v.kind !== 'track' && held.has(v.hood)) }; LAST.set(w, x); return x;
}
export function ground(w: World, o: Outfit, v: Venue): number | undefined {
  const { held, men, spare } = holds(w, o), here = held.get(v.hood); if (here !== undefined) return 6 + Math.min(4, here);
  // a step into the next street wants something behind it: two places at the least, unless that's all that there is
  let back = 0; for (const [h, n] of held) if (beside(w, v.hood).has(h) || beside(w, h).has(v.hood)) back += n;
  if (!back || (back < 2 && spare)) return undefined;
  return Math.min(3, back / 2) + Math.min(4, men.get(v.hood) ?? 0) - (spare ? 6 : 1);
}
export function local(w: World, p: Person, hood: number): number { return p.hood === hood ? 8 : beside(w, hood).has(p.hood) ? 3 : -Math.min(9, Math.hypot(w.hoods[p.hood].x - w.hoods[hood].x, w.hoods[p.hood].y - w.hoods[hood].y) / 35); }
