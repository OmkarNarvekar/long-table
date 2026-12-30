// A letter that comes for a whole life, put together from a few short lists: how it begins, what it is about this time, how it ends. One line of
// each is said, of the ones that are so, and each list goes round by itself (again.ts), so the same two don't meet twice for a very long time.
import { anew } from '../again';
import type { Cast, Ref } from '../director';
import { ReasonPart } from '../directors/parts';
import { mark } from '../scenekit';
import type { Ctx } from '../world';
import { linesOf, openLines, speak, type Say } from './say';
import type { Stage } from './stage';

export type Pieces = Record<string, Say>;
/** All that it can say, for the card and its checks. */
export const allOf = (p: Pieces) => Object.values(p).flatMap(linesOf);
/** `aside`: the parts that one line can lean on, and a second line of the same letter shouldn't. `said`: is told every line that was chosen, as it is
 *  written. A list with nothing that is so today is left out. */
export function together(s: Stage, key: string, pieces: Pieces, join: string, aside: readonly string[] = [], said?: (line: string) => void): string {
  const used = new Set<string>(), leans = (l: string) => aside.filter((k) => new RegExp(`\\{${k}\\b`).test(l)), out: string[] = [];
  for (const [at, list] of Object.entries(pieces)) {
    const all = openLines(s, list), apart = all.filter((l) => !leans(l).some((k) => used.has(k))); if (!all.length) continue;
    const line = anew(s.c, `${key}:${at}`, apart.length ? apart : all);
    for (const k of leans(line)) used.add(k);
    said?.(line); out.push(speak(s, line));
  }
  return out.join(join);
}

/** One of several things that it can be, like a `ReasonPart`, and always one of those that he has gone longest without: the place where it happens,
 *  who brings the message. The letter that has one says when it is on his desk (`toldRounds`), and the day is kept in his marks. */
export class Round extends ReasonPart {
  constructor(private readonly key: string, all: Record<string, (c: Ctx, so: Cast) => boolean | number> | readonly string[]) { super(all); }
  private last(c: Ctx, which: Ref) { return c.w.player.marks?.[`${this.key}:${which}`] ?? -1; }
  fits(c: Ctx, so: Cast) { const all = super.fits(c, so), old = Math.min(...all.map(([k]) => this.last(c, k))); return all.filter(([k]) => this.last(c, k) === old); }
  told(c: Ctx, which: Ref) { mark(c.w, `${this.key}:${which}`); }
}
export function toldRounds(c: Ctx, parts: Record<string, unknown>, x: Cast) { for (const [k, part] of Object.entries(parts)) if (part instanceof Round && x[k] !== undefined) part.told(c, x[k]); }
