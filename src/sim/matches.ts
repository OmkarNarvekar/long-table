// Arranging a marriage: who could be matched with whom, what the other family makes of it, what is put on the table, and
// the months between the handshake and the church. The player speaks for his own house; the rest of the city mostly
// marries as it likes (life.ts), except that the men at the top sometimes marry a child to a treaty.
import type { Offer } from './directors/caller';
import { YEAR } from './calendar';
import { raise } from './events';
import { liveOutfits } from './family';
import { activeFeud } from './hostility';
import { owedBy } from './favours';
import { wedding } from './life';
import { atWar } from './ops';
import { claimVenue } from './street';
import { first, folk, He, he, him, his, nm } from './text';
import type { Betrothal, MatchTerms, Outfit, Person, Venue, World } from './types';
import { insideWhy } from './insidewhy';
import { age, chron, feel, has, hatred, hoursLeft, houseMembers, isAlive, isAway, isInside, isLawman, kinLabel, nid, noHours, P, remember, spendHours, type Ctx } from './world';
import { cap, clamp, era, liveUnions, noteUnion, outfitOfHouse, pocket, promised, speaker, topMan, treatyPair, unionBetween, unionsOf, wear } from './unions';

export const MATCH_HOURS = 3;
export const NO_TERMS: MatchTerms = { cash: 0 };
const me = (w: World) => w.people[w.player.charId];
const manual = (w: World) => !w.player.auto && isAlive(me(w));

// ---------------------------------------------------------------- who

const single = (w: World, p: Person) => isAlive(p) && !isAlive(P(w, p.spouse)) && !promised(w, p.id);
/** Everyone of the player's own blood who could be married: himself too, if he is free. */
export function matchable(w: World): Person[] {
  const pl = me(w);
  return houseMembers(w, pl.houseId).filter((p) => (p.id === pl.id || p.birthHouse === pl.houseId) && single(w, p) && age(w, p) >= 17 && age(w, p) <= 45 && !isAway(w, p))
    .sort((a, b) => Number(b.father === pl.id || b.mother === pl.id) - Number(a.father === pl.id || a.mother === pl.id) || b.born - a.born);
}
/** A child who is still the player's to match: the city does not marry them off behind his back until they are past waiting. */
export function mineToMatch(w: World, p: Person): boolean {
  if (promised(w, p.id)) return true;
  return manual(w) && p.houseId === w.player.houseId && (p.father === w.player.charId || p.mother === w.player.charId) && age(w, p) < 28;
}

const suits = (w: World, a: Person, b: Person) => a.sex !== b.sex && a.houseId !== b.houseId && Math.abs(age(w, a) - age(w, b)) <= 14 && !kinLabel(w, a, b);
/** Sons and daughters of the other houses in the life who are free, the best connected first. */
export function candidatesFor(w: World, k: Person, n = 14): Person[] {
  const out: { p: Person; v: number }[] = [], own = weightOf(w, k.houseId);
  for (const id of w.idx!.full) {
    const p = w.people[id];
    if (p.houseId === k.houseId || p.last === k.last || w.houses[p.houseId]?.civilian !== false || p.birthHouse !== p.houseId) continue;
    const a = age(w, p);
    if (a < 17 || a > 45 || !single(w, p) || !suits(w, k, p) || isLawman(w, p) || isAway(w, p)) continue;
    const t = topMan(w, p.houseId);
    // the best houses first, but one that would laugh at the asking is not worth the top of the list
    const x = t ? weightOf(w, p.houseId) : 0;
    out.push({ p, v: x - Math.max(0, x - own - 14) * 1.4 - (p.heritage !== k.heritage && w.day < 45 * YEAR ? 10 : 0) - Math.abs(a - age(w, k)) * 0.5 });
  }
  return out.sort((a, b) => b.v - a.v || a.p.id - b.p.id).slice(0, n).map((x) => x.p);
}
/** The one who says yes or no for the other family. */
export function elderOf(w: World, p: Person): Person {
  const f = P(w, p.father), m = P(w, p.mother), h = P(w, w.houses[p.houseId]?.head);
  return isAlive(f) ? f : isAlive(h) && h.id !== p.id ? h : isAlive(m) ? m : p;
}
const RANKW: Record<string, number> = { boss: 40, underboss: 31, consigliere: 29, capo: 23, soldier: 14, associate: 6, none: 0 };
/** What a house weighs when two of them are put on the scales. */
export function weightOf(w: World, house: number): number {
  const t = topMan(w, house) ?? speaker(w, house);
  return t ? RANKW[t.rank] + t.standing * 0.25 : 0;
}

