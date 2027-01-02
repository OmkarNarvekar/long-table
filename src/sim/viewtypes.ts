// Shapes the simulation hands to the screens. Everything here has already been filtered through the fog.
import type { PlaceView } from './ground';
import type { ChronicleEntry, Decision, FeelingKey, Feelings, GripeKey, Rank, SkillKey } from './types';
import type { NamedRef } from './who';

/** Somebody a letter or a story is about, and a line on him: how old, what he does, whose he is, and who he runs with. */
export interface CastRow { ref: PersonRef; line: string }
/** A letter as the screen sees it: with the people it names, and who they are to the player. */
export type DecisionView = Decision & { who?: NamedRef[]; cast?: CastRow[] };
import type { FaceView } from './face';

export interface PersonRef {
  id: number; name: string; first: string; last: string; nick?: string; nickWhy?: string; sex: 'm' | 'f'; age: number; alive: boolean;
  house: string; houseId: number; rank: Rank; role: string; intel: number; died?: string; heritage: string;
  standing: number; portraitSeed: number; traits: string[]; kin?: string;
  /** The same with whose outfit it is: "associate of the DeMarco family, numbers runner". */
  post: string;
  /** Your sworn friend, or your named rival, wherever he appears. */
  tie?: 'friend' | 'rival';
  face?: FaceView;
}

/** One name in a ledger of the dead: who, when, and where and how he went. */
export interface DeadRow { ref: PersonRef; date: string; how: string; war?: string; side?: 'ours' | 'theirs' }

export interface MemoryView { id: number; line: string; kind: string; weight: number; w0: number; year: number; inherited: boolean; told: number; contrib: Partial<Record<FeelingKey, number>>; /** What it actually was, who did it, and how it reached him. */ help?: string }

export interface FeelingView { value: Feelings; base: Feelings; memories: MemoryView[]; word: Record<FeelingKey, string>; loyalty: number; hostility: 'none' | 'grudge' | 'rival' | 'nemesis'; hatred: number }

/** One story a man is in, as his file mentions it. */
/** One of the nine trades, as a man has it. */
export interface TradeView { role: string; name: string; label: string; level: number; word: string; use: string; from: string; practice: number; next?: number; skill: string }
export interface DossierStory { id: number; noun: string; name: string; line: string; heat: string; mine: boolean }
/** The scheme the player has running against this man. */
export interface DossierScheme { id: number; label: string; word: string; risk: string; ready: boolean }

export interface Dossier {
  ref: PersonRef;
  /** The work of yours he was at, and whether he would keep it to himself. */
  /** The man whose word he carries, or who carries his, where the player could know it (hands.ts). */
  hand?: { of?: PersonRef; by?: PersonRef };
  knows?: { n: number; list: string; tongue: 'holds' | 'might' | 'talks'; word: string };
  /** The stories (The Threads) he is in that you would know of. */
  stories?: DossierStory[];
  /** Where he stands, if the player has him inside the system (sim/placed). */
  placed?: { line: string; list: boolean };
  /** Your own scheme against him, if you have one running. */
  scheme?: DossierScheme;
  /** What there is between him and the player: how it stands, what he is after, what has been promised (talk/view.ts). */
  between?: BetweenView;
  /** The player's own page: every promise open either way, and his plots. */
  mine?: { words: WordRow[]; plots: PlotView[] };
  intel: number;
  intelSource?: string;
  skills?: Record<SkillKey, number>;
  /** The places he minds and what they run, as far as the player would know. `cap` and `take` say what his head for money allows. */
  runs?: { cap: number; take: number; line: string; places: { id: number; name: string; hood: string; hoodId: number; street: string; racket?: string; racketLabel?: string; tier: number; earned?: number; why?: string }[] };
  frozen?: string;
  /** One of the underboss's or the consigliere's picked men, and what that means. */
  picked?: string;
  /** Which of the named crews he is one of. */
  crewed?: string;
  /** What he has done behind other men's backs: what came out, or all of it when you know him through and through. */
  sly?: { year: number; line: string; out: boolean }[];
  /** How his life has gone: each step, and the reason the game really used. `year` 0 means the day was not written down; `known: false` means neither was. */
  career?: CareerRow[];
  /** What people say of a capo, an underboss or a consigliere, and what came of the last one to cross him. */
  seat?: import('./feared').SeatView & { powers?: string };
  skillWords?: Record<SkillKey, string>;
  /** What he is known for in a crew (a talker, muscle, a gun...), to anyone who knows him at all. */
  knownFor?: TradeView[];
  course?: string;
  traits: { key: string; label: string; desc: string; group: string; does: string; from: string }[];
  /** What changes a man, and how far along he is. The player's own page only. */
  ahead?: { cause: string; now: number; of: number; to: string[] }[];
  hiddenTraits: number;
  ambition?: string;
  fear?: string;
  rep: { honour: number; menace: number; generosity: number; cunning: number };
  towardYou?: FeelingView;      // their feelings toward the player
  youToward?: FeelingView;      // the player's feelings toward them
  grudges?: { who: PersonRef; level: string; hatred: number; line?: string; help?: string; quarrel?: string }[];
  bonds?: { who: PersonRef; affection: number; line?: string; quarrel?: string }[];
  /** Men he answers to, runs with or has under him, as the police would list them: known associates. */
  associates?: { who: PersonRef; rel: string }[];
  /** His sworn friends (at most five) and his named rivals (at most two): statuses, not feelings (ties.ts). */
  friends?: { who: PersonRef; line?: string }[];
  rivalry?: { who: PersonRef; line?: string }[];
  nemesis?: { who: PersonRef; since: number; origin: string };
  nemesisOf?: PersonRef[];
  secrets?: { kind: string; about?: PersonRef; year: number; severity: number }[];
  family: { rel: string; who: PersonRef }[];
  why?: { year: number; month: string; act: string; target?: PersonRef; score: number; why: string[] }[];
  favours: { id: number; direction: 'owes_you' | 'you_owe' | 'other'; what: string; size: string; year: number; status: string }[];
  actions: ActionView[];
  freeEvening?: string;         // why this person makes time for you: everything with them costs an hour less
  bio: string;
  likeness?: string;            // "He has his father's nose and his mother's eyes."
  health?: number; wealth?: number; kills?: number; outfit?: string; hood: string; address?: string;
  /** What he does for a living, or for the outfit he hangs about with, and what that is. */
  work?: { label: string; does: string };
  /** Everyone this man killed, newest first (his own page: the whole count and names; others: only what you know). */
  killed?: DeadRow[];
  /** Killings he was party to without pulling the trigger himself. */
  killedWith?: DeadRow[];
  chronicle: ChronicleView[];
}

