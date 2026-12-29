// What the letters of the century share: the card that can close an answer with its own reason and tell what a mechanic said, and the parts
// for whoever the caller names, or whoever is found by looking at somebody who is in it already.
import type { Cast, Ref } from '../../director';
import { PersonPart, type AsksPerson } from '../../directors/parts';
import type { Person } from '../../types';
import { skill, type Ctx } from '../../world';
import type { Answer, CardDef, Outcome } from '../card';
import { addWords } from '../say';
import { SceneCard } from '../scene';
import type { Stage } from '../stage';

/** Whoever brought the letter says who. Nobody else is looked for. */
export class Given extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [0, 120], anywhere: true, ...want }); }
  fits(): [Ref, number][] { return []; }
}
/** Somebody who is found by looking: his mother, the man over him, the wife of a part. Being in another letter doesn't keep him out of this one. */
export class Found extends PersonPart {
  readonly sole = false;
  constructor(private readonly who: (c: Ctx, so: Cast) => Person | undefined, want: AsksPerson = {}) { super({ age: [0, 120], anywhere: true, optional: true, ...want }); }
  protected pool(c: Ctx, so: Cast): Iterable<Person> { const p = this.who(c, so); return p ? [p] : []; }
  protected weigh() { return 1; }
}

export interface Extra {
  /** An answer that is closed, and why. It stays on the letter. */
  shut?: Record<string, (s: Stage) => string | undefined>;
  /** What a mechanic did and said, for an answer whose ending is the mechanic's own. */
  told?: Record<string, (s: Stage) => string | void>;
  /** The page picks the engraving by what is in the letter, so none is put on it. */
  ownArt?: boolean;
}

export class EraCard extends SceneCard {
  constructor(id: string, def: CardDef, private readonly extra: Extra = {}) { super(id, def); }
  ready(c: Ctx, given: Cast): Cast {
    const x = super.ready(c, given);
    if (this.extra.ownArt) delete x.art;
    return x;
  }
  // a letter that was on the desk before it was a card, and one that settles itself with nobody playing, have only what the caller gave
  resolve(c: Ctx, x: Cast, key: string) { const full = this.ready(c, x); if (x.me === undefined) delete full.me; return super.resolve(c, full, key); }
  alone(c: Ctx, x: Cast) { super.alone(c, this.ready(c, x)); }
  options(c: Ctx, x: Cast) {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => { const why = this.extra.shut?.[o.key]?.(s); return why ? { ...o, req: why, off: true } : o; });
  }
  protected decide(s: Stage, key: string, a: Answer): Outcome {
    const told = this.extra.told?.[key];
    if (!told) return super.decide(s, key, a);
    const said = told(s);
    return said ? { ends: said } : {};
  }
}
export const era = (stamp: string, art: string) => (name: string, def: CardDef, extra?: Extra) => new EraCard(name, { stamp, art, waits: null, ...def }, extra);

addWords({
  mynerve: (s) => String(skill(s.you, 'nerve')),
  mypresence: (s) => String(skill(s.you, 'presence')),
});