// ---------------------------------------------------------------- what they make of it

export interface Weighing { p: number; score: number; notes: { text: string; good: boolean }[] }
const PASS = 2;
const outfitOf = (w: World, p: Person): Outfit | undefined => (p.outfitId !== null ? w.outfits[p.outfitId] : undefined);

/** What a sum is worth to a man: a boss does not marry a daughter for the price of a car. */
const worthOf = (w: World, e: Person, cash: number) => clamp(cash / (era(w, 45) + Math.max(0, e.wealth) * 0.025), -34, 30);
const cashFor = (w: World, e: Person, pts: number) => Math.max(10, Math.round((pts * (era(w, 45) + Math.max(0, e.wealth) * 0.025)) / 50) * 50);

/** The debt of theirs that could be called even: the biggest one they owe the house. */
export const evenable = (w: World, o: Person) => owedBy(w, w.player.houseId, o.houseId).slice().sort((a, b) => SIZE[b.size] - SIZE[a.size])[0];
const SIZE = { small: 6, large: 13, life: 24 };
/** Places a boss could put in the dowry, or a manager could sign over: small ones. */
export function givable(w: World): Venue[] {
  const pl = me(w), o = outfitOf(w, pl);
  if (!o || o.boss !== pl.id) return [];
  const mine = w.venues.filter((v) => v.owner === o.id);
  return mine.length < 3 ? [] : mine.slice().sort((a, b) => a.tier - b.tier || a.id - b.id).slice(0, 10);
}
/** What they are holding against us, to be buried with the wedding. */
export function between(w: World, o: Person): number {
  const pl = me(w), e = elderOf(w, o), x = outfitOf(w, pl), y = outfitOfHouse(w, o.houseId);
  return Math.max(hatred(w, e.id, pl.id), x && y && x !== y ? (y.grudges?.[x.id] ?? 0) : 0, activeFeud(w, pl.houseId, o.houseId) ? 30 : 0);
}

export function weigh(w: World, k: Person, o: Person, t: MatchTerms): Weighing {
  const pl = me(w), e = elderOf(w, o);
  const notes: Weighing['notes'] = [];
  let s = 0;
  const add = (n: number, good?: string, bad?: string) => { s += n; const text = n > 0 ? good : bad; if (text && Math.abs(n) >= 3) notes.push({ text, good: n > 0 }); };
  const f = feel(w, e.id, pl.id), h = hatred(w, e.id, pl.id);
  add(f.affection * 0.3 + f.trust * 0.12 + f.respect * 0.2, `${nm(e)} thinks well of you`, `${nm(e)} doesn't care for you`);
  if (h > 10) add(-h * 0.35, undefined, `${He(e)} hasn't forgotten what's between you`);
  const d = weightOf(w, pl.houseId) - weightOf(w, o.houseId);
  add(clamp(d * 0.55, -22, 18), 'It is a step up for them', 'They would be marrying down');
  if (k.heritage !== o.heritage) add((w.day > 45 * YEAR ? -4 : -10) * (has(e, 'oldschool') ? 1.6 : 1), undefined, 'They want one of their own');
  if (w.player.heir?.id === k.id) add(12, `${first(k)} is named to come after you`);
  else if (w.player.heir?.passed.some((x) => x.id === k.id)) add(-6, undefined, `${first(k)} is the one you passed over`);
  if (has(k, 'handsome')) add(4, `${first(k)} is good to look at`);
  if (k.career || k.traits.includes('collegeman')) add(5, `${first(k)} has a profession`);
  if (['drinker', 'addict', 'gambler', 'philanderer'].some((x) => has(k, x))) add(-6, undefined, `They have heard things about ${first(k)}`);
  if (isInside(w, k)) add(-10, undefined, `${first(k)} is behind bars`);
  const x = outfitOf(w, pl), y = outfitOfHouse(w, o.houseId);
  if (x && y && x !== y) {
    if (atWar(w, x.id, y.id)) add(-12, undefined, 'There is a war on between you');
    const foe = liveOutfits(w).find((z) => z !== x && z !== y && (x.grudges?.[z.id] ?? 0) > 30 && (y.grudges?.[z.id] ?? 0) > 30);
    if (foe) add(8, `You both have trouble with ${foe.name}`);
  }
  if (activeFeud(w, pl.houseId, o.houseId)) add(has(e, 'vindictive') ? -14 : -5, undefined, 'There is blood between the houses');
  if (unionBetween(w, pl.houseId, o.houseId)) add(-9, undefined, 'The two houses are married already');
  // what is on the table
  if (t.cash) add(worthOf(w, e, t.cash), 'The money talks', 'You are asking them to pay for it');
  const v = t.place !== undefined ? w.venues.find((z) => z.id === t.place) : undefined;
  if (v) add(5 + v.tier * 6, `${cap(v.name)} goes with it`);
  if (t.even) { const fv = evenable(w, o); if (fv) add(SIZE[fv.size], 'What they owe you is forgotten'); }
  if (t.bury) add(-(5 + between(w, o) * 0.14), undefined, 'You want an old quarrel buried with it');
  if (t.pact) { const need = y && (w.wars.some((z) => !z.ended && (z.a === y.id || z.b === y.id)) ? 8 : d > 4 ? 4 : -6); add(need || -6, 'They could use your men behind them', 'They do not want to be bound to your fights'); }
  notes.sort((a, b) => Number(b.good) - Number(a.good));
  return { p: clamp(0.5 + (s - PASS) / 34, 0.02, 0.97), score: s, notes };
}

