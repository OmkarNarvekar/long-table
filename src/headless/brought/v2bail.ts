// What the bonds bring their letters with (sim/v2/bail/bonds.ts), for npm run check:cards. The bond is made up for the letter.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { lendersNow, sign } from '../../sim/v2/bail/bonds';
import { isAlive, isInside, type Ctx } from '../../sim/world';

function bond(c: Ctx, p: Person, n: number) {
  const who = c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && !isInside(c.w, q) && q.id !== p.id && q.sex === (n % 3 ? 'm' : 'f')))!;
  return sign(c, { who: who.id, by: lendersNow(c)[n % 3].id, sum: 200, on: n % 2 ? { key: 'money', t: 'your money' } : { key: 'name', t: 'a signature' }, why: 'raid' });
}
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_bond_ran: (c, p, n) => { const b = bond(c, p, n); b.ran = c.w.day; return { b: b.id, who: b.who }; },
  v2_bond_sold: (c, p, n) => { const l = Object.values(c.w.outfits).filter((q) => !q.dissolved && q.id !== p.outfitId && q.boss !== undefined); if (!l.length) return; const b = bond(c, p, n), o = c.rng.pick(l); b.held = o.id; return { b: b.id, who: b.who, by: b.by, o: o.id }; },
};
