// Who sells it. Each is a real person in the city with a small stock that changes by the month. Good customers get the first look.
import type { Sort } from '../types';
export interface DealerDef {
  key: string; label: string; place: string; line: string; sorts: Sort[]; roles: string[]; role: string;
  /** How much of what's there is stolen, and how much of the price is asked for it. */
  hot: number; rate: number; most: number; tip: string; no?: boolean;
}
export const DEALERS: DealerDef[] = [
  { key: 'tailor', label: 'The tailor', place: 'up one flight, over a hatter', line: 'Pins in the mouth. You get the prices through them.', sorts: ['suit', 'coat', 'hat'], roles: ['seamstress'], role: 'seamstress', hot: 0, rate: 1, most: 5, tip: 'Clothes, coats and hats. Whoever dresses you knows what you weigh, and when that changes.' },
  { key: 'jeweller', label: 'The jeweller', place: 'a window with one thing in it', line: 'Everything is brought out on a cloth, one at a time, and put away before the next.', sorts: ['watch', 'ring'], roles: ['shopkeeper'], role: 'shopkeeper', hot: 0, rate: 1.05, most: 4, tip: 'Watches and rings, all of them bought properly. It knows who is buying a second ring.' },
  { key: 'motor', label: 'The car man', place: 'a lot by the railway, with flags', line: 'Every tyre gets kicked for you, to save you the trouble.', sorts: ['car'], roles: ['mechanic', 'shopkeeper'], role: 'mechanic', hot: 0.12, rate: 1, most: 4, tip: 'Cars, vans, and a boat now and then.' },
  { key: 'stores', label: 'The department store', place: 'the third floor, by the lamps', line: 'You\'re asked if you\'re being looked after. You are now.', sorts: ['room'], roles: ['clerk'], role: 'clerk', hot: 0, rate: 1, most: 4, tip: 'Things for the front room.' },
  { key: 'pawn', label: 'The pawnbroker', place: 'three brass balls, and a side door', line: 'Nothing in here has a story. You\'re told so before you ask.', sorts: ['watch', 'ring', 'coat', 'room'], roles: ['shopkeeper'], role: 'shopkeeper', hot: 0.45, rate: 0.55, most: 5, tip: 'Half the price of anywhere else. Some of it was somebody\'s, and they\'re still looking for it. You can leave things here, too, and come back for them.' },
  { key: 'hats', label: 'The hat shop', place: 'where nobody has ever bought a hat', line: 'There are nine hats in the window. The rest of the stock is in the hatboxes.', sorts: ['gun'], roles: ['homemaker', 'shopkeeper', 'seamstress'], role: 'homemaker', hot: 0, rate: 1, most: 3, tip: 'Guns. You\'re asked what sort of occasion it\'s for.', no: true },
];
export const DEALER: Record<string, DealerDef> = Object.fromEntries(DEALERS.map((d) => [d.key, d]));
/** What was said about where it came from, on the pawnbroker's side of it. */
export const SAID = ['It came in on a Monday with a man who didn\'t want a ticket.', 'There was a name in it. Somebody has been at the name with a file.', 'It was in a sock when it came in. The sock is extra.', 'A widow brought it in, or a man who said that he was with one.', 'It\'s been in the window for a week, facing the wall.'];
export const STANDING = ['doesn\'t know you', 'knows your name', 'puts things aside for you', 'sends a boy round when something comes in'];
