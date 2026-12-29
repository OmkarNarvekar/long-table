// Schisms: how a big house comes apart, slowly enough that anybody can see it coming. A capo's grievance (bad blood with the
// boss or another capo, a complaint about the cut or a war or drugs that nobody answered (gripes.ts), work another crew keeps taking, a chair he was passed over for, a boss he has never trusted) is worked out from what the men
// remember of each other, so a boss who keeps his capos content is never troubled. When it boils over the capo does not
// walk out the same night: there is a season of bidding for the other capos first (money, a promised chair), by the boss
// as well, and only then the split, or the man backing down because nobody came. A new boss of a big house is shaky for a
// while, which only matters to the capos who do not already trust him. Used by outfits.ts (a close succession) and tick.
import { YEAR } from './calendar';
import { raise } from './events';
import { liveOutfits, splitOutfit } from './family';
import { members } from './outfits';
import { startOp } from './ops';
import { gripesOf, gripeWhy } from './gripes';
import { soreAt, worstFor } from './poach';
import { He, him, nm } from './text';
import type { GripeKey, Outfit, Person, Schism, World } from './types';
import { chron, ensureIndex, has, hatred, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const SEASON = 90;
export const SENIOR = new Set(['capo', 'underboss', 'consigliere']);

/** 0 for a house of thirty men or fewer, 1 for eighty: the big ones are the ones that come apart. */
const bigness = (w: World, o: Outfit) => clamp((members(w, o).length - 30) / 50, 0, 1);

export const brewing = (w: World, o: Outfit): Schism | undefined => (w.schisms ?? []).find((s) => !s.ended && s.outfit === o.id);
export const sc = (c: Ctx, x: Record<string, number | string>): Schism | undefined => (c.w.schisms ?? []).find((s) => s.id === Number(x.s) && !s.ended);

// ---------------------------------------------------------------- what is wrong with a man

/** `cause`: the worst of it can be said out loud as the reason for a split. `gripe`: and it is this complaint about the house. */
export interface Strain { n: number; why: string; cause?: boolean; gripe?: GripeKey }

/** How much a capo has against the house: 0 is content, 40 is a man who might talk, 70 is a man who is already counting. */
export function strainOf(w: World, o: Outfit, k: Person): Strain {
  const boss = P(w, o.boss);
  const parts: [number, string, boolean?, GripeKey?][] = [];
  if (!boss) return { n: 0, why: '' };
  const hb = hatred(w, k.id, boss.id);
  if (hb >= 12) parts.push([hb * 0.5, `bad blood with ${nm(boss)}`, true]);
  for (const r of ensureIndex(w).rm.get(k.id)?.values() ?? []) if (r.mems.some((m) => m.act === 'passed_over' && w.day - m.day < 3 * YEAR && m.w >= 8)) { parts.push([14, 'he was passed over for a chair']); break; }
  let feud: [number, Person] | undefined;
  for (const x of members(w, o)) {
    if (x.id === k.id || !SENIOR.has(x.rank)) continue;
    const h = hatred(w, k.id, x.id);
    if (h >= 22 && (!feud || h > feud[0])) feud = [h, x];
  }
  if (feud) parts.push([feud[0] * 0.3, `a feud with ${nm(feud[1])}`, true]);
  if (k.vendetta && w.people[k.vendetta.target]?.outfitId === o.id) parts.push([12, 'a vendetta inside the house']);
  const lost = worstFor(w, k.id);   // another crew does his work and nobody has stopped it (poach.ts)
  if (lost && lost.outfit === o.id) parts.push([lost.sore * (0.08 + 0.17 * bigness(w, o)), `work that keeps going to ${nm(w.people[lost.taker])}'s crew`, true]);
  // the two worst complaints about how the house is run, and no more: they are meant to add to a grudge and seldom to be one
  gripesOf(k).slice(0, 2).forEach((g, i) => parts.push([g.n * (i ? 0.35 : 0.65), gripeWhy(w, o, k, g.key), true, g.key]));
  const l = loyalty(w, k.id, boss.id);
  if (l < 40) parts.push([(40 - l) * 0.6, `no love for ${nm(boss)}`]);
  if (k.ambition.kind === 'chair' || k.ambition.kind === 'rise' || has(k, 'ambitious') || has(k, 'proud')) parts.push([6, 'he wants more than he has']);
  const size = members(w, o).length;
  if (o.shaky && o.shaky.boss === boss.id && w.day < o.shaky.until) parts.push([(3 + Math.min(14, size / 4)) * clamp((60 - l) / 60, 0, 1), `${nm(boss)} has not been tested yet`]);
  let n = parts.reduce((a, p) => a + p[0], 0);
  if (n <= 0) return { n: 0, why: '' };
  // the bigger the house, the harder it is to hold; a loyal man is worth more than any of this
  n *= clamp(0.65 + size / 60, 0.65, 1.8);
  n -= Math.max(0, l - 50) * 0.7;
  if (k.ambition.kind === 'peace' || k.ambition.kind === 'legit' || has(k, 'humble')) n -= 6;
  parts.sort((a, b) => b[0] - a[0]);
  return { n: clamp(Math.round(n), 0, 100), why: parts[0][1], cause: parts[0][2], gripe: parts[0][3] };
}

/** What the player may be told about a capo: only when it is bad enough to be talked about. */
export function restlessOf(w: World, o: Outfit, k: Person): string | undefined {
  if (k.rank !== 'capo') return undefined;
  const s = strainOf(w, o, k);
  return s.n >= 35 ? s.why : undefined;
}

/** A new boss of a big house is not yet trusted. Called when the chair changes hands. */
export function shakyStart(w: World, o: Outfit, boss: Person) {
  const size = members(w, o).length;
  if (size < 18) { o.shaky = undefined; return; }
  o.shaky = { boss: boss.id, until: w.day + Math.round(Math.min(900, 240 + size * 12)), size };
}

// ---------------------------------------------------------------- a schism begins

const crewOf = (w: World, o: Outfit, k: Person, boss: Person) => members(w, o).filter((p) => p.capo === k.id && loyalty(w, p.id, k.id) > loyalty(w, p.id, boss.id));

/** Who a capo would go with today: above 0 is the leader. Money and promises already put on him are in `paid`. */
export function lean(w: World, o: Outfit, s: Schism, k: Person): number {
  const L = w.people[s.leader], B = w.people[s.boss];
  return loyalty(w, k.id, L.id) - loyalty(w, k.id, B.id) + (hatred(w, k.id, B.id) - hatred(w, k.id, L.id)) * 0.25 + strainOf(w, o, k).n * 0.25 - 26 + 5 * bigness(w, o) - soreAt(w, k.id, L.id) * 0.2 + (s.paid[k.id] ?? 0);
}

export function brewSchism(c: Ctx, o: Outfit, leader: Person, cause: string, gripe?: GripeKey): Schism | undefined {
  const { w, rng } = c;
  const boss = P(w, o.boss);
  if (!boss || !isAlive(boss) || brewing(w, o) || leader.outfitId !== o.id) return undefined;
  const s: Schism = { id: w.nextId++, outfit: o.id, leader: leader.id, boss: boss.id, cause, gripe, start: w.day, until: w.day + SEASON, paid: {} };
  (w.schisms ??= []).push(s);
  w.metrics.schismsBrewed = (w.metrics.schismsBrewed ?? 0) + 1;
  chron(w, { kind: 'schism', head: `${leader.first} ${leader.last} is counting men`, text: `${nm(leader)} has been seen at three tables in a week, and none of them were ${nm(boss)}'s. Over ${cause}, they say. Nobody at ${o.name} is saying it to ${nm(boss)}.`, people: [leader.id, boss.id], houses: [leader.houseId], weight: 2, public: true });
  const pl = me(c);
  if (boss.id === pl.id) raise(c, 'schism_boss', { s: s.id });
  else if (isAlive(pl) && pl.outfitId === o.id && pl.id !== leader.id && (SENIOR.has(pl.rank) || pl.rank === 'soldier')) raise(c, 'schism_asked', { s: s.id });
  // a hard man does not wait for the bidding
  if (boss.id !== pl.id && has(boss, 'ruthless') && rng.chance(0.25)) startOp(c, o, 'hit', boss, { target: leader.id });
  return s;
}

export function end(w: World, s: Schism, outcome: string) { s.ended = w.day; s.outcome = outcome; w.metrics.schismsEnded = (w.metrics.schismsEnded ?? 0) + 1; }

/** Put money on the capos who could go either way. Positive `sign` is the leader's money. */
export function bid(w: World, o: Outfit, s: Schism, sign: 1 | -1, budget: number): number {
  const wavering = members(w, o).filter((k) => k.id !== s.leader && k.id !== s.boss && SENIOR.has(k.rank) && Math.abs(lean(w, o, s, k) - (sign === 1 ? 4 : -4)) < 16 && !(k.id === w.player.charId && s.player))
    .sort((a, b) => Math.abs(lean(w, o, s, a)) - Math.abs(lean(w, o, s, b)));
  const pay = wavering.length ? Math.min(budget, 1800 * wavering.length) / wavering.length : 0;
  let spent = 0;
  for (const k of wavering) { s.paid[k.id] = clamp((s.paid[k.id] ?? 0) + sign * Math.min(22, pay / 70), -35, 35); spent += pay; }
  return Math.round(wavering.length ? spent : 0);
}

/** The leader promises the second chair of the new house to the capo he most wants, once. */
export function promise(w: World, o: Outfit, s: Schism) {
  if (s.promised !== undefined) return;
  const k = members(w, o).filter((x) => x.id !== s.leader && x.id !== s.boss && SENIOR.has(x.rank) && x.id !== w.player.charId).sort((a, b) => lean(w, o, s, b) - lean(w, o, s, a) || b.standing - a.standing)[0];
  if (!k) return;
  s.promised = k.id; s.paid[k.id] = clamp((s.paid[k.id] ?? 0) + 16, -35, 35);
}

function bidding(c: Ctx, s: Schism, o: Outfit) {
  const { w, rng } = c;
  const L = w.people[s.leader], B = w.people[s.boss], pl = w.player.charId;
  if (s.leader !== pl) {
    if (!s.promised && rng.chance(0.5)) promise(w, o, s);
    const budget = Math.min(2500, Math.max(0, L.wealth) * 0.2);
    if (budget >= 300) L.wealth -= bid(w, o, s, 1, budget);
  }
  if (s.boss !== pl && o.cash >= 600) {
    // a boss who has been paying attention puts his hand in the till; the rest sit and hope
    const budget = Math.min(3000, o.cash * 0.2) * (B.standing >= 50 ? 1 : 0.5);
    o.cash -= bid(w, o, s, -1, budget);
  }
}

const sideOf = (c: Ctx, o: Outfit, s: Schism, k: Person): boolean => (k.id === c.w.player.charId && s.player ? s.player === 'go' : lean(c.w, o, s, k) + c.rng.gauss() * 5 >= 6);

function resolve(c: Ctx, s: Schism, o: Outfit) {
  const { w } = c;
  const L = w.people[s.leader], B = w.people[s.boss];
  const pl = w.people[w.player.charId];
  const capos = members(w, o).filter((k) => k.id !== L.id && k.id !== B.id && SENIOR.has(k.rank) && sideOf(c, o, s, k));
  const followers = [...capos];
  const stay = new Set<number>();
  if (isAlive(pl) && pl.outfitId === o.id && pl.id !== L.id && pl.id !== B.id) {
    if (s.player === 'go' && !followers.includes(pl)) followers.push(pl);
    if (s.player === 'stay') stay.add(pl.id);
  }
  if (s.promised !== undefined) { const k = P(w, s.promised); if (k && followers.includes(k)) k.standing = Math.max(k.standing, L.standing); }
  const ids = new Set([L.id, ...followers.map((k) => k.id)]);
  const crew = members(w, o).filter((p) => !ids.has(p.id) && !stay.has(p.id) && p.capo !== undefined && ids.has(p.capo) && loyalty(w, p.id, p.capo) > loyalty(w, p.id, B.id));
  if (followers.length + crew.length < 4) {
    // nobody came: he is a man who made a speech
    end(w, s, 'backed down');
    L.standing = Math.max(0, L.standing - 12);
    remember(w, B.id, L.id, { kind: 'slight', act: 'made_demands', w: 14 });
    chron(w, { kind: 'schism', text: `${nm(L)} asked and was not answered. ${He(L)} is at ${nm(B)}'s table again on Sunday, a little thinner in the face. They passed ${him(L)} the bread.`, people: [L.id, B.id], houses: [L.houseId], weight: 2, public: true });
    return;
  }
  end(w, s, 'split');
  w.metrics.schismsSplit = (w.metrics.schismsSplit ?? 0) + 1;
  w.metrics.defections++;
  const made = splitOutfit(c, o, L, followers, s.cause, stay);
  // he runs his own house the way he said the old one should have been run
  if (s.gripe === 'cut') made.kickup = Math.max(0.15, Math.round((Math.min(made.kickup, o.kickup) - 0.08) * 100) / 100);
  if (s.gripe === 'drugs') made.narcotics = !o.narcotics;
}

// ---------------------------------------------------------------- the clock

export function schismMonthly(c: Ctx) {
  const { w, rng } = c;
  const pl = me(c);
  for (const s of w.schisms ?? []) {
    if (s.ended) continue;
    const o = w.outfits[s.outfit], L = w.people[s.leader], B = w.people[s.boss];
    if (!o || o.dissolved || !isAlive(L) || L.outfitId !== o.id || L.rank === 'soldier' || L.rank === 'associate' && s.leader !== pl.id) { end(w, s, 'broken'); continue; }
    if (!isAlive(B) || o.boss !== B.id) { end(w, s, 'settled'); continue; }   // a new chair is a new start
    if (isInside(w, L)) continue;
    if (w.day >= s.until) { resolve(c, s, o); continue; }
    bidding(c, s, o);
    if (B.id === pl.id && !w.pending.some((d) => d.kind === 'schism_boss')) raise(c, 'schism_boss', { s: s.id });
    if (L.id === pl.id && !w.pending.some((d) => d.kind === 'schism_lead')) raise(c, 'schism_lead', { s: s.id });
  }
  if (w.schisms && w.schisms.length > 40) w.schisms = w.schisms.filter((s) => !s.ended || w.day - s.ended < 5 * YEAR);
  // who starts one: the capo with the most against the house, rarely, and never one the boss is keeping content
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || brewing(w, o) || members(w, o).length < 8) continue;
    let best: Strain & { k?: Person } = { n: 0, why: '' };
    for (const k of members(w, o)) {
      if (k.rank !== 'capo' || k.standing < 45 || isInside(w, k)) continue;
      const st = strainOf(w, o, k);
      if (st.n > best.n) best = { ...st, k };
    }
    const k = best.k;
    const big = bigness(w, o);
    if (!k || best.n < 44 - 8 * big) continue;
    if (!rng.chance(clamp(0.005 + (best.n - 44 + 8 * big) * 0.001, 0, 0.04 + 0.02 * big))) continue;
    if (k.id === pl.id) {
      if ((w.player.cool?.walk ?? 0) > w.day || w.pending.some((d) => d.kind === 'schism_walk')) continue;
      (w.player.cool ??= {}).walk = w.day + 2 * YEAR;
      raise(c, 'schism_walk', { why: best.why, ...(best.gripe ? { gripe: best.gripe } : {}) });
      continue;
    }
    if (crewOf(w, o, k, boss).length < 2) continue;
    // a man who was passed over, or never liked the boss, will give the business reason if he has one
    const g = best.cause ? best.gripe : gripesOf(k)[0]?.key;
    brewSchism(c, o, k, best.cause ? best.why : g ? gripeWhy(w, o, k, g) : `the way ${nm(boss)} runs ${o.name}`, g);
  }
}

// ---------------------------------------------------------------- the letters

export function wireSchism() {
}


export function sitOdds(c: Ctx, s: Schism): number {
  const L = c.w.people[s.leader], B = me(c);
  return clamp(0.3 + loyalty(c.w, L.id, B.id) / 150 + skill(B, 'presence') * 0.02 - strainOf(c.w, c.w.outfits[s.outfit], L).n / 220, 0.12, 0.8);
}
