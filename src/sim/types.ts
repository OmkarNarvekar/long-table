import type { RngState } from './rng';
import type { Twist } from './data/jobs';
import type { ALL } from './data/rackets';
import type { Score } from './heist/types';

export type SkillKey = 'nerve' | 'cunning' | 'acumen' | 'presence' | 'discretion';
export type Skills = Record<SkillKey, number>;
export const SKILLS: SkillKey[] = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'];

export type Heritage = 'italian' | 'irish' | 'jewish' | 'black' | 'puertorican' | 'chinese' | 'russian' | 'anglo' | 'colombian' | 'dominican' | 'albanian';
export type Sex = 'm' | 'f';
export type Rank = 'boss' | 'underboss' | 'consigliere' | 'capo' | 'soldier' | 'associate' | 'none';
export type Tier = 'full' | 'light';

export type FeelingKey = 'affection' | 'respect' | 'fear' | 'trust';
export type Feelings = Record<FeelingKey, number>;
export const FEELINGS: FeelingKey[] = ['affection', 'respect', 'fear', 'trust'];

export type FearKind = 'prison' | 'poverty' | 'bullet' | 'disgrace' | 'god' | 'children';

export type AmbitionKind =
  | 'rise'        // climb within the outfit
  | 'chair'       // take the boss's chair
  | 'avenge'      // avenge a specific wound (target)
  | 'wealth'      // get rich
  | 'legit'       // go straight, respectability
  | 'children'    // set the children up well
  | 'peace';      // keep the family safe, end a feud

export interface Ambition { kind: AmbitionKind; target?: number; since: number }

export type MemoryKind =
  | 'wound'       // an insult, a beating, a killed relative
  | 'debt'        // a favour received, a life saved
  | 'betrayal'    // a broken word, a skim found out
  | 'humiliation'// a public slap, being passed over
  | 'bond'        // did time together, stood godfather
  | 'slight'      // small rudeness
  | 'dread'       // saw them do something frightening
  | 'esteem';     // saw them do something admirable

export interface Memory {
  id: number;
  kind: MemoryKind;
  act: string;          // act key used for prose ("killed_kin", "slapped", "stood_godfather")
  day: number;
  w: number;            // current weight
  w0: number;           // weight when written
  subject: number;      // the person this memory is about (who did it)
  victim?: number;      // who it was done to, when not the holder ("killed your brother")
  place?: string;
  witnesses: number;
  inherited?: number;   // generations removed; undefined if lived
  deed?: number;
  told?: number;        // times retold at the Telling
  orig?: number;        // the original culprit, when the grudge was handed down onto his heir
  what?: string;        // a good turn in its own words, about the one it was done for (the victim, or the holder): see Favour.what
}

export interface Rel {
  a: number; b: number;     // a's view of b
  base: Feelings;           // kinship, temperament, familiarity
  mems: Memory[];
  f: Feelings;              // cached: base + memories
  contact: number;          // last day of contact
  place?: number;           // how much of the base fear comes from the place he holds (feared.ts)
  lvl?: 'grudge' | 'rival';  // last hostility step announced
}

export interface Secret {
  id: number;
  kind: 'skim' | 'affair' | 'body' | 'debt' | 'second_family' | 'informant' | 'record' | 'vice' | 'romance';
  about?: number;           // the other party (lover, victim, creditor)
  day: number;
  severity: number;         // 1-3
  knownBy: number[];        // who besides the owner knows
}

export interface Reasoning { day: number; act: string; target?: number; score: number; why: string[] }

export interface Vendetta { target: number; since: number; origin: string; plan: 'kill' | 'ruin' | 'humiliate'; inheritedFrom?: number }

/** What the player has bought and keeps up (see kit.ts and spend.ts). */
export interface SpendState {
  gun?: string; car?: string;
  home?: string[];
  funds?: string[];
  weekly?: number[];
  cool?: Record<string, number>;
}

/** `word` is how frightened people are of him, 0 to 100; `temper` is what he will really do about it. They need not agree. */
export interface SeatName { temper: 'terror' | 'steady' | 'easy'; word: number; did: { who: number; day: number; what: string }[]; run?: number }
/** Somebody crossed a man who holds a place, and has not heard the last of it (feared.ts). */
export interface Reckoning { id: number; by: number; who: number; n: number; day: number; stage: 'warning' | 'price' | 'due' | 'last'; due: number; dead?: number;  // a top man of his outfit he is answering for
  end?: number; how?: 'paid' | 'talked' | 'above' | 'nothing' | 'struck' | 'blood' }

export interface Person {
  id: number;
  first: string; last: string; nick?: string; /** how the street came to call him that */ nickWhy?: string; sex: Sex;
  born: number; died?: number; cause?: string; killer?: number;
  /** Where and how a man died, kept so the paper, the dossier and the ledger of the dead tell the same story (deaths.ts). */
  death?: DeathNote;
  heritage: Heritage;
  houseId: number;          // bloodline (spouses who marry in join their spouse's house)
  birthHouse: number;
  outfitId: number | null;  // the organisation they work for, if any
  rank: Rank;
  role: string;             // occupation key
  hood: number;             // neighbourhood index
  tier: Tier;
  skills: Skills;
  traits: string[];
  /** Practice in each trade he has taken up (trades.ts). Missing until he joins an outfit or first practises: then it is worked out from his history. */
  trades?: Partial<Record<import('./data/jobs').Role, number>>;
  /** Being taught a trade, paid for. */
  course?: { role: import('./data/jobs').Role; until: number };
  /** How and when he came by a trait or a trade ('t:' and its key), when it was something that happened to him. */
  got?: Record<string, { d: number; w: string }>;
  /** Months of running a place properly, which is how a man learns to (house.ts). */
  house?: number;
  /** What he has done behind other men's backs to get on (schemers.ts), newest last. `out`: the day it came out. */
  ploys?: Ploy[];
  /** The steps of his career, written on the day with the reason the game really used (career.ts). Old saves have none: the dossier works what it can out of his record. */
  path?: CareerStep[];
  /** The turnings his life has already taken (turnings.ts). */
  turns?: string[];
  ambition: Ambition;
  fear: FearKind;
  /** The day of his wedding, for the picture on the piano. */
  wedOn?: number;
  father?: number; mother?: number; spouse?: number; exSpouses?: number[];
  children: number[];
  mentor?: number;
  /** Sworn friends and named rivals: a short, explicit list (see ties.ts). Always both ways round. */
  friends?: number[]; rivals?: number[];
  upbringing?: string;
  health: number;           // 0-100
  wealth: number;           // dollars, abstract
  standing: number;         // weight inside the outfit / street
  rep: { honour: number; menace: number; generosity: number; cunning: number };
  kills: number;
  secrets: Secret[];
  vendetta?: Vendetta;      // the nemesis plan; a person has at most one
  why: Reasoning[];         // the last few decisions and their reasons
  cheat?: { immortal?: boolean; unflippable?: boolean; healthy?: boolean };
  tiedUntil?: number;       // his hands are full with a favour on the map (see watch.ts): not free for a job until this day
  prisonUntil?: number;     // (layer 3 fills this in; layer 1 uses it for short stretches)
  capo?: number;            // whose crew they work in (layer 2)
  sponsor?: number;         // an associate's made man: the soldier who vouched for him and takes his cut
  pledge?: { to: number; since: number; last: number; warned?: number; held?: boolean }; // whose man he chose to be, and the last day they worked together (see crews.ts)
  faction?: number;         // the faction inside their outfit they have joined (layer 2)
  held?: number;            // the day he was locked up knowing something about the player (see knows.ts)
  hush?: { n: number; until: number };  // paid, helped or frightened into keeping it to himself, and until when
  seat?: SeatName;          // his name and his nature as a capo, underboss or consigliere (feared.ts)
  frozen?: number;          // shut out by a consigliere's word until this day
  spared?: { outfit: number; until: number };  // a consigliere said this one is not to be touched
  // layer 3
  heat?: number;            // how much attention they draw, 0 to 100
  heatGain?: number;        // share of new heat that sticks to this man; below 1 while precautions are paid for (kept up by precautions.ts)
  boost?: Partial<Record<SkillKey, number>>;   // points the house adds to his skills while he keeps it up (kept by kit.ts)
  inside?: Inmate;          // serving time, or held for trial
  gripes?: Partial<Record<GripeKey, number>>;  // a capo's complaints about how the house is run, 0 to 100 each (gripes.ts)
  eased?: Partial<Record<GripeKey, number>>;   // until this day that one is settled
  askedBoss?: number;       // when he last took one to the boss
  career?: Career;          // a sponsored path into a seat of power
  legit?: boolean;          // kept out of the life: never asked in, never handed a crime role
  hand?: Hand;              // the man his orders go through, if he keeps one
  handsLost?: number;       // how many right hands of his have come to a bad end: the next man counts them
  passed?: number;          // the last day he was thanked for carrying somebody's word
  fugitive?: number;        // day they went over the wall
  // the work
  cutout?: Cutout;          // a deniable: works for someone off the books
  /** A connected guy: stands at a post in one of the player's places, for a wage, and is not in the outfit (connected.ts). */
  conn?: { venue: number; since: number; /** paid half as much again */ more?: boolean; /** who vouched for him */ by?: number };
  /** What standing at a post has taught him: months towards the next point of each skill, and points gained so far (house.ts). */
  drill?: Partial<Record<SkillKey, { x: number; n: number }>>;
  turned?: { by: number; outfit: number | null; since: number }; // secretly working for another outfit's man
  scores?: number;          // jobs pulled in a lifetime
  sg?: [number, number];    // standing earned by jobs this month: [month, amount], so a rival's rise is eased like the player's
  // wars and crackdowns
  hiding?: number;          // day until which he sleeps at a safe house and is hard to find
  // the century
  away?: Away;              // in uniform, overseas: out of reach until he comes home (or does not)
  exempt?: number;          // the draft board has him down as unfit, or needed on the piers, until this day
  noMakeUntil?: number;     // an outsider who cannot be made before this day
  joined?: number;           // the day he came into the outfit as an associate (the years he has served are counted from it)
  island?: number;          // a personal piece of a casino on the island
  /** The day he did the thing they point to: a night, or a job nobody forgets. It is what the oath's second question asks for. */
  proved?: number;
  /** Something definite he is after, and the first day he may come to want something else (see talk/wants.ts). */
  want?: Want; wantAt?: number;
  // portraits
  marks?: string[];         // what the life has left on the face that the traits do not say: a broken nose, an ear
}

