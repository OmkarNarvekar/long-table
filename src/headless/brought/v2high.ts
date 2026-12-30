// What brings the letters of the big chairs and of losing one (sim/v2/high), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { SCENES } from '../../sim/v2/data/high';
import { asked, want } from '../../sim/v2/high/captain';
import { high } from '../../sim/v2/high/kit';
import type { AskKind, FallV2, FallWhy } from '../../sim/v2/types';
import type { Ctx } from '../../sim/world';
import { head, others, somebody } from './v2kit';

const WHY: FallWhy[] = ['lost', 'broken', 'walked', 'door', 'inside'];
const ASK: AskKind[] = ['hit', 'hear', 'money', 'men', 'still'];
/** He has lost it. */
function fall(c: Ctx, p: Person, n: number): FallV2 {
  const o = others(c, p)[0], men = members(c.w, o).filter((q) => q.id !== p.id).map((q) => q.id);
  return (high(c.w).fall = { since: c.w.day - 40, why: WHY[n % WHY.length], of: o.id, name: o.name, rank: 'capo', tier: 2, home: p.hood, hot: 50, by: o.id, men, box: 400, back: 3, sold: [], helped: [] });
}
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_fallen: (c, p, n) => { fall(c, p, n); return {}; },
  v2_serve: (c, p, n) => { fall(c, p, n).serve = somebody(c, p).id; return { n: n % SCENES.length }; },
  v2_caught_up: (c, p, n) => { const f = fall(c, p, n); return { man: n % 2 ? f.men[0] : somebody(c, p).id }; },
  v2_door: (c, p) => { const by = somebody(c, p), from = somebody(c, p, (q) => q.id !== by.id); c.w.schemes.push({ id: c.w.nextId++, kind: 'murder', owner: by.id, target: p.id, accomplices: [], progress: 80, started: c.w.day, reason: 'the chair' }); return { by: by.id, from: from.id }; },
  v2_was_somebody: (c, p) => ({ who: somebody(c, p, (q) => q.outfitId === null).id, of: 'The Bellini family' }),
  // only a captain is asked
  v2_order: (c, p, n) => { if (p.rank !== 'capo') return undefined; const o = others(c, p)[0], a = want(c, head(c, o)!, o, ASK[n % ASK.length]) ?? want(c, head(c, o)!, o, 'money'); if (!a) return; asked(c, a); return {}; },
  v2_second: (c, p) => { high(c.w).own = [somebody(c, p).id]; return { by: head(c, others(c, p)[0])!.id }; },
};
