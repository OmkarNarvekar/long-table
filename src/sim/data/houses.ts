// What a place that is run properly has to choose from (sim/house.ts): who it is for, the posts in it, what can be put into it,
// which trades feed one another, and the kind of name it can get. Numbers here are shares of the month's take: 0.06 is 6%.
import { LADDERS, SPECIAL } from './ladders';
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

export type Post = 'book' | 'door' | 'floor' | 'deal' | 'street' | 'front';
export const POSTS: Post[] = ['book', 'floor', 'door', 'deal', 'street', 'front'];
export const POST: Record<Post, { label: string; skill: SkillKey; word: string; hint: string }> = {
  book: { label: 'On the book', skill: 'acumen', word: 'head for money', hint: 'He counts it. Adds 3% to the take, and up to 12% more for a head for money. A connected guy is worth seven tenths of that, because nobody tells him everything. Nobody keeps any back while he is watching.' },
  floor: { label: 'On the floor', skill: 'presence', word: 'presence', hint: 'He knows everybody\'s name. The better his presence, the faster people start coming back. A connected guy is worth seven tenths of a crew man here.' },
  door: { label: 'On the door', skill: 'nerve', word: 'nerve', hint: 'He decides who comes in. The better his nerve, the less heat the place draws, the less gets broken, and the harder it is to take. A connected guy is worth seven tenths of a crew man here.' },
  deal: { label: 'On the deals', skill: 'cunning', word: 'cunning', hint: 'He finds out what a thing really costs. Adds 2% to the take, and up to 8% more for cunning. A connected guy is worth seven tenths of that.' },
  street: { label: 'On the pavement', skill: 'discretion', word: 'discretion', hint: 'He leans on a car and talks to the people who would talk to the police. The better his discretion, the less heat the place draws and the more people come in. A connected guy is worth seven tenths of a crew man here.' },
  front: { label: 'On the licence', skill: 'discretion', word: 'discretion', hint: 'The front man. His name is on the licence and the lease, and yours is on nothing. It has to be a clean name, so it can\'t be one of your crew. The better his discretion, the less heat the place draws, by up to a fifth, and a place the law shuts opens again in half to three quarters of the time.' },
};
/** What a man at a post is paid, as a share of the month. */
export const POST_PAY = 0.03;
/** And what a connected guy is paid. He is there for the wage, and it is a steady one. */
export const CONN_PAY = 0.02;
/** Getting better at a post. The skill is learnt, up to so many points in a life and never past `top`; what a man is like is not. */
export const DRILL = { most: 3, top: 14, months: 8, taught: 4, days: 120, better: 3, cost: 90 };

/** What goes back into the place, out of its own takings. */
export const BACK = [
  { share: 0, label: 'Nothing', hint: 'You take it all home. Nothing gets mended.' },
  { share: 0.08, label: 'A little', hint: '8% of the take. It covers the upkeep, and little else.' },
  { share: 0.16, label: 'A fair share', hint: '16% of the take. Better care, and the rest is put by for improvements.' },
  { share: 0.28, label: 'All it needs', hint: '28% of the take. The best care there is, and the money for improvements comes quickly.' },
] as const;

export type Fit = 'counting' | 'steel' | 'backway' | 'private' | 'kitchen' | 'dock' | 'wire' | 'paint' | 'books' | 'beatroom'
  | 'gun' | `up_${RacketKind}${1 | 2 | 3}` | `rm_${VenueKind}` | 'safe' | 'machines' | 'hoist' | 'coldroom' | 'drafting' | 'press' | 'lookout' | 'curtains' | 'buzzer' | 'upstairs' | 'bar' | 'piano' | 'cooler' | 'sign' | 'television' | 'waiting' | 'showroom' | 'boiler' | 'roof' | 'floor';
