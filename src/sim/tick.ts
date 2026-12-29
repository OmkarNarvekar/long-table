// The clock. Days pass; most decisions land monthly; the wider city moves quarterly.
import { dateOf, yearOf } from './calendar';
import { ensureProprietors } from './proprietors';
import type { Person, World } from './types';
import { age, ensureIndex, has, houseMembers, isAlive, pruneRels, writing, type Ctx } from './world';
import { comingOfAge, immigration, lifeTick, marriageTick } from './life';
import { think } from './mind';
import { tickSchemes, tickSecrets } from './schemes';
import { spreadRumours } from './rumour';
import { fadeMemories, performTelling } from './memory';
import { tickFeuds, tickHostility } from './hostility';
import { favoursOwedBy, favoursOwedTo, lapseFavours } from './favours';
import { outfitTick, settleStanding } from './outfits';
import { maybeNickname } from './acts';
import { raise, seasonalPlayerEvents } from './events';
import { director } from './director';
import { checkEnd, trackLine } from './ending';
import { threadsWeekly } from './threads';
import { layerThreeMonthly, layerThreeQuarterly, layerThreeYearly, layerTwoMonthly, layerTwoQuarterly, layerTwoYearly } from './layers';
import { doRounds } from './rounds';
import { ext, rules } from './ext';

/** Advance one day. Returns true if a month boundary was crossed. What a day brings is news, whatever set the days going. */
export function advanceDay(c: Ctx): boolean { return writing('news', () => aDay(c)); }
function aDay(c: Ctx): boolean {
  const { w } = c;
  wire();
  if (w.player.rounds?.on) doRounds(c);
  w.day++;
  trackLine(w);
  checkEnd(w);
  // overseas in uniform, there are no hours in the day for the life back home
  w.player.ap = isAway(w, w.people[w.player.charId]) ? 0 : dayHours(w);
  // a regency ends when the child is grown: the player takes the house back
  if (w.player.regencyUntil !== undefined && w.day >= w.player.regencyUntil) {
    w.player.regencyUntil = undefined;
    w.player.auto = false;
    raise(c, 'came_of_age', {}, true);
  }
  jobsDaily(c);
  if (w.people[w.player.charId]?.inside) { prisonDaily(c); penDaily(c); }
  proxyDaily(c);
  troublesDaily(c);
  director.daily(c);
  ext.day(c);
  const t = dateOf(w.day);
  const monthStart = t.d === 1;
  if (monthStart) monthly(c, t.m);
  else if (w.day % 7 === 0) threadsWeekly(c);
  if (w.day % 7 === 0) ext.week(c);
  // what the street thinks of the player is measured once the day is done
  governStanding(w);
  return monthStart;
}

export function monthly(c: Ctx, month: number) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const full: Person[] = [...idx.full].map((id) => w.people[id]);
  w.player.freeUsed = {};
  director.tidy(c);

  lifeTick(c, full.filter(isAlive), 1);
  marriageTick(c, full.filter(isAlive), 1);
  if (month % 3 === 0) {
    const light: Person[] = [];
    for (const id of idx.alive) { const p = w.people[id]; if (p.tier === 'light') light.push(p); }
    lifeTick(c, light, 3, Math.max(0.35, Math.min(1.3, rules.lightTarget(w) / Math.max(1, light.length))));
    marriageTick(c, light, 3);
    for (const p of light) if (p.role === 'child' && age(w, p) >= 16) p.role = p.sex === 'f' ? rng.pick(['seamstress', 'clerk', 'homemaker']) : rng.pick(['dockworker', 'clerk', 'shopkeeper', 'baker']);
    immigration(c, rules.lightTarget(w));
  }
  // birthdays, schooling and growing up, once a year per person (spread across the year)
  for (const p of full) if (isAlive(p) && dateOf(p.born).m === month) comingOfAge(c, p);

  // minds: everyone decides in a different order every month
  const order = rng.shuffle(full.filter(isAlive).map((p) => p.id));
  for (const id of order) think(c, w.people[id]);

  tickSchemes(c);
  tickSecrets(c, full);
  spreadRumours(c);
  if (month % 3 === 1) fadeMemories(w, 3);
  // hostility is evaluated for a third of the city each month
  tickHostility(c, full.filter((p) => p.id % 4 === month % 4));
  tickFeuds(c);
  layerTwoMonthly(c, month);
  layerThreeMonthly(c, month);
  ext.month(c, month);
  if (month % 3 === 2) ensureProprietors(w);   // a shop whose keeper has died passes to his house
  if (month % 3 === 0) { outfitTick(c); layerTwoQuarterly(c); layerThreeQuarterly(c); ext.quarter(c); }
  if (month === 0) { yearly(c); layerTwoYearly(c); layerThreeYearly(c); ext.year(c); settleStanding(w); }

  // the Telling at Easter and Christmas, in every house that keeps it
  if (month === 3 || month === 11) {
    const housesWithElders = new Set<number>();
    for (const p of full) if (isAlive(p) && age(w, p) >= 45) housesWithElders.add(p.houseId);
    for (const h of housesWithElders) {
      if (h === w.player.houseId && !w.player.auto) continue;
      if (!w.houses[h].telling) continue;
      if (rng.chance(0.7)) performTelling(c, h, month === 3 ? 'Easter' : 'Christmas');
    }
  }
  seasonalPlayerEvents(c);
  // the street names people after what they've done
  for (let i = 0; i < 6; i++) { const p = full[Math.floor(rng.next() * full.length)]; if (p) maybeNickname(c, p); }
  // living costs
  for (const p of full) {
    if (!isAlive(p) || age(w, p) < 18) continue;
    const cost = livingCost(w, p);
    p.wealth = Math.max(-2000, p.wealth - cost);
    if (p.id === w.player.charId && cost > 0) (w.ledger ??= []).push({ day: w.day, line: 'the house, the table and the tailor', amount: -cost });
  }
}

