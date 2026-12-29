// What the times' cards share: a scene that is only told in its own years and only once to a house, and a few things that
// they ask about the house.
import { kids, marked, price, sib, year, ageOf } from '../../stories/kit';
import type { CardDef } from '../card';
import { scenes } from '../scene';
import { addWords } from '../say';
import type { Stage } from '../stage';

const scene = scenes({});
/** An era scene: only in its years, only once to a house. `era:key` is the mark that the old ones left. */
export function era(key: string, from: number, to: number, def: Omit<CardDef, 'every' | 'weight'> & { weight?: number; only?: (s: Stage) => boolean }) {
  const { weight = 2, only, ...rest } = def;
  return scene(key, { ...rest, every: 999, weight: (s) => (year(s.w) >= from && year(s.w) <= to && !marked(s.w, `era:${key}`) && (!only || only(s)) ? weight : 0) });
}

/** So much in this year's money, to him or from him. */
export const gets = (n: number) => (s: Stage) => { s.you.wealth += price(s.w, n); };
export const spends = (n: number) => (s: Stage) => { s.you.wealth = Math.max(0, s.you.wealth - price(s.w, n)); };
/** His children who are younger than this. */
export const young = (s: Stage, under: number) => kids(s.w, s.you).filter((q) => ageOf(s.w, q) < under);
export const hasSister = (s: Stage, key: string) => { const p = s.p(key); return !!p && sib(s.w, p).some((q) => q.sex === 'f'); };

addWords({
  /** The bank that the run is on. It is a word so that it has its capital at the start of a sentence. */
  bankname: (s) => String(s.x.bank),
  /** The star at the rally, for the same reason: one of them is "the" somebody. */
  starname: (s) => String(s.x.star),
});
