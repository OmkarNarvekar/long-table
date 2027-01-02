// The letters about supply lines, for the check of the cards (cards.ts): the player is given places in a row, joined up, with somebody carrying.
import { SUPPLY_CARDS } from '../../sim/cards/supply';
import { NAMED_CARDS } from '../../sim/cards/supply/named';
import { FAMOUS } from '../../sim/data/named';
import { LINKS } from '../../sim/data/links';
import { director, type Cast } from '../../sim/director';
import { houseAct } from '../../sim/house';
import { couldCarry } from '../../sim/supply/acts';
import type { Person } from '../../sim/types';
import type { Ctx } from '../../sim/world';

/** Three of his outfit's places in a row, whatever the trades. */
function given(c: Ctx, p: Person, n: number, carried: boolean, named: boolean): boolean {
  const { w } = c; if (p.outfitId === null) return false;
  p.prisonUntil = undefined; p.inside = undefined; w.player.supply = undefined; for (const v of w.venues) if (v.book) v.book.on = false;
  const vs = w.venues.filter((v) => v.owner === p.outfitId && v.hood >= 0).sort((a, b) => Number(b.hood === p.hood) - Number(a.hood === p.hood)).slice(0, 3); if (vs.length < 3) return false;
  const joins = LINKS.filter((x) => LINKS.some((l) => l.a === x.b || l.b === x.a)), k = joins[(n * 7) % joins.length], next = LINKS.find((l) => l.a === k.b) ?? LINKS.find((l) => l.b === k.a)!, three = FAMOUS.filter((f) => f.trades.length === 3), f = three[n % three.length], row = named ? f.trades : next.a === k.b ? [k.a, k.b, next.b] : [next.a, k.a, k.b];
  w.player.names = named ? { [f.key]: { m: 40, best: 2, since: w.day - 400 } } : undefined;
  vs.forEach((v, i) => { v.racket = row[i]; v.hood = p.hood; v.closedUntil = undefined; v.turning = undefined; v.manager = undefined; w.player.ap = 60; houseAct(c, v.id, 'take'); });
  w.player.supply = { next: 2, lines: [{ id: 1, since: w.day - 400, v: vs.map((v) => v.id), j: [0, 1].map(() => ({ since: w.day - 400, run: 13 })) }] };
  const l = w.player.supply.lines[0]; if (carried) l.j.forEach((x, i) => { x.who = couldCarry(w, l, i)[0]?.id; });
  return vs.every((v) => v.book?.on);
}
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = Object.fromEntries(SUPPLY_CARDS.map((card) => [card.id, (c: Ctx, p: Person, n: number) => { for (let i = 0; i < 6; i++) if (given(c, p, n + i, card.id !== 'st_supply_eager', NAMED_CARDS.some((x) => x.id === card.id))) { const x = director.office.fill(c, card, {}); if (x) return x; } return undefined; }]));