/** What the money has to be worth before the better life starts to eat it, in 1945 dollars. */
const LIFESTYLE_FLOOR = 5000;
/** The share of a month's surplus wealth it takes to be the man you are: the bigger house, the cousins, the church, the tailor. */
const LIFESTYLE_RATE = 0.008;

/** What a month costs a man: the table and the rent, more for the rank he has to keep up, more as the money inflates, and
 *  more the more of it he has lying about, because a man with money is expected to look like one. */
export function livingCost(w: World, p: Person): number {
  const base = { boss: 300, underboss: 160, consigliere: 140, capo: 120, soldier: 80, associate: 50, none: p.role === 'homemaker' ? 0 : 40 }[p.rank];
  const infl = 1 + Math.max(0, yearOf(w.day) - 1945) / 60;
  const creep = Math.max(0, p.wealth - LIFESTYLE_FLOOR * infl) * LIFESTYLE_RATE;
  // a better address is dearer to live at, and the player is the only one of them with an address to choose
  const address = p.id === w.player.charId ? livingMult(w) : 1;
  return Math.round(((base + (has(p, 'spendthrift') ? 50 : 0) + (has(p, 'gambler') ? 35 : 0)) * infl * address + creep));
}

export { actionPoints } from './world';
import { isAway } from './world';
import { dayHours, livingMult } from './kit';
import { jobsDaily } from './jobs';
import { governStanding } from './standing';
import { proxyDaily } from './deniables';
import { troublesDaily } from './troubles';
import { prisonDaily } from './prison/pass';
import { penDaily } from './pen/home';
import { wire } from './wire';

