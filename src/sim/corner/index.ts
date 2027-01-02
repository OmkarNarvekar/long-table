// The corner, month by month. What it is made of is in docs/CORNER.md.
import type { Ctx } from '../world';
import { isAlive } from '../world';
import { courtMonthly } from './court';
import { cornerOf, me } from './kit';
import { holdingsMonthly } from './holdings';
import { lifeMonthly } from './life';
import { anglesMonthly, envelopeMonthly, partnersMonthly } from './money';
import { nameMonthly } from './name';
import { placesMonthly } from './places';

export function cornerMonthly(c: Ctx) {
  const { w } = c, pl = me(w);
  if (!pl || !isAlive(pl)) return;
  // what he has put away goes on earning, and the market on moving, whether or not he is playing it
  if (w.player.auto) { if (w.player.corner?.holds?.length) holdingsMonthly(c, true); return; }
  cornerOf(w);
  nameMonthly(c);
  envelopeMonthly(c);
  anglesMonthly(c);
  holdingsMonthly(c, false);
  partnersMonthly(c);
  placesMonthly(c);
  courtMonthly(c);
  lifeMonthly(c);
}
export { cornerAct, cornerView } from './view';
