import type { RngState } from './rng';

export type SkillKey = 'nerve' | 'cunning' | 'acumen' | 'presence' | 'discretion';
export type Skills = Record<SkillKey, number>;
export const SKILLS: SkillKey[] = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'];

export type Heritage = 'italian' | 'irish' | 'jewish' | 'black' | 'puertorican' | 'chinese' | 'russian' | 'anglo';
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
}

export interface Rel {
  a: number; b: number;     // a's view of b
  base: Feelings;           // kinship, temperament, familiarity
  mems: Memory[];
  f: Feelings;              // cached: base + memories
  contact: number;          // last day of contact
  lvl?: 'grudge' | 'rival';  // last hostility step announced
}

export interface Secret {
  id: number;
  kind: 'skim' | 'affair' | 'body' | 'debt' | 'second_family' | 'informant' | 'record' | 'vice';
  about?: number;           // the other party (lover, victim, creditor)
  day: number;
  severity: number;         // 1-3
  knownBy: number[];        // who besides the owner knows
}

export interface Reasoning { day: number; act: string; target?: number; score: number; why: string[] }

export interface Vendetta { target: number; since: number; origin: string; plan: 'kill' | 'ruin' | 'humiliate'; inheritedFrom?: number }

export interface Person {
  id: number;
  first: string; last: string; nick?: string; sex: Sex;
  born: number; died?: number; cause?: string; killer?: number;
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
  ambition: Ambition;
  fear: FearKind;
  father?: number; mother?: number; spouse?: number; exSpouses?: number[];
  children: number[];
  mentor?: number;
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
  prisonUntil?: number;     // (layer 3 fills this in; layer 1 uses it for short stretches)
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
  extinctDay?: number;
  motto?: string;
}

export interface Outfit {
  id: number;
  name: string;
  heritage: Heritage;
  boss?: number;
  turf: number[];           // neighbourhoods
  founded: number;
  dissolved?: number;
}

export type FavourSize = 'small' | 'large' | 'life';
export interface Favour {
  id: number;
  creditor: number; creditorHouse: number;
  debtor: number; debtorHouse: number;
  size: FavourSize;
  what: string;             // "kept his son out of the Halloran lockup"
  day: number;
  status: 'open' | 'paid' | 'refused' | 'forgiven';
  closed?: number;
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

export type SchemeKind = 'murder' | 'beating' | 'ruin' | 'seduce' | 'skim';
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
}

export interface Hood { id: number; name: string; borough: string; heritage: Heritage[]; wealth: number }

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
  cheat?: boolean;
}

export interface DecisionOption { key: string; label: string; hint?: string; req?: string }
export interface Decision {
  id: number;
  day: number;
  kind: string;
  title: string;
  text: string;
  options: DecisionOption[];
  ctx: Record<string, number | string>;
}

export interface Metrics {
  murders: number; beatings: number; betrayals: number; insults: number; favours: number; favoursCalled: number;
  favoursRefused: number; feudsStarted: number; feudsEnded: number; nemesesFormed: number; nemesesInherited: number;
  rivalsFormed: number; marriages: number; births: number; deaths: number; tellings: number; schemesExposed: number;
  wrongBeliefs: number; vendettasFulfilled: number; successions: number; inheritedActs: number;
}

export interface World {
  version: 1;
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
  feuds: BloodFeud[];
  deeds: Deed[];
  schemes: Scheme[];
  chronicle: ChronicleEntry[];
  player: { houseId: number; charId: number; fog: boolean; started: number; tellingKept: boolean; cheatsUsed: boolean; hideCheats: boolean; auto?: boolean; ironman?: boolean; ap?: number };
  pending: Decision[];
  metrics: Metrics;
  /** indexes rebuilt on load; not serialised */
  idx?: WorldIndex;
}

export interface WorldIndex {
  relsBy: Map<number, Set<number>>;  // a -> set of b with a rel
  rm: Map<number, Map<number, Rel>>;  // a -> b -> rel, for fast lookups
  alive: Set<number>;
  full: Set<number>;
}
