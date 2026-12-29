// What the letters of the crew and of the player's own men have in common: parts that are looked up each time the letter is read, answers
// that are shown and closed with why, and the sums.
import { fmtMonth } from '../../calendar';
import type { Cast, Ref } from '../../director';
import { dollars, NotePart, PersonPart, PlacePart } from '../../directors/parts';
import { infl } from '../../kit';
import type { DecisionOption } from '../../types';
import type { Ctx } from '../../world';
import type { Answer, CardDef } from '../card';
import { SceneCard } from '../scene';
import { addWords } from '../say';
import type { Stage, When } from '../stage';

interface More {
  /** Who is in it, as things stand now. It is worked out each time, so that it holds on the autopilot too. */
  derive?: (c: Ctx, x: Cast) => Cast;
  /** An answer that is shown, and why it can't be given. */
  shut?: (s: Stage, key: string) => { req?: string; off?: boolean } | undefined;
  /** The answers, where a mechanic works them out. */
  answers?: (s: Stage) => Record<string, Answer>;
}
/** The words carry their own month, where they have one ({crewmonth}). */
export class CrewCard extends SceneCard {
  constructor(id: string, def: CardDef, private readonly more: More = {}) { super(id, def); }
  protected date() { return ''; }
  stage(c: Ctx, x: Cast) { return super.stage(c, this.more.derive ? { ...x, ...this.more.derive(c, x) } : x); }
  answers(s: Stage) { return this.more.answers?.(s) ?? this.def.answers; }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => ({ ...o, ...this.more.shut?.(s, o.key) }));
  }
}
/** Shown, and closed when there is a reason. */
export const closed = (why: string | undefined) => ({ req: why, off: !!why });

/** Somebody whom the one who brought the letter has named: whatever has become of him short of the grave. */
export const them = () => new PersonPart({ age: [0, 200], anywhere: true, you: true });
/** The same, alive or dead: the letter may be the news of it. */
class Anybody extends PersonPart {
  holds(c: Ctx, who: Ref) { return !!c.w.people[Number(who)]; }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
export const deadOrAlive = () => new Anybody({ age: [0, 200], anywhere: true });
/** A word that was passed in, or that an answer settles. */
export const note = (usual: Ref = '', optional = false) => new NotePart(() => usual, optional);
/** A place that two letters may be about at once. */
class Spot extends PlacePart { readonly sole = false; }
export const spot = (optional = false) => new Spot({ optional });

/** This much of 1945 in this year's money, to the nearest five. */
export const fives = (s: Stage, n: number) => Math.round((n * infl(s.w)) / 5) * 5;
export const not = (when: (s: Stage) => boolean): When => (s) => !when(s);

addWords({
  /** For somebody who is only passing through, or only spoken of. */
  crewhe: () => 'he', crewshe: () => 'she', crewhis: () => 'his', crewher: () => 'her',
  crewmonth: (s) => fmtMonth(s.w.day),
  /** {crewfives.150} */
  crewfives: (s, form) => dollars(fives(s, Number(form))),
  /** Whatever the answer left to be said. */
  crewout: (s) => String(s.x.out ?? ''),
});
