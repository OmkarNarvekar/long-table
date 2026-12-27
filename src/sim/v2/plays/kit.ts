// What the five kinds of night share. A play is the thing itself, once everybody is there: a board to look at, a list of what can be
// done about it, and an end. outing.ts opens one, passes it what was pressed and does the accounts; a play knows nothing of money.
import type { Job } from '../../types';
import type { Role } from '../../data/jobs';
import type { LessonKey } from '../data/craft';
import type { NightKind, Outing } from '../types';
import { tradeLevel } from '../../trades';
import type { Ctx, Person, World } from '../kit';

export interface Opt { key: string; label: string; hint?: string; p?: number; block?: string }
/** How it ended. `pay` is how much of it came home: 1 is what was promised. */
export type End = { end: 'won'; pay: number } | { end: 'turn' } | { end: 'home'; said: string };
export interface Table {
  c: Ctx; w: World; o: Outing; job: Job;
  /** Everybody who is there and can stand up, the player first. */
  men: Person[];
  /** How the job stands by itself, 0.05 to 0.96: the crew, the way in, the streets, what is known, and the noise so far. */
  base: number;
  /** Does anybody here know this? */
  knows(l: LessonKey): boolean;
  /** Something has happened tonight that a man could learn from. */
  met(l: LessonKey): void;
  say(s: string): void; louder(n: number): void; later(hours: number): void;
  /** Something for the morning's list. */
  mark(s: string): void;
}
export interface Play<S> {
  begin(t: Table): S;
  /** The board as the page draws it, the words above it, and everything that can be pressed now. */
  view(t: Table, s: S): { text: string; board: unknown; opts: Opt[] };
  act(t: Table, s: S, k: string): End | void;
  /** What a sensible man would press. */
  best(t: Table, s: S): string;
}
export const able = (t: Table, r: Role) => Math.max(0, ...t.men.map((p) => tradeLevel(p, r)));
export const bestOf = (t: Table, r: Role): Person => [...t.men].sort((a, b) => tradeLevel(b, r) - tradeLevel(a, r))[0];
export const KINDS_OF_NIGHT: NightKind[] = ['in', 'road', 'lean', 'hold', 'talk'];
