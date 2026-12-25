// The finer points of a place in hand (sim/house.ts): how each trade is worked, what is earned on the side, what can be put on for a
// night, and what can be done about the competition. Every number a player reads is written by `does` from the numbers the sum uses.
import type { RacketKind, SkillKey, VenueKind } from '../types';
import { SORT, type TradeSort } from './houses';

/** `take` is a share of the month (0.06 is 6%). `heat` and `wear` multiply. `gain` and `loss` are points of custom a month. */
export interface Effect { take?: number; heat?: number; wear?: number; gain?: number; loss?: number }
const pc = (n: number) => `${Math.max(1, Math.round(Math.abs(n) * 100))}%`;
const pts = (n: number) => `${Math.round(Math.abs(n) * 10) / 10}`;
/** What it does, in plain figures. */
export function does(e: Effect): string {
  const s: string[] = [];
  if (e.take) s.push(e.take > 0 ? `Adds ${pc(e.take)} to the take.` : `Costs ${pc(e.take)} of the take.`);
  if (e.heat && e.heat !== 1) s.push(`Draws ${pc(e.heat - 1)} ${e.heat > 1 ? 'more' : 'less'} heat.`);
  if (e.wear && e.wear !== 1) s.push(`The place wears out ${pc(e.wear - 1)} ${e.wear > 1 ? 'faster' : 'more slowly'}.`);
  if (e.gain) s.push(`Up to ${pts(e.gain)} ${e.gain > 0 ? 'more' : 'less'} custom a month.`);
  if (e.loss) s.push(`${pts(e.loss)} ${e.loss > 0 ? 'more' : 'less'} custom lost each month.`);
  return s.join(' ');
}

// ---------------------------------------------------------------- how the trade is worked

