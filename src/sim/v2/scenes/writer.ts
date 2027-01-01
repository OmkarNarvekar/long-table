// The Screenwriter: the sub-director with the set pieces. The Director's other scenes come up by chance, out of whatever is going on. These
// were written beforehand, and wait until the city has everybody that they need. Chance decides if one begins, and after that it goes on.
// It names no story: they are in `data/`, and shelves.ts has the list.
import { director, SubDirector, type Pitch, type Scene } from '../../director';
import { free, me, type Ctx, type Part } from '../kit';
import { canBegin, moveOn, scenesNow, STORIES } from './kit';
import { SET_PIECES } from './shelves';

export { SET_PIECES };
/** The days that a new life is left alone. Then, for the long ones and for the small ones: how likely it is in any month that one could begin,
 *  the days since the last of its kind, and the days since any at all. */
const SETTLE = 150, PACE = { big: { chance: 0.12, rest: 700, quiet: 120 }, small: { chance: 0.08, rest: 420, quiet: 150 } };

class Screenwriter extends SubDirector {
  readonly name = 'the Screenwriter';
  readonly claim = 5;   // it has thrown its own dice already, and it isn't often that it could
  /** Which kinds it could have this month. */
  private now = { big: false, small: false };
  scenes(): Scene[] { return SET_PIECES.flatMap((s) => s.scenes()); }
  ready(c: Ctx) {
    const { w } = c; if (!w.v2 || !free(w, me(w))) return false;
    const x = scenesNow(w); x.since ??= w.day;
    // one that sleeps for years doesn't keep the others out
    const quiet = !x.open.some((r) => !STORIES.get(r.story)?.def.beside && (r.next === undefined || r.day - w.day < 150)) && w.day - x.since >= SETTLE, big = w.day - (x.last ?? -1e6), small = w.day - (x.small ?? -1e6), last = Math.min(big, small);
    const may = (p: typeof PACE.big, since: number) => quiet && since >= p.rest && last >= p.quiet && c.rng.chance(p.chance);
    this.now = { big: may(PACE.big, big), small: may(PACE.small, small) }; return this.now.big || this.now.small;
  }
  pitches(c: Ctx): Pitch[] { return SET_PIECES.filter((s) => (s.def.small ? this.now.small : this.now.big) && canBegin(c, s)).map((s) => ({ scene: s, weight: s.def.weight ?? 1, size: s.def.small ? 0.4 : 0.8, matters: s.def.small ? 0.4 : 0.8 })); }
  chosen(c: Ctx, p: Pitch) { const x = scenesNow(c.w); if (SET_PIECES.some((s) => s === p.scene && s.def.small)) x.small = c.w.day; else x.last = c.w.day; }
}
export const scenes: Part = {
  key: 'scenes', wire: () => director.hire(new Screenwriter()), day: moveOn,
  // whoever is in one, and whoever was in one that he has lived through: they may come back
  keep: (w) => [...(w.v2?.scenes?.open ?? []), ...(w.v2?.scenes?.past ?? []).filter((r) => r.you === w.player.charId)].flatMap((r) => Object.values(r.cast).map(Number).filter((n) => w.people[n] !== undefined)),
};