/** A man the draft took. */
export interface Away { since: number; until: number; why: string; where?: string; dies?: number }

/** A deniable: a civilian pulled into the work by what their family owes, or by fear. Off the books, and expendable. */
export interface Cutout {
  by: number;               // the handler
  outfit: number | null;
  since: number;
  jobs: number;
  nerves: number;           // 0 steady, 100 coming apart
  hold: 'debt' | 'fear' | 'blackmail';
  busy?: number;            // proxy job id
  caught?: number;          // day arrested
  trial?: number;           // trial day
  support?: boolean;        // the handler looks after the family while he is inside
  lawyer?: number;          // 0 court, 1 local, 2 best
  flipped?: boolean;
  lastJob?: number;
  crackedAt?: number;       // last day the handler was warned
  done?: 'loose' | 'away' | 'silenced' | 'brought_in' | 'bolted' | 'dead' | 'flipped' | 'served' | 'posted';
  ended?: number;
}
export type ProxyKind = 'beat' | 'kill' | 'torch';
export interface ProxyJob { id: number; kind: ProxyKind; cutout: number; by: number; outfit: number | null; target?: number; venue?: number; day: number; due: number; done?: boolean; result?: string }

/** A piece of work: a score, a collection, a fix. Offered on the board, planned with a crew, pulled off or not. */
export interface Job {
  id: number;
  def: string;              // key into the job catalogue
  approach?: string;
  leader: number;
  crew: number[];
  outfit: number | null;
  hood: number;
  venue?: number;
  target?: number;
  source: 'capo' | 'tip' | 'own' | 'boss' | 'crew';
  giver?: number;           // who brought it: the capo who handed it down, the baker who tipped it
  offered: number;
  expires: number;
  started?: number;
  due?: number;
  cut?: 'even' | 'big' | 'small';
  beat?: string;            // the complication, once it happens
  beatOpen?: boolean;       // the letter about it is on the player's desk
  sure?: 1 | 2;             // it had already come off when the letter opened, and the question was whether to stay for more: 2 when staying spoiled it
  luck?: number;            // how much there turned out to be, 0 to 1, when that was settled before the letter
  roll?: number;            // the dice for it, when they were thrown early
  about?: number; // who the trouble in the middle of it is with, when that is somebody in particular (v2): what happens to a stranger happens to him
  fate?: 'clean' | 'messy' | 'failed' | 'busted'; // how it went, when the player was there and played it out: no dice are thrown
  nabbed?: number[];        // who the police have, when he was there and saw it
  held?: boolean;           // it is goods, and they are still in a cellar: there is nothing to share until they are sold
  told?: number;            // the part of the take that the house hears about, when it is not all of it
  mod?: number;             // success, adjusted by how the complication went
  said?: number;            // the part of that which somebody has talked into it, or out of it, since it went on the board
  payMod?: number;
  heatMod?: number;
  cautions?: string[];      // what was done at the planning table to keep it quiet
  done?: boolean;
  result?: 'clean' | 'messy' | 'failed' | 'busted' | 'called_off' | 'lapsed';
  take?: number;
  text?: string;
  player?: boolean;
  by?: number;              // who sent him: a man of his went out in his place and the job is his, so the money comes up to him and the blame with it
  garbled?: number;         // the man in the middle who passed the order on wrong
  byTake?: number;          // what came up to that man, so the account can say it
  twist?: string;           // which premise of the kind it is (see Twist in data/jobs.ts), chosen when it was made
  spin?: Twist;             // the premise in full, when it was put together for this one job
  note?: string;            // a premise written for this one job alone: the loose end a finished job left
  eye?: { by: number; day: number }; // another crew is asking after it: its capo, and the day they take it if nobody has moved (poach.ts)
  meant?: number;           // it was put aside for this capo's crew: whoever does it is taking his work
  score?: Score;            // a big score that is cased, planned and played out on the floor (see sim/heist/)
}

/** A sponsored career: a relative put through the academy, law school or the ward club, years before it pays. */
export interface Career { path: Ladder; by?: number; since: number; step: number; /** The player looks after this one himself (sim/placed), so the city's own clock leaves it alone. */ mine?: boolean }

/** The ladders that somebody can be put on (sim/placed). */
export type Ladder = 'police' | 'law' | 'politics' | 'union' | 'press' | 'prison';
/** Somebody the player has put inside the system, and how they are getting on. */
export interface Placed {
  who: number; path: Ladder;
  rung: number;             // where they stand on the ladder (data.ts)
  from: number; since: number;  // the day they went in, and the day they came to this rung
  record: number;           // what their own people think of their work, 0 to 100
  tie: number;              // what they feel they owe the player, 0 to 100, before blood and friendship are counted
  talk: number;             // how many have noticed whose they are, 0 to 100
  bent: number;             // how much they have done that could be read out, 0 to 100
  list?: number;            // their name is on the list for the next rung: the day it is settled
  help?: number;            // what the player has done about that list, as a chance
  tried?: number;           // lists they have been passed over on, at this rung
  behind?: number;          // whoever was inside already and got them in
  cool?: Record<string, number>;  // until this day, each thing that has just been done or asked
  work?: number;            // the last day they did something for the player
  pays?: { n: number; until: number };   // a job that nobody does, and the pay that comes round to the player
  log: { day: number; text: string }[];
  left?: { day: number; how: string };
}
export interface PlacedState { men: Placed[]; you: number; /** Ladders with a benevolent society, and the day that it opened. */ club?: Partial<Record<Ladder, number>> }

export type PrisonKey = 'halloran' | 'coldwater' | 'federal';
export interface Inmate {
  prison: PrisonKey;
  since: number;
  until: number;            // release day (or the trial day, if held for trial)
  pretrial?: boolean;
  juice: number;            // standing inside, 0 to 100
  job?: string;             // kitchen, laundry, library, the yard
  crime: string;            // what they are in for
  parole?: number;          // first day they can be paroled
  inv?: number;             // the case that put them here
  me?: InsideMe;            // the player's own inside ledger (fear, stash, debts)
  post?: string;            // the section a man works in
}

export interface House {
  id: number;
  name: string;             // surname
  heritage: Heritage;
  founded: number;
  seat: number;             // neighbourhood
  head?: number;
  telling: boolean;         // does this house keep the old grievances alive
  civilian: boolean;        // a family outside the life (cops, merchants, politicians)
  law?: boolean;            // founded for an official (task force man, seat holder, agent): kept in full detail only while the job needs him
  extinctDay?: number;
  motto?: string;
}

export type OutfitKind = 'family' | 'crew' | 'syndicate' | 'gang';
export type OrgGoal = 'expand' | 'consolidate' | 'avenge' | 'quiet' | 'legit' | 'survive' | 'succession';
export type StandingOrder = 'expand' | 'quiet' | 'no_narcotics' | 'hunt' | 'earn';

export interface Outfit {
  /** Corner boys or a street gang (v2): it runs on its own rules and is no concern of the big outfits' systems. */
  small?: boolean;
  id: number;
  noUnderboss?: number;     // the day the underboss's chair fell empty with nobody fit for it (outfits.ts fillSeat); after a year a lesser man is looked at
  booksShut?: number;       // the books are closed to new men until this day (after an oath, unless the outfit is short of made men)
  hue?: number;             // the colour it is drawn in on the map, 1 to 11, kept for good once chosen (the player's own outfit is always drawn in 0)
  name: string;
  heritage: Heritage;
  boss?: number;
  turf: number[];           // neighbourhoods where it holds at least a foothold (derived from venues)
  founded: number;
  dissolved?: number;
  // layer 2
  kind: OutfitKind;
  cash: number;             // dirty money in the stash
  clean: number;            // laundered money
  kickup: number;           // the share of crew earnings that goes up to the boss, 0.1 to 0.6
  goal?: { kind: OrgGoal; since: number; target?: number };
  parent?: number;          // the outfit it split from
  narcotics: boolean;       // does the boss allow it
  rates?: Record<number, number>;  // capos who pay less than the kick-up, and what they pay (gripes.ts)
  away?: number[];          // capos who deal under a ban while the boss looks the other way
  hatDay?: number;          // the day the hat last went round among the made men (coolheat.ts, hat.ts)
  unpaid?: number;          // the last month there was no money for the men inside
  mattresses?: number;      // day until which the men sleep in safe houses
  orders?: Record<number, { order: StandingOrder; target?: number }>; // per capo
  lastTable?: number;       // last Sunday table
  income?: number[];        // the last twelve months of gross income
  crews?: Record<number, CrewState>;
  crewNames?: Record<number, { name: string; since: number; men: number[] }>; // what a capo's crew, or a soldier's few, call themselves, by the man who leads them (see crewnames.ts)
  grudges?: Record<number, number>; // other outfit id -> accumulated grievance between the organisations
  heat?: number;            // state and federal interest, 0 to 100 (layer 3)
  shy?: Record<number, number>; // other outfit id -> the day until which it leaves that outfit's places alone, unless they are at war (stand.ts)
  shaky?: { boss: number; until: number; size: number }; // a new boss of a big outfit, not yet trusted (schism.ts)
}

