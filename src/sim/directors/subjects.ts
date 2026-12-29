// Everybody whose scenes are cards, one line each. Whoever is hired for the small scenes shares a turn (company.ts); orders have their own.
import { INSIDE_CARDS } from '../cards/inside';
import { LAW_CARDS } from '../cards/law';
import { ORDERS_CARDS } from '../cards/orders';
import { STREET_CARDS } from '../cards/street';
import { TABLE_CARDS } from '../cards/table';
import { TIMES_CARDS } from '../cards/times';
import { isJailed } from '../world';
import { FAMILY } from './family';
import { Subject } from './subject';

export const SMALL_SCENES: readonly Subject[] = [
  FAMILY,
  new Subject('the street', STREET_CARDS),
  new Subject('the table', TABLE_CARDS),
  new Subject('the law', LAW_CARDS),
  new Subject('the times', TIMES_CARDS),
  new Subject('inside', INSIDE_CARDS, (c, p) => isJailed(c.w, p)),
];
export const ORDER_CARDS = ORDERS_CARDS;
/** Which scenes have been moved to cards. */
export const MOVED = new Set([...SMALL_SCENES.flatMap((s) => s.cards), ...ORDERS_CARDS].map((k) => k.id));
