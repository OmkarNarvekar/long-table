// The passes that move the prison: a month of influence, rake and guards for every prison (cheap, and all the NPC
// prisons need), and a day of scrutiny, lockdown and prices for the one the player is in.
import { yearOf } from '../calendar';
import type { Person, PrisonState } from '../types';
import { isAlive, type Ctx } from '../world';
import { inmates } from '../prison';
import { GOODS, sectionDef } from './kit';
import { carOf, carsOf, ensureSections, ensureStaff, holderOf, meOf, postOf, staffAt } from './state';
import { fadeJuice } from './juice';
import { storyDaily, eventDaily } from './story';
import { aftermath } from './data/riot';
import { mvOf } from './play';
import { dangerDaily, shakedown, tell } from './danger';
import { beating } from '../acts';

const RAKE = 0.4;

/** The monthly settlement of one prison: who holds what, who is paid, who is watched. */
export function settleMonth(c: Ctx, ps: PrisonState, here: Person[]) {
  const { w, rng } = c;
  const sec = ensureSections(w, ps);
  ensureStaff(c, ps);
  const cars = carsOf(w, ps);
  const locked = (ps.lockdownUntil ?? 0) > w.day;
  const prev: Record<string, string | undefined> = {};
  for (const [k, s] of Object.entries(sec)) {
    const def = sectionDef(k);
    if (!def || k === 'hole') continue;
    prev[k] = s.held;
    // who is in a section by right: the men posted there, or for the open places, everybody
    const weights = new Map<string, number>();
    let total = 0;
    for (const car of cars) {
      let n = 0;
      for (const m of car.men) if (!def.post || postOf(ps, m) === k) n += 8 + (m.inside?.juice ?? 0);
      weights.set(car.key, n);
      total += n;
    }
    const guards = staffAt(ps, k);
    for (const g of guards) if (g.owner && weights.has(g.owner)) { const add = 18 + g.price / 6; weights.set(g.owner, (weights.get(g.owner) ?? 0) + add); total += add; }
    for (const car of cars) {
      const tgt = total > 0 ? ((weights.get(car.key) ?? 0) / total) * 100 : 0;
      const cur = s.inf[car.key] ?? 0;
      const next = cur + (tgt - cur) * 0.22;
      if (next >= 1) s.inf[car.key] = next; else delete s.inf[car.key];
    }
    for (const key of Object.keys(s.inf)) if (!cars.some((x) => x.key === key)) { s.inf[key] *= 0.5; if (s.inf[key] < 1) delete s.inf[key]; }
    const held = holderOf(s);
    if (held !== s.held) { s.held = held; s.since = w.day; }
    // what the guards see
    const owned = guards.filter((g) => g.owner).length;
    const base = def.scrut * (1 + (ps.lock ?? 0) * 0.2 + ps.tension / 250) - owned * 10 - (guards.some((g) => g.trait === 'lazy') ? 4 : 0) + guards.filter((g) => g.trait === 'sadistic').length * 3;
    s.scrut = Math.max(0, Math.min(100, s.scrut + (base - s.scrut) * 0.3));
    // the holder's rake
    const holder = s.held ? cars.find((x) => x.key === s.held) : undefined;
    if (holder?.oid !== undefined && !locked && def.rake > 0) {
      const o = w.outfits[holder.oid];
      if (o) o.cash += Math.round(def.rake * RAKE * Math.min(1, here.length / 14) * (0.5 + (s.inf[holder.key] ?? 0) / 100));
    }
    s.flow = Math.round(s.flow * 0.5);
  }
  // the old names for the two best rackets, which the rest of the game reads
  const car = (k: string) => { const h = sec[k]?.held; const x = h ? cars.find((y) => y.key === h) : undefined; return x?.oid; };
  ps.kitchen = car('mess');
  ps.laundry = car('laundry');
  // a bent guard finds the car that can pay him
  for (const g of ps.staff ?? []) {
    if (g.owner && !cars.some((x) => x.key === g.owner)) g.owner = undefined;
    if (!g.owner && g.trait === 'bent' && cars.length && rng.chance(0.12)) {
      const bid = cars.filter((x) => x.kind === 'outfit' && x.oid !== undefined && (w.outfits[x.oid]?.cash ?? 0) > g.price * 8 && (sec[g.post]?.inf[x.key] ?? 0) > 10).sort((a, b) => (sec[g.post]?.inf[b.key] ?? 0) - (sec[g.post]?.inf[a.key] ?? 0))[0];
      if (bid) { g.owner = bid.key; w.outfits[bid.oid!].cash -= g.price * 2; }
    } else if (g.owner && g.trait === 'bent' && rng.chance(0.02)) g.owner = undefined;
  }
  // the market: what is held and who is paid decide what comes in, the crowd and the mood decide what it fetches
  const pipe = here.find((x) => x.id === w.player.charId)?.inside?.me?.pipe;
  for (const gd of GOODS) {
    if (gd.since && yearOf(w.day) < gd.since) continue;
    let S = 0;
    for (const [k, s] of Object.entries(sec)) { const sh = sectionDef(k)?.goods[gd.key]; if (sh) S += sh * (s.held ? 1 : 0.55) * (k === 'hole' ? 0 : 1); }
    S += 0.3 * (ps.staff ?? []).filter((g) => g.owner).length + (pipe && pipe.good === gd.key && pipe.until > w.day ? 0.8 : 0);
    S *= 1 - (locked ? Math.max(2, ps.lock ?? 0) : ps.lock ?? 0) * 0.22;
    const target = Math.max(0.5, Math.min(2.8, 0.6 + (here.length / 12) * 0.5 * (1 + ps.tension / 120) / Math.max(0.35, S)));
    ps.market![gd.key] = (ps.market![gd.key] ?? 1) + (target - (ps.market![gd.key] ?? 1)) * 0.5;
  }
  // a line in from outside pays, and wears thin
  for (const m of here) {
    const my = m.inside?.me;
    if (!my?.pipe || m.id !== w.player.charId) continue;
    if (my.pipe.until <= w.day) { my.pipe = undefined; tell(m, 'The line has run its course. The man outside has stopped answering, which is how these things end.'); continue; }
    m.wealth += Math.round(35 * (1 + Math.max(0, yearOf(w.day) - 1945) / 60));
    if (m.outfitId !== null && w.outfits[m.outfitId]) w.outfits[m.outfitId].cash += 30;
    if (rng.chance(0.03 + (my.scrut / 100) * 0.08 + (sec.visiting?.scrut ?? 40) / 2500)) { my.pipe = undefined; my.scrut = Math.min(100, my.scrut + 15); tell(m, 'The line was blown. A visitor was searched, then another, and by Friday the room was full of guards. Whatever you had coming has stopped.'); }
  }
  // marked men: a car means to make an example of one of the weak, and somebody can stand beside him
  const marks = (ps.marks ??= []);
  for (const k of marks.slice()) {
    if (k.due > w.day) continue;
    marks.splice(marks.indexOf(k), 1);
    const x = w.people[k.id];
    const by = cars.find((y) => y.key === k.by);
    if (!x?.inside || !isAlive(x) || !by?.boss) continue;
    if (k.prot) { if (sec.yard) sec.yard.inf[k.by] = Math.max(0, (sec.yard.inf[k.by] ?? 0) - 6); ps.tension = Math.max(0, ps.tension - 2); continue; }
    if (by.boss.id !== w.player.charId) { beating(c, by.boss, x, 'in the yard'); if (x.inside) x.inside.juice = Math.max(0, x.inside.juice - 6); ps.tension = Math.min(100, ps.tension + 2); }
  }
  if (marks.length < 2 && rng.chance(0.15)) {
    const strong = cars.filter((x) => x.kind !== 'loners').sort((a, b) => b.power - a.power)[0];
    const weak = here.filter((x) => isAlive(x) && x.inside && x.inside.juice < 22 && x.id !== w.player.charId && x.sex === 'm' && !marks.some((k) => k.id === x.id) && carOf(cars, x) !== strong && (carOf(cars, x)?.men.length ?? 1) < 3);
    if (strong && weak.length && strong.boss?.id !== w.player.charId) marks.push({ id: rng.pick(weak).id, by: strong.key, due: w.day + rng.int(12, 24) });
  }
  // standing fades unless it is kept up
  for (const m of here) { if (!isAlive(m) || !m.inside) continue; if (m.id === w.player.charId) fadeJuice(w, m); else m.inside.juice = Math.max(0, m.inside.juice - (0.3 + m.inside.juice * 0.012)); }
  void yearOf;
}

