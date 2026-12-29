// His job in the daytime and the thing that he wants (sim/v2/day/), for npm run check:cards.
import { fact, type Cast } from '../../sim/director';
import { AIM_KEYS } from '../../sim/v2/data/aims';
import { dayOf } from '../../sim/v2/day/kit';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const someone = (c: Ctx, p: Person) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && !isInside(c.w, q) && c.w.day - q.born > 20 * 365));
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_aim: (c, p, n) => {
    // "bring your people over" is read by the check as men under him, so it is only tried on a player who has some
    const hasMen = fact('men who answer to him').holds(c.w), open = AIM_KEYS.filter((k) => hasMen || k !== 'kin');
    const q = someone(c, p), key = n % 2 ? 'ruin' : open[n % open.length], mark = key === 'ruin' ? someone(c, p) : undefined;
    dayOf(c.w).aim = { key, since: c.w.day - 90, step: 0, who: mark?.id, known: q.id };
    return { who: q.id, key, ...(mark ? { mark: mark.id } : {}), ...(q.outfitId === null ? {} : { club: q.outfitId }) };
  },
  v2_blamed: (c, p, n) => { const q = someone(c, p), b = someone(c, p); return { who: q.id, take: 200, ...(n % 3 ? { boss: b.id } : {}) }; },
};
