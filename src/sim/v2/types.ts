// The state of the second edition, kept in one place on the World (`w.v2`). Plain JSON, like everything else in a save.
// Each part of v2 owns one branch of it, and new fields are optional so that an older v2 save still opens.
import type { BailV2 } from './bail/types';
import type { CoverV2 } from './cover/types';
import type { SlipsV2 } from './slips/types';
import type { BooksV2 } from './books/types';
import type { PracticeV2 } from './practice/types';
import type { FirmV2 } from './firm/types';
import type { LivesV2 } from './lives/types';
import type { PurseV2 } from './owed/types';
import type { FiddleV2 } from './fiddle/types';
import type { DinnerV2 } from './dinner/types';
import type { JoiningV2 } from './joining/types';
import type { TapeV2 } from './tape/types';
import type { RoadV2 } from './road/road';
import type { VigilV2 } from './vigils/types';
import type { BigDayV2 } from './bigday/types';
import type { HonestV2 } from './honest/types';
import type { HomesV2 } from './homes/types';
import type { OwnV2 } from './own/types';
import type { AnnexV2 } from './annex/types';
import type { CourtV2 } from './court/types';
import type { ScenesV2 } from './scenes/types';
import type { StoryV2 } from './story/types';
import type { AimKey } from './data/aims';
import type { Way } from './data/block';
import type { DeskKey } from './data/desks';
import type { KindKey } from './data/kinds';
import type { FriendTag } from './data/friends';
import type { CommunityKey, IssueKey } from './data/tables';
import type { Whose } from './data/whose';

export type Tier = 1 | 2 | 3 | 4;

/** What v2 knows about an outfit beyond what the base game keeps. */
export interface Org {
  id: number; tier: Tier; kind: KindKey;
  /** 0 all Street, 100 all Office. */
  lean: number;
  /** Street cred: how many people know the name, and what they believe about it. 0 to 100 each. */
  presence: number; word: number;
  /** What the law has heard, counted apart: from jobs, and from the places it holds. 0 to 100 each. */
  noise: { jobs: number; rackets: number };
  /** The four early choices that set a new outfit's lean. */
  habits?: Record<string, number>;
  /** The player named it, so nothing renames it. */
  named?: boolean;
  /** What the street calls it while it learns the name the player chose. */
  alias?: { name: string; until: number };
  hood: number;
  policy: PolicyKey;
  code: 'never' | 'answer' | 'any';
  low?: number; high?: number;           // months below its tier, or fit for the next
  hot?: number;                          // a winning streak (above 0) or a losing one (below)
  outcast?: CommunityKey;                // defied its table and lost its chair there
  home?: number;                         // the place it calls its own
  fresh?: boolean;                       // made by the base game, and not looked at yet
}
export type PolicyKey = 'us' | 'tell' | 'open';

/** What a gang has agreed with the outfit it answers to, or pays. */
export interface Deal {
  id: number; gang: number; to: number;
  /** The one they deal with. Undefined: they deal with the underboss. */
  capo?: number;
  depth: 'paying' | 'record' | 'close';
  cut: number; war: boolean; forbid?: string;
  since: number;
  /** 0: ready to walk. 100: would die for you. */
  leash: number;
  insult?: number;                       // the day it was handed from one capo to another
}

