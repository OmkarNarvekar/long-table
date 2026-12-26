// The seam for a version of the game built on top of this one. An extension registers here once, at startup, and the
// clock, the host and a handful of rules call it by name. With nothing registered every call below does nothing and
// every rule gives its default, so the base game plays exactly as it did. Nothing in here may import game systems.
import type { NewGameOpts } from './gen';
import type { CallCount } from './viewtypes';
import type { Outfit, Person, Venue, World } from './types';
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
  day?(c: Ctx): void;
  week?(c: Ctx): void;
  month?(c: Ctx, month: number): void;
  quarter?(c: Ctx): void;
  year?(c: Ctx): void;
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
  /** Which colour each outfit wears, by its id: 0 is the player's own, 1 to 11 are the others, 12 is nobody's. */
  colours(w: World): Map<number, number> | undefined;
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
  colours: () => undefined,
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
