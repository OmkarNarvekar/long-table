// Threads: the stories that run between people for months or years. A scene on its own is over by the end of the month;
// a thread remembers. It has a stage, a day the next thing happens, how hot it has got, and a log of what has been said.
// This file is the kit the stories are written with. It imports nothing that imports it back, so the stories can register
// themselves here when they are loaded (the engine is in index.ts).
import type { DecisionFacts, Person, Thread, ThreadKind, World } from '../types';
import { chron, hatred, isAlive, isJailed, nid, P, type Ctx } from '../world';
import { considerFriends, considerRivals, endRivals } from '../ties';
import { first, nm } from '../text';
import { tidy } from '../prose';

/** One thing a person can do at a turn of a story. `w` is how likely the people in it are to choose it when nobody is asking the player. */
export interface TOpt { key: string; label: string; hint?: string; req?: string; off?: boolean; facts?: DecisionFacts; w?: number; run: (c: Ctx) => string | void }
/** A turn of a story. Built from the thread's state alone (no dice, no side effects): it is built more than once. */
export interface Beat { stamp: string; art: string; title: string; text: string; opts: TOpt[]; /** The player is asked; otherwise the people in it choose. */ me?: boolean }
/** Something the player may do about a story whenever he likes, from the Threads page. */
export interface TAct { key: string; label: string; hint: string; req?: string; off?: boolean; hours?: number; price?: number; run: (c: Ctx) => string }

export interface Arc {
  kind: ThreadKind;
  /** What it is called on the page: "A quarrel". */
  noun: string;
  /** A short name for this one: "Carmine and Sal". */
  name: (c: Ctx, t: Thread) => string;
  /** Where it stands, said the way the club would say it. */
  line: (c: Ctx, t: Thread) => string;
  /** Returns a reason when the story cannot go on (a principal dead, or gone from the life). */
  over?: (c: Ctx, t: Thread) => string | undefined;
  /** The next turn. Undefined: not this month. */
  beat: (c: Ctx, t: Thread) => Beat | undefined;
  /** What the player may do about it, if he is in it or hears of it. */
  acts?: (c: Ctx, t: Thread) => TAct[];
  /** Monthly: look for stories of this kind that have begun, among the people around the player. */
  seed?: (c: Ctx, circle: Set<number>) => void;
  /** Does it belong to the player (so that it is shown under "Yours")? */
  mine?: (c: Ctx, t: Thread) => boolean;
  /** How many may run at once. */
  cap?: number;
}

export const ARCS: Partial<Record<ThreadKind, Arc>> = {};
export function registerArc(a: Arc) { ARCS[a.kind] = a; }

export const threadsOf = (w: World): Thread[] => (w.threads ??= []);
export const live = (w: World, kind?: ThreadKind): Thread[] => threadsOf(w).filter((t) => !t.done && (kind === undefined || t.kind === kind));
export const me = (c: Ctx) => c.w.people[c.w.player.charId];
export const isMe = (c: Ctx, p: Person | undefined) => !!p && p.id === c.w.player.charId;
export const per = (w: World, id: number | undefined): Person | undefined => (id === undefined || id < 0 ? undefined : w.people[id]);
export const who = (c: Ctx, t: Thread): Person[] => [t.a, t.b, t.c].map((id) => per(c.w, id)).filter((p): p is Person => !!p);
/** The player's name for himself in a line: "you", or the name of someone else. */
export const S = (c: Ctx, p: Person) => (isMe(c, p) ? 'you' : nm(p));
export const F = (c: Ctx, p: Person) => (isMe(c, p) ? 'you' : first(p));
export const Hx = (c: Ctx, p: Person) => (isMe(c, p) ? 'your' : `${first(p)}'s`);

/** Is this thread already running between these two (either way round)? */
export function between(w: World, kind: ThreadKind, a: number, b: number | undefined): Thread | undefined {
  return live(w, kind).find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
}

