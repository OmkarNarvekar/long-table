// What the court brings its letters with (sim/v2/court), for npm run check:cards.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const somebody = (c: Ctx, p: Person, n: number) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && !isInside(c.w, q) && q.id !== p.id && q.houseId !== p.houseId && q.outfitId === null && q.sex === (n % 2 ? 'f' : 'm')))!.id;
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_picked_up: (_c, p, n) => ({ who: p.id, job: 0, years: 1 + (n % 3) }),
  v2_friend_up: (c, p, n) => ({ who: somebody(c, p, n), job: 0, years: 1 + (n % 3) }),
  v2_client: (c, p, n) => ({ who: somebody(c, p, n), job: 0, fee: 90 }),
  v2_accused: (c, p, n) => ({ da: somebody(c, p, n) }),
};