/** Once a year: the city sheds detail it no longer needs, so the full simulation stays near its budget. */
function yearly(c: Ctx) {
  const { w } = c;
  pruneRels(w);
  pruneChronicle(w);
  lapseFavours(w);
  w.favours = w.favours.filter((f) => f.status === 'open' || w.day - (f.closed ?? f.day) < 3 * 365);
  const idx = ensureIndex(w), budget = rules.fullBudget(w);
  if (idx.full.size <= budget) return;
  const protectedIds = new Set<number>(rules.keep(w));
  for (const s of w.schemes) if (!s.done) { protectedIds.add(s.owner); protectedIds.add(s.target); for (const a of s.accomplices) protectedIds.add(a); }
  // a house founded for a task force man is kept in detail only while he is on a crackdown (or holds a seat, or leads a case)
  // a house founded for an official (a task force man, a seat holder from out of town, an undercover agent) is kept in
  // detail only while he is on a crackdown, holds the seat, or works the case; every other house keeps its head
  for (const h of Object.values(w.houses)) if (h.head !== undefined && !h.law) protectedIds.add(h.head);
  for (const cd of w.crackdowns ?? []) if (!cd.ended) { protectedIds.add(cd.lead); for (const id of cd.force) protectedIds.add(id); }
  for (const id of idx.alive) { const p = w.people[id]; if (p.conn && p.tier === 'full') protectedIds.add(p.id); if (p.vendetta) { protectedIds.add(p.id); protectedIds.add(p.vendetta.target); } if (p.inside || p.career || p.fugitive !== undefined) protectedIds.add(p.id); }
  for (const s of w.seats ?? []) if (s.holder !== undefined) protectedIds.add(s.holder);
  for (const id of [...(w.force?.race?.men.map((r) => r.id) ?? []), w.force?.hunt?.by]) if (id !== undefined) protectedIds.add(id);
  // the policemen in the player's own long stories (threads/file.ts, squad.ts, blue.ts)
  for (const t of w.threads ?? []) if (!t.done && (t.kind === 'file' || t.kind === 'squad' || t.kind === 'blue')) for (const id of [t.b, t.c]) if (id !== undefined && id >= 0) protectedIds.add(id);
  for (const inv of w.cases ?? []) if (inv.phase !== 'closed') { protectedIds.add(inv.lead); for (const t of inv.targets) protectedIds.add(t); for (const x of inv.sources) protectedIds.add(x); }
  for (const inf of w.informants ?? []) if (inf.burned === undefined) protectedIds.add(inf.person);
  for (const id of w.deniables ?? []) { const p = w.people[id]; if (p?.cutout && !p.cutout.done) protectedIds.add(id); }
  for (const j of w.jobs ?? []) if (!j.done) { protectedIds.add(j.leader); for (const x of j.crew) protectedIds.add(x); if (j.target !== undefined) protectedIds.add(j.target); if (j.giver !== undefined) protectedIds.add(j.giver); }
  for (const id of Object.keys(w.player.set ?? {})) protectedIds.add(Number(id));
  // whoever is in the player's book, and whoever is in trouble that he knows of
  for (const f of favoursOwedTo(w, w.player.houseId)) protectedIds.add(f.debtor);
  for (const f of favoursOwedBy(w, w.player.houseId)) protectedIds.add(f.creditor);
  for (const t of w.troubles ?? []) if (!t.end && t.heard) protectedIds.add(t.who);
  for (const id of idx.full) if (w.people[id].turned) protectedIds.add(id);
  // a faction that is still alive keeps its leader and its men in detail
  for (const f of w.factions ?? []) if (f.ended === undefined) { protectedIds.add(f.leader); for (const m of f.members) protectedIds.add(m); }
  const mine = w.people[w.player.charId]?.outfitId ?? null;
  const scored: { id: number; score: number }[] = [];
  for (const id of idx.full) {
    const p = w.people[id];
    if (p.houseId === w.player.houseId || protectedIds.has(id)) continue;
    // the men at the top of any outfit stay in detail, and so do the made men of the one the player lives in. A rival's
    // soldiers go back to being a name, a face and a crew when the city needs the room, as they were when it began.
    if (p.outfitId !== null && (p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo' || (p.rank === 'soldier' && p.outfitId === mine))) continue;
    // relevance: standing, what they carry, what is carried about them
    let weight = 0;
    const bs = idx.rm.get(id);
    if (bs) for (const r of bs.values()) for (const m of r.mems) weight += m.w;
    const a = age(w, p);
    const score = p.standing * 2 + weight * 0.5 + (p.rank === 'associate' ? 30 : 0) + (a < 16 ? 10 : 0) + (a > 70 ? -15 : 0) + (w.houses[p.houseId].civilian ? -10 : 0);
    scored.push({ id, score });
  }
  scored.sort((a, b) => a.score - b.score);
  let excess = idx.full.size - (budget - 30);
  for (const s of scored) {
    if (excess <= 0) break;
    const p = w.people[s.id];
    p.tier = 'light';
    idx.full.delete(s.id);
    excess--;
  }
}

/** The record keeps what matters: trivia older than a generation is let go, unless it touches the player's house. */
function pruneChronicle(w: World) {
  if (w.chronicle.length < 6000) return;
  const cutoff = w.day - 25 * 365;
  w.chronicle = w.chronicle.filter((e) => e.weight >= 2 || e.day >= cutoff || e.houses.includes(w.player.houseId));
}

export { isAlive };
