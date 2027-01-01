// The house that the Director plays in: who is in the player's chair, what is lying in front of him, what people are to each other, and how
// much quiet he should have. All of it is told to the Director once, when the game is wired, and none of it is in the Director's own files.
import { BestOffer, Pace, type House } from '../director';
import type { Cast } from '../director';
import type { World } from '../types';
import { closeKin, getRel, isAlive, P, type Ctx } from '../world';

/** What one person can be to another, from 0 to 1. The strongest of these counts. A new sort of tie is one more line. */
export const TIES: ((c: Ctx, a: number, b: number) => number)[] = [
  // what he feels, for or against
  ({ w }, a, b) => { const r = getRel(w, a, b); return r ? Math.max(Math.abs(r.f.affection), Math.abs(r.f.fear)) / 60 : 0; },
  // his own family, whatever he feels
  ({ w }, a, b) => { const p = P(w, a), q = P(w, b); return p && q && closeKin(w, p).includes(q) ? 0.8 : 0; },
  // the man he answers to, and the ones who answer to him
  ({ w }, a, b) => { const p = P(w, a), q = P(w, b); return p && q && (p.capo === b || q.capo === a) ? 0.5 : 0; },
];
/** Places where something can lie in front of him. The desk is one. A mechanic with a table of its own adds it here. */
export const LYING: ((w: World) => readonly { kind: string; ctx: Cast }[])[] = [(w) => w.pending];

export const HOUSE: House = {
  seat: (w) => { const p = P(w, w.player.charId); return w.player.auto ? 'nobody' : !isAlive(p) ? 'gone' : p.away && p.away.until > w.day ? 'away' : 'here'; },
  lying: (w) => (LYING.length === 1 ? LYING[0](w) : LYING.flatMap((f) => f(w))),
  between: (c, a, b) => Math.min(1, TIES.reduce((n, f) => (n >= 1 ? n : Math.max(n, f(c, a, b))), 0)),
};
export const PACE = new Pace({ gap: 9, afterCrisis: 4, afterBig: 21, held: 8, desk: 3, flat: 40, steer: 150, dull: 420, shift: 40, round: 2, fades: 75, rises: 240, loud: 0.65 });
export const TASTE = { pace: PACE, between: HOUSE.between };
export const OPEN = { house: HOUSE, pace: PACE, chooser: new BestOffer(TASTE) };
