// The organisation brain. Each season every AI outfit scores its situation, picks a goal, and turns the goal
// into operations handed to named men, who may do them well, badly, or not at all.
import { rules } from './ext';
import { hardness, leaveAlone } from './corner/raids';
import { yearOf } from './calendar';
import { eraAdd, eraMod } from './era';
import type { OrgGoal, Outfit, Person, Venue } from './types';
import { age, has, isAlive, P, skill, type Ctx } from './world';
import { members } from './outfits';
import { liveOutfits, outfitStrength } from './family';
import { atWar, considerWar, inTruce, startOp, warsOf } from './ops';
import { hoodShares, venuesOf } from './street';
import { delegated } from './events';
import { outfitHold } from './unions';

export const GOAL_WORDS: Record<OrgGoal, string> = {
  expand: 'expanding', consolidate: 'holding what it has', avenge: 'settling an account', quiet: 'keeping its head down',
  legit: 'putting money into honest business', survive: 'trying to survive', succession: 'arranging who comes next',
};

export function orgBrainQuarterly(c: Ctx) {
  const { w } = c;
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    if (boss.id === w.player.charId && !delegated(w, 'street')) continue;
    const goal = chooseGoal(c, o, boss);
    if (!o.goal || o.goal.kind !== goal.kind) o.goal = { ...goal, since: w.day };
    else o.goal.target = goal.target;
    plan(c, o, boss);
    considerWar(c, o);
  }
}

function chooseGoal(c: Ctx, o: Outfit, boss: Person): { kind: OrgGoal; target?: number } {
  const { w, rng } = c;
  const m = members(w, o);
  const vs = venuesOf(w, o);
  const wars = warsOf(w, o.id);
  const heat = o.turf.reduce((n, h) => n + (w.hoodState[h]?.heat ?? 0), 0) / Math.max(1, o.turf.length);
  const year = yearOf(w.day);
  let worstGrudge = 0, avengeTarget: number | undefined;
  for (const k in o.grudges ?? {}) { const g = o.grudges![k]; if (g > worstGrudge) { worstGrudge = g; avengeTarget = Number(k); } }
  const losing = wars.some((war) => (war.a === o.id ? war.losses.a - war.losses.b : war.losses.b - war.losses.a) >= 2);
  const s: [OrgGoal, number][] = [
    ['expand', (vs.length >= m.length * 1.1 ? 0.2 : 1) + Math.min(2, o.cash / 6000) + (m.length > vs.length * 0.9 ? 0.8 : 0) + (has(boss, 'ambitious') ? 0.8 : 0) + (has(boss, 'greedy') ? 0.5 : 0) + (has(boss, 'hotblooded') ? 0.3 : 0) - (has(boss, 'cautious') ? 0.6 : 0) - wars.length * 0.6],
    ['consolidate', (o.cash < 800 ? 1.4 : 0.2) + (m.length < 6 ? 1 : 0) + (vs.length > m.length * 1.4 ? 0.8 : 0)],
    ['avenge', (worstGrudge / 45 + (has(boss, 'vengeful') ? 0.6 : 0) + (boss.vendetta ? 0.8 : 0)) * (avengeTarget !== undefined && inTruce(w, o.id, avengeTarget) ? 0.25 : 1) * (avengeTarget !== undefined ? 1 - 0.6 * outfitHold(w, o.id, avengeTarget) : 1)],
    ['quiet', heat / 35 + (has(boss, 'cautious') ? 0.6 : 0) + (has(boss, 'coward') ? 0.8 : 0) + Math.max(0, 1 - eraMod(w, o.id, 'heat')) * 2],
    ['legit', (year >= 1955 ? 0.4 : 0) + (boss.ambition.kind === 'legit' ? 1.4 : 0) + (o.clean > 25000 ? 0.6 : 0) + (o.kind === 'syndicate' ? 0.5 : 0) + eraAdd(w, o.id, 'legit')],
    ['survive', losing ? 2.2 : 0],
    ['succession', age(w, boss) >= 72 ? 1.2 : 0],
  ];
  const pick = rng.weighted(s, (x) => Math.max(0.01, x[1] + rng.next() * 0.6) ** 2)![0];
  return { kind: pick, target: pick === 'avenge' ? avengeTarget : undefined };
}

function capoFor(c: Ctx, o: Outfit, prefer: 'nerve' | 'cunning' | 'acumen', hood?: number): Person | undefined {
  const { w, rng } = c;
  const m = members(w, o).filter((p) => p.id !== w.player.charId && !(p.prisonUntil && p.prisonUntil > w.day) && (p.rank === 'capo' || p.rank === 'soldier' || p.rank === 'underboss'));
  if (!m.length) return undefined;
  // a coward has a reason he cannot go, and it is a new one each time
  const willing = prefer === 'nerve' ? m.filter((p) => !has(p, 'coward')) : m;
  const near = (p: Person) => (hood === undefined ? 0 : rules.local(w, p, hood));
  return (willing.length ? willing : m).sort((a, b) => skill(b, prefer) + b.standing / 10 + near(b) - (skill(a, prefer) + a.standing / 10 + near(a)) + (rng.next() - 0.5) * 6)[0];
}

