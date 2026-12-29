// The rackets, all of them, and how to ask for one: `RACKETS[key]`. Each has its own sheet in counter.ts, goods.ts or paper.ts, and what
// a sheet can say is in kit.ts. A new racket is its sheet and its name on this list. The order is what the dice go by, so add at the end.
import type { RacketKind } from '../../types';
import { afterhours, bookmaking, gambling, loansharking, numbers, parking, protection, vending } from './counter';
import { airport, blackmarket, bootlegging, chop, cigarettes, counterfeit, docks, fish, garment, hijacking, narcotics } from './goods';
import type { Racket } from './kit';
import { carting, construction, fraud, labour, realestate } from './paper';

export const ALL = [
  bootlegging, numbers, loansharking, protection, gambling, hijacking, docks, blackmarket, construction, carting, narcotics, labour, fraud, realestate,
  vending, garment, airport, chop, afterhours, fish, cigarettes, parking, bookmaking, counterfeit,
];
export const RACKETS = Object.fromEntries(ALL.map((r) => [r.key, r])) as unknown as Record<RacketKind, Racket<RacketKind>>;
export const RACKET_KEYS: RacketKind[] = ALL.map((r) => r.key);

// the places they are run from
export { VENUE_KINDS, venueName, type VenueKindDef } from '../venues';
