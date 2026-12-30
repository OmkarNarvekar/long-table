// How somebody comes to have the drawer with his name on it: a person with a career in front of them, and a page to begin with.
import type { Cast } from '../../director';
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { me, P, type Ctx, type Person } from '../kit';
import { annexOf } from './state';
import type { AnnexV2 } from './types';

export const WHY: Record<AnnexV2['how'], string> = { caught: 'Eleven people were asked, and they all had one name in common.', asked: 'One truck turned round.', knew: 'One truck turned round on a Tuesday. Nobody telephoned until Sunday.' };

/** Whoever has the job of coming to see him. It's somebody with a career in front of them, so it lasts for years. */
export function contactFor(c: Ctx): Person {
  const { w, rng } = c, hood = me(w).hood, house = newHouseFor(c, 'anglo', hood);
  const p = makePerson(c, { sex: rng.chance(0.5) ? 'm' : 'f', age: rng.int(31, 39), heritage: 'anglo', houseId: house.id, last: house.name, hood, tier: 'full', role: 'clerk' });
  house.head = p.id; return p;
}
export function drawerFor(c: Ctx, how: AnnexV2['how'], stands: AnnexV2['stands'] = 'new'): AnnexV2 {
  const p = contactFor(c); return (c.w.v2!.annex = { contact: p.id, since: c.w.day, how, stands, owed: 0, did: 0, file: [{ d: c.w.day, t: WHY[how] }], on: [] });
}
/** For the Back Room and the checks: they've been to his kitchen already, and it went well. A story about them needs that before it can begin. */
export function acquainted(c: Ctx): void {
  const a = annexOf(c.w) ?? drawerFor(c, 'asked', 'working'); if (a.stands === 'new' || a.stands === 'cool') a.stands = 'working';
}
/** The same person, as a story's cast has them: { contact: 12 }. */
export const contactNow = (c: Ctx): Cast => { const a = annexOf(c.w); return a && P(c.w, a.contact) ? { contact: a.contact } : {}; };
