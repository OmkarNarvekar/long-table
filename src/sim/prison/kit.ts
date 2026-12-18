// The prison kit: the shapes and the registries every part of the prison is declared in. A section, a good, a move is
// a data entry; nothing else in the prison knows the name of any of them. Content files call register* and are
// imported once from prison/index.ts, the way stories/ and threads/ are.
import type { Person, PrisonKey, PrisonState, Screw, World } from '../types';
import type { Ctx } from '../world';

// ---------------------------------------------------------------- sections

export interface SectionDef {
  key: string;
  /** The name in each prison; a plain string is the same everywhere. */
  name: string | Partial<Record<PrisonKey, string>>;
  blurb: string;
  /** What moves through it, by good key, as a share of the month's trade. */
  goods: Record<string, number>;
  /** What the car that holds it skims each month, in 1920 dollars at a full yard. */
  rake: number;
  /** How closely it is watched with nobody paid: 0 to 100. */
  scrut: number;
  /** What a man can be sent to do in it. */
  post?: boolean;
  /** Which prisons have it, and from when. Absent: all of them, always. */
  has?: (key: PrisonKey, year: number) => boolean;
  /** What the lockdown level closes it at (1 to 3). Absent: never closed. */
  closes?: 1 | 2 | 3;
  /** Pulls a man's weight toward: respect or fear or money. Shown, and used by the section moves. */
  pull: 'respect' | 'fear' | 'money';
}

export const SECTIONS: SectionDef[] = [];
export function registerSection(d: SectionDef) {
  if (SECTIONS.some((s) => s.key === d.key)) throw new Error(`section ${d.key} is registered twice`);
  SECTIONS.push(d);
}
export const sectionDef = (key: string) => SECTIONS.find((s) => s.key === key);
export const sectionName = (d: SectionDef, k: PrisonKey) => (typeof d.name === 'string' ? d.name : d.name[k] ?? d.name.coldwater ?? d.key);
export const sectionsOf = (k: PrisonKey, year: number) => SECTIONS.filter((s) => !s.has || s.has(k, year));

// ---------------------------------------------------------------- goods

export interface GoodDef {
  key: string;
  name: string;
  /** The usual price of one measure in 1920 dollars. */
  base: number;
  /** The guards' interest in it: scrutiny added to a section for each measure moved. */
  heat: number;
  /** Year it first turns up inside. */
  since?: number;
  /** Which prisons it reaches. */
  has?: (key: PrisonKey, year: number) => boolean;
}
export const GOODS: GoodDef[] = [];
export function registerGood(d: GoodDef) {
  if (GOODS.some((g) => g.key === d.key)) throw new Error(`good ${d.key} is registered twice`);
  GOODS.push(d);
}
export const goodDef = (key: string) => GOODS.find((g) => g.key === key);

// ---------------------------------------------------------------- cars

/** A crew inside: an outfit with men here, the boys from one neighbourhood, or the men who answer to nobody. */
export interface Car {
  key: string;
  name: string;
  kind: 'outfit' | 'hood' | 'loners';
  oid?: number;
  men: Person[];
  boss?: Person;
  /** Weight in the prison: the sum of what its men carry. */
  power: number;
}

// ---------------------------------------------------------------- moves

/** What a move can see: the player, where he stands, who holds it, the target. */
export interface Mv {
  c: Ctx;
  w: World;
  ps: PrisonState;
  me: Person;
  sec: string;
  /** The car the player runs with. */
  mine?: Car;
  /** The car that holds the section he is in. */
  held?: Car;
  cars: Car[];
  target?: Person;
  guard?: Screw;
}

export type Effect =
  /** Earned standing: act is the kind, base the most it can give. Repeats give less, high standing gives less. */
  | { k: 'juice'; act: string; base: number }
  | { k: 'lose'; juice: number }
  | { k: 'fear'; d: number }
  | { k: 'scrut'; d: number }
  | { k: 'scrutHere'; d: number }
  | { k: 'inf'; d: number }
  | { k: 'cash'; d: number }
  | { k: 'tension'; d: number }
  | { k: 'hurt'; who: 'me' | 'target'; n: number }
  | { k: 'time'; days: number }
  | { k: 'hole'; days: number }
  | { k: 'do'; run: (m: Mv) => void };

