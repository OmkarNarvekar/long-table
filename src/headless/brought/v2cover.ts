// What the umbrella brings its letters with (sim/v2/cover), for npm run check:cards. The friend, and the storm, are made up for the letter.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { ASKS_C } from '../../sim/v2/cover/data/asks';
import { POSTS_C } from '../../sim/v2/cover/data/posts';
import { befriend } from '../../sim/v2/cover/friends';
import { coverOf, friendOf } from '../../sim/v2/cover/state';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const somebody = (c: Ctx, p: Person, n: number) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && !isInside(c.w, q) && q.id !== p.id && q.houseId !== p.houseId && q.outfitId === null && q.sex === (n % 2 ? 'f' : 'm') && !friendOf(c.w, q.id)))!;
function friend(c: Ctx, p: Person, n: number) {
  const f = befriend(c, POSTS_C[n % POSTS_C.length], somebody(c, p, n), 60);
  if (n % 3) f.did.push({ d: c.w.day, t: 'Lost a charge sheet' }, { d: c.w.day, t: 'Rang you about a raid' });
  return f;
}
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_friend_asks: (c, p, n) => ({ who: friend(c, p, n).id, a: ASKS_C[n % ASKS_C.length].key }),
  v2_friend_bends: (c, p, n) => ({ who: friend(c, p, n).id }),
  v2_umbrella_terms: (c, p) => { const o = Object.values(c.w.outfits).filter((q) => !q.dissolved && q.id !== p.outfitId && q.boss !== undefined); return p.outfitId !== null && o.length ? { from: c.rng.pick(o).id } : undefined; },
  v2_clouds: (c, p, n) => { friend(c, p, n); const by = somebody(c, p, n + 1); coverOf(c.w).clouds = { since: c.w.day, at: c.w.day + 60, by: by.id, why: 'There are reformers at City Hall.' }; return { who: by.id }; },
  v2_storm: (c, p, n) => {
    const f = friend(c, p, n), by = somebody(c, p, n + 1);
    coverOf(c.w).storm = { by: by.id, since: c.w.day, why: '', week: 1, of: 6, told: 0, doubt: 10, next: f.id, seen: [], lines: n % 2 ? [{ d: c.w.day, t: 'Somebody offered them a chair.' }] : [] };
    return { who: f.id, by: by.id, week: 1 };
  },
  v2_storm_over: (c, p, n) => ({ by: somebody(c, p, n).id, broke: n % 2, n: n % 3, lines: 1, left: n % 4 ? 1 : 0 }),
};