export interface Friend { id: number; want: FriendTag; fear: FriendTag; secret: FriendTag; known: ('want' | 'fear' | 'secret')[]; slip?: { step: 0 | 1 | 2; since: number }; met?: boolean; eased?: number }
export interface SmallGame {
  friends: Friend[];
  /** The next night with something in it, and the one that is open now. */
  next: number; night?: Night; nights: number;
  /** Lines the player can look back on. */
  story: { d: number; t: string }[];
  orders: Record<string, boolean>;
  held?: number;                         // money he keeps for the others
  rent?: { due: number; owed: number };
  words?: string[];                      // words of the new language he knows (off the boat)
  parole?: { until: number; missed: number; seen?: number };
  hunted?: { by: number; due: number };
  cop?: number;                          // the beat cop
  copLike: number;                       // -100 to 100
  nerve: number;
  kids?: number;                         // the crew across the street
  class1920: number[];
  collector?: Collector;
  near?: { collector?: { who: number; from: number; truth: string }; stranger?: { who: number; kind: string; why: string } }; // on the street, and hasn't spoken to him yet
  crate?: Crate;
  chances: number;                       // second chances left in the first years
  trouble?: number;                      // the day of the last trouble: they come one at a time
  hot: number;
  block?: Record<string, number>;        // people of the block, and how well he knows them
  quiet?: number;                        // he asked for fewer nights, until this day
  tin?: { name: string; what: string; since: number; made: number };
  second?: number;
  invited?: { from: number; stage: number; since: number };
  gang?: { place?: boolean; stranger?: boolean; name?: boolean; night?: boolean };
  leader?: number;                       // he is in somebody else's crew, and this is whose
  asked?: number; refused?: number;
  mates?: number[];                       // men who did time with him
  asking?: { to: number; day: number };   // a family he has asked for work
}
export interface Collector { who: number; from: number; sum: number; day: number; months: number; how?: string; done?: number }
export interface Crate { owner: number; what: string; found: number; stage: number; done?: string }

export interface Lead { place: string; prize: string; way: string; tip: string; risk: number; pay: number; hood?: number; who?: number }
export interface Night {
  day: number; hour: number; stage: 'dusk' | 'who' | 'beat' | 'split' | 'morning';
  leads: Lead[]; pick?: number; crew: number[];
  beats: { snag: string; man?: number; who?: number }[]; at: number;
  take: number; trouble: number; log: string[]; bold: number; hurt?: number; pinched?: number; out?: boolean;
  gang?: boolean; end?: string; split?: string; find?: { id?: number; by?: number; whose: Whose; hood: number };
}

export interface Office {
  pencil?: number; pencilHow?: 'vote' | 'named'; pencilSince?: number;
  /** Who is upstairs, and at which desk. */
  up: Record<number, { since: number; desk?: DeskKey; capo?: number; against?: boolean }>;
  /** The consigliere's book: favours that can be spent. */
  book: number;
  vote?: { day: number; names: number[]; back?: number };
  schemes: Scheme[];
  matters: Matter[];
  audit?: number;
  /** Big plays that came off, and the day. */
  plays?: Record<string, number>;
  run?: Partial<Record<DeskKey, { until: number; since: number }>>;
  /** Quiet weapons used lately, and on whom. */
  used?: { k: string; on: number; day: number }[];
  idea?: { desk: DeskKey; good: boolean; day: number };
  counts: Record<string, number>;
}
export interface Scheme { key: string; hood: number; racket: string; until: number; since: number; by?: number; gain: number; made: number }
export interface Matter { id: number; desk: DeskKey; key: string; who: number; due: number; since: number }

export type TaskKey = 'hit' | 'hold' | 'guard' | 'hunt' | 'earn';
export interface Board {
  war: number; aim?: { kind: 'street' | 'man' | 'debt' | 'end'; target: number; done?: boolean };
  /** What we have found out about one of them, or about a place: 1 seen, 2 his habits, 3 where he will be. */
  seen: Record<number, number>;
  exposed: { who: number; until: number; why: string }[];
  tasks: Record<number, { k: TaskKey; target?: number }>;
  guards: { of: number; from: number; since: number }[];
  offered?: { from: number; of: number; day: number };
  round: number; next: number; log: { d: number; t: string; tone?: string }[];
  orders: { key: string; t: number }[];
  nerve: Record<number, number>;         // our own men, when they are near breaking
  stake: Record<number, number>;         // who wants the war (above 0) or the peace
  hired?: { ours?: number; theirs?: number };
  /** How many of our books they have had in this war. */
  lists?: number;
  bait?: boolean; host?: number; watched: number;
  pace: 'all' | 'big' | 'none';
  weeks?: { ours: number; theirs: number };
}
/** A capo's own war with another capo, or a gang's with a gang, short of a war between outfits. */
export interface Feud {
  id: number; a: number; b: number; ao: number; bo: number; kind: 'street' | 'office' | 'proxy';
  since: number; round: number; next: number; score: number; patience: number; over: string;
  log: { d: number; t: string }[]; done?: { d: number; how: string }; deal?: number; helped?: number; traced?: number; push?: string; struck?: number;
}
export interface Killing { by: number; dead: number; from: number; to: number; day: number; due: number; answer?: string }

