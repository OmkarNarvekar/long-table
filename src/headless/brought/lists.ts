// The letters about the people who pay, for the check of the cards (cards.ts): the player is given a round, or a book of people who owe, with
// somebody on it who is behind, somebody who is nearly clear, somebody who likes him, and somebody who has begun to talk.
import type { Cast } from '../../sim/director';
import { director } from '../../sim/director';
import { LIST_CARDS } from '../../sim/cards/lists';
import { houseAct } from '../../sim/house';
import { peopleOf, type ListKind, type People } from '../../sim/lists';
import type { Person } from '../../sim/types';
import { RACKETS } from '../../sim/data/rackets';
import { isAlive, P, type Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
function given(c: Ctx, p: Person, kind: ListKind, n: number): People | undefined {
  const { w } = c; if (p.outfitId === null) return undefined;
  for (const v of w.venues) { v.names = undefined; if (v.book) v.book.on = false; }
  const r = Object.values(RACKETS).find((x) => x.list === kind)!, all = w.venues.filter((x) => x.owner === p.outfitId && x.hood >= 0).sort((a, b) => Number(b.hood === p.hood) - Number(a.hood === p.hood) || b.tier - a.tier);
  for (const v of all) {
    v.racket = r.key; v.turning = undefined; v.closedUntil = undefined; v.manager = p.id; p.prisonUntil = undefined; p.inside = undefined; w.player.ap = 60; houseAct(c, v.id, 'take'); if (!v.book?.on) continue;
    const l = peopleOf(w, v)!; l.begin(c); if (l.xs.length < 3) continue;
    for (const y of l.could()) if (l.xs.length < l.most) l.xs.push(y);
    l.xs.forEach((x, i) => { x.late = i % 2 ? 3 : 0; x.like = i % 3 ? 70 : 12; if (i === n % l.xs.length) x.talks = w.day - 9; if (i % 3 === 2 && x.owed) x.owed = 14; });
    return l;
  }
  return undefined;
}
export const BROUGHT: Record<string, Bring> = {
  debt_widowed: (c, p, n) => {
    const l = given(c, p, 'loans', n), { w } = c; if (!l) return undefined;
    const pair = c.rng.shuffle(Object.values(w.people).filter((q) => isAlive(q) && q.outfitId === null && q.houseId !== p.houseId && isAlive(P(w, q.spouse)) && P(w, q.spouse)!.outfitId === null))[0]; if (!pair) return undefined;
    pair.died = w.day - 3; return { who: pair.spouse!, dead: pair.id, venue: l.v.id, sum: 85, owed: 60, why: 'coal' };
  },
  ...Object.fromEntries(LIST_CARDS.filter((x) => x.def.every !== undefined).map((card): [string, Bring] => [card.id, (c, p, n) => (given(c, p, card.id.startsWith('st_round') || (card.id === 'st_list_notebook' && n % 2) ? 'round' : 'loans', n) ? director.office.fill(c, card, {}) : undefined)])),
};
