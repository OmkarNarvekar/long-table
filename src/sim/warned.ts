// Word of a move against the player's own people reaches him as a letter, the day that the watch hears of it, and not only as a mark on the
// map. A takeover of a place that the Corner looks after is the Corner's to tell (`cn_raid`); any other is `move_heard` (cards/rivals/moves.ts).
import { raidHeard } from './corner/raids';
import { crewMen } from './crews';
import { raise } from './events';
import { SEES } from './cards/rivals/met';
import type { OpIntel, Operation, Outfit, Venue, World } from './types';
import { watchHooks } from './watch';
import { isAlive, P, skill, type Ctx } from './world';

/** Is it any business of his? He sits at the top, or he runs the place, or whoever runs it answers to him. */
export function concerns(w: World, v: Venue): boolean {
  const pl = w.people[w.player.charId];
  if (!pl || !isAlive(pl) || pl.outfitId === null || v.owner !== pl.outfitId) return false;
  return pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || v.manager === pl.id || (v.manager !== undefined && crewMen(w, pl.id).some((p) => p.id === v.manager));
}

function heard(c: Ctx, op: Operation, it: OpIntel) {
  const { w } = c, v = w.venues.find((x) => x.id === op.venue);
  if (w.player.auto || !v || (op.kind !== 'takeover' && op.kind !== 'bombing')) return;
  if (raidHeard(c, op, it.certain ? 2 : 1)) return;
  if (concerns(w, v)) raise(c, 'move_heard', { op: op.id });
}
/** The other way about: another outfit has got wind of a piece of his own outfit's work. Is it his business (`kin`: one of his own house leads it),
 *  and is he sharp enough to see it in time, or has he somebody leading it who is? Then it's `move_met` (cards/rivals/met.ts), and something can be
 *  done about it. False: he isn't told this way. */
function met(c: Ctx, op: Operation, them: Outfit, kin: boolean): boolean {
  const { w } = c, pl = w.people[w.player.charId], lead = P(w, op.leader);
  if (w.player.auto || !isAlive(pl) || pl.outfitId !== op.outfit || !isAlive(lead)) return false;
  const top = pl.rank === 'boss' || (pl.rank === 'underboss' && lead.rank !== 'boss'), his = top || crewMen(w, pl.id).some((p) => p.id === lead.id);
  if (!kin && !his && pl.rank !== 'underboss') return false;
  if (skill(pl, 'cunning') < SEES && !(his && skill(lead, 'cunning') >= SEES)) return false;
  raise(c, 'move_met', { op: op.id, them: them.id });
  return true;
}
export function wireWarned() { watchHooks.heard = heard; watchHooks.met = met; }
