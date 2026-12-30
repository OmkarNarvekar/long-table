// What the story of the eight, and the ten months in it, both have to know: how old somebody is, whether there's much of a case against the
// player by the way that he has really lived, and who could sit at that table.
import { casesAgainst } from '../../law';
import { feel, hatred } from '../../world';
import type { Cast } from '../../director';
import { has, me, mine, orgOf, P, type Ctx, type Person, type World } from '../kit';

export const ageOf = (w: World, p: Person) => Math.floor((w.day - p.born) / 365.25);
export const SEATS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const;
/** Is there so little against him that he could be tried by himself, and go home? It's his own heat that counts, and what he has been inside for.
 *  His outfit's cases, and how loud it has been, only count so far: a quiet man in a loud outfit is just the one that a judge would let go. */
export const thinCase = (w: World) => { const you = me(w), o = mine(w), g = o && orgOf(w, o).noise; return (you.heat ?? 0) + (has(you, 'didtime') ? 22 : 0) + (o ? Math.min(12, casesAgainst(w, o.id).length * 6) : 0) + Math.min(12, ((g?.jobs ?? 0) + (g?.rackets ?? 0)) * 0.08) < 40; };
/** One of the seven: from his own outfit, out of prison, no relation, and nobody at the table has the same first name. */
export const sits = (p: Person, { w }: Ctx, so: Cast) => {
  const you = me(w); if (p.outfitId === null || p.outfitId !== you.outfitId || p.houseId === you.houseId || p.spouse === you.id || mine(w)?.boss === p.id || p.first === you.first) return false;
  return !SEATS.some((k) => { const q = so[k] === undefined ? undefined : P(w, Number(so[k])); return !!q && (q.id === p.id || q.first === p.first); });
};
/** The ones who matter, and the ones who have some history with him, come first. */
export const matters = (p: Person, { w }: Ctx) => 1 + Math.max(0, feel(w, p.id, me(w).id).affection) * 0.08 + hatred(w, p.id, me(w).id) * 0.06 + (p.rank === 'associate' ? 0 : 1.5);
