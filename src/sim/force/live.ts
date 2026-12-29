// The Department's letters that are live (cards/live.ts): a captain and his station, the hunt after a policeman is killed, and the race for
// the chair. Each class finds its business once, so that no letter has to ask whether it is still there.
import type { Cast } from '../director';
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import type { DecisionOption, ForceHunt, ForceRace, Person, Seat } from '../types';
import type { Ctx } from '../world';
import { deskById, holderOf, mine, type Mine } from './kit';
import { huntOn } from './hunt';

export const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });

export type ForceDef<M> = LiveDef<M> & {
  /** What is said to an answer that comes too late, when that isn't what the letter would have said. */
  late?: (s: Stage) => string;
};
export abstract class ForceLetter<M> extends Live<M> {
  constructor(id: string, private readonly force: ForceDef<M>) { super(id, force); }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    const { late } = this.force, yours = x.me === undefined || Number(x.me) === c.w.player.charId;
    if (late && yours) { const s = this.stage(c, x); if (this.matter(s) === undefined) return late(s); }
    return super.resolve(c, x, key);
  }
}

// ---------------------------------------------------------------- a captain and his station

/** The desk that it is about, the captain who is behind it, and the player's own side of the table. */
export interface Desk { s: Seat; h: Person; m: Mine }
export const NOT_TOLD = 'By the time you got to it there was a different man behind the desk, and he had not been told.';
export class Station<M extends Desk = Desk> extends ForceLetter<M> {
  /** `more`: whatever else this one can't do without. */
  constructor(id: string, def: ForceDef<M>, private readonly more?: (s: Stage, d: Desk) => M | undefined) { super(id, { domain: 'seats', waits: null, ...def }); }
  protected matter(s: Stage): M | undefined {
    const seat = deskById(s.w, s.x.seat), h = seat && holderOf(s.w, seat), m = mine(s.w);
    if (!seat || !h || !m) return undefined;
    const d: Desk = { s: seat, h, m };
    return this.more ? this.more(s, d) : (d as M);
  }
  protected get over() { return { words: NOT_TOLD }; }
}

// ---------------------------------------------------------------- the hunt after a policeman is killed

export interface Chase { h: ForceHunt; m: Mine }
export class Hunt<M extends Chase = Chase> extends ForceLetter<M> {
  constructor(id: string, def: ForceDef<M>, private readonly more?: (s: Stage, d: Chase) => M | undefined) { super(id, { waits: null, ...def }); }
  protected matter(s: Stage): M | undefined {
    const h = huntOn(s.w), m = mine(s.w);
    if (!h || !m) return undefined;
    return this.more ? this.more(s, { h, m }) : ({ h, m } as M);
  }
}

// ---------------------------------------------------------------- the race for the chair

export interface Running { m: Mine }
export interface Open extends Running { r: ForceRace }
export class Race<M extends Running> extends ForceLetter<M> {
  /** `find`: the race itself while it is on, and afterwards whoever won it. */
  constructor(id: string, def: ForceDef<M>, private readonly find: (s: Stage, d: Running) => M | undefined) { super(id, { domain: 'seats', ...def }); }
  protected matter(s: Stage): M | undefined { const m = mine(s.w); return m && this.find(s, { m }); }
}
