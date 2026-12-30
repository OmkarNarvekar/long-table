// The offices' month, and their wiring. What is in this folder is listed at the top of kit.ts.
import type { Ctx } from '../world';
import { delegated } from '../events';
import { stateOf } from './kit';
import { worthMonthly } from './worth';
import { wantsMonthly } from './wants';
import { othersMonthly, threatNow } from './blows';
import { director } from '../director';
import { Caller } from '../directors/caller';
import { blowCast, tellLost, tellWant, wireOfficeLetters } from './letters';

export function officesMonthly(c: Ctx) {
  const { w } = c;
  worthMonthly(c);
  wantsMonthly(c, (s) => tellWant(c, s), (s, h, to) => tellLost(c, s, h, to));
  othersMonthly(c);
  // the man he has handed the envelopes to deals with it, and it never reaches the player
  const t = w.player.auto || delegated(w, 'seats') ? threatNow(c) : undefined;
  if (t) { stateOf(w).blow = w.day; director.bring(c, 'of_blow', blowCast(t)); }
}
/** Somebody in an office is about to turn it on him, and has let it be known. */
export const OFFICE_CALLS = new Caller('the offices', {
  offers: (c) => {
    const { w } = c, t = w.player.auto || delegated(w, 'seats') ? undefined : threatNow(c);
    return t ? [{ kind: 'of_blow', with: blowCast(t), matters: 0.9, taken: () => { stateOf(w).blow = w.day; } }] : [];
  },
});
export const wireOffices = wireOfficeLetters;
