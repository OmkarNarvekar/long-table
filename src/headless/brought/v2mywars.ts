// What a man's own wars in the second edition bring their letters with (sim/v2/mywars.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

type Sample = (c: Ctx, p: Person, n: number) => Cast | undefined;
const own = (c: Ctx, p: Person) => { const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; return o && !o.dissolved ? o : undefined; };
const rest = (c: Ctx, p: Person) => Object.values(c.w.outfits).filter((e) => !e.dissolved && e.id !== p.outfitId && members(c.w, e).length > 2);
const men = (c: Ctx, id: number, p: Person) => members(c.w, c.w.outfits[id]).filter((q) => q.id !== p.id && isAlive(q) && !isInside(c.w, q));
function feud(c: Ctx, p: Person, n: number) {
  const o = own(c, p), e = rest(c, p)[0]; if (!o || !e || o.boss === p.id) return;
  const l = men(c, n % 2 ? e.id : o.id, p).filter((q) => q.id !== o.boss); if (!l.length) return;
  const q = c.rng.pick(l), f = { id: 700000 + c.w.v2!.feuds.length, a: p.id, b: q.id, ao: o.id, bo: q.outfitId!, kind: 'street' as const, since: c.w.day, round: 3, next: c.w.day + 9, score: n % 3 * 30 - 30, patience: 20, over: 'a parking place', log: [] };
  c.w.v2!.feuds.push(f);
  return f;
}
export const BROUGHT: Record<string, Sample> = {
  v2_answer: (c, p, n) => {
    const o = own(c, p), e = rest(c, p)[0]; if (!o || !e) return;
    const by = n % 3 ? c.rng.pick(men(c, o.id, p)) : p, dead = c.rng.pick(men(c, e.id, p)); if (!by || !dead) return;
    c.w.v2!.killings.push({ by: by.id, dead: dead.id, from: o.id, to: e.id, day: c.w.day, due: c.w.day + 4 });
    return { i: c.w.v2!.killings.length - 1, by: by.id, dead: dead.id, to: e.id };
  },
  v2_mine: (c, p, n) => { const o = own(c, p), e = rest(c, p)[0]; if (!o || !e || o.boss === p.id) return; const dead = c.rng.pick(men(c, e.id, p)); return dead && { how: ['give', 'pay', 'deny', 'stand'][n % 4], dead: dead.id, to: e.id }; },
  v2_patience: (c, p, n) => { const f = feud(c, p, n); return f && { f: f.id }; },
  v2_yield: (c, p, n) => { const f = feud(c, p, n); return f && { f: f.id, won: n % 2 }; },
};
