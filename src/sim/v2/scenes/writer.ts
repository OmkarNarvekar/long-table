// The Screenwriter: the sub-director with the set pieces. The Director's other scenes come up by chance, out of whatever is going on. These
// were written beforehand, and wait until the city has everybody that they need. Chance decides if one begins, and after that it goes on.
// It names no story: they are in `data/`, and a new one is one more line in SET_PIECES.
import { director, SubDirector, type Pitch, type Scene } from '../../director';
import { free, me, type Ctx, type Part } from '../kit';
import { BARRELS } from './data/barrels';
import { COLDCASE } from './data/coldcase';
import { INNOCENT } from './data/innocent';
import { ISLE } from './data/island';
import { MOUNTAINS } from './data/mountains';
import { RECORDING } from './data/recording';
import { RETURNED } from './data/returned';
import { SEATING } from './data/seating';
import { VERSIONS } from './data/versions';
import { WATER } from './data/water';
import { canBegin, moveOn, scenesNow, type Story } from './kit';

export const SET_PIECES: readonly Story[] = [BARRELS, RECORDING, WATER, VERSIONS, RETURNED, INNOCENT, COLDCASE, SEATING, MOUNTAINS, ISLE];
/** How likely it is in any month that one could begin, the days a new life is left alone, and the days between the last one and the next. */
const CHANCE = 0.12, SETTLE = 150, REST = 700;

class Screenwriter extends SubDirector {
  readonly name = 'the Screenwriter';
  readonly claim = 5;   // it has thrown its own dice already, and it isn't often that it could
  scenes(): Scene[] { return SET_PIECES.flatMap((s) => s.scenes()); }
  ready(c: Ctx) {
    const { w } = c; if (!w.v2 || !free(w, me(w))) return false;
    const x = scenesNow(w); x.since ??= w.day;
    // one that sleeps for years doesn't keep the others out
    return !x.open.some((r) => r.next === undefined || r.day - w.day < 150) && w.day - x.since >= SETTLE && w.day - (x.last ?? -1e6) >= REST && c.rng.chance(CHANCE);
  }
  pitches(c: Ctx): Pitch[] { return SET_PIECES.filter((s) => canBegin(c, s)).map((s) => ({ scene: s, weight: s.def.weight ?? 1, size: 0.8, matters: 0.8 })); }
  chosen(c: Ctx) { scenesNow(c.w).last = c.w.day; }
}
export const scenes: Part = {
  key: 'scenes', wire: () => director.hire(new Screenwriter()), day: moveOn,
  keep: (w) => (w.v2?.scenes?.open ?? []).flatMap((r) => Object.values(r.cast).map(Number).filter((n) => w.people[n] !== undefined)),
};
