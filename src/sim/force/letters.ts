// The Department's letters, put in the Director's hands at startup (see wire.ts): a captain's (captains.ts), the hunt's (hunt-letters.ts),
// the talk (talk.ts) and the race for the chair (chair.ts). And the one promise that can be made to a captain.
import { director } from '../director';
import { isInside, P } from '../world';
import { He, he, him, nm } from '../text';
import { members } from '../outfits';
import { registerWords } from '../talk/kit';
import { callHim, dealOf, deskById, holderOf, lim, mine, note, preOf, seePre } from './kit';
import { CAPTAIN_LETTERS } from './captains';
import { HUNT_LETTERS } from './hunt-letters';
import { TALK_LETTERS } from './talk';
import { RACE_LETTERS } from './chair';

export function wireForceLetters() {
  director.add(...CAPTAIN_LETTERS, ...HUNT_LETTERS, ...TALK_LETTERS, ...RACE_LETTERS);
  // an arrest he was promised, by a day he will remember
  registerWords([{
    what: 'fp_arrest', size: 2,
    text: (w, y) => { const h = P(w, y.to); return `to bring ${h ? him(h) : 'him'} an arrest`; },
    kept: (w, y) => { const s = deskById(w, y.ref), z = s && seePre(w, s); return !!z && z.who === y.to && (z.gave ?? -1) >= y.day; },
    void: (w, y) => { const s = deskById(w, y.ref); return !s || s.holder !== y.to; },
    onBroken: (c, y) => {
      const { w, rng } = c, s = deskById(w, y.ref), h = s && holderOf(w, s), m = mine(w);
      if (!s || !h || !m) return;
      const d = dealOf(w, s); if (d) d.trust = lim(d.trust - 22);
      const who = members(w, m.o).filter((q) => q.id !== m.p.id && q.houseId !== m.p.houseId && !isInside(w, q) && (q.rank === 'associate' || q.rank === 'soldier') && (m.top || q.sponsor === m.p.id || q.capo === m.p.id || q.pledge?.to === m.p.id))[0];
      if (who) { who.prisonUntil = w.day + rng.int(90, 160); w.metrics.arrests++; preOf(w, s).need = lim(preOf(w, s).need - 30); note(w, `You owed ${callHim(h)} an arrest. ${He(h)} waited until the day, and then ${he(h)} took ${nm(who)}.`, s.id); }
    },
  }]);
}
