// Letters that come round again. A man isn't told the same thing in the same words until he has been told it in nearly all the
// others: `anew` remembers, by a key, which lines of a list have been used, and picks from the ones that he has waited longest for.
import type { World } from './types';
import type { Ctx } from './world';

export function anew<T>(c: Ctx, key: string, list: readonly T[]): T { const line = unheard(c, key, list); heard(c.w, key, list, line); return line; }
/** The same, for something that may not be said after all: nothing is noted until it is (`heard`). */
export function unheard<T>(c: Ctx, key: string, list: readonly T[]): T {
  const had = c.w.player.said?.[key] ?? [], open = list.map((_, i) => i).filter((i) => !had.includes(i));
  return list[open.length ? c.rng.pick(open) : had.find((j) => j < list.length) ?? 0];
}
export function heard<T>(w: World, key: string, list: readonly T[], line: T) {
  const said = (w.player.said ??= {}), i = list.indexOf(line);
  said[key] = [...(said[key] ?? []).filter((j) => j !== i), i].slice(-Math.max(1, Math.ceil(list.length * 0.75)));
}
