// What a place that is run properly has to choose from (sim/house.ts): who it is for, the posts in it, what can be put into it,
// which trades feed one another, and the kind of name it can get. Numbers here are shares of the month's take: 0.06 is 6%.
import type { RacketKind, SkillKey, VenueKind } from '../types';

/** The three families of trade. The same three choices of customer are called different things in each. */
export type TradeSort = 'counter' | 'goods' | 'paper';
export const SORT: Record<RacketKind, TradeSort> = {
  numbers: 'counter', loansharking: 'counter', protection: 'counter', gambling: 'counter', afterhours: 'counter', bookmaking: 'counter', vending: 'counter', parking: 'counter',
  bootlegging: 'goods', hijacking: 'goods', docks: 'goods', blackmarket: 'goods', narcotics: 'goods', garment: 'goods', airport: 'goods', chop: 'goods', fish: 'goods', cigarettes: 'goods', counterfeit: 'goods',
  construction: 'paper', carting: 'paper', labour: 'paper', fraud: 'paper', realestate: 'paper',
};
/** What the people who keep coming back are called. */
export const REGULARS: Record<TradeSort, string> = { counter: 'Regulars', goods: 'Steady buyers', paper: 'Standing contracts' };

export type Crowd = 'any' | 'block' | 'sport' | 'quality';
export const CROWDS: Crowd[] = ['any', 'block', 'sport', 'quality'];
export const CROWD: Record<Crowd, { label: Record<TradeSort, string>; hint: string }> = {
  any: { label: { counter: 'Anybody', goods: 'Anybody', paper: 'Anybody' }, hint: 'Whoever comes in. Nothing gained and nothing lost.' },
  block: { label: { counter: 'The block', goods: 'The neighbourhood', paper: 'Small jobs nearby' }, hint: 'People who live round the corner. They spend 6% less, bring a third less heat, keep coming back, and think better of your outfit for it.' },
  sport: { label: { counter: 'The sporting crowd', goods: 'The trade', paper: 'Whoever pays fastest' }, hint: 'Men with cash and no early start. They spend 6% more, and half as much again in cards, books and late clubs. They bring a quarter more heat and wear the place out faster.' },
  quality: { label: { counter: 'The quality', goods: 'One big buyer', paper: 'The big contracts' }, hint: 'Money from uptown. It pays best in a rich neighbourhood and in a place kept at 65 or better. In a poor street or a shabby room, they don\'t come twice.' },
};
/** Trades the sporting crowd comes out for. */
export const SPORTING: RacketKind[] = ['gambling', 'bookmaking', 'afterhours'];

export type Post = 'book' | 'door' | 'floor';
export const POSTS: Post[] = ['book', 'floor', 'door'];
export const POST: Record<Post, { label: string; skill: SkillKey; word: string; hint: string }> = {
  book: { label: 'On the book', skill: 'acumen', word: 'head for money', hint: 'He counts it. Adds 3% to the take, and up to 12% more for a head for money. Nobody keeps any back while he is watching.' },
  floor: { label: 'On the floor', skill: 'presence', word: 'presence', hint: 'He knows everybody\'s name. The better his presence, the faster people start coming back.' },
  door: { label: 'On the door', skill: 'nerve', word: 'nerve', hint: 'He decides who comes in. The better his nerve, the less heat the place draws, the less gets broken, and the harder it is to take.' },
};
/** What a man at a post is paid, as a share of the month. */
export const POST_PAY = 0.03;

/** What goes back into the place, out of its own takings. */
export const BACK = [
  { share: 0, label: 'Nothing', hint: 'You take it all home. Nothing gets mended.' },
  { share: 0.08, label: 'A little', hint: '8% of the take. It covers the upkeep, and little else.' },
  { share: 0.16, label: 'A fair share', hint: '16% of the take. Better care, and the rest is put by for improvements.' },
  { share: 0.28, label: 'All it needs', hint: '28% of the take. The best care there is, and the money for improvements comes quickly.' },
] as const;

