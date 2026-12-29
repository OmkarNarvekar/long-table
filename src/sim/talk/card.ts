// What these letters need that the cards don't have: people who are only asked to be alive (or are dead, or are nobody), and the letters
// about somebody's word.
import type { Cast, Ref } from '../director';
import { PersonPart } from '../directors/parts';
import type { Person, Word } from '../types';
import { isAlive, type Ctx } from '../world';
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import { meOf } from './kit';

/** Somebody whom whoever brings the letter names: all that is asked is that he has not died since. -1 is nobody. */
export class Named extends PersonPart {
  constructor(optional = false) { super({ age: [0, 200], anywhere: true, you: true, optional }); }
  holds({ w }: Ctx, who: Ref) { const p = w.people[Number(who)]; return !p || isAlive(p); }
}
/** Somebody who is named and has died. */
export class Dead extends PersonPart {
  readonly sole = false;
  protected pool({ w }: Ctx): Iterable<Person> { return Object.values(w.people); }
  protected suits(_c: Ctx, p: Person) { return p.died !== undefined; }
  holds({ w }: Ctx, who: Ref) { return !!w.people[Number(who)]; }
  there({ w }: Ctx, who: Ref | undefined) { return !!w.people[Number(who)]; }
}
export const wordOf = (c: Ctx, v: unknown): Word | undefined => c.w.words?.find((q) => q.id === Number(v));
/** A promise, if it is still on the books, and the two people in it: the player, and the other one. */
export interface Promised { q: Word | undefined; o: Person; me: Person }
export interface WordDef extends Omit<LiveDef<Promised>, 'chosen'> {
  /** The key in the letter's context that names the other one. */
  them: string;
  /** There is only something to answer while the promise is still open. */
  open?: boolean;
  answered: (s: Stage, m: Promised & { q: Word }, key: string) => string | void;
}
export class TheirWord extends Live<Promised> {
  constructor(id: string, private readonly word: WordDef) {
    super(id, { ...word, chosen: (s, m, key) => (!m.q || (word.open && m.q.done !== undefined) || !isAlive(m.o) ? undefined : word.answered(s, { ...m, q: m.q }, key)) });
  }
  protected matter(s: Stage): Promised | undefined { const me = meOf(s.w), o = s.p(this.word.them); return me && o ? { q: wordOf(s.c, s.x.word), o, me } : undefined; }
  /** With nobody left to answer, nothing is said. */
  resolve(c: Ctx, x: Cast, key: string): string | void { return this.matter(this.stage(c, x)) ? super.resolve(c, x, key) : undefined; }
}
