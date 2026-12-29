// What the wars of the second edition bring their letters with (sim/v2/warboard.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Outfit, Person, War } from '../../sim/types';
import { closeKin, isAlive, isInside, type Ctx } from '../../sim/world';

type Sample = (c: Ctx, p: Person, n: number) => Cast | undefined;
const own = (c: Ctx, p: Person) => { const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; return o && !o.dissolved ? o : undefined; };
const rest = (c: Ctx, o: Outfit) => Object.values(c.w.outfits).filter((e) => !e.dissolved && e.id !== o.id && members(c.w, e).length > 2);
const men = (c: Ctx, o: Outfit, p: Person) => members(c.w, o).filter((q) => q.id !== p.id && isAlive(q) && !isInside(c.w, q));
/** A war that his outfit is in, made up if there isn't one, with its board. */
function war(c: Ctx, p: Person): { war: War; o: Outfit; e: Outfit } | undefined {
  const { w } = c, o = own(c, p); if (!o) return;
  let x = w.wars.find((q) => q.ended === undefined && (q.a === o.id || q.b === o.id));
  if (!x) { const e = rest(c, o)[0]; if (!e) return; x = { id: 800000 + w.wars.length, a: o.id, b: e.id, started: w.day, cause: 'a test', losses: { a: 0, b: 0 }, leaders: { a: 0, b: 0 }, fronts: [] } as unknown as War; w.wars.push(x); }
  const e = w.outfits[x.a === o.id ? x.b : x.a], v = w.v2!;
  if (!v.boards.some((b) => b.war === x.id)) v.boards.push({ war: x.id, seen: {}, exposed: [], tasks: {}, guards: [], round: 1, next: w.day + 7, log: [], orders: [], nerve: {}, stake: {}, watched: 0, pace: 'big' });
  return { war: x, o, e };
}
const pair: Sample = (c, p) => { const x = war(c, p); if (!x) return; const l = rest(c, x.o); return l.length > 1 ? { war: x.war.id, to: l[0].id, against: l[1].id } : undefined; };

export const BROUGHT: Record<string, Sample> = {
  v2_morning: () => ({ text: 'Somebody fired twice at a barber\'s pole.' }),
  v2_called: pair,
  v2_tie: (c, p, n) => { const x = war(c, p); if (!x) return; const kin = closeKin(c.w, p).filter(isAlive), q = n % 2 && kin.length ? c.rng.pick(kin) : c.rng.pick(men(c, x.e, p)); return q && { who: q.id, blood: n % 2 && kin.length ? 1 : 0, how: n % 2 && kin.length ? 'cousin' : 'an old friend', war: x.war.id, code: n % 3 ? 'family' : 'any' }; },
  v2_guards: (c, p, n) => { const x = war(c, p), l = x ? men(c, x.o, p) : []; if (!x || !l.length) return; const q = c.rng.pick(l); c.w.v2!.boards.find((b) => b.war === x.war.id)!.stake[q.id] = n % 2 ? 40 : 0; return { from: q.id, war: x.war.id }; },
  v2_won: (c, p) => { const x = war(c, p); return x && { war: x.war.id }; },
  v2_terms: (c, p, n) => { const x = war(c, p); if (!x) return; x.war.losses = { a: n % 3 * 3, b: (2 - n % 3) * 3 }; return { war: x.war.id }; },
  v2_after: (c, p, n) => { const x = war(c, p), l = x ? men(c, x.o, p) : []; return x && { war: x.war.id, widows: n % 3, dead: n % 4, hero: n % 2 && l.length ? c.rng.pick(l).id : -1 }; },
};
