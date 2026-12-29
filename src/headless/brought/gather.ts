// What the evenings bring their letters with (gather/letters.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { age, isAlive, isInside, type Ctx } from '../../sim/world';
import type { Person } from '../../sim/types';

const pick = (c: Ctx, ok: (q: Person) => boolean) => { const all = Object.values(c.w.people).filter((q) => q.id !== c.w.player.charId && ok(q)); return all.length ? c.rng.pick(all) : undefined; };
const grown = (c: Ctx, q: Person) => isAlive(q) && !isInside(c.w, q) && age(c.w, q) >= 20;
const gone = (c: Ctx) => pick(c, (q) => q.died !== undefined && q.tier === 'full') ?? pick(c, (q) => q.died !== undefined);
const host = (c: Ctx) => pick(c, (q) => grown(c, q) && q.tier === 'full');

export const BROUGHT = {
  gather_wedding: (c: Ctx): Cast | undefined => { const h = host(c), g = pick(c, (q) => grown(c, q) && q.sex === 'm'), b = pick(c, (q) => grown(c, q) && q.sex === 'f'); return h && g && b && { host: h.id, groom: g.id, bride: b.id }; },
  gather_wake: (c: Ctx): Cast | undefined => { const h = host(c), d = gone(c); return h && d && { host: h.id, dead: d.id, place: -1 }; },
  gather_table: (c: Ctx): Cast | undefined => { const h = host(c); return h && { host: h.id }; },
  gather_feast: (c: Ctx): Cast | undefined => { const h = host(c); return h && { host: h.id }; },
  gather_photo: (c: Ctx, p: Person, n: number): Cast | undefined => { const d = gone(c), a = host(c), b = host(c); return d && a && b && { dead: d.id, by: a.id, day: c.w.day - 365 * 6, title: 'the wedding', gone: 1 + (n % 3), of: 6, to: n % 4 === 3 ? -1 : b.id, killer: n % 2 ? pick(c, (q) => grown(c, q) && q.id !== p.id)?.id ?? -1 : -1 }; },
  gather_ours: (c: Ctx, p: Person, n: number): Cast | undefined => { const d = pick(c, (q) => q.died !== undefined && q.houseId === p.houseId) ?? gone(c); return d && { dead: d.id, was: n % 2, place: -1 }; },
  gather_own: (_c: Ctx, _p: Person, n: number): Cast | undefined => ({ kind: ['wedding', 'table', 'party'][n % 3], n: 8 + (n % 3) * 4, a: -1, b: -1 }),
};