export type Fit = 'counting' | 'steel' | 'backway' | 'private' | 'kitchen' | 'dock' | 'wire' | 'paint' | 'books' | 'beatroom';
export interface FitDef {
  label: string; cost: number; desc: string;
  take?: number; heat?: number; wear?: number; grow?: number;
  kinds?: VenueKind[]; rackets?: RacketKind[]; front?: boolean;
}
/** `cost` is dollars in a small place before the war; a bigger one costs more to fit out, and prices rise. */
export const FITS: Record<Fit, FitDef> = {
  counting: { label: 'A counting room', cost: 420, take: 0.06, desc: 'A table, a lamp and one door. 6% more of the take reaches you, and nobody can keep any back.' },
  steel: { label: 'A steel door', cost: 380, heat: 0.85, desc: 'It takes the police twenty minutes. Draws 15% less heat, and a raid shuts the place for half as long.' },
  backway: { label: 'A way out the back', cost: 260, desc: 'Through the coal cellar and into the next street. In a raid, the man who minds the place is half as likely to be taken.' },
  private: { label: 'A private room', cost: 640, take: 0.1, rackets: ['gambling', 'bookmaking', 'afterhours', 'loansharking', 'labour', 'narcotics'], desc: 'Six chairs, good whisky and no clock. Adds 10% to the take.' },
  kitchen: { label: 'A proper kitchen', cost: 480, grow: 1.4, kinds: ['bar', 'restaurant', 'nightclub', 'social_club', 'bakery', 'candy_store'], desc: 'People come for the cards and stay for the veal. They come back faster, too.' },
  dock: { label: 'A loading door', cost: 520, take: 0.1, rackets: ['bootlegging', 'hijacking', 'docks', 'blackmarket', 'garment', 'airport', 'fish', 'cigarettes', 'carting', 'chop'], desc: 'A truck can back in and nobody sees what comes off it. Adds 10% to the take.' },
  wire: { label: 'Extra telephone lines', cost: 340, take: 0.08, rackets: ['numbers', 'bookmaking', 'gambling', 'loansharking', 'fraud', 'realestate', 'construction'], desc: 'Four more lines, in the name of a man who died. Adds 8% to the take.' },
  paint: { label: 'New plaster and pipes', cost: 300, wear: 0.65, desc: 'Under the paint, where nobody will thank you for it. The place wears out a third more slowly.' },
  books: { label: 'A second set of books', cost: 450, front: true, desc: 'One for the tax man, in better handwriting. The front washes twice as much money.' },
  beatroom: { label: 'A chair for the beat cop', cost: 240, take: -0.02, heat: 0.75, desc: 'His own chair, his own cup, and an envelope under the saucer. Costs 2% of the take, and draws a quarter less heat.' },
};
export const FIT_KEYS = Object.keys(FITS) as Fit[];

/** Trades that feed one another when the same crew has both, in the same neighbourhood or the next one. */
export const LINKS: { a: RacketKind; b: RacketKind; line: string }[] = [
  { a: 'bookmaking', b: 'loansharking', line: 'The book makes the debtors, and the lender is round the corner' },
  { a: 'gambling', b: 'loansharking', line: 'A man who loses at cards needs fifty dollars before he goes home' },
  { a: 'numbers', b: 'bookmaking', line: 'The runners carry both slips in the same pocket' },
  { a: 'numbers', b: 'protection', line: 'The man who collects the envelope collects the slips' },
  { a: 'bootlegging', b: 'afterhours', line: 'The whisky comes in at one door and is sold at the other' },
  { a: 'bootlegging', b: 'gambling', line: 'Men bet more when the whisky is good' },
  { a: 'afterhours', b: 'gambling', line: 'The bar shuts, and the card room opens' },
  { a: 'afterhours', b: 'narcotics', line: 'The late crowd wants to stay awake' },
  { a: 'vending', b: 'cigarettes', line: 'The machines sell the cartons that never saw a tax stamp' },
  { a: 'vending', b: 'protection', line: 'Whoever pays the envelope takes the jukebox too' },
  { a: 'docks', b: 'hijacking', line: 'Somebody on the pier knows which truck' },
  { a: 'docks', b: 'fish', line: 'One gang unloads for both' },
  { a: 'docks', b: 'labour', line: 'The local says who works, and the pier pays to hear it' },
  { a: 'hijacking', b: 'garment', line: 'Stolen dresses go out on our own racks' },
  { a: 'hijacking', b: 'chop', line: 'The load is sold on Tuesday, and the truck by Thursday' },
  { a: 'airport', b: 'hijacking', line: 'What goes missing at the airfield is sold with the rest' },
  { a: 'airport', b: 'cigarettes', line: 'The cartons ride in with the night freight' },
  { a: 'chop', b: 'parking', line: 'The lot sees a lot of cars, and nobody counts them' },
  { a: 'construction', b: 'labour', line: 'The builder pays for the concrete, and then he pays for the quiet' },
  { a: 'construction', b: 'carting', line: 'We pour it, and we haul away what it was poured over' },
  { a: 'construction', b: 'realestate', line: 'We know what is going up before the owner does' },
  { a: 'fraud', b: 'realestate', line: 'The paper company buys the building' },
  { a: 'blackmarket', b: 'garment', line: 'Ration stamps go out sewn into the linings' },
  { a: 'counterfeit', b: 'gambling', line: 'Nobody holds a twenty up to the light at a card table' },
  { a: 'counterfeit', b: 'parking', line: 'A dollar in change out of a bad twenty, all day long' },
];
export const LINK_TAKE = 0.06;
export const MAX_LINKS = 3;