/** Turn the goal into work. */
function plan(c: Ctx, o: Outfit, boss: Person) {
  const { w, rng } = c;
  const busy = w.ops.filter((x) => !x.done && x.outfit === o.id).length;
  if (busy >= 3) return;
  switch (o.goal?.kind) {
    case 'expand': {
      const target = expansionTarget(c, o);
      const leader = capoFor(c, o, 'nerve', target?.hood);
      if (target && leader) startOp(c, o, target.owner === undefined ? 'shakedown' : 'takeover', leader, { venue: target.id });
      if (rng.chance(0.25)) { const l = capoFor(c, o, 'cunning'); if (l && w.venues.some((v) => (v.kind === 'pier' || v.kind === 'garage') && o.turf.includes(v.hood))) startOp(c, o, 'hijack', l); }
      break;
    }
    case 'avenge': {
      const enemy = o.goal.target !== undefined ? w.outfits[o.goal.target] : undefined;
      if (!enemy || enemy.dissolved) break;
      if (atWar(w, o.id, enemy.id)) break;
      // a message first: a beating, a bombing, or a man
      const leader = capoFor(c, o, 'nerve');
      if (!leader) break;
      const theirs = venuesOf(w, enemy).filter((v) => o.turf.includes(v.hood));
      if (theirs.length && rng.chance(year(c) >= 1950 ? 0.25 : 0.12) && has(boss, 'ruthless')) startOp(c, o, 'bombing', leader, { venue: rng.pick(theirs).id });
      else if (theirs.length && rng.chance(0.5)) startOp(c, o, 'takeover', leader, { venue: rng.pick(theirs).id });
      else {
        const targets = members(w, enemy).filter((p) => p.rank === 'soldier' || p.rank === 'associate');
        if (targets.length && (has(boss, 'hotblooded') || has(boss, 'vengeful') || rng.chance(0.3))) startOp(c, o, 'hit', leader, { target: rng.pick(targets).id });
      }
      break;
    }
    case 'quiet': {
      const leader = capoFor(c, o, 'acumen');
      const hot = o.turf.slice().sort((a, b) => (w.hoodState[b]?.heat ?? 0) - (w.hoodState[a]?.heat ?? 0))[0];
      if (leader && hot !== undefined && o.cash > 3000) startOp(c, o, 'generosity', leader, { venue: w.venues.find((v) => v.hood === hot && v.owner === o.id)?.id });
      break;
    }
    case 'legit': {
      const leader = capoFor(c, o, 'acumen');
      const v = venuesOf(w, o).find((x) => !x.front && ['restaurant', 'bakery', 'garage', 'yard', 'laundromat', 'nightclub', 'storefront', 'bar'].includes(x.kind));
      if (leader && v && o.clean >= 2500 * v.tier) startOp(c, o, 'front', leader, { venue: v.id });
      break;
    }
    case 'consolidate': {
      // lean times: the boss eases the kick-up a little so the capos do not start their own arithmetic
      if (o.kickup > 0.25 && rng.chance(0.3)) o.kickup = Math.round((o.kickup - 0.02) * 100) / 100;
      const leader = capoFor(c, o, 'nerve');
      const free = w.venues.filter((v) => v.owner === undefined && o.turf.includes(v.hood));
      if (leader && free.length) startOp(c, o, 'shakedown', leader, { venue: rng.pick(free).id });
      break;
    }
    case 'survive':
    case 'succession':
      break;
  }
  // greedy bosses creep the kick-up upward in good times
  if (has(boss, 'greedy') && o.cash > 8000 && o.kickup < 0.5 && rng.chance(0.2)) o.kickup = Math.round((o.kickup + 0.03) * 100) / 100;
}
const year = (c: Ctx) => yearOf(c.w.day);

/** The best venue to reach for: free ones in or next to our ground first, then a weaker rival's. */
export function expansionTarget(c: Ctx, o: Outfit): Venue | undefined {
  const { w, rng } = c;
  if (venuesOf(w, o).length >= members(w, o).length * 1.1) return undefined;   // no men to mind more
  const mine = new Set(o.turf);
  const near = new Set<number>(o.turf);
  for (const h of o.turf) {
    const hh = w.hoods[h];
    for (const k of w.hoods) if (k.borough === hh.borough || Math.hypot(k.x - hh.x, k.y - hh.y) < 90) near.add(k.id);
  }
  let best: Venue | undefined, bestScore = -1e9;
  const strength = outfitStrength(w, o);
  const strengths = new Map<number, number>();
  const shares = new Map<number, Map<number, number>>();
  const kin = new Map<number, number>();
  for (const v of w.venues) {
    if (v.owner === o.id || !near.has(v.hood) || (v.closedUntil && v.closedUntil > w.day)) continue;
    let s = v.tier * 3 + w.hoods[v.hood].wealth + (mine.has(v.hood) ? 4 : 0) + rng.next() * 3;
    if (v.owner !== undefined) {
      const def = w.outfits[v.owner];
      if (!def || def.dissolved || !rules.mayTake(w, o, v)) continue;
      let ds = strengths.get(def.id);
      if (ds === undefined) strengths.set(def.id, (ds = outfitStrength(w, def)));
      const ratio = strength / Math.max(1, ds);
      if (ratio < 1.1) continue;
      s += ratio * 2 - 6 - (w.commission?.seats.includes(def.id) && w.commission.seats.includes(o.id) ? 3 : 0);
      let hs = shares.get(v.hood);
      if (!hs) shares.set(v.hood, (hs = hoodShares(w, v.hood)));
      s -= (hs.get(def.id) ?? 0) * 4;
      // nobody likes to explain to a daughter why her father-in-law has lost a bakery
      let k = kin.get(def.id);
      if (k === undefined) kin.set(def.id, (k = outfitHold(w, o.id, def.id)));
      s -= k * 8;
    }
    if (w.hoodState[v.hood].heat > 70) s -= 5;
    // a steel door and a man on it are seen from across the road, and there is always another bar
    if (v.owner !== undefined) { if (leaveAlone(w, v)) continue; s -= hardness(w, v) * 0.6; }
    const fit = rules.ground(w, o, v); if (fit === undefined) continue;
    s += rules.covets(w, o, v) + fit;
    if (s > bestScore) { bestScore = s; best = v; }
  }
  return best;
}
