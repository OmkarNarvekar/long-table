// What one trade sends to another, and the numbers for a supply line (sim/supply/). Every pair is written once, from whoever sends to whoever
// receives. Two places in a pair help each other a little by being near (`LINK_TAKE`). Joined up by the player, they are a line.
import type { Fit } from './houses';
import type { RacketKind, SkillKey } from '../types';

/** What is sent: something heavy, somebody on foot, or something said or written down. It decides who carries it well, and what helps. */
export type Cargo = 'goods' | 'people' | 'word';
export const CARGO: Record<Cargo, { label: string; skill: SkillKey; word: string; rooms: Fit[]; tip: string }> = {
  goods: { label: 'Goods', skill: 'nerve', word: 'nerve', rooms: ['dock', 'hoist', 'coldroom', 'showroom'], tip: 'It goes by truck, so whoever takes it needs nerve. A loading door, a goods hoist, a cold room or a show room at either end helps.' },
  people: { label: 'People', skill: 'presence', word: 'presence', rooms: ['private', 'kitchen', 'bar', 'piano', 'sign'], tip: 'They walk there, if somebody they like walks with them, so it goes by presence. A private room, a kitchen, a bar, a piano or a lit sign at either end helps.' },
  word: { label: 'Word', skill: 'discretion', word: 'discretion', rooms: ['counting', 'wire', 'books', 'drafting', 'waiting'], tip: 'It is said once, or written small, so it goes by discretion. A counting room, telephone lines, a second set of books, a drawing office or a waiting room at either end helps.' },
};

