// What an Office can arrange for a whole neighbourhood, for a season: the thing a small outfit cannot buy. Each moves one
// racket (or everything) in one place, costs about a third of what it brings, and may land on a rival's head as well.
import type { RacketKind } from '../../types';
import { those, under } from '../../data/rackets';
export interface SchemeDef { key: string; label: string; hint: string; racket: RacketKind[] | 'all'; gain: number; months: number; book: number; hurts?: RacketKind[]; from?: number; to?: number; line: string }
export const SCHEMES: SchemeDef[] = [
  { key: 'dry', label: 'Have the captain crack down on liquor', hint: 'The police go after the bars and leave the tables alone. Your gambling fills up, and anybody selling drink there feels it.', racket: those('gambling'), gain: 0.22, months: 4, book: 2, hurts: those('drink'), line: 'The captain of {h} has discovered that he hates drink. The card rooms are full.' },
  { key: 'tables', label: 'Have the captain close the games', hint: 'The other way round. Every bookmaker in the place takes a holiday, and people drink instead.', racket: those('drink'), gain: 0.22, months: 4, book: 2, hurts: those('gambling'), line: 'They raided four card games in {h} in a week. The bars have had to borrow chairs.' },
  { key: 'pier', label: 'Work slowly on the wrong pier', hint: 'Freight goes where it is unloaded. This season it is unloaded on yours.', racket: under('longshore'), gain: 0.2, months: 5, book: 2, hurts: those('waterfront'), line: 'A ship waited nine days off {h}, then came round to your side and was empty by supper.' },
  { key: 'contract', label: 'Steer a city contract', hint: 'Concrete, garbage and men to stand near it.', racket: ['construction', 'carting', 'labour'], gain: 0.24, months: 8, book: 3, line: 'The city is mending {h}. It is using your cement, and plenty of it.' },
  { key: 'rent', label: 'Move the good trade into the street', hint: 'A new tram stop, a cinema, a word with the landlords. Everything there does better.', racket: 'all', gain: 0.12, months: 9, book: 3, line: 'They have put a tram stop in {h}, and it lets people off outside your door.' },
  { key: 'credit', label: 'Have the bank stop lending', hint: 'The manager finds everybody a poor risk. They come to you.', racket: those('lending'), gain: 0.25, months: 6, book: 2, line: 'The bank on the corner in {h} has turned down a hundred people. They know where to go.' },
  { key: 'permits', label: 'Lose everybody else\'s permits', hint: 'Yours are in order. It is a slow office.', racket: ['vending', 'parking', 'garment', 'realestate', 'fraud', 'chop', 'airport'], gain: 0.2, months: 6, book: 2, from: 1946, line: 'There is one firm in {h} with all of its permits. It is yours.' },
];
