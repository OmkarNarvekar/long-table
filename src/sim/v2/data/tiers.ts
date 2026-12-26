// The four sizes of outfit. Everything that depends on size reads this table: how many men, how many places, what it may
// have upstairs, how often something happens on a night, and what it takes to be taken for the next size up.
import type { Tier } from '../types';

export interface TierDef {
  key: Tier; label: string; many: string; line: string;
  men: [number, number]; places: [number, number];
  /** How many the city holds: at the start, and between the quiet years and the crowded ones. */
  start: [number, number]; range: [number, number];
  /** Men upstairs, desks filled, and picked men for the two seats. */
  up: number; desks: number; picked: number;
  /** Has a consigliere, and has a Pencil. */
  seats: { consigliere: boolean; pencil: boolean };
  /** Nights with something in them, in days between. */
  nights: [number, number];
  /** How well known an outfit of this size can be. */
  fame: number;
  /** To be taken for this size: men, places, street cred, and years at the size below. */
  need: { men: number; places: number; cred: number; years: number };
  weight: number;
}
export const TIERS: Record<Tier, TierDef> = {
  4: { key: 4, fame: 46, label: 'corner boys', many: 'corner boys', line: 'A few friends and a step to sit on. Nobody has heard of them, which is worth more than they know.', men: [3, 5], places: [0, 1], start: [38, 44], range: [14, 70], up: 0, desks: 0, picked: 0, seats: { consigliere: false, pencil: false }, nights: [6, 9], need: { men: 0, places: 0, cred: 0, years: 0 }, weight: 1 },
  3: { key: 3, fame: 66, label: 'a street gang', many: 'street gangs', line: 'A name, a corner and a place of its own. The families know which street it is on and not much else.', men: [5, 12], places: [1, 3], start: [15, 19], range: [12, 21], up: 0, desks: 0, picked: 2, seats: { consigliere: true, pencil: true }, nights: [11, 16], need: { men: 6, places: 1, cred: 22, years: 0.5 }, weight: 3 },
  2: { key: 2, fame: 86, label: 'a street outfit', many: 'street outfits', line: 'A real outfit, with captains and a small Upstairs. Most of them answer to somebody bigger.', men: [12, 30], places: [3, 8], start: [5, 7], range: [4, 14], up: 3, desks: 2, picked: 2, seats: { consigliere: true, pencil: true }, nights: [28, 34], need: { men: 12, places: 4, cred: 45, years: 2 }, weight: 9 },
  1: { key: 1, fame: 104, label: 'a big outfit', many: 'big outfits', line: 'One of the handful that the rest of the city arranges itself around.', men: [30, 90], places: [10, 60], start: [7, 7], range: [5, 9], up: 9, desks: 6, picked: 4, seats: { consigliere: true, pencil: true }, nights: [80, 110], need: { men: 30, places: 12, cred: 72, years: 6 }, weight: 30 },
};
export const TIER_LIST: Tier[] = [1, 2, 3, 4];

/** What street cred is called, by how much of it there is. */
export const PRESENCE_WORD: [number, string][] = [[75, 'known all over the city'], [50, 'known in the borough'], [28, 'known in the neighbourhood'], [12, 'known on the street'], [0, 'nobody has heard of them']];
export const WORD_WORD: [number, string][] = [[80, 'their word is money'], [60, 'they do what they say'], [40, 'nobody is sure'], [20, 'people count their change'], [0, 'nobody believes a word of it']];
export const wordFor = (list: [number, string][], n: number) => (list.find(([k]) => n >= k) ?? list[list.length - 1])[1];

/** The parts of the bloodletting cycle, and what moves it on. */
export const CYCLE = {
  filling: { label: 'The city is filling up', line: 'New crews on every other corner, and not enough corners.' },
  spark: { label: 'Something is going to go', line: 'Everybody has a grievance and nobody has a reason yet.' },
  blood: { label: 'The bloodletting', line: 'Every week there is a name in the paper, and every week the police ask louder.' },
  peace: { label: 'The quiet after', line: 'The small ones are gone or swallowed. The ones left are very polite.' },
} as const;
