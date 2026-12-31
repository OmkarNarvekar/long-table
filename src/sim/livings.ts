// Who does what for a living. One place decides it for the whole city, for a family that has always been here, a boy who
// has turned sixteen, a man off the boat, and somebody who has left an outfit. The trades themselves are in data/livings.ts.
import { yearOf } from './calendar';
import { CREW_WORK, LIVINGS } from './data/livings';
import { ROLES } from './data/places';
import type { Person, World } from './types';
import { age, ensureIndex, isInside, skill, type Ctx } from './world';

/** Reads a value off a line drawn through the points. */
function at(line: [number, number][] | undefined, y: number): number {
  if (!line) return 1;
  let a = line[0];
  if (y <= a[0]) return a[1];
  for (const b of line) { if (y <= b[0]) return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); a = b; }
  return a[1];
}

/** Is this what somebody does for an outfit, and not for a wage? */
export const crooked = (role: string): boolean => !!ROLES[role]?.crime;

/** Honest work, for somebody of this age, on this street, this year. A boy often does what his father does, when it's a trade that can be handed down. */
export function livingFor(c: Ctx, p: { sex: 'm' | 'f'; age: number; hood: number }, father?: Person): string {
  const { w, rng } = c, y = yearOf(w.day), h = w.hoods[p.hood];
  const open = (k: string) => { const l = LIVINGS[k]; return !!l && !!l[p.sex] && p.age >= (l.min ?? 0); };
  if (father && father.role !== 'idle' && open(father.role) && rng.chance(0.3)) return father.role;
  const keys = Object.keys(LIVINGS).filter(open);
  return rng.weighted(keys, (k) => {
    const l = LIVINGS[k];
    return l[p.sex]! * at(l.when, y) * (l.docks ? l.docks[h?.docks ? 0 : 1] : 1) * (l.leans ? Math.max(0.35, 1 + l.leans * ((h?.wealth ?? 2) - 2.5) * 0.25) : 1);
  }) ?? 'clerk';
}
export const livingOf = (c: Ctx, p: Person, father?: Person): string => livingFor(c, { sex: p.sex, age: age(c.w, p), hood: p.hood }, father);

/** What a new man is put to by an outfit: what he is good at, mostly. */
export function crewWork(c: Ctx, p: Person): string {
  const { w, rng } = c, y = yearOf(w.day), a = age(w, p);
  return rng.weighted(Object.keys(CREW_WORK).filter((k) => a >= (CREW_WORK[k].min ?? 0)), (k) => {
    const d = CREW_WORK[k], s = d.like.reduce((n, x) => n + skill(p, x), 0) / d.like.length;
    return d.w * at(d.when, y) * Math.max(0.3, s / 9);
  }) ?? 'runner';
}

/** Four times a year. Men change their work, put it down when they are old, and stop calling themselves something they
 *  did for an outfit that they aren't in any more. A shop has its keeper, so nobody walks away from a counter. */
export function workMoves(c: Ctx) {
  const { w, rng } = c, idx = ensureIndex(w), house = w.player.houseId;
  for (const id of idx.alive) {
    const p = w.people[id];
    if (p.outfitId !== null || id === w.player.charId || isInside(w, p)) continue;
    // the ones who took bets or knew a judge can go on doing it for themselves; nobody carries slips for nobody
    if (crooked(p.role)) { if (p.role !== 'bookmaker' && p.role !== 'fixer' && rng.chance(0.3)) p.role = livingOf(c, p); continue; }
    const l = LIVINGS[p.role];
    if (!l || p.houseId === house) continue;
    const a = age(w, p);
    if (l.wage && a >= 64 && rng.chance(a >= 72 ? 0.3 : 0.08) || p.role === 'patrolman' && a >= 58 && rng.chance(0.15)) { p.role = 'retired'; continue; }
    if (p.tier === 'light' && (l.wage || p.role === 'idle') && a >= 18 && a < 60 && rng.chance(p.role === 'idle' ? 0.12 : 0.012)) p.role = livingOf(c, p);
  }
}