/** What the young person makes of it. Below nothing, it is against their will. */
export function will(w: World, k: Person, o: Person): { n: number; word: string } {
  if (k.id === w.player.charId) return { n: 10, word: 'your own business' };
  const f = feel(w, k.id, o.id);
  let n = 6 + f.affection * 0.4 - hatred(w, k.id, o.id) * 0.4 - Math.max(0, Math.abs(age(w, k) - age(w, o)) - 5) * 1.5 + feel(w, k.id, w.player.charId).affection * 0.08;
  if (has(k, 'proud') || has(k, 'modern') || has(k, 'lonewolf')) n -= 7;
  if (has(k, 'humble') || has(k, 'devout') || has(k, 'familyman')) n += 5;
  if (has(o, 'handsome')) n += 4;
  if (has(o, 'cruel') || has(o, 'drinker')) n -= 5;
  if (has(o, 'plain')) n -= 2;
  if (k.secrets.some((s) => s.kind === 'romance' && s.about !== o.id)) n -= 16;
  return { n, word: n >= 10 ? 'glad of it' : n >= 0 ? 'willing' : n >= -8 ? 'against it' : 'dead against it' };
}

// ---------------------------------------------------------------- the asking

function bar(w: World, k: Person | undefined, o: Person | undefined, t: MatchTerms): string | undefined {
  const pl = me(w);
  if (!k || !o || !matchable(w).some((x) => x.id === k.id) || !single(w, o) || !suits(w, k, o) || age(w, o) < 17) return 'That match cannot be made.';
  if (isInside(w, pl)) return insideWhy(w, pl);
  if (t.cash > Math.max(0, pl.wealth)) return `You do not have $${t.cash.toLocaleString()}.`;
  if (t.place !== undefined && !givable(w).some((v) => v.id === t.place)) return 'That place is not yours to give.';
  if ((w.player.cool?.[`match:${o.houseId}`] ?? 0) > w.day) return `The ${w.houses[o.houseId].name}s have given you their answer for this season.`;
  return undefined;
}
export const matchBar = bar;

