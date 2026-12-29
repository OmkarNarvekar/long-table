// A window on a mechanic: the call with four days to run, the yard at ten in the morning, the plan of a big score. What it says and what can
// be answered is whatever the mechanic has going on when it is read, so its steps are the mechanic's own functions, handed over as an
// `EventSpec`. Everything else is a card (cards/card.ts): a new letter is a card unless its answers are worked out as it is read.
//
// Letters like these don't say what they take for granted about the player, so the words are read to find out (fits.ts).
import { director, fact, type Cast } from '../director';
import type { DecisionOption, Delegation, World } from '../types';
import { isAlive, type Ctx } from '../world';
import { Letter } from './letter';

/** What a piece of writing says about the people in it. */
export interface Casting {
  /** Keys of the cast that the words call "he": it is only told when they are men. Words that follow the person (he(p), his(p)) need none. */
  men?: string[];
  /** The same, for the ones the words call "she". */
  women?: string[];
  /** What an option or a result takes for granted about the player, by the name of the fact ("men who answer to him"). A title and a letter are read by the gate and need not say. */
  needs?: string[];
}
/** Are the people who were cast who the words say they are, and has the player got what the rest of it leans on? */
export function castFits(w: World, as: Casting, x: Cast): boolean {
  const wrong = (keys: string[] | undefined, sex: 'm' | 'f') => !!keys?.some((k) => { const q = x[k] === undefined || x[k] === '' ? undefined : w.people[Number(x[k])]; return !!q && q.sex !== sex; });
  return !as.needs?.some((k) => !fact(k).holds(w)) && !wrong(as.men, 'm') && !wrong(as.women, 'f');
}

export interface Spec extends Casting {
  title: (c: Ctx, x: Cast) => string;
  text: (c: Ctx, x: Cast) => string;
  options: (c: Ctx, x: Cast) => DecisionOption[];
  resolve: (c: Ctx, x: Cast, key: string) => string | void;
  auto?: (c: Ctx, x: Cast) => string;
  /** The most days it can wait for a quiet morning. Without it, it is a crisis, and is never held. `allowWait` says the same from outside. */
  wait?: number;
  /** It can wait as a rule, but not this one. */
  urgent?: (x: Cast) => boolean;
  /** Whether it may be turned away because the words don't suit the player. The usual is that a letter which can wait may be. */
  gate?: boolean;
  /** It is written over an earlier letter of the same name on purpose. */
  replaces?: boolean;
  /** It is for whoever is left when there is no player. */
  anybody?: boolean;
  /** It finds him overseas. The rest are answered by the family. */
  overseas?: boolean;
  /** An evening: if he has said how he likes them, he isn't asked. */
  evening?: boolean;
  /** It writes itself up, so the paper doesn't. */
  ownPaper?: boolean;
}

export type Choose = (c: Ctx, x: Cast) => string | undefined;
const WAITS: Record<string, number> = {}, DOMAIN: Record<string, keyof Delegation> = {}, CHOOSERS: Record<string, Choose> = {};
/** The keys that name a person, across letters of this sort. */
const PEOPLE = new Set(['child', 'a', 'b', 'who', 'target', 'from', 'by', 'asker', 'neighbour', 'person', 'holder', 'victim', 'capo', 'boss', 'chosen', 'debtor', 'creditor', 'spouse', 'suitor', 'kid', 'other', 'leader', 'priest']);
/** Letters that are registered elsewhere say here how long they can wait, */
export function allowWait(kind: string, days: number) { WAITS[kind] = days; }
/** which of their keys name people, */
export function personKeys(...keys: string[]) { for (const k of keys) PEOPLE.add(k); }

export class Window extends Letter {
  constructor(id: string, readonly spec: Spec) { super(id); }
  title(c: Ctx, x: Cast) { return this.spec.title(c, x); }
  text(c: Ctx, x: Cast) { return this.spec.text(c, x); }
  options(c: Ctx, x: Cast) { return this.spec.options(c, x); }
  auto(c: Ctx, x: Cast) { return this.spec.auto?.(c, x); }
  resolve(c: Ctx, x: Cast, key: string) { return this.spec.resolve(c, x, key); }
  get waits() { return WAITS[this.id] ?? this.spec.wait; }
  get replaces() { return !!this.spec.replaces; }
  get domain() { return DOMAIN[this.id]; }
  get anybody() { return !!this.spec.anybody; }
  get overseas() { return !!this.spec.overseas; }
  get evening() { return !!this.spec.evening; }
  get ownPaper() { return !!this.spec.ownPaper; }
  get gate() { return this.spec.gate ?? super.gate; }
  urgent(x: Cast) { return !!this.spec.urgent?.(x); }
  choice(c: Ctx, x: Cast) { return CHOOSERS[this.id]?.(c, x) ?? super.choice(c, x); }
  /** A letter about somebody who has since died is not delivered: there is nobody left to answer it about. */
  still(c: Ctx, x: Cast) {
    const { w } = c;
    return !Object.entries(x).some(([k, v]) => PEOPLE.has(k) && typeof v === 'number' && w.people[v] && !isAlive(w.people[v]));
  }
  who(x: Cast) { return Object.entries(x).filter(([k, v]) => PEOPLE.has(k) && typeof v === 'number' && v >= 0).map(([, v]) => Number(v)); }
  uses(x: Cast) { return Object.entries(x).filter(([k, v]) => PEOPLE.has(k) && typeof v === 'number' && v >= 0).map(([, v]) => `person:${v}`); }
  protected missing(w: World, x: Cast) { return castFits(w, this.spec, x) ? [] : ['a different cast']; }
}
const windowOf = (kind: string): Window | undefined => { const s = director.scene(kind); return s instanceof Window ? s : undefined; };

/** `domains`: which part of the business a letter belongs to. `choosers`: what is said to it when that part has been handed over. */
export function registerSpecs(extra: Record<string, Spec>, domains: Record<string, keyof Delegation> = {}, choosers: Record<string, Choose> = {}) {
  for (const [k, s] of Object.entries(extra)) if (windowOf(k)?.spec !== s) director.add(new Window(k, s));
  Object.assign(DOMAIN, domains);
  Object.assign(CHOOSERS, choosers);
}
