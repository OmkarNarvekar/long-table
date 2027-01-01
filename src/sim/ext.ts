// The seam for a version of the game built on top of this one. An extension registers here once, at startup, and the
// clock, the host and a handful of rules call it by name. With nothing registered every call below does nothing and
// every rule gives its default, so the base game plays exactly as it did. Nothing in here may import game systems.
import type { NewGameOpts } from './gen';
import type { CallCount } from './viewtypes';
import type { Decision, Investigation, Job, Outfit, Person, Seat, Venue, World } from './types';
import type { JobDef, Twist } from './data/jobs';
import type { Ctx } from './world';

export interface Extension {
  /** Letters and other registrations, once, after the base game's own. */
  wire?(): void;
  /** What the city is made with, before it is made. */
  prepare?(opts: NewGameOpts): NewGameOpts;
  /** A new world has been made and the city stands: add to it before anybody's life begins. */
  found?(c: Ctx, opts: NewGameOpts): void;
  /** The player's life begins. Return true if the extension placed the player itself. */
  begin?(c: Ctx, opts: NewGameOpts, year?: number): boolean;
  /** Somebody has just joined an outfit, by whatever road. */
  joined?(c: Ctx, o: Outfit, p: Person): void;
  day?(c: Ctx): void;
  week?(c: Ctx): void;
  month?(c: Ctx, month: number): void;
  quarter?(c: Ctx): void;
  year?(c: Ctx): void;
  /** A piece of work has come onto the player's board. */
  jobMade?(c: Ctx, job: Job): void;
  /** Something has come up in the middle of one that was left to run, and the letter about it is next. */
  beatRaised?(c: Ctx, job: Job): void;
  /** And he has answered it. What comes back is added to what was said. */
  beatAnswered?(c: Ctx, job: Job, beat: string, key: string, r: { good: boolean; fx?: string }): string | undefined;
  /** One that he led is over, however it went. What comes back is added to the story of it. */
  jobOver?(c: Ctx, job: Job): string[];
  /** One that he sent somebody else on is over. What comes back is said in place of the base game's own last word on it. */
  sentOver?(c: Ctx, job: Job, caught: Person[]): string | undefined;
  /** One that nobody took up in time. */
  jobLapsed?(c: Ctx, job: Job): void;
  /** A big case has just been brought: who has bail and who hasn't is settled. */
  charged?(c: Ctx, inv: Investigation): void;
  /** Somebody in office has just done something for the player. `size` is how big a thing, 0 to 100. */
  leaned?(c: Ctx, who: number, size: number, what: string): void;
  /** A letter is about to be put in front of him, and he has answered one. */
  lettered?(c: Ctx, d: Decision): void;
  lettersAnswered?(c: Ctx, d: Decision, label: string): void;
  /** The clock waits: something of the extension's is open in front of the player. */
  holding?(w: World): boolean;
  query?(w: World, page: string, arg?: unknown): unknown;
  command?(c: Ctx, act: string, arg?: unknown): unknown;
  /** Extra counts for the menu, and whatever else its screens need on every frame. */
  calls?(w: World): Record<string, CallCount | undefined>;
  brief?(w: World): unknown;
}

