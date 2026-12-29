// The honest shops, all of them, and how to ask for one: `SHOPS[key]`. Each has its own sheet, in the file of its kind, and what a sheet can
// say is in kit.ts. A new shop is its sheet and its name on this list. The order is what the dice go by, so add at the end.
import type { VenueKind } from '../../types';
import { barber, garage, laundromat, tailor, undertaker } from './bench';
import type { Label, Shop } from './kit';
import { bakery, bar, cafe, candy, coffee } from './kitchen';
import { ice } from './round';
import { grocer, pharmacy, radio, records, video } from './shelf';

export const ALL = [bakery, grocer, cafe, tailor, barber, ice, garage, pharmacy, undertaker, radio, laundromat, records, video, coffee, candy, bar] as const;
export type ShopKey = (typeof ALL)[number]['key'];
export const SHOPS = Object.fromEntries(ALL.map((s) => [s.key, s])) as Record<string, Shop>;
export const liveShops = (year: number): Shop[] => ALL.filter((s) => s.live(year));
/** What could be kept in a place of this kind, this year. */
export const shopsFor = (kind: VenueKind, year: number): Shop[] => ALL.filter((s) => s.suits(kind, year));
/** What somebody could begin with. */
export const starters = (year: number): Shop[] => { const own = liveShops(year).filter((s) => s.starter); return own.length ? own : liveShops(year); };
/** Is it any of these? This is how a rule asks: `isA(s.trade, 'food')`. */
export const isA = (key: string | undefined, ...labels: Label[]): boolean => !!key && !!SHOPS[key]?.isA(...labels);
export { WEATHER, weatherIn } from './weather';
export { UP, UPS, type UpDef } from './ups';
export type { Shop } from './kit';
