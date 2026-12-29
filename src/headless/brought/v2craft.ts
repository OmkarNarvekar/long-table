// Getting good at it (sim/v2/craft.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_hired: (c, p, n) => {
    const l = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && !isInside(c.w, q) && c.w.day - q.born > 20 * 365), o = Object.values(c.w.outfits).filter((x) => !x.dissolved && x.id !== p.outfitId && members(c.w, x).length > 2);
    return o.length ? { who: c.rng.pick(l).id, to: c.rng.pick(o).id, line: n % 2 ? 'in' : 'front' } : undefined;
  },
};
