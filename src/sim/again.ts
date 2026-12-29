// Letters that come round again. A man isn't told the same thing in the same words until he has been told it in nearly all the
// others: `anew` remembers, by a key, which lines of a list have been used, and picks from the ones that he has waited longest for.
import type { Ctx } from './world';

export function anew<T>(c: Ctx, key: string, list: readonly T[]): T {
  const said = (c.w.player.said ??= {}), had = (said[key] ??= []);
  const open = list.map((_, i) => i).filter((i) => !had.includes(i)), i = open.length ? c.rng.pick(open) : had.find((j) => j < list.length) ?? 0;
  said[key] = [...had.filter((j) => j !== i), i].slice(-Math.max(1, Math.ceil(list.length * 0.75)));
  return list[i];
}