export interface TableCall { id: number; who: CommunityKey; issue: IssueKey; by: number; against?: number; /** The words that it was called in. */ ask?: string; day: number; votes?: Record<number, number>; said?: string; visited: number[]; lean: number }

export interface LawV2 {
  /** Outfits under an umbrella: who holds it over them, and what it costs. */
  /** `calls` is what the paper says it's good for in a year, and `left` what is left of it. */
  umbrellas: { gang: number; from: number; since: number; price: number; calls?: number; left?: number; turn?: number; both?: boolean }[];
  informant?: { handler: number; since: number; given: number; trust: number; signs: number; lies: number; ask?: { day: number; grade: number }; names: number[] };
  file: { d: number; t: string }[];
  quiet?: QuietJob; quietDone: { d: number; what: string; label?: string; take: number; claimed?: boolean; blamed?: number }[];
  scalps: number[];
}
export interface QuietJob { what: string; hood: number; crew: number[]; take: number; stage: 'plan' | 'sale' | 'silence'; since: number; next: number; prep: number; trouble: number; way?: string; log: string[]; from?: number; step?: number; who?: number; ready?: boolean }

export interface HundredDays { since: number; until: number; dad: number; who: number; signs: number; seen: number[]; done?: boolean; lost: number; how: 'dead' | 'down' | 'gone'; stage: number; next: number; weight: number; dadTier: Tier; friend?: boolean }