export interface Link { a: RacketKind; b: RacketKind; what: string; sort: Cargo; line: string }
const L = (a: RacketKind, b: RacketKind, sort: Cargo, what: string, line: string): Link => ({ a, b, sort, what, line });
/** `a` sends to `b`. */
export const LINKS: Link[] = [
  L('bookmaking', 'loansharking', 'people', 'men who lost', 'The book makes the debtors, and the lender is round the corner'),
  L('gambling', 'loansharking', 'people', 'men who lost', 'A man who loses at cards needs fifty dollars before he goes home'),
  L('numbers', 'bookmaking', 'word', 'betting slips', 'The runners carry both slips in the same pocket'),
  L('protection', 'numbers', 'word', 'open doors', 'The man who collects the envelope collects the slips'),
  L('bootlegging', 'afterhours', 'goods', 'whisky', 'The whisky comes in at one door and is sold at the other'),
  L('bootlegging', 'gambling', 'goods', 'whisky', 'Men bet more when the whisky is good'),
  L('afterhours', 'gambling', 'people', 'the late crowd', 'The bar shuts, and the card room opens'),
  L('afterhours', 'narcotics', 'people', 'the late crowd', 'The late crowd wants to stay awake'),
  L('cigarettes', 'vending', 'goods', 'cartons', 'The machines sell the cartons that never saw a tax stamp'),
  L('protection', 'vending', 'word', 'open doors', 'Whoever pays the envelope takes the jukebox too'),
  L('docks', 'hijacking', 'word', 'the name of a truck', 'Somebody on the pier knows which truck'),
  L('docks', 'fish', 'people', 'a gang of men', 'One gang unloads for both'),
  L('labour', 'docks', 'people', 'a gang of men', 'The local says who works, and the pier pays to hear it'),
  L('hijacking', 'garment', 'goods', 'dresses', 'Stolen dresses go out on our own racks'),
  L('hijacking', 'chop', 'goods', 'empty trucks', 'The load is sold on Tuesday, and the truck by Thursday'),
  L('airport', 'hijacking', 'goods', 'night freight', 'What goes missing at the airfield is sold with the rest'),
  L('airport', 'cigarettes', 'goods', 'cartons', 'The cartons ride in with the night freight'),
  L('chop', 'parking', 'goods', 'cars', 'The lot sees a lot of cars, and nobody counts them'),
  L('labour', 'construction', 'word', 'a quiet site', 'The builder pays for the concrete, and then he pays for the quiet'),
  L('construction', 'carting', 'goods', 'rubble', 'We pour it, and we haul away what it was poured over'),
  L('construction', 'realestate', 'word', 'what is going up', 'We know what is going up before the owner does'),
  L('fraud', 'realestate', 'word', 'a company on paper', 'The paper company buys the building'),
  L('blackmarket', 'garment', 'goods', 'ration stamps', 'Ration stamps go out sewn into the linings'),
  L('counterfeit', 'gambling', 'goods', 'bad twenties', 'Nobody holds a twenty up to the light at a card table'),
  L('counterfeit', 'parking', 'goods', 'bad twenties', 'A dollar in change out of a bad twenty, all day long'),
  // the round is a street full of doors, and they can all be sold to
  L('bootlegging', 'protection', 'goods', 'whisky', 'Every shop on the round has a teapot, and we fill it'),
  L('hijacking', 'protection', 'goods', 'whatever fell off', 'The shops on the round buy what fell off the truck, because it would be rude not to'),
  L('cigarettes', 'protection', 'goods', 'cartons', 'There is a carton under every counter on the round'),
  L('fish', 'protection', 'goods', 'fish', 'Every restaurant on the round has decided that it likes our fish'),
  L('blackmarket', 'protection', 'goods', 'sugar and tyres', 'The shops on the round are out of sugar, and then they aren\'t'),
  L('protection', 'loansharking', 'people', 'shopkeepers who are short', 'A shop that can\'t find the envelope can always borrow it'),
  L('protection', 'carting', 'word', 'open doors', 'The whole round has the same garbage man, and has never asked why'),
  // and a man who owes has something else to sell
  L('loansharking', 'hijacking', 'word', 'a driver who owes', 'A driver who owes forty dollars will tell you his route'),
  L('loansharking', 'chop', 'goods', 'cars', 'If he can\'t pay, he can leave the car'),
  L('loansharking', 'labour', 'people', 'a delegate who owes', 'The delegate borrowed for his daughter\'s wedding, and he votes on Thursday'),
  L('loansharking', 'realestate', 'word', 'a deed', 'He put the building up against the loan'),
  L('loansharking', 'fraud', 'people', 'men who will sign', 'A man who owes will sign his name to anything, and to somebody else\'s'),
  L('docks', 'bootlegging', 'goods', 'cases', 'The ship has a second cargo, under the first'),
  L('docks', 'blackmarket', 'goods', 'army stores', 'It was going to the army, and the army can count, but not quickly'),
  L('docks', 'narcotics', 'goods', 'one crate in four hundred', 'One crate in four hundred isn\'t coffee'),
  L('airport', 'narcotics', 'goods', 'one suitcase', 'There is one suitcase that never goes round'),
];
export const LINK_TAKE = 0.06;
export const MAX_LINKS = 3;
export const linkOf = (a: RacketKind | undefined, b: RacketKind | undefined): Link | undefined => LINKS.find((l) => l.a === a && l.b === b);

// ---------------------------------------------------------------- the numbers

/** The most places in one line. */
export const LONGEST = 6;
/** What each part of a joint is worth. All of the joints together go on every place in the line. */
export const JOINT = {
  base: 0.15,
  /** Nobody in particular, and then so much a point of the skill that it goes by. */
  nobody: 0.02, point: 0.0075, most: 0.12,
  /** The right room at either end, at its first grade. Doing it over counts, as it does for the place. */
  room: 0.05, roomMost: 0.15,
  /** How many people come back to whoever sends. */
  sent: 0.1, from: 40, full: 90,
  /** Worn in: so much after so many months without a break. */
  worn: 0.1, months: 24,
  /** Every joint after the third counts for this much of itself: nobody can see both ends of a long line. */
  after: 3, far: 0.5,
} as const;
/** The least and the most that a line can put on a cheap place beside dear ones, as a share of its own ordinary month. */
export const MOST_ON_ONE = 8;
/** A trade that looks after the others (`covers` on its sheet): what its own improvements add to it counts this many times over for every other
 *  place on the line, on top of everything else that they make. This is the most that it comes to. */
