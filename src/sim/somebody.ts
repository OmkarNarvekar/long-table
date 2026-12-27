// Who a letter or a scene is about, when it is about somebody the player hasn't met. Anybody he deals with, pays, threatens or is
// owed by has to be a person who lives in the city, so that he can be looked up, and so that he remembers. People who only walk
// past can stay nameless. Neighbours come first, and among them the ones who already know the player.
import { newHouseFor } from './family';
import { makePerson } from './gen';
import type { Heritage, Person, World } from './types';
import { age, ensureIndex, isAlive, isAway, isInside, P, type Ctx } from './world';

export interface Want { sex?: 'm' | 'f'; roles?: readonly string[]; age: readonly [number, number]; also?: (p: Person) => boolean }
/** Somebody in nobody's outfit who answers the description, and is about. */
export function somebody(c: Ctx, want: Want, o: { not?: Iterable<number | undefined>; hood?: number; warm?: (p: Person) => boolean } = {}): Person | undefined {
  const { w, rng } = c, you = w.player.charId, hood = o.hood ?? w.people[you]?.hood, not = new Set([you, ...(o.not ?? [])]), pool: Person[] = [], idx = ensureIndex(w);
  for (const id of idx.alive) {
    const p = w.people[id]; if (not.has(id) || p.outfitId !== null || p.rank !== 'none' || (want.sex && p.sex !== want.sex)) continue;
    if (want.roles ? !want.roles.includes(p.role) : p.role === 'child' || p.role === 'patrolman') continue;
    const a = age(w, p); if (a < want.age[0] || a > want.age[1] || (want.also && !want.also(p)) || isInside(w, p) || isAway(w, p)) continue;
    pool.push(p);
  }
  const p = rng.weighted(pool, (q) => (q.hood === hood ? 60 : 1) * (w.rels[`${q.id}>${you}`]?.mems?.length || o.warm?.(q) ? 8 : 1));
  return p && known(w, p);
}
/** From now on the city keeps him in detail. */
export function known(w: World, p: Person): Person { if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); } return p; }

/** A man who has come from somewhere else, and stays. */
export function newcomer(c: Ctx, o: { role: string; heritage: Heritage; years: number; hood: number }): Person {
  const house = newHouseFor(c, o.heritage, o.hood), p = makePerson(c, { sex: 'm', age: o.years, heritage: o.heritage, houseId: house.id, last: house.name, hood: o.hood, tier: 'full', role: o.role });
  house.head = p.id; return p;
}

/** The lawyer his people send for: the same one every time, until he dies. */
export function counsel(w: World): string {
  const now = P(w, w.player.counsel); if (now && isAlive(now) && !isInside(w, now)) return now.last;
  let best: Person | undefined;
  for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.role === 'lawyer' && p.sex === 'm' && p.outfitId === null && id !== w.player.charId && age(w, p) >= 28 && !isInside(w, p) && (!best || p.id < best.id)) best = p; }
  if (!best) return 'the lawyer'; w.player.counsel = best.id; return known(w, best).last;
}