export interface Term extends Effect { key: string; label: string; desc: string }
export const USUAL: Term = { key: 'usual', label: 'The usual way', desc: 'The way everybody does it, and the way his father did it.' };
/** Two other ways to work every trade there is. */
export const TERMS: Record<RacketKind, [Term, Term]> = {
  numbers: [
    { key: 'long', label: 'Pay 600 to 1', desc: 'The other bank pays 500. Women walk nine blocks to play with you.', take: -0.06, gain: 1.4, loss: -0.3 },
    { key: 'cut', label: 'Cut the popular numbers', desc: 'Everybody plays 711 and the date the priest died. Those pay half now, and the sign is very small.', take: 0.12, loss: 1.2 },
  ],
  loansharking: [
    { key: 'soft', label: 'Five for four, and time', desc: 'He can pay on Friday, or he can bring his wife in and explain. Most of them pay on Friday.', take: -0.05, heat: 0.8, gain: 1 },
    { key: 'hard', label: 'Interest on the interest', desc: 'A plumber borrowed sixty dollars in March. He owes a van.', take: 0.16, heat: 1.2, loss: 1.3 },
  ],
  protection: [
    { key: 'real', label: 'Really protect them', desc: 'Somebody robbed the pharmacy, and the pharmacist had his money back by supper, with an apology.', take: -0.05, heat: 0.75, gain: 1.2 },
    { key: 'extras', label: 'Sell them the extras', desc: 'They buy your linen, your olive oil and your raffle tickets. There has never been a raffle.', take: 0.13, heat: 1.1, loss: 1 },
  ],
  gambling: [
    { key: 'straight', label: 'A straight game', desc: 'New decks every night, broken open on the table. Good players come, and they bring bad ones.', take: -0.04, heat: 0.9, gain: 1.4 },
    { key: 'credit', label: 'Play on credit', desc: 'A man who has run out of money has another four hours in him.', take: 0.15, heat: 1.12, loss: 0.9 },
  ],
  bookmaking: [
    { key: 'limit', label: 'No limit on a bet', desc: 'A man in a camel coat put two thousand on a horse called Patience. Everybody watched the clock.', take: 0.13, heat: 1.15, wear: 1.1 },
    { key: 'layoff', label: 'Lay it all off', desc: 'Every big bet goes on to another book by noon. You sleep, and you make less.', take: -0.05, heat: 0.75, gain: 0.7 },
  ],
  afterhours: [
    { key: 'members', label: 'Members only', desc: 'A brass key, eleven dollars a year. The policeman at the door has one.', take: -0.03, heat: 0.7, wear: 0.85 },
    { key: 'dawn', label: 'Open till the milk comes', desc: 'At six in the morning a man will pay four dollars for an egg.', take: 0.14, heat: 1.15, wear: 1.3 },
  ],
  vending: [
    { key: 'share', label: 'Split it down the middle', desc: 'The barman gets half the coins. He wipes the machine down himself.', take: -0.06, wear: 0.75, gain: 1.2 },
    { key: 'tilt', label: 'Set them tight', desc: 'The claw has not picked up the watch since the machine came in.', take: 0.11, wear: 1.25, loss: 0.7 },
  ],
  parking: [
    { key: 'valet', label: 'Boys in jackets', desc: 'They run for the car. One of them has been told to stop running in the car.', take: 0.05, wear: 1.15, gain: 0.8 },
    { key: 'pack', label: 'Pack them in', desc: 'Sixty cars where forty fit. To get the Buick out, you move eleven others.', take: 0.13, wear: 1.3, loss: 1 },
  ],
  bootlegging: [
    { key: 'real', label: 'Only the real stuff', desc: 'Off the boat, with the seals on. The dentist buys six cases and says it is for the patients.', take: 0.05, heat: 1.1, gain: 1 },
    { key: 'water', label: 'Cut it', desc: 'One bottle goes in and three come out. The colour is tea.', take: 0.17, loss: 1.6 },
  ],
  hijacking: [
    { key: 'order', label: 'Steal to order', desc: 'They tell you the size and the colour. You have had complaints about a hem.', take: -0.03, heat: 0.78, gain: 1 },
    { key: 'all', label: 'Take whatever rolls', desc: 'Tuesday it was furs. Wednesday it was nine hundred left shoes.', take: 0.14, heat: 1.25 },
  ],
  docks: [
    { key: 'fair', label: 'A fair shape-up', desc: 'Men get picked because it is their turn. Some of them cried about it.', take: -0.05, heat: 0.8, gain: 1.2 },
    { key: 'pick', label: 'Pay to be picked', desc: 'A toothpick behind the ear means he has paid. The hatter sells toothpicks now.', take: 0.13, heat: 1.15, loss: 1 },
  ],
  blackmarket: [
    { key: 'round', label: 'A bit for everybody', desc: 'Half a pound of butter each, and the widow Rosen gets hers first.', take: -0.05, heat: 0.75, gain: 1.4 },
    { key: 'dear', label: 'To whoever pays most', desc: 'Four tyres went for the price of the car.', take: 0.15, heat: 1.2, loss: 1 },
  ],
  construction: [
    { key: 'right', label: 'Pour it properly', desc: 'The mix is what it says on the paper. An engineer came to look at it, and brought another engineer.', take: -0.06, heat: 0.75, gain: 1.4 },
    { key: 'sand', label: 'Go heavy on the sand', desc: 'It looks the same for eleven years.', take: 0.15, heat: 1.15, loss: 1.1 },
  ],
  carting: [
    { key: 'clean', label: 'Come when you say', desc: 'Every Tuesday and Friday, and the lids go back on. Nobody has seen this done before.', take: -0.04, heat: 0.85, gain: 1.3 },
    { key: 'weigh', label: 'Weigh the truck with the men in it', desc: 'Four of them, and they have all had lunch.', take: 0.12, loss: 0.9 },
  ],
  narcotics: [
    { key: 'few', label: 'Six buyers, no strangers', desc: 'You have met all their mothers.', take: -0.05, heat: 0.7, gain: 0.7 },
    { key: 'corner', label: 'Sell it on the corner', desc: 'Boys on bicycles. It never stops, and neither do the cars going round the block.', take: 0.2, heat: 1.3, loss: 0.8 },
  ],
  labour: [
    { key: 'members', label: 'Get them a raise', desc: 'Nine cents an hour. They carried the delegate round the hall, and dropped him.', take: -0.06, heat: 0.75, gain: 1.4 },
    { key: 'fund', label: 'Borrow from the fund', desc: 'The pension fund has lent money to a hotel. There is a sign where the hotel is going to be.', take: 0.17, heat: 1.25, loss: 0.7 },
  ],
  fraud: [
    { key: 'small', label: 'Small sums, many names', desc: 'Four hundred dead men each made eleven dollars last quarter.', take: -0.03, heat: 0.7, gain: 0.8 },
    { key: 'bold', label: 'Swing for it', desc: 'The company has a brochure, a view of a lake, and a telephone in a drawer.', take: 0.17, heat: 1.3, loss: 0.7 },
  ],
  realestate: [
    { key: 'heat', label: 'Fix the boiler', desc: 'It was warm in February. A tenant sent a card.', take: -0.05, wear: 0.8, gain: 1.3 },
    { key: 'turn', label: 'Turn them over fast', desc: 'Paint on Monday, sold on Friday. The buyer finds the river in the cellar some time in April.', take: 0.13, heat: 1.2, loss: 1 },
  ],
  garment: [
    { key: 'time', label: 'Be on time', desc: 'The racks are at the store when it opens. A buyer telephoned to ask what was wrong.', take: -0.04, heat: 0.9, gain: 1.3 },
    { key: 'dozen', label: 'Lose one in every dozen', desc: 'Eleven coats arrive. The twelfth is at a christening.', take: 0.12, heat: 1.05, loss: 1 },
  ],
  airport: [
    { key: 'paper', label: 'Only what is not on paper', desc: 'If it is not on the manifest, nobody has to miss it.', take: -0.03, heat: 0.7, gain: 0.8 },
    { key: 'pallet', label: 'Take the whole pallet', desc: 'It came off the plane at two, and the driver signed for it with a flourish.', take: 0.15, heat: 1.28 },
  ],
  chop: [
    { key: 'parts', label: 'Parts to honest garages', desc: 'Eleven mechanics swear by you. They have an idea, and they keep it to themselves.', take: -0.03, heat: 0.8, gain: 1.2 },
    { key: 'whole', label: 'New numbers, whole cars', desc: 'It went in green and it came out a different green.', take: 0.15, heat: 1.25 },
  ],
  fish: [
    { key: 'ice', label: 'Plenty of ice', desc: 'You can smell the difference from the bridge. The restaurants send a boy at four in the morning.', take: -0.03, wear: 0.85, gain: 1.2 },
    { key: 'thumb', label: 'A thumb on the scale', desc: 'It is a big thumb. It has its own line in the takings.', take: 0.11, loss: 0.9 },
  ],
  cigarettes: [
    { key: 'corner', label: 'A carton at a time', desc: 'The barber, the super, the nurse on nights. They all know the knock.', take: -0.02, heat: 0.75, gain: 1.1 },
    { key: 'lorry', label: 'By the truckload', desc: 'Forty cases to a man from out of town who does not smoke.', take: 0.14, heat: 1.22, loss: 0.4 },
  ],
  counterfeit: [
    { key: 'fine', label: 'Only the good plates', desc: 'He burns three sheets for each one he keeps. The President looks well.', take: -0.05, heat: 0.65, gain: 0.8 },
    { key: 'bulk', label: 'Run the press all night', desc: 'By Thursday the President has a moustache.', take: 0.17, heat: 1.35, loss: 0.5 },
  ],
};
export const termsFor = (r: RacketKind): Term[] => [USUAL, ...TERMS[r]];

