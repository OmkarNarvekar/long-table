// What brings the letters of the chairs (sim/v2/chairs) and of the Office (sim/v2/office.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { declareWar } from '../../sim/ops';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { city } from '../../sim/v2/chairs/kit';
import { agree, type Terms } from '../../sim/v2/chairs/pacts';
import { nid } from '../../sim/world';
import { officeOf } from '../../sim/v2/kit';
import type { Errand, ErrandKind } from '../../sim/v2/types';
import type { Ctx } from '../../sim/world';
import { head, others, somebody } from './v2kit';

function errand(c: Ctx, p: Person, n: number): Errand {
  const [o, q] = others(c, p), k = (['offer', 'call', 'warn', 'last'] as ErrandKind[])[n % 4];
  return { id: nid(c.w), k, from: head(c, o)!.id, to: head(c, q)!.id, fo: o.id, ao: q.id, day: c.w.day, due: c.w.day + 7, pay: 60, sold: [], ...(k === 'offer' || k === 'call' ? { pact: { k: 'stand', against: others(c, p).find((x) => x !== o && x !== q)!.id } } : { about: somebody(c, p).id }) };
}
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  // only the head of an outfit is asked
  v2_offer: (c, p, n) => { if (c.w.outfits[p.outfitId ?? -1]?.boss !== p.id) return; const [a, e] = others(c, p), t: Terms = [{ k: 'stand' as const, against: e.id }, { k: 'leave' as const }, { k: 'lend' as const, sum: 500 }][n % 3]; return { a: a.id, terms: JSON.stringify(t), why: 'He wanted to.' }; },
  v2_stand: (c, p) => { const u = c.w.outfits[p.outfitId ?? -1]; const [s, e, x] = others(c, p); for (const y of c.w.wars) if (!y.ended) y.ended = c.w.day; const pact = agree(c, s, u ?? x, { k: 'stand', against: e.id }, 'x y', { secret: true }), war = declareWar(c, s, e, 'a dog'); c.w.pending = []; return war ? { pact: pact.id, war: war.id, side: s.id } : undefined; },
  v2_carry: (c, p, n) => ({ e: JSON.stringify(errand(c, p, n)) }),
  v2_lose: (c, p, n) => { const e = errand(c, p, n); city(c.w).errands = [e]; const man = somebody(c, p, (q) => q.outfitId === e.fo && q.id !== e.from); return man && { e: e.id, who: man.id, pay: 150 }; },
  v2_vote: (c, p, n) => { const o = n % 2 ? others(c, p)[0] : c.w.outfits[p.outfitId ?? -1] ?? others(c, p)[0]; const names = members(c.w, o).filter((q) => q.id !== p.id && q.rank === 'soldier').slice(0, 3).map((q) => q.id); if (!names.length) return; officeOf(c.w, o).vote = { day: c.w.day + 7, names }; return { o: o.id }; },
  v2_up: (c, p) => { const o = c.w.outfits[p.outfitId ?? -1]; if (!o) return; const l = members(c.w, o).filter((q) => q.id !== p.id && q.rank === 'soldier'); return l.length ? { who: c.rng.pick(l).id } : undefined; },
};
