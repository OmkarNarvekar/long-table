// The Director paces the letters. It never decides what happens: every letter it holds is still delivered, with the
// same choices, to the same person. What it decides is when. A crisis reaches the desk at once; a neighbour's request,
// a priest's visit or an offer from a man in a good suit waits for a quiet morning, so that a week with a funeral in it
// is not also a week of christenings, and a month with nothing in it gets something to read.
// It is also the door: `directorPasses` reads every letter against the player before it goes on the desk.
import type { Decision, DirectorState, World } from './types';
import { ears } from './ears';
import { fits, holds, wants } from './fits';
import { isAlive, type Ctx } from './world';

/** Letters that can wait, and the most days each may wait. Everything else is a crisis and is never held. */
const CAN_WAIT: Record<string, number> = {
  neighbour: 60, priest_visit: 60, christening: 30, moment: 6, upbringing: 60, marriage_offer: 45, telling: 10,
  petition: 21, op_result: 14, notice: 14, peace_offered: 14, election: 4, favour_asked: 30,
  island_offer: 90, island_rumours: 45, northmoor_offer: 90, northmoor_sale: 60,
};
/** The context keys that name a person, across the letters that can wait. */
const PERSON_KEYS = new Set(['child', 'a', 'b', 'who', 'target', 'from', 'by', 'asker', 'neighbour', 'person', 'holder', 'victim', 'capo', 'boss', 'chosen', 'debtor', 'creditor', 'spouse', 'suitor', 'kid', 'other', 'leader', 'priest']);
/** Letters written elsewhere (the storylets) say here how long they can wait, and which of their keys name people. */
export function allowWait(kind: string, days: number) { CAN_WAIT[kind] = days; }
export function personKeys(...keys: string[]) { for (const k of keys) PERSON_KEYS.add(k); }
/** Days between two letters that could wait. */
const GAP = 9;
/** Days a crisis keeps the desk clear of anything that could wait. */
const AFTER_CRISIS = 4;
/** Held letters past this many are not held any longer: the desk is simply busy. */
const MAX_HELD = 8;

export function ensureDirector(w: World): DirectorState {
  if (!w.director) w.director = { held: [], shown: [], quietSince: w.day, longestQuiet: 0 };
  const d = w.director as DirectorState & { lastCrisis?: number; lastFlavour?: number; forPlayer?: number };
  d.lastCrisis ??= -999; d.lastFlavour ??= -999; d.forPlayer ??= w.player.charId;
  return d;
}

type Dir = DirectorState & { lastCrisis: number; lastFlavour: number; forPlayer: number };

/** What a piece of writing says about the people in it. Any letter, scene, table story or case can carry one. */
export interface Casting {
  /** Keys of the cast that the words call "he": it is only told when they are men. Words that follow the person (he(p), his(p)) need none. */
  men?: string[];
  /** The same, for the ones the words call "she". */
  women?: string[];
  /** What an option or a result takes for granted about the player, by its name in fits.ts ("men who answer to him"). A title and a letter are read by the gate and need not say. */
  needs?: string[];
}
/** Are the people who were cast who the words say they are, and has the player got what the rest of it leans on? */
export function directorCasts(w: World, as: Casting, x: Record<string, number | string>): boolean {
  const wrong = (keys: string[] | undefined, sex: 'm' | 'f') => !!keys?.some((k) => { const q = x[k] === undefined || x[k] === '' ? undefined : w.people[Number(x[k])]; return !!q && q.sex !== sex; });
  return !as.needs?.some((k) => !holds(w, k)) && !wrong(as.men, 'm') && !wrong(as.women, 'f');
}

/**
 * The last thing asked of every letter, new or old, as it is about to be handed over: is it true of this player? The words are read
 * for what they take for granted (fits.ts): capos, a boss, men of his own, a son. A letter that could wait is not delivered at all if
 * he hasn't got them. A crisis is always delivered, because somebody is dead whether the wording is right or not. In both, an answer
 * that leans on something he hasn't got is taken off, as long as two that he can give are left.
 */
