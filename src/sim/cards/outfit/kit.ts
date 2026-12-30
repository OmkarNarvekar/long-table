// What the outfit's letters share: parts for whoever the caller names (and whoever follows from that), a card whose answers can be marked
// (what one asks of him, or why it is closed), and how long ago something was, in words.
import { anew } from '../../again';
import { yearOf } from '../../calendar';
import type { Cast, Ref } from '../../director';
import { PersonPart, PlacePart } from '../../directors/parts';
import { numberWord } from '../../text';
import type { DecisionOption, Delegation, Person } from '../../types';
import { isAway, type Ctx } from '../../world';
import { EVENT } from '../formula';
import type { Answer, CardDef, Outcome } from '../card';
import { openLines, speak, type Line, type Say } from '../say';
import { SceneCard } from '../scene';
import type { Stage, When } from '../stage';

const ANY = { you: true, anywhere: true, age: [0, 120] as const };

/** Whoever the caller names, and nobody that the office finds. A caller with nobody to name says -1, or nothing. */
export class Somebody extends PersonPart {
  constructor(optional = false) { super({ ...ANY, optional }); }
  fits(): [Ref, number][] { return []; }
  holds(c: Ctx, who: Ref, so: Cast) { return Number(who) < 0 || super.holds(c, who, so); }
}
/** Named by the caller, and may be in the ground. */
export class Named extends Somebody {
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
  holds() { return true; }
}
/** Whoever follows from what the caller said: the man at the head of a faction, the boss of the outfit. */
export class Whoever extends PersonPart {
  readonly sole = false;
  constructor(private readonly find: (c: Ctx, so: Cast) => number | undefined) { super({ ...ANY, optional: true }); }
  protected pool(c: Ctx, so: Cast): Iterable<Person> { const q = c.w.people[this.find(c, so) ?? -1]; return q ? [q] : []; }
}
/** A place that the caller names, or -1. */
export class NamedPlace extends PlacePart {
  constructor() { super({ optional: true }); }
  fits(): [Ref, number][] { return []; }
  holds() { return true; }
  there(c: Ctx, who: Ref | undefined) { return c.w.venues.some((v) => v.id === Number(who)); }
}

export type Marks = Record<string, (s: Stage) => Partial<DecisionOption> | undefined>;
export class Desk extends SceneCard {
  constructor(id: string, def: CardDef, private readonly marks: Marks = {}) { super(id, def); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => ({ ...o, ...this.marks[o.key]?.(s) }));
  }
  /** What its words are remembered under (again.ts). A letter that is really several has a name for each, or one would use up the memory of the others. */
  protected known(_s: Stage): string { return this.id; }
  private told(s: Stage, key: string, say: Say): string { const all = openLines(s, say); return !all.length ? '' : speak(s, all.length > 1 ? anew(s.c, key, all) : all[0]); }
  title(c: Ctx, x: Cast) { const s = this.stage(c, x); return this.told(s, `t:${this.known(s)}`, this.def.title); }
  text(c: Ctx, x: Cast) { const s = this.stage(c, x); return `${this.date(c)}${this.told(s, `w:${this.known(s)}`, this.def.words)}`; }
  /** An answer for each of several people (back_12, back_40) ends alike, whoever it is, so the number isn't part of the name. */
  protected decide(s: Stage, key: string, a: Answer): Outcome {
    const o = super.decide(s, key, a), { ends } = o;
    return o.tells || ends === undefined ? o : { ...o, tells: (t) => (t.w.player.auto ? undefined : this.told(t, `e:${this.known(t)}:${key.replace(/_?\d+$/, '')}`, ends)) };
  }
}
/** The player is there and gives the answer himself. Not so when somebody sits in for him, and then nobody says "you" of what was done. */
export const inPerson = (desk: keyof Delegation): When => (s) => !s.w.player.delegate?.[desk] && !isAway(s.w, s.you);
export const here = inPerson('table');
export const years = (from: number, to = 9999): When => (s) => yearOf(s.w.day) >= from && yearOf(s.w.day) < to;
export const men = (...keys: string[]): When => (s) => keys.every((k) => s.p(k)?.sex === 'm');
/** These lines, and all of them held to that as well. */
export const held = (when: When, ...lines: Line[]): Line[] => lines.map((l): Line => (typeof l === 'string' ? [when, l] : [[when, l[0]], l[1]]));
/** None of these is anybody's favour, and none is raised but by name. */
export const usual = (stamp: string, art: string, def: CardDef): CardDef => ({ formula: EVENT, waits: null, stamp, art, ...def });
export const letter = (name: string, stamp: string, art: string, def: CardDef, marks?: Marks) => new Desk(name, usual(stamp, art, def), marks);

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** A number that a sentence can begin with. */
export const inWords = (n: number): string => (n <= 20 ? numberWord(n) : n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${numberWord(n % 10)}` : ''}` : n.toLocaleString('en-US'));
/** So many days, the way that people say it: three weeks, a month, a year and a half. */
export function span(days: number): string {
  const weeks = Math.max(1, Math.round(days / 7)), months = Math.round(days / 30.4), years = Math.round(days / 365);
  if (months < 1 || weeks <= 3) return weeks === 1 ? 'a week' : `${numberWord(weeks)} weeks`;
  if (months <= 1) return 'a month';
  return months < 11 || (months > 13 && months < 17) || (months > 19 && months < 23) ? `${numberWord(months)} months` : months <= 13 ? 'a year' : months <= 19 ? 'a year and a half' : `${inWords(years)} years`;
}
