// The parts that a scene can have in it: a person, a place, a paper or an object, a reason. Each says who or what would do, and the casting
// office (director/casting.ts) picks one that is free.
import { Part, type Cast, type Ref } from '../director';
import { known } from '../somebody';
import type { Person, Thing, Venue } from '../types';
import { age, ensureIndex, isAlive, isAway, isInside, type Ctx } from '../world';

/** What a part asks for. `also` can look at the parts before this one. */
interface Asks<T> { also?: (x: T, c: Ctx, so: Cast) => boolean; /** How well it would do. The usual is 1. */ better?: (x: T, c: Ctx, so: Cast) => number; optional?: boolean }

/** Somebody who lives in the city and is about. The ones who already know the player come first, and then his own streets. */
export class PersonPart extends Part {
  readonly of = 'person';
  readonly optional: boolean;
  constructor(readonly want: Asks<Person> & { sex?: 'm' | 'f'; roles?: readonly string[]; age?: readonly [number, number]; /** In the life, or not. */ life?: boolean }) { super(); this.optional = !!want.optional; }
  private suits(c: Ctx, p: Person, so: Cast): boolean {
    const { w } = c, q = this.want, a = age(w, p), [lo, hi] = q.age ?? [18, 90];
    return isAlive(p) && a >= lo && a <= hi && (!q.sex || p.sex === q.sex) && (!q.roles || q.roles.includes(p.role)) && (q.life === undefined || (p.outfitId !== null) === q.life)
      && !isInside(w, p) && !isAway(w, p) && (!q.also || q.also(p, c, so));
  }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const { w } = c, you = w.player.charId, hood = w.people[you]?.hood, out: [Ref, number][] = [];
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id];
      if (id !== you && this.suits(c, p, so)) out.push([id, (p.hood === hood ? 60 : 1) * (w.rels[`${id}>${you}`]?.mems?.length ? 8 : 1) * (this.want.better?.(p, c, so) ?? 1)]);
    }
    return out;
  }
  holds(c: Ctx, who: Ref, so: Cast): boolean { const p = c.w.people[Number(who)]; return !!p && this.suits(c, p, so); }
  given(c: Ctx, who: Ref) { known(c.w, c.w.people[Number(who)]); }
}
export class PlacePart extends Part {
  readonly of = 'place';
  readonly optional: boolean;
  constructor(readonly want: Asks<Venue> = {}) { super(); this.optional = !!want.optional; }
  fits(c: Ctx, so: Cast): [Ref, number][] { return c.w.venues.filter((v) => !this.want.also || this.want.also(v, c, so)).map((v) => [v.id, this.want.better?.(v, c, so) ?? 1]); }
}
/** A paper or an object that somebody made, once, and that is still about (things.ts). */
export class ThingPart extends Part {
  readonly of = 'thing';
  readonly optional: boolean;
  constructor(readonly want: Asks<Thing> & { kind?: string } = {}) { super(); this.optional = !!want.optional; }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    return (c.w.things ?? []).filter((t) => t.gone === undefined && (!this.want.kind || t.kind === this.want.kind) && (!this.want.also || this.want.also(t, c, so))).map((t) => [t.id, this.want.better?.(t, c, so) ?? 1]);
  }
}
/** Why somebody does what he does. Each reason has a name, and is only there when it is true of the ones who are in the scene. */
export class ReasonPart extends Part {
  readonly of = 'reason';
  constructor(readonly reasons: Record<string, (c: Ctx, so: Cast) => boolean | number>, readonly optional = false) { super(); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return Object.entries(this.reasons).map(([k, is]): [Ref, number] => [k, Number(is(c, so))]).filter(([, n]) => n > 0); }
}
