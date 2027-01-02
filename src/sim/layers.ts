// Hooks for the systems layered on top of the people engine.
import { schismMonthly } from './schism';
import { schemersMonthly } from './schemers';
import { members } from './outfits';
import { gripesMonthly } from './gripes';
import { hatMonthly } from './hat';
import { poachMonthly } from './poach';
import { placedMonthly } from './placed/month';
import { tradesMonthly } from './trades';
import { myTurnings } from './turnings';
import type { Ctx } from './world';
import { booksYearly, recordHistory, streetMonthly, streetYearly } from './street';
import { opsMonthly, warsMonthly } from './ops';
import { watchMonthly } from './watch';
import { familyQuarterly, familyYearly } from './family';
import { orgBrainQuarterly } from './orgbrain';
import { commissionYearly, maybeFormCommission } from './commission';
import { playerTable } from './table';
import { callElections, resolveElections, seatsMonthly, seatsQuarterly, seatsYearly, discoverSecrets } from './seats';
import { lawMonthly } from './law';
import { precautionsMonthly } from './precautions';
import { spendMonthly } from './spend';
import { informantsMonthly, ratHuntQuarterly } from './informants';
import { pardonsYearly, prisonMonthly } from './prison';
import { aiScoresMonthly, offerJobsMonthly } from './jobs';
import { racketsMonthly } from './rackets';
import { deniablesMonthly, turnedMonthly } from './deniables';
import { director } from './director';
import { threadsMonthly } from './threads';
import { tiesMonthly } from './ties';
import { crewsMonthly } from './crews';
import { crewNamesMonthly } from './crewnames';
import { raise } from './events';
import { groundMonthly } from './ground';
import { crackdownsMonthly } from './crackdown';
import { forceMonthly } from './force';
import { officesMonthly } from './office';
import { insideMonthly } from './yard';
import { penMonthly } from './pen';
import { erasMonthly } from './eras';
import { brewMonthly } from './brew';
import { knowsMonthly } from './knows';
import { chainMonthly } from './chain';
import { moodMonthly } from './mood';
import { outsMonthly } from './out';
import { unionsMonthly } from './unions';
import { arrangeYearly, matchesMonthly } from './matches';
import { heirsMonthly } from './heirs';
import { talkMonthly } from './talk';
import { gatherMonthly } from './gather';
import { troublesMonthly } from './troubles';
import { fearedMonthly } from './feared';
import { pickedMonthly } from './crews';
import { raidsMonthly } from './corner/raids';
import { cornerMonthly } from './corner';
import { frontsMonthly } from './places/front';
import { listsMonthly } from './lists/list';
import { fearedPlayerMonthly } from './fearedletters';

/** Layer 2, monthly: the rackets pay, operations move, wars are fought, and the player's table sits. */
export function layerTwoMonthly(c: Ctx, month: number) {
  outsMonthly(c.w);
  groundMonthly(c);
  streetMonthly(c);
  raidsMonthly(c);
  opsMonthly(c);
  watchMonthly(c);
  warsMonthly(c);
  playerTable(c, month);
  fearedMonthly(c, month);
  fearedPlayerMonthly(c);
  poachMonthly(c);
  schemersMonthly(c, members);
  gripesMonthly(c);
  schismMonthly(c);
  pickedMonthly(c);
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

/** Layer 3, monthly: envelopes go out, cases move, informants talk, and the prisons have their own month. */
export function layerThreeMonthly(c: Ctx, month: number) {
  erasMonthly(c);
  seatsMonthly(c);
  lawMonthly(c);
  precautionsMonthly(c);
  // his own people inside the system: how they are getting on, and whose name is on a list (placed/)
  placedMonthly(c);
  tradesMonthly(c, month);
  myTurnings(c);
  spendMonthly(c);
  // the Department: the captains and what they need, a manhunt if there is one, the fight for the chair (force/)
  forceMonthly(c, month);
  // the other offices: what each brings in, what the men in them want, and who they are turned on (office/)
  officesMonthly(c);
  brewMonthly(c);
  crackdownsMonthly(c);
  hatMonthly(c);
  informantsMonthly(c);
  // whose word it was: right hands, and the cases that climb from the man who did it to the man who wanted it (chain.ts)
  chainMonthly(c);
  prisonMonthly(c);
  // and what the player's own men inside want from him (yard/)
  insideMonthly(c);
  // his own time, if he is the one doing it: the yard, and what he can get done in there (pen/)
  penMonthly(c);
  if (month === 8) callElections(c);
  if (month === 10) resolveElections(c);
  // the work: offers, other crews' scores, the deniables, men turned inside other outfits, life at the door
  offerJobsMonthly(c);
  aiScoresMonthly(c);
  deniablesMonthly(c);
  racketsMonthly(c);
  cornerMonthly(c);
  frontsMonthly(c);
  listsMonthly(c);
  turnedMonthly(c);
  troublesMonthly(c);
  director.askRound(c);
  threadsMonthly(c);
  tiesMonthly(c, month);
  knowsMonthly(c);
  moodMonthly(c);
  crewsMonthly(c, month);
  crewNamesMonthly(c, raise);
  // the family: marriages between the houses, the ones being arranged, and who comes next
  unionsMonthly(c);
  matchesMonthly(c);
  heirsMonthly(c);
  // between two people: what each of them is after, whose word has run out, who wants to see the player
  talkMonthly(c);
  gatherMonthly(c);
}

/** Layer 3, quarterly: the outfits buy what they can, and look hard at the men they suspect. */
export function layerThreeQuarterly(c: Ctx) {
  seatsQuarterly(c);
  discoverSecrets(c);
  ratHuntQuarterly(c);
}

/** Layer 3, yearly: retirements, rotations and careers. */
export function layerThreeYearly(c: Ctx) {
  seatsYearly(c);
  pardonsYearly(c);
  arrangeYearly(c);
}
