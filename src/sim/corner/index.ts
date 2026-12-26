// The corner, month by month. What it is made of is in docs/CORNER.md.
import type { Ctx } from '../world';
import { isAlive } from '../world';
import { courtMonthly } from './court';
import { cornerOf, me } from './kit';
import { lifeMonthly } from './life';
import { anglesMonthly, envelopeMonthly, partnersMonthly } from './money';
import { nameMonthly } from './name';
import { placesMonthly } from './places';

export function cornerMonthly(c: Ctx) {
  const { w } = c, pl = me(w);
  if (w.player.auto || !pl || !isAlive(pl)) return;
  cornerOf(w);
  nameMonthly(c);
  envelopeMonthly(c);
  anglesMonthly(c);
  partnersMonthly(c);
  placesMonthly(c);
  courtMonthly(c);
  lifeMonthly(c);
}
export { cornerAct, cornerView } from './view';
