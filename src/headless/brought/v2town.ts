// What brings the letters of the town and its tables (sim/v2/town, sim/v2/tables.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { pledge } from '../../sim/v2/town/promises';
import { need } from '../../sim/v2/town/trades';
import type { Ctx } from '../../sim/world';
import { others, somebody } from './v2kit';

const WANT = ['money', 'man', 'silence'];
const known = (c: Ctx, p: Person) => ({ who: somebody(c, p, (q) => q.outfitId !== null).id });
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_told_off: (c, p) => ({ to: others(c, p)[0].id, hood: p.hood }),
  v2_called_in: (c, p, n) => ({ p: pledge(c, somebody(c, p), 'one').id, k: WANT[n % 3], hood: p.hood, sum: 45 }),
  v2_sent_for: known,
  v2_brought: known,
  v2_left_out: known,
  v2_wanted: (c) => { const x = need(c); return x && { need: x.id }; },
  v2_ruling: (c, p) => ({ t: JSON.stringify({ id: 1, issue: 'chair', by: others(c, p)[0].id, who: 'italian', visited: [], day: c.w.day }), text: 'The table said no.' }),
};
