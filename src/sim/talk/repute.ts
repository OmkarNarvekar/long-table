// People used to make up their minds about a man once, on the day they met him, and the boy who ran numbers was still a boy
// who ran numbers when he had a crew and a car. Now what the city says of the player reaches the people who know him, a
// little behind the event: his standing, how he is feared, what he gives away and whether he keeps his word.
import type { Person, World } from '../types';
import { ensureIndex, getRel, recompute } from '../world';

/** What a stranger would make of him today: respect, fear, affection, trust (the public half of a first impression, world.ts). */
const seen = (p: Person): number[] => [Math.min(30, p.standing / 4) + p.rep.cunning / 10, Math.min(40, p.rep.menace / 3), p.rep.generosity / 15, p.rep.honour / 12];
/** How much of a change gets through to somebody who thought he knew him already. */
const THROUGH = 0.8;

/** Once a month: whoever knows him hears how he is getting on. */
export function keepUp(w: World, me: Person) {
  const now = seen(me), last = w.player.seenAs;
  w.player.seenAs = { id: me.id, f: now.map((n) => Math.round(n * 100) / 100) };
  if (!last || last.id !== me.id) return;
  const d = now.map((n, i) => (n - last.f[i]) * THROUGH);
  if (d.every((n) => Math.abs(n) < 0.02)) return;
  for (const id of ensureIndex(w).alive) {
    const r = id === me.id ? undefined : getRel(w, id, me.id);
    if (!r) continue;
    r.base.respect += d[0]; r.base.fear += d[1]; r.base.affection += d[2]; r.base.trust += d[3];
    recompute(r);
  }
}
