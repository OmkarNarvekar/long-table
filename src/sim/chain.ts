// A case that climbs. When a man who did a thing on somebody's word starts talking, he can give them one name: the man who spoke to
// him. Then they go to work on that man, and so on up, one mouth at a time, until they reach whoever wanted it done or somebody
// takes a link out of the middle. The links can be killed, sent abroad, sat across from their own brother, asked to do the years
// themselves, or paid. Every way costs something, and a killing is an order too, with a man on the end of it who can say whose.
// Once the Enterprise Act bites (law.ts) the whole family is the crime, and none of this saves the man at the top any more.
import type { Carry, Investigation, Person, Trail, Work, World } from './types';
import { YEAR, yearOf } from './calendar';
import { murder } from './acts';
import { activeInformant, flip, killedAsRat, pressure } from './informants';
import { infl } from './kit';
import { giveUp, hush, knowHooks, noteKilling, pathOf, worthNow } from './knows';
import { addHeat, caseStrength, openCases } from './law';
import { handsMonthly } from './hands';
import { members } from './outfits';
import { sendToPrison } from './prison';
import { fedCover, policeCover } from './seats';
import { isSchemer } from './schemers';
import { first, he, nm } from './text';
import { chron, feel, has, hatred, isAlive, isAway, isInside, isJailed, loyalty, P, remember, siblings, skill, type Ctx } from './world';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const era = (w: World, n: number) => Math.round((n * infl(w)) / 10) * 10;
const human = (w: World, id: number) => id === w.player.charId && !w.player.auto;
const count = (w: World, k: 'trails' | 'climbs' | 'trailTops' | 'bossNamed' | 'cutKill' | 'cutAway' | 'cutKin' | 'cutCarry' | 'cutPay' | 'cutMissed' | 'leftOpen') => { w.metrics[k] = (w.metrics[k] ?? 0) + 1; };
export type Cut = 'kill' | 'away' | 'kin' | 'carry' | 'pay';
export const chainHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, number | string>) => void } = {};

export const live = (t: Trail | undefined): t is Trail => !!t && t.end === undefined;
/** How much a jury makes of him. Nobody much is believed about anybody bigger. */
export const believed = (p: Person) => clamp(0.55 + p.standing / 110, 0.55, 1.15);

// ---------------------------------------------------------------- the climb

