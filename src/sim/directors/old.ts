// The adaptor. A letter written as an `EventSpec` (its title, words and answers all made by functions) is made to look like a scene, so
// that the Director can treat it like any other while the letters are moved over, a subject at a time. When the last has gone, this goes.
//
// It also reads the words of a letter to find out what they take for granted about the player (fits.ts), because letters like these
// don't say. A letter that could wait is not delivered at all if he hasn't got it. A crisis is always delivered, because somebody is
// dead whether the wording is right or not. In both, an answer that leans on something he hasn't got is taken off, as long as two that
// he can give are left.
import { director, fact, Scene, type Cast } from '../director';
import { ears } from '../ears';
import { fits, wants } from '../fits';
import { tidy } from '../prose';
import { realKin } from '../realkin';
import { ownWords } from '../text';
import type { Decision, DecisionOption, Delegation, World } from '../types';
import { isAlive, nid, type Ctx } from '../world';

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
const STILL: ((w: World, x: Cast) => boolean)[] = [];
/** Letters that are registered elsewhere say here how long they can wait, */
export function allowWait(kind: string, days: number) { WAITS[kind] = days; }
/** which of their keys name people, */
export function personKeys(...keys: string[]) { for (const k of keys) PEOPLE.add(k); }
/** and what has to be so still when one of them has waited. */
export function stillSo(test: (w: World, x: Cast) => boolean) { STILL.push(test); }

export class OldLetter extends Scene {
  constructor(id: string, readonly spec: Spec) { super(id); }
  get waits() { return WAITS[this.id] ?? this.spec.wait; }
  get replaces() { return !!this.spec.replaces; }
  /** Which part of the business it belongs to, for when that has been handed over. */
  get domain(): keyof Delegation | undefined { return DOMAIN[this.id]; }
  urgent(x: Cast) { return !!this.spec.urgent?.(x); }
  reaches(c: Ctx) { return !!this.spec.anybody || super.reaches(c); }
  /** A letter about somebody who has since died is not delivered: there is nobody left to answer it about. */
  still(c: Ctx, x: Cast) {
    const { w } = c;
    return !Object.entries(x).some(([k, v]) => PEOPLE.has(k) && typeof v === 'number' && w.people[v] && !isAlive(w.people[v])) && STILL.every((f) => f(w, x));
  }
  uses(x: Cast) { return Object.entries(x).filter(([k, v]) => PEOPLE.has(k) && typeof v === 'number' && v >= 0).map(([, v]) => `person:${v}`); }
  alone(c: Ctx, x: Cast) {
    const opts = this.spec.options(c, x), key = this.spec.auto ? this.spec.auto(c, x) : opts[0]?.key;
    if (key) this.spec.resolve(c, x, key);
  }
  /** What somebody who has been left in charge would say. */
  choice(c: Ctx, x: Cast): string | undefined { return CHOOSERS[this.id]?.(c, x) ?? (this.spec.auto ? this.spec.auto(c, x) : this.spec.options(c, x)[0]?.key); }

  open(c: Ctx, x: Cast): boolean {
    const { w } = c, { spec } = this, say = (s: string) => ownWords(w, realKin(w, s));   // nobody in a letter is a relative the player hasn't got
    const d: Decision = { id: nid(w), day: w.day, kind: this.id, title: tidy(say(spec.title(c, x))), text: tidy(say(spec.text(c, x))), options: spec.options(c, x).map((o) => ({ ...o, label: say(o.label), ...(o.hint ? { hint: say(o.hint) } : {}) })), ctx: x };
    if (!this.passes(w, d)) return false;
    w.pending.push(d);
    ears.letter?.(w, d);
    return true;
  }
  private passes(w: World, d: Decision): boolean {
    if (this.spec.gate ?? this.waits !== undefined) {
      const no = wants(w, `${d.title}. ${d.text}`);
      if (!castFits(w, this.spec, d.ctx)) no.push('a different cast');
      if (no.length) { ears.refused?.(w, d.kind, no); return false; }
    }
    const good = d.options.filter((o) => fits(w, `${o.label}. ${o.hint ?? ''}`));
    if (good.length < d.options.length && good.filter((o) => !o.off).length >= 2) d.options = good;
    return true;
  }
}
export const oldLetter = (kind: string): OldLetter | undefined => { const s = director.scene(kind); return s instanceof OldLetter ? s : undefined; };

/** `domains`: which part of the business a letter belongs to. `choosers`: what is said to it when that part has been handed over. */
export function registerSpecs(extra: Record<string, Spec>, domains: Record<string, keyof Delegation> = {}, choosers: Record<string, Choose> = {}) {
  for (const [k, s] of Object.entries(extra)) if (oldLetter(k)?.spec !== s) director.add(new OldLetter(k, s));
  Object.assign(DOMAIN, domains);
  Object.assign(CHOOSERS, choosers);
}