// ---------------------------------------------------------------- between two people (talk/)

/** Something the player could do about what a man is after. */
export interface WayView { key: string; label: string; hint?: string; hours: number; cost: number; block?: string; subs?: import('./types').TalkMove[] }
/** What he is after, as far as the player knows. */
export interface WantView {
  known: boolean; what?: string; line?: string;
  /** 1 he would like it, 2 it is on his mind, 3 he will do something about it. */
  bad: number; badWord: string; since?: string;
  ways: WayView[];
  /** Whose it is to give, why they cannot today, and what it would take. */
  givers: { who: PersonRef; bar?: string; verdict: 'yes' | 'near' | 'no'; text: string }[];
  /** How far off it is from where the player stands (talk/roads.ts), and anything that would do it and is done somewhere else. */
  road?: { n: number; line: string }; how?: string;
  /** The daughter, the boy, the other man. */
  about?: PersonRef;
}
export interface WordRow { id: number; mine: boolean; who: PersonRef; line: string; until: string; soon: boolean; pay?: number; can?: boolean; /** It can be taken back, and what that would cost. */ back?: string }
export interface PlotAct { key: 'table' | 'go' | 'off'; label: string; hint: string; hours: number; off?: string }
/** A plot of the player's own, and the people in it. */
export interface PlotView {
  id: number; kind: string; title: string; target: PersonRef; line: string;
  /** A seat: how the room stands. */
  room?: { for: number; idle: number; against: number };
  heir?: PersonRef;
  pct: number; pctWord: string; ready?: number; readyWord?: string; risk: string;
  basis: string[];
  in: { who: PersonRef; brings: string }[];
  could: { who: PersonRef; verdict: 'yes' | 'near' | 'no' | 'unknown'; why: string; brings: string; risk: string; block?: string }[];
  knew: PersonRef[];
  acts: PlotAct[];
}
/** What there is between the player and one other person. */
export interface BetweenView {
  /** "He likes you, and is a little afraid of you." */
  stand: string; loyalty?: number;
  /** What he holds heaviest, for or against. */
  mem?: { text: string; bad: boolean };
  want?: WantView; words: WordRow[]; lastSat?: string;
  /** What is really wrong in his life, if the player has heard of it (troubles.ts). */
  trouble?: { title: string; line: string; can: number };
  /** Whose man he is, when the player could ask him today to come and work for him; `key` is the ask (talk/hire.ts). */
  hire?: { key: string; text: string };
  /** Why the two cannot sit down, wherever it is. */
  no?: string;
  places: number; asks: number;
  plot?: PlotView;
  /** The player's own plot against somebody else, that this one could be asked into. */
  join?: { id: number; against: PersonRef };
  inIt?: { id: number; against: PersonRef };
}
export interface SitPlace { key: string; label: string; hint: string; hours: number; cost: number; taste: number; tasteWord?: string; private: boolean; why?: string }
export interface TalkView {
  who: PersonRef; place: string; at: string; private: boolean; stand: string;
  lines: import('./types').TalkLine[]; offer: import('./types').TalkMove[];
  /** He has put something to the player and is waiting. */
  waiting: boolean; came: boolean;
  guard: number; guardWord: string; temper: number; temperWord: string; left: number;
  done: boolean; how?: 'well' | 'cool' | 'badly'; got: string[]; asks: number;
}
export interface AskView {
  who: PersonRef; key: string; sub?: string; label: string;
  notes: { n: number; text: string; /** For a hover helper. */ tip?: string }[]; hidden: number; total: number; known: boolean;
  sweets: { key: string; label: string; n: number; hint?: string; off?: boolean; req?: string }[];
  verdict: 'yes' | 'near' | 'no'; tip?: string; block?: string; what: string; hours: number;
}
/** A room full of people, and the player in it (see gather/). */
export interface RoomPerson { who: PersonRef; as: string; stand: string; want?: string; sore?: boolean; due?: boolean; been?: boolean; acts: import('./types').TalkMove[] }
export interface RoomView {
  kind: import('./types').RoomKind; title: string; at: string; left: number; mine: boolean; done: boolean; got: string[];
  me: PersonRef;
  spots: { key: string; label: string; here: boolean; line: string; people: RoomPerson[] }[];
  lines: { by: 'you' | 'him' | 'room'; who?: string; text: string }[];
  moves: import('./types').TalkMove[];
  /** Something is happening, and it is waiting for him. */
  beat?: { who?: PersonRef; other?: PersonRef; answers: import('./types').TalkMove[] };
  /** His own evening, before the doors open. */
  plan?: { chairs: number; asked: number; beside: PersonRef[]; pool: { who: PersonRef; as: string; asked: boolean; beside: boolean; minds: number; notes: { text: string; tone: 'good' | 'bad' | 'plain' }[] }[] };
}
/** Somebody the player ought to see, and why. */
export interface SeeRow { who: PersonRef; why: string; tone: 'word' | 'want' | 'sore' | 'long' | 'plot'; soon?: boolean }