/** The rackets there are. The list is in data/rackets/index.ts. */
export type RacketKind = (typeof ALL)[number]['key'];
export type VenueKind = 'social_club' | 'bar' | 'candy_store' | 'bakery' | 'pier' | 'warehouse' | 'garage' | 'restaurant' | 'nightclub'
  | 'laundromat' | 'union_hall' | 'yard' | 'storefront' | 'track';

export interface Venue {
  id: number;
  hood: number;
  kind: VenueKind;
  name: string;
  street: string;
  owner?: number;           // the outfit that holds it
  manager?: number;         // the person who runs it
  partner?: number;         // a man the manager went partners with: he minds the place too, and takes part of the manager's end
  proprietor?: number;      // the civilian who keeps the shop, if it is a shop: a bakery, a candy store, a bar (see proprietors.ts)
  racket?: RacketKind;
  tier: number;             // 1 to 3
  front: boolean;           // a working business that can wash money
  stash: number;            // dirty cash kept on the premises
  since: number;
  heat: number;             // 0 to 100
  closedUntil?: number;     // padlocked after a raid
  earned?: number;          // last month's take
  // how it is run, and what the work around it has done to it (see ground.ts); all optional
  pace?: 'quiet' | 'squeeze';               // absent: steady
  turning?: number;                         // day until which it earns nothing, while it is turned to another racket
  guardUntil?: number;                      // men are watching it
  boostUntil?: number;                      // trade is up
  weak?: { by: number; until: number };     // softened up by that outfit
  owes?: { outfit: number; until: number }; // the owner owes that outfit a good turn, and can be brought in for the asking
  skim?: number;                            // what the man who runs it kept back last month
  won?: { day: number; by: number[] };      // who went when it was taken
  book?: HouseBook;
  /** A connected guy who runs it day to day, for a wage, while it stays the player's to mind (connected.ts). */
  pit?: number;
  /** Something the runner or one of the staff has asked the player for (rackets.ts). */
  ask?: { who: number; k: string; since: number; due: number };                         // it is, or was, run properly by the player (house.ts)
  /** A real shop in front of the racket (places/front.ts), and the day until which City Hall won't hear of another. */
  shop?: import('./places/types').Shopfront;
  /** The people who pay here, by name, in a place that the player runs himself (sim/lists). */
  names?: import('./lists/types').PayList;
  barred?: number;
  pension?: number;                         // a dead man's family has an envelope out of it every month (see gather/)
}

/** The state of a place somebody has taken in hand (house.ts). It stays with the place when the place changes hands. */
export interface HouseBook {
  on: boolean;                              // in hand now; if not, the place drifts back to ordinary
  since: number;
  cond: number;                             // 0 to 100: 50 is ordinary
  reg: number;                              // 0 to 100: the people who come back; 40 is ordinary
  till: number;                             // what it has put by for itself
  back: number;                             // how much goes back in: an index into BACK
  crowd: import('./data/houses').Crowd;
  posts: Partial<Record<import('./data/houses').Post, number>>;
  at?: Partial<Record<import('./data/houses').Post, number>>;   // the day each of them started there
  teach?: Partial<Record<import('./data/houses').Post, number>>;   // lessons paid for, and the day they end
  fit: import('./data/houses').Fit[];
  name?: import('./data/houses').NameKind;
  auto?: import('./data/houses').Orders;     // the man who minds it runs it, on these orders; it takes none of the player's attention
  best?: number;                            // months in a row it has been good enough for a name
  asked?: number;                           // the day the player was last asked what the name should be
  hist: number[];                           // the last two years, month by month
  grade?: Partial<Record<import('./data/houses').Fit, number>>;   // how many times each has been done, when it is more than once
  goal?: import('./data/houses').Fit | 'grow';   // what the till is saving for; bought the month it can be
  term?: string;                            // how the trade is worked, if it isn't the usual way (`terms` on the racket's sheet, data/rackets/)
  sides?: import('./data/houses2').Side[];  // what is earned on the side
  night?: number;                           // the day something else can be put on
  tried?: number;                           // the day the competition can be dealt with again
  beat?: Record<number, number>;            // a rival place, and the day it is back in your way
  log?: { d: number; t: string }[];         // what has been done to it, newest last
}

export interface HoodState { heat: number; sent: Record<number, { respect: number; fear: number }>; blood?: number }

/** What the player has handed to their own people to run. Each part runs as the AI would run it,
 *  in the player's name, and the chronicle says who decided. */
export interface Delegation {
  table?: boolean;       // the Sunday table: petitions and men to make (the consigliere sits in)
  street?: boolean;      // expansion, rackets, fronts and kick-ups (the underboss runs the business)
  war?: boolean;         // wars, mattresses and sit-downs (the underboss runs the war)
  commission?: boolean;  // votes at the Commission (the consigliere votes)
  factions?: boolean;    // demands from factions inside the family
  notices?: boolean;     // small news and results arrive in the chronicle without stopping the clock
  seats?: boolean;       // the payroll: envelopes, officials, elections (the consigliere keeps the list)
  law?: boolean;         // your men's troubles with the law: lawyers, witnesses, rats (the consigliere handles it)
}

/** How a death happened, in the words the notices need. `scene` is what he was doing: a hit, a job, the war, a quarrel. */
export interface DeathNote { place?: string; scene?: string; job?: string; reason?: string; war?: number; by?: number }
/** One killing in the ledger. `killer` is empty for a man who died on a job with nobody's hand on it. */
export interface Killing {
  day: number; victim: number; killer?: number; kind: string; place?: string; scene?: string; war?: number;
  victimOutfit: number | null; killerOutfit: number | null; accomplices?: number[]; reason?: string;
  rank?: Rank;              // what the dead man was the day he died
  crew?: number;            // the capo whose crew the killer was in, if it was a crew's work
  crewName?: string;        // what that crew called itself then, if it had a name (crewnames.ts)
  said?: number;            // who the street says did it, which is not always who did
}

export interface War {
  id: number;
  a: number; b: number;     // outfits; a declared
  started: number;
  cause: string;
  losses: { a: number; b: number };
  dead?: number[];          // everybody who died in it, either side, in order
  leaders: { a: number; b: number };
  cost?: Record<number, { men: number; places: number }>;  // capo -> what it has cost his crew that nobody has made good (gripes.ts)
  ended?: number;
  terms?: string;
  winner?: number;
  truce?: number;           // day until which the peace holds
  // the campaign
  fronts?: WarFront[];      // the neighbourhoods being fought over
  posture?: { a?: WarPosture; b?: WarPosture };
  found?: number[];         // men in hiding whose safe house the other side has found
  diary?: { day: number; text: string }[];
  skirmishes?: number;
  asked?: number;           // the last day the player's side sent a priest to ask for a table
  sat?: { n: number; day: number; dead: number };  // the player got up from a table: how many times, the last day, and how many were dead by then
  at?: string;              // the room that the player made peace in
  book?: WarBook;           // what is written down for the history (warbook.ts); none for wars begun before it was kept
}

/** The book of a war, for the history. Everything in it was written on the day: nothing is worked out afterwards. */
export interface WarBook {
  yours?: 'a' | 'b';                           // the side the player was on, so it stays his war if he leaves them later
  late?: number;                               // the day it was begun, if the war was already on
  names?: { a: string; b: string };            // what the two sides were called at the start
  last?: { a: string; b: string };             // and at the end
  open?: { a: WarStrength; b: WarStrength };
  close?: { a: WarStrength; b: WarStrength };
  chairs: { dead: number; rank: Rank; outfit: number; day: number; next?: number; on?: number; was?: Rank }[];
  places: { day: number; venue: number; name: string; hood: number; from: number; to: number; how: 'taken' | 'terms' | 'third'; by?: number }[];
}
export interface WarStrength { men: number; places: number; cash: number; boss?: number }

/** How a side fights a war: go after their men, dig in, take the street, go for the head, keep earning, or talk. */
export type WarPosture = 'hit' | 'mattresses' | 'streets' | 'head' | 'earn' | 'talk';
/** A neighbourhood being fought over. The line runs from -100 (side b holds it) to 100 (side a holds it). */
export interface WarFront { hood: number; p: number; since: number; won?: number; ended?: number; push?: number }

/** A crackdown: the state goes to war with one outfit. A named man leads it, a task force does the work, and
 *  political will keeps it alive. Fought in the street and in the shadows, until it wins, breaks, or is turned. */
export type CrackStance = 'lie_low' | 'fight' | 'buy' | 'witnesses' | 'bottleneck' | 'feed' | 'strings';
export interface Crackdown {
  id: number;
  level: 'city' | 'federal';
  target: number;           // the outfit in its sights
  name: string;             // "the Haldane inquiry", "Operation Cold Cellar"
  lead: number;             // the named man
  leadTitle: string;        // "special prosecutor", "chief of the federal strike force"
  force: number[];          // the task force, by name
  started: number;
  why: string;
  will: number;             // political will, 0 to 100: when it runs out, the crackdown is over
  appetite: number;         // the scalps it needs to call it a victory
  scalps: number;
  street: number;           // how hot the street war is, 0 to 100
  inside?: number;          // a man on the task force who takes the target's money
  routine?: boolean;        // the target knows where the lead walks, and when
  case?: number;            // the investigation it is building
  fed: number[];            // outfits the target has fed to it
  stance?: CrackStance;     // how the target is meeting it
  stanceDay?: number;
  pulled?: number;          // last day political strings were pulled on it
  struck?: number;          // day somebody went after the lead
  known?: boolean;          // the target knows the names on the task force
  warned?: Record<number, number>; // venue -> day until which its books are somewhere else
  bought?: number[];        // task force men who have been offered money, and said no
  raids: number; shootouts: number; arrests: number; dead: number; copsDead: number;
  log: { day: number; text: string; front: 'street' | 'shadow' | 'state' }[];
  ended?: number;
  outcome?: 'victory' | 'collapse' | 'killed' | 'diverted' | 'spent' | 'gone';
  from?: number;            // the crackdown it was diverted from
}

