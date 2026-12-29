// What the letters about blows, plots and killings share. Whoever they are about is named by whoever brings them, and may be dead by
// the time he answers, or dead already; the answer still does what it did.
import type { Cast, Ref } from '../../director';
import { PersonPart, type AsksPerson } from '../../directors/parts';
import type { DecisionOption, Person } from '../../types';
import { skill, type Ctx } from '../../world';
import type { CardDef } from '../card';
import { Over } from '../people';
import { addWords } from '../say';
import { brought, SceneCard } from '../scene';

/** Somebody who is named by whoever brings the letter. Nobody else is ever found for the part. */
export class Given extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [0, 120], anywhere: true, you: true, ...want }); }
  fits(): [Ref, number][] { return []; }
}
/** The same, and the answer is the same answer if he has died since it was written. */
export class Named extends Given {
  there({ w }: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!w.people[Number(who)]; }
}
/** The one who has been killed. */
export class Victim extends Named {
  protected suits(_c: Ctx, p: Person, _so: Cast) { return p.died !== undefined; }
}
/** His boss, whoever else has him in a letter. */
export class BossOf extends Over {
  readonly sole = false;
  constructor() { super('boss', { optional: true, anywhere: true }); }
}

/** A card with answers that say what they take, while staying open. */
class Asking extends SceneCard {
  constructor(id: string, def: CardDef, private readonly reqs: Record<string, string>) { super(id, def); }
  options(c: Ctx, x: Cast): DecisionOption[] { return super.options(c, x).map((o) => (this.reqs[o.key] ? { ...o, req: this.reqs[o.key] } : o)); }
}
export const asking = (usual: Partial<CardDef>, reqs: Record<string, string>) => (name: string, def: CardDef) => new Asking(name, { ...usual, ...def }, reqs);

/** A letter of this subject: it is never held back, and it is nobody's favour. */
export const blow = (stamp: string, art: string) => brought({ stamp, art, waits: null });

addWords({
  /** What a mechanic said had come of it. */
  blout: (s) => String(s.x.out ?? ''),
  blnerve: (s) => String(skill(s.you, 'nerve')),
});
