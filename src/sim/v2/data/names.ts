// What small outfits call themselves. A pattern may use the street, the neighbourhood, the leader's name or a trade of the block.
// All invented. {s} street, {h} neighbourhood, {l} leader's surname, {n} his given name.
import type { Heritage } from '../../types';

const ANY4 = ['the {s} Step', 'the {s} Boys', '{n}\'s Friends', 'the Roof on {s}', 'the Coal Door Boys', 'the Sunday Eleven', 'the Penny Whistles', 'the Broken Window Club', 'the {s} Mutual Aid', 'the Back Stairs', 'the Ash Can Club', 'the Third Floor', 'the Lamplighters', 'the Ice Wagon Boys', 'the Short Pants', 'the Hydrant Club', 'the Wet Cement', 'the Pigeon Loft', 'the Last Pew', 'the Loose Change'];
const ANY3 = ['the {s} Social Club', 'the {h} Athletic Club', 'the {l} Boys', 'the {s} Benevolent', 'the Blue Door', 'the Night Bakers', 'the Tin Roofs', 'the {h} Gentlemen', 'the Seven Lamps', 'the Paper Collars', 'the {s} Cadets', 'the Long Coats', 'the Copper Street Club', 'the Ferry Boys'];
const OWN: Partial<Record<Heritage, string[]>> = {
  irish: ['the Tallow Lads', 'the Hay Loft', 'the {l} Lads', 'the Freight Cut'], italian: ['the Fig Tree', 'the {s} Cousins', 'the Brass Bell', 'the {l} Cousins'], jewish: ['the Pushcart Boys', 'the Cutting Room', 'the {s} Partners'],
  black: ['the Church Steps', 'the {h} Kings', 'the Piano Room', 'the Uptown Regulars'], chinese: ['the Paper Lantern Boys', 'the Noodle House', 'the Tea Steps'], anglo: ['the Boathouse', 'the Ferry Company', 'the {s} Company'],
  puertorican: ['the {h} Lords', 'the Domino Table', 'the {s} Reyes'], dominican: ['the Domino Table', 'the {s} Block', 'the Water Tank'], russian: ['the Boardwalk Company', 'the Piano Works'], albanian: ['the {l} Cousins', 'the Coffee House'], colombian: ['the Flower Shop', 'the {s} Company'],
};
export const smallNames = (h: Heritage, tier: 3 | 4) => [...(OWN[h] ?? []), ...(tier === 4 ? ANY4 : ANY3)];
/** Suggestions for the player, who may call it whatever he likes. */
export const YOURS = ['the {s} Boys', 'the {l} Outfit', 'the Four Corners', 'the {s} Step', 'the Olive Branch', 'the {l} Company', 'the Third Step', 'the Good Neighbours', 'the {h} Social Club', 'the Lamplighters', 'the Sunday Table', 'the Tin Cup'];
/** What the street says instead, until it learns the name. */
export const ALIAS = ['those kids on {s}', '{l}\'s boys', 'the ones by the hydrant', 'the {s} lot', 'what\'s-his-name\'s friends', 'the boys from the step'];