/** Where a job on the board came from, and who it takes from. One for each, made with it (heard.ts). */
export interface Face {
  whose: Whose; by?: number; want?: string; told?: number;
  loser?: number; firm?: string;
  /** What will happen on the night, in order, and how many of those he has already seen coming. */
  scenes: string[]; seen: number; known?: boolean;
  /** Who is in each of them, by scene (see casting.ts), and which of those have been warned. */
  cast?: Record<string, number>; wary?: string[];
  /** What he has told the people whose ground it is. */
  tell?: Tell;
  /** One of the few asked for this by name, and whether something was wrong with it. */
  asked?: { by: number; rotten?: boolean };
  /** It was given him by somebody who wants a question to go his way (see town/). */
  q?: { id: number; side: 1 | -1 };
  /** Work that came to him because he is known for a trade, and a promise that this job would keep. */
  hire?: { k: TradeKey; need?: number; for?: number; o?: number; against?: number; war?: number }; pr?: number;
}
/** A small thing somebody has heard about: a night's work, with no plan and no file. */
export interface Find { id: number; lead: Lead; hood: number; by?: number; whose: Whose; since: number; until: number }
/** Goods in a cellar. The job they came from is still open until they are sold. */
export interface Haul { id: number; job: number; label: string; what: string; worth: number; hot: number; since: number; hood: number; firm?: string; tip?: boolean; /** Promised to the people whose ground it was. */ owe?: { to: number; part: number } }
export type BuyerKind = 'quick' | 'patient' | 'talker' | 'choosy';
export interface Buyer { who: number; kind: BuyerKind; since: number; bought: number }
/** Something from a job that isn't finished with him. */
export interface Loose { id: number; kind: 'face' | 'spender' | 'unpaid' | 'insurer' | 'friends' | 'car' | 'known' | 'room' | 'style'; who: number; label: string; day: number; next: number; step: number; take: number; hood: number; firm?: string; haul?: number; /** The job it came from (`Case.job`). */ job?: number }
/** A job that somebody is still looking into: the police, a crew that lost by it, or both. */
export interface Case { job: number; label: string; hood: number; day: number; take: number; /** Who was there with him. */ crew: number[]; /** The detective, and how much he still cares, 0 to 100. */ man?: number; hot: number; /** What it put on the crew's name with the police, and what they have that will stand up. */ noise: number; got: string[]; hunt?: Hunt; log: { d: number; t: string }[] }
export type Tell = 'nothing' | 'share' | 'lie' | 'small';
/** A crew looking for whoever did it. `list` is by outfit; the player's own is on it only when they have a reason. */
export interface Hunt { of: number; man: number; due: number; told: Tell; list: Record<number, number>; heard?: number; did: string[]; again?: number }
/** What really happened, for as long as somebody who was there is alive. */
export interface Truth { id: number; label: string; of: number; blamed?: number; who: number[]; day: number; take: number }
/** Somebody has robbed the player's own street. */
export interface Robbed { id: number; by: number; hood: number; take: number; what: number; day: number; due: number; names: { org: number; n: number; clues: string[] }[] }
/** The five kinds of night, by what is being done. */
export type NightKind = 'in' | 'road' | 'lean' | 'hold' | 'talk';
export interface Outing {
  job: number; day: number; stage: 'who' | 'scene' | 'thing' | 'turn' | 'man' | 'more' | 'goods' | 'split' | 'morning';
  way: string; crew: number[]; care: string[]; cut: 'even' | 'big' | 'small'; story?: string; extra?: { i: number; who?: number }; hour: number; noise: number; at: number;
  log: string[]; marks: string[]; man?: { who: number; key: string }; end?: string; tip: boolean; short: boolean; buyer?: number;
  /** The thing itself, being played: which kind, where it has got to, how many steps in, and what there was to learn from. */
  play?: { k: NightKind; s: unknown; n: number; met: string[]; /** Nothing else interrupts before this many things are done. */ cut?: number };
}
/** Somebody whose opinion is worth having, and what he thinks of the work. */
export interface Rate { who: number; n: number; line: NightKind; why: string; d: number }
export interface WorkV2 {
  faces: Record<number, Face>; finds: Find[]; hauls: Haul[]; buyers: Buyer[]; loose: Loose[];
  /** How well he knows each neighbourhood, 0 to 100, and where he has gone to look. */
  know: Record<number, number>; looking: { hood: number; due: number }[];
  /** What became of the leads he left alone. */
  gone: { d: number; t: string }[];
  /** Big things that nobody knows he did: eighteen months of silence and they are his for good. */
  secret: { label: string; take: number; since: number; job: number }[];
  outing?: Outing; out?: number;
  cases?: Case[]; truths?: Truth[]; robbed?: Robbed; /** The detective who gets his jobs. */ tec?: number; /** Everybody is staying in, until this day. */ low?: number; /** The last few jobs, by the way they were done. */ ways?: string[];
  /** What each man has learned: how far he has got with each kind of night, 0 to 100, and what he knows by name. */
  craft?: Record<number, Partial<Record<NightKind, number>>>; lore?: Record<number, string[]>;
  /** The few who rate the work, what they call the crew, and the month in which one of them last asked for something. */
  rates?: Rate[]; called?: string; asked?: number; poached?: number; era?: number;
}
/** His job in the daytime (day/post.ts). `trust` is what the boss there thinks of him, `inside` how much he has seen, both 0 to 100. */
export interface PostV2 { key: string; name: string; hood: number; since: number; boss: number; mates: number[]; trust: number; inside: number; stage: number; up?: number; made: number; missed: number; sworn: number[]; /** The job that robs the place, once he has decided to. */ robbed?: number }
/** Something that is going on by day, and who it's about (day/block.ts). */
export interface GoingV2 { id: number; key: string; who: number; b?: number; since: number; until: number; hood: number }
/** What he wants for himself, how far he has got, and who has found out (day/aim.ts). */
export interface AimV2 { key: AimKey; since: number; step: number; who?: number; was?: number; paid?: number; ship?: number; clear?: number; told?: boolean; known?: number }
export interface DayV2 {
  post?: PostV2; openings: { key: string; name: string; hood: number }[]; openAt: number; barred: Record<string, number>;
  goings: GoingV2[]; later: { key: string; who: number; day: number; hood: number }[]; had: Record<string, number>;
  /** What each home neighbourhood thinks of him, -100 to 100, and how he has chosen to run it. */
  good: Record<number, number>; way: Record<number, Way>;
  standing: { rent: boolean; parole: boolean; cop: boolean };
  /** Something from work, for the next night of that kind. */
  lent?: { key: string; night: NightKind; until: number };
  /** His men who have a pay slip from it. */
  books: number[]; aim?: AimV2; dones: AimKey[]; log: { d: number; t: string }[];
}
export interface V2 {
  day?: DayV2;
  work?: WorkV2;
  ver: 1;
  orgs: Record<number, Org>;
  deals: Deal[];
  temp: Record<number, number>;
  cycle: { phase: 'filling' | 'spark' | 'blood' | 'peace'; since: number; dead: number; peak: number; past: { from: number; to: number; dead: number }[] };
  small?: SmallGame;
  offices: Record<number, Office>;
  boards: Board[];
  feuds: Feud[];
  killings: Killing[]; seenDeeds?: number;
  calls: TableCall[]; rulings: { d: number; t: string; who: CommunityKey }[];
  law: LawV2;
  /** Cases that are coming up, the one that is being heard, and what each prosecutor has learnt (court/). */
  court?: CourtV2;
  /** Set pieces: the stories that are going on, and when each was told (scenes/). */
  scenes?: ScenesV2;
  /** Whom the story is about, and what it has asked and not yet answered (story/). */
  story?: StoryV2;
  /** The office over the umbrella shop, once it has noticed him (annex/). */
  bail?: BailV2; cover?: CoverV2; slips?: SlipsV2;
  annex?: AnnexV2; honest?: HonestV2; own?: OwnV2; homes?: HomesV2; books?: BooksV2; practice?: PracticeV2; lives?: LivesV2; bigday?: BigDayV2; tape?: TapeV2; fiddle?: FiddleV2; firm?: FirmV2; purse?: PurseV2; dinner?: DinnerV2; vigil?: VigilV2; joining?: JoiningV2;
  /** The expressway, once somebody has seen the line for it (road/). */
  road?: RoadV2;
  days?: HundredDays;
  owed?: { told: number[]; met: number[]; deeds: number };
  /** Who the player was last week, to know when somebody else has taken over. */
  was?: { id: number; outfit: number | null; rank: string; tier?: Tier };
  /** Who handles what: asked first, told afterwards, or left to get on with it. */
  runs?: { mode: Partial<Record<string, 'ask' | 'after' | 'handle'>>; seen: number; /** What he has been shown on the month's page, without its names and sums. */ told?: string[] };
  /** What the bosses and captains make of each other (chairs/). */
  city?: CityV2;
  /** What the city is arguing about, and what has been promised over it (town/). */
  town?: TownV2;
  /** Where he stands: men he sends, the man above him, the line he holds, and the day he loses it all (high/). */
  high?: HighV2;
  taught: Record<string, number>;
  /** The day a kind of plain letter last came, for the ones that need a rest in between (`rested`). */
  rests?: Record<string, number>;
  /** Captains who have offered men for his door, over which war, and what he said. */
  doors?: Record<number, { d: number; war: number; how: 'yes' | 'mix' | 'no' }>;
  /** Letters v2 holds back so that no two big things open at once. */
  big?: number;
  start: string;
  /** Men brought in with their gang, and until when they wait for a vote and a chair. */
  newmen?: { outfit: number; by?: number; men: number[]; since: number; until: number; name: string }[];
  tried?: Record<number, number>;        // gangs courted, and the day each can be asked again
  /** Streets two outfits have agreed to leave alone. */
  buffers?: { hood: number; a: number; b: number; until: number }[];
  /** Whoever the families would rather gave the police their arrest. */
  scapegoat?: { outfit: number; day: number };
  standup?: Record<number, number>;      // stand-up guys: the day each came down
}