export type FactionKind = 'young' | 'old_guard' | 'narcotics' | 'claimant' | 'legit' | 'blood';
export interface Faction {
  id: number;
  outfit: number;
  kind: FactionKind;
  leader: number;
  members: number[];
  since: number;
  demand?: string;
  demanded?: number;        // day the demand was made
  ultimatum?: number;       // day the ultimatum was given
  ended?: number;
  outcome?: string;
  /** What they say they are about: the grievance the whole outfit has heard, set when the faction formed. */
  why?: string;
  /** What the leader wants for himself: only the people at the top are told. */
  behind?: string;
  /** What has been said about them in the outfit, oldest first: the talk that reaches the bottom. */
  talk?: { day: number; text: string }[];
}

/** How much of an operation the player's outfit has been told of, and when. */
export interface OpIntel {
  op: number; hood: number; kind: OpKind; learned: number; stage: 'planned' | 'underway' | 'rumour' | 'after' | 'news';
  /** The outfit the player has been told is behind it: may be wrong when the news is thin. */
  culprit?: number; certain: boolean;
  /** The venue or man it is about, as the player was told. */
  venue?: number; against?: boolean; result?: string;
}
export interface WatchFeed { day: number; hood: number; kind: OpKind | 'raid' | 'violence' | 'spoiled' | 'retaliation' | 'cut' | 'rat'; text: string; sure: boolean; op?: number }
export interface WatchState {
  seen: Record<number, OpIntel>;
  feed: WatchFeed[];
  /** Favours done this month: `m` is the month number, `n` how many. */
  used?: { m: number; n: number };
  /** How often the player has got in the way of each outfit lately: outfit id -> { n, last }. */
  crossed?: Record<number, { n: number; last: number }>;
}
export type OpKind = 'takeover' | 'shakedown' | 'hit' | 'hijack' | 'bombing' | 'recruit' | 'absorb' | 'generosity' | 'front';
export interface Operation {
  id: number;
  kind: OpKind;
  outfit: number;
  leader: number;
  team: number[];
  venue?: number;
  target?: number;          // person, or outfit for absorb
  progress: number;
  started: number;
  leaked?: boolean;
  done?: boolean;
  result?: string;
  war?: number;
  player?: boolean;         // ordered or led by the player
  spoiled?: boolean;        // somebody got at it: it will fail, or pay less (see watch.ts)
  cut?: boolean;            // somebody was paid to look the other way
  noted?: boolean;          // the watch has had its say about how it ended
  tonight?: boolean;        // gone in the same night, while the man who minds the place was out
  tried?: string[];         // what the player has already tried about it, when it is a place of his own (see stand.ts)
  /** The month he last rolled an answer to a move on his own place: one a month for each operation (watch.ts). */
  rolled?: number;
  stand?: { trap?: number; turned?: number; street?: number;   // what he has got ready for the night: how good the trap is, the man of theirs he bought, the street's help
    guns?: number; gunner?: number;     // the trap with guns in it: how good it is, and who is behind them
    noticed?: boolean;                  // the other side has seen that he knows, so they may answer it
    doubled?: number; seen?: boolean;   // how many more men they are sending for that, and whether he has been told
    more?: number; men?: number[] };    // his own answer: what his extra men are worth on the night, and who they are
  parts?: MoveParts;        // who the player gave each part to (see moves.ts); absent when somebody else picked the men
}

/** A piece of work, and who was there (see knows.ts). Any of them can tell somebody about it. */
export interface Work { id: number; day: number; what: string; hood: number; outfit: number | null; leader: number; men: number[]; wt: number; told?: number[];
  /** The men the order came down through, nearest the work first, the one who gave the word last. Each can name only the next (hands.ts). */
  via?: number[] }
/** The man a capo, a boss or his number two sends his orders through, and why he picked him (hands.ts). */
export interface Hand { who: number; since: number; why: 'trust' | 'patsy' }
/** A case working its way up from the man who did a thing to the man who wanted it done (chain.ts). `at` is the highest man who has talked. */
export interface Trail { work: number; what: string; path: number[]; at: number; since: number; heard?: number[]; tried?: number[]; pushed?: number; end?: number; how?: 'top' | 'cut' | 'cold' }
/** A man doing time for something somebody else ordered, and what his family is paid while he does it. */
export interface Carry { who: number; by: number; what: string; until: number; pay: number; missed: number; work: number }
/** A crackdown the player has had word of, before it lands (see brew.ts). */
export interface Brew { outfit: number; level: 'city' | 'federal'; why: string; since: number; due: number; heat0: number; did: string[] }
/** Where a man of another outfit is tonight, when he is not where he should be (see out.ts). */
export interface Out { from: number; until: number; hood: number }

/** The parts in a move on a place: who goes in first, who watches the street, and who stays behind to run it. */
export interface MoveParts { front?: number; door?: number; stay?: number }

/** How a crew stands with itself (see crews.ts). Kept for the crews of the player's outfit, by capo. */
export interface CrewState {
  tight: number;            // 0 strangers, 100 brothers
  aim?: CrewAim;
  known?: Record<string, number>;   // kinds of work it has done lately, fading
  wrongAt?: number;         // the last day it had to answer an insult to one of its own
}
export interface CrewAim { kind: 'cash' | 'cool' | 'take' | 'work'; goal: number; got: number; since: number; until: number; hood?: number; mine: number }

export interface CommissionVote { day: number; motion: string; ayes: number[]; nays: number[]; passed: boolean; about?: number }
export interface Commission {
  seats: number[];          // outfit ids
  chair?: number;           // outfit id
  booksOpen: boolean;
  narcotics: 'banned' | 'tolerated';
  formed: number;
  votes: CommissionVote[];
  sanctioned: number[];     // people the table has agreed may be killed
  grievances: { killer: number; victim: number; day: number; man: number }[]; // made men killed without the table's say
  lastMeeting?: number;
}

/** A marriage between two houses in the life, and how well it holds them to each other (see unions.ts). */
export interface Union {
  id: number;
  m: number; f: number;     // the husband and the wife
  a: number; b: number;     // his house, and the house she was born to
  day: number;
  hold: number;             // 0 to 100: how much the two families still act like family
  pact?: boolean;           // each promised the other men when they are needed
  seen?: number;            // the grudge between their outfits at the last count, so a new injury shows
  wars?: number[];          // the wars it has already been tested by
  mourned?: boolean;        // one of the two has died, and the families have dealt with it
  asked?: number;           // the last day the player asked them for something
  wants?: number;           // the last day they asked the player
  log: { day: number; text: string }[];
  ended?: number;
}
/** What is put on the table with a match. Money is what the player pays them; below nothing, what they pay him. */
export interface MatchTerms { cash: number; place?: number; pact?: boolean; even?: boolean; bury?: boolean }
/** Two people promised to each other: the wedding is on `wed`, and the terms change hands on the day. */
export interface Betrothal { id: number; mine: number; other: number; day: number; wed: number; terms: MatchTerms; against?: boolean }
/** Who the player has said comes after him, and what is being done about it (see heirs.ts). */
export interface HeirState {
  id?: number;
  since: number;
  with?: number; from?: number; until?: number;   // who he is learning from
  told?: boolean;                                 // the letter about how it is going has come
  served?: number;                                // months he has learned at somebody's elbow
  met?: Record<number, number>;                   // the last day he was brought round to each man
  passed: { id: number; day: number; due?: number; settled?: boolean }[];
}

export type FavourSize = 'small' | 'large' | 'life';
export interface Favour {
  id: number;
  creditor: number; creditorHouse: number;
  debtor: number; debtorHouse: number;
  size: FavourSize;
  what: string;             // about the debtor as "his" and "him", with everybody else named: "had his boy Paul out of the lockup" (see whatDone)
  day: number;
  status: 'open' | 'paid' | 'refused' | 'forgiven' | 'lapsed';
  closed?: number;
  used?: string;            // what it was spent on, in the same form
  waited?: number;          // the day the debtor asked for time; he gets it once
}

/** Something gone wrong in one person's life that somebody else could put right (see troubles.ts). */
export type TroubleKind = 'pinched' | 'locked_up' | 'sick' | 'burial' | 'rent' | 'shylock' | 'work' | 'shop' | 'school' | 'wedding'
  | 'draft' | 'husband' | 'hunted' | 'campaign' | 'short' | 'robbed' | 'gone' | 'cards' | 'quarrel' | 'papers' | 'steeple' | 'post' | 'column';
export interface Trouble {
  id: number;
  kind: TroubleKind;
  who: number;              // whose trouble it is: the one who would owe for it
  about?: number;           // the relative it is about, if it is not himself
  other?: number;           // the landlord, the lender, the husband, the groom, the man who wants him dead
  venue?: number;           // the shop
  cost: number;             // what it takes in money, in that year's dollars
  v: number;                // which way it is told
  was?: string;             // the trade he had before he lost it
  since: number;            // the day it began
  due: number;              // the day it goes bad if nobody has helped
  next?: number;            // the day he next asks somebody
  asked?: number[];         // whom he has asked already
  heard?: boolean;          // word of it has reached the player
  n?: number;               // how many of this kind he had been told of before it, so that it is told differently
  end?: { day: number; how: 'helped' | 'managed' | 'over' | 'bad'; by?: number; way?: string };
  after?: number;           // a day on which something still has to happen: the wedding that was paid for
}