/** One way of doing a thing: dinner or the cabaret, a quiet word or a dead canary. */
export interface ActionOpt { key: string; label: string; hint: string; enabled: boolean; reason?: string; odds?: string; oddsN?: number; stat?: string }
export interface ActionView { key: string; label: string; hint: string; enabled: boolean; reason?: string; group: 'kind' | 'hard' | 'scheme' | 'family' | 'home' | 'crew'; free?: boolean; opts?: ActionOpt[]; def?: string; hours?: number }

export interface ChronicleView extends ChronicleEntry { date: string; mine: boolean; who?: NamedRef[] }

/** One debt in the book. `who` is the other side as it stands today: the man himself, or whoever has his chair. */
export interface DebtView {
  id: number; who?: PersonRef; line: string; size: string; year: number;
  /** Yours to call in, or yours to pay, and not somebody else's of your house. */
  mine: boolean;
  /** The last year it is good in. */
  until?: number;
  /** What you could have for it today, in a line, and the action itself. */
  does?: string; act?: ActionView;
}
/** A trouble the player has heard about. */
export interface TroubleView { id: number; who: PersonRef; line: string; days: number; mine: boolean; act?: ActionView }

export interface HouseView {
  id: number; name: string; heritage: string; founded: number; motto?: string; telling: boolean; headId?: number;
  members: TreeNode[];
  feuds: { id: number; other: string; otherId: number; started: number; cause: string; deaths: number; heat: number; ended?: number; endReason?: string }[];
  grievances: { holder: PersonRef; subject: PersonRef; line: string; weight: number; year: number; inherited: boolean }[];
  owedTo: DebtView[]; owes: DebtView[];
  wealth: number;
}

export interface TreeNode { ref: PersonRef; father?: number; mother?: number; spouse?: number; born: number; died?: number; gen: number; player: boolean }

export interface BoardView {
  nodes: { ref: PersonRef; ring: number; group: string }[];
  edges: { a: number; b: number; kind: 'nemesis' | 'rival' | 'grudge' | 'bond' | 'debt' | 'kin' | 'feud'; weight: number; label?: string }[];
  centre: number;
}

export interface CityView {
  boroughs: { name: string; hoods: { id: number; name: string; heritage: string[]; outfits: string[]; wealth: number }[] }[];
  outfits: { id: number; name: string; boss?: PersonRef; heritage: string; members: number; turf: string[]; dissolved?: boolean }[];
  feuds: { a: string; b: string; aId: number; bId: number; started: number; deaths: number; heat: number }[];
  houses: CityHouse[];
}

