// Letters that open in the middle of the screen: complications in the middle of a job, word from a deniable, the
// moment an evening turns, a christening, a neighbour at the door, the priest. Registered with the event system at
// startup (see wire.ts).
import type { Person, World } from './types';
import { age, isAlive, isInside, P, type Ctx } from './world';
import { seatsOf } from './seats';

const me = (c: Ctx) => c.w.people[c.w.player.charId];


const CATHOLIC = new Set(['italian', 'irish', 'puertorican', 'colombian', 'dominican']);
/** The pastor of the player's own parish: a real man, with a church that really leaks. Undefined when the parish has nobody. */
function pastorOf(w: World, p: Person): Person | undefined {
  const s = seatsOf(w).find((q) => q.kind === 'priest' && q.hoods.includes(p.hood)), f = s && P(w, s.holder);
  return isAlive(f) && !isInside(w, f) ? f : undefined;
}

/** Monthly: a neighbour at the door, the priest after Mass. Only for a player at home. */
export function lifeLettersMonthly(c: Ctx, month: number) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = me(c);
  if (!p || !isAlive(p) || isInside(w, p) || age(w, p) < 18) return;
  // a long quiet: the small letters of a life come through, and after a season of nothing, one of them surely does
  const lull = lullOf(w);
  if (rng.chance((0.08 + Math.min(0.08, p.standing / 600)) * lull)) { const t = knock(c); if (t) askPlayer(c, t); }
  const holy = month === 2 || month === 3 || month === 7 || month === 11;
  if (rng.chance((holy ? 0.09 : 0.03) * lull) && p.wealth >= 50) {
    const fr = pastorOf(w, p), flock = CATHOLIC.has(p.heritage), crimes = p.kills > 0 || p.rep.menace > 30;
    if (!fr || (!flock && p.standing < 20)) return;   // he calls on his own people, and on anybody the whole street has heard of
    const kind = flock && crimes && rng.chance(0.3) ? 'confession' : month === 7 || month === 8 || rng.chance(0.5) ? 'feast' : 'church';
    if (kind !== 'church' || !churchAsks(c, fr)) raise(c, 'priest_visit', { kind: kind === 'church' ? 'feast' : kind, who: fr.id });
  }
}
import { raise } from './events';
import { askPlayer, churchAsks, knock, lullOf } from './troubles';
