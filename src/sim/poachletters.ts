// The letters about whose work it was (see poach.ts): another crew has done a job that was on the player's table, a capo has come
// about the work the player keeps doing for him, and, when the player is the boss, two capos who want a ruling.
import { raise } from './events';
import { leadOf } from './crews';
import { infl } from './kit';
import { pairOf, poachHooks, takenLately } from './poach';
import type { Person, Poaching } from './types';
import { has, isAlive, isInside, loyalty, P, skill, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** The two of them, if they are both still there to argue. */
export function sides(c: Ctx, x: X): { x: Poaching; taker: Person; from: Person } | undefined {
  const p = me(c), taker = P(c.w, Number(x.taker)), from = P(c.w, x.from === undefined ? leadOf(p) : Number(x.from));
  if (!isAlive(taker) || !isAlive(from) || taker.outfitId !== p.outfitId || from.outfitId !== p.outfitId) return undefined;
  const pair = pairOf(c.w, taker.id, from.id);
  return pair && { x: pair, taker, from };
}
const bossOf = (c: Ctx): Person | undefined => { const p = me(c); return p.outfitId !== null ? P(c.w, c.w.outfits[p.outfitId]?.boss) : undefined; };
/** The boss, if there is one to take it to and he is neither of the two. */
export function judge(c: Ctx, s: { taker: Person; from: Person }): Person | undefined {
  const b = bossOf(c);
  return isAlive(b) && !isInside(c.w, b) && b.id !== me(c).id && b.id !== s.taker.id && b.id !== s.from.id ? b : undefined;
}
/** The one who does the talking is the capo whose crew it is. */
export const wordOdds = (c: Ctx, from: Person, taker: Person) => clamp(0.3 + skill(from, 'presence') * 0.025 + (from.standing - taker.standing) / 200 + loyalty(c.w, taker.id, from.id) / 300 - (has(taker, 'greedy') || has(taker, 'climber') ? 0.1 : 0), 0.1, 0.85);
/** Which way a boss leans: what he thinks of the two of them, and how often it has happened. */
export const bossOdds = (c: Ctx, b: Person, s: { x: Poaching; taker: Person; from: Person }) => clamp(0.35 + (loyalty(c.w, b.id, s.from.id) - loyalty(c.w, b.id, s.taker.id)) / 120 + takenLately(c.w, s.x) * 0.07, 0.1, 0.9);
/** What a man owes for the work he had: about what a week of it would fetch. */
export const owed = (c: Ctx, n: number) => Math.round((infl(c.w) * 70 * clamp(n, 1, 5)) / 5) * 5;

export function wirePoach() {
  poachHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
}