export interface Open { a: number; b?: number; c?: number; outfit?: number; other?: number; stage: string; wait: [number, number]; heat?: number; vars?: Record<string, number | string>; line?: string }
export function openThread(c: Ctx, kind: ThreadKind, o: Open): Thread {
  const { w, rng } = c;
  const t: Thread = { id: nid(w), kind, a: o.a, b: o.b, c: o.c, outfit: o.outfit, other: o.other, stage: o.stage, since: w.day, next: w.day + rng.int(o.wait[0], o.wait[1]), heat: o.heat ?? 0, vars: o.vars ?? {}, log: [] };
  if (o.line) t.log.push({ day: w.day, text: tidy(o.line) });
  threadsOf(w).push(t);
  w.metrics.threadsOpened = (w.metrics.threadsOpened ?? 0) + 1;
  return t;
}

/** Move to the next stage and say when it happens. */
export function go(c: Ctx, t: Thread, stage: string, wait: [number, number]) {
  t.stage = stage; t.next = c.w.day + c.rng.int(wait[0], wait[1]); t.vars.at = c.w.day;
  // a quarrel that has come to a break is a rivalry in the engine's sense: both men are marked (ties.ts)
  if (t.kind === 'rivalry' && stage === 'break' && t.vars.tone !== 'friendly') {
    const a = P(c.w, t.a), b = P(c.w, t.b);
    if (a && b && hatred(c.w, a.id, b.id) + hatred(c.w, b.id, a.id) >= 30) considerRivals(c, a, b);
  }
}
export function say(c: Ctx, t: Thread, text: string) { t.log.push({ day: c.w.day, text: tidy(text) }); if (t.log.length > 30) t.log.shift(); }
/** Put it in the paper, too: for the turns the whole street would hear of. */
export function news(c: Ctx, t: Thread, text: string, weight = 1, pub = false, head?: string) {
  chron(c.w, { kind: 'thread', head, text: tidy(text), people: who(c, t).map((p) => p.id), houses: [...new Set(who(c, t).map((p) => p.houseId))], weight, public: pub });
}
export function close(c: Ctx, t: Thread, outcome: string, line?: string) {
  if (t.done) return;
  t.done = c.w.day; t.outcome = outcome;
  if (line) say(c, t, line);
  c.w.metrics.threadsClosed = (c.w.metrics.threadsClosed ?? 0) + 1;
  // a contest that ended well, or a quarrel that was put right, can leave two men friends (ties.ts)
  if (t.kind === 'rivalry' && (outcome === 'a won' || outcome === 'b won' || outcome === 'settled')) {
    const a = P(c.w, t.a), b = P(c.w, t.b);
    if (a && b) { endRivals(c, a, b); considerFriends(c, a, b); }
  }
}
export const heatBy = (t: Thread, n: number) => { t.heat = Math.max(0, Math.min(100, t.heat + n)); };
export const num = (t: Thread, k: string, d = 0) => { const v = t.vars[k]; return typeof v === 'number' ? v : d; };
export const bump = (t: Thread, k: string, n: number) => { t.vars[k] = num(t, k) + n; return num(t, k); };

/** One of several ways to say it. It is the same every time it is asked about the same turn, because a turn is built more than once; and a
 *  turn of that kind that comes to the player's desk again takes the next one (`t.told`), so he goes through them all before any comes back. */
export function vary<T>(t: Thread, salt: string | number, list: readonly T[]): T {
  let h = t.told === undefined ? Math.imul(t.id + 1, 2654435761) >>> 0 : 2166136261;
  const s = `${t.stage}:${salt}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return list[(h % 9973 + (t.told ?? 0)) % list.length];
}
/** The player is about to be told a turn of this kind: how many of them he has been told already. */
export function tellAgain(w: World, t: Thread) { const n = (w.player.turns ??= {}), k = `${t.kind}.${t.stage}`; t.told = n[k] ?? (w.seed + t.kind.length) % 97; n[k] = t.told + 1; }

export const heatWord = (h: number) => (h >= 80 ? 'on the edge' : h >= 55 ? 'hot' : h >= 30 ? 'simmering' : h >= 10 ? 'cool' : 'quiet');
export const alive = (p: Person | undefined): p is Person => isAlive(p);
/** Free to be asked something: not inside, not overseas. */
export const free = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isJailed(w, p) && !(p.away && p.away.until > w.day);
export { P };