export interface BloodFeud {
  id: number;
  a: number; b: number;     // houses; a was wronged first
  started: number;
  cause: string;
  deaths: { a: number; b: number };
  heat: number;             // intensity, fades slowly unless fed
  lastBlood: number;
  ended?: number;
  endReason?: 'sitdown' | 'marriage' | 'extinction' | 'forgiveness' | 'faded';
}

export interface Deed {
  id: number;
  act: string;
  actor: number;            // truth
  target: number;
  day: number;
  place: string;
  severity: number;         // 1-5
  public: boolean;
  witnesses: number[];
  /** who believes what: person -> believed actor (may differ from truth) */
  known: Record<number, number>;
  spread: number;           // how many people still pass it on
}

export type PloyKind = 'flatter' | 'credit' | 'whisper' | 'blame' | 'setup' | 'police';
/** One quiet move a man made to get ahead: on whom, and whether anybody knows. */
/** One step in a life: came in, was made, rose, fell, took an office, left it. `why` is the real reason; `sly` means quiet work helped, and the dossier says so only to a man who knows. */
export interface CareerStep { d: number; k: 'in' | 'made' | 'up' | 'down' | 'seat' | 'left'; what: string; why: string; sly?: string; by?: number; rank?: Rank; of?: number }
export interface Ploy { k: PloyKind; t: number; day: number; out?: number }
export type SchemeKind = 'murder' | 'beating' | 'ruin' | 'seduce' | 'skim' | 'smear' | 'frame' | 'torch' | 'rig' | 'turn' | 'oust';
export interface Scheme {
  id: number;
  kind: SchemeKind;
  owner: number;
  target: number;
  accomplices: number[];
  progress: number;
  started: number;
  reason: string;
  exposed?: boolean;
  done?: boolean;
  how?: string;             // the approach chosen: 'lure', 'cards', 'money', ...
  knew?: number[];          // people who were asked and said no: they know (talk/plots.ts)
  seat?: Rank; heir?: number; // a plot to put somebody out of his seat: which seat, and who is to sit there
}

export interface Hood { id: number; name: string; borough: string; heritage: Heritage[]; wealth: number; x: number; y: number; pop: number; docks: boolean; night: boolean }

export interface ChronicleEntry {
  id: number;
  day: number;
  kind: string;             // 'murder' | 'wedding' | 'birth' | 'death' | 'feud' | 'nemesis' | ...
  text: string;             // the prose
  head?: string;            // optional headline
  people: number[];
  houses: number[];
  weight: number;           // 1 (small) to 5 (front page)
  public: boolean;          // would the street know
  outfit?: number;          // talk that goes round one outfit: every man in it hears it, whoever it is about
  about?: number;           // the story goes on from something that happened to this person, who isn't the first of `people`: whose chair it was, whose blood
  cheat?: boolean;
  told?: boolean;           // the player had it to his face as it happened (a button's reply, a letter), so it is in the record and not in the paper
}

/** A story that runs for months or years between people. Each one has a stage, a day the next thing happens, and a log of what has been said. */
export type ThreadKind = 'rivalry' | 'skirmish' | 'bond' | 'vendetta' | 'plan' | 'courting' | 'oath' | 'race' | 'place'
  | 'squad' | 'file' | 'blue';
export interface Thread {
  id: number;
  kind: ThreadKind;
  /** The person it is about: the player in the ones that are his own, else the first of the two. */
  a: number;
  /** The other principal. */
  b?: number;
  /** A third man: a sponsor, a patron, a go-between. */
  c?: number;
  outfit?: number;          // the outfit it happens inside, or the one it is for
  other?: number;           // the other outfit, when it crosses
  stage: string;
  since: number;
  next: number;             // the day the next thing happens
  heat: number;             // 0 to 100: how near it is to breaking
  vars: Record<string, number | string>;
  /** Which telling of its present turn this is, for the player (threads/kit.ts). */
  told?: number;
  log: { day: number; text: string }[];
  done?: number;
  outcome?: string;
}

/** What the player may know before choosing: how likely it is, what it leans on, and what comes of it either way. */
export interface DecisionFacts { odds?: number; basis?: string; good?: string; bad?: string; because?: string }
export interface DecisionOption { key: string; label: string; hint?: string; req?: string; off?: boolean; facts?: DecisionFacts }
export interface Decision {
  id: number;
  day: number;
  kind: string;
  title: string;
  text: string;
  options: DecisionOption[];
  ctx: Record<string, number | string>;
}

// ---------------------------------------------------------------- between two people (talk/)

/** What somebody is after, by name (see talk/kit.ts for the list and how to add to it): the button, a crew, a certain place,
 *  a man off his back, his boy in or out of the life, his girl married, an apology, a husband who comes home. */
export interface Want {
  kind: string;
  since: number;
  bad: number;              // 1 he would like it, 2 he thinks about it, 3 he lies awake
  who?: number;             // the man it is about: the rival, the son, the daughter
  venue?: number;           // the place he has his eye on
  by?: number;              // the day he needs it by, when there is one
  n?: number;               // for the ones that are counted: evenings at home
  helped?: number;          // the last day the player did something real towards it
  settled?: boolean;        // it is over, by a way that leaves no other trace
  proof?: number;           // what the player has turned up or said that weighs with whoever decides: 1 for him, -1 against (talk/ways.ts)
  asked?: boolean;          // a daughter to be married: somebody has asked her what she wants
  men?: number[];           // and these are the men the player has found, and these have been to lunch
  tried?: number[];
  visits?: number;          // a boy to be looked after: how many suppers
}
/** Somebody's word, with a date on it (see talk/word.ts). One side of it is always the player. */
export interface Word {
  id: number; by: number; to: number; what: string; day: number; due: number;
  want?: string; since?: number;     // which want it was about, and since when he had it
  who?: number; amount?: number; ref?: number; n?: number;
  warned?: boolean;         // the letter that says it is nearly time has come
  moved?: boolean;          // he could see it was being worked on, and moved the day, once
  done?: number;            // the day it was kept, broken or let go
  end?: 'kept' | 'broken' | 'void';
}
export type TalkTone = 'soft' | 'ask' | 'give' | 'hard' | 'biz' | 'out';
/** One line of a sit-down: the player's, the other man's, or something that happens in the room. */
export interface TalkLine { by: 'you' | 'him' | 'room'; text: string }
/** Something the player can say next. `subs` are the names or the matters it can be about. */
export interface TalkMove { key: string; label: string; hint?: string; tone?: TalkTone; req?: string; off?: boolean; subs?: TalkMove[] }
/** What the other man has just put to the player: it wants an answer before the talk goes on. */
export interface TalkMatter { k: string; who?: number; ref?: number; n?: number; text?: string }
/** Somebody at a gathering, and which part of the room he is standing in. */
export interface RoomGuest { id: number; spot: string; gone?: boolean }
/** Something that has happened in the room and wants an answer. */
export interface RoomBeat { k: string; who?: number; other?: number; ref?: number; n?: number }
export type RoomKind = 'wedding' | 'wake' | 'feast' | 'table' | 'party';
/** A room full of people the player is walking through (see gather/). The clock waits while it is open. */
export interface Room {
  kind: RoomKind; host: number;
  about: number[];         // the bride and groom, or the dead
  title: string; at: string; day: number;
  spot: string;            // where the player is standing
  left: number; turn: number;
  mine?: boolean;          // the player is giving it
  /** Before the doors open, when it is the player's own: who might be asked, who is, and who sits beside him. */
  plan?: { chairs: number; pool: number[]; asked: number[]; beside: number[] };
  guests: RoomGuest[];
  lines: { by: 'you' | 'him' | 'room'; who?: number; text: string }[];
  beat?: RoomBeat; beats: string[]; used: string[]; got: string[];
  time: Record<number, number>;   // how long the player has been seen with each of them
  gave?: number;           // what was in the envelope against what was looked for: 0 nothing, 1 thin, 2 fair, 3 fat
  place?: number;          // a place the dead man used to run
  talking?: number;        // a sit-down is going on inside it
  done?: boolean;
}
/** The sit-down the player is in the middle of. The clock waits while it is open. */
export interface Talk {
  who: number; place: string; at: string; day: number;
  guard: number;            // 0 an open book, 100 shut
  temper: number;           // 0 calm, 100 on his feet
  warm: number;             // how much of it he has enjoyed
  left: number; turn: number;
  came?: boolean;           // he asked for it
  again?: boolean;          // they sat down only the other week, so it counts for less
  tried?: Record<string, number>;   // how shut he was when he last refused to say: there is no use asking again until that has moved
  refused?: string;         // the last thing he would not say, for leaning on him about
  near?: number;            // how close the talk has come to what he is after, without anybody saying so
  matter?: TalkMatter;
  lines: TalkLine[];
  said: string[];           // the moves made, so that nothing is said twice
  raised: string[];         // the matters he has brought up
  offer: TalkMove[];
  got: string[];            // what the player comes away with
  done?: boolean; how?: 'well' | 'cool' | 'badly';
}

/** What a capo can have against the house that is business and not blood (gripes.ts). */
export type GripeKey = 'cut' | 'outgrown' | 'war' | 'drugs' | 'inside';

/** One crew doing another's work, inside one outfit (poach.ts). */
export interface Poaching {
  outfit: number; taker: number; from: number;  // the two capos
  sore: number;                      // how the loser feels about it, 0 to 100
  days: number[];                    // when it happened, the last two years
  mine?: number;                     // how many of them the player did himself, since it was last settled
  quiet?: number;                    // until this day the taker keeps his hands off
  ruled?: number;                    // when the boss last spoke about it
  told?: number;                     // when the player last had a letter about it
}