export const COVER = { by: 2, most: 1.5 };
/** What whoever carries is paid, out of the place that receives. */
export const CARRY_PAY = 0.02;
/** A month when nobody has something to sell to the others is a month when it is only yours. */
export const WAYS_FROM = 3;
export type LineWay = 'keep' | 'sell' | 'under';
export const LINE_WAYS: Record<LineWay, { label: string; hint: string; by: number; heat: number }> = {
  keep: { label: 'Keep it between your own', hint: 'What one of yours sends, another of yours uses. Nobody else knows how it works.', by: 1, heat: 1 },
  sell: { label: 'Sell to the others too', hint: 'A quarter more from the line, and half as much heat again. Outfits nearby buy from you, and find it harder every month to hold a grudge.', by: 1.25, heat: 1.5 },
  under: { label: 'Undercut them', hint: 'Three quarters of what the line would make. Other outfits\' places in the same trades, near any of yours, make a quarter less, and now and then one gives up its place. They know whose doing it is.', by: 0.75, heat: 1.1 },
};
/** What undercutting takes off somebody else's place, how often one gives up in a month, and what they think about it. */
export const UNDER = { take: 0.75, gives: 0.03, grudge: 1.5 };

/** Lines that people talk about: these trades, one after another, anywhere in it. */
export interface Fame { key: string; label: string; trades: RacketKind[]; desc: string }
export const FAME_WORTH = 0.15;
export const FAMOUS: Fame[] = [
  { key: 'policy', label: 'The Penny Line', trades: ['protection', 'numbers', 'bookmaking', 'loansharking'], desc: 'It starts with a penny on three digits, and ends with a man signing something.' },
  { key: 'teapot', label: 'Ship to Teapot', trades: ['docks', 'bootlegging', 'protection'], desc: 'It leaves Scotland as whisky and it is poured on Pell Row as tea.' },
  { key: 'friday', label: 'Friday Night', trades: ['bootlegging', 'gambling', 'loansharking'], desc: 'He came in for one drink. By Monday he had a payment plan.' },
  { key: 'driver', label: 'The Helpful Driver', trades: ['loansharking', 'hijacking', 'protection'], desc: 'He owes, so he talks, so it falls off, so the grocer has it at half price.' },
  { key: 'pier', label: 'The Second Cargo', trades: ['docks', 'hijacking', 'garment'], desc: 'It was coats when it came off the ship, and it is coats in the window, and in between nobody saw a coat.' },
  { key: 'long', label: 'The Long Night', trades: ['afterhours', 'gambling', 'loansharking', 'chop'], desc: 'He arrived in a Buick.' },
  { key: 'freight', label: 'Night Freight', trades: ['airport', 'cigarettes', 'vending'], desc: 'Off the plane at two, in the machine by six.' },
  { key: 'corner', label: 'The Cornerstone', trades: ['loansharking', 'labour', 'construction', 'carting'], desc: 'One delegate borrowed four hundred dollars, and now there is a bridge.' },
  { key: 'skyline', label: 'The Skyline', trades: ['labour', 'construction', 'realestate'], desc: 'You decide who builds it, what it is made of, and who pays the rent.' },
  { key: 'wheels', label: 'Four Wheels', trades: ['loansharking', 'chop', 'parking'], desc: 'He parked it with you on Monday. On Thursday he parked beside most of it.' },
];

/** Everything on one truck: what goes down, against what the line makes in a month, what each joint does to it, and how long before another. */
export const LOAD = { stake: 0.15, grows: 1.6, rest: 90, heat: 14, back: 0.8, hours: 1 };