// ------------------------------------------------------------------ the view from the chair (chairs/)

/** What a man thinks, a line at a time. Each can be found out by itself. */
export type RowKey = 'fears' | 'rising' | 'needs' | 'calls' | 'gains' | 'you' | 'next';
export type LineKey = 'hold' | 'court' | 'bleed' | 'swallow' | 'deny' | 'repay' | 'quiet' | 'grow';
export interface Line { k: LineKey; o?: number; seat?: number; since: number }
/** A boss's own idea of the city. It can be wrong, and he can be told things. */
export interface Reckoning {
  of: number; d: number; line: Line;
  rows: Partial<Record<RowKey, { o?: number; t: string }>>;
  /** What he has been told, by outfit: 1.4 is a good deal stronger than they are, 0.7 a good deal weaker. */
  told: Record<number, { x: number; until: number }>;
  /** Outfits that he has been told not to trust. */
  sour: Record<number, number>;
}
export type PactKind = 'leave' | 'share' | 'stand' | 'lend';
/** An understanding between two outfits. */
export interface Pact {
  id: number; k: PactKind; a: number; b: number; against?: number; hood?: number; seat?: number; sum?: number;
  since: number; until: number; secret: boolean; voucher?: number;
  /** Outfits that have found out, when it is a secret. */
  out: number[]; over?: { d: number; how: 'kept' | 'broken' | 'ended'; by?: number };
}
/** A war that somebody joined: `war` is his own, `main` the one he came into, `with` the side he came for. */
export interface Beside { war: number; main: number; o: number; with: number }
export type PolicyKind = 'chair' | 'own' | 'safe' | 'son' | 'dead' | 'street';
export interface Captain { of: number; k: PolicyKind; who?: number; hood?: number; since: number }
/** Two captains on a border who leave each other alone, and have not told anybody. */
export interface Border { id: number; a: number; b: number; hood: number; since: number }
export type ErrandKind = 'offer' | 'warn' | 'last' | 'call';
export interface Errand {
  id: number; k: ErrandKind; from: number; to: number; fo: number; ao: number; day: number; due: number; pay: number;
  pact?: { k: PactKind; against?: number; hood?: number; sum?: number }; about?: number;
  read?: boolean; torn?: boolean; bent?: 'sweet' | 'sour'; sold: number[]; lose?: { who: number; pay: number };
}
export interface CityV2 {
  heads: Record<number, Reckoning>; caps: Record<number, Captain>; pacts: Pact[]; borders: Border[]; beside: Beside[]; errands: Errand[];
  /** Strength at each quarter's end, the last two years of it, by outfit. */
  sizes: Record<number, number[]>;
  /** What the player has found out, as it was on the day: by person. */
  known: Record<number, Partial<Record<RowKey | 'own', { d: number; t: string; how: string }>>>;
  /** Pacts and quiet deals that the player knows of. */
  seen: number[];
  wars: number[]; slow: Record<number, number[]>;
  broke: Record<number, number[]>;
  log: { d: number; o: number; who?: number; t: string; why: string; open: boolean }[];
  carried: number; lost: number; next: number;
  /** How the last envelope went, by who sent it. */
  runs?: Record<number, { d: number; how: 'got' | 'late' | 'torn' | 'no' }>;
}

