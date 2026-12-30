// Letters that open in the middle of the screen: complications in the middle of a job, word from a deniable, the
// moment an evening turns, a christening, a neighbour at the door, the priest. Registered with the event system at
// startup (see wire.ts).
import { dateOf } from './calendar';
import { Caller, type Offer } from './directors/caller';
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
export const DOOR_CALLS = new Caller('somebody at the door', {
  offers: (c) => {
    const { w, rng } = c, p = me(c), out: Offer[] = [];
    if (!p || !isAlive(p) || isInside(w, p) || age(w, p) < 18) return out;
    // a long quiet: the small letters of a life come through, and after a season of nothing, one of them surely does
    const lull = lullOf(w), month = dateOf(w.day).m;
    if (rng.chance((0.09 + Math.min(0.09, p.standing / 550)) * lull)) { const t = knock(c), x = t && asking(c, t); if (x) out.push(x); }
    const holy = month === 2 || month === 3 || month === 7 || month === 11;
    // he has other houses to go to: not here again until the season has turned
    if (rng.chance((holy ? 0.1 : 0.035) * lull) && p.wealth >= 50 && (w.player.cool?.priest ?? 0) <= w.day) {
      const fr = pastorOf(w, p), flock = CATHOLIC.has(p.heritage), crimes = p.kills > 0 || p.rep.menace > 30;
      if (!fr || (!flock && p.standing < 20)) return out;   // he calls on his own people, and on anybody the whole street has heard of
      // the soul, the roof (a trouble like anybody's, troubles.ts), or whatever else the parish needs, which the card knows (cards/eras/parish.ts)
      const kind = flock && crimes && rng.chance(0.3) ? 'confession' : month === 7 || month === 8 || rng.chance(0.5) ? 'feast' : 'church';
      const o: Offer = (kind === 'church' ? churchAsks(c, fr) : undefined) ?? { kind: 'priest_visit', with: { kind: kind === 'church' ? 'feast' : kind, who: fr.id } };
      out.push({ ...o, taken: (z) => { o.taken?.(z); (w.player.cool ??= {}).priest = w.day + 150; } });
    }
    return out;
  },
});
import { asking, churchAsks, knock, lullOf } from './troubles';
