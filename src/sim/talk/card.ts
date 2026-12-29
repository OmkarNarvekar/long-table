// What these letters need that the cards don't have yet: people who are only asked to be alive (or are dead, or are nobody), an ordinary
// card whose words are worked out as it is read, and the letters about somebody's word.
import type { Cast, Ref } from '../director';
import { PersonPart } from '../directors/parts';
import type { DecisionOption, Person, Word } from '../types';
import { isAlive, type Ctx } from '../world';
import type { CardDef } from '../cards/card';
import { Live, type LiveDef } from '../cards/live';
import { SceneCard } from '../cards/scene';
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
/** -1 in a letter is nobody, and nobody is not in it. */
export const somebody = (who: number[]) => who.filter((v) => v >= 0);
export const taken = (uses: string[]) => uses.filter((u) => u !== 'person:-1');

export interface ToldDef extends Omit<CardDef, 'title' | 'words'> {
  title: string | ((s: Stage) => string);
  /** Without the date, which goes in front. */
  words: (s: Stage) => string;
  /** What an answer says when that has to be worked out: a sum in the label, or why it is shut. */
  faces?: (s: Stage) => Record<string, Partial<DecisionOption>>;
}
/** An ordinary card whose title and words are worked out as it is read. */
export class Told extends SceneCard {
  constructor(id: string, readonly told: ToldDef) { super(id, { ...told, title: '', words: '' }); }
  title(c: Ctx, x: Cast) { const { title } = this.told; return typeof title === 'string' ? title : title(this.stage(c, x)); }
  text(c: Ctx, x: Cast) { return `${this.date(c)}${this.told.words(this.stage(c, x))}`; }
  options(c: Ctx, x: Cast): DecisionOption[] { const faces = this.told.faces?.(this.stage(c, x)); return super.options(c, x).map((o) => ({ ...o, ...faces?.[o.key] })); }
  who(x: Cast) { return somebody(super.who(x)); }
  uses(x: Cast) { return taken(super.uses(x)); }
  everything(c: Ctx, x: Cast) {
    const now: Record<string, string> = { title: this.title(c, x), words: this.text(c, x) };
    const faces = this.told.faces?.(this.stage(c, x)) ?? {};
    for (const [key, f] of Object.entries(faces)) { if (f.label) now[`${key} answer`] = f.label; if (f.hint) now[`${key} hint`] = f.hint; }
    return super.everything(c, x).map((l) => (now[l.at] === undefined ? l : { ...l, text: now[l.at] }));
  }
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
