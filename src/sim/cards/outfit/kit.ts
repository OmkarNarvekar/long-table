// What the outfit's letters share: parts for whoever the caller names (and whoever follows from that), and a card whose answers can be
// marked (what one asks of him, or why it is closed).
import type { Cast, Ref } from '../../director';
import { PersonPart, PlacePart } from '../../directors/parts';
import type { DecisionOption, Person } from '../../types';
import type { Ctx } from '../../world';
import { EVENT } from '../formula';
import type { CardDef } from '../card';
import { SceneCard } from '../scene';
import type { Stage } from '../stage';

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
}
/** None of these is anybody's favour, and none is raised but by name. */
export const usual = (stamp: string, art: string, def: CardDef): CardDef => ({ formula: EVENT, waits: null, stamp, art, ...def });
export const letter = (name: string, stamp: string, art: string, def: CardDef, marks?: Marks) => new Desk(name, usual(stamp, art, def), marks);
