// What the letters of a marriage, of an heir and of a favour share: parts for people who are only ever given by whoever brings the letter,
// answers that are shown and closed, and the look of a letter that is a window on a mechanic.
import type { Cast, Ref } from '../../director';
import { NotePart, PersonPart } from '../../directors/parts';
import type { DecisionOption } from '../../types';
import { isAlive, type Ctx } from '../../world';
import type { Answer, CardDef } from '../card';
import { SceneCard } from '../scene';
import type { Stage } from '../stage';

/** Somebody who is named by whoever brings the letter, and by nobody else. A letter that has waited is dropped if he has died. */
export class Named extends PersonPart {
  constructor(optional = false) { super({ age: [0, 120], anywhere: true, you: true, optional }); }
  fits(): [Ref, number][] { return []; }
  holds(c: Ctx, who: Ref) { return isAlive(c.w.people[Number(who)]); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
/** The same, and he may be dead. */
export class Gone extends Named { holds(c: Ctx, who: Ref) { return !!c.w.people[Number(who)]; } }
/** A number or a word that the caller gives. It is never made up: a key that was left out stays out. */
class Given extends NotePart { fits(): [Ref, number][] { return []; } }
export const given = (optional = false) => new Given(() => 0, optional);

/** What an answer is closed for: a sum that he hasn't got, or the reason why. */
export type Shut = Record<string, (s: Stage) => number | string | undefined>;
export class Short extends SceneCard {
  constructor(id: string, def: CardDef, private readonly shut: Shut = {}) { super(id, def); }
  // Card.resolve rounds the player's money up to nothing even when an answer costs nothing, which would forgive a man his debts: they are put back
  private owed = 0;
  resolve(c: Ctx, x: Cast, key: string) { this.owed = Math.min(0, c.w.people[c.w.player.charId].wealth); return super.resolve(c, x, key); }
  protected decide(s: Stage, key: string, a: Answer) { if (this.owed < 0) s.you.wealth = this.owed; return super.decide(s, key, a); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => {
      const why = this.shut[o.key]?.(s);
      if (typeof why === 'number') return why > Math.max(0, s.you.wealth) ? { ...o, req: 'You do not have it.', off: true } : o;
      return why ? { ...o, req: why, off: true } : o;
    });
  }
}

/** The answers are whatever the mechanic says can be done today, and the mechanic does them. */
export interface Live { list: (s: Stage) => DecisionOption[]; pick: (s: Stage) => string; answer: (s: Stage, key: string) => string | void }
export class Window extends SceneCard {
  constructor(id: string, def: Omit<CardDef, 'answers'>, private readonly live: Live) { super(id, { ...def, answers: {} }); }
  options(c: Ctx, x: Cast) { return this.live.list(this.stage(c, x)); }
  auto(c: Ctx, x: Cast) { return this.live.pick(this.stage(c, x)); }
  answers(s: Stage): Record<string, Answer> { return Object.fromEntries(this.live.list(s).map((o) => [o.key, { say: o.label, hint: o.hint }])); }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if (x.me !== undefined && Number(x.me) !== c.w.player.charId) return 'It was a matter for the one who had the house before you, and it went with them.';
    return this.live.answer(this.stage(c, x), key);
  }
  /** Not one about a trouble that has settled itself while it waited. */
  still(c: Ctx, x: Cast) { return super.still(c, x) && (typeof x.trouble !== 'number' || !!c.w.troubles?.some((t) => t.id === x.trouble && !t.end)); }
}
