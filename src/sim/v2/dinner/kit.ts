// A table, and people round it who don't all like each other. What this file knows is how two of them get on side by side. What the
// evening is for is in peace.ts and mountain.ts.
import { atWar } from '../../ops';
import { he, He } from '../../text';
import { yearOf } from '../../calendar';
import { hatred, kinWord, loyalty, P, skill } from '../../world';
import { v2, me, type Ctx, type Person, type World } from '../kit';
import { CANT, HABITS, LIKES } from './data/habits';
import type { DinnerV2, GuestV2, HabitKey } from './types';

export const dinnerOf = (w: World): DinnerV2 | undefined => w.v2?.dinner;
export const dining = (w: World) => !!w.v2?.dinner && !w.v2.dinner.end;
export const setTable = (w: World, d: DinnerV2) => { v2(w).dinner = d; };

/** How it goes with these two side by side: more than nothing is trouble. And why, for whoever is putting out the cards. */
export function beside(w: World, a: GuestV2, b: GuestV2): { n: number; why?: string } {
  const p = P(w, a.id), q = P(w, b.id); if (!p || !q) return { n: 0 };
  if (p.outfitId !== null && q.outfitId !== null && p.outfitId !== q.outfitId && atWar(w, p.outfitId, q.outfitId)) return { n: 3, why: 'Their people are at war.' };
  const h = Math.max(hatred(w, p.id, q.id), hatred(w, q.id, p.id));
  if (h > 18) { const who = hatred(w, p.id, q.id) >= hatred(w, q.id, p.id) ? p : q, m = [...(w.rels[`${who.id}>${(who === p ? q : p).id}`]?.mems ?? [])].filter((x) => ['wound', 'betrayal', 'humiliation', 'slight'].includes(x.kind)).sort((x, y) => y.w - x.w)[0]; return { n: 3, why: m ? `${who.first} hasn't forgiven something from ${yearOf(m.day)}.` : `${who.first} can't look at ${(who === p ? q : p).first}.` }; }
  if (kinWord(w, p, q)) return { n: -1, why: 'They\'re family.' };
  if (CANT[a.habit] === b.habit || CANT[b.habit] === a.habit) { const x = CANT[a.habit] === b.habit ? p : q, y = x === p ? q : p; return { n: 2, why: `${x.first} can't bear ${y.first}, who ${HABITS[x === p ? b.habit : a.habit].does}.` }; }
  if (LIKES[a.habit] === b.habit || LIKES[b.habit] === a.habit) return { n: -1, why: 'They\'d get on.' };
  if (loyalty(w, p.id, q.id) + loyalty(w, q.id, p.id) > 60) return { n: -1, why: 'They\'re old friends.' };
  return { n: 0 };
}
export const guest = (d: DinnerV2, id: number) => d.guests.find((g) => g.id === id)!;
/** Everybody who has a neighbour, with the neighbour. The two at the ends sit next to the player, who behaves. */
export function pairs(d: DinnerV2): [GuestV2, GuestV2][] {
  const out: [GuestV2, GuestV2][] = [];
  for (let i = 0; i + 1 < d.chairs.length; i++) { const a = d.chairs[i], b = d.chairs[i + 1]; if (a !== null && b !== null) out.push([guest(d, a), guest(d, b)]); }
  return out;
}
/** Habits for everybody, as different as they can be. What somebody's like comes first. */
export function habitsFor(c: Ctx, ps: Person[]): GuestV2[] {
  const left = c.rng.shuffle(Object.keys(HABITS) as HabitKey[]);
  return ps.map((p) => { const own = left.find((k) => HABITS[k].of?.some((t) => p.traits.includes(t))) ?? left[0] ?? c.rng.pick(Object.keys(HABITS) as HabitKey[]); if (left.includes(own)) left.splice(left.indexOf(own), 1); return { id: p.id, habit: own }; });
}
export function sit(d: DinnerV2, id: number, chair: number) {
  if (d.stage !== 'seats' || chair < 0 || chair >= d.chairs.length || !d.guests.some((g) => g.id === id)) return;
  const was = d.chairs.indexOf(id), there = d.chairs[chair]; if (was >= 0) d.chairs[was] = there; d.chairs[chair] = id;
}
export const stand = (d: DinnerV2, id: number) => { const i = d.chairs.indexOf(id); if (d.stage === 'seats' && i >= 0) d.chairs[i] = null; };
/** The best that anybody could do with these guests, or as near as makes no difference: each is moved to where there's least trouble. */
export function bySense(w: World, d: DinnerV2) {
  const ids = d.guests.map((g) => g.id).filter((id) => id !== d.mountain?.out), n = d.chairs.length; d.chairs = Array.from({ length: n }, (_, i) => ids[i] ?? null);
  const cost = () => pairs(d).reduce((s, [a, b]) => s + beside(w, a, b).n, 0);
  for (let pass = 0; pass < 4; pass++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const had = cost(); [d.chairs[i], d.chairs[j]] = [d.chairs[j], d.chairs[i]]; if (cost() >= had) [d.chairs[i], d.chairs[j]] = [d.chairs[j], d.chairs[i]]; }
}
export const fillWords = (t: string, a: Person, b?: Person) => t.replace(/\{a\}/g, a.first).replace(/\{b\}/g, b?.first ?? '').replace(/\{he\}/g, he(a)).replace(/\{He\}/g, He(a)).replace(/\{his\}/g, a.sex === 'm' ? 'his' : 'her').replace(/\{him\}/g, a.sex === 'm' ? 'him' : 'her');
export const charm = (w: World) => skill(me(w), 'presence');