/** Rules the base systems ask about before they act. Each default is the base game's own behaviour. */
export interface Rules {
  /** May this outfit reach for that place, which somebody else holds? */
  mayTake(w: World, o: Outfit, v: Venue): boolean;
  /** How many people the city keeps in outline. */
  lightTarget(w: World): number;
  /** How many are kept in full detail. */
  fullBudget(w: World): number;
  /** Does the base game look after births and deaths of street gangs? */
  ownGangs(w: World): boolean;
  /** What an outfit's own arrangements do to one racket's takings in one place. */
  income(w: World, outfit: number, racket: string, hood: number): number;
  /** A man of the outfit who is in nobody's crew, and is not to be put in one. */
  offCrew(w: World, p: Person): boolean;
  /** How much harder the men round him make it for that outfit to reach him. Below zero, they have stepped aside. */
  guarded(w: World, target: Person, by: number): number;
  /** Is a street quarrel of the player's own the base game's to begin? */
  ownQuarrels(w: World): boolean;
  /** Who the player goes on as, when the base game's own choice is not the one. */
  successor(w: World, dead: Person): Person | undefined;
  /** A letter's words as the player would read them. */
  reads(w: World, text: string, kind: string): string;
  /** What a scene in the middle of a job says, once there is somebody in it. */
  scene(w: World, job: Job, beat: string, text: string): string;
  /** Which colour each outfit wears, by its id: 0 is the player's own, 1 to 11 are the others, 12 is nobody's. */
  colours(w: World): Map<number, number> | undefined;
  /** A premise put together for one job on the player's board. Nothing: the base game picks one of the kind's own. */
  premise(c: Ctx, def: JobDef, hood: number, usual: () => Twist | undefined, told?: Twist): Twist | undefined;
  /** What one of his own ideas is about this month, before he has put it together. It is handed back to `premise` as `told`. */
  idea(w: World, def: JobDef, month: number): Twist | undefined;
  /** How far back the board looks so as not to repeat itself, in kinds of work and in premises; and whether his own ideas drift by the month. */
  boardMemory: { kinds: number; premises: number; keep: number; drift: boolean };
  /** How many jobs can lie on the board before no more are brought. */
  boardMost: number;
  /** How much he can carry at once, when it is not the base game's sum. */
  carry(w: World, p: Person): number | undefined;
  /** How near a neighbourhood is to a man looking for work, from 0 to 1. `near` is the base game's own answer. */
  reach(w: World, p: Person, hood: number, near: number): number;
  /** How much of a job's heat comes home with the men who did it, from 0 to 1. The neighbourhood it happened in feels all of it. */
  follows(w: World, job: Job): number;
  /** Does the outfit whose ground it is find out by a roll of the dice? */
  trespass(w: World, job: Job): boolean;
  /** The Corner's table: how many new people come in a month however many are still waiting, and how many can wait at once. */
  table: { fresh: [number, number]; most: number };
  /** What the player calls the one he answers to, where "your capo" would be wrong for his outfit whatever his rank. */
  above(w: World): string | undefined;
  /** How much a boss makes of an account with another outfit when he thinks about war. `n` is the account itself. */
  grudge(w: World, o: Outfit, other: Outfit, n: number): number;
  /** The strength that others would bring to him against that one. */
  allies(w: World, o: Outfit, against: Outfit): number;
  /** What somebody else's place is worth to him beyond its takings. */
  covets(w: World, o: Outfit, v: Venue): number;
  /** How well a place fits with the ground an outfit stands on, added to what it's worth to them. Nothing: it's out of their way, and they leave it. */
  ground(w: World, o: Outfit, v: Venue): number | undefined;
  /** How much better, or worse, a man is for work in that neighbourhood for living where he does. */
  local(w: World, p: Person, hood: number): number;
  /** What an office is worth to him beyond its use to himself. */
  seatWorth(w: World, s: Seat, o: Outfit): number;
  /** What bends his vote at the Commission: added to what he would have said. */
  sway(w: World, m: { kind: string; outfit?: number; killer?: number; war?: number }, o: Outfit): number;
  /** Pages of the shop that he buys from elsewhere, and that the ledger leaves out. */
  elsewhere(w: World): readonly string[];
  /** His front door, in a few words, where the edition gives everybody one. */
  address(w: World, p: Person): string | undefined;
  /** How often a war gets as far as the player's own door, against the usual 1: less, with men asleep behind it. */
  atTheDoor(w: World): number;
  /** Is this an outfit that can make men? */
  mayMake(w: World, o: Outfit): boolean;
  /** What somebody is seen to have on, by the key of each thing, for the portraits. */
  wears(w: World, p: Person): { on?: string[]; taste?: string[] } | undefined;
  /** People the yearly tidy-up must keep in detail. */
  keep(w: World): Iterable<number>;
}

