// Letters that come round again. A man isn't told the same thing in the same words until he has been told it in nearly all the
// others: `anew` remembers, by a key, which lines of a list have been used, and picks from the ones that he has waited longest for.
import type { World } from './types';
import type { Ctx } from './world';

/** A line is known by what it says, and not by its place: a list has only the lines that are true today, so the places move. */
const mark = (one: unknown, i: number): number => {
  if (typeof one !== 'string') return i;
  let h = 2166136261; for (let j = 0; j < one.length; j++) h = Math.imul(h ^ one.charCodeAt(j), 16777619);
  return h >>> 0;
};
export function anew<T>(c: Ctx, key: string, list: readonly T[]): T { const line = unheard(c, key, list); heard(c.w, key, list, line); return line; }
/** The same, for something that may not be said after all: nothing is noted until it is (`heard`). */
export function unheard<T>(c: Ctx, key: string, list: readonly T[]): T {
  const had = c.w.player.said?.[key] ?? [], open = list.filter((x, i) => !had.includes(mark(x, i)));
  if (open.length) return c.rng.pick(open);
  return list.map((x, i) => ({ x, at: had.indexOf(mark(x, i)) })).reduce((a, b) => (b.at < a.at ? b : a)).x;
}
export function heard<T>(w: World, key: string, list: readonly T[], line: T) {
  const said = (w.player.said ??= {}), one = mark(line, list.indexOf(line));
  // all but a quarter of them are remembered, so the oldest come back first and never in a set order
  said[key] = [...(said[key] ?? []).filter((j) => j !== one), one].slice(-Math.max(1, Math.ceil(list.length * 0.75)));
}
