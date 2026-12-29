// The rackets, all of them, and how to ask for one: `RACKETS[key]`. Each has its own sheet in counter.ts, goods.ts or paper.ts, and what
// a sheet can say is in kit.ts. A new racket is its sheet and its name on this list. The order is what the dice go by, so add at the end.
import type { RacketKind } from '../../types';
import { afterhours, bookmaking, gambling, loansharking, numbers, parking, protection, vending } from './counter';
import { airport, blackmarket, bootlegging, chop, cigarettes, counterfeit, docks, fish, garment, hijacking, narcotics } from './goods';
import type { Label, Racket } from './kit';
import { carting, construction, fraud, labour, realestate } from './paper';

export const ALL = [
  bootlegging, numbers, loansharking, protection, gambling, hijacking, docks, blackmarket, construction, carting, narcotics, labour, fraud, realestate,
  vending, garment, airport, chop, afterhours, fish, cigarettes, parking, bookmaking, counterfeit,
];
export const RACKETS = Object.fromEntries(ALL.map((r) => [r.key, r])) as unknown as Record<RacketKind, Racket<RacketKind>>;
export const RACKET_KEYS: RacketKind[] = ALL.map((r) => r.key);

/** Is what is run there any of these? This is how a rule asks: `isA(v.racket, 'gambling', 'drink')`. */
export const isA = (k: string | undefined, ...labels: Label[]): boolean => !!k && !!RACKETS[k as RacketKind]?.isA(...labels);
/** All the rackets that are any of these. */
export const those = (...labels: Label[]): RacketKind[] => ALL.filter((r) => r.isA(...labels)).map((r) => r.key);
/** The rackets a union has a say in. */
export const under = (union: string): RacketKind[] => (ALL as readonly Racket<RacketKind>[]).filter((r) => r.unions?.includes(union)).map((r) => r.key);
/** What a man's first place runs. */
export const starter = (): RacketKind => (ALL as readonly Racket<RacketKind>[]).find((r) => r.starter)!.key;

// the places they are run from
export { VENUE_KINDS, venueName, type VenueKindDef } from '../venues';