export interface Branch { w: number; text: string; fx: Effect[] }
export interface Offer { target?: number; label: string; hint: string; enabled?: boolean; reason?: string; hard?: boolean; art?: string }

export interface Move {
  key: string;
  group: 'self' | 'men' | 'guards' | 'section' | 'riot';
  /** Hours it takes out of the day. */
  hours: number;
  /** Sections it can be done in. Absent: any. */
  where?: string[];
  art?: string;
  /** Where Rounds walks to before doing it. Absent: it stays where it is. */
  home?(m: Mv): string | undefined;
  /** What it offers right now: none, one, or one for each man it could be done to. */
  offers(m: Mv): Offer[];
  /** The chance it works, 0 to 1. Absent: it always does. */
  odds?(m: Mv, target?: number): number;
  win(m: Mv, target?: number): Branch[];
  lose?(m: Mv, target?: number): Branch[];
}

export const MOVES: Move[] = [];
export function registerMove(d: Move) {
  if (MOVES.some((x) => x.key === d.key)) throw new Error(`move ${d.key} is registered twice`);
  MOVES.push(d);
}
export const moveDef = (key: string) => MOVES.find((m) => m.key === key);

// ---------------------------------------------------------------- schemes

export interface SchemeStage {
  label: string;
  hint: string;
  /** Days the stage takes to ripen after the one before it. */
  days: number;
  hours: number;
  hard?: boolean;
  /** Why the stage cannot be taken just now, if it cannot. */
  needs?(m: Mv, who?: Person): string | undefined;
  odds?(m: Mv, who?: Person): number;
  win(m: Mv, who?: Person): Branch[];
  lose?(m: Mv, who?: Person): Branch[];
  /** A failure here burns the whole scheme. */
  burns?: boolean;
}

export interface SchemeDef {
  key: string;
  name: string;
  blurb: string;
  /** Who it can be run on, if anybody. */
  who?(m: Mv): Person[];
  /** Why it cannot be begun, if it cannot. */
  can?(m: Mv): string | undefined;
  stages: SchemeStage[];
  /** What happens when the last stage is won. */
  done?(m: Mv, who?: Person): string;
}

export const SCHEMES: SchemeDef[] = [];
export function registerScheme(d: SchemeDef) {
  if (SCHEMES.some((s) => s.key === d.key)) throw new Error(`scheme ${d.key} is registered twice`);
  SCHEMES.push(d);
}
export const schemeDef = (key: string) => SCHEMES.find((s) => s.key === key);

// ---------------------------------------------------------------- storylines

export interface ThreadOpt {
  key: string;
  label: string;
  hint: string;
  hard?: boolean;
  needs?(m: Mv, who?: Person): string | undefined;
  odds?(m: Mv, who?: Person): number;
  win(m: Mv, who?: Person): Branch[];
  lose?(m: Mv, who?: Person): Branch[];
  /** The stage it leads to. Absent: the storyline ends. */
  next?: number;
}
export interface ThreadStage {
  text(m: Mv, who?: Person): string;
  /** Days before it is answered for him. */
  days: number;
  opts: ThreadOpt[];
  /** The option taken if he does nothing. */
  auto: string;
}
export interface ThreadDef {
  key: string;
  name: string;
  /** Chance each day that it begins, when `begin` finds a way. */
  rate: number;
  /** Whether it can begin now, and with whom. */
  begin(m: Mv): { who?: number; note?: string } | undefined;
  stages: ThreadStage[];
}
export const THREADS: ThreadDef[] = [];
export function registerThread(d: ThreadDef) {
  if (THREADS.some((t) => t.key === d.key)) throw new Error(`thread ${d.key} is registered twice`);
  THREADS.push(d);
}
export const threadDef = (key: string) => THREADS.find((t) => t.key === key);

// ---------------------------------------------------------------- days

export interface EventDef {
  key: string;
  /** How often it happens, given the state of the prison. 0 means not now. */
  weight(m: Mv): number;
  /** What happens. It returns the line the block hears, and may change anything. */
  run(m: Mv): string;
}
export const EVENTS: EventDef[] = [];
export function registerEvent(d: EventDef) {
  if (EVENTS.some((e) => e.key === d.key)) throw new Error(`event ${d.key} is registered twice`);
  EVENTS.push(d);
}