/** A family of note. `heads` run an outfit, `tied` have men in one, `civilian` are everybody else (the people the shops, the parish and the precinct are made of). */
export interface CityHouse {
  id: number; name: string; members: number; head?: PersonRef; civilian: boolean; heritage: string;
  group: 'heads' | 'tied' | 'civilian';
  /** The outfits the family has living men in (the outfit it heads, first). */
  outfits: string[];
  /** The neighbourhoods its living people are based in. */
  hoods: number[];
  /** The shops it keeps. */
  shops: string[];
}

/** One neighbourhood, in full: the City screen's hub. */
export interface HoodHub {
  id: number; name: string; borough: string;
  law: {
    /** How far the precinct here is in the player's pocket. */
    cover: { value: number; word: string };
    /** Officials whose seat covers this ground, and whose pocket they are in. */
    seats: { id: number; inst: string; title: string; holder: PersonRef; take: 'yours' | 'theirs' | 'nobody'; by?: string; pay?: number }[];
    /** The patrolmen who walk the beat: all counted, a few named. */
    beat: { count: number; named: PersonRef[] };
  };
  /** Every outfit with a stake here: a place held, turf, or men based on the spot. */
  outfits: HubOutfit[];
  /** People based here who hold something against the player, as far as the player could know it. */
  opps: { ref: PersonRef; level: 'nemesis' | 'rival' | 'grudge'; line?: string }[];
  shops: HubShop[];
  /** Who lives where, for the model of the neighbourhood. */
  block: HoodBlock;
}
/** One front door that the player could put a name to. */
export interface BlockHome {
  key: string;
  /** "A flat at 41 Cask Street". */
  at: string; street: string;
  /** A room, a flat, a house, a big house. */
  grade: 0 | 1 | 2 | 3;
  /** Why he knows the door: his own, his family's, one of his outfit's, a friend's, a rival's, another outfit's man, the law, a shopkeeper, somebody he has a file on. */
  tone: 'you' | 'kin' | 'ours' | 'friend' | 'rival' | 'theirs' | 'law' | 'shop' | 'known';
  /** Whoever he knows behind it, the one whose door it is first, and how many more sleep there. */
  people: PersonRef[]; more: number;
  /** The colour and the name of the outfit the door belongs to, if it belongs to one. */
  pattern?: number; outfit?: string;
}
export interface HoodBlock {
  streets: string[];
  /** How many live here, in thousands. */
  pop: number;
  homes: BlockHome[];
  /** Doors he knows nothing about, and men of any outfit who live here. */
  others: number; men: number;
}
export interface HubOutfit {
  id: number; name: string; mine: boolean; pattern: number;
  /** Places this outfit holds here. */
  venues: number;
  /** Men of this outfit who live here: all of them counted, as many as the player could know named. */
  based: number;
  /** The boss, the underboss, the consigliere and the capos based here: always named. */
  leaders: PersonRef[];
  men: PersonRef[];
  hidden: number;
}
export interface HubShop {
  id: number; name: string; street: string; kindLabel: string; closed: boolean;
  proprietor?: PersonRef; family?: { id: number; name: string };
  /** The outfit it pays, if it pays one. */
  pays?: string; ours: boolean;
}

// ---------------------------------------------------------------- the paper on the right (paper/)

/** One item: a line to take in at a glance, and the story under it. */
export interface PaperItem {
  id: number;
  line: string;
  /** The line is a headline of its own, and not the first words of the story. */
  headed: boolean;
  text: string;
  /** At the head of the page only: as much of the story as is shown under the headline before it is pressed, and whether there is more. */
  brief?: string;
  cut?: boolean;
  when: string;
  /** 0 this week, 1 this month, 2 before that. */
  age: 0 | 1 | 2;
  /** Who it is about, to the player: "your cousin", "the underboss". */
  tag?: string;
  who?: NamedRef[];
  /** The rest of the same story, newest first. */
  more?: PaperItem[];
}
/** A part of the page. `also` counts what there was no room for. */
export interface PaperPart { key: string; title: string; tip: string; items: PaperItem[]; also?: string; none?: string }
/** The way to a page: what the link says, and where on the page it leads. Any tab or fold there that goes by one of the names in `at` opens. */
export interface PaperPage { key: string; label: string; at?: string[] }
/** Something that runs by itself, in a line. `terms` are the words in it that have a helper, by their names in the glossary, and `log` is what
 *  the way into its log says, if it keeps one. */
