// What a card can see while it is being told or answered: the city, the player, and whoever has the parts.
import { fact, type Cast, type Part } from '../director';
import type { Person, World } from '../types';
import type { Rng } from '../rng';
import type { Ctx } from '../world';

/** Something that has to be so. The name of a part ("wife": there is one, and alive), "kind:job" (a part that is one of these), or the
 *  name of a fact about the player ("a capo over him"). "!" in front turns it round, a list wants all of them, and a function can ask anything else. */
export type When = string | readonly When[] | ((s: Stage) => boolean);

export class Stage {
  readonly w: World;
  readonly rng: Rng;
  readonly you: Person;
  constructor(readonly c: Ctx, readonly x: Cast, readonly parts: Record<string, Part>) { this.w = c.w; this.rng = c.rng; this.you = c.w.people[c.w.player.charId]; }
  /** Whoever has the part, alive or dead. */
  p(key: string): Person | undefined { const v = this.x[key]; return key === 'you' ? this.you : v === undefined || v === '' ? undefined : this.w.people[Number(v)]; }
  n(key: string): number { return Number(this.x[key] ?? 0); }
  there(key: string): boolean { return key === 'you' || (this.parts[key]?.there(this.c, this.x[key]) ?? false); }
  holds(when: When | undefined): boolean {
    if (when === undefined) return true;
    if (typeof when === 'function') return when(this);
    if (typeof when !== 'string') return when.every((k) => this.holds(k));
    if (when[0] === '!') return !this.holds(when.slice(1));
    const [k, is] = when.split(':');
    if (is !== undefined) return is.split(',').includes(String(this.x[k]));
    return k in this.parts ? this.there(k) : fact(when).holds(this.w);
  }
}