export const RULE_DEFAULTS: Rules = {
  mayTake: () => true,
  lightTarget: () => 2400,
  fullBudget: () => 400,
  ownGangs: () => true,
  income: () => 1,
  offCrew: () => false,
  guarded: () => 0,
  ownQuarrels: () => true,
  successor: () => undefined,
  reads: (_w, text) => text,
  scene: (_w, _job, _beat, text) => text,
  colours: () => undefined,
  premise: () => undefined,
  idea: () => undefined,
  boardMemory: { kinds: 8, premises: 12, keep: 40, drift: false },
  boardMost: 5,
  carry: () => undefined,
  reach: (_w, _p, _hood, near) => near,
  follows: () => 1,
  trespass: () => true,
  table: { fresh: [0, 0], most: 5 },
  above: () => undefined,
  grudge: (_w, _o, _other, n) => n,
  allies: () => 0,
  covets: () => 0,
  ground: () => 0,
  local: () => 0,
  seatWorth: () => 0,
  sway: () => 0,
  elsewhere: () => [],
  address: () => undefined,
  atTheDoor: () => 1,
  mayMake: () => true,
  wears: () => undefined,
  keep: () => [],
};
export const rules: Rules = { ...RULE_DEFAULTS };

const list: Extension[] = [];
export function extend(x: Extension, r: Partial<Rules> = {}) {
  if (list.includes(x)) return;
  list.push(x);
  Object.assign(rules, r);
}

export const ext = {
  wire: () => { for (const x of list) x.wire?.(); },
  prepare: (o: NewGameOpts) => list.reduce((x, e) => e.prepare?.(x) ?? x, o),
  found: (c: Ctx, o: NewGameOpts) => { for (const x of list) x.found?.(c, o); },
  begin: (c: Ctx, o: NewGameOpts, year?: number) => list.some((x) => x.begin?.(c, o, year)),
  joined: (c: Ctx, o: Outfit, p: Person) => { for (const x of list) x.joined?.(c, o, p); },
  jobMade: (c: Ctx, job: Job) => { for (const x of list) x.jobMade?.(c, job); },
  jobOver: (c: Ctx, job: Job): string[] => list.flatMap((x) => x.jobOver?.(c, job) ?? []),
  sentOver: (c: Ctx, job: Job, caught: Person[]): string | undefined => { for (const x of list) { const r = x.sentOver?.(c, job, caught); if (r !== undefined) return r; } return undefined; },
  beatRaised: (c: Ctx, job: Job) => { for (const x of list) x.beatRaised?.(c, job); },
  beatAnswered: (c: Ctx, job: Job, beat: string, key: string, r: { good: boolean; fx?: string }): string => list.map((x) => x.beatAnswered?.(c, job, beat, key, r)).filter(Boolean).join(' '),
  jobLapsed: (c: Ctx, job: Job) => { for (const x of list) x.jobLapsed?.(c, job); },
  charged: (c: Ctx, inv: Investigation) => { for (const x of list) x.charged?.(c, inv); },
  leaned: (c: Ctx, who: number, size: number, what: string) => { for (const x of list) x.leaned?.(c, who, size, what); },
  lettered: (c: Ctx, d: Decision) => { for (const x of list) x.lettered?.(c, d); },
  lettersAnswered: (c: Ctx, d: Decision, label: string) => { for (const x of list) x.lettersAnswered?.(c, d, label); },
  day: (c: Ctx) => { for (const x of list) x.day?.(c); },
  week: (c: Ctx) => { for (const x of list) x.week?.(c); },
  month: (c: Ctx, m: number) => { for (const x of list) x.month?.(c, m); },
  quarter: (c: Ctx) => { for (const x of list) x.quarter?.(c); },
  year: (c: Ctx) => { for (const x of list) x.year?.(c); },
  holding: (w: World) => list.some((x) => x.holding?.(w)),
  query: (w: World, page: string, arg?: unknown) => { for (const x of list) { const r = x.query?.(w, page, arg); if (r !== undefined) return r; } return undefined; },
  command: (c: Ctx, act: string, arg?: unknown) => { for (const x of list) { const r = x.command?.(c, act, arg); if (r !== undefined) return r; } return undefined; },
  calls: (w: World) => Object.assign({}, ...list.map((x) => x.calls?.(w) ?? {})) as Record<string, CallCount | undefined>,
  brief: (w: World) => { for (const x of list) { const r = x.brief?.(w); if (r !== undefined) return r; } return undefined; },
};