export type NameKind = 'straight' | 'money' | 'blind';
export const NAMES: Record<NameKind, { label: string; hint: string; take: number; heat: number }> = {
  straight: { label: 'For straight dealing', hint: 'Adds 8% to the take. The people who come back never fall below 60, and the street thinks better of you every month.', take: 0.08, heat: 1 },
  money: { label: 'For the big money', hint: 'Adds 18% to the take, and draws a quarter more heat.', take: 0.18, heat: 1.25 },
  blind: { label: 'For seeing nothing', hint: 'Adds 6% to the take, and draws half the heat.', take: 0.06, heat: 0.5 },
};
/** What a place has to be, and for how many months, before it has a name. */
export const NAME_NEEDS = { cond: 70, reg: 70, months: 12 };

/** The ways a man can have with a house, learned by running one. They are traits (data/traits.ts), and he has one at most. */
export const WAYS = ['bookman', 'goodhost', 'housekeeper', 'tightfist', 'quiethouse', 'slack'] as const;
export type Way = typeof WAYS[number];
export const STEWARD_LEVELS = [{ at: 0, word: 'Green' }, { at: 8, word: 'Able' }, { at: 24, word: 'Good' }, { at: 60, word: 'Master' }] as const;

/** The time of year. Months are 0 to 11. Only a place in hand is run closely enough to feel it. */
export const TIMES: Partial<Record<RacketKind, { up: number[]; down: number[]; n: number; line: string }>> = {
  bookmaking: { up: [8, 9, 10], down: [1, 2, 6], n: 0.14, line: 'The big games are in the autumn, and nobody bets in February.' },
  gambling: { up: [10, 11, 0], down: [5, 6, 7], n: 0.12, line: 'Cards are for cold nights. In summer they sit on the roof.' },
  afterhours: { up: [10, 11, 4], down: [0, 1, 7], n: 0.15, line: 'December drinks. January is sorry about it.' },
  bootlegging: { up: [9, 10, 11], down: [0, 1, 2], n: 0.18, line: 'Everybody stocks up for Christmas, and gives it up for Lent.' },
  loansharking: { up: [0, 1, 11], down: [4, 5, 6], n: 0.14, line: 'The presents were bought in December. The money is borrowed in January.' },
  construction: { up: [4, 5, 6, 7, 8], down: [11, 0, 1, 2], n: 0.15, line: 'Concrete doesn\'t set in the frost.' },
  carting: { up: [4, 5, 6], down: [0, 1, 2], n: 0.08, line: 'People throw things out in the spring.' },
  docks: { up: [8, 9, 10], down: [0, 1, 2], n: 0.12, line: 'The ships come in heavy before Christmas, and half empty after it.' },
  hijacking: { up: [9, 10, 11], down: [1, 2, 3], n: 0.14, line: 'Before Christmas, every truck has something worth having.' },
  airport: { up: [9, 10, 11], down: [1, 2, 3], n: 0.14, line: 'Furs fly in the autumn.' },
  fish: { up: [1, 2, 3], down: [6, 7, 8], n: 0.18, line: 'Forty days of Lent, and then the summer, when nobody wants to stand near it.' },
  garment: { up: [1, 2, 7, 8], down: [5, 10, 11], n: 0.14, line: 'Two seasons a year, and everything is late for both.' },
  vending: { up: [5, 6, 7], down: [0, 1, 2], n: 0.1, line: 'Long evenings and cold drinks.' },
  parking: { up: [10, 11, 5], down: [0, 1, 7], n: 0.1, line: 'Shoppers and shows.' },
  realestate: { up: [3, 4, 5], down: [10, 11, 0], n: 0.12, line: 'Nobody moves house in the snow.' },
  fraud: { up: [2, 3, 9], down: [6, 7, 11], n: 0.12, line: 'It goes by the tax year, like everything honest.' },
  counterfeit: { up: [10, 11, 7], down: [0, 1, 2], n: 0.14, line: 'A busy till doesn\'t look at a twenty.' },
};