export interface PaperRun { key: string; label: string; tip: string; line: string; terms?: Record<string, string>; page?: PaperPage; log?: string }
export interface PaperRow { head: string; text: string }
export interface PaperView {
  lead?: PaperItem;
  parts: PaperPart[];
  runs: PaperRun[];
  /** One of them has stopped the clock. */
  stop?: { text: string; page?: PaperPage };
  /** How many things the player did himself this month. */
  did: number;
  /** The newest clipping that is close to him, by its number: how a small screen knows there is something new behind the button. */
  fresh: number;
  /** The last thing in his own house that makes a noise. */
  sound?: { id: number; play: import('./paper/kinds').Noise };
}
/** What is unfolded: more items, or the lines of a log. */
export interface PaperMore { items?: PaperItem[]; rows?: PaperRow[]; /** How many more there are, that are not shown here. */ left?: number }

/** How many people on a page are waiting on the player, for the number beside its name. */
export interface CallCount { n: number; soon: boolean; lines: { who: string; text: string; tie?: string }[] }

/** A live move on a place of his own outfit, as far as he has been told. `mark` is its sign on the map, and `corner` is set when the Corner page knows of it too. */
export interface ThreatView { op: number; hood: number; place: string; text: string; sure: boolean; mark: string; corner?: boolean }

export interface Summary {
  day: number; dateLong: string; speed: number; paused: boolean; seed: number;
  player?: PersonRef & { wealth: number; health: number; ap: number; apMax: number; delegate: import('./types').Delegation };
  houseName: string;
  pending: DecisionView[];
  chronCount: number;
  paper?: PaperView;
  version: number;
  gameOver: boolean;
  /** The book is closed: the hundred years are up, or the last of the house is dead. `shown` once the last chapter has been put in front of the player. */
  ending?: { kind: 'century' | 'house'; shown: boolean; year: number };
  fog: boolean;
  cheatsUsed: boolean;
  ironman: boolean;
  era?: { key: string; name: string; line: string };
  /** Away at the war: the dates, and where. */
  away?: { since: string; until: string; where?: string };
  path?: string; bookmark?: number;
  /** A sit-down is open. */
  talk?: boolean;
  /** He is at a wedding, a wake, or somebody's table. */
  room?: boolean;
  hour?: boolean;
  /** Who is waiting on him, at the Department, in the seats of power and at the Yard. */
  calls?: { law?: CallCount; seats?: CallCount; yard?: CallCount; rackets?: CallCount } & Record<string, CallCount | undefined>;
  /** Moves on his own outfit's places that he knows of and that aren't over, the nearest first (viewthreats.ts). */
  threats?: ThreatView[];
  /** Whatever an extension's own screens need on every frame (ext.ts). */
  ext?: unknown;
}

// ---------------------------------------------------------------- layer 2

export interface BizView { key: string; label: string; hint: string; enabled: boolean; reason?: string; target: number; hours?: number; hard?: boolean; art?: string; /** Whom it is done to, inside: a man, a guard, the place itself, himself. */ group?: string }

export interface VenueView {
  id: number; hood: number; hoodName: string; kind: string; kindLabel: string; name: string; street: string;
  owner?: number; ownerName?: string; pit?: PersonRef; manager?: PersonRef; racket?: string; racketLabel?: string; racketTold?: string; tier: number; front: boolean;
  heat: number; closed: boolean; earned?: number; mine: boolean; ours: boolean; actions: BizView[];
  /** What stands out about it just now: a man away, trade up, softened up. */
  notes?: string[];
  /** How it is run, when that is the player's to settle (see ground.ts). */
  run?: PlaceView;
}

export interface OutfitRow {
  id: number; name: string; kind: string; heritage: string; boss?: PersonRef; venues: number; members: number; strength: number;
  pattern: number; seat: boolean; mine: boolean; atWarWithYou: boolean; turf: string[]; founded: number; parent?: string; actions: BizView[];
}

export interface MapHood {
  id: number; name: string; borough: string; x: number; y: number; wealth: number; heritage: string[]; docks: boolean; night: boolean;
  heat: number; control: { outfit: number; share: number; level: string; pattern: number }[]; venues: number;
  sentiment?: { respect: number; fear: number; does: string[] };
  /** What the player can do here for his name with the street (hoodwork.ts). */
  deeds?: { key: string; label: string; hint: string; price: number; enabled: boolean; reason?: string }[];
  /** How well the player's outfit holds it, and so how much it hears of what happens there (see watch.ts). */
  ears?: { grade: 'dominion' | 'medium' | 'foothold' | 'thin' | 'none'; word: string; share: number; why: string[]; canAct: boolean };
  /** What the player's own places here took last month, and what the other outfits' are reckoned at, if he is close enough to know. */
  income?: number; rivalIncome?: number;
  /** Friends and rivals of the player's who live here or keep a place here. */
  friends?: PersonRef[]; rivals?: PersonRef[];
  /** Places padlocked after a raid, and recent killings, as far as anybody could count them. */
  closed?: number; blood?: number;
}

