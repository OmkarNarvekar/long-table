// The ways in from nothing (sim/v2/starts.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { gameOf } from '../../sim/v2/small';
import type { Person } from '../../sim/types';
import { isAlive, type Ctx } from '../../sim/world';

const someone = (c: Ctx, p: Person) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && c.w.day - q.born > 17 * 365));
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_begin: (c, p) => { gameOf(c.w).friends = [someone(c, p), someone(c, p), someone(c, p)].map((q) => ({ id: q.id, want: 'coat', fear: 'dark', secret: 'reads', known: [] })); return {}; },
  v2_gate: (c, p, n) => { const q = someone(c, p); gameOf(c.w).mates = n % 2 && q.outfitId !== null ? [q.id] : []; return n % 3 ? { mate: q.id } : ({} as Cast); },
  v2_taken: (c) => { const l = Object.values(c.w.outfits).filter((o) => !o.dissolved && !o.small); return l.length ? { to: c.rng.pick(l).id } : undefined; },
};
