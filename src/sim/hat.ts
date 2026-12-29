// Passing the hat. When an outfit is leaned on, wanted or hunted, and the till cannot carry the Department, a boss may ask the made men
// to put money together for envelopes. How readily he does it is his nature: the greedy and the frightened pass it early, the proud and
// the fearless wait. A boss the player does not play does it on his own; the player gets a letter for his share, sized to his rank. When
// the player is the boss he calls it himself from the Law page (coolheat.ts, "Pass the hat"). The money does what the player's own
// envelopes do (`envelopeEffect`).
import { raise } from './events';
import { crackdownOn } from './crackdown';
import { gatherHat, hatGivers, hatShare, hatTarget, settleHat, skimOf } from './coolheat';
import { liveOutfits } from './family';
import { nm } from './text';
import type { Outfit, Person, World } from './types';
import { chron, has, isAlive, isInside, P, type Ctx } from './world';

const me = (w: World) => w.people[w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const GAP = 270;   // days between two collections in one outfit

type Why = 'law' | 'heat' | 'wanted';
/** What is the matter, if anything is: the task force, the papers, or the boss himself being looked for. */
export function pressure(w: World, o: Outfit, boss: Person): { why: Why; n: number } | undefined {
  const heat = o.heat ?? 0, cd = crackdownOn(w, o.id);
  // the frightened start earlier, the proud and the fearless later
  const low = 45 - (has(boss, 'cautious') ? 8 : 0) - (has(boss, 'coward') ? 10 : 0) + (has(boss, 'proud') ? 8 : 0) + (has(boss, 'fearless') ? 8 : 0);
  if (cd) return { why: 'law', n: 1.2 + heat / 100 };
  if ((boss.heat ?? 0) >= 60) return { why: 'wanted', n: 0.8 + (boss.heat ?? 0) / 150 };
  if (heat >= low) return { why: 'heat', n: (heat - low) / 25 + 0.4 };
  return undefined;
}
/** How readily he asks. */
export function readiness(boss: Person): number {
  return 1 + (has(boss, 'greedy') ? 0.8 : 0) + (has(boss, 'cautious') ? 0.5 : 0) + (has(boss, 'coward') ? 0.6 : 0) + (has(boss, 'ruthless') ? 0.2 : 0) + (has(boss, 'humble') ? 0.1 : 0)
    - (has(boss, 'proud') ? 0.4 : 0) - (has(boss, 'fearless') ? 0.3 : 0) - (has(boss, 'generous') ? 0.2 : 0);
}

export function hatMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || boss.id === w.player.charId || isInside(w, boss)) continue;
    if (o.hatDay !== undefined && w.day - o.hatDay < GAP) continue;
    if (o.cash >= hatTarget(w) * 1.5) continue;        // the till can carry it, and nobody needs to be asked
    const pr = pressure(w, o, boss);
    if (!pr || !rng.chance(clamp(0.05 * pr.n * readiness(boss), 0, 0.3))) continue;
    if (hatGivers(w, o, boss).length < 2) continue;
    go(c, o, boss, pr.why);
  }
}

function go(c: Ctx, o: Outfit, boss: Person, why: Why) {
  const { w } = c, pl = me(w);
  const g = gatherHat(c, o, boss);
  const own = hatShare(w, boss);
  boss.wealth -= Math.min(boss.wealth, own);
  const pot = g.pot + own, skim = skimOf(c, o, boss, pot);
  o.hatDay = w.day;
  const asks = isAlive(pl) && pl.outfitId === o.id && pl.id !== boss.id && ['capo', 'underboss', 'consigliere', 'soldier'].includes(pl.rank) && !isInside(w, pl);
  if (asks) { raise(c, 'hat_pass', { o: o.id, boss: boss.id, why, pot, skim, share: hatShare(w, pl) }); return; }
  const r = settleHat(c, o, boss, pot, skim);
  if (pl && pl.outfitId === o.id) chron(w, { kind: 'notice', text: `${nm(boss)} sent the hat round the made men. ${r.ok ? 'The Department took it, and the heat on the outfit went down.' : 'The Department took it, and nothing came of it.'}`, people: [boss.id], houses: [w.player.houseId], weight: 1, public: false });
}



export function wireHat() {
}
