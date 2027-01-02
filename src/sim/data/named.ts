// Lines that people have a name for: these trades, one after another, anywhere in a supply line (links.ts). A longer one is worth more, and
// each has something that no other has: a perk, which is always on, and a move, which it can make twice a year once it is known. Rules ask
// for the perk, and never for the line by name.
import type { RacketKind } from '../types';

/** What a name does besides the bonus. `tip` is what the page says. The rest is what the rules ask for. */
export interface Perk {
  tip: string;
  /** Somebody who lost goes on the lender's list, without his money coming out of your pocket. The chance in a month. */
  feeds?: number;
  /** Of the heat that a line draws, this much is left. */
  heat?: number;
  /** Regulars, for every place, every month. */
  reg?: number;
  /** Every third month, this share of what the line takes, in a lump. */
  gift?: number;
  /** Added to the chance of a big load at every joint; what a joint multiplies it by; how many days before another; a lost one costs nothing. */
  load?: number; grows?: number; rest?: number; back?: true;
  /** Improvements cost this share of their price. */
  cheap?: number;
  /** Off your own heat, every month. */
  cool?: number;
  /** A raid isn't followed to the next door. */
  quiet?: true;
  /** Off what every outfit nearby holds against you, every month. */
  eases?: number;
  /** It wears in this many times as fast. */
  worn?: number;
  /** Whoever carries counts for this many times as much. */
  carry?: number;
  /** A raid sets back neither how worn in it is nor the name. */
  holds?: true;
  /** Undercutting costs the line nothing. Selling to the others draws no more heat. */
  under?: true; sells?: true;
  /** What looks after the line does it this many times over, and not twice. */
  cover?: number;
  /** The smaller names in it count in full, and not by half. */
  full?: true;
  /** Joints a long way down the line count in full. */
  far?: true;
}
/** Once, twice a year. `cash` is so many of the line's months, `reg` and `heat` are for every place on it, `grudge` for every outfit nearby,
 *  `own` is your own heat, `run` is months of being worn in, and `name` is months towards a bigger name. */
export interface Move { label: string; line: string; cash?: number; reg?: number; heat?: number; grudge?: number; own?: number; run?: number; name?: number; said: string }
export interface Fame { key: string; label: string; trades: RacketKind[]; desc: string; perk: Perk; move: Move }

/** What a name is worth to every place on the line, by how many trades are in it. */
export const NAME_WORTH: Record<number, number> = { 3: 0.15, 4: 0.3, 5: 0.5, 6: 0.75 };
/** A smaller name inside a bigger one. */
export const NAME_INSIDE = 0.5;
/** How long a name has been about, in months, and what that makes of its bonus. */
export const NAME_LEVELS = [
  { at: 0, word: 'Talked about', by: 1, tip: 'People have a name for it.' },
  { at: 12, word: 'Known', by: 1.2, tip: 'The bonus is a fifth bigger, and the line has its own move to make.' },
  { at: 36, word: 'A legend', by: 1.4, tip: 'The bonus is two fifths bigger. Old men tell it wrong.' },
] as const;
/** What moves it, in months: a raid, a big load that goes all the way. Out of use, it fades a month at a time. */
export const NAME_MOVES = { raid: 6, load: 3, most: 48, rest: 180 };