/** The highest man who has talked puts a name to the next one up. */
function nameNext(c: Ctx, inv: Investigation, t: Trail) {
  const { w } = c, who = P(w, t.path[t.at]), up = P(w, t.path[t.at + 1]);
  const x = w.work?.find((y) => y.id === t.work);
  if (!who || !up || !isAlive(up)) return finish(w, inv, 'cold');
  const n = Math.max(3, Math.round((4 + (x ? worthNow(w, x) : 5) * 0.7) * believed(who)));
  inv.evidence.push({ kind: 'informant', against: up.id, w: n, day: w.day, source: who.id, what: `what ${nm(who)} said about whose word it was: ${t.what}`, trail: true, ...(t.what.startsWith('the killing of') ? { murder: true } : {}) });
  if (!inv.targets.includes(up.id)) inv.targets.push(up.id);
  addHeat(up, 5);
  t.pushed = undefined;
  if (t.at + 1 >= t.path.length - 1) {
    count(w, 'trailTops'); if (up.rank === 'boss') count(w, 'bossNamed');
    finish(w, inv, 'top');
  }
}
function finish(w: World, inv: Investigation, how: NonNullable<Trail['how']>) {
  const t = inv.trail;
  if (!t || t.end !== undefined) return;
  t.end = w.day; t.how = how;
  (inv.worked ??= []).push(t.work);
}
/** A man low down has said whose word it was. The case has somewhere to go. */
export function begin(c: Ctx, inv: Investigation, x: Work, pid: number) {
  const { w } = c, path = pathOf(x), at = path.indexOf(pid);
  if (at < 0 || at >= path.length - 1 || live(inv.trail) || inv.worked?.includes(x.id)) return;
  inv.trail = { work: x.id, what: x.what, path, at, since: w.day };
  count(w, 'trails');
  nameNext(c, inv, inv.trail);
}
function look(c: Ctx, inv: Investigation) {
  const { w, rng } = c;
  if (inv.trail && w.day - (inv.trail.end ?? w.day) < 60 || !w.work?.length || !rng.chance(0.6)) return;
  let best: { x: Work; who: number; n: number } | undefined;
  for (const x of w.work) {
    if (x.outfit !== inv.outfit || !x.via?.length || inv.worked?.includes(x.id)) continue;
    const n = worthNow(w, x);
    if (n < 2.5 || best && n <= best.n) continue;
    const path = pathOf(x);
    for (let i = path.length - 2; i >= 0; i--) if (isAlive(P(w, path[i])) && inv.sources.includes(path[i]) && activeInformant(w, path[i])?.kind === 'flipped') { best = { x, who: path[i], n }; break; }
  }
  if (best) begin(c, inv, best.x, best.who);
}
/** They have his name, and they put it in front of him. How near he is to giving them the next one. */
export function turnOdds(c: Ctx, p: Person, inv: Investigation): number {
  const x = pressure(c, p, inv) + 16 - ((p.hush?.until ?? 0) > c.w.day ? p.hush!.n : 0) - (isInside(c.w, p) ? 0 : 4);
  return 0.35 / (1 + Math.exp(-(x - 29) / 8));
}
function climb(c: Ctx, inv: Investigation, t: Trail) {
  const { w, rng } = c, next = P(w, t.path[t.at + 1]), low = P(w, t.path[t.at]);
  const lowId = t.path[t.at];
  if (!isAlive(next) || !isAlive(low) && !inv.evidence.some((e) => e.trail && e.source === lowId && !e.lost)) { finish(w, inv, 'cut'); return; }
  if (w.day - t.since > 4 * YEAR) return finish(w, inv, 'cold');
  if (isAway(w, next) || next.outfitId !== inv.outfit) return;
  if (human(w, next.id)) {
    if (!t.pushed && rng.chance(0.4)) { t.pushed = w.day; chainHooks.raise?.(c, 'chain_squeeze', { inv: inv.id }); }
    return;
  }
  if (activeInformant(w, next.id) || rng.chance(turnOdds(c, next, inv))) stepUp(c, inv, t, next);
}
/** He gives them the man above him. */
export function stepUp(c: Ctx, inv: Investigation, t: Trail, p: Person) {
  if (!activeInformant(c.w, p.id)) flip(c, p, inv);
  else if (!inv.sources.includes(p.id)) inv.sources.push(p.id);
  t.at = t.path.indexOf(p.id);
  count(c.w, 'climbs');
  nameNext(c, inv, t);
}

// ---------------------------------------------------------------- taking a link out

