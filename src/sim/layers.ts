// Hooks for the systems layered on top of the people engine.
import type { Ctx } from './world';
import { booksYearly, recordHistory, streetMonthly, streetYearly } from './street';
import { opsMonthly, warsMonthly } from './ops';
import { familyQuarterly, familyYearly } from './family';
import { orgBrainQuarterly } from './orgbrain';
import { commissionYearly, maybeFormCommission } from './commission';
import { playerTable } from './table';

/** Layer 2, monthly: the rackets pay, operations move, wars are fought, and the player's table sits. */
export function layerTwoMonthly(c: Ctx, month: number) {
  streetMonthly(c);
  opsMonthly(c);
  warsMonthly(c);
  playerTable(c, month);
  if (month === 9 && c.w.commission) commissionYearly(c);
  if (month === 11) booksYearly(c);
}

/** Layer 2, quarterly: crews, recruiting, the Sunday tables, factions, and every outfit's strategy. */
export function layerTwoQuarterly(c: Ctx) {
  familyQuarterly(c);
  orgBrainQuarterly(c);
}

/** Layer 2, yearly: the city's businesses change, outfits are born and die, the Commission forms. */
export function layerTwoYearly(c: Ctx) {
  streetYearly(c);
  familyYearly(c);
  maybeFormCommission(c);
  recordHistory(c.w);
}
