// The letters of a man who is inside. They are all about his time there (`Pen`), and once he is out, or has stopped running it, there is
// nothing left to answer.
import { Live, type LiveDef } from '../cards/live';
import { SceneCard } from '../cards/scene';
import type { Answer, CardDef, Outcome } from '../cards/card';
import { Event } from '../cards/formula';
import type { Stage } from '../cards/stage';
import type { Cast, Ref } from '../director';
import { Later, PersonPart } from '../directors/parts';
import { oldMan } from '../corner/kit';
import type { Ctx } from '../world';
import { penOf, youIn } from './kit';
import type { Pen } from './types';

export class Inside extends Live<Pen> {
  constructor(id: string, def: LiveDef<Pen>) { super(id, { stamp: 'THE YARD', art: 'bars', waits: null, ...def }); }
  protected matter(s: Stage) { return youIn(s.w) ? penOf(s.w) : undefined; }
  protected get over() { return { title: 'Inside', words: 'It\'s past now, whatever it was.', ok: 'Good' }; }
}

// ---------------------------------------------------------------- the ones whose answers can be written down

/** Something that happens, and is over once this isn't so. */
export class While extends Event {
  constructor(private readonly ok: (s: Stage) => boolean) { super(); }
  still(s: Stage) { return this.ok(s); }
}
/** Whoever the caller says (or -1, nobody). The words are about him wherever he has got to. */
export class Anybody extends Later {
  holds() { return true; }
}
/** The one who gets his envelope, if there is one. */
export class OldMan extends PersonPart {
  constructor() { super({ optional: true, age: [0, 120], anywhere: true }); }
  protected pool({ w }: Ctx) { const p = oldMan(w); return p ? [p] : []; }
}

interface Odd {
  /** What is worked out afresh each time that it is read or answered. */
  now?: (c: Ctx, x: Cast) => Cast;
  /** An answer that does something and then says what, in words that can't be written down beforehand. */
  act?: (s: Stage, key: string) => string;
  /** An answer that is shown and can't be given. */
  shut?: (s: Stage, key: string) => boolean;
}
/** A card about time inside, or what came of it. It carries no date. */
export class Told extends SceneCard {
  constructor(id: string, def: CardDef, private readonly odd: Odd = {}) { super(id, def); }
  stage(c: Ctx, x: Cast) { return super.stage(c, { ...x, ...this.odd.now?.(c, x) }); }
  protected date() { return ''; }
  text(c: Ctx, x: Cast) { return super.text(c, x).replace(/\n{3,}/g, '\n\n'); }   // a paragraph about somebody who isn't there leaves no gap
  options(c: Ctx, x: Cast) { const s = this.stage(c, x); return super.options(c, x).map((o) => (this.odd.shut?.(s, o.key) ? { ...o, off: true } : o)); }
  protected decide(s: Stage, key: string, a: Answer): Outcome { return this.odd.act ? { ends: this.odd.act(s, key) } : super.decide(s, key, a); }
  who(x: Cast) { return super.who(x).filter((id: Ref) => Number(id) >= 0); }
}