/** Somebody else in the same trade in the same neighbourhood: what each costs, and the most it can come to. */
export const RIVAL_TRADE = 0.05, RIVAL_MOST = 0.15;

/** A speciality: the right things in the right place, all at once. A place has the best one it answers to. */
export type SpecKey = 'supper' | 'biggame' | 'clearing' | 'corner' | 'lender' | 'nightshift' | 'pipeline' | 'store' | 'closed' | 'firm' | 'old';
export interface Setup { racket: RacketKind; crowd: Crowd; fit: Fit[]; pace: 'quiet' | 'steady' | 'squeeze'; cond: number; reg: number; links: number; linked: RacketKind[]; book: number; floor: number; door: number; full: boolean; level: number }
export interface SpecDef { key: SpecKey; label: string; desc: string; take: number; heat?: number; sort?: TradeSort; rackets?: RacketKind[]; needs: { label: string; ok: (s: Setup) => boolean }[] }
export const GOOD_AT = 12;
export const SPECS: SpecDef[] = [
  { key: 'supper', label: 'The supper club', desc: 'They come for dinner and leave at three, lighter. Adds 16% to the take.', take: 0.16, rackets: ['gambling', 'afterhours', 'bookmaking', 'vending'],
    needs: [{ label: 'A proper kitchen', ok: (s) => s.fit.includes('kitchen') }, { label: 'Run for the quality', ok: (s) => s.crowd === 'quality' }, { label: 'Presence of 12 or better on the floor', ok: (s) => s.floor >= GOOD_AT }] },
  { key: 'biggame', label: 'The big game', desc: 'One table, once a week, and men fly in for it. Adds 18% to the take, and a tenth more heat.', take: 0.18, heat: 1.1, rackets: ['gambling'],
    needs: [{ label: 'A private room', ok: (s) => s.fit.includes('private') }, { label: 'Run for the sporting crowd', ok: (s) => s.crowd === 'sport' }, { label: 'Nerve of 12 or better on the door', ok: (s) => s.door >= GOOD_AT }] },
  { key: 'clearing', label: 'The clearing house', desc: 'Other men\'s books lay their bets off here, and pay for it. Adds 16% to the take.', take: 0.16, rackets: ['bookmaking', 'numbers'],
    needs: [{ label: 'Extra telephone lines', ok: (s) => s.fit.includes('wire') }, { label: 'A counting room', ok: (s) => s.fit.includes('counting') }, { label: 'A head for money of 12 or better on the book', ok: (s) => s.book >= GOOD_AT }] },
  { key: 'corner', label: 'The place on the corner', desc: 'Three generations, one table. Adds 10% to the take, and draws a third less heat.', take: 0.1, heat: 0.67, sort: 'counter',
    needs: [{ label: 'Run for the block', ok: (s) => s.crowd === 'block' }, { label: 'Regulars at 70', ok: (s) => s.reg >= 70 }, { label: 'Not squeezed', ok: (s) => s.pace !== 'squeeze' }] },
  { key: 'lender', label: 'The patient lender', desc: 'He never raises his voice, because he knows where the card game is. Adds 17% to the take.', take: 0.17, rackets: ['loansharking'],
    needs: [{ label: 'Feeds off a card room or a sports book', ok: (s) => s.linked.includes('gambling') || s.linked.includes('bookmaking') }, { label: 'A head for money of 12 or better on the book', ok: (s) => s.book >= GOOD_AT }, { label: 'Not squeezed', ok: (s) => s.pace !== 'squeeze' }] },
  { key: 'nightshift', label: 'The night shift', desc: 'Two trucks before midnight and two after. Adds 16% to the take.', take: 0.16, sort: 'goods',
    needs: [{ label: 'A loading door', ok: (s) => s.fit.includes('dock') }, { label: 'A steel door', ok: (s) => s.fit.includes('steel') }, { label: 'Nerve of 12 or better on the door', ok: (s) => s.door >= GOOD_AT }] },
  { key: 'pipeline', label: 'The pipeline', desc: 'It comes in at one of your places, it goes out at another, and one man buys it all. Adds 20% to the take.', take: 0.2, sort: 'goods',
    needs: [{ label: 'Two trades of yours feeding it', ok: (s) => s.links >= 2 }, { label: 'One big buyer', ok: (s) => s.crowd === 'quality' }, { label: 'Steady buyers at 60', ok: (s) => s.reg >= 60 }] },
  { key: 'store', label: 'The quiet store', desc: 'Nobody has ever seen anything carried in or out of it. Adds 8% to the take, and draws half the heat.', take: 0.08, heat: 0.5, sort: 'goods',
    needs: [{ label: 'A chair for the beat cop', ok: (s) => s.fit.includes('beatroom') }, { label: 'A way out the back', ok: (s) => s.fit.includes('backway') }, { label: 'Run quietly', ok: (s) => s.pace === 'quiet' }] },
  { key: 'closed', label: 'The closed shop', desc: 'Nobody else bids. Nobody else has been told there is a bid. Adds 18% to the take.', take: 0.18, sort: 'paper',
    needs: [{ label: 'Two trades of yours feeding it', ok: (s) => s.links >= 2 }, { label: 'Run for the big contracts', ok: (s) => s.crowd === 'quality' }, { label: 'Nerve of 12 or better on the door', ok: (s) => s.door >= GOOD_AT }] },
  { key: 'firm', label: 'The respectable firm', desc: 'There is a brass plate and a girl who says good morning. Adds 14% to the take, and draws a third less heat.', take: 0.14, heat: 0.67, sort: 'paper',
    needs: [{ label: 'New plaster and pipes', ok: (s) => s.fit.includes('paint') }, { label: 'Condition at 75', ok: (s) => s.cond >= 75 }, { label: 'A head for money of 12 or better on the book', ok: (s) => s.book >= GOOD_AT }] },
  { key: 'old', label: 'The old hands', desc: 'Nobody has to be told anything. Adds 8% to the take.', take: 0.08,
    needs: [{ label: 'A man at every post there is room for', ok: (s) => s.full }, { label: 'Run by somebody who is good at it', ok: (s) => s.level >= 2 }] },
];

/** What the man who runs a place for you is told to do with it. */
export type Orders = 'build' | 'earn' | 'quiet';
export const ORDERS: Record<Orders, { label: string; hint: string }> = {
  build: { label: 'Build it up', hint: 'He puts a fair share back in and buys what it can afford. Slow, and it lasts.' },
  earn: { label: 'Bring in the money', hint: 'He puts a little back in, and squeezes the place whenever it is in good enough shape to stand it.' },
  quiet: { label: 'Keep it quiet', hint: 'He runs it quietly for the block. Less money, and hardly any heat.' },
};
/** How much of what could be got out of a place he gets, by how good he is at running one. The player, doing it himself, gets all of it. */
export const HIS_WAY = [0.35, 0.45, 0.55, 0.65];

/** Knocking through into next door. */
export const GROW = { cost: 1500, cond: 70, reg: 65, days: 60 };