/** Something on the map: an operation the player has heard of, one of his own jobs, a raid, a killing. */
export interface MapMark {
  id: string; hood: number; kind: 'takeover' | 'shakedown' | 'hit' | 'hijack' | 'bombing' | 'job' | 'raid' | 'blood' | 'spoiled' | 'retaliation';
  /** Solid when known for certain, dotted when it is only talk. */
  sure: boolean; stage: string; text: string; fresh: boolean; against?: boolean; who?: string; op?: number; ageDays: number;
}
export interface MapTick { day: number; hood: number; text: string; sure: boolean; kind: string; op?: number }
/** One thing the player can do about an operation he has heard of. The old four (`break`, `spoil`, `tip`, `cut`) are in watch.ts; the ones for holding a place of his own (`ask`, `parley`, `trap`, `turn`, `street`, `ruling`) are in stand.ts. */
export interface FavourOptionView {
  key: string; label: string; blurb: string; odds: 'good' | 'fair' | 'long'; men: number; ok: boolean; why?: string;
  /** What decides it (whose skill, against whose), for the hover helper. */ tip?: string;
  /** What it costs in money, if anything. */ price?: number;
  /** Nothing is rolled: it simply happens. */ sure?: boolean;
}
/** `own` is set when the operation is aimed at a place of the player's own outfit: the month's limit on favours does not apply to holding what is his. */
export interface FavourBox { op: number; left: number; window: number; options: FavourOptionView[]; reason?: string; own?: boolean }

export interface MapView {
  day: number;
  marks: MapMark[];
  ticker: MapTick[];
  favours: Record<number, FavourBox>;
  /** Favours the player may still do this month, out of how many. */
  favourLeft: number; favourMax: number;
  hoods: MapHood[];
  outfits: OutfitRow[];
  wars: { id: number; a: number; b: number; aName: string; bName: string; started: number; losses: number; cause: string }[];
  playerHood: number;
  playerOutfit?: number;
  year: number;
  venuesByHood: Record<number, VenueView[]>;
  times?: TimesView;
}

/** The era the city is in, what it changed, and how each outfit has chosen to meet it. */
export interface TimesView {
  key: string; name: string; from: number; to: number; line: string; changes: string[];
  stances: { outfit: number; name: string; key: string; label: string; short: string; hint: string; gloss: string; mine: boolean; since: number }[];
  /** The player's own outfit, era by era: what it chose, and, for eras that are over, whether it read the times right. */
  past: { era: string; name: string; label: string; misread: boolean; year: number }[];
}

/** A faction as the player is told about it: the more of a seat he has, the more of this is filled in. */
export interface FactionView {
  id: number; label: string; kind: string; since: number; yours: boolean;
  /** 0 hears the talk, 1 is a made man, 2 is at the top or one of them. */
  detail: 0 | 1 | 2;
  /** What they say they are about. */
  why: string;
  /** What the leader wants for himself. Only at the top. */
  behind?: string;
  leader?: PersonRef;
  /** How big they look, in words. */
  size: string;
  /** The head count: a made man and above. */
  members?: number;
  /** The men in it that this man can put a name to (the leader is not repeated here). */
  known: PersonRef[];
  /** What they asked the boss for, once they have asked. */
  demand?: string;
  stage: string;
  stageKey: 'talking' | 'demanded' | 'refused' | 'ultimatum';
  ultimatum: boolean;
  /** What has been said about them, newest first. */
  news: { date: string; text: string }[];
}
export interface PastFaction { label: string; since: number; ended: number; outcome: string }

export interface FamilyView {
  outfit?: {
    id: number; name: string; kind: string; kind_label: string; heritage: string; founded: number;
    boss?: PersonRef; underboss?: PersonRef; consigliere?: PersonRef;
    members: number; made: number; kickup: number; cash?: number; clean?: number; income?: number[]; goal?: string;
    narcotics: boolean; booksOpen: boolean; seat: boolean; venues: number; mattresses: boolean;
    factions: FactionView[];
    /** Factions that have run their course lately, and how each came out. */
    past: PastFaction[];
    wars: { id: number; other: string; otherId: number; since: string; ours: number; theirs: number; cause: string }[];
    ops: { id: number; text: string; progress: number; mine: boolean }[];
    you: { rank: string; title: string; titleNote?: string; capo?: PersonRef; faction?: number };
    /** How tight the crew he leads or works in is, when it has been counted. */
    crew?: { tight: { word: string; note: string; n: number }; yours: boolean };
    /** An associate of a Family sees what the oath asks of him, and what he still lacks. */
    oath?: { checks: { key: string; label: string; ok: boolean; note: string }[]; ready: boolean; voucher?: PersonRef };
  };
  others: OutfitRow[];
  business: BizView[];
  dead: { name: string; founded: number; ended: number }[];
  commission?: { formed: number; booksOpen: boolean; narcotics: string; seats: { id: number; name: string; chair: boolean }[]; votes: { year: number; motion: string; ayes: number; nays: number; passed: boolean }[] };
}

