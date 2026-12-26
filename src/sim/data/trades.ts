// The nine trades: what a man can do, in the words the jobs use to ask for him. A trade is earned (see ../trades.ts); this
// file is only the content: what each is for, where it is learned, and what a man has to have to take to it quickly.
import type { RacketKind, SkillKey } from '../types';
import type { Role } from './jobs';

export interface TradeDef {
  key: Role;
  /** The thing itself, for the page: 'Driving'. The man who does it is ROLE_LABEL: 'driver'. */
  name: string;
  /** What it is for, plainly. */
  use: string;
  /** Where it is picked up without paying for it. */
  from: string;
  /** The attribute each step up in it adds a point to. */
  skill: SkillKey;
  /** What it is weighed by when we ask whether a man takes to it. */
  leans: Partial<Record<SkillKey, number>>;
  /** Traits that make a man quick at it, or slow. */
  traits: Record<string, number>;
  /** The work a man did before, or does by day, that comes to the same thing. */
  jobs: string[];
  /** Rackets that teach it to the man who minds the place. */
  rackets: RacketKind[];
  /** The paid way in: who teaches it and what it costs in 1945 money. */
  school: { label: string; hint: string; cost: number; done: string };
}

export const TRADE: Record<Role, TradeDef> = {
  wheelman: {
    key: 'wheelman', name: 'Driving', use: 'Gets the crew there and gets them home. Trucks, getaways, whisky runs.', from: 'driving on jobs, or minding a garage, a truck yard or a parking lot',
    skill: 'cunning', leans: { nerve: 0.5, cunning: 0.5 }, traits: { orphan: 2, excop: 2, robust: 1, veteran: 1 }, jobs: ['runner'], rackets: ['hijacking', 'chop', 'parking', 'carting', 'bootlegging'],
    school: { label: 'Nights with a man who races stock cars', hint: 'He lost his licence in two states. He says that was politics.', cost: 180, done: 'He put a full glass of water on the dashboard and made you take the river road. By the last night most of the water was still in it.' },
  },
  muscle: {
    key: 'muscle', name: 'Muscle', use: 'Stands in the doorway. Collections, strikes, lessons, holding a corner.', from: 'muscle work, prison, or minding a protection or docks racket',
    skill: 'nerve', leans: { nerve: 1 }, traits: { robust: 3, hotblooded: 2, raisedinside: 2, hardened: 2, scarred: 1, cruel: 1, sickly: -3 }, jobs: ['enforcer', 'dockworker'], rackets: ['protection', 'docks', 'loansharking', 'labour'],
    school: { label: 'Three months at the gym on the avenue', hint: 'An old middleweight with one good ear. He charges by the week and hits for free.', cost: 120, done: 'You were knocked down eleven times the first week and twice the last. The old man said twice was plenty for an amateur.' },
  },
  gun: {
    key: 'gun', name: 'Shooting', use: 'Steady with a pistol when it matters. War work, stick-ups, bodyguarding.', from: 'the army, armed jobs and war work',
    skill: 'nerve', leans: { nerve: 0.8, discretion: 0.2 }, traits: { veteran: 4, cruel: 2, hardened: 2, raisedinside: 1, merciful: -2 }, jobs: ['patrolman'], rackets: [],
    school: { label: 'A quarry upstate and a retired sergeant', hint: 'Bottles first, then bottles that move. He supplies the bottles by emptying them.', cost: 220, done: 'The sergeant shot better drunk than you did sober, and by the end of it he was only a little better.' },
  },
  talker: {
    key: 'talker', name: 'Talking', use: 'Talks a man into it, or out of it. Cons, card games, guards who ask questions.', from: 'hustles, or minding a club, a card game or an after-hours place',
    skill: 'presence', leans: { presence: 0.8, cunning: 0.2 }, traits: { handsome: 3, collegeman: 1, humble: -1, plain: -2 }, jobs: ['shopkeeper', 'priest', 'wardheeler', 'earner'], rackets: ['afterhours', 'gambling', 'vending'],
    school: { label: 'An actor between engagements', hint: 'He has been between engagements for nine years. He teaches vowels, hats, and how to enter a room.', cost: 150, done: 'He made you order a steak in four different voices. The waiter believed three of them.' },
  },
  mechanic: {
    key: 'mechanic', name: 'Locks and cards', use: 'Safes, alarms, doors, a marked deck. Most big scores want one.', from: 'burglaries and heists, prison, or minding a counterfeiting shop',
    skill: 'cunning', leans: { cunning: 1 }, traits: { patient: 3, sharp: 2, didtime: 2, orphan: 1, hotblooded: -2 }, jobs: ['locksmith'], rackets: ['counterfeit', 'gambling'],
    school: { label: 'A locksmith who drinks', hint: 'Mornings only. After lunch his hands are no use to anybody.', cost: 260, done: 'He locked you in his own cellar with a bent wire and went to lunch. You were out before the soup.' },
  },
  books: {
    key: 'books', name: 'Books', use: 'Numbers and paper. Frauds, loans, and where the money went afterwards.', from: 'paper jobs, college, or minding numbers, a book or a loan racket',
    skill: 'acumen', leans: { acumen: 1 }, traits: { collegeman: 4, sharp: 2, greedy: 1, slow: -3 }, jobs: ['clerk', 'bookmaker', 'teacher', 'lawyer'], rackets: ['numbers', 'bookmaking', 'loansharking', 'fraud', 'realestate'],
    school: { label: 'Night school, bookkeeping', hint: 'Tuesdays and Thursdays, over a dentist. The other students are all going to be honest.', cost: 140, done: 'You passed with a B. The teacher wrote that you had a gift for making a column come out the way you wanted.' },
  },
  inside: {
    key: 'inside', name: 'Contacts', use: 'Knows a clerk, a checker, a cousin at the plant. Finds out what is in the truck.', from: 'smuggling and theft, prison, or minding a pier, an airport or a union racket',
    skill: 'presence', leans: { presence: 0.5, cunning: 0.5 }, traits: { connected: 4, excop: 3, offtheboat: 1, didtime: 1, lonewolf: -3 }, jobs: ['dockworker', 'baker', 'detective', 'earner'], rackets: ['docks', 'airport', 'blackmarket', 'fish', 'garment', 'cigarettes'],
    school: { label: 'A season of buying lunch', hint: 'Clerks, checkers, a girl at the telephone exchange. Everybody eats, and you pay.', cost: 240, done: 'You bought forty lunches and gained nine pounds, and now somebody picks up when you telephone the freight office.' },
  },
  fixer: {
    key: 'fixer', name: 'Fixing', use: 'Knows who takes envelopes and what each one costs. Fights, votes, inspectors, contracts.', from: 'fixes and politics, or minding a labour or construction racket',
    skill: 'acumen', leans: { presence: 0.5, acumen: 0.5 }, traits: { connected: 2, collegeman: 2, crooked: 2, oldschool: 1, honest: -3 }, jobs: ['fixer', 'lawyer', 'wardheeler'], rackets: ['labour', 'construction', 'garment', 'narcotics'],
    school: { label: 'Carrying a bag for a ward boss', hint: 'He calls it an education in government. You bring the coffee, and a contribution.', cost: 280, done: 'You carried his bag to nineteen offices and learned what was in it at each one, and who counted it twice.' },
  },
  eyes: {
    key: 'eyes', name: 'Lookout', use: 'Watches the street and is never remembered. Keeps a quiet job quiet.', from: 'lookout work and tailing, or minding a street racket',
    skill: 'discretion', leans: { discretion: 0.7, cunning: 0.3 }, traits: { plain: 3, paranoid: 2, patient: 1, drinker: -2, hotblooded: -1 }, jobs: ['runner', 'reporter', 'detective', 'patrolman'], rackets: ['numbers', 'protection', 'cigarettes', 'narcotics'],
    school: { label: 'A private detective with bad feet', hint: 'Divorce work. He sits down, and you do the walking.', cost: 160, done: 'You followed a dentist for five weeks. He never saw you, and neither did his wife, who was also following him.' },
  },
};
export const TRADE_KEYS = Object.keys(TRADE) as Role[];

/** What a man is called at each step, and the practice it takes to get there. */
export const LEVELS = [
  { at: 0, word: 'learning', does: 'no help on a job yet' },
  { at: 6, word: 'able', does: 'fills the place on a job' },
  { at: 24, word: 'good', does: 'better odds, and can teach it' },
  { at: 75, word: 'master', does: 'the best odds there are' },
] as const;
/** What the best man in a place adds to a job's odds, by his level; and what an empty place takes off. */
export const LEVEL_ODDS = [-0.05, 0.02, 0.045, 0.07];
/** The same for a crew the player is not in. Nearly every crew in the city has its trades covered, so filling a place is what is
 *  expected of them; this keeps the city's takings, and what it fights over, where they were. */
export const LEVEL_ODDS_OTHERS = [-0.05, -0.01, 0.015, 0.035];
/** The same for a tight spot in the middle of a job. */
export const LEVEL_BEAT = [-0.1, 0.15, 0.2, 0.26];
/** How many trades one man can carry. */
export const TRADE_SLOTS = 5;
