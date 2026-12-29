// What the first years of the second edition bring their letters with (sim/v2/small.ts), for npm run check:cards.
import { fact, type Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import { gameOf } from '../../sim/v2/small';
import type { Outfit, Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const others = (c: Ctx, p: Person) => Object.values(c.w.outfits).filter((o) => !o.dissolved && o.id !== p.outfitId && members(c.w, o).length > 2);
const head = (c: Ctx, o: Outfit) => { const b = o.boss === undefined ? undefined : c.w.people[o.boss]; return isAlive(b) ? b : undefined; };
/** Has he anybody under him? Most of these are only ever raised for one who has. */
const leading = (c: Ctx, p: Person) => p.outfitId !== null && c.w.outfits[p.outfitId].boss === p.id && fact('men who answer to him').holds(c.w);
/** Somebody in another outfit. */
const stranger = (c: Ctx, p: Person) => { const l = others(c, p).flatMap((o) => members(c.w, o)).filter((q) => q.id !== p.id && !isInside(c.w, q)); return l.length ? c.rng.pick(l) : undefined; };
/** Some boy or man of the city. */
const lad = (c: Ctx, p: Person) => { const l = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && q.sex === 'm' && q.outfitId === null && !isInside(c.w, q) && c.w.day - q.born > 17 * 365); return l.length ? c.rng.pick(l) : undefined; };
/** The boys across the street, every other time. */
const kids = (c: Ctx, p: Person, n: number) => { const l = others(c, p), g = gameOf(c.w); g.kids = n % 4 === 3 || !l.length ? undefined : c.rng.pick(l).id; return g.kids === undefined ? undefined : c.w.outfits[g.kids]; };

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_collector: (c, p, n) => { const q = lad(c, p), l = others(c, p); return q && l.length ? { who: q.id, from: c.rng.pick(l).id, truth: ['real', 'bluff', 'dropped'][n % 3] } : undefined; },
  v2_crate: (c, p, n) => { const q = stranger(c, p), k = kids(c, p, n); return q && q.outfitId !== null ? { who: q.id, from: q.outfitId, what: 'a rolled painting of a cow', ...(k ? { kids: k.id } : {}) } : undefined; },
  v2_stranger: (c, p, n) => { const q = lad(c, p); return q && { who: q.id, ...[{ kind: 'sent', why: 'He is very well fed for a boy with a paper bag.' }, { kind: 'home', why: 'His father has married again.' }][n % 2] }; },
  v2_gangnight: (c, p, n) => { const k = kids(c, p, n), b = k && head(c, k); return { ...(k ? { kids: k.id } : {}), ...(b ? { head: b.id } : {}) }; },
  v2_aside: (c, p) => { const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId], l = o ? members(c.w, o).filter((q) => q.id !== p.id && isAlive(q)) : []; return l.length ? { who: c.rng.pick(l).id } : undefined; },
  v2_habit: (c, p, n) => (leading(c, p) ? { q: ['money', 'second', 'attack', 'quarrel'][n % 4] } : undefined),
  v2_crate2: (c, p) => { const l = others(c, p).flatMap((o) => members(c.w, o)).filter((q) => q.id !== p.id && !isInside(c.w, q)); return l.length ? { who: c.rng.pick(l).id } : undefined; },
  v2_hunted: (c, p, n) => { const l = others(c, p); if (!l.length) return; const o = c.rng.pick(l), b = head(c, o); return { by: o.id, ...(b && n % 3 ? { head: b.id } : {}) }; },
};