/** One man on an outfit's chart. */
export interface OrgMan {
  ref: PersonRef;
  /** An associate the soldier leans on: the one with a name, most likely to be put up next. */
  senior?: boolean;
  /** One of the men who run with you. */
  yours?: boolean;
  /** One of your own: he is with you, and nobody else. */
  own?: boolean;
}
/** A made man and the associates he sponsors. */
export interface OrgSoldier extends OrgMan { guys: OrgMan[]; name?: string; rename?: boolean }
export interface OrgCrew {
  /** The few men an underboss or a consigliere keeps for himself. */
  picked?: string;
  /** What they call themselves, once they are close enough to (crewnames.ts), and whether the player can say what it is. */
  name?: string; rename?: boolean;
  /** Places open among them, and who has put his name up: only for the player's own outfit. */
  open?: { n: number; names: string[]; you: boolean };
  capo: PersonRef;
  soldiers: OrgSoldier[];
  /** Associates who answer to the capo directly, because they have no made man of their own to be with. */
  loose: OrgMan[];
  /** Everyone in the crew but the capo. */
  men: number;
  /** Of those, the ones you cannot put a name to. */
  hidden: number;
  venues: number;
  yours: boolean;
  /** How it stands with itself: only for the crews of the player's outfit. */
  tight?: { word: string; note: string; n: number };
  known?: string;
  /** Why its capo is restless, or that he is already counting men: only for the crews of the player's outfit (schism.ts). */
  restless?: { why: string; open: boolean };
  /** What its capo has asked of it this season: only for the player's own crew. */
  aim?: { line: string; so: string; until: string };
}
export interface OrgLine { ref: PersonRef; as: string; note: string }
/** Who answers to whom in one outfit, as far as the player can see. */
export interface OrgChart {
  id: number; name: string; kind: string; kindLabel: string; heritage: string; pattern: number; mine: boolean;
  /** The player's own id, so the page can find him. */
  you: number;
  boss?: PersonRef; underboss?: PersonRef; consigliere?: PersonRef;
  /** What this outfit's own people call each rank, and which seat of a Family it is. */
  titles: Record<string, { one: string; many: string; note: string }>;
  /** What the local words in a crew's name mean, when they are not English. */
  crewNote?: string;
  crews: OrgCrew[];
  /** Men whose capo is dead or gone: they answer to nobody in particular. */
  stray: { soldiers: OrgMan[]; associates: OrgMan[]; hidden: number };
  counts: { men: number; capos: number; soldiers: number; associates: number; made: number };
  /** People with posts in its places who are not in it: only for the player's own outfit, and never in the counts. */
  conn?: number;
  /** From the man the player answers to, up to the boss. Empty for another outfit, and for the boss. */
  line: OrgLine[];
  /** The men who run with the player. */
  guys: PersonRef[];
  /** The associates who are with the player, and how many he can have. Absent until he is a made man. */
  own?: { men: PersonRef[]; max: number };
  /** Men who would come and work for the player if he asked today, or could be talked into it (talk/hire.ts). */
  hire?: { ref: PersonRef; from?: string; yes: boolean }[];
}
export interface OrgView {
  chart?: OrgChart;
  /** Every outfit still standing, the player's own first. */
  choices: { id: number; name: string; kind: string; mine: boolean; pattern: number; members: number; atWar: boolean }[];
}