/** The blood relative who could sit in a courtroom and be looked at. */
export function brotherOf(w: World, p: Person): Person | undefined {
  const men = [...siblings(w, p), P(w, p.father), ...p.children.map((id) => P(w, id))].filter((k): k is Person => isAlive(k) && k.sex === 'm' && !isInside(w, k) && w.day - k.born > 18 * YEAR);
  return men.sort((a, b) => feel(w, p.id, b.id).affection - feel(w, p.id, a.id).affection)[0];
}
export const cutCost = (w: World, how: Cut, v: Person): number => (how === 'away' ? era(w, 900) : how === 'kin' ? era(w, 350) : how === 'pay' ? era(w, 250 + v.standing * 6) : how === 'carry' ? carryPay(w, v) * 3 : 0);
export const carryPay = (w: World, v: Person) => era(w, 45 + v.standing * 0.8);
/** The case that has this man's name on its way to that one, if there is one. */
export function trailOf(w: World, by: number, v: number): { inv: Investigation; t: Trail } | undefined {
  for (const inv of w.cases ?? []) if (inv.phase !== 'closed' && inv.trail && inv.trail.path[inv.trail.path.indexOf(v) + 1] === by && inv.trail.path.includes(v) && inv.trail.how !== 'cold') return { inv, t: inv.trail };
  return undefined;
}
export function cutOdds(c: Ctx, by: Person, v: Person, how: Cut): number {
  const { w } = c, lo = loyalty(w, v.id, by.id), hate = hatred(w, v.id, by.id);
  switch (how) {
    case 'kill': return clamp(0.8 - (skill(v, 'cunning') - 8) * 0.015 - (has(v, 'paranoid') ? 0.1 : 0) - (isInside(w, v) ? 0.35 : 0), 0.3, 0.92);
    case 'away': return clamp(0.6 + lo / 200 - hate / 120 - (has(v, 'familyman') ? 0.15 : 0) + (has(v, 'coward') ? 0.15 : 0), 0.1, 0.92);
    case 'kin': { const k = brotherOf(w, v); return k ? clamp(0.4 + feel(w, v.id, k.id).affection / 220 + (has(v, 'familyman') ? 0.15 : 0) + (has(v, 'offtheboat') ? 0.08 : 0) - hate / 200, 0.1, 0.9) : 0; }
    case 'carry': return clamp(0.12 + lo / 130 + (has(v, 'standup') ? 0.3 : 0) + (has(v, 'oldschool') ? 0.18 : 0) - (has(v, 'coward') ? 0.35 : 0) - (has(v, 'twofaced') ? 0.2 : 0) - (activeInformant(w, v.id) ? 0.3 : 0) - hate / 80, 0.02, 0.85);
    case 'pay': return activeInformant(w, v.id) ? 0.03 : clamp(0.75 + lo / 250 - hate / 100, 0.15, 0.95);
  }
}
/** What he said is struck out, or as good as: he will not stand up and say it. */
function takeBack(w: World, v: Person) {
  for (const inv of w.cases ?? []) if (inv.phase !== 'closed') for (const e of inv.evidence) if (e.source === v.id && (e.kind === 'informant' || e.kind === 'witness')) e.lost = true;
  const inf = activeInformant(w, v.id);
  if (inf) inf.burned = w.day;
}
export interface CutResult { ok: boolean; shooter?: Person; kin?: Person; years?: number; pay?: number }
/** One man takes the link below him out of the chain, or tries to. The caller pays for it and tells it. */
export function cut(c: Ctx, by: Person, v: Person, how: Cut): CutResult {
  const { w, rng } = c, o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined, on = trailOf(w, by.id, v.id);
  if (!o || !isAlive(v)) return { ok: false };
  const ok = rng.chance(cutOdds(c, by, v, how));
  const done = () => { if (on && live(on.t)) finish(w, on.inv, 'cut'); };
  /** He knows what was meant for him, and goes to the only people who want him alive. */
  const bolts = () => { count(w, 'cutMissed'); if (human(w, v.id)) return; if (on && live(on.t) && on.t.path.indexOf(v.id) > on.t.at) stepUp(c, on.inv, on.t, v); };
  if (how === 'kill') {
    const shooter = shooterFor(w, by, v);
    if (!shooter) return { ok: false };
    if (!ok) { remember(w, v.id, by.id, { kind: 'wound', act: 'plotted_murder', w: 30 }); bolts(); return { ok, shooter }; }
    const wasHand = by.hand?.who === v.id, rat = !!activeInformant(w, v.id);
    if (!rat && o.boss === by.id) killedAsRat(c, o.id, v);
    murder(c, shooter, v, { reason: 'somebody thought he might talk' });
    if (isAlive(v)) return { ok: false, shooter };
    noteKilling(w, by, shooter, v);
    if (wasHand) { by.handsLost = (by.handsLost ?? 0) + 1; by.hand = undefined; }
    count(w, 'cutKill'); done();
    return { ok, shooter };
  }
  if (how === 'away') {
    if (!ok) { remember(w, v.id, by.id, { kind: 'slight', act: 'told_to_go', w: 8 }); return { ok }; }
    v.away = { since: w.day, until: w.day + rng.int(500, 1100), why: 'his health', where: OLD_COUNTRY[v.heritage] ?? 'a cousin\'s place in Florida' };
    if (by.hand?.who === v.id) by.hand = undefined;
    count(w, 'cutAway'); done();
    return { ok };
  }
  if (how === 'kin') {
    const kin = brotherOf(w, v);
    if (!kin) return { ok: false };
    remember(w, kin.id, by.id, { kind: 'slight', act: 'used_brother', w: 14, victim: v.id });
    remember(w, v.id, by.id, ok ? { kind: 'dread', act: 'brought_brother', w: 24, victim: kin.id } : { kind: 'slight', act: 'brought_brother', w: 16, victim: kin.id });
    if (!ok) { bolts(); return { ok, kin }; }
    takeBack(w, v); hush(w, v, 45, 1400);
    count(w, 'cutKin'); done();
    return { ok, kin };
  }
  if (how === 'carry') {
    if (!ok) { remember(w, v.id, by.id, { kind: 'slight', act: 'asked_to_carry', w: 9 }); return { ok }; }
    const years = rng.int(4, 9), pay = carryPay(w, v), x = w.work?.filter((y) => y.via && pathOf(y).includes(v.id)).sort((a, b) => b.wt - a.wt)[0];
    takeBack(w, v); hush(w, v, 60, Math.round(years * YEAR));
    if (by.hand?.who === v.id) by.hand = undefined;
    remember(w, by.id, v.id, { kind: 'debt', act: 'carried_it', w: 26 });
    v.standing = Math.min(100, v.standing + 6);
    if (!isInside(w, v)) sendToPrison(c, v, yearOf(w.day) >= 1970 && on?.inv.agency === 'federal' ? 'federal' : 'coldwater', w.day + Math.round(years * YEAR), 'something he swears was his own idea', on?.inv.id);
    (w.carries ??= []).push({ who: v.id, by: by.id, what: on?.t.what ?? x?.what ?? 'an old piece of business', until: w.day + Math.round(years * YEAR), pay, missed: 0, work: on?.t.work ?? x?.id ?? -1 });
    count(w, 'cutCarry'); done();
    return { ok, years, pay };
  }
  if (ok) { hush(w, v, 24, 540); remember(w, v.id, by.id, { kind: 'debt', act: 'made_it_right', w: 10 }); count(w, 'cutPay'); }
  v.wealth += cutCost(w, 'pay', v);
  return { ok };
}
const OLD_COUNTRY: Partial<Record<Person['heritage'], string>> = { italian: 'his mother\'s village', irish: 'an uncle\'s farm in Mayo', jewish: 'a cousin\'s hotel in the mountains', chinese: 'an uncle\'s shop on the other coast', puertorican: 'the island' };
export function shooterFor(w: World, by: Person, v: Person): Person | undefined {
  const o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined;
  if (!o) return undefined;
  const n = (m: Person) => skill(m, 'nerve') + skill(m, 'discretion') * 0.5 + loyalty(w, m.id, by.id) * 0.12 - Math.max(0, loyalty(w, m.id, v.id)) * 0.15 + (m.capo === by.id ? 4 : 0) - (m.capo === v.id ? 12 : 0) - (m.houseId === v.houseId ? 90 : 0);
  return members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m) && m.id !== v.id && m.id !== by.id && m.id !== w.player.charId && m.houseId !== v.houseId).sort((a, b) => n(b) - n(a))[0];
}

