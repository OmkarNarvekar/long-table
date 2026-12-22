// The shape of an outfit: who answers to whom. A capo has a crew; inside a crew every associate is "with" a soldier,
// the made man who vouched for him and takes a piece of what he earns. A man's line of command runs from his
// sponsor to his capo, the underboss and the boss.
import type { Outfit, Person, World } from './types';
import { isAlive, loyalty, P, siblings, type Ctx } from './world';
import { members } from './outfits';

/** The associates a soldier will carry, and the most he will carry when the crew has no one else to put them with. */
export const MAX_GUYS = 5;
const MOST_GUYS = 8;

/** Every associate in the crew is with a soldier of that crew, if the crew has one to spare. Made men answer to the capo directly. */
export function assignSponsors(c: Ctx, o: Outfit) {
  const { w, rng } = c;
  const m = members(w, o);
  const soldiers = m.filter((p) => p.rank === 'soldier');
  const load = new Map<number, number>();
  const valid = (a: Person) => {
    const s = P(w, a.sponsor);
    return !!s && isAlive(s) && s.outfitId === o.id && s.rank === 'soldier' && s.capo === a.capo && s.id !== a.id;
  };
  for (const a of m) if (a.rank === 'associate' && valid(a)) load.set(a.sponsor!, (load.get(a.sponsor!) ?? 0) + 1);
  // the fathers and the brothers go first: a boy is with his father if his father is in the same crew
  const assoc = m.filter((a) => a.rank === 'associate' && !valid(a)).sort((a, b) => Number(b.father !== undefined) - Number(a.father !== undefined) || a.id - b.id);
  for (const a of m) if (a.rank !== 'associate' && a.sponsor !== undefined) a.sponsor = undefined;
  for (const a of assoc) {
    a.sponsor = undefined;
    // a man the capo brought with him answers to the capo himself
    if (a.capo === undefined || (a.pledge && a.pledge.to === a.capo)) continue;
    const sibs = new Set(siblings(w, a).map((x) => x.id));
    let best: Person | undefined, bestScore = -1e9;
    for (const cap of [MAX_GUYS, MOST_GUYS]) {
      for (const s of soldiers) {
        if (s.capo !== a.capo || s.id === a.id) continue;
        const n = load.get(s.id) ?? 0;
        if (n >= cap) continue;
        const kin = s.id === a.father ? 40 : sibs.has(s.id) ? 30 : s.houseId === a.houseId ? 22 : 0;
        // the player's men are the ones he goes out and gets; nobody is handed to him but his own blood
        if (s.id === w.player.charId && !kin && !w.player.auto) continue;
        const score = kin + (s.hood === a.hood ? 5 : 0) + loyalty(w, a.id, s.id) * 0.15 - n * 4 + rng.next() * 3;
        if (score > bestScore) { bestScore = score; best = s; }
      }
      if (best) break;
    }
    if (best) { a.sponsor = best.id; load.set(best.id, (load.get(best.id) ?? 0) + 1); }
  }
}

/** The associates who are with this soldier. */
export function guysOf(w: World, soldier: Person): Person[] {
  if (soldier.outfitId === null) return [];
  const o = w.outfits[soldier.outfitId];
  return o ? members(w, o).filter((a) => a.rank === 'associate' && a.sponsor === soldier.id) : [];
}

/** Who a man answers to, nearest first, up to the boss. The consigliere advises; he does not command. */
export function lineOfCommand(w: World, p: Person): Person[] {
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const out: Person[] = [];
  if (!o) return out;
  const add = (q: Person | undefined) => { if (q && isAlive(q) && q.id !== p.id && !out.some((x) => x.id === q.id)) out.push(q); };
  if (p.rank === 'associate') add(P(w, p.sponsor));
  if (p.rank === 'associate' || p.rank === 'soldier') add(P(w, p.capo));
  if (p.rank !== 'boss' && p.rank !== 'underboss' && p.rank !== 'consigliere') add(members(w, o).find((q) => q.rank === 'underboss'));
  if (p.rank !== 'boss') add(P(w, o.boss));
  return out;
}