/** A capo is taking men out of an outfit, and before the war starts both sides are bidding for the others (schism.ts). */
export interface Schism {
  gripe?: GripeKey;                  // when it is over how the house is run, which of the complaints it is
  id: number; outfit: number; leader: number; boss: number; cause: string; start: number; until: number;
  paid: Record<number, number>;      // man -> what has been put on him: up for the leader, down for the boss
  promised?: number;                 // the capo who has been promised the second chair in the new house
  player?: 'go' | 'stay';            // what the player said, if he was asked
  ended?: number; outcome?: string;  // split | backed down | settled | crushed | broken
}

export interface Metrics {
  ploys?: number; ploysOut?: number; ployCalls?: number; slyRises?: number; harmless?: number;
  poached?: number; workRuled?: number; gripesFixed?: number; gripesRefused?: number;
  schismsBrewed?: number; schismsSplit?: number; schismsEnded?: number;
  handsNamed?: number; handsDropped?: number; garbled?: number; trails?: number; climbs?: number; trailTops?: number; bossNamed?: number;
  cutKill?: number; cutAway?: number; cutKin?: number; cutCarry?: number; cutPay?: number; cutMissed?: number; leftOpen?: number;
  gaveUp?: number; crackdownsAverted?: number;
  aims?: Record<string, [number, number]>; // the season's aim by kind: [asked, met]
  murders: number; beatings: number; betrayals: number; insults: number; favours: number; favoursCalled: number;
  favoursRefused: number; feudsStarted: number; feudsEnded: number; nemesesFormed: number; nemesesInherited: number;
  rivalsFormed: number; marriages: number; births: number; deaths: number; tellings: number; schemesExposed: number;
  wrongBeliefs: number; vendettasFulfilled: number; successions: number; inheritedActs: number;
  // layer 2
  outfitsFounded: number; outfitsDissolved: number; splits: number; absorbed: number; wars: number; warsEnded: number;
  warKillings: number; takeovers: number; venueChanges: number; crackdowns: number; commissionVotes: number;
  factionsFormed: number; ultimatums: number; coups: number; defections: number; laundered: number; recruits: number;
  petitions: number; madeMen: number; opsLaunched: number; opsFailed: number; pivots: number;
  // layer 3
  seatChanges: number; elections: number; reformWaves: number; payrolls: number; payrollsRefused: number; crusaders: number;
  investigations: number; indictments: number; convictions: number; acquittals: number; casesDropped: number; enterpriseCases: number;
  bossesConvicted: number; flips: number; ratsKilled: number; wrongRats: number; undercover: number; undercoverBurned: number;
  witnessesKilled: number; prisonKillings: number; riots: number; paroles: number; releases: number; recruitedInside: number;
  escapes: number; pardons: number; sponsored: number; careersLanded: number; scandals: number; arrests: number; playerSponsored?: number; keptOut?: number; politicalMatches?: number; womenInLife?: number; womenLeaders?: number;
  // the work
  jobs: number; jobsClean: number; jobsFailed: number; jobsBusted: number; aiScores: number; cutouts: number; cutoutJobs: number;
  cutoutsCaught: number; cutoutsFlipped: number; cutoutsSilenced: number; cutoutsBroughtIn: number; cutoutsAway: number; proxyTraced: number;
  turned: number; turnedBurned: number; framed: number; rigged: number; evenings: number;
  // wars and crackdowns
  crackdownsStarted: number; crackdownsWon: number; crackdownsBroken: number; crackdownsDiverted: number; crackdownRaids: number;
  lawShootouts: number; cutDown: number; copsKilled: number; officialsKilled: number; bottlenecks: number; insideMen: number;
  insideBurned: number; rivalsFed: number; stringsPulled: number; skirmishes: number; frontsWon: number; hidden: number; found: number;
  warLetters: number; warJobs: number;
  // the century
  eraTurns: number; stances: number; misreads: number; drafted: number; warDead: number; veterans: number; islandStakes: number;
  islandLost: number; summitTaken: number; hearings: number; famousRats: number; burned: number; newOutfits: number; deeds: number;
  directorHeld: number; directorReleased: number; quietMonths: number;
  // threads
  threadsOpened?: number; threadsClosed?: number; threadBeats?: number; threadScenes?: number;
  /** Milliseconds spent in the monthly pass of the stories, over the whole run. */
  threadMs?: number;
}

export type EraKey = 'dry' | 'hard' | 'war' | 'boom' | 'exposure' | 'bad' | 'reckoning' | 'shadow';

/** The era the city is in, and how every outfit means to meet it. */
export interface EraState {
  key: EraKey;
  since: number;
  stance: Record<number, string>;        // outfit id -> stance key for this era
  history: { era: EraKey; outfit: number; name: string; stance: string; day: number; misread?: boolean; by?: 'player' | 'advice' }[];
  done: string[];                        // set pieces that have happened
  island?: Record<number, number>;       // outfit id -> stake in the island casinos
  islandMan?: number;                    // the man who sold the player a piece of the island, and brings the envelopes
  navy?: number;                         // the outfit that made the Navy's deal
  away?: number[];                       // the men in uniform
  summit?: number[];                     // the men who went to Alder Falls
  deeds?: { owner: number; day: number; price: number; hood: number; sold?: number }[];
  fedsElsewhere?: number;                // the day the federal government found other enemies
}

/** The Director: the storyteller that spaces out the letters, so that quiet stretches exist. It never changes an outcome. */
export interface DirectorState {
  held: { kind: string; ctx: Record<string, number | string>; day: number; urgency: number; /** Not before this day: it follows another one. */ from?: number; /** It was chosen, and didn't just arrive. */ picked?: boolean }[];
  shown: number[];                       // days on which a letter reached the desk, most recent last
  quietSince: number;                    // the day the desk was last cleared
  longestQuiet: number;                  // in days, for the record
  lastCrisis?: number; lastFlavour?: number; forPlayer?: number;
  /** Scenes that are still being played, what was said about the ones that are over, and the day until which a big one has bought some quiet. */
  open?: { kind: string; ctx: Record<string, number | string> }[];
  over?: { kind: string; day: number; ending: string; changed?: number[]; size?: number; unfinished?: string }[];
  quietUntil?: number;
  /** The day it began to keep notes, the last scenes that were told, why the last one was chosen, and what was last hurried along or held back. */
  since?: number;
  told?: { kind: string; day: number; tone: number; size: number; like?: string[]; who?: number[] }[];
  why?: { kind: string; day: number; because: string[] };
  moved?: { what: string; day: number; from: number; to: number };
  /** The last two that were worked together, and who is in both. */
  woven?: { a: string; b: string; who: number; day: number };
}

/** A paper or an object that lasts, with an owner and a past (things.ts). */
export interface Thing { id: number; kind: string; name: string; made: number; owner?: number; place?: number; gone?: number; past: { day: number; text: string; who?: number }[] }

