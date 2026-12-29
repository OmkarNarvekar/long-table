// What a crime is. Everything about one kind of work is on its own sheet, in a file of its own: who and what it wants, the ways in and
// how each one ends, the things it can turn up as, the loose ends it leaves, and the moment when there is more to be had. The rest of the
// game asks the crime and does not go by its name. There are five formulas, by how the night goes, and an odd crime says only where
// it differs. A recipe for a new one is in docs/HANDOFF.md, "A crime". (JobDef, Twist and the rest are in ../jobs.ts.)
import type { Job, Outfit, Person, World } from '../../types';
import type { Ctx } from '../../world';
import type { hooks } from '../../jobs';
import type { BeatDef, BeatOpt, JobApproach, JobDef, Lead, Tale, Twist } from '../jobs';

// ---------------------------------------------------------------- the sheet

/** A line about how it ended. Most are true whatever happened. One that isn't says when it is: only after these ways in, only when it had
 *  turned up as one of these, or not after or as any of these. */
export type Ending = string | { t: string; ways?: string[]; turns?: string[]; not?: string[] };
/** The lines that are true of this night. */
export function told(lines: Ending[] | undefined, way: string, turn?: string): string[] {
  const out: string[] = [];
  for (const x of lines ?? []) {
    if (typeof x === 'string') out.push(x);
    else if ((!x.ways || x.ways.includes(way)) && (!x.turns || (!!turn && x.turns.includes(turn))) && !x.not?.some((n) => n === way || n === turn)) out.push(x.t);
  }
  return out;
}

/** A way in, and how it ends when it comes off. (`win` stands by itself after the line that says who was along. No money in it.) */
export interface Way extends JobApproach { win: Ending[] }
/** One more: it has gone the way it was meant to, and there is more to be had by whoever stays for it. `ways` are the places, in the
 *  crime's own list, of the ways in that it makes sense after. */
export interface Moment extends Omit<BeatDef, 'key' | 'opts'> { opts: Omit<BeatOpt, 'key'>[] }

/** Somebody who might be offered it. */
export interface Asked { w: World; p: Person; o?: Outfit }
/** It is over, one way or the other. */
export interface Done { c: Ctx; w: World; job: Job; leader: Person; crew: Person[]; o?: Outfit; ok: boolean; hooks: typeof hooks }
/** What an odd crime does that no other does. War work is taught these in warwork.ts, because it needs the war. */
export interface Odd {
  /** Whether this man could be offered it at all. */
  open?: (z: Asked) => boolean;
  /** Whether it exists now for this outfit. Only war work is asked. */
  live?: (w: World, o: Outfit) => boolean;
  /** Points it at somebody, or at a place. Only war work is asked. */
  aim?: (c: Ctx, job: Job, leader: Person) => void;
  /** What comes of it, besides what comes of any crime. It can return a sentence for the story. */
  after?: (z: Done) => string | void;
}

/** What is on every sheet, whatever the formula. */
export interface Sheet extends Omit<JobDef, 'approaches' | 'twists' | 'leads' | 'tale' | 'more' | 'night' | 'building' | 'theirs' | 'boat' | 'scene'> {
  ways: Way[];
  /** How it goes off loud, and how it does not go off at all. (There is no {where} in these.) */
  mess?: Ending[]; fail?: Ending[];
  /** The things it can turn up as. */
  turns?: Twist[];
  /** The loose ends it can leave: another crime, on the board. */
  leads?: Lead[];
  more?: Moment[];
}

// ---------------------------------------------------------------- the money

/** The money was too easy. Against what a sheet says a job is worth, small work pays about half, the middling a third
 *  or less, and the big scores a fifth down to a tenth. Smooth along the log of the job's own middle, so no job sits on a cliff. */
const PAY_CURVE: [number, number][] = [[2.9, 0.5], [3.5, 0.3], [4.0, 0.19], [4.7, 0.1]];
export function payScale(def: Pick<JobDef, 'pay'>): number {
  const mid = (def.pay[0] + def.pay[1]) / 2;
  if (mid <= 0) return 1;
  const x = Math.log10(mid);
  if (x <= PAY_CURVE[0][0]) return PAY_CURVE[0][1];
  for (let i = 1; i < PAY_CURVE.length; i++) {
    const [x1, y1] = PAY_CURVE[i];
    if (x <= x1) { const [x0, y0] = PAY_CURVE[i - 1]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  }
  return PAY_CURVE[PAY_CURVE.length - 1][1];
}
/** What a man has to put up front for a way in shrinks with what the job pays, or the dearer ways in would never be worth it. */
function scaled(a: JobApproach, k: number): JobApproach {
  if (k >= 1 || !a.cost || a.cost <= 1) return a;
  const cost = Math.max(10, Math.round((a.cost * k) / 10) * 10);
  return { ...a, cost, hint: a.hint.split('$' + a.cost.toLocaleString('en-US')).join('$' + cost.toLocaleString('en-US')) };
}

// ---------------------------------------------------------------- the crime

export type Night = 'in' | 'road' | 'lean' | 'hold' | 'talk';
export interface Crime extends JobDef {}
export abstract class Crime {
  constructor(night: Night, sheet: Sheet) {
    const { ways, mess = [], fail = [], turns, more, ...rest } = sheet, k = payScale(sheet);
    Object.assign(this, rest); this.night = night;
    // a way in that only one of its stories has joins the rest, marked as that story's, so that no other story ever shows it
    const own = (turns ?? []).flatMap((t) => (t.approach ? [{ ...t.approach, twist: t.key }] : []));
    this.approaches = [...ways.map(({ win: _win, ...a }) => a), ...own].map((a) => scaled(a, k));
    this.twists = turns;
    const win = Object.fromEntries(ways.filter((x) => x.win.length).map((x) => [x.key, x.win]));
    this.tale = { win, mess, fail } satisfies Tale;
    this.more = (more ?? []).map(({ opts, ...m }, i) => ({ key: `more_${sheet.key}${i ? i + 1 : ''}`, ...m, opts: opts.map((o, n) => ({ key: `o${n + 1}`, ...o })) }));
  }
  /** What an odd one does is sometimes written with the part of the game that it needs. */
  teach(odd: Odd) { Object.assign(this, odd); }
}

/** A place, a prize, a way in, and somebody who owned it. */
export class BreakIn extends Crime { constructor(sheet: Sheet & Pick<JobDef, 'building'>) { super('in', sheet); } }
/** A load, a road, and whoever wants to stop it. */
export class Run extends Crime { constructor(sheet: Sheet & Pick<JobDef, 'theirs' | 'boat'>) { super('road', sheet); } }
/** Somebody who doesn't want to, and what he's afraid of. */
export class Lean extends Crime { constructor(sheet: Sheet) { super('lean', sheet); } }
/** A door or a street, until morning. */
export class Hold extends Crime { constructor(sheet: Sheet & Pick<JobDef, 'scene'>) { super('hold', sheet); } }
/** One person, and what you tell them. */
export class Talk extends Crime { constructor(sheet: Sheet) { super('talk', sheet); } }

export const FORMULA = { in: BreakIn, road: Run, lean: Lean, hold: Hold, talk: Talk } as const;