// ---------------------------------------------------------------- what the men above do about it

/** What one man would do about the one below him, going by his nature. `near`: they are at the next door. */
export function wouldDo(c: Ctx, by: Person, v: Person, near: boolean): Cut | undefined {
  const { w, rng } = c, late = yearOf(w.day) >= 1985, warm = Math.max(0, feel(w, by.id, v.id).affection);
  const mild = has(by, 'merciful') || by.houseId === v.houseId || by.friends?.includes(v.id);
  const kill = mild ? 0 : (0.05 + (has(by, 'cruel') ? 0.4 : 0) + (has(by, 'vindictive') ? 0.12 : 0) + (has(by, 'paranoid') ? 0.18 : 0) + (has(by, 'hotblooded') ? 0.1 : 0) + (has(by, 'coward') ? 0.1 : 0) + (by.hand?.who === v.id && by.hand.why === 'patsy' ? 0.35 : 0)) * (near ? 1 : 0.2) * (late ? 0.6 : 1) * clamp(1 - warm / 90, 0.15, 1);
  const opts: [Cut | undefined, number][] = [
    ['kill', kill],
    ['away', 0.35 + (has(by, 'patient') ? 0.15 : 0)],
    ['kin', brotherOf(w, v) && (activeInformant(w, v.id) || near) ? 0.18 : 0],
    ['carry', has(v, 'standup') || has(v, 'oldschool') || loyalty(w, v.id, by.id) > 45 ? 0.25 : 0.04],
    ['pay', 0.35 + (has(by, 'generous') ? 0.2 : 0) - (has(by, 'greedy') ? 0.15 : 0)],
    [undefined, 0.2 + (has(by, 'trusting') ? 0.25 : 0)],
  ];
  return rng.weighted(opts, (x) => Math.max(0, x[1]))![0];
}
export const hears = (w: World, p: Person, inv: Investigation) => clamp(0.2 + (skill(p, 'cunning') - 8) * 0.015 + Math.max(0, inv.agency === 'police' || inv.agency === 'da' ? policeCover(w, p.outfitId) : fedCover(w, p.outfitId)) * 0.35 + (p.outfitId !== null && inv.knownBy.includes(p.outfitId) ? 0.15 : 0), 0.05, 0.75);

