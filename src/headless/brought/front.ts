// The letters about a place with a front and a back, for the check of the cards (cards.ts): the player is given one of his outfit's, with a
// real shop put in front of it.
import type { Cast } from '../../sim/director';
import { shopsFor } from '../../sim/data/shops';
import { FRONT_CARDS } from '../../sim/cards/front';
import { frontAct } from '../../sim/places/front';
import { keptAt } from '../../sim/places/kept';
import type { Person } from '../../sim/types';
import { yearOf } from '../../sim/calendar';
import { director } from '../../sim/director';
import type { Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
/** A place of his with a shop in front, and `hits` raids on the licence. */
function given(c: Ctx, p: Person, hits: number): string | undefined {
  const { w } = c, y = yearOf(w.day); if (p.outfitId === null) return undefined;
  for (const v of w.venues) v.shop = undefined;
  const v = c.rng.shuffle(w.venues.filter((x) => x.owner === p.outfitId && x.racket && !(x.closedUntil! > w.day) && !(x.turning! > w.day) && shopsFor(x.kind, y).length))[0]; if (!v) return undefined;
  p.wealth += 50000; v.barred = undefined; frontAct(c, v, 'shop', (t) => t, c.rng.pick(shopsFor(v.kind, y)).key); if (!v.shop) return undefined;
  v.shop.custom = 200; v.shop.name = 60; for (let i = 0; i < hits; i++) v.shop.hits.push(w.day - 20 - i * 300); return `v${v.id}`;
}
export const BROUGHT: Record<string, Bring> = {
  front_raided: (c, p, n) => { const place = given(c, p, 1 + (n % 2)), who = place && keptAt(c.w, place)?.keeper?.id; return place && who !== undefined && who !== '' ? { place, who } : undefined; },
  front_licence: (c, p, n) => { const place = given(c, p, 0), k = place && keptAt(c.w, place); return k ? { place: k.place, ...(n % 2 && k.keeper ? { who: k.keeper.id } : {}) } : undefined; },
  ...Object.fromEntries(FRONT_CARDS.filter((x) => x.def.every !== undefined).map((card): [string, Bring] => [card.id, (c, p, n) => (given(c, p, n % 2) ? director.office.fill(c, card, {}) : undefined)])),
};