// ---------------------------------------------------------------- on the side

export type Side = 'cheques' | 'slips' | 'bets' | 'lender' | 'cards' | 'suits' | 'smokes' | 'boxes' | 'crates' | 'favours' | 'payroll' | 'advice' | 'raffle' | 'scrap';
export interface SideDef extends Effect { label: string; desc: string; sorts: TradeSort[]; not?: RacketKind[]; kinds?: VenueKind[] }
export const SIDES: Record<Side, SideDef> = {
  cheques: { label: 'Cash their cheques', desc: 'A nickel on the dollar, and the bank is shut when they get off work.', take: 0.03, heat: 1.03, sorts: ['counter'] },
  slips: { label: 'Numbers at the till', desc: 'A cigar box under the counter, and a pencil on a string.', take: 0.04, heat: 1.05, loss: 0.2, sorts: ['counter'], not: ['numbers'] },
  bets: { label: 'A man who takes a bet', desc: 'He sits by the telephone, reads the racing page and never buys anything.', take: 0.05, heat: 1.08, loss: 0.3, sorts: ['counter', 'goods'], not: ['bookmaking'] },
  lender: { label: 'A lender at the corner table', desc: 'He has the good light and a glass of milk.', take: 0.07, heat: 1.08, loss: 0.7, sorts: ['counter', 'goods'], not: ['loansharking'] },
  cards: { label: 'Cards in the back', desc: 'Four chairs and a crate. The crate wins more than the chairs do.', take: 0.06, heat: 1.08, wear: 1.08, loss: 0.3, sorts: ['counter', 'goods'], not: ['gambling'] },
  suits: { label: 'Suits off a truck', desc: 'Any size you like, if you are a forty-two long.', take: 0.05, heat: 1.12, loss: 0.2, sorts: ['counter'], not: ['garment'] },
  smokes: { label: 'Cartons under the counter', desc: 'They cost less than they ought to, and nobody asks the counter about it.', take: 0.04, heat: 1.06, sorts: ['counter', 'goods'], not: ['cigarettes'] },
  boxes: { label: 'Boxes kept for people', desc: 'Nobody has said what is in them. One of them was warm.', take: 0.05, heat: 1.1, wear: 1.05, sorts: ['goods', 'paper'] },
  crates: { label: 'One crate in fifty', desc: 'It fell. It fell very carefully, into the back of a cousin\'s car.', take: 0.06, heat: 1.05, loss: 0.7, sorts: ['goods'] },
  scrap: { label: 'Scrap by the pound', desc: 'Copper mostly. The church had a copper roof.', take: 0.04, heat: 1.06, wear: 1.05, sorts: ['goods', 'paper'], kinds: ['yard', 'garage', 'warehouse', 'pier'] },
  payroll: { label: 'Names on the payroll', desc: 'Six men who have never been late, because they have never been in.', take: 0.07, heat: 1.1, loss: 0.5, sorts: ['paper'] },
  advice: { label: 'A fee for advice', desc: 'The advice is to go on paying the fee.', take: 0.05, heat: 1.04, loss: 0.5, sorts: ['paper'] },
  favours: { label: 'A word at City Hall', desc: 'Forty dollars gets your form to the top of a pile. You own the pile.', take: 0.05, heat: 1.08, loss: 0.2, sorts: ['paper'] },
  raffle: { label: 'A raffle for the orphans', desc: 'First prize is a ham. The orphans are in good health and somewhere in Ohio.', take: 0.03, heat: 1.02, loss: 0.3, sorts: ['counter', 'paper'] },
};
export const SIDE_KEYS = Object.keys(SIDES) as Side[];
/** The first few go unnoticed. After that, each one more costs this much custom a month. */
export const SIDES_FREE = 2, SIDE_CROWD = 0.35;
export const sideFits = (r: RacketKind | undefined, kind: VenueKind, k: Side): boolean => { const d = SIDES[k]; return !!r && d.sorts.includes(SORT[r]) && !d.not?.includes(r) && (!d.kinds || d.kinds.includes(kind)); };

