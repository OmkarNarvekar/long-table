// The letters about the player's people inside the system, for the check of the cards (cards.ts): he is given a few, on different rungs.
import type { Cast } from '../../sim/director';
import { director } from '../../sim/director';
import { PLACED_CARDS } from '../../sim/cards/placed';
import { LADDER_KEYS, LADDERS } from '../../sim/placed/data';
import { enter, hopefuls, chairFor } from '../../sim/placed/climb';
import { placed } from '../../sim/placed/kit';
import type { Ladder, Person, Placed } from '../../sim/types';
import type { Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
/** Six of them, one on each ladder, or all on the one that is asked for. */
export function given(c: Ctx, _p: Person, n: number, only?: Ladder): Placed[] {
  const { w } = c; w.placed = undefined; w.people[w.player.charId].wealth += 20000;
  hopefuls(w).filter((h) => h.p.outfitId === null).slice(0, 6).forEach((h, i) => {
    const path = only ?? LADDER_KEYS[(i + n) % LADDER_KEYS.length], m = enter(c, h.p, path, 'fee'); if (!m) return;
    const top = LADDERS[path].rungs.findIndex((r) => r.seat) - 1;
    m.rung = 1 + ((i + n) % top); h.p.role = LADDERS[path].rungs[m.rung].role; m.record = 20 + i * 12; m.talk = 20 + i * 8; m.bent = i % 2 ? 40 : 10; m.tie = 30 + i * 10; m.since = w.day - (i ? 900 : 100); m.from = w.day - 4000;
  });
  return placed(w);
}
export const BROUGHT: Record<string, Bring> = {
  placed_list: (c, p, n) => { const m = given(c, p, n)[n % 5]; if (!m) return undefined; m.list = c.w.day + 80; return { who: m.who }; },
  placed_post: (c, p, n) => { const m = given(c, p, n, 'police')[0]; if (!m) return undefined; m.rung = 3; c.w.people[m.who].role = 'detective'; return chairFor(c.w, m) ? { who: m.who } : undefined; },
  placed_seen: (c, p, n) => { const m = given(c, p, n)[n % 5]; return m && { who: m.who }; },
  ...Object.fromEntries(PLACED_CARDS.filter((x) => x.def.every !== undefined).map((card): [string, Bring] => [card.id, (c, p, n) => (given(c, p, n).length ? director.office.fill(c, card, {}) : undefined)])),
};
