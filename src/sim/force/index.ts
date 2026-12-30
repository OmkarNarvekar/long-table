// The Department's month, and its wiring. What is in this folder is listed at the top of kit.ts.
import type { Ctx } from '../world';
import { has, isAlive } from '../world';
import { Caller } from '../directors/caller';
import { casesAgainst } from '../law';
import { endWord, openWords } from '../talk/word';
import { WORDS } from '../talk/kit';
import { seatOfPerson } from '../seats';
import { dealOf, desks, forceOf, holderOf, mine, note, POLICE_SEATS, sideCounts, sideOf } from './kit';
import { lawmanHurt } from './response';
import { precinctsMonthly } from './precinct';
import { huntMonthly, POLICEMEN } from './hunt';
import { othersMove } from './moves';
import { chairMonthly, wireChair } from './chair';
import { wireForceLetters } from './letters';
import { serviceHooks } from '../troubles/services';
import { quits } from './services';

/** Months a file can sit before the player notices somebody asking about him. */
const NOTICED = 95;

export function forceMonthly(c: Ctx, month: number) {
  if (month === 0 || forceOf(c.w).deed === undefined) threeSides(c);
  precinctsMonthly(c, month);
  huntMonthly(c);
  chairMonthly(c);
  if (month % 3 === 1) othersMove(c);
  promised(c);
  hurtMen(c);
  warned(c);
}

/** There is somebody on every side of the argument, two desks at the least. They come from the men nobody could place. */
function threeSides(c: Ctx) {
  const { w } = c, n = sideCounts(w);
  for (const [side, trait] of [['front', 'climber'], ['school', 'honest']] as const) {
    if (n[side] >= 2) continue;
    for (const s of c.rng.shuffle([...desks(w)])) {
      const h = holderOf(w, s);
      if (!h || h.career || h.outfitId !== null || sideOf(h) !== 'friday' || has(h, 'crooked') || dealOf(w, s) || Object.keys(s.payroll).length) continue;
      h.traits.push(trait);
      if (++n[side] >= 2) break;
    }
  }
}

/** A policeman who was beaten up any other way, in an alley or from the dossier page, is still a policeman. */
function hurtMen(c: Ctx) {
  const { w } = c, f = forceOf(w), from = f.deed ?? w.day - 31;
  for (const d of w.deeds) {
    if (d.day <= from || (d.act !== 'beating' && d.act !== 'tried_to_kill')) continue;
    const q = w.people[d.target], by = w.people[d.actor], s = seatOfPerson(w, d.target);
    if (q && by && by.outfitId !== null && q.outfitId === null && (POLICEMEN.has(q.role) || (s && POLICE_SEATS.has(s.kind)))) lawmanHurt(c, { hood: q.hood, outfit: by.outfitId, by, cop: q, dead: false });
  }
  f.deed = w.day;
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
const smelled = (c: Ctx, saint: boolean) => {
  const { w } = c, m = mine(w);
  return m && casesAgainst(w, m.o.id).find((v) => !v.knownBy.includes(m.o.id) && w.day - v.started >= (saint ? 0 : NOTICED) && !(w.player.cool ?? {})[`fsmell:${v.id}`]);
};
const friendly = (c: Ctx) => (c.w.player.cool?.fsaint ?? 0) > c.w.day;
/** A friend downtown who hears his name said (threads/file.ts and blue.ts) does not wait for the butcher. */
function warned(c: Ctx) {
  const { w } = c, m = mine(w), inv = friendly(c) && smelled(c, true);
  if (!m || !inv) return;
  inv.knownBy.push(m.o.id); (w.player.cool ??= {})[`fsmell:${inv.id}`] = w.day + 3000;
  note(w, `There is a new file on ${m.o.name}. Your friend downtown came in for coffee and told you so before the ink was dry.`);
}
export const FILE_CALLS = new Caller('the files downtown', {
  often: 0.55, alone: 0.5,
  offers: (c) => { const { w } = c, inv = friendly(c) ? undefined : smelled(c, false); return inv ? [{ kind: 'fp_smell', with: { inv: inv.id }, matters: 0.8, taken: () => { (w.player.cool ??= {})[`fsmell:${inv.id}`] = w.day + 3000; } }] : []; },
});

export function wireForce() { wireForceLetters(); wireChair(); serviceHooks.police = quits; }