/** Put it to them. They say yes, or no, or name what it would take. */
export function proposeMatch(c: Ctx, kid: number, other: number, terms: MatchTerms, free = false): string {
  const { w, rng } = c;
  const k = P(w, kid), o = P(w, other), pl = me(w);
  const t: MatchTerms = { ...terms, cash: Math.round(Number(terms.cash) || 0) };
  const why = bar(w, k, o, t);
  if (why || !k || !o) return why ?? 'Not possible.';
  if (!free) { if (hoursLeft(w) < MATCH_HOURS) return noHours(MATCH_HOURS); spendHours(w, MATCH_HOURS); }
  const e = elderOf(w, o), g = weigh(w, k, o, t);
  if (rng.chance(g.p)) return agree(c, k, o, t);
  (w.player.cool ??= {})[`match:${o.houseId}`] = w.day + 120;
  const lack = PASS + 5 - g.score;
  const more = t.cash + cashFor(w, e, Math.max(3, lack));
  if (g.score > PASS - 24 && more <= Math.max(era(w, 600), pl.wealth * 1.5)) {
    raise(c, 'match_counter', { kid: k.id, other: o.id, elder: e.id, cash: more, was: t.cash, place: t.place ?? -1, pact: t.pact ? 1 : 0, even: t.even ? 1 : 0, bury: t.bury ? 1 : 0 }, true);
    return `${nm(e)} didn't say yes and didn't say no. ${He(e)} said ${he(e)} would write, and you've known ${him(e)} long enough to know there'd be a number in it.`;
  }
  remember(w, pl.id, e.id, { kind: 'slight', act: 'turned_match_down', w: 6 });
  chron(w, { kind: 'match', text: `${nm(pl)} asked for ${nm(o)} on behalf of ${k.id === pl.id ? 'nobody but himself' : nm(k)}, and went home without an answer worth repeating.`.replace('himself', pl.sex === 'm' ? 'himself' : 'herself'), people: [pl.id, k.id, o.id], houses: [pl.houseId, o.houseId], weight: 1, public: false });
  return `${nm(e)} heard you out over coffee. Then ${he(e)} said ${first(o)} was young yet, which ${he(o)} is not, and had somebody wrap up the rest of the cake for you to take home. You've been refused with worse.`;
}

/** It is settled. The wedding is in a few months, and the terms change hands on the day. */
export function agree(c: Ctx, k: Person, o: Person, t: MatchTerms): string {
  const { w, rng } = c;
  const pl = me(w), e = elderOf(w, o), wl = will(w, k, o);
  const m: Betrothal = { id: nid(w), mine: k.id, other: o.id, day: w.day, wed: w.day + rng.int(55, 130), terms: t, against: wl.n < 0 || undefined };
  (w.matches ??= []).push(m);
  remember(w, e.id, pl.id, { kind: 'bond', act: 'made_the_match', w: 10 });
  if (wl.n < 0) remember(w, k.id, pl.id, { kind: 'wound', act: 'married_off', w: wl.n < -8 ? 16 : 9 });
  chron(w, { kind: 'match', text: `${nm(k)} is promised to ${nm(o)}. ${t.cash > 0 ? `There is $${t.cash.toLocaleString()} going with it, and everybody has a different number.` : t.cash < 0 ? `The ${folk(w.houses[o.houseId].name)} are paying for the privilege, which has been noticed.` : 'No money is changing hands, which has been noticed.'}`, people: [k.id, o.id, pl.id], houses: [pl.houseId, o.houseId], weight: 2, public: true });
  const says = k.id === pl.id ? 'You have a suit to buy.'
    : wl.n < -8 ? `You told ${first(k)} at supper. ${He(k)} put ${his(k)} napkin on the plate, on top of the food, and went upstairs.`
      : wl.n < 0 ? `You told ${first(k)} at supper. ${He(k)} said, "If that's what you want," and passed the bread, and didn't eat any.`
        : wl.n < 10 ? `You told ${first(k)} at supper. ${He(k)} asked if ${he(o)} could at least dance.` : `You told ${first(k)} at supper, and ${he(k)} knocked over the wine getting up to kiss you.`;
  return `${nm(e)} said yes and shook on it, and then held on to your hand a while so the room could see. The wedding is in ${Math.max(2, Math.round((m.wed - w.day) / 30.44))} months. ${says}`;
}

// ---------------------------------------------------------------- between the handshake and the church

