// What the letters about splits, and about who knows what, have in common. Each is brought by name, about something that a mechanic has
// going on: it may be over by the time it is read or answered, and much of what it offers is worked out by the mechanic at that moment.
import type { Cast, Ref } from '../../director';
import { PersonPart } from '../../directors/parts';
import type { DecisionOption, Person } from '../../types';
import type { Ctx } from '../../world';
import type { Answer, CardDef } from '../card';
import { SceneCard } from '../scene';
import { addWords, speak } from '../say';
import type { Stage, When } from '../stage';

/** Somebody that whoever brings the letter always names. He may be anywhere, and nobody else is ever put in his place. */
export class Given extends PersonPart {
  constructor(optional = false) { super({ you: true, age: [0, 120], anywhere: true, optional }); }
  fits(): [Ref, number][] { return []; }
}
/** The same, about somebody who need not still be living for it to be answered. */
export class Past extends Given { there() { return true; } }
/** Somebody that the mechanic already knows of: the man who is counting men, the one over you on a trail. Two letters may be about him. */
export class Found extends PersonPart {
  readonly sole = false;
  constructor(private readonly how: (c: Ctx, so: Cast) => Person | undefined, optional = false) { super({ you: true, age: [0, 120], anywhere: true, optional }); }
  protected pool(c: Ctx, so: Cast): Iterable<Person> { const p = this.how(c, so); return p ? [p] : []; }
  protected weigh() { return 1; }
  /** What the letter has to say about him is looked up again when it is told, so his going does not stop it. */
  holds() { return true; }
}

export interface Matter extends CardDef {
  /** Whether it is still going on. When it isn't, the letter says `gone`, and offers what is under `over`. */
  live?: (s: Stage) => boolean;
  /** Whether an answer can still be taken. Without it, the same as `live`. */
  can?: (s: Stage) => boolean;
  over?: { title?: string; answers: Record<string, string> };
  /** What is looked up again each time that it is told or answered, because it may have changed while the letter waited. */
  now?: (c: Ctx, x: Cast) => Cast;
  /** Answers that are shown and closed, each with what is missing. */
  shut?: Record<string, (s: Stage) => string | undefined>;
  /** Answers that the mechanic lists: one for each man who could do it, or each way that is open. They come before the card's own. */
  more?: (s: Stage) => Record<string, Answer>;
  /** It begins with the month and the year. */
  dated?: boolean;
}

export class MatterCard extends SceneCard {
  constructor(id: string, readonly matter: Matter) { super(id, matter); }
  stage(c: Ctx, x: Cast): Stage { return super.stage(c, this.matter.now ? { ...x, ...this.matter.now(c, x) } : x); }
  private live(s: Stage) { return this.matter.live?.(s) ?? true; }
  protected date(c: Ctx) { return this.matter.dated ? super.date(c) : ''; }
  title(c: Ctx, x: Cast) { const over = this.matter.over?.title; return over !== undefined && !this.live(this.stage(c, x)) ? over : super.title(c, x); }
  text(c: Ctx, x: Cast) { return this.live(this.stage(c, x)) ? super.text(c, x) : this.def.gone!; }
  answers(s: Stage): Record<string, Answer> {
    const { over, more } = this.matter;
    if (over && !this.live(s)) return Object.fromEntries(Object.entries(over.answers).map(([k, say]) => [k, { say }]));
    return more ? { ...more(s), ...this.def.answers } : this.def.answers;
  }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => { const why = this.live(s) ? this.matter.shut?.[o.key]?.(s) : undefined; return why === undefined ? o : { ...o, req: speak(s, why), off: true }; });
  }
  resolve(c: Ctx, x: Cast, key: string) {
    return (this.matter.can ?? this.matter.live)?.(this.stage(c, x)) === false ? this.def.gone : super.resolve(c, x, key);
  }
  /** On the autopilot the words are not read, but the answers are still listed, and they name people. */
  alone(c: Ctx, x: Cast) { super.alone(c, this.ready(c, x)); }
}
export const matter = (usual: Partial<Matter>) => (name: string, def: Matter) => new MatterCard(name, { ...usual, ...def });

export const not = (when: When): When => (s) => !s.holds(when);

/** What the answer's own work had to tell, kept for the ending: {splout}. */
export const out = (how: (s: Stage) => string | undefined) => (s: Stage) => { s.x.out = how(s) ?? ''; };

addWords({ splout: (s) => String(s.x.out ?? '') });
