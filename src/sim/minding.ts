// What a head for money is worth to the man who minds places: how many he can keep and how much of the take he brings in.
// Kept free of imports from the street so the screens and the sim read one table.
import { YEAR } from './calendar';
import { ensureIndex } from './world';
import type { Person, World } from './types';

/** The name the street needs to have before it counts an associate as someone: the oath's own yardstick, less a little. */
export const NAME = 10;
/** How far along an associate is: a name, years in the crew (a man who was there before the books opened counts four), jobs pulled. */
export function seniority(w: World, a: Person): number {
  const years = a.joined === undefined ? 4 : Math.max(0, (w.day - a.joined) / YEAR);
  return a.standing + Math.min(6, years) * 1.5 + Math.min(10, a.scores ?? 0);
}
let seen: { w: World; day: number; set: Set<number> } | undefined;
/** Senior associates: in each soldier's sub-crew (or the crew's loose men), the one with a name who has been there longest, if there is anyone to be senior to. */
function seniors(w: World): Set<number> {
  if (seen && seen.w === w && seen.day === w.day) return seen.set;
  const groups = new Map<string, Person[]>();
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.rank !== 'associate' || p.outfitId === null) continue;
    const sp = p.sponsor !== undefined ? w.people[p.sponsor] : undefined;
    const key = sp && sp.rank === 'soldier' && sp.outfitId === p.outfitId && ensureIndex(w).alive.has(sp.id) && sp.capo === p.capo ? `s${sp.id}` : `l${p.outfitId}.${p.capo ?? -1}`;
    const l = groups.get(key) ?? []; l.push(p); groups.set(key, l);
  }
  const set = new Set<number>();
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const best = g.sort((x, y) => seniority(w, y) - seniority(w, x) || x.id - y.id)[0];
    if (best.standing >= NAME) set.add(best.id);
  }
  seen = { w, day: w.day, set };
  return set;
}
/** The rank a man minds places at: the associate who is leaned on counts a step above the rest. */
export const seniorRank = (w: World, p: Person): string => (p.rank === 'associate' && seniors(w).has(p.id) ? 'senior' : p.rank);

/** How many places a man can mind at once. Two is the ordinary man; a poor head for money is out of his depth with two,
 *  a good one can carry three and a master four. */
export function mindCap(acumen: number, rank: string = 'associate'): number {
  if (rank === 'picked1' || rank === 'picked2') return rank === 'picked1' ? 1 : 2;
  return (acumen < 4 ? 1 : acumen < 12 ? 2 : acumen < 17 ? 3 : 4) + (RANK_ROOM[rank] ?? 0);
}
/** Each step up the table is one more place he can have on his books. */
export const RANK_ROOM: Record<string, number> = { associate: 0, senior: 1, soldier: 2, capo: 3, consigliere: 4, underboss: 4, boss: 5 };

/** And nobody is late paying a man the street is afraid of: a place brings in more under a bigger name. */
export const RANK_TAKE: Record<string, number> = { picked1: 1.2, picked2: 1.2, capo: 1.05, consigliere: 1.12, underboss: 1.12, boss: 1.15 };
/** What the man who minds a place keeps of it. The men at the top table keep more. */
export const keepShare = (rank: string): number => (rank === 'underboss' || rank === 'consigliere' || rank === 'boss' ? 0.18 : rank === 'capo' || rank === 'picked1' || rank === 'picked2' ? 0.14 : 0.1);

/** What his books do to a place's month, against 1.00 for a man who is merely middling (head for money 8 or 9). */
export function acumenTake(acumen: number): number {
  return 0.6 + acumen / 21;
}

/** The same two facts in plain words, for the page. */
export function mindingWords(acumen: number, rank = 'associate'): { cap: number; take: number; line: string } {
  const cap = mindCap(acumen, rank), take = Math.round(acumenTake(acumen) * (RANK_TAKE[rank] ?? 1) * 100);
  const how = take >= 115 ? 'brings in a good deal more than most' : take >= 103 ? 'brings in a little more than most' : take >= 95 ? 'brings in about what anyone would' : take >= 85 ? 'lets some of it slip' : 'loses a good part of it';
  if (rank === 'picked1' || rank === 'picked2') return { cap, take, line: `Picked men hold ${cap === 1 ? 'one place' : 'two places'} at most, whatever their head for money. With his name and a head for money of ${acumen}, each ${how} (${take}% of the usual).` };
  return { cap, take, line: `Head for money ${acumen}: can mind up to ${cap === 1 ? 'one place' : `${cap} places`}, and each ${how} (${take}% of the usual).` };
}
