// What the Annex can open for somebody. They pay in these, and never in money. Each is a door that only opens when there's something behind it.
import { releaseFromPrison } from '../../prison';
import { nm } from '../../text';
import type { Person } from '../../types';
import { ensureIndex, isInside, kinWord, tieWord } from '../../world';
import { era, lim, me, mine, orgOf, pay, type Ctx, type World } from '../kit';
import { gameOf } from '../small';

export interface Door { key: string; label: (c: Ctx) => string; hint: string; open: (w: World) => boolean; run: (c: Ctx) => string }
/** Somebody of his who is inside: his family first, and then his own people. */
export function inside(w: World): Person | undefined {
  const p = me(w), friends = new Set((w.v2?.small ? gameOf(w).friends : []).map((f) => f.id)), near = (q: Person) => (kinWord(w, p, q) ? 3 : q.capo === p.id || q.sponsor === p.id ? 2 : friends.has(q.id) ? 2 : p.outfitId !== null && q.outfitId === p.outfitId ? 1 : 0);
  return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.id !== p.id && isInside(w, q) && near(q) > 0).sort((a, b) => near(b) - near(a) || a.id - b.id)[0];
}
export const DOORS: readonly Door[] = [
  {
    key: 'drawer', label: () => '"There\'s a drawer at the precinct with my name on it."', hint: 'What the police have heard about you, and most of what they\'ve heard about your outfit, is mislaid.',
    open: (w) => { const o = mine(w), g = o && orgOf(w, o); return (me(w).heat ?? 0) > 5 || !!g && g.noise.jobs + g.noise.rackets > 6; },
    run: (c) => { const o = mine(c.w), p = me(c.w); if (o) { const g = orgOf(c.w, o); g.noise.jobs = lim(g.noise.jobs * 0.25); g.noise.rackets = lim(g.noise.rackets * 0.25); } p.heat = (p.heat ?? 0) * 0.2; return 'There was a small flood at the precinct. It got into one drawer, and a sergeant mopped it up himself.'; },
  },
  {
    key: 'gate', label: (c) => `"I've got somebody inside. ${nm(inside(c.w)!)}."`, hint: 'Home by the end of the week, and nobody will say why.', open: (w) => !!inside(w),
    run: (c) => { const p = inside(c.w); if (!p) return 'There was nobody to let out.'; const kin = tieWord(c.w, me(c.w), p); releaseFromPrison(c, p, 'dropped'); return `They called out ${nm(p)}'s name in the yard on Thursday, and nobody could find the piece of paper that said why ${p.sex === 'm' ? 'he' : 'she'} was there. Your ${kin} walked home in prison shoes.`; },
  },
  {
    key: 'contract', label: () => '"I could use some honest work, with a stamp on it."', hint: 'Coal for a government building, at a price that nobody looked at.', open: () => true,
    run: (c) => { pay(c.w, era(c.w, 420), 'coal for a government building'); return 'It was forty tons of coal, for a building that has steam heat. The cheque had an eagle on it. The man at the bank stood up when he saw it.'; },
  },
];
export const doorsNow = (w: World) => DOORS.filter((d) => d.open(w));
