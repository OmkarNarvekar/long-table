// How much quiet there is between one thing and the next. A crisis reaches the player at once; what can wait waits for a quiet morning, so
// that a week with a funeral in it is not also a week of christenings, and a month with nothing in it gets something to read.
import type { DirectorState, World } from '../types';
import { arcOf, type Arc } from './arc';

export interface PaceRules {
  /** Days between two scenes that could wait. */
  gap: number;
  /** Days that a crisis keeps clear of anything that could wait. */
  afterCrisis: number;
  /** Days of quiet that the biggest scene there is buys when it is over. */
  afterBig: number;
  /** Past this many, nothing more is held: the desk is simply busy. */
  held: number;
  /** With this much on the desk, nobody is asked for more. */
  desk: number;
  /** Days with nothing at all before what is brewing is hurried along, and the fewest between one such push and the next. */
  flat: number; steer: number;
  /** Days without a loud one that come to the same thing. */
  dull: number;
  /** Days that such a push moves it by. */
  shift: number;
  /** The most scenes that are chosen in one month. */
  round: number;
  /** Days in which the memory of a scene falls to a third, and in which the wish for a bigger one comes most of the way back. */
  fades: number; rises: number;
  /** From this size on, a scene counts as a loud one. */
  loud: number;
}
export class Pace {
  constructor(readonly rules: PaceRules) {}
  /** The shape of the story just now (arc.ts). */
  arc(w: World, d: Dir): Arc { return arcOf(w, d, this.rules); }
  /** Is there room this morning for something that could wait? */
  quiet(w: World, d: Dir): boolean { return w.day - d.lastCrisis >= this.rules.afterCrisis && w.day - d.lastFlavour >= this.rules.gap && w.day >= (d.quietUntil ?? 0); }
}
/** The Director's own notes. They are kept in the world, so that they are saved with it. */
export type Dir = DirectorState & { lastCrisis: number; lastFlavour: number; forPlayer: number };
export function notes(w: World): Dir {
  if (!w.director) w.director = { held: [], shown: [], quietSince: w.day, longestQuiet: 0 };
  const d = w.director;
  d.since ??= w.day; d.lastCrisis ??= -999; d.lastFlavour ??= -999; d.forPlayer ??= w.player.charId;
  return d as Dir;
}