export const FAMOUS: Fame[] = [
  // ---- three
  { key: 'teapot', label: 'Ship to Teapot', trades: ['docks', 'bootlegging', 'protection'], desc: 'It leaves Scotland as whisky and it is poured on Pell Row as tea.',
    perk: { heat: 0.5, tip: 'It all looks like tea. The line draws half the heat that it would.' },
    move: { label: 'Serve it in the good china', line: 'Every teapot on the round, on one night.', cash: 0.35, reg: 4, heat: 8, said: 'There were ninety people taking tea on Pell Row at midnight. Somebody was singing the milk jug to sleep.' } },
  { key: 'friday', label: 'Friday Night', trades: ['bootlegging', 'gambling', 'loansharking'], desc: 'He came in for one drink. By Monday he had a payment plan.',
    perk: { reg: 2, tip: 'They always mean to go home. Every place on the line gains 2 points of regulars a month.' },
    move: { label: 'Have a Friday on a Tuesday', line: 'Nobody gets any sleep till Thursday.', cash: 0.6, reg: -6, heat: 6, said: 'It was a Tuesday, and then it was Wednesday afternoon. Four men have proposed marriage, and one of them was proposing to the same woman as another.' } },
  { key: 'driver', label: 'The Helpful Driver', trades: ['loansharking', 'hijacking', 'protection'], desc: 'He owes, so he talks, so it falls off, so the grocer has it at half price.',
    perk: { gift: 0.15, tip: 'He rings you up. Every third month something falls off for nothing, worth about 15% of what the line takes.' },
    move: { label: 'Ask him for his brother\'s route', line: 'His brother drives for a jeweller.', cash: 0.7, heat: 14, own: 4, said: 'His brother was very upset, and then he asked what the rate was. There were forty clocks in the van, and every one of them went off at the lights.' } },
  { key: 'pier', label: 'The Second Cargo', trades: ['docks', 'hijacking', 'garment'], desc: 'It was coats when it came off the ship, and it is coats in the window, and in between nobody saw a coat.',
    perk: { load: 0.12, tip: 'They know how to lose a crate. A big load is 12 in 100 more likely to get across each joint.' },
    move: { label: 'Lose a whole ship', line: 'On paper. It will turn up again.', cash: 0.8, heat: 10, grudge: 3, said: 'For nine days nobody could say where she was. She was where she had always been, with a different name on the front, riding a good deal higher in the water.' } },
  { key: 'freight', label: 'Night Freight', trades: ['airport', 'cigarettes', 'vending'], desc: 'Off the plane at two, in the machine by six.',
    perk: { rest: 45, tip: 'There is another plane tomorrow. The line can send a big load every six weeks, and not every three months.' },
    move: { label: 'Fill every machine in the borough', line: 'In one night, by people who should be asleep.', cash: 0.55, run: 2, heat: 6, said: 'They did four hundred machines between two and six. In one of them they found a sandwich, a love letter, and a man\'s hat.' } },
  { key: 'skyline', label: 'The Skyline', trades: ['labour', 'construction', 'realestate'], desc: 'You decide who builds it, what it is made of, and who pays the rent.',
    perk: { cool: 2, tip: 'You are in the photograph with the mayor. Your own heat drops by 2 a month.' },
    move: { label: 'Cut a ribbon', line: 'With the big scissors, and a band.', cash: -0.3, own: -12, name: 2, said: 'The scissors were four feet long and didn\'t cut. The mayor held the ribbon, and you tore it. It was a lovely building. The third floor is very nearly level.' } },
  { key: 'wheels', label: 'Four Wheels', trades: ['loansharking', 'chop', 'parking'], desc: 'He parked it with you on Monday. On Thursday he parked beside most of it.',
    perk: { quiet: true, tip: 'It drives away. If the police come through one door, they don\'t follow it to the next.' },
    move: { label: 'Sell a man his own car', line: 'In a different colour.', cash: 0.5, reg: -3, name: 2, said: 'He walked all the way round it. He said that it handled just like his old one. He found his own gloves in it on the way home, and thought what a coincidence it was.' } },
  { key: 'fish', label: 'Fish on Friday', trades: ['docks', 'fish', 'protection'], desc: 'The boat, the market, the plate. Nobody along the way was asked if they liked cod.',
    perk: { eases: 1, tip: 'You send a box round to everybody. Every outfit nearby forgets a little of what it holds against you each month.' },
    move: { label: 'Feed the parish', line: 'Everybody, on the steps, with lemon.', cash: -0.25, reg: 8, grudge: -6, heat: -6, said: 'There were six hundred plates. The priest said grace twice, because the second lot had missed it. Two men who hadn\'t spoken since the strike shared a fork.' } },
  { key: 'ration', label: 'The Ration Book', trades: ['docks', 'blackmarket', 'garment'], desc: 'It was all meant for the Navy. The Navy is very well dressed already.',
    perk: { worn: 2, tip: 'There is a war on, and nobody asks. The line wears in twice as fast.' },
    move: { label: 'Dress a whole wedding', line: 'In parachute silk, with sugar in the cake.', cash: 0.4, reg: 6, heat: 8, said: 'The bride had eleven yards of it, with a small label that said PULL. The cake had real sugar all the way through. People cried at the cake.' } },
  // ---- four
  { key: 'policy', label: 'The Penny Line', trades: ['protection', 'numbers', 'bookmaking', 'loansharking'], desc: 'It starts with a penny on three digits, and ends with a man signing something.',
    perk: { feeds: 0.5, tip: 'The ones who lose come to you by themselves. Every other month or so one of them goes on your lender\'s list, and the money doesn\'t come out of your pocket.' },
    move: { label: 'Let a grandmother win', line: 'The big one, in front of the whole street.', cash: -0.3, reg: 12, name: 3, heat: 3, said: 'She had played her cat\'s birthday for nineteen years. They carried her round the block on a chair. By Monday there wasn\'t a soul in the neighbourhood who didn\'t know the birthday of a cat.' } },
  { key: 'long', label: 'The Long Night', trades: ['afterhours', 'gambling', 'loansharking', 'chop'], desc: 'He arrived in a Buick.',
    perk: { grows: 1.9, tip: 'It gets better as it gets later. A big load is worth 90% more after every joint, and not 60%.' },
    move: { label: 'Stop the clocks', line: 'No windows, no clocks, and breakfast on the house.', cash: 0.9, reg: -8, heat: 12, said: 'They came out on the Sunday, thinking that it was the Friday. There were eleven cars in the yard by then, and somebody had already started on the wheels.' } },
  { key: 'corner', label: 'The Cornerstone', trades: ['loansharking', 'labour', 'construction', 'carting'], desc: 'One delegate borrowed four hundred dollars, and now there is a bridge.',
    perk: { cheap: 0.75, tip: 'They are your own builders. Improvements to any place on the line cost a quarter less.' },
    move: { label: 'Dig the same hole twice', line: 'The city pays by the hole.', cash: 0.8, heat: 9, own: 5, said: 'They dug it in March, and it was a very good hole. They filled it in April. An inspector came in May and said that there ought to be a hole there.' } },
  { key: 'union', label: 'The Union Card', trades: ['loansharking', 'labour', 'docks', 'hijacking'], desc: 'The man who owes votes for the man who says which truck is loaded last.',
    perk: { carry: 1.5, tip: 'Everybody on the road has a card. Whoever takes things across counts for half as much again.' },
    move: { label: 'Call everybody out', line: 'For a day. They will pay to have it stopped.', cash: 0.75, grudge: 4, run: -2, said: 'Nothing moved from the river to the avenue. You could hear pigeons. At four o\'clock a man in a very good coat came down in person, and asked who he should be talking to.' } },
  { key: 'funny', label: 'Funny Money', trades: ['counterfeit', 'gambling', 'loansharking', 'fraud'], desc: 'It was never money. It has been lent, lost, and invested, and now it has a letterhead.',
    perk: { back: true, tip: 'You paid for it with your own paper. If a big load is lost, what you put in comes back.' },
    move: { label: 'Float the company', line: 'It makes nothing, and it makes it very well.', cash: 0.9, heat: 10, own: 8, said: 'It opened at nine and it had doubled by noon. A reporter rang to ask what the company did. The girl said that it was in several things.' } },
  // ---- five
  { key: 'dryrun', label: 'The Dry Run', trades: ['labour', 'docks', 'bootlegging', 'gambling', 'loansharking'], desc: 'It comes up the river in the dark, and by the weekend somebody has bet his watch on it.',
    perk: { holds: true, tip: 'Everybody knows what to do when the whistle goes. A raid sets back neither how worn in the line is nor its name.' },
    move: { label: 'Bring it in by daylight', line: 'With a band, and a flag on the front.', cash: 0.9, name: 3, heat: 14, said: 'You had them march it up from the pier at noon, behind a band, in a hearse and six. Policemen took their hats off.' } },
  { key: 'rack', label: 'Off the Rack', trades: ['loansharking', 'labour', 'docks', 'hijacking', 'garment'], desc: 'The whole city is wearing something that it shouldn\'t be.',
    perk: { under: true, tip: 'It cost you nothing to begin with. Undercutting the others takes nothing off what the line makes.' },
    move: { label: 'Dress the police department', line: 'Two hundred overcoats, at a price that nobody mentions.', cash: -0.35, heat: -18, own: -6, said: 'Two hundred of them, in navy, with a good lining. They look very smart. They know quite well where the coats came from, and it has been a cold winter.' } },
  { key: 'ground', label: 'The Ground Floor', trades: ['protection', 'loansharking', 'labour', 'construction', 'realestate'], desc: 'You had the shop. Then you had the shopkeeper. Now you have the hole where the shop was, and forty storeys.',
    perk: { cover: 3, tip: 'Everything stands on it. Protection does three times as much for every other place on the line as it does for itself, and not twice.' },
    move: { label: 'Clear the block', line: 'Everybody out by Friday, with a cheque.', cash: 1.2, reg: -12, heat: 10, said: 'They went with their lamps and their birdcages. One old man wouldn\'t, and they have built it round him. He says that the light is poor, but it\'s very central.' } },
  // ---- six
  { key: 'soup', label: 'Soup to Nuts', trades: ['docks', 'bootlegging', 'protection', 'numbers', 'bookmaking', 'loansharking'], desc: 'Whatever somebody wants, from the time he wakes up, he gets it from you, and then he owes you for it.',
    perk: { full: true, tip: 'It is all one meal. The smaller names inside it count in full, and not by half.' },
    move: { label: 'Give the long dinner', line: 'For everybody that has ever been on the line, at one table.', cash: -0.3, reg: 10, grudge: -8, name: 6, said: 'There were three hundred of them at one table, and it went round a corner. A man from the pier sat beside a grandmother who plays the numbers, and found that he had been carrying her gin for six years.' } },
  { key: 'cloth', label: 'The Whole Cloth', trades: ['protection', 'numbers', 'bookmaking', 'loansharking', 'hijacking', 'garment'], desc: 'He bet his shirt. You sold it to somebody on the avenue.',
    perk: { sells: true, tip: 'It all goes out as coats. Selling to the others draws no more heat than keeping it to yourself.' },
    move: { label: 'Hold a fashion show', line: 'With all of it, and a runway made out of doors.', cash: 1, reg: 5, heat: 12, name: 2, said: 'Every one of them walked beautifully. A woman in the front row stood up and said that it was her coat, and everybody clapped, because they thought that it was part of it.' } },
  { key: 'penthouse', label: 'Penny to Penthouse', trades: ['protection', 'numbers', 'bookmaking', 'loansharking', 'fraud', 'realestate'], desc: 'It starts with a penny on three digits, and it ends with a view.',
    perk: { far: true, tip: 'You can see all of it from up there. The joints a long way down the line count in full.' },
    move: { label: 'Ring the bell', line: 'The one at the exchange. They let you hold the hammer.', cash: 1.2, own: 6, name: 4, said: 'You rang it harder than you were supposed to. Somebody in the gallery used to run slips for a nickel a day. He was crying, and he was up eleven per cent.' } },
];
