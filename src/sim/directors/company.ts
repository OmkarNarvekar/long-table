// Several sub-directors who share one turn. The Director asks each of the ones it has hired in order, and a family with ten times as many
// scenes as the street shouldn't get ten times the evenings, or none: so the small scenes of a life, whoever they belong to, go into one
// hat, and how often one is told is settled once for all of them.
import { director, SubDirector, type Pitch, type Scene, type StandIn, type Word, type Cast } from '../director';
import type { Ctx } from '../world';

/** Is there room for a small scene this month? The longer that nothing has happened, the likelier it is. */
export const roomForOne = (c: Ctx) => { const q = director.quietFor(c.w); return c.rng.chance(q >= 90 ? 0.95 : q >= 45 ? 0.6 : 0.34); };

export class Company extends SubDirector {
  private readonly whose = new WeakMap<Pitch, SubDirector>();
  /** `room`: is there room for one this month? */
  constructor(readonly name: string, private readonly room: (c: Ctx) => boolean, private readonly members: readonly SubDirector[]) { super(); }
  scenes(): Scene[] { return this.members.flatMap((m) => m.scenes()); }
  standIns(): StandIn[] { return this.members.flatMap((m) => m.standIns()); }
  ready(c: Ctx) { return this.room(c); }
  pitches(c: Ctx): Pitch[] { return this.members.filter((m) => m.ready(c)).flatMap((m) => m.pitches(c).map((p) => { this.whose.set(p, m); return p; })); }
  cast(c: Ctx, p: Pitch): Cast | undefined { return this.of(p).cast ? this.of(p).cast!(c, p) : director.office.fill(c, p.scene, p.given, true); }
  brewing(c: Ctx) { return this.members.flatMap((m) => m.brewing(c)); }
  chosen(c: Ctx, p: Pitch) { this.of(p).chosen(c, p); }
  hears(c: Ctx, word: Word) { for (const m of this.members) { const x = m.hears(c, word); if (x) return x; } return undefined; }
  private of(p: Pitch): SubDirector { return this.whose.get(p)!; }
}