export type FitGroup = 'trade' | 'money' | 'custom' | 'quiet' | 'walls';
export const FIT_GROUPS: Record<FitGroup, { label: string; hint: string }> = {
  trade: { label: 'What it can become', hint: 'Three things for this trade, each built on the one before, and one room for this kind of place. They add nothing by themselves. Each opens a piece of work you can do from The Corner.' },
  money: { label: 'For the money', hint: 'These add to the take directly.' },
  custom: { label: 'For the customers', hint: 'These bring people back faster. The money follows them.' },
  quiet: { label: 'For the police', hint: 'These keep heat off the place, or make a raid hurt less.' },
  walls: { label: 'For the building', hint: 'These slow the wear, so that condition holds up on less money.' },
};
export interface FitDef {
  group: FitGroup; label: string; cost: number; desc: string;
  /** What it does besides the figures, which the page writes out for itself. This part does not improve when it is done over. */
  also?: string;
  take?: number; heat?: number; wear?: number; grow?: number;
  kinds?: VenueKind[]; rackets?: RacketKind[]; sorts?: TradeSort[]; front?: boolean; from?: number;
  /** One of the steps of a trade: it needs the step before it, and does not crowd the place. */
  step?: boolean; after?: Fit;
}
const ROOMS: VenueKind[] = ['bar', 'restaurant', 'nightclub', 'social_club'];
/** `cost` is dollars in a small place before the war; a bigger one costs more to fit out, and prices rise. */
export const FITS = {
  counting: { group: 'money', label: 'A counting room', cost: 420, take: 0.06, desc: 'A table, a lamp and one door.', also: 'Nobody can keep any back.' },
  private: { group: 'money', label: 'A private room', cost: 640, take: 0.1, rackets: ['gambling', 'bookmaking', 'afterhours', 'loansharking', 'labour', 'narcotics'], desc: 'Six chairs, good whisky and no clock.' },
  dock: { group: 'money', label: 'A loading door', cost: 520, take: 0.1, rackets: ['bootlegging', 'hijacking', 'docks', 'blackmarket', 'garment', 'airport', 'fish', 'cigarettes', 'carting', 'chop'], desc: 'A truck can back in and nobody sees what comes off it.' },
  wire: { group: 'money', label: 'Extra telephone lines', cost: 340, take: 0.08, rackets: ['numbers', 'bookmaking', 'gambling', 'loansharking', 'fraud', 'realestate', 'construction'], desc: 'Four more lines, in the name of a man who died.' },
  books: { group: 'money', label: 'A second set of books', cost: 450, front: true, desc: 'One for the tax man, in better handwriting.', also: 'The front washes twice as much money.' },
  machines: { group: 'money', label: 'A row of machines', cost: 360, take: 0.05, wear: 1.05, kinds: ['bar', 'social_club', 'candy_store', 'nightclub', 'laundromat', 'storefront'], desc: 'The one by the door pays out now and then, to encourage people.' },
  hoist: { group: 'money', label: 'A goods hoist', cost: 480, take: 0.07, sorts: ['goods'], desc: 'Two floors in nine seconds. It has carried a piano, a safe, and once a horse.' },
  coldroom: { group: 'money', label: 'A cold room', cost: 540, take: 0.08, rackets: ['fish', 'blackmarket', 'hijacking', 'airport', 'docks', 'bootlegging'], desc: 'It keeps for a month in there. So does whatever is behind the beef.' },
  drafting: { group: 'money', label: 'A drawing office', cost: 520, take: 0.08, sorts: ['paper'], desc: 'Two men in sleeve garters, who can make a drain look necessary.' },
  press: { group: 'money', label: 'A press in the cellar', cost: 460, take: 0.07, heat: 1.05, rackets: ['numbers', 'counterfeit', 'fraud', 'cigarettes', 'blackmarket', 'bookmaking'], desc: 'Slips, stamps and letterheads. It also did a very nice job of a wedding invitation.' },
  safe: { group: 'money', label: 'A safe in the floor', cost: 300, desc: 'Under the third tile from the wall, under the ice box, under a cat.', also: 'A raid finds a quarter of what the place has put by, and leaves the rest.' },
  kitchen: { group: 'custom', label: 'A proper kitchen', cost: 480, grow: 1.4, kinds: ['bar', 'restaurant', 'nightclub', 'social_club', 'bakery', 'candy_store'], desc: 'People come for the cards and stay for the veal.' },
  bar: { group: 'custom', label: 'A long mahogany bar', cost: 520, grow: 0.8, take: 0.03, kinds: ROOMS, desc: 'It came out of a hotel, at night, in three pieces.' },
  piano: { group: 'custom', label: 'A piano, and a man for it', cost: 380, grow: 1, kinds: ROOMS, desc: 'He knows every song but one, and somebody asks for it every night.' },
  sign: { group: 'custom', label: 'A lit sign', cost: 260, grow: 1.3, heat: 1.1, sorts: ['counter'], desc: 'You can read it from the elevated. So can the lieutenant.' },
  cooler: { group: 'custom', label: 'Cooled air', cost: 620, grow: 0.8, take: 0.03, from: 1936, desc: 'In August people come in to look at the vent. Then they sit down.' },
  television: { group: 'custom', label: 'A television on a shelf', cost: 280, grow: 1.1, from: 1948, sorts: ['counter'], desc: 'Nobody can see it from the end seats, and those are the ones that argue about it.' },
  waiting: { group: 'custom', label: 'A waiting room', cost: 340, grow: 1.2, sorts: ['paper'], desc: 'Four leather chairs and last month\'s magazines, so that people feel they have been to an office.' },
  showroom: { group: 'custom', label: 'A show room', cost: 380, grow: 1.2, sorts: ['goods'], desc: 'One of everything, on a table, with the labels cut out.' },
  gun: { group: 'quiet', label: 'A gun under the counter', cost: 140, heat: 1.12, desc: 'Taped there, beside the lemons. Everybody who works there knows, and so does somebody who doesn\'t.', also: 'Nothing makes a place harder to take. If anybody comes, somebody may die.' },
  steel: { group: 'quiet', label: 'A steel door', cost: 380, heat: 0.85, desc: 'It takes the police twenty minutes.', also: 'A raid shuts the place for half as long.' },
  backway: { group: 'quiet', label: 'A way out the back', cost: 260, desc: 'Through the coal cellar and into the next street.', also: 'In a raid, the man who minds the place is half as likely to be taken.' },
  beatroom: { group: 'quiet', label: 'A chair for the beat cop', cost: 240, take: -0.02, heat: 0.75, desc: 'His own chair, his own cup, and an envelope under the saucer.' },
  lookout: { group: 'quiet', label: 'A boy on the roof', cost: 180, heat: 0.9, desc: 'He has a whistle and a pigeon loft. The pigeons go up when it\'s serious.' },
  curtains: { group: 'quiet', label: 'Shutters and thick curtains', cost: 200, heat: 0.92, desc: 'From across the street it\'s a place where somebody is asleep.' },
  buzzer: { group: 'quiet', label: 'A buzzer under the counter', cost: 220, heat: 0.92, desc: 'One long and it\'s the police. Two short and it\'s somebody\'s wife.' },
  upstairs: { group: 'quiet', label: 'The flat upstairs', cost: 560, desc: 'Two beds and a hotplate. Somebody is always awake in it.', also: 'It is harder to take, because it is never empty.' },
  paint: { group: 'walls', label: 'New plaster and pipes', cost: 300, wear: 0.65, desc: 'Under the paint, where nobody will thank you for it.' },
  boiler: { group: 'walls', label: 'A new boiler', cost: 360, wear: 0.8, desc: 'The old one had a name, and the men took their hats off when it went.' },
  roof: { group: 'walls', label: 'A new roof', cost: 420, wear: 0.78, desc: 'There were eleven buckets in the attic. They have been given to the church.' },
  floor: { group: 'walls', label: 'A tiled floor', cost: 320, wear: 0.86, grow: 0.3, desc: 'It washes down in ten minutes, whatever it was.' },
} as Record<Fit, FitDef>;
/** What doing it over is worth: the first time all of it, then a half more, then a third. There is no last time, only a dear one. */
export const grown = (n: number): number => { let s = 0; for (let i = 1; i <= n; i++) s += 1 / i; return s; };
/** Each time one is done over, it costs this many times what it did before. */
export const OVER_COST = 1.7;
/** A place full of improvements is harder to work in: each new one past the third costs this much more to put in. */
export const FULL_FROM = 3, FULL_COST = 0.08;
/** And each grade past the third adds this much to the upkeep. */
export const FULL_KEEP = 0.06;
/** What improvements add to the take counts in full up to here. Past it, each adds less than the one before. It never stops adding. */
export const FIT_FULL = 0.3;
export const fitWorth = (t: number): number => { const x = t - FIT_FULL; return x <= 0 ? t : FIT_FULL + x / (1 + x); };
/** However many there are, improvements never keep off more than this share of the heat. */
export const FIT_HEAT_LEAST = 0.4;
/** What the walls are still worth when nobody is making the most of them. */
export const FIT_IDLE = 0.5;
for (const [r, list] of Object.entries(LADDERS)) list.forEach((x, i) => { FITS[`up_${r}${i + 1}` as Fit] = { group: 'trade', step: true, label: x.label, cost: x.cost, desc: x.desc, also: `Lets you: ${x.act.charAt(0).toLowerCase()}${x.act.slice(1)}.`, rackets: [r as RacketKind], ...(i ? { after: `up_${r}${i}` as Fit } : {}) }; });
for (const [k, x] of Object.entries(SPECIAL)) FITS[`rm_${k}` as Fit] = { group: 'trade', step: true, label: x.label, cost: x.cost, desc: x.desc, also: `Lets you: ${x.act.charAt(0).toLowerCase()}${x.act.slice(1)}.`, kinds: [k as VenueKind] };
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
export type SpecKey = 'lateshow' | 'exchange' | 'wholesaler' | 'bureau' | 'blind' | 'bazaar' | 'showpiece' | 'palace' | 'supper' | 'biggame' | 'clearing' | 'corner' | 'lender' | 'nightshift' | 'pipeline' | 'store' | 'closed' | 'firm' | 'old';
export interface Setup { racket: RacketKind; crowd: Crowd; fit: Fit[]; pace: 'quiet' | 'steady' | 'squeeze'; cond: number; reg: number; links: number; linked: RacketKind[]; book: number; floor: number; door: number; deal: number; street: number; sides: number; grade: number; full: boolean; level: number }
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
  { key: 'lateshow', label: 'The late show', desc: 'There are two bands, and the second one is better. Adds 17% to the take, and a tenth more heat.', take: 0.17, heat: 1.1, rackets: ['afterhours', 'gambling'],
    needs: [{ label: 'A piano, and a man for it', ok: (s) => s.fit.includes('piano') }, { label: 'A lit sign', ok: (s) => s.fit.includes('sign') }, { label: 'Presence of 12 or better on the floor', ok: (s) => s.floor >= GOOD_AT }] },
  { key: 'exchange', label: 'The bank with no name', desc: 'Half the street keeps its money here, and the other half owes it. Adds 16% to the take.', take: 0.16, rackets: ['loansharking', 'numbers', 'protection'],
    needs: [{ label: 'A safe in the floor', ok: (s) => s.fit.includes('safe') }, { label: 'A counting room', ok: (s) => s.fit.includes('counting') }, { label: 'Discretion of 12 or better on the pavement', ok: (s) => s.street >= GOOD_AT }] },
  { key: 'wholesaler', label: 'The wholesaler', desc: 'Shops come to you for it now, with a list. Adds 17% to the take.', take: 0.17, sort: 'goods',
    needs: [{ label: 'A show room', ok: (s) => s.fit.includes('showroom') }, { label: 'A goods hoist', ok: (s) => s.fit.includes('hoist') }, { label: 'Cunning of 12 or better on the deals', ok: (s) => s.deal >= GOOD_AT }] },
  { key: 'bureau', label: 'The bureau', desc: 'It has a filing cabinet, and people are afraid of it. Adds 17% to the take.', take: 0.17, sort: 'paper',
    needs: [{ label: 'A drawing office', ok: (s) => s.fit.includes('drafting') }, { label: 'A waiting room', ok: (s) => s.fit.includes('waiting') }, { label: 'Cunning of 12 or better on the deals', ok: (s) => s.deal >= GOOD_AT }] },
  { key: 'blind', label: 'The blind house', desc: 'The police have been in twice, and both times it was a sewing circle. Adds 9% to the take, and draws less than half the heat.', take: 0.09, heat: 0.45,
    needs: [{ label: 'A boy on the roof', ok: (s) => s.fit.includes('lookout') }, { label: 'Shutters and thick curtains', ok: (s) => s.fit.includes('curtains') }, { label: 'A buzzer under the counter', ok: (s) => s.fit.includes('buzzer') }, { label: 'Discretion of 12 or better on the pavement', ok: (s) => s.street >= GOOD_AT }] },
  { key: 'bazaar', label: 'The bazaar', desc: 'You can get anything there, and most people do. Adds 15% to the take.', take: 0.15,
    needs: [{ label: 'Four things on the side', ok: (s) => s.sides >= 4 }, { label: 'Custom at 60', ok: (s) => s.reg >= 60 }, { label: 'Cunning of 12 or better on the deals', ok: (s) => s.deal >= GOOD_AT }] },
  { key: 'showpiece', label: 'The one with the famous thing in it', desc: 'People bring their cousins to look at it. Adds 14% to the take.', take: 0.14,
    needs: [{ label: 'One improvement at grade 4', ok: (s) => s.grade >= 4 }, { label: 'Condition at 75', ok: (s) => s.cond >= 75 }] },
  { key: 'palace', label: 'The palace', desc: 'There is nothing else like it in the borough, and there won\'t be. Adds 26% to the take, and a tenth more heat.', take: 0.26, heat: 1.1,
    needs: [{ label: 'Ten improvements', ok: (s) => s.fit.filter((k) => !FITS[k].step).length >= 10 }, { label: 'Condition at 85', ok: (s) => s.cond >= 85 }, { label: 'Custom at 80', ok: (s) => s.reg >= 80 }, { label: 'Run by somebody who is good at it', ok: (s) => s.level >= 2 }] },
  { key: 'old', label: 'The old hands', desc: 'Nobody has to be told anything. Adds 8% to the take.', take: 0.08,
    needs: [{ label: 'People at four of the posts', ok: (s) => s.full }, { label: 'Run by somebody who is good at it', ok: (s) => s.level >= 2 }] },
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