// ---------------------------------------------------------------- something for one night

/** What a night leaves behind it. `till` is dollars in a small place before the war; `heatBy` multiplies the heat on the place now. */
export interface After { reg?: number; cond?: number; till?: number; heat?: number; heatBy?: number; love?: number; teach?: number; say: string }
export type Night = 'free' | 'tournament' | 'fight' | 'saint' | 'band' | 'clearout' | 'dinner' | 'sample' | 'races' | 'ribbon' | 'scrub' | 'supper' | 'lesson';
export interface NightDef { label: string; desc: string; cost: number; skill: SkillKey; sorts?: TradeSort[]; rackets?: RacketKind[]; good: After; bad: After }
export const NIGHTS: Record<Night, NightDef> = {
  free: { label: 'Drinks on the house', desc: 'One night, nobody pays, and everybody is told who to thank.', cost: 130, skill: 'presence', sorts: ['counter'],
    good: { reg: 12, love: 2, say: 'They were three deep at the counter by eight. A bus driver sang, and then he drove everybody home.' }, bad: { reg: 3, cond: -7, say: 'Forty people nobody had ever seen drank it dry in an hour, and one of them took the clock.' } },
  tournament: { label: 'A tournament', desc: 'Sixteen men, one table at the end of it, and the house takes a piece of every pot.', cost: 220, skill: 'acumen', rackets: ['gambling', 'afterhours', 'bookmaking'],
    good: { till: 700, reg: 5, heat: 5, say: 'It finished at ten past seven in the morning. A dentist won, and he has been back every week to give it to you.' }, bad: { till: 60, reg: -4, heat: 5, say: 'Two of the sixteen were working together, and everybody saw it before the man running the table did.' } },
  fight: { label: 'Fight night', desc: 'The big fight, a loud set in the corner, and a dollar at the door.', cost: 110, skill: 'nerve', sorts: ['counter'],
    good: { till: 260, reg: 6, heat: 3, say: 'It went eleven rounds. There was a better one by the coats, and that was over in a minute.' }, bad: { till: 120, cond: -9, heat: 6, say: 'The champion went down in the first, and then so did the shelves.' } },
  saint: { label: 'A table for the saint\'s day', desc: 'Sausage, peppers, a statue with dollar bills pinned to it, and the priest in the good chair.', cost: 160, skill: 'presence',
    good: { reg: 7, love: 5, say: 'The priest stayed for the sausage, and then he stayed for the cards. The whole street ate.' }, bad: { reg: 2, love: 2, cond: -4, say: 'It rained on the sausage. They dropped the saint on the step, and an old lady has told everybody what that means.' } },
  band: { label: 'A band for the night', desc: 'Five men, four of them good.', cost: 180, skill: 'presence', rackets: ['afterhours', 'gambling', 'vending', 'loansharking'],
    good: { till: 240, reg: 8, heat: 4, say: 'People danced between the tables, and a woman lost a shoe and never came back for it. It\'s behind the bar.' }, bad: { till: 60, reg: -2, heat: 7, say: 'The trumpet player had been drinking since lunch. They could hear him at the precinct, and they came to ask him to stop.' } },
  clearout: { label: 'Clear the shelves', desc: 'Everything goes, tonight, to anybody with a truck.', cost: 40, skill: 'cunning', sorts: ['goods'],
    good: { till: 620, reg: -5, heat: 6, say: 'It was gone by three, down to the shelves. Then a man bought the shelves.' }, bad: { till: 280, reg: -9, heat: 9, say: 'They stood about with their hands in their pockets until the price came down, and then it came down again.' } },
  dinner: { label: 'Dinner for the buyers', desc: 'Veal, the good wine, and no talk about money until the coffee.', cost: 210, skill: 'presence', sorts: ['goods', 'paper'],
    good: { reg: 13, say: 'Over the coffee somebody said a number, and somebody else said yes. The bill for the wine was more than the number.' }, bad: { reg: 2, say: 'Two of them turned out to have married the same woman, at different times. One of them left before the veal.' } },
  sample: { label: 'Samples round the block', desc: 'One each, free, in a paper bag.', cost: 120, skill: 'cunning', sorts: ['goods'],
    good: { reg: 8, love: 3, heat: 2, say: 'On Wednesday they came back for another one each, with money.' }, bad: { reg: 1, heat: 8, say: 'A boy gave one to a patrolman. He was being polite.' } },
  races: { label: 'A day at the races', desc: 'For the man who signs the contracts, with a driver, a hat and a tip that comes in.', cost: 260, skill: 'cunning', sorts: ['paper'],
    good: { reg: 14, say: 'His horse came in at nine to one. He talked about his eye for a horse all the way home, and signed on the bonnet.' }, bad: { reg: -2, till: 0, say: 'The horse that had been told to win had not been told clearly. He walked to the train.' } },
  ribbon: { label: 'A ribbon and an alderman', desc: 'You find something to open, and he opens it.', cost: 240, skill: 'presence', sorts: ['paper'],
    good: { reg: 8, heatBy: 0.65, love: 2, say: 'He cut the ribbon in front of a wall that had been there since the war. Everybody clapped the wall.' }, bad: { reg: 2, heat: 6, say: 'The newspaper took a picture. You are in the back of it, next to a man who is wanted in Ohio.' } },
  scrub: { label: 'Shut for a day and scrub', desc: 'Every man you can find, a bucket each, and his jacket off.', cost: 90, skill: 'discretion',
    good: { cond: 15, reg: -2, say: 'They found a floor under the floor. It\'s tile, and it has birds on it.' }, bad: { cond: 7, reg: -3, say: 'They scrubbed the front and moved the rest into the cellar, and one of them fainted from the ammonia.' } },
  supper: { label: 'Supper for the precinct', desc: 'A long table, a side of beef, and nobody in uniform.', cost: 200, skill: 'discretion',
    good: { heatBy: 0.45, reg: -3, say: 'The captain made a speech about the neighbourhood. He forgot which one, and got it right the second time.' }, bad: { heatBy: 0.85, reg: -7, say: 'A sergeant asked one of the regulars where he knew him from, and he remembered over the soup.' } },
  lesson: { label: 'Go over it all with the men', desc: 'You sit down with the man who minds it and the ones at their posts, and go through the books from January.', cost: 0, skill: 'acumen',
    good: { teach: 3, cond: 3, say: 'By the second pot of coffee they were correcting each other. One of them has bought a ruler.' }, bad: { teach: 1, say: 'Three of them nodded at everything you said, and one of those was asleep.' } },
};
export const NIGHT_KEYS = Object.keys(NIGHTS) as Night[];
/** Days before the same place can put anything else on. */
export const NIGHT_REST = 60;
export const nightFits = (r: RacketKind | undefined, k: Night): boolean => { const d = NIGHTS[k]; return !!r && (!d.sorts || d.sorts.includes(SORT[r])) && (!d.rackets || d.rackets.includes(r)); };

