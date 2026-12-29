// What can happen to somebody who keeps a shop: one letter for each row of the deck.
import { Card } from '../../cards/card';
import { director } from '../../director';
import { yearOf, type Ctx } from '../kit';
import { DECK } from './data/deck';
import { honestOf } from './state';

/** Something that happens to a shopkeeper. It's told only while he keeps to it. */
export class Happening extends Card {
  constructor(readonly key: string) { const d = DECK[key]; super(`v2_h_${key}`, { ...d, needs: ['a shop', ...(d.needs ?? [])] }); }
  open_(c: Ctx): boolean { const { w } = c, d = DECK[this.key], y = yearOf(w.day), h = honestOf(w)!, last = h.had[this.key]; return (!d.years || (y >= d.years[0] && y <= d.years[1])) && (last === undefined || w.day - last > (d.every ?? 40) * 30.44) && (d.when?.(w) ?? true); }
}
export const HAPPENINGS = Object.keys(DECK).map((k) => new Happening(k));
/** One of them, today, if the city has the people for it. */
export function happen(c: Ctx, key: string): boolean { const x = HAPPENINGS.find((q) => q.key === key), cast = x && director.office.fill(c, x); if (!x || !cast) return false; const n = c.w.pending.length; director.bring(c, x.id, cast, true); return c.w.pending.length > n; }
