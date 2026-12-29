// Everybody whose scenes are cards, one line each. Whoever is hired for the small scenes shares a turn (company.ts); orders have their own.
import { BLOOD_CARDS } from '../cards/blood';
import { TRIAL_CARDS } from '../cards/trial';
import { OUTFIT_CARDS } from '../cards/outfit';
import { WAR_CARDS } from '../cards/war';
import { ERAS_CARDS } from '../cards/eras';
import { PATHS_CARDS } from '../cards/paths';
import { CREW_CARDS } from '../cards/crew';
import { RIVALS_CARDS } from '../cards/rivals';
import { KIN_CARDS } from '../cards/kin';
import { SPLIT_CARDS } from '../cards/split';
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
/** The ones who only have letters that are brought when something has happened. */
export const BROUGHT_LETTERS: readonly Subject[] = [
  new Subject('plots, blows and killings', BLOOD_CARDS),
  new Subject('arrests and trials', TRIAL_CARDS),
  new Subject('the outfit', OUTFIT_CARDS),
  new Subject('the wars', WAR_CARDS),
  new Subject('the changing times', ERAS_CARDS),
  new Subject('the ways in', PATHS_CARDS),
  new Subject('the crew', CREW_CARDS),
  new Subject('the feared and the jealous', RIVALS_CARDS),
  new Subject('the wider family', KIN_CARDS),
  new Subject('splits, and who knows what', SPLIT_CARDS),
];