// ------------------------------------------------------------------ what the city is arguing about (town/)

export type QuestionKey = 'street' | 'ward' | 'captain' | 'strike' | 'parish' | 'block' | 'election' | 'narcotics' | 'bid' | 'da' | 'peace' | 'bars';
/** Somebody with a say in it. `n` is how he leans, -100 to 100, and `w` is what his word is worth. */
export interface Side { who: number; o?: number; n: number; w: number; why: string; /** He has given his word. */ got?: 1 | -1; /** To both sides. */ two?: boolean; /** The player knows that. */ caught?: boolean; hidden?: boolean; tried?: number }
/** Something open, with a day on it. All of it added up is above nothing for yes. */
export interface Question { id: number; k: QuestionKey; hood?: number; seat?: number; a?: number; b?: number; n?: number; m?: number; war?: number; ev?: number; venue?: number; since: number; due: number; pull: number; put?: number; ps: Side[]; log: { d: number; t: string }[]; said?: 1 | -1; hand?: number }
export type PromiseKind = 'voice' | 'quiet' | 'job' | 'money' | 'one';
/** Somebody's word. `mine` is the player's; the others were given to him. */
export interface Pledge { id: number; who: number; mine: boolean; k: PromiseKind; q?: number; side?: 1 | -1; hood?: number; sum?: number; day: number; due: number; what: string; asked?: boolean; over?: { d: number; how: 'kept' | 'broken' | 'let' } }
export type TradeKey = 'peace' | 'word' | 'men' | 'guns' | 'find' | 'thing';
/** Somebody in the city needs something done by people who are known for it. `to` is the outfit that has it. */
export interface Need { id: number; k: TradeKey; who: number; o: number; against?: number; war?: number; hood: number; day: number; due: number; pay: number; to?: number; mine?: boolean; lost?: boolean }
export type TaleKey = 'took' | 'own' | 'coming' | 'crooks' | 'vanished' | 'kept' | 'broke' | 'peace' | 'spoiled' | 'mercy' | 'leaned' | 'lost' | 'hired' | 'back';
/** A story about somebody, and how far it has got. `of` is an outfit, or -1 for the player on his own. */
export interface Tale { id: number; k: TaleKey; of: number; who?: number; saw?: number; d: number; what: string; at: number[]; grew: number; quiet?: boolean; false?: boolean; from?: string }
export type OfficeWant = 'up' | 'rich' | 'clean' | 'rest';
export interface OfficeHead { of: number; want: OfficeWant; friend?: number; foe?: number; known?: boolean; did?: { d: number; t: string }; help?: number }
export interface TownV2 {
  questions: Question[]; done: { d: number; k: QuestionKey; t: string; yes: boolean; mine?: 1 | -1 }[]; promises: Pledge[];
  trades: Record<number, Partial<Record<TradeKey, number>>>; needs: Need[]; gone: { d: number; t: string }[];
  tales: Tale[]; heads: Record<number, OfficeHead>;
  /** How far in the door the player's outfit has got: 0 nobody, 1 talked about, 2 sent for, 3 brought along, 4 a chair. */
  door: number; carried: number; left?: number;
}