function above(c: Ctx, inv: Investigation, t: Trail) {
  const { w, rng } = c;
  for (let i = t.path.length - 1; i > t.at; i--) {
    const by = P(w, t.path[i]), v = P(w, t.path[i - 1]);
    if (!isAlive(by) || isInside(w, by) || !isAlive(v) || by.outfitId !== inv.outfit || v.outfitId !== inv.outfit || t.heard?.includes(by.id) || activeInformant(w, by.id) || !rng.chance(hears(w, by, inv))) continue;
    (t.heard ??= []).push(by.id);
    if (human(w, by.id)) { chainHooks.raise?.(c, 'chain_sign', { inv: inv.id, who: v.id }); continue; }
    // the man who advises the boss hears of it first, and has his own chair to think about
    const o = w.outfits[inv.outfit], adv = by.rank === 'boss' ? members(w, o).find((m) => (m.rank === 'consigliere' || m.rank === 'underboss') && !isInside(w, m) && m.id !== v.id) : undefined;
    if (adv) {
      if (human(w, adv.id)) { chainHooks.raise?.(c, 'chain_counsel', { inv: inv.id, who: v.id }); continue; }
      if (isSchemer(adv) && loyalty(w, adv.id, by.id) < 25 && rng.chance(0.4)) { count(w, 'leftOpen'); continue; }
    }
    const near = i - 1 === t.at || i - 2 === t.at || inv.phase === 'grand_jury' || caseStrength(w, inv, by.id) >= 14;
    act(c, inv, by, v, near);
    if (!live(t)) return;
  }
}
/** Somebody else decides about the man below him. If that is the player, he sees only the signs of it. */
export function act(c: Ctx, inv: Investigation, by: Person, v: Person, near: boolean) {
  const { w } = c, how = wouldDo(c, by, v, near);
  if (human(w, v.id)) { chainHooks.raise?.(c, 'chain_kind', { inv: inv.id, by: by.id, how: how === 'kill' ? 'kill' : how ? 'pay' : 'none' }); return; }
  if (!how) return;
  const o = w.outfits[inv.outfit], cost = cutCost(w, how, v);
  if (cost && o.cash < cost) return;
  o.cash -= cost;
  const r = cut(c, by, v, how);
  const pl = w.people[w.player.charId];
  if (how === 'away' && r.ok && pl?.outfitId === o.id) chron(w, { kind: 'notice', text: `${nm(v)} has gone to ${v.away?.where} for ${v.sex === 'm' ? 'his' : 'her'} health. ${first(v)} was never sick a day. Nobody at the club has asked what ${he(v)}'s got.`, people: [v.id], houses: [v.houseId], weight: 1, public: false });
}

// ---------------------------------------------------------------- the month

