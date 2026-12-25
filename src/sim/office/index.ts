// The offices' month, and their wiring. What is in this folder is listed at the top of kit.ts.
import type { Ctx } from '../world';
import { delegated } from '../events';
import { stateOf } from './kit';
import { worthMonthly } from './worth';
import { wantsMonthly } from './wants';
import { othersMonthly, threatNow } from './blows';
import { tellBlow, tellLost, tellWant, wireOfficeLetters } from './letters';

export function officesMonthly(c: Ctx) {
  const { w } = c;
  worthMonthly(c);
  wantsMonthly(c, (s) => tellWant(c, s), (s, h, to) => tellLost(c, s, h, to));
  othersMonthly(c);
  const t = w.pending.length > 1 && !delegated(w, 'seats') ? undefined : threatNow(c);
  if (t) { stateOf(w).blow = w.day; tellBlow(c, t); }
}
export const wireOffices = wireOfficeLetters;