export interface World {
  /** Whom the player has put inside the system (sim/placed). */
  placed?: PlacedState;
  /** The second version of the game: its own state, made and read only by v2/. */
  v2?: import('./v2/types').V2;
  version: 1 | 2 | 3 | 4 | 5 | 6;
  seed: number;
  rng: RngState;
  day: number;
  nextId: number;
  people: Record<number, Person>;
  houses: Record<number, House>;
  outfits: Record<number, Outfit>;
  hoods: Hood[];
  rels: Record<string, Rel>;
  favours: Favour[];
  reckonings?: Reckoning[];
  schisms?: Schism[];
  poached?: Poaching[];
  /** What has gone wrong for whom, just now and lately (troubles.ts), and who owns the buildings, by neighbourhood. */
  troubles?: Trouble[];
  landlords?: Record<number, number>;
  /** Marriages between houses in the life, and the ones that are arranged but not yet made. */
  unions?: Union[];
  matches?: Betrothal[];
  feuds: BloodFeud[];
  deeds: Deed[];
  schemes: Scheme[];
  chronicle: ChronicleEntry[];
  player: { seatUsed?: { month: number; n: number }; vow?: { who: number; until: number }; precautions?: string[]; houseId: number; charId: number; fog: boolean; started: number; tellingKept: boolean; cheatsUsed: boolean; hideCheats: boolean; auto?: boolean; regencyUntil?: number; path?: string; bookmark?: number; fromOutfit?: number; ironman?: boolean; ap?: number; freeUsed?: Record<number, 1>; delegate?: Delegation; insideSaved?: Delegation; rounds?: RoundsState; set?: Record<number, number>; cool?: Record<string, number>; told?: Record<string, number>; beats?: Record<string, number>; counsel?: number; marks?: Record<string, number>; line?: { id: number; from: number; to?: number }[]; stand?: { id: number; last: number; from: number; got: number; carry: number };
    /** Which of his places send to which (supply/). */
    supply?: import('./supply/types').Supply;
    /** The names that people have for them, whether or not one is running. */
    names?: Record<string, import('./supply/types').NameBook>;
    /** What the player owns and keeps up: guns, cars, the house, the men on his weekly, the funds, and when he last put on a table. */
    spend?: SpendState;
    /** His corner: who is waiting, what he keeps from the old man, what the street calls him (corner/). */
    corner?: import('./corner/types').Corner;
    /** The headline stories that he is in, by name (directors/saga.ts). */
    sagas?: Record<string, import('./directors/saga').SagaState>;
    /** What he has going inside: the yard, the men who run the rooms, and what he is trying to get done (pen/). */
    pen?: import('./pen/types').Pen;
    /** The men he knew in there who will come and find him when they get out. */
    after?: { char: number; out: number; pals: { n: string; r: string; due: number }[] };
    /** How he usually carries himself, and whether evenings go that way without asking (manner.ts). */
    manner?: { k: import('./manner').Manner; on?: boolean };
    /** Which of its lines each recurring letter has used lately (again.ts). */
    said?: Record<string, number[]>;
    /** How many turns of each kind of story he has been told (threads/kit.ts). */
    turns?: Record<string, number>;
    orders?: import('./data/houses').Orders;   // what every man who minds a place for him has been told (house.ts)
    /** The men who run with the player: peers who agreed to, besides the associates he sponsors. */
    guys?: number[];
    /** Men he took from somebody in his own outfit without a word, until the one who had them comes round about it (crews.ts). */
    taken?: { who: number; from: number; at: number }[];
    /** The last day a skill was taught to someone, by `person:skill`, so a lesson takes time to sink in. */
    taught?: Record<string, number>;
    /** The last jobs the board showed him, newest last, as `kind` or `kind:premise`: what he has just seen, he is not shown again. */
    boardSeen?: string[];
    heir?: HeirState;
    /** A sit-down that is open now, the last day with each man, whose wants he knows (by the day the want began), the men he has
     *  been told about, the schemes he has heard of, and the lines he has heard lately (see talk/). */
    talk?: Talk; room?: Room; photos?: { day: number; title: string; by: number; with: number[] }[]; raised?: Record<string, number>; sat?: Record<number, number>; wants?: Record<number, number>; hasFile?: Record<number, number>; plots?: Record<number, number>; heard?: string[];
    /** What the city last knew of the man in the chair, so that people who met him years ago can catch up (talk/repute.ts). */
    seenAs?: { id: number; f: number[] };
    /** Entries of the record that were never public, but that somebody told him about. */
    overheard?: number[];
    /** What he has asked of whom, and been refused, by day (see talk/asks.ts). */
    asked?: Record<string, number[]> };
  pending: Decision[];
  metrics: Metrics;
  // layer 2
  venues: Venue[];
  hoodState: HoodState[];
  wars: War[];
  /** Every killing in the city, in order: who, by whom, where, and in which war (deaths.ts). */
  killings?: Killing[];
  factions: Faction[];
  ops: Operation[];
  /** What the player's outfit has heard of other outfits' operations, and what it has done about them (see watch.ts). */
  watch?: WatchState;
  commission?: Commission;
  venueCap?: number;
  /** When the player last did each deed for a neighbourhood's good opinion, by `hood:key` (hoodwork.ts). */
  hoodDeeds?: Record<string, number>;
  /** What was agreed for the whole city, by whoever won the right to say (corner/road.ts). */
  rules?: import('./corner/types').CityRule[];
  ledger?: { day: number; line: string; amount: number }[]; // the player's own money, line by line
  history?: { year: number; shares: Record<number, number>; alive: number }[]; // yearly turf shares, for checks and the replay
  // layer 3
  seats?: Seat[];
  elections?: Election[];
  cases?: Investigation[];
  carries?: Carry[];        // men doing time for somebody else's order
  work?: Work[];            // what was done, and who was there
  brew?: Brew;
  outs?: Record<number, Out>;
  upstate?: number[];       // men sent to the country until the heat is off
  informants?: Informant[];
  prisons?: PrisonState[];
  law?: LawState;
  /** The Department: its precinct houses, the fight for the chair, a manhunt, and what it holds against whom (see force/). */
  force?: ForceState;
  /** The other offices as the player deals with them: what each man wants, how he stands, what he brought in (see office/). */
  office?: OfficeState;
  yard?: YardState;
  // the work
  jobs?: Job[];
  proxyJobs?: ProxyJob[];
  deniables?: number[];
  // wars and crackdowns
  crackdowns?: Crackdown[];
  // the century
  eras?: EraState;
  director?: DirectorState;
  things?: Thing[];
  /** The stories that run between people for months or years: quarrels, vendettas, plans, the road up (see threads/). */
  threads?: Thread[];
  /** Promises made by the player and to him (see talk/word.ts). */
  words?: Word[];
  /** The book is closed: the hundred years are up, or the last of the house is dead. `shown` once the last chapter has been put in front of the player. */
  ended?: { day: number; kind: 'century' | 'house'; shown?: boolean };
  /** indexes rebuilt on load; not serialised */
  idx?: WorldIndex;
}

export interface WorldIndex {
  relsBy: Map<number, Set<number>>;  // a -> set of b with a rel
  rm: Map<number, Map<number, Rel>>;  // a -> b -> rel, for fast lookups
  alive: Set<number>;
  full: Set<number>;
  gen: number;                        // bumped whenever someone joins or leaves an outfit, for caches
}

// ---------------------------------------------------------------- layer 3: power and the law

export type Institution = 'police' | 'courts' | 'cityhall' | 'unions' | 'press' | 'church' | 'prison' | 'federal';
export type SeatKind = 'commissioner' | 'captain' | 'vice' | 'detectives' | 'da' | 'judge' | 'clerk' | 'mayor' | 'council' | 'ward' | 'union'
  | 'editor' | 'columnist' | 'bishop' | 'priest' | 'warden' | 'guards' | 'parole' | 'governor' | 'usattorney' | 'tax' | 'narcotics' | 'fbi';
export type Hold = 'owned' | 'compromised' | 'indebted' | 'friendly' | 'neutral' | 'crusader';

/** An office held by a named person. Holds on it are worked out from that person: payroll, secrets, debts, feelings. */
export interface Seat {
  id: number;
  kind: SeatKind;
  inst: Institution;
  title: string;            // "Captain of the 4th Precinct"
  area?: string;            // what it covers, in words
  hoods: number[];          // neighbourhoods it covers; empty means the whole city
  key?: string;             // the union, the paper, the court, the prison
  holder?: number;
  since: number;
  opens: number;            // the year it joins the board
  weight: number;           // how much it matters, 1 to 9
  elected?: boolean;
  nextElection?: number;    // day
  payroll: Record<number, number>;  // outfit id -> monthly envelope
  kin?: number;             // outfit whose own blood sits in the seat
  crusade?: { against: number; since: number; why: string };
  history: { holder: number; from: number; to: number; how: string }[];
}

export interface Election {
  id: number; day: number; seat: number; office: string;
  candidates: { id: number; backers: number[]; share: number; reformer?: boolean }[];
  winner: number; reform: boolean;
  fixed?: number;   // the Back Room has already counted the votes for this candidate
}

export type Agency = 'police' | 'da' | 'tax' | 'narcotics' | 'federal';
export type CasePhase = 'surveillance' | 'sources' | 'grand_jury' | 'indicted' | 'closed';
export type EvidenceKind = 'witness' | 'wiretap' | 'financial' | 'informant' | 'physical';
export interface Evidence { kind: EvidenceKind; against: number; w: number; day: number; source?: number; what: string; lost?: boolean; murder?: boolean; trail?: boolean }
export interface Defendant {
  id: number; charge: string; bail: boolean;
  verdict?: 'guilty' | 'acquitted' | 'plea' | 'dropped' | 'dead' | 'fled'; years?: number;
  lawyer?: number;          // 0 the court's man, 1 a neighbourhood lawyer, 2 the best in the city
  tamper?: number;          // what was done about the jury and the witnesses, as a shift in the odds
  plea?: boolean;
  cooperating?: boolean;
  alibi?: number;           // the neighbour who swore he was somewhere else
  fixed?: 'guilty' | 'acquitted';  // the Back Room has already decided
}

/** A case: the law as an opponent with its own people and plans. */
export interface Investigation {
  id: number;
  agency: Agency;
  seat?: number;            // the office that runs it
  lead: number;             // the lead investigator
  outfit: number;           // the organisation in its sights
  targets: number[];        // people in the frame, the prize first
  evidence: Evidence[];
  phase: CasePhase;
  started: number;
  phaseSince: number;
  sources: number[];        // informants and undercover agents working for it
  wiretap?: { venue: number; since: number };
  knownBy: number[];        // outfits with a source who know it exists
  enterprise?: boolean;     // brought under the Enterprise Act
  defendants?: Defendant[];
  trialDay?: number;
  ended?: number;
  outcome?: string;
  why: string;
  trail?: Trail;            // the order it is following up the chain
  worked?: number[];        // the orders it has already followed as far as they go
}

export interface Informant {
  person: number;
  outfit: number;           // the outfit they inform on
  kind: 'flipped' | 'undercover';
  since: number;
  inv?: number;             // the case they work for
  handler?: number;
  vouch?: number;           // who vouched for an undercover man
  burned?: number;          // day they were found out or surfaced
  testified?: boolean;
}

export interface PrisonState {
  key: PrisonKey;
  name: string;
  opens: number;
  tension: number;          // 0 to 100: crowding, wars inside, the guards
  lockdownUntil?: number;
  kitchen?: number;         // outfit that runs the kitchen
  laundry?: number;         // outfit that runs the laundry
  riots: number;
  lastRiot?: number;
  sec?: Record<string, SectionState>;   // the sections of the prison, by SECTIONS key
  staff?: Screw[];                      // the guards, small named records
  lock?: 0 | 1 | 2 | 3;                 // 0 normal, 1 restricted, 2 lockdown, 3 full lockdown
  market?: Record<string, number>;      // price index by good, 1 is the usual
  seen?: number;                        // last day the daily pass ran here
  marks?: { id: number; by: string; due: number; prot?: boolean }[];
  riotUntil?: number;                   // the last day of a riot in progress   // weak men a car means to make an example of
}

/** A section of a prison, held like turf: who has influence in it, how closely it is watched, what moves through it. */
export interface SectionState {
  inf: Record<string, number>;          // influence by car key, 0 to 100
  scrut: number;                        // guard attention, 0 to 100
  flow: number;                         // goods moved through it this month
  held?: string;                        // the car that holds it, if one does
  since?: number;                       // day it changed hands
}