export function matchesMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const m of (w.matches ?? []).slice()) {
    const k = P(w, m.mine), o = P(w, m.other);
    const drop = () => { w.matches = w.matches!.filter((x) => x !== m); };
    if (!isAlive(k) || !isAlive(o) || isAlive(P(w, k.spouse)) || isAlive(P(w, o.spouse))) { drop(); continue; }
    if (k.houseId !== w.player.houseId) { drop(); continue; }
    const x = outfitOf(w, me(w)), y = outfitOfHouse(w, o.houseId);
    if (x && y && x !== y && atWar(w, x.id, y.id) && !m.terms.pact && rng.chance(0.35)) {
      drop();
      chron(w, { kind: 'match', text: `There will be no wedding between ${nm(k)} and ${nm(o)}. The dress was half made. There is a war on.`, people: [k.id, o.id], houses: [k.houseId, o.houseId], weight: 2, public: true });
      if (manual(w)) raise(c, 'notice', { title: 'The wedding is off', text: `The ${w.houses[o.houseId].name}s sent back the ring by a boy on a bicycle. Nobody blamed anybody. It's the war. ${first(k)}'s aunt has asked what she's supposed to do with forty pounds of almonds.` });
      continue;
    }
    if (m.against && manual(w) && w.day < m.wed && rng.chance(0.1)) { m.against = undefined; raise(c, 'match_bolt', { match: m.id, kid: k.id, other: o.id }); continue; }
    if (w.day < m.wed || isInside(w, k) || isInside(w, o)) continue;
    if (manual(w)) { if (!w.pending.some((d) => d.kind === 'kin_wedding' && Number(d.ctx.match) === m.id) && !w.director?.held.some((d) => d.kind === 'kin_wedding')) raise(c, 'kin_wedding', { match: m.id, kid: k.id, other: o.id, low: era(w, 150), mid: era(w, 600), high: era(w, 1800) }, true); }
    else hold(c, m, 0);
  }
}
export function breakOff(c: Ctx, id: number, theirs: boolean) {
  const { w } = c;
  const m = w.matches?.find((x) => x.id === id);
  if (!m) return;
  w.matches = w.matches!.filter((x) => x !== m);
  const o = P(w, m.other);
  if (!o || theirs) return;
  const e = elderOf(w, o), x = outfitOf(w, me(w)), y = outfitOfHouse(w, o.houseId);
  remember(w, e.id, w.player.charId, { kind: 'humiliation', act: 'left_at_altar', w: 18, witnesses: 6 });
  if (x && y && x !== y) (y.grudges ??= {})[x.id] = (y.grudges[x.id] ?? 0) + 12;
}

/** The day itself: the terms change hands, and two houses are one family. */
export function hold(c: Ctx, m: Betrothal, extra: number): string {
  const { w } = c;
  const k = w.people[m.mine], o = w.people[m.other], pl = me(w), e = elderOf(w, o);
  w.matches = (w.matches ?? []).filter((x) => x !== m);
  const [g, b] = k.sex === 'm' ? [k, o] : [o, k];
  const bh = b.houseId, t = m.terms, theirs = o.houseId;
  const mine = outfitOf(w, pl), them = outfitOfHouse(w, theirs);
  wedding(c, g, b);
  const u = noteUnion(c, g, b, bh);
  if (u) { wear(w, u, extra + (t.pact ? 8 : 0) - (will(w, k, o).n < 0 ? 12 : 0)); if (t.pact) u.pact = true; }
  const said: string[] = [];
  if (t.cash > 0) { const n = Math.min(t.cash, Math.max(0, Math.round(pl.wealth))); pocket(w, n, `${first(k)}'s wedding: to the ${w.houses[theirs].name}s`); e.wealth += n; said.push(n < t.cash ? `You were $${(t.cash - n).toLocaleString()} short on the day, and ${nm(e)} counted it twice.` : `The envelope went across the table under a napkin.`); if (n < t.cash && u) wear(w, u, -12, 'The money was short on the day.'); }
  if (t.cash < 0) { const n = Math.min(-t.cash, Math.max(0, Math.round(e.wealth))); e.wealth -= n; pocket(w, -n, `${first(k)}'s wedding: from the ${w.houses[theirs].name}s`); said.push(`${nm(e)} paid you $${n.toLocaleString()} in the cloakroom${n < -t.cash ? `, which is $${(-t.cash - n).toLocaleString()} short, and said the rest was as good as in your pocket` : ''}.`); }
  const v = t.place !== undefined ? w.venues.find((z) => z.id === t.place) : undefined;
  if (v && them && mine && v.owner === mine.id && them !== mine) { claimVenue(c, v, them, true); said.push(`${cap(v.name)} belongs to ${them.name} now.`); }
  if (t.even) { const f = owedBy(w, pl.houseId, theirs).slice().sort((a, z) => SIZE[z.size] - SIZE[a.size])[0]; if (f) { f.status = 'forgiven'; f.closed = w.day; said.push('What they owed you was crossed out of the book.'); } }
  if (t.bury) {
    if (mine && them && mine !== them) { if (them.grudges) them.grudges[mine.id] = (them.grudges[mine.id] ?? 0) * 0.2; if (mine.grudges) mine.grudges[them.id] = (mine.grudges[them.id] ?? 0) * 0.2; }
    for (const [a, z] of [[e, pl], [pl, e]]) { const r = w.idx?.rm.get(a.id)?.get(z.id); if (r) for (const q of r.mems) if (q.kind === 'wound' || q.kind === 'humiliation' || q.kind === 'slight') q.w *= 0.4; }
    said.push('The old quarrel was not mentioned, and it will go on not being mentioned.');
  }
  if (u && mine && them) u.seen = Math.max(mine.grudges?.[them.id] ?? 0, them.grudges?.[mine.id] ?? 0);
  return said.join(' ');
}

