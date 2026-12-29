// Who is close to whom, for the words in a case. A case never says "your sister" to somebody who hasn't got one: it asks here for the
// nearest relative there really is, and has other words ready for a person with nobody.
import { age, getRel, kinLabel, siblings } from '../../world';
import type { Person, World } from '../../types';
import { free, P } from '../kit';

/** Married, or of one blood, or the husband or wife of somebody who is. */
export function related(w: World, a: Person | undefined, b: Person | undefined): boolean {
  if (!a || !b) return false;
  if (a.id === b.id || a.houseId === b.houseId || kinLabel(w, a, b)) return true;
  const s = P(w, a.spouse), t = P(w, b.spouse); return !!(s && kinLabel(w, s, b)) || !!(t && kinLabel(w, a, t));
}
/** The nearest first. Somebody grown up, who is about, and who isn't one of `not`. */
export function nearest(w: World, of: Person, not: readonly (number | undefined)[] = []): Person | undefined {
  const ok = (p: Person | undefined): p is Person => free(w, p) && age(w, p) >= 18 && p.id !== w.player.charId && !not.includes(p.id), kids = of.children.map((x) => P(w, x));
  const sibs = siblings(w, of), rings: (Person | undefined)[][] = [sibs.filter((s) => s.sex === 'f'), [P(w, of.mother)], sibs, [P(w, of.father)], kids, [P(w, of.spouse)], sibs.flatMap((s) => s.children.map((x) => P(w, x)))];
  for (const ring of rings) { const xs = ring.filter(ok).sort((a, b) => (getRel(w, b.id, of.id)?.mems.length ?? 0) - (getRel(w, a.id, of.id)?.mems.length ?? 0) || a.id - b.id); if (xs.length) return xs[0]; }
  return undefined;
}
/** The husband or wife of somebody, who could be sitting in the room. */
export const wedTo = (w: World, p: Person | undefined): Person | undefined => { const s = P(w, p?.spouse); return s && s.id !== w.player.charId && free(w, s) ? s : undefined; };