export type ScrewTrait = 'straight' | 'bent' | 'sadistic' | 'lazy' | 'green' | 'oldhand';
/** A guard. Not a full Person, so a century stays cheap. */
export interface Screw {
  id: number;
  name: string;
  trait: ScrewTrait;
  post: string;                         // the section he walks
  price: number;                        // what he costs in 1920 dollars a month
  grudge: number;                       // against the player, 0 to 100
  owner?: string;                       // the car that pays him
  turned?: boolean;
}

/** What a man inside carries that is not his sentence: what he is owed, what he owes, what he has hidden. */
export interface InsideMe {
  told?: Record<string, number>;        // the day each storyline last began, so that none comes straight back
  fear: number;                         // what they expect from you, 0 to 100
  scrut: number;                        // how closely the guards watch you, 0 to 100
  stash: Record<string, number>;        // contraband by good
  owes: { to: string; amt: number; day: number }[];   // debts you carry, to a car key
  owed: { from: number; amt: number; day: number }[]; // debts men carry to you
  at?: string;                          // the section you are standing in
  log: Record<string, { n: number; d: number }>;      // earned-juice acts, recent counts by kind
  hole?: number;                        // day you are out of the Hole
  threats?: Threat[];                   // what has been promised you, and when
  came?: Record<number, number>;        // who has come out into the yard for you, and the day: he lets it lie for a while
  hurtUntil?: number;                   // day you are out of the infirmary
  warned?: number;                      // day of the newest warning, for Rounds to stop on
  record?: number;                      // fights and contraband on your record, for the board
  threads?: ThreadRun[];                // storylines under way, each waiting on an answer
  card?: number;                        // day a storyline last asked something of you
  riotActs?: string[];                  // what you did while it burned, answered for afterwards
  schemes?: SchemeRun[];                // plans in hand, staged
  pipe?: { good: string; until: number; via: string };   // a standing supply line
  warnedOff?: boolean;                  // you have put the word about, and it is working
  news?: string[];                      // what the block has told you lately, newest last
}

/** A storyline inside: where it stands, and by when it will be answered for you. */
export interface ThreadRun { key: string; who?: number; stage: number; due: number; since: number; note?: string }

/** A plan the player has under way: which, against whom, how far on, and when the next step can be taken. */
export interface SchemeRun { key: string; who?: number; stage: number; ready: number; since: number; note?: string }

/** A promise of harm: word reaches a man a few days before it is kept. */
export interface Threat { by: number; kind: 'shank' | 'beat'; due: number; sec?: string; why: string }

export interface LawState {
  outrage: number;                       // the public's patience, 0 to 100
  reformUntil?: number;                  // a reform administration is in
  fedFocus?: number;                     // day the federal government took organised crime seriously
  suspicion: Record<number, Record<number, number>>;   // outfit -> person -> how much they are suspected
  tests: { id: number; outfit: number; by: number; suspects: { id: number; story: string }[]; day: number; due: number; done?: boolean; result?: string }[];
  scandals: { day: number; text: string; seat?: number }[];
}

// ---------------------------------------------------------------- the rounds (an auto mode for the days inside)

export type RoundsFocus = 'quiet' | 'standing' | 'earn' | 'safe' | 'balanced';
export type RoundsTreat = 'threaten' | 'protect' | 'aloof' | 'neutral' | 'fawn' | 'leave';
export interface RoundsEntry { d: number; a?: string; p?: { id: number; k: string }; stop?: string; /** his juice at the end of it */ j?: number }
export interface RoundsState {
  on: boolean;
  warnSeen?: number;
  cardSeen?: number;
  holeSeen?: number;
  lockSeen?: number;
  riotSeen?: number;
  focus: RoundsFocus;
  /** What the player chose for a man; anybody not here gets the default for how the player stands with him. */
  treat: Record<number, { t: RoundsTreat; pri: 1 | 2 | 3 }>;
  /** The last day the rounds dealt with a man. */
  last: Record<number, number>;
  log: RoundsEntry[];
  /** Why the clock was stopped; cleared when the player starts it again. */
  halt?: string;
  health?: number;
  paroleSeen?: number;
}

// ---------------------------------------------------------------- the offices (office/)

export interface Office {
  who: number;              // the man these numbers belong to
  trust: number;            // -60 to 60: what the player's dealings with him have added up to
  need: number;             // 0 to 100: how long he has gone without being looked after
  want?: { k: string; since: number; due: number; arg?: number; told?: boolean };   // told: he sent a letter about it, and did not only say so on the page
  gain?: number;            // what he was worth to the player's outfit last month
  lines?: string[];         // and in what
  had?: number;             // and since he came on side
  loan?: { left: number; per: number };   // the pension fund's money
}
/** What a man inside wants from the player, and what has been done for him this stretch (yard/). */
export interface YardMan {
  stint: number;            // the day this stretch began
  need: number;             // 0 to 100: how long he has gone without being looked after
  want?: { k: string; since: number; due: number; told?: boolean; v?: number };   // v: which of the ways he has put it
  gone?: Record<string, number>;   // the day each thing may be asked for, or done, again
  seen?: number;            // the last day the player went to see him
}
export interface YardState { outfit?: number; d: Record<number, YardMan>; asked?: number; log: { day: number; text: string }[] }
export interface OfficeState {
  outfit?: number;          // the outfit the player was in when these were written
  d: Record<number, Office>;
  blow?: number;            // the last day one of them was turned on the player
  asked?: number;           // the last day one of them came to the player
  log: { day: number; text: string; seat?: number }[];
}

// ---------------------------------------------------------------- the Department (force/)

/** The three sides of the Department: the ones who live off the envelope, the ones who live off the newspapers, and the ones who live off their pay. */
export type ForceSide = 'friday' | 'front' | 'school';
/** What a captain will not have on his ground: bodies, heroin, noise, a hand laid on a policeman, or a season with no arrest in it. */
export type ForceRule = 'blood' | 'dope' | 'noise' | 'badge' | 'season';
/** Terms between a captain and the player's outfit. They are with the man, and go when he goes. */
export interface ForceDeal {
  outfit: number; since: number;
  pay: number;              // a month; 0 for a man who takes nothing
  trust: number;            // 0 to 100
  rules: ForceRule[];
  strikes: number;          // at three it is over
  broke?: Partial<Record<ForceRule, number>>;   // the last day each rule was broken
  gave?: number;            // the last day he was brought a man
  men?: number;             // how many he has been brought
}
/** One precinct house, as its captain stands today. */
export interface Precinct {
  who: number;              // the captain these numbers belong to
  need: number;             // 0 to 100: how badly he wants something to show downtown
  last?: number;            // the last day his men kicked a door in
  deal?: ForceDeal;
  beat?: number; sarge?: number;                          // the patrolman and the sergeant the player knows by name
  aim?: { at: number; by?: number; until: number; known?: boolean };   // somebody has pointed him at an outfit
  shy?: number;             // his men go round the player's doors until this day
  gave?: number;            // the last day the player brought him a man
  ring?: number;            // the man on the beat has promised a word before the wagons, until this day
  blind?: { for: number; until: number };                 // a night he has agreed not to see
  asked?: number;           // the last day he came to the player for something
  met?: boolean;            // he has sent his compliments
  scared?: boolean;         // he was hurt once, and took it as advice
  fed?: { who: number; by: number; day: number; known?: boolean };   // a man of the player's who was handed to him, and by whom
}
/** A man who wants the commissioner's chair, and what has been put behind him: by outfit, in dollars. */
export interface ForceRunner { id: number; side: ForceSide; push: number; from: Record<number, number> }
export interface ForceRace { since: number; due: number; acting?: number; men: ForceRunner[]; mine?: number; both?: boolean; turns: number; seen?: number }
/** A policeman is dead, and every house in the city is paying for it until somebody answers. */
export interface ForceHunt {
  id: number; since: number; hood: number; dead?: number; name: string; what: string;
  by?: number;              // the man who did it
  outfit: number | null;    // whose man he is
  eyes: Record<number, number>;   // how hard they are looking at each outfit, 0 to 100
  raids: number; turns: number;
  known?: boolean;          // the player knows who did it
  away?: boolean;           // the man is out of town
  hush?: number;            // the player has made it harder to follow until this day
  dirty?: boolean;          // the dead man had his hand out
  kids?: number;            // whom he left
  took?: string[];          // what the player has tried already
  asked?: number;           // the outfit that has come to the player about it
  ended?: number; how?: 'given' | 'found' | 'stand_in' | 'dirt' | 'cold' | 'named' | 'dead' | 'worn'; to?: number;
}
export interface ForceState {
  pre: Record<number, Precinct>;
  race?: ForceRace; hunt?: ForceHunt; past?: ForceHunt[];
  /** The wall: policemen killed, and who did it if anybody was ever told. */
  dead: { day: number; name: string; rank: string; hood: number; outfit?: number | null; by?: number; how?: string }[];
  /** What the Department holds against each outfit for the men it has lost to it, 0 to 100. */
  sore: Record<number, number>;
  log: { day: number; text: string; seat?: number }[];
  breath?: number;          // the last day they did the player's outfit harm
  whisper?: number;         // how much the player's own table wonders about his luck with the police
  deed?: number;            // the last deed looked at
  chair?: number;           // the commissioner the city has got used to
  careful?: number;         // the captains are looking in their own drawers until this day
  /** How the last man left a desk, until the new one has been told. */
  gone?: Record<number, { how: 'papers' | 'tale' | 'moved' | 'race'; by?: number; day: number; from?: number }>;
  /** Policemen the player put in the newspapers. They have time on their hands. */
  ruined?: { who: number; day: number; was: number; back?: boolean }[];
}