export function directorPasses(w: World, d: Decision, as: Casting = {}): boolean {
  if ((CAN_WAIT[d.kind] !== undefined || d.kind.startsWith('st_')) && d.kind !== 'thread_beat') {   // a turn of a thread is waited on: it is always delivered
    const no = wants(w, `${d.title}. ${d.text}`);
    if (!directorCasts(w, as, d.ctx)) no.push('a different cast');
    if (no.length) { ears.refused?.(w, d.kind, no); return false; }
  }
  const good = d.options.filter((o) => fits(w, `${o.label}. ${o.hint ?? ''}`));
  if (good.length < d.options.length && good.filter((o) => !o.off).length >= 2) d.options = good;
  return true;
}

/** Asked by raise() before a letter goes on the desk: true means the Director is holding it for later. */
export function directorHolds(c: Ctx, kind: string, ctx: Record<string, number | string>): boolean {
  const { w } = c;
  const wait = CAN_WAIT[kind];
  if (wait === undefined) return false;
  if (ctx.rung) return false;   // the oath and the race for a chair are what the player is waiting on: never held for a quiet morning
  const d = ensureDirector(w) as Dir;
  if (d.forPlayer !== w.player.charId) { d.held = []; d.forPlayer = w.player.charId; }
  if (d.held.length >= MAX_HELD) return false;
  const busy = w.pending.length > 0 || w.day - d.lastCrisis < AFTER_CRISIS || w.day - d.lastFlavour < GAP;
  if (!busy) return false;
  d.held.push({ kind, ctx, day: w.day, urgency: w.day + wait });
  w.metrics.directorHeld++;
  return true;
}

/** Called by raise() when a letter reaches the desk. */
export function directorShown(w: World, kind: string) {
  const d = ensureDirector(w) as Dir;
  if (CAN_WAIT[kind] !== undefined) d.lastFlavour = w.day; else d.lastCrisis = w.day;
  d.longestQuiet = Math.max(d.longestQuiet, w.day - d.quietSince);
  d.quietSince = w.day;
  d.shown.push(w.day);
  if (d.shown.length > 24) d.shown.shift();
}

/** Daily: if the desk is clear and the moment is right (or a held letter cannot wait any longer), deliver one. */
export function directorDaily(c: Ctx, deliver: (kind: string, ctx: Record<string, number | string>) => void) {
  const { w } = c;
  if (w.player.auto || !w.director || !w.director.held.length || w.pending.length) return;
  const d = ensureDirector(w) as Dir;
  if (d.forPlayer !== w.player.charId) { d.held = []; d.forPlayer = w.player.charId; return; }
  const pl = w.people[w.player.charId];
  if (!pl || !isAlive(pl)) return;
  d.held.sort((a, b) => a.urgency - b.urgency);
  const next = d.held[0];
  const quiet = w.day - d.lastCrisis >= AFTER_CRISIS && w.day - d.lastFlavour >= GAP;
  if (!quiet && w.day < next.urgency) return;
  d.held.shift();
  // a letter about somebody who has since died is not delivered: there is nobody left to answer it about
  for (const [k, v] of Object.entries(next.ctx)) if (PERSON_KEYS.has(k) && typeof v === 'number' && w.people[v] && !isAlive(w.people[v])) return;
  // nor is one about a trouble that has settled itself while it waited
  if (typeof next.ctx.trouble === 'number' && !w.troubles?.some((t) => t.id === next.ctx.trouble && !t.end)) return;
  w.metrics.directorReleased++;
  deliver(next.kind, next.ctx);
}

/** Days since anything reached the desk. A long quiet is when the Director lets the small letters of a life through:
 *  the neighbour at the door, the priest after Mass. */
export function quietFor(w: World): number { return w.director ? w.day - w.director.quietSince : 0; }

/** Monthly, for the record: a month in which nothing reached the desk. */
export function directorMonthly(w: World) {
  if (w.player.auto) return;
  const d = ensureDirector(w);
  if (w.day - d.quietSince >= 28) w.metrics.quietMonths++;
}

/** What the Director is holding, for the Back Room's "see the reasoning". */
export function directorView(w: World): { held: { kind: string; since: number; by: number }[]; quietDays: number; longestQuiet: number } {
  const d = ensureDirector(w);
  return { held: d.held.map((h) => ({ kind: h.kind, since: h.day, by: h.urgency })), quietDays: w.day - d.quietSince, longestQuiet: d.longestQuiet };
}