export function chainMonthly(c: Ctx) {
  const { w, rng } = c;
  handsMonthly(c);
  for (const inv of openCases(w)) {
    if (inv.phase === 'indicted' || inv.phase === 'closed') continue;
    if (!live(inv.trail)) { look(c, inv); if (!live(inv.trail)) continue; }
    above(c, inv, inv.trail!);
    if (live(inv.trail)) climb(c, inv, inv.trail);
  }
  cellsMonthly(c);
  carriesMonthly(c);
  // the ones who were sent away: some of them can't stand it
  for (const inv of openCases(w)) for (const e of inv.evidence) {
    const p = P(w, e.source);
    if (!e.trail || !isAlive(p) || !isAway(w, p) || p.away!.why !== 'his health' || !rng.chance(0.025)) continue;
    p.away = undefined;
    chron(w, { kind: 'notice', text: `${nm(p)} is back in New Harrow, thinner, with a suitcase tied with rope. ${first(p)} says the bread over there is no good. Two men from the prosecutor's office were at the pier.`, people: [p.id], houses: [p.houseId], weight: 2, public: true });
  }
}
/** A man locked up not long after doing something on another man's word has that to sell. (What he has on the player is knows.ts.) */
function cellsMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const x of w.work ?? []) {
    if (!x.via?.length || x.outfit === null || w.day - x.day > 2 * YEAR || x.told?.includes(x.leader)) continue;
    const p = P(w, x.leader);
    if (!isAlive(p) || !isJailed(w, p) || p.outfitId !== x.outfit || human(w, p.id) || human(w, x.via[0]) || activeInformant(w, p.id)) continue;
    const n = pressure(c, p) - ((p.hush?.until ?? 0) > w.day ? p.hush!.n : 0);
    if (!rng.chance(0.12 / (1 + Math.exp(-(n - 12) / 7)))) continue;
    const open = openCases(w).filter((i) => i.outfit === x.outfit && i.phase !== 'indicted');
    if (open.length || rng.chance(0.35)) giveUp(c, p, x, open[0]);
  }
}
/** The families of the men who are doing somebody else's years. Miss it three times and he remembers how it was. */
function carriesMonthly(c: Ctx) {
  const { w } = c;
  if (!w.carries?.length) return;
  w.carries = w.carries.filter((k) => {
    const v = P(w, k.who), by = P(w, k.by);
    if (!isAlive(v) || !isAlive(by) || !isInside(w, v) || w.day >= k.until) { if (isAlive(v) && isAlive(by) && k.missed < 3) remember(w, v.id, by.id, { kind: 'esteem', act: 'kept_up_payments', w: 14 }); return false; }
    const o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined, mine = by.id === w.player.charId;
    if (mine && by.wealth >= k.pay) { by.wealth -= k.pay; v.wealth += k.pay; (w.ledger ??= []).push({ day: w.day, line: `${nm(v)}'s family, while ${he(v)} is away`, amount: -k.pay }); k.missed = 0; return true; }
    if (!mine && o && o.cash >= k.pay) { o.cash -= k.pay; k.missed = 0; return true; }
    k.missed++;
    if (k.missed < 3) { if (mine) chainHooks.raise?.(c, 'carry_missed', { who: v.id, n: k.missed }); return true; }
    talksAfterAll(c, k, v, by);
    return false;
  });
}
function talksAfterAll(c: Ctx, k: Carry, v: Person, by: Person) {
  const { w } = c;
  v.hush = undefined;
  remember(w, v.id, by.id, { kind: 'betrayal', act: 'envelopes_stopped', w: 30 });
  const inv = openCases(w).find((i) => i.outfit === by.outfitId && i.phase !== 'indicted'), x = w.work?.find((y) => y.id === k.work);
  if (inv) {
    flip(c, v, inv);
    if (x && inv.worked) inv.worked = inv.worked.filter((id) => id !== x.id);
    if (x && !live(inv.trail)) begin(c, inv, x, v.id);
  }
  if (by.id === w.player.charId) chron(w, { kind: 'law', text: `Three envelopes didn't come, and ${nm(v)}'s wife took the train up to tell ${v.sex === 'm' ? 'him' : 'her'} so. ${first(v)} has asked to see a prosecutor. ${v.sex === 'm' ? 'His' : 'Her'} memory has come back.`, people: [v.id], houses: [w.player.houseId], weight: 2, public: false });
}

export function wireChain() {
  knowHooks.up = (c, inv, x, pid) => begin(c, inv, x, pid);
}