/** One day of the prison the player is in. */
export function prisonDaily(c: Ctx) {
  const { w } = c;
  const me = w.people[w.player.charId];
  if (!me?.inside) return;
  const ps = w.prisons?.find((p) => p.key === me.inside!.prison);
  if (!ps) return;
  const sec = ensureSections(w, ps);
  ensureStaff(c, ps);
  const my = meOf(me.inside);
  const locked = (ps.lockdownUntil ?? 0) > w.day;
  const burning = (ps.riotUntil ?? 0) > w.day;
  ps.lock = burning ? 3 : locked ? 2 : ps.tension > 72 ? 1 : 0;
  if (my.hole !== undefined && my.hole <= w.day) { my.hole = undefined; if (my.at === 'hole') my.at = 'yard'; }
  for (const [k, s] of Object.entries(sec)) { const d = sectionDef(k); if (d) s.scrut += (d.scrut * (1 + ps.lock * 0.2) - s.scrut) * 0.03; }
  my.scrut = Math.max(0, my.scrut - 0.8);
  for (const g of ps.market ? Object.keys(ps.market) : []) ps.market![g] += (1 + ps.lock * 0.35 + ps.tension / 300 - ps.market![g]) * 0.1;
  if (!w.player.auto && burning && !(my.riotActs ?? []).includes('hide') && c.rng.chance(0.12)) { me.health = Math.max(6, me.health - c.rng.int(6, 16)); tell(me, 'Something came over the rail and caught you across the shoulder. You did not see who threw it.'); }
  if (!w.player.auto && !burning && my.riotActs?.length) { const mv = mvOf(c); if (mv) aftermath(mv); }
  if (!w.player.auto) { storyDaily(c, ps, me); eventDaily(c, ps, me); }
  if (!w.player.auto) { dangerDaily(c, ps, me); if (me.inside && isAlive(me) && !(my.hole && my.hole > w.day) && c.rng.chance(0.004 + ps.tension / 4000 + (my.scrut / 100) * 0.01 + ps.lock * 0.01)) shakedown(c, ps, me); }
  ps.seen = w.day;
  void inmates;
}
