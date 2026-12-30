// The Annex: a small office of the state that has no name on the door. It hears that somebody has been noticed (the word
// `noticed`), whoever called it out and whatever it was about, and some weeks later there's a person in his kitchen. After that they may come
// back for something, a few times in a century (asks.ts).
import { director, SubDirector, type Cast, type Pitch, type Scene, type Word } from '../../director';
import { nm } from '../../text';
import { age, isAlive, skill } from '../../world';
import { acts, me, offers, P, yearOf, type Ctx, type Part, type Z } from '../kit';
import { begin } from '../scenes/kit';
import { ASKS, asksNow, mightAsk } from './asks';
import { VISIT } from './data/visit';
import { DOORS, doorsNow } from './doors';
import { contactFor, drawerFor, WHY } from './meet';
import { annexOf, written } from './state';

/** Most people who are noticed are never told. Somebody only comes for a person who's worth the tram fare: one who has something of theirs, or was
 *  too good to be caught, or has grown big enough to matter. The rest never hear that there was a drawer. */
function worth(c: Ctx, x: Cast): boolean {
  const p = me(c.w), theirs = x.memo !== undefined ? 0.3 : x.printed || x.warned ? 0.12 : 0;
  const size = p.rank === 'boss' ? 0.3 : p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo' ? 0.2 : 0, wits = (skill(p, 'cunning') + skill(p, 'presence')) * 0.012;
  return c.rng.chance({ knew: 0.4, asked: 0.3, caught: 0.05 }[x.how as 'knew'] + theirs + size + wits);
}
class Annex extends SubDirector {
  readonly name = 'the Annex';
  readonly claim = 5;   // it has thrown its own dice, and asks once in some years
  scenes(): Scene[] { return [VISIT, ...ASKS].flatMap((s) => s.scenes()); }
  ready(c: Ctx) { return mightAsk(c) && asksNow(c).length > 0; }
  pitches(c: Ctx): Pitch[] { return asksNow(c).map((scene) => ({ scene, weight: 1, size: 0.6, matters: 0.7 })); }
  chosen(c: Ctx) { const a = annexOf(c.w); if (a) a.asked = c.w.day; }
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about; if (word.what !== 'noticed' || !w.v2 || !x) return undefined;
    const how = (['caught', 'asked', 'knew'].includes(String(x.how)) ? x.how : 'asked') as 'caught' | 'asked' | 'knew', had = annexOf(w);
    if (had) { written(w, WHY[how]); return undefined; }
    if (!x.sure && !worth(c, x)) return undefined;
    const { contact } = drawerFor(c, how);
    if (!begin(c, VISIT, { ...x, how, contact }, c.rng.int(16, 34))) { w.v2.annex = undefined; return undefined; }
    return { contact };
  }
}

acts('an', {
  door: {
    label: 'Ask for a door', hint: 'They owe you one. Say which.', hours: 1, tip: 'The Annex pays in doors: a drawer that\'s mislaid, a gate that opens, a contract that nobody looked at. Each thing that you do for them is worth one, and you can save it.',
    can: (z) => { const a = annexOf(z.w); return !a || !a.owed ? '' : !isAlive(P(z.w, a.contact)) ? 'There\'s nobody at that number.' : undefined; },
    subs: (z) => doorsNow(z.w).map((d) => ({ key: d.key, label: d.label(z.c).replace(/"/g, ''), hint: d.hint })),
    run: (z, _t, a) => { const d = DOORS.find((q) => q.key === a), x = annexOf(z.w)!; if (!d) return ''; x.owed--; written(z.w, 'Asked for a door, and got it.'); return d.run(z.c); },
  },
});

const STANDS = { new: 'They\'ve been to see you once', working: 'You do small things for each other', even: 'You could each ruin the other\'s week', cool: 'You showed them the door' } as const;
/** What the page about the law shows. Nothing, until somebody has sat in his kitchen. */
export function annexView(z: Z) {
  const a = annexOf(z.w), p = a && P(z.w, a.contact); if (!a || !p || !z.w.v2?.scenes) return undefined;
  if (a.stands === 'new' && z.w.v2.scenes.open.some((r) => r.story === VISIT.id && !r.at)) return undefined;
  return { who: p.id, alive: isAlive(p), since: yearOf(a.since), stands: STANDS[a.stands], owed: a.owed, did: a.did, file: [...a.file].reverse().map((l) => ({ y: yearOf(l.d), t: l.t })), on: [...a.on].reverse().map((l) => ({ y: yearOf(l.d), t: l.t })), acts: offers(z, 0, 'an.door') };
}
/** The one who used to come has died, or grown old. Somebody else has the drawer now, and has read it. */
function handedOn(c: Ctx) {
  const a = annexOf(c.w), was = a && P(c.w, a.contact); if (!a || !was || (isAlive(was) && age(c.w, was) < 66)) return;
  const p = contactFor(c); a.contact = p.id; a.since = c.w.day; written(c.w, `${nm(was)} left the drawer to ${nm(p)}.`);
}
export const annex: Part = { key: 'annex', wire: () => director.hire(new Annex()), year: handedOn, keep: (w) => (w.v2?.annex ? [w.v2.annex.contact] : []) };