// ---------------------------------------------------------------- when they come to you

/** Somebody has a son or a daughter, and has noticed yours. */
export function offerMatch(c: Ctx): Offer | undefined {
  const { w, rng } = c;
  const mine = matchable(w).filter((p) => age(w, p) >= 18 && age(w, p) <= 36);
  if (!mine.length) return undefined;
  const k = rng.pick(mine);
  const c1 = candidatesFor(w, k, 24).filter((o) => !((w.player.cool?.[`match:${o.houseId}`] ?? 0) > w.day)).map((o) => ({ o, g: weigh(w, k, o, NO_TERMS) })).filter((x) => x.g.score > PASS - 14);
  const pick = rng.weighted(c1, (x) => Math.max(1, x.g.score + 8));
  if (!pick) return undefined;
  const e = elderOf(w, pick.o);
  const over = pick.g.score - PASS;
  const cash = over > 6 ? -Math.min(cashFor(w, e, Math.min(16, over)), Math.round(Math.max(0, e.wealth) * 0.3 / 50) * 50) : over < -4 ? cashFor(w, e, -over) : 0;
  if (cash > w.people[w.player.charId].wealth * 0.6) return undefined;   // they have asked about him first, and know what he hasn't got
  return { kind: 'match_offer', with: { kid: k.id, other: pick.o.id, elder: e.id, cash }, taken: () => { (w.player.cool ??= {})[`match:${pick.o.houseId}`] = w.day + 365; } };
}

/** At the end of a war: a wedding, if there are two young people for it. The player is asked, not told. */
export function treatyMatch(c: Ctx, a: Outfit, b: Outfit): string | undefined {
  const { w } = c;
  const pair = treatyPair(w, a, b);
  if (!pair) return undefined;
  const [g, f] = pair;
  const mine = manual(w) ? [g, f].find((p) => p.houseId === w.player.houseId) : undefined;
  if (mine) {
    const other = mine === g ? f : g;
    raise(c, 'match_offer', { kid: mine.id, other: other.id, elder: elderOf(w, other).id, cash: 0, peace: 1 });
    return `a wedding was talked about, between ${nm(g)} and ${nm(f)}`;
  }
  const bh = f.houseId;
  wedding(c, g, f);
  const u = noteUnion(c, g, f, bh); if (u) { u.pact = true; wear(w, u, 8); }
  return `${nm(g)} marries ${nm(f)}`;
}

/** Yearly: the men at the head of the other outfits look round for sons-in-law. */
export function arrangeYearly(c: Ctx) {
  const { w, rng } = c;
  unionsOf(w);
  const live = liveOutfits(w).filter((o) => !manual(w) || o.id !== me(w).outfitId);
  for (const o of rng.shuffle(live.slice())) {
    if (liveUnions(w).length > 60 || !rng.chance(0.1)) continue;
    const near = live.filter((x) => x !== o && (x.heritage === o.heritage || rng.chance(0.2)) && (x.grudges?.[o.id] ?? 0) < 60 && !atWar(w, x.id, o.id));
    for (const x of rng.shuffle(near)) {
      const pair = treatyPair(w, o, x);
      if (!pair || unionBetween(w, pair[0].houseId, pair[1].houseId) || (manual(w) && pair.some((p) => p.houseId === w.player.houseId))) continue;
      const bh = pair[1].houseId;
      wedding(c, pair[0], pair[1]);
      const u = noteUnion(c, pair[0], pair[1], bh); if (u) wear(w, u, 6);
      break;
    }
  }
}