/** One plus or minus in the sum of a place (house.ts). */
export interface HouseLine { label: string; pct: number; tip: string }
/** A change the player is thinking about, for the forecast. */
export interface HousePlan { back?: number; crowd?: import('./data/houses').Crowd; posts?: Partial<Record<import('./data/houses').Post, number>>; fit?: import('./data/houses').Fit; term?: string; side?: import('./data/houses2').Side }
export interface HouseRow { id: number; name: string; hood: string; hoodId: number; racket: string; told: string; on: boolean; take: number; cond: number; reg: number; links: number; mgr?: PersonRef; known?: string; auto?: string; spec?: string; want: string[] }
export interface HousesView { rows: HouseRow[]; more: number; hands: { used: number; max: number }; orders: { key: string; label: string; hint: string; on: boolean }[]; theirs: number }
/** Everything on the page of a place that is, or could be, in hand. `d` is dollars a month after a year, against carrying on. */
export interface InHandView {
  id: number; name: string; hood: string; racket: string; told: string; tier: number; on: boolean; locked?: string; shut?: string;
  hands: { used: number; max: number };
  base: number; take: number; pct: number; heat: number; lines: HouseLine[]; pace: 'quiet' | 'steady' | 'squeeze';
  /** What stands in front of it, or could. */
  front: import('./places/front').FrontView; frontKeeper?: PersonRef;
  /** The people who pay there, where the trade lives off people with names, and their faces. */
  names?: import('./lists/list').ListView; nameRefs: Record<number, PersonRef>;
  cond: number; reg: number; regLabel: string; till: number; upkeep: number;
  trend: { cond: number; reg: number }; year: number[]; net: number; past: number[];
  mgr?: { ref: PersonRef; you: boolean; pit: boolean; level: number; word: string; next?: number; xp: number; way?: string };
  back: { key: number; label: string; hint: string; on: boolean; d: number }[];
  crowd: { key: string; label: string; hint: string; on: boolean; d: number }[];
  posts: { key: import('./data/houses').Post; label: string; hint: string; word: string; who?: { ref: PersonRef; n: number; out: boolean; conn: boolean; long: boolean; gained: number; most: number; next?: number; lessons?: string; teacher?: string; cost: number; off?: string }; open: boolean; men: { ref: PersonRef; n: number; d?: number; conn?: string }[] }[];
  /** People of the neighbourhood who would be good at it and said no, and why. */
  refused: { ref: PersonRef; why: string }[];
  postRoom: number;
  groups: { key: string; label: string; hint: string }[];
  /** `grade` is 0 when it is not in, `over` that it can be done over, `next` what that would make of it, `d` what the next step is worth. */
  fits: { key: import('./data/houses').Fit; group: string; label: string; desc: string; next?: string; cost: number; grade: number; idle: boolean; over: boolean; d: number; goal: boolean; off?: string }[];
  crowded: number; grades: number; tillMost: number; goal?: { key: string; label: string; cost: number };
  terms: { key: string; label: string; hint: string; on: boolean; d: number }[];
  sides: { key: string; label: string; hint: string; on: boolean; d: number }[];
  nights: { key: string; label: string; desc: string; cost: number; odds: number; by: string; good: string; bad: string; off?: string }[]; rest?: string;
  against: { id: number; name: string; who: string; done?: string; ways: { key: string; label: string; desc: string; cost: number; odds: number; off?: string }[] }[]; tried?: string;
  log: { date: string; t: string }[];
  links: { id: number; name: string; hood: string; line: string }[]; could: { label: string; line: string }[];
  auto?: string; orders: { key: string; label: string; hint: string; on: boolean }[];
  paces: { key: string; label: string; hint: string; on: boolean; d: number }[];
  specs: { key: string; label: string; desc: string; on: boolean; needs: { label: string; ok: boolean }[] }[];
  rivals: number; time?: { up: number[]; down: number[]; n: number; line: string }; month: number;
  grow?: { cost: number; off?: string; needs: { cond: number; reg: number }; days: number };
  known?: { label: string; hint: string }; best: number; needs: { cond: number; reg: number; months: number };
}

export interface MoneyLine { line: string; amount: number; when: string[] }
export interface MoneyMonth { label: string; now: boolean; in: MoneyLine[]; out: MoneyLine[]; got: number; spent: number }
export interface LedgerView {
  houses?: HousesView;
  wealth: number;
  /** His own money by the month, the newest first. The same thing twice in a month is one line, with the days in `when`. */
  months: MoneyMonth[];
  mine: VenueView[]; crew: VenueView[]; family: VenueView[];
  /** How tight your own crew is. */
  crewTight?: { word: string; note: string; n: number };
  outfit?: { name: string; cash?: number; clean?: number; kickup: number; income?: number[]; washes?: number; fronts?: number };
  owedTo: DebtView[]; owes: DebtView[];
  /** Troubles you have heard about, and what you could do about each. */
  word: TroubleView[];
}

/** What the capos have against how the house is run: all of them for a boss, his own for a capo (gripeletters.ts). */
export interface GripesView {
  boss: boolean;
  rows: { who: PersonRef; key: GripeKey; title: string; word: string; n: number; line: string; fixes: { key: string; label: string; hint: string; bar?: string }[] }[];
}

export interface CareerRow { year: number; kind: 'in' | 'made' | 'up' | 'down' | 'seat' | 'left'; what: string; why: string; known: boolean }
