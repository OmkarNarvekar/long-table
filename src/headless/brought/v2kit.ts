// Who is about, for the samples of the second edition.
import { members } from '../../sim/outfits';
import type { Outfit, Person } from '../../sim/types';
import { age, isAlive, isInside, type Ctx } from '../../sim/world';

export const BROUGHT = {};
export const somebody = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => { const l = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && q.tier === 'full' && age(c.w, q) >= 18 && !isInside(c.w, q) && ok(q)); return c.rng.pick(l); };
export const head = (c: Ctx, o: Outfit) => { const b = o.boss === undefined ? undefined : c.w.people[o.boss]; return isAlive(b) ? b : undefined; };
/** The outfits that have a man at the head and a few under him, without his own. */
export const others = (c: Ctx, p: Person) => c.rng.shuffle(Object.values(c.w.outfits).filter((o) => !o.dissolved && o.id !== p.outfitId && head(c, o) && head(c, o)!.id !== p.id && members(c.w, o).length > 3));