// ---------------------------------------------------------------- the competition

export type Against = 'price' | 'hire' | 'word' | 'split';
/** Ways to deal with somebody in the same trade in the same neighbourhood. `split` is for a place of your own outfit's, and never fails. */
export const AGAINST: Record<Against, { label: string; desc: string; cost: number; skill: SkillKey; good: string; bad: string; own?: boolean }> = {
  price: { label: 'Undercut them', desc: 'You charge less than it costs you until they stop smiling. It goes by your head for money.', cost: 320, skill: 'acumen', good: 'They matched you for two weeks. In the third week they let the boy go, and in the fourth they stopped answering the door before noon.', bad: 'They matched you, and then they went a nickel lower. Everybody on the street had a wonderful month at your expense.' },
  hire: { label: 'Take their best man', desc: 'Everybody goes there because of one man. You find out which, and what he wants. It goes by your presence.', cost: 260, skill: 'presence', good: 'He wanted a chair with arms. He has one now, and forty people followed him down the street to look at it.', bad: 'He listened, had two helpings of everything, and told them all about it in the morning.' },
  word: { label: 'Have a word', desc: 'It costs nothing, and goes by your nerve. If it goes badly it makes the place a good deal hotter and the street thinks less of you.', cost: 0, skill: 'nerve', good: 'You admired the windows. You asked what windows like that cost. They\'ve gone into a quieter line of business.', bad: 'You admired the windows. There was a detective behind one of them, having his lunch.' },
  split: { label: 'Settle it between you', desc: 'They are your own people. You take the week and they take the weekend, and it always works.', cost: 60, skill: 'acumen', own: true, good: 'It took eleven minutes and a plate of biscuits. You could have done it in the spring.', bad: '' },
};
/** How long they stay out of your way, and how long before you can try again with anybody. */
export const BEAT_DAYS = 730, TRY_REST = 60;
