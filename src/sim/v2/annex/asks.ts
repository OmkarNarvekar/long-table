// What the Annex asks him for, once they've been in his kitchen and he didn't show them the door. They don't ask often. Each is a set piece
// (scenes/kit.ts), it belongs to the years in which a small office of the state would have needed somebody like him, and it's worth a door.
// A new one is a file in `data/asks/`, and its name here.
import { P, free, me, type Ctx, type World } from '../kit';
import { canBegin, scenesNow, type Story } from '../scenes/kit';
import type { Shelf } from '../scenes/shelves';
import { AIRFIELD } from './data/asks/airfield';
import { EAR } from './data/asks/ear';
import { FARAWAY } from './data/asks/faraway';
import { FREIGHT } from './data/asks/freight';
import { PORT } from './data/asks/port';
import { VILLAGE } from './data/asks/village';
import { WONTBETOLD } from './data/asks/wonttold';
import { annexOf } from './state';

export const ASKS: readonly Story[] = [FREIGHT, VILLAGE, EAR, FARAWAY, WONTBETOLD, AIRFIELD, PORT];
export const ASKS_SHELF: Shelf = { key: 'asks', label: 'THE ANNEX: WHAT THEY ASK FOR', tip: 'Once they know you, they come back, a few times in a century. The visit is arranged for you, if they haven\'t been.', stories: ASKS };

/** Days between two of them, and the chance in a month that they've thought of him, when there's something that they'd want. */
const REST = 1250, OFTEN = 0.14;
/** They'd come to him with it: he's on terms with them, and whoever has his drawer is alive and about. */
export const onTerms = (w: World) => { const a = annexOf(w), p = a && P(w, a.contact); return !!a && (a.stands === 'working' || a.stands === 'even') && free(w, p) && free(w, me(w)); };
export function mightAsk(c: Ctx): boolean {
  const { w } = c, a = annexOf(w); if (!a || !onTerms(w) || w.day - Math.max(a.asked ?? -1e6, a.since + 120) < (a.asked === undefined ? 0 : REST)) return false;
  return !scenesNow(w).open.some((r) => r.next === undefined || r.day - w.day < 60) && c.rng.chance(OFTEN);
}
export const asksNow = (c: Ctx) => ASKS.filter((s) => canBegin(c, s));
