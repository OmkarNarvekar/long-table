// What the letters of the feared and the jealous have of their own. They are brought by the month's work, so a letter that is
// looked at again when it is answered may find that the thing is over (`ok`), some answers are shown and closed (`shut`), and
// some of them have no date on them.
import type { Cast } from '../../director';
import { NotePart, PersonPart, ReasonPart, type AsksPerson } from '../../directors/parts';
import type { DecisionOption } from '../../types';
import type { Ctx } from '../../world';
import type { CardDef } from '../card';
import { SceneCard } from '../scene';
import type { Stage } from '../stage';

export interface Extra {
  /** Is there still anything to answer? Without it, `gone` is said. */
  ok?: (c: Ctx, x: Cast) => boolean;
  /** Why an answer is closed, when it is. */
  shut?: Record<string, (s: Stage) => string | undefined>;
  undated?: boolean;
}
export class Rivals extends SceneCard {
  constructor(id: string, def: CardDef, protected readonly extra: Extra = {}) { super(id, def); }
  protected date(c: Ctx) { return this.extra.undated ? '' : super.date(c); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => { const why = this.extra.shut?.[o.key]?.(s); return why === undefined ? o : { ...o, req: why, off: true }; });
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if ((x.me === undefined || Number(x.me) === c.w.player.charId) && this.extra.ok && !this.extra.ok(c, x)) return this.def.gone;
    return super.resolve(c, x, key);
  }
  /** On the autopilot nothing is read, and only the caller's parts are filled: the answer is chosen without saying anything. */
  alone(c: Ctx, x: Cast) {
    const s = this.stage(c, x), { auto } = this.def;
    const key = typeof auto === 'function' ? auto(s) : auto;
    if (key) this.resolve(c, x, key);
  }
}
export const rivals = (name: string, def: CardDef, extra?: Extra) => new Rivals(name, def, extra);

/** Somebody whom the caller names. All that is asked is that he is alive. */
export const named = (want: AsksPerson = {}) => new PersonPart({ age: [0, 120], anywhere: true, ...want });
/** Settled when the letter is written, and kept: a number or a phrase. */
export const note = (how: (c: Ctx, so: Cast) => string | number) => new NotePart(how);
/** Filled in by an answer, and empty until then. It is optional: a part that is needed and empty would shut the letter. */
export const blank = () => new NotePart(() => '', true);
/** Something that is so or isn't, asked as [name? ...]. */
export const flag = (is: (c: Ctx, so: Cast) => boolean) => new ReasonPart({ yes: is }, true);
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const me = (c: Ctx) => c.w.people[c.w.player.charId];

/** A part that whoever it picks out fills, if there is one. */
export class Found extends PersonPart {
  readonly sole = false;
  constructor(private readonly who: (c: Ctx, so: Cast) => number | undefined, private readonly dead = false, optional = true) { super({ age: [0, 120], anywhere: true, optional, you: true }); }
  protected pool(c: Ctx, so: Cast) { const id = this.who(c, so), p = id === undefined ? undefined : c.w.people[id]; return p ? [p] : []; }
  protected suits(c: Ctx, p: Parameters<PersonPart['suits']>[1], so: Cast) { return this.dead || super.suits(c, p, so); }
  holds(c: Ctx, who: string | number) { const p = c.w.people[Number(who)]; return !!p && (this.dead || p.died === undefined); }
  there(c: Ctx, who: string | number | undefined) { return who !== undefined && who !== '' && this.holds(c, who); }
}
