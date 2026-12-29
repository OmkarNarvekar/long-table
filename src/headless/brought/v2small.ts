// What the first years of the second edition bring their letters with (sim/v2/small.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Outfit, Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const others = (c: Ctx, p: Person) => Object.values(c.w.outfits).filter((o) => !o.dissolved && o.id !== p.outfitId && members(c.w, o).length > 2);
const head = (c: Ctx, o: Outfit) => { const b = o.boss === undefined ? undefined : c.w.people[o.boss]; return isAlive(b) ? b : undefined; };
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_crate2: (c, p) => { const l = others(c, p).flatMap((o) => members(c.w, o)).filter((q) => q.id !== p.id && !isInside(c.w, q)); return l.length ? { who: c.rng.pick(l).id } : undefined; },
  v2_hunted: (c, p, n) => { const l = others(c, p); if (!l.length) return; const o = c.rng.pick(l), b = head(c, o); return { by: o.id, ...(b && n % 3 ? { head: b.id } : {}) }; },
};
