// The parts that a relative can have. Each knows where to look: among the children, the brothers and sisters, the old people. A man who
// has none of them has no such letter.
import { PersonPart, type AsksPerson } from '../../directors/parts';
import type { Cast, Ref } from '../../director';
import type { Person, World } from '../../types';
import { age, isAlive, isInside, P, siblings, type Ctx } from '../../world';

abstract class Kin extends PersonPart {
  constructor(want: AsksPerson = {}) { super(want); }
  protected abstract of_(c: Ctx, you: Person): (Person | undefined)[];
  protected pool(c: Ctx, _so: Cast): Iterable<Person> { return this.of_(c, c.w.people[c.w.player.charId]).filter((p): p is Person => !!p); }
  protected ages() { return this.want.age ?? [0, 120] as const; }
  protected weigh(_c: Ctx, _p: Person) { return 1; }
}
export class Child extends Kin { protected of_({ w }: Ctx, you: Person) { return you.children.map((id) => w.people[id]); } }
export class Spouse extends Kin { protected of_({ w }: Ctx, you: Person) { return [P(w, you.spouse)]; } }
export class Parent extends Kin { protected of_({ w }: Ctx, you: Person) { return [P(w, you.father), P(w, you.mother)]; } }
export class Sibling extends Kin { protected of_({ w }: Ctx, you: Person) { return siblings(w, you); } }
export class Grandchild extends Kin { protected of_({ w }: Ctx, you: Person) { return you.children.flatMap((id) => w.people[id].children.map((k) => w.people[k])); } }
/** Where it is always the same one: the eldest, the one who keeps the house. */
abstract class FirstOf extends Kin { fits(c: Ctx, so: Cast) { return super.fits(c, so).slice(0, 1); } }
export class Eldest extends FirstOf { protected of_({ w }: Ctx, you: Person) { return you.children.map((id) => w.people[id]).sort((a, b) => a.born - b.born); } }
const keepers = (w: World, p: Person) => [P(w, p.spouse), ...siblings(w, p).filter((q) => q.sex === 'f' && age(w, q) >= 14), ...p.children.map((id) => w.people[id]).filter((q) => q.sex === 'f' && age(w, q) >= 14)];
/** Whoever keeps the house: his wife or her husband, a sister, a grown daughter. */
export const keeper = (w: World, p: Person): Person | undefined => keepers(w, p).find((q) => isAlive(q) && !isInside(w, q));
export class Keeper extends FirstOf { protected of_({ w }: Ctx, you: Person) { return keepers(w, you); } }
/** An uncle of the player's child. */
export class Uncle extends FirstOf { protected of_({ w }: Ctx, you: Person) { const m = P(w, you.spouse); return [...(m ? siblings(w, m) : []), ...siblings(w, you)].filter((q) => q.sex === 'm'); } }
/** The husband's or wife's mother, father, or brothers and sisters. 'mouth' is whoever speaks for that family: the mother, or one of them. */
export class InLaw extends Kin {
  constructor(private readonly which: 'mother' | 'father' | 'sibling' | 'mouth', want: AsksPerson = {}) { super({ ...(which === 'mother' ? { sex: 'f' } : which === 'father' ? { sex: 'm' } : {}), ...want }); }
  protected of_({ w }: Ctx, you: Person) {
    const m = P(w, you.spouse); if (!m) return [];
    const ma = P(w, m.mother), theirs = siblings(w, m);
    return this.which === 'mother' ? [ma] : this.which === 'father' ? [P(w, m.father)] : this.which === 'mouth' && isAlive(ma) ? [ma] : theirs;
  }
}
/** The husband or wife of somebody who is in it already. */
export class MateOf extends Kin {
  constructor(private readonly key: string, want: AsksPerson = {}) { super({ optional: true, ...want }); }
  protected pool({ w }: Ctx, so: Cast) { const p = P(w, Number(so[this.key] ?? -1)), m = p && P(w, p.spouse); return m ? [m] : []; }
  protected of_() { return []; }
}
/** One of the family who has died. It is the only part that the dead can have. */
export class Departed extends Kin {
  constructor(private readonly ok: (p: Person, c: Ctx) => boolean, want: AsksPerson = {}) { super(want); }
  protected of_({ w }: Ctx, you: Person) { return [P(w, you.father), P(w, you.mother), ...you.children.map((id) => w.people[id]), ...siblings(w, you), P(w, you.spouse)]; }
  protected suits(c: Ctx, p: Person) { return p.died !== undefined && this.ok(p, c); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
  holds(c: Ctx, who: Ref) { return this.there(c, who); }
  given(c: Ctx, who: Ref) { const tier = c.w.people[Number(who)].tier; super.given(c, who); c.w.people[Number(who)].tier = tier; }
}
/** Whoever killed somebody who is in it already, if he still walks about. */
export class KillerOf extends PersonPart {
  constructor(private readonly key: string) { super({ optional: true, age: [0, 120] }); }
  protected pool({ w }: Ctx, so: Cast) { const k = P(w, P(w, Number(so[this.key] ?? -1))?.killer); return k ? [k] : []; }
}
