// The Department's month, and its wiring. What is in this folder is listed at the top of kit.ts.
import type { Ctx } from '../world';
import { isAlive } from '../world';
import { raise } from '../events';
import { casesAgainst } from '../law';
import { endWord, openWords } from '../talk/word';
import { WORDS } from '../talk/kit';
import { mine } from './kit';
import { precinctsMonthly } from './precinct';
import { huntMonthly } from './hunt';
import { othersMove } from './moves';
import { chairMonthly, wireChair } from './chair';
import { wireForceLetters } from './letters';

/** Months a file can sit before the player notices somebody asking about him. */
const NOTICED = 95;

export function forceMonthly(c: Ctx, month: number) {
  precinctsMonthly(c, month);
  huntMonthly(c);
  chairMonthly(c);
  if (month % 3 === 1) othersMove(c);
  promised(c);
  smell(c);
}

/** An arrest promised by a day: kept the moment it is brought, broken when the day goes by. */
function promised(c: Ctx) {
  const { w } = c;
  for (const x of openWords(w)) {
    if (x.what !== 'fp_arrest') continue;
    const d = WORDS.fp_arrest, by = w.people[x.by], to = w.people[x.to];
    if (!isAlive(by) || !isAlive(to) || d.void?.(w, x)) endWord(c, x, 'void');
    else if (d.kept?.(w, x)) endWord(c, x, 'kept');
    else if (w.day >= x.due) endWord(c, x, 'broken');
  }
}

/** Nobody can keep a file secret from the butcher. Three months in, the player hears that somebody has been asking. */
function smell(c: Ctx) {
  const { w, rng } = c, m = mine(w);
  if (!m || w.pending.length > 1) return;
  const inv = casesAgainst(w, m.o.id).find((v) => !v.knownBy.includes(m.o.id) && w.day - v.started >= NOTICED && !(w.player.cool ?? {})[`fsmell:${v.id}`]);
  if (!inv || !rng.chance(0.5)) return;
  (w.player.cool ??= {})[`fsmell:${inv.id}`] = w.day + 3000;
  raise(c, 'fp_smell', { inv: inv.id });
}

export function wireForce() { wireForceLetters(); wireChair(); }