// ------------------------------------------------------------------ the top of the ladder, and the bottom of it (high/)

export type AskKind = 'hit' | 'money' | 'men' | 'still' | 'hear';
/** Something the man above him wants by a day. `loud` is what has spoiled it, `slow` that he said yes and didn't mean it. */
export interface AskV2 { k: AskKind; by: number; o?: number; m?: number; sum?: number; job?: number; since: number; due: number; slow?: boolean; loud?: boolean }
/** Who can name him over one job. `rungs` runs from the man they have up to the one he spoke to himself, and `at` is how far they have got. */
export interface Ladder { id: number; label: string; hood: number; rungs: number[]; at: number; next: number; held: number; fam?: boolean; law?: boolean; since: number; log: { d: number; t: string }[] }
export type FallWhy = 'lost' | 'broken' | 'walked' | 'door' | 'inside';
/** He had something and hasn't now. `hot` is how hard they look for him, `serve` the man he works for, `back` how much people talk of his coming back. */
export interface FallV2 { since: number; why: FallWhy; of: number; name: string; rank: string; tier: Tier; home: number; hot: number; by?: number; men: number[]; box: number; host?: number; serve?: number; served?: number; scene?: number; back: number; sold: number[]; helped: number[]; found?: number }
export interface HighV2 {
  /** Jobs that somebody else was sent on, and whoever carried the words. */
  sent: Record<number, { via?: number; day: number }>; ladders: Ladder[];
  ask?: AskV2; kept: number; broke: number; own: number[]; ownKnown?: boolean; ownJobs?: number;
  line?: Line & { was?: number; hits?: number; took?: number }; said: Record<number, { n: number; until: number }>;
  /** Who he was yesterday, to know when he has lost it. */
  was?: { id: number; outfit: number; name: string; rank: string; tier: Tier; men: number[]; inside?: number };
  fall?: FallV2; falls: { from: number; to: number; name: string; how: string }[]; seen: number[]; log: { d: number; t: string }[];
}
