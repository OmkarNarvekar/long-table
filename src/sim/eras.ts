// The century turns. The era engine keeps which era the city is in and how every outfit chose to meet it, writes
// the chapter when an era turns, and stages the set pieces each era brings: the young men against the Grandfathers,
// the draft and the men who come home, the Navy's deal, the casino island, the summit at Alder Falls, the hearings,
// the first famous informant, the Enterprise Act, Northmoor burning, the Commission case, the new outfits that
// cocaine paid for, and the autumn the federal government found other enemies.
import { dateOf, dayOf, YEAR, yearOf } from './calendar';
import { ERA, ERAS, eraAt, ISLAND, stanceOf, SUMMIT_TOWN, type EraDef, type FitCtx, type StanceDef } from './data/eras';
import { HOODS } from './data/places';
import type { EraState, Heritage, House, Outfit, Person, RacketKind, World } from './types';
import { LAST } from './data/names';
import { age, chron, ensureIndex, gainTrait, has, isAlive, isAway, isInside, nid, P, remember, type Ctx } from './world';
import { members } from './outfits';
import { foundOutfit, liveOutfits, outfitStrength } from './family';
import { venuesOf } from './street';
import { raise } from './events';
import { newcomer, somebody } from './somebody';
import { Cap, He, him, his, nm, numberWord, he } from './text';
import { die } from './life';
import { addEvidence, addHeat, addOutfitHeat, ensureLaw, openCase, witnessProtection } from './law';
import { activeInformant } from './informants';
import { jail, releaseFromPrison } from './prison';
import { makePerson } from './gen';
import { practiseQuietly } from './trades';
import { those, RACKETS } from './data/rackets';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/** The era state, made on first use: a new world, or a save from before the century turned. */
export function ensureEras(w: World): EraState {
  if (w.eras) return w.eras;
  const t = dateOf(w.day);
  const e = eraAt(t.y, t.m);
  const st: EraState = { key: e.key, since: w.day, stance: {}, history: [], done: [] };
  // set pieces whose day has already passed are history, not news
  for (const p of PIECES) if (before(p.at, t.y, t.m)) st.done.push(p.key);
  w.eras = st;
  return st;
}
const before = (at: [number, number], y: number, m: number) => at[0] < y || (at[0] === y && at[1] < m);

/** Every outfit picks its first stance quietly: the city as it stands on the first day. */
export function seedStances(c: Ctx) {
  ensureEras(c.w);
  for (const o of liveOutfits(c.w)) if (c.w.eras!.stance[o.id] === undefined) chooseStance(c, o, 'quiet');
}

/** Monthly: the era may turn; set pieces come due; the island pays; men go to war and come home. */
export function erasMonthly(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  const t = dateOf(w.day);
  const due = eraAt(t.y, t.m);
  if (due.key !== st.key) turnEra(c, due);
  // an outfit founded mid-era sets its course the first time its men sit down together
  for (const o of liveOutfits(w)) if (st.stance[o.id] === undefined) chooseStance(c, o, 'quiet');
  for (const p of PIECES) {
    if (st.done.includes(p.key) || before([t.y, t.m], p.at[0], p.at[1])) continue;
    if (p.until !== undefined && t.y > p.until) { st.done.push(p.key); continue; }
    if (p.run(c) !== false) st.done.push(p.key);
  }
  warMonthly(c, t.y, t.m);
  islandMonthly(c);
}

// ---------------------------------------------------------------- the turn

function turnEra(c: Ctx, e: EraDef) {
  const { w } = c;
  const st = ensureEras(w);
  // the old era's misreads go into the record before the new one starts
  st.key = e.key; st.since = w.day; st.stance = {};
  chron(w, { kind: 'era', head: e.head, text: e.chapter, people: [], houses: [], weight: 5, public: true });
  w.metrics.eraTurns++;
  for (const o of liveOutfits(w)) chooseStance(c, o, 'ai');
  const pl = w.people[w.player.charId];
  if (pl && isAlive(pl)) raise(c, 'era_turn', { era: e.key });
}

/** What an outfit has to work with, as its boss sees it. */
export function fitCtx(w: World, o: Outfit, boss: Person): FitCtx {
  const vs = venuesOf(w, o);
  const by = new Map<RacketKind, number>();
  let tot = 0;
  for (const v of vs) if (v.racket) { by.set(v.racket, (by.get(v.racket) ?? 0) + v.tier); tot += v.tier; }
  return {
    w, o, boss, year: yearOf(w.day),
    share: (...ks) => ks.reduce((n, k) => n + (by.get(k) ?? 0), 0) / Math.max(1, tot),
    piers: vs.filter((v) => v.kind === 'pier' || v.kind === 'union_hall').length,
    old: age(w, boss) >= 58 || has(boss, 'oldschool'),
    t: (k) => has(boss, k), kind: o.kind, men: members(w, o).length, money: o.cash + o.clean,
  };
}

/** How each stance looks to this outfit's boss, best first. */
export function stanceScores(w: World, o: Outfit): { s: StanceDef; score: number }[] {
  const st = ensureEras(w);
  const boss = P(w, o.boss);
  const e = ERA[st.key];
  if (!boss) return e.stances.map((s) => ({ s, score: 0 }));
  const f = fitCtx(w, o, boss);
  return e.stances.map((s) => ({ s, score: s.fit(f) })).sort((a, b) => b.score - a.score);
}

export function chooseStance(c: Ctx, o: Outfit, how: 'ai' | 'quiet') {
  const { w, rng } = c;
  const st = ensureEras(w);
  const e = ERA[st.key];
  const boss = P(w, o.boss);
  if (!boss || !isAlive(boss)) { setStance(c, o, e.stances[0], 'quiet'); return; }
  const f = fitCtx(w, o, boss);
  const scored = e.stances.map((s) => [s, Math.max(0.05, s.fit(f) + rng.next() * 0.9)] as const);
  const pick = rng.weighted(scored as unknown as [StanceDef, number][], (x) => x[1] ** 2)![0];
  setStance(c, o, pick, how);
}

/** An outfit commits to a stance: the narcotics trade opens, the island takes its stake, the street hears. */
export function setStance(c: Ctx, o: Outfit, s: StanceDef, how: 'ai' | 'quiet' | 'player' | 'advice') {
  const { w } = c;
  const st = ensureEras(w);
  const prev = st.stance[o.id];
  st.stance[o.id] = s.key;
  if (prev === s.key) return;
  if (s.narcotics && !(w.commission?.narcotics === 'banned' && w.commission.seats.includes(o.id) && how !== 'player')) o.narcotics = true;
  if (s.island) takeStake(c, o);
  w.metrics.stances++;
  if (s.misread) w.metrics.misreads++;
  st.history.push({ era: st.key, outfit: o.id, name: o.name, stance: s.key, day: w.day, misread: s.misread || undefined, by: how === 'player' || how === 'advice' ? how : undefined });
  if (st.history.length > 400) st.history.splice(0, st.history.length - 400);
  if (how === 'quiet') return;
  const boss = P(w, o.boss);
  const big = outfitStrength(w, o) >= 14 || how === 'player';
  if (big || c.rng.chance(0.5)) chron(w, { kind: 'stance', text: s.news.replace('{o}', cap(o.name)), people: boss ? [boss.id] : [], houses: boss ? [boss.houseId] : [], weight: big ? 2 : 1, public: true });
}

/** The stance each outfit holds now, for the screens. */
export function stancesNow(w: World): { outfit: number; name: string; stance: string; short: string; misread: boolean }[] {
  const st = ensureEras(w);
  const out: { outfit: number; name: string; stance: string; short: string; misread: boolean }[] = [];
  for (const o of liveOutfits(w)) {
    const s = stanceOf(st.key, st.stance[o.id]);
    if (s) out.push({ outfit: o.id, name: o.name, stance: s.key, short: s.short, misread: !!s.misread });
  }
  return out;
}

// ---------------------------------------------------------------- the set pieces

interface Piece { key: string; at: [number, number]; until?: number; run: (c: Ctx) => boolean | void }

const PIECES: Piece[] = [
  { key: 'grandfathers', at: [1930, 4], run: (c) => grandfathers(c) },
  { key: 'navy', at: [1942, 2], until: 1943, run: (c) => navyDeal(c) },
  { key: 'navy_paid', at: [1946, 1], until: 1947, run: (c) => navyPaid(c) },
  { key: 'island_offer', at: [1951, 6], until: 1956, run: (c) => islandOffer(c) },
  { key: 'summit_invite', at: [1957, 9], until: 1957, run: (c) => summitInvite(c) },
  { key: 'summit', at: [1957, 10], until: 1958, run: (c) => summitRaid(c) },
  { key: 'hearings_1958', at: [1958, 2], until: 1958, run: (c) => hearings(c) },
  { key: 'island_rumours', at: [1958, 7], until: 1958, run: (c) => islandRumours(c) },
  { key: 'revolution', at: [1959, 0], until: 1960, run: (c) => revolution(c) },
  { key: 'hearings_1960', at: [1960, 2], until: 1960, run: (c) => hearings(c) },
  { key: 'hearings_1962', at: [1962, 2], until: 1962, run: (c) => hearings(c) },
  { key: 'famous_rat', at: [1963, 8], until: 1965, run: (c) => famousRat(c) },
  { key: 'enterprise_act', at: [1970, 9], until: 1971, run: (c) => enterpriseAct(c) },
  { key: 'northmoor_1972', at: [1972, 5], until: 1972, run: (c) => northmoorBurns(c, false) },
  { key: 'northmoor_1974', at: [1974, 5], until: 1974, run: (c) => northmoorBurns(c, true) },
  { key: 'northmoor_offer', at: [1974, 8], until: 1977, run: (c) => northmoorOffer(c) },
  { key: 'broke', at: [1975, 9], until: 1976, run: (c) => brokeCity(c) },
  { key: 'northmoor_1977', at: [1977, 6], until: 1977, run: (c) => northmoorBurns(c, false) },
  { key: 'cocaine', at: [1981, 2], until: 1984, run: (c) => newOutfit(c, 'colombian', ['Corona Flats', 'Linden Crossing', 'Steinway Corners'], 'cocaine') },
  { key: 'commission_case', at: [1985, 1], until: 1987, run: (c) => commissionCase(c) },
  { key: 'crack', at: [1986, 4], until: 1989, run: (c) => newOutfit(c, 'dominican', ['Fort Ashe', 'Hammer Point', 'Mott Haven'], 'crack') },
  { key: 'northmoor_returns', at: [1990, 3], until: 1991, run: (c) => northmoorReturns(c) },
  { key: 'northmoor_sale', at: [1991, 4], until: 1994, run: (c) => northmoorSale(c) },
  { key: 'albanians', at: [1993, 3], until: 1997, run: (c) => newOutfit(c, 'albanian', ['Belmont Arthur', 'Kestrel Ridge', 'Ferry Landing'], 'heists') },
  { key: 'feds_elsewhere', at: [2001, 9], until: 2002, run: (c) => fedsElsewhere(c) },
  { key: 'gentrified', at: [2004, 3], until: 2005, run: (c) => northmoorReturns(c) },
  { key: 'northmoor_boom', at: [2006, 4], until: 2008, run: (c) => northmoorBoom(c) },
  { key: 'digital', at: [2009, 3], until: 2010, run: (c) => digital(c) },
];

const me = (w: World) => w.people[w.player.charId];
const playerBossOf = (w: World, o: Outfit) => { const p = me(w); return !!p && isAlive(p) && o.boss === p.id && !w.player.auto; };
const inPlayerOutfit = (w: World, o: Outfit) => { const p = me(w); return !!p && p.outfitId === o.id; };

/** 1930. The young capos against the old men who came over on the boats. */
function grandfathers(c: Ctx) {
  const { w, rng } = c;
  const hit: string[] = [];
  for (const o of liveOutfits(w)) {
    if (o.kind !== 'family') continue;
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || boss.id === w.player.charId || !(age(w, boss) >= 55 || has(boss, 'oldschool'))) continue;
    const young = members(w, o).filter((m) => (m.rank === 'capo' || m.rank === 'underboss') && age(w, m) < 46 && m.id !== w.player.charId && !has(m, 'oldschool'))
      .sort((a, b) => b.standing - a.standing)[0];
    if (!young) continue;
    young.ambition = { kind: 'chair', since: w.day };
    remember(w, young.id, boss.id, { kind: 'humiliation', act: 'kept_down', w: 22 });
    (o.grudges ??= {});
    hit.push(`${nm(young)} of ${o.name}`);
    if (rng.chance(0.4)) for (const m of members(w, o)) if (m.rank === 'soldier' && age(w, m) < 35 && m.id !== w.player.charId && rng.chance(0.3)) remember(w, m.id, boss.id, { kind: 'slight', act: 'kept_down', w: 8 });
  }
  chron(w, {
    kind: 'era', head: 'The Grandfathers',
    text: `In the back rooms of Mulberry Wards the young capos have a name for the old bosses who came over on the boats: the Grandfathers. The Grandfathers have a name for the young capos too, and they do not use it in front of women.${hit.length ? ` The men most often mentioned are ${list(hit.slice(0, 3))}.` : ''}`,
    people: [], houses: [], weight: 4, public: true,
  });
}

/** 1942. Naval Intelligence wants the waterfront quiet, and goes to the men who can keep it quiet. */
function navyDeal(c: Ctx) {
  const { w, rng } = c;
  const best = liveOutfits(w).map((o) => ({ o, n: venuesOf(w, o).filter((v) => v.kind === 'pier' || v.kind === 'union_hall').length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0];
  if (!best) return;
  const o = best.o;
  const boss = P(w, o.boss);
  if (!boss) return;
  if (playerBossOf(w, o)) { raise(c, 'navy_deal', { o: o.id, who: newcomer(c, { role: 'official', heritage: 'anglo', years: rng.int(31, 44), hood: boss.hood }).id }); return; }
  const st = ensureEras(w);
  const yes = st.stance[o.id] === 'navy' || rng.chance(has(boss, 'proud') ? 0.5 : 0.75);
  if (yes) st.navy = o.id;
  chron(w, {
    kind: 'era', head: yes ? 'The Navy\'s waterfront' : 'A lieutenant commander goes home',
    text: yes
      ? `A lieutenant commander from Naval Intelligence met ${nm(boss)} in a hotel room on Exchange Hill. After that nothing burned on the piers of ${o.name}, no ship was sabotaged, and a great many longshoremen kept their eyes open for the Navy. Nobody wrote down what the Navy promised in return.`
      : `A lieutenant commander from Naval Intelligence asked ${nm(boss)} to keep the waterfront quiet for the war. ${He(boss)} told him the waterfront was quiet already, and showed him the door.`,
    people: [boss.id], houses: [boss.houseId], weight: 3, public: false,
  });
  if (yes && inPlayerOutfit(w, o)) raise(c, 'notice', { title: 'The Navy\'s waterfront', text: `Word comes down from the club: the family has an understanding with the Navy. Nothing burns on the piers, nobody talks to strangers, and the government is in no hurry to look at anybody's books while the war is on.` });
}

/** 1946. The Navy remembers, after a fashion: a commutation for a man the family has inside. */
function navyPaid(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  if (st.navy === undefined) return;
  const o = w.outfits[st.navy];
  if (!o || o.dissolved) return;
  const inside = members(w, o).filter((m) => m.inside && !m.inside.pretrial && m.inside.until - w.day > YEAR).sort((a, b) => b.standing - a.standing)[0];
  if (!inside) return;
  releaseFromPrison(c, inside, 'pardon');
  chron(w, { kind: 'era', head: 'Services to the war effort', text: `The governor commuted the sentence of ${nm(inside)} of ${o.name}, citing services to the war effort that nobody in Albany would describe. ${He(inside)} came home to Kingsferry on a Tuesday and was at the club by supper.`, people: [inside.id], houses: [inside.houseId], weight: 3, public: true });
}

/** 1951 to 1956: a piece of a casino, offered to a man with money in his pocket. */
function islandOffer(c: Ctx) {
  const { w } = c;
  const p = me(w);
  if (!p || !isAlive(p) || w.player.auto || isInside(w, p) || p.wealth < 2500 || p.island) return false;
  raise(c, 'island_offer', { who: somebody(c, { sex: 'm', roles: ['clerk', 'shopkeeper', 'lawyer', 'politician'], age: [30, 58], also: (q) => q.hood !== p.hood })?.id ?? '' });
}

/** October 1957: the invitations go out to Alder Falls. */
function summitInvite(c: Ctx) {
  const { w, rng } = c;
  const st = ensureEras(w);
  st.summit = [];
  for (const o of liveOutfits(w)) {
    if (o.kind !== 'family' && !(w.commission?.seats.includes(o.id))) continue;
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || isInside(w, boss)) continue;
    if (playerBossOf(w, o)) { raise(c, 'summit_invite', {}); continue; }
    const p = me(w);
    if (rng.chance(has(boss, 'paranoid') ? 0.35 : 0.75)) st.summit.push(boss.id);
    // an underboss goes too, sometimes; the player's own seat at it is the boss's call
    const ub = members(w, o).find((m) => m.rank === 'underboss' && !isInside(w, m));
    if (ub && rng.chance(0.4)) {
      if (ub.id === p?.id && !w.player.auto) raise(c, 'notice', { title: 'A drive upstate', text: `${nm(boss)} wants you to drive ${him(boss)} up to ${SUMMIT_TOWN} next month, to a house in the country where the men from every family in the country will be. Wear a good suit. Say nothing.` });
      st.summit.push(ub.id);
    }
  }
}

/** November 1957: the state police on the roads around Alder Falls. */
function summitRaid(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  const men = (st.summit ?? []).map((id) => w.people[id]).filter((p) => p && isAlive(p) && !isInside(w, p));
  if (!men.length) return;
  for (const p of men) {
    addHeat(p, 30);
    p.standing = Math.max(0, p.standing - 3);
    p.rep.menace = Math.min(100, p.rep.menace + 4);
    if (p.outfitId !== null) addOutfitHeat(w.outfits[p.outfitId], 15);
    w.metrics.summitTaken++;
  }
  ensureLaw(w).fedFocus = w.day;
  const names = men.slice(0, 6).map((p) => `${nm(p)}${p.outfitId !== null && w.outfits[p.outfitId] ? ` of ${w.outfits[p.outfitId].name}` : ''}`);
  chron(w, {
    kind: 'era', head: `The names from ${SUMMIT_TOWN}`,
    text: `Among the men stopped on the roads and in the woods around ${SUMMIT_TOWN} were ${list(names)}${men.length > 6 ? `, and ${numberWord(men.length - 6)} more from New Harrow` : ''}. Each of them told the troopers he had come upstate to visit a sick friend. The newspapers printed the names, and the sick friend's address.`,
    people: men.map((p) => p.id), houses: [...new Set(men.map((p) => p.houseId))], weight: 4, public: true,
  });
  // the federal government starts with the biggest of them
  const target = men.filter((p) => p.rank === 'boss' && p.outfitId !== null).map((p) => w.outfits[p.outfitId!]).filter(Boolean).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
  if (target && !(w.cases ?? []).some((x) => x.outfit === target.id && x.agency === 'federal' && x.phase !== 'closed')) openCase(c, 'federal', target, `the men at ${SUMMIT_TOWN}`);
  const pl = me(w);
  if (pl && men.includes(pl) && !w.player.auto) raise(c, 'notice', { title: `A night in a barracks`, text: `You spent the night in a state police barracks with men you had only heard of, and the morning on the front page of every newspaper in the country. Your mother cut the picture out. Your lawyer told you to stop answering the telephone.` });
}

/** 1958 to 1962: a Senate committee, and television cameras. */
function hearings(c: Ctx) {
  const { w, rng } = c;
  const big = liveOutfits(w).filter((o) => o.kind === 'family' || o.kind === 'syndicate').sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a)).slice(0, 4);
  const called: Person[] = [];
  for (const o of big) {
    const pool = members(w, o).filter((m) => (m.rank === 'boss' || m.rank === 'underboss' || m.rank === 'consigliere') && !isInside(w, m) && age(w, m) < 80);
    const p = rng.pick(pool);
    if (p && rng.chance(0.55)) called.push(p);
    if (called.length >= 2) break;
  }
  const pl = me(w);
  if (pl && isAlive(pl) && !w.player.auto && !isInside(w, pl) && ['boss', 'underboss', 'consigliere'].includes(pl.rank) && !called.includes(pl) && rng.chance(0.35)) called.push(pl);
  for (const p of called) {
    w.metrics.hearings++;
    if (p.id === pl?.id && !w.player.auto) { raise(c, 'subpoena', {}); continue; }
    const roll = rng.next();
    addHeat(p, 15);
    p.rep.menace = Math.min(100, p.rep.menace + 4);
    if (roll < 0.8) chron(w, { kind: 'hearings', text: `${nm(p)} sat in front of the committee for two days and refused to answer ${rng.int(30, 140)} questions, on the grounds that the answers might tend to incriminate ${him(p)}. The cameras showed only ${his(p)} hands, because ${his(p)} lawyer had asked them not to show ${his(p)} face. The country watched the hands.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
    else if (roll < 0.9) chron(w, { kind: 'hearings', text: `${nm(p)} sent the committee a letter from a doctor on Fifth Parade, describing a heart condition nobody had ever noticed. The committee sent a marshal. ${He(p)} was found at the track.`, people: [p.id], houses: [p.houseId], weight: 2, public: true });
    else {
      jail(c, p, 1, 'contempt of Congress');
      chron(w, { kind: 'hearings', text: `${nm(p)} told the committee ${he(p)} had never heard of any such organisation, and then lost ${his(p)} temper on camera. The senators cited ${him(p)} for contempt. ${He(p)} did a year.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
    }
  }
}

/** August 1958: rumours from the mountains. A man with a piece of a casino has a few months to sell it. */
function islandRumours(c: Ctx) {
  const { w } = c;
  const p = me(w);
  if (!p || !isAlive(p) || !p.island || w.player.auto) return;
  raise(c, 'island_rumours', {});
}

/** New Year's Day, 1959: the rebels come down from the mountains and the casinos close by evening. */
function revolution(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  const lost: string[] = [];
  let total = 0;
  for (const [k, v] of Object.entries(st.island ?? {})) {
    const o = w.outfits[Number(k)];
    total += v;
    if (o && !o.dissolved) { lost.push(o.name); w.metrics.islandLost++; }
  }
  st.island = {};
  const pl = me(w);
  let mine = 0;
  if (pl && pl.island) { mine = pl.island; pl.island = undefined; }
  chron(w, {
    kind: 'era', head: `The casinos of ${ISLAND}`,
    text: `On New Year's Day the rebels came down from the mountains, and by evening the casinos of ${ISLAND} were closed, their counting rooms padlocked by bearded boys with rifles. ${lost.length ? `${Cap(list(lost.slice(0, 4)))} lost ${total >= 1000 ? `$${Math.round(total / 1000)},000 between them` : 'everything they had put in'}, and had nobody to complain to.` : 'Nobody in New Harrow had much money there, which the men who had stayed out were happy to point out.'}`,
    people: [], houses: [], weight: 4, public: true,
  });
  if (mine && pl && !w.player.auto) raise(c, 'notice', { title: `${ISLAND}`, text: `Your piece of the casino on ${ISLAND} is gone, and the $${mine.toLocaleString()} with it. The man who sold it to you has stopped coming to the club.` });
}

/** 1963: a soldier sits in front of the cameras and says the name of the thing nobody names. */
function famousRat(c: Ctx) {
  const { w, rng } = c;
  const pl = me(w);
  const known = (w.informants ?? []).filter((i) => i.burned === undefined && i.kind === 'flipped').map((i) => w.people[i.person])
    .filter((p) => p && isAlive(p) && p.id !== pl?.id && p.houseId !== w.player.houseId && p.outfitId !== null && w.outfits[p.outfitId]?.kind === 'family');
  let rat = rng.pick(known);
  if (!rat) {
    const fam = liveOutfits(w).filter((o) => o.kind === 'family').sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0))[0];
    const pool = fam ? members(w, fam).filter((m) => (m.rank === 'soldier') && !isInside(w, m) && m.id !== pl?.id && m.houseId !== w.player.houseId && !has(m, 'oldschool')) : [];
    rat = rng.pick(pool);
  }
  if (!rat || rat.outfitId === null) return false;
  const o = w.outfits[rat.outfitId];
  w.metrics.famousRats++;
  addOutfitHeat(o, 20);
  for (const m of members(w, o)) if (m.id !== rat.id && (m.rank === 'boss' || m.rank === 'underboss' || m.rank === 'capo') && rng.chance(0.5)) addHeat(m, 8);
  for (const m of members(w, o)) if (m.id !== rat.id && m.tier === 'full') remember(w, m.id, rat.id, { kind: 'betrayal', act: 'informed', w: m.rank === 'boss' ? 60 : 30 });
  const inf = activeInformant(w, rat.id);
  if (inf) inf.burned = w.day;
  chron(w, {
    kind: 'era', head: `${rat.last} talks`,
    text: `${nm(rat)}, a soldier in ${o.name}, sat in front of a Senate committee and the television cameras and told the country about the oath, the card burned in the palm, the men at the long tables, and the name the families call themselves when there is nobody else in the room. Afterwards there was a price on ${his(rat)} head larger than anything ${he(rat)} had ever earned. The marshals took ${him(rat)} somewhere with no winters.`,
    people: [rat.id], houses: [rat.houseId], weight: 5, public: true,
  });
  if (pl && pl.outfitId === o.id && !w.player.auto) raise(c, 'notice', { title: `${rat.last} on television`, text: `${nm(rat)} sat at your table. Now ${rat.sex === 'm' ? 'he' : 'she'} is on television, describing it. Every man in the family is going over what he ever said in front of ${rat.first}, and the boss has stopped eating at the club.` });
  witnessProtection(c, rat);
}

/** October 1970: the Enterprise Act. */
function enterpriseAct(c: Ctx) {
  const { w } = c;
  chron(w, { kind: 'era', head: 'The Enterprise Act', text: 'Congress passed the Enterprise Act on a Thursday afternoon, with very little debate and nobody from New Harrow paying attention. It made it a crime to run an enterprise through a pattern of crimes, and let a prosecutor try a boss for everything his family had ever done. It would be ten years before anybody learned how to use it.', people: [], houses: [], weight: 4, public: true });
  const pl = me(w);
  if (pl && isAlive(pl) && !w.player.auto && ['boss', 'underboss', 'consigliere'].includes(pl.rank)) raise(c, 'notice', { title: 'A new law', text: 'Your lawyer reads you the Enterprise Act over lunch, twice, and then says that it does not matter, because nobody in the federal government understands it either. He does not finish his lunch.' });
}

/** The 1970s: Northmoor burns, block by block. */
function northmoorBurns(c: Ctx, poorer: boolean) {
  const { w, rng } = c;
  const hoods = w.hoods.filter((h) => h.borough === 'Northmoor' && h.wealth <= 2);
  if (!hoods.length) return;
  const vs = rng.shuffle(w.venues.filter((v) => hoods.some((h) => h.id === v.hood) && v.kind !== 'track' && !(v.closedUntil && v.closedUntil > w.day))).slice(0, rng.int(3, 6));
  for (const v of vs) { v.closedUntil = w.day + Math.round(rng.int(1, 3) * YEAR); v.tier = Math.max(1, v.tier - 1); w.metrics.burned++; }
  if (poorer) for (const h of hoods) h.wealth = Math.max(0, h.wealth - 1);
  const street = vs[0]?.street ?? 'Brook Avenue';
  chron(w, {
    kind: 'era', head: 'Northmoor is burning',
    text: `${cap(numberWord(Math.max(2, vs.length)))} buildings burned along ${street} and the blocks around it this spring, ${vs.length ? `among them ${list(vs.slice(0, 2).map((v) => v.name))}` : 'most of them empty'}. The engine companies of Northmoor answer more alarms than any in the country. ${poorer ? 'The landlords who can still sell are selling. The ones who cannot are paying boys to light matches.' : 'The insurance companies have stopped writing policies north of the river.'}`,
    people: [], houses: [], weight: 3, public: true,
  });
}

/** 1974 to 1977: a burned building in Northmoor for the price of a car. */
function northmoorOffer(c: Ctx) {
  const { w } = c;
  const p = me(w);
  if (!p || !isAlive(p) || w.player.auto || isInside(w, p) || p.wealth < 1200) return false;
  raise(c, 'northmoor_offer', { who: somebody(c, { sex: 'm', roles: ['landlord', 'shopkeeper', 'clerk'], age: [38, 78], also: (q) => q.hood !== p.hood })?.id ?? '' });
}

/** 1990, and again after 2004: money comes back to Northmoor. */
function northmoorReturns(c: Ctx) {
  const { w } = c;
  const hoods = w.hoods.filter((h) => h.borough === 'Northmoor' && h.wealth <= 2);
  for (const h of hoods) h.wealth = Math.min(4, h.wealth + 1);
  chron(w, { kind: 'era', head: 'Northmoor comes back', text: `There are cranes over Northmoor. The blocks that burned are going up again as co-operative apartments, and the young couples moving into them have never heard of the fires. The men who bought those blocks for the price of a car are being invited to sit on the boards of hospitals.`, people: [], houses: [], weight: 3, public: true });
}

/** 1991: a developer wants the whole block. */
function northmoorSale(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  const deeds = (st.deeds ?? []).filter((d) => d.sold === undefined);
  if (!deeds.length) return;
  const p = me(w);
  if (!p || !isAlive(p)) { for (const d of deeds) d.sold = w.day; return; }
  if (w.player.auto) { sellDeeds(c, p, 24); return; }
  raise(c, 'northmoor_sale', { who: somebody(c, { sex: 'm', roles: ['clerk', 'lawyer', 'student'], age: [23, 36], also: (q) => q.hood !== p.hood })?.id ?? '' });
}

export function sellDeeds(c: Ctx, p: Person, times: number): number {
  const { w } = c;
  const st = ensureEras(w);
  let total = 0;
  for (const d of st.deeds ?? []) if (d.sold === undefined) { d.sold = w.day; total += d.price * times; }
  p.wealth += total;
  if (total) (w.ledger ??= []).push({ day: w.day, line: 'a developer bought your buildings in Northmoor', amount: total });
  return total;
}

/** 2006: the man who held on. */
function northmoorBoom(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  if (!(st.deeds ?? []).some((d) => d.sold === undefined)) return;
  const p = me(w);
  if (!p || !isAlive(p)) return;
  const total = sellDeeds(c, p, 80);
  chron(w, { kind: 'era', head: 'Brook Avenue', text: `${nm(p)} sold a block of Brook Avenue to a developer for $${total.toLocaleString()}. Thirty years ago it was four burned walls and no roof.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
  if (!w.player.auto) raise(c, 'notice', { title: 'Brook Avenue', text: `The young man in the suit came back, as you knew he would, with a number that made your lawyer laugh out loud. $${total.toLocaleString()}, for four walls and no roof.` });
}

/** 1975: Washington will not lend the city a dollar. */
function brokeCity(c: Ctx) {
  chron(c.w, { kind: 'era', head: 'Not a dollar', text: 'Washington let it be known that it would not lend New Harrow a dollar to keep it out of bankruptcy. The policemen were laid off by the thousand. At City Hall, men who had never taken an envelope in their lives began to wonder what one might be worth.', people: [], houses: [], weight: 4, public: true });
}

/** 1985: the Commission case. Every boss at the table, in one indictment. */
function commissionCase(c: Ctx) {
  const { w, rng } = c;
  const cm = w.commission;
  if (!cm || !cm.seats.length) return;
  const named: string[] = [];
  for (const oid of cm.seats) {
    const o = w.outfits[oid];
    if (!o || o.dissolved) continue;
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || isInside(w, boss)) continue;
    const inv = openCase(c, 'federal', o, 'the Commission case');
    if (!inv) continue;
    inv.enterprise = true;
    w.metrics.enterpriseCases++;
    addEvidence(inv, 'wiretap', boss.id, rng.int(14, 22), w.day, 'a microphone in the dashboard of a car that carried the bosses to their meetings');
    const ub = members(w, o).find((m) => m.rank === 'underboss' && isAlive(m));
    if (ub) addEvidence(inv, 'wiretap', ub.id, rng.int(10, 16), w.day, 'the same microphone');
    if (!inv.targets.includes(boss.id)) inv.targets.unshift(boss.id);
    inv.phase = 'grand_jury'; inv.phaseSince = w.day;
    named.push(`${nm(boss)} of ${o.name}`);
  }
  if (!named.length) return;
  chron(w, { kind: 'era', head: 'The Commission case', text: `The United States Attorney stood in front of a chart of the long tables of New Harrow, with photographs, and announced that ${list(named)} would be tried together, as a single enterprise, for running the Commission. Lawyers who had never lost a case began returning their clients' calls more slowly.`, people: [], houses: [], weight: 5, public: true });
}

/** The 1980s and 1990s: new money makes new outfits, with new rules. */
function newOutfit(c: Ctx, heritage: Heritage, hoodNames: string[], trade: 'cocaine' | 'crack' | 'heists') {
  const { w, rng } = c;
  const hoods = hoodNames.map((n) => w.hoods.findIndex((h) => h.name === n)).filter((i) => i >= 0);
  if (!hoods.length) return;
  // the community arrives first: the hood learns a new language on its stoops
  for (const h of hoods) if (!w.hoods[h].heritage.includes(heritage)) w.hoods[h].heritage.push(heritage);
  const hood = rng.pick(hoods);
  if (liveOutfits(w).length >= 19) return false;
  const men: Person[] = [];
  for (let i = 0; i < rng.int(4, 5); i++) {
    const hid = newCrimeHouse(c, heritage, hood);
    const p = makePerson(c, { sex: 'm', age: rng.int(19, 34), heritage, houseId: hid, last: w.houses[hid].name, hood, tier: 'full', role: 'enforcer' });
    w.houses[hid].head = p.id;
    p.skills.nerve = Math.min(18, p.skills.nerve + 3);
    men.push(p);
  }
  const leader = men.sort((a, b) => (b.skills.nerve + b.skills.cunning) - (a.skills.nerve + a.skills.cunning))[0];
  leader.skills.cunning = Math.min(18, leader.skills.cunning + 3);
  leader.standing = 40;
  const free = rng.shuffle(w.venues.filter((v) => v.hood === hood && v.owner === undefined && !(v.closedUntil && v.closedUntil > w.day)));
  const weak = rng.shuffle(w.venues.filter((v) => v.hood === hood && v.owner !== undefined && w.outfits[v.owner] && outfitStrength(w, w.outfits[v.owner]) < 10));
  const take = [...free, ...weak].slice(0, rng.int(2, 3));
  const o = foundOutfit(c, { kind: 'gang', heritage, boss: leader, men: men.slice(1), venues: take, cash: trade === 'heists' ? 4000 : 6000, hood });
  o.narcotics = trade !== 'heists';
  for (const v of take) { const drug = those('drugs').find((k) => RACKETS[k].hosts.includes(v.kind)); if (o.narcotics && drug) v.racket = drug; }
  w.metrics.newOutfits++;
  const where = w.hoods[hood].name;
  const text = trade === 'cocaine'
    ? `There is a new outfit in ${where}, and it does not ask anybody's permission. ${nm(leader)} came up from the south with a suitcase of cocaine and a list of customers, and the men who tried to tax ${his(leader)} corner were found in the trunk of a car at the airfield.`
    : trade === 'crack'
      ? `On the corners of ${where} they are selling cocaine cooked into rocks, five dollars a vial, and the boys selling it work for ${nm(leader)}. ${He(leader)} is ${age(w, leader)}. ${He(leader)} has more money than most capos and pays nobody for the privilege.`
      : `A crew from across the Adriatic has started taking scores in ${where} that the old families considered theirs: jewellery exchanges, armoured cars, an after-hours game on the Parade. ${nm(leader)} does not attend funerals, and does not seem to be afraid of anybody.`;
  chron(w, { kind: 'outfit', head: `A new name in ${where}`, text, people: [leader.id], houses: [leader.houseId], weight: 4, public: true });
}

function newCrimeHouse(c: Ctx, heritage: Heritage, hood: number): number {
  const { w, rng } = c;
  const h: House = { id: nid(w), name: rng.pick(LAST[heritage] ?? LAST.anglo), heritage, founded: w.day, seat: hood, telling: true, civilian: false };
  w.houses[h.id] = h;
  return h.id;
}


/** October 2001: the federal government finds other enemies. */
function fedsElsewhere(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  st.fedsElsewhere = w.day;
  chron(w, { kind: 'era', head: 'Other enemies', text: 'After that autumn the Bureau had other enemies. Agents who had spent their whole careers learning the families, their weddings, their wakes and their nicknames, were moved to new squads with new priorities, and the long tables were left to the local police and a handful of old men in the field office who could not bring themselves to stop.', people: [], houses: [], weight: 4, public: true });
}

/** 2009: money that does not exist on paper. */
function digital(c: Ctx) {
  chron(c.w, { kind: 'era', head: 'Money on screens', text: 'The grandsons have discovered that a sports book does not need a back room, a numbers bank does not need a candy store, and money does not need to exist anywhere a policeman could put his hands on it. Their grandfathers do not understand a word of it, and approve.', people: [], houses: [], weight: 3, public: true });
}

// ---------------------------------------------------------------- the war: the draft, and the men who come home

const THEATRES = ['on a beach in Sicily', 'in the forest above the Rhine', 'on Okinawa', 'at sea in the North Atlantic', 'over Germany, with his bomber crew', 'at Anzio', 'in the snow at the Ardennes', 'on Saipan', 'in a hedgerow in Normandy', 'on Iwo Jima'];
const SERVICE = ['the Pacific', 'Italy', 'France', 'the Navy', 'the Eighth Air Force', 'North Africa', 'the Ardennes', 'Okinawa'];

function warMonthly(c: Ctx, y: number, m: number) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const st = ensureEras(w);
  // the men who are away: some do not come home
  for (const id of st.away ?? []) {
    const p = w.people[id];
    if (!p || !p.away || p.died !== undefined) continue;
    if (p.away.dies !== undefined && p.away.dies <= w.day) {
      const where = p.away.where ?? rng.pick(THEATRES);
      p.away = undefined;
      w.metrics.warDead++;
      if (p.tier === 'full' && (p.houseId === w.player.houseId || p.standing >= 20)) chron(w, { kind: 'war_dead', text: `${nm(p)} was killed ${where}, aged ${age(w, p)}. The telegram came to ${his(p)} mother's door on a weekday morning.`, people: [p.id], houses: [p.houseId], weight: 2, public: true });
      die(c, p, 'war');
      continue;
    }
    if (p.away.until <= w.day) homecoming(c, p);
  }
  if (st.away?.length) st.away = st.away.filter((id) => w.people[id]?.away !== undefined && w.people[id].died === undefined);
  // the draft boards: four times a year, from the spring of 1942 to the spring of 1945
  if (y < 1942 || y > 1945 || (y === 1945 && m > 3) || m % 3 !== 2) return;
  const pl = me(w);
  if (pl && isAlive(pl) && !w.player.auto && !isInside(w, pl) && !ensureEras(w).done.includes('draft_player') && pl.sex === 'm' && age(w, pl) >= 18 && age(w, pl) <= 37) {
    ensureEras(w).done.push('draft_player');
    raise(c, 'draft_notice', {});
  }
  for (const id of [...idx.alive]) {
    const p = w.people[id];
    if (p.sex !== 'm' || p.id === pl?.id || p.away || isInside(w, p) || p.died !== undefined || (p.exempt ?? 0) > w.day) continue;
    const a = age(w, p);
    if (a < 18 || a > 36) continue;
    const inOutfit = p.outfitId !== null && (p.rank === 'soldier' || p.rank === 'associate');
    const civilian = p.outfitId === null && !p.career && p.role !== 'priest' && p.role !== 'child';
    if (!inOutfit && !civilian) continue;
    if (p.tier !== 'full' && (a > 30 || !civilian)) continue;
    const base = p.tier !== 'full' ? 0.035 : inOutfit ? 0.09 * stanceDraft(w, p.outfitId!) : 0.06;
    if (rng.chance(base * (has(p, 'sickly') ? 0.3 : 1))) draft(c, p);
  }
}

const stanceDraft = (w: World, oid: number) => { const s = stanceOf(ensureEras(w).key, ensureEras(w).stance[oid]); return s?.draft ?? 1; };

/** A man goes into uniform. His rackets go to somebody else until he comes home. */
export function draft(c: Ctx, p: Person, until?: number) {
  const { w, rng } = c;
  const end = until ?? dayOf(1945, 8) + rng.int(0, 200);
  p.away = { since: w.day, until: end, why: 'the war', where: rng.pick(SERVICE) };
  if (rng.chance(0.08) && end - w.day > 120) { p.away.dies = w.day + rng.int(90, end - w.day - 10); p.away.where = rng.pick(THEATRES); }
  for (const v of w.venues) if (v.manager === p.id) v.manager = undefined;
  (ensureEras(w).away ??= []).push(p.id);
  w.metrics.drafted++;
  if (p.houseId === w.player.houseId && p.id !== w.player.charId) chron(w, { kind: 'war', text: `${nm(p)} got ${his(p)} letter from the draft board and went to the induction centre with a paper bag of ${his(p)} mother's sandwiches.`, people: [p.id], houses: [p.houseId], weight: 2, public: false });
}

/** Home from the war: older, harder, and sometimes not entirely home. */
export function homecoming(c: Ctx, p: Person) {
  const { w, rng } = c;
  const where = p.away?.where ?? 'the war';
  p.away = undefined;
  gainTrait(w, p, 'veteran', `came home from ${where}, ${yearOf(w.day)}`);
  practiseQuietly(c, p, 'gun', 8, where === 'the war' ? 'in the army' : `in the army, ${where}`);
  p.skills.nerve = Math.min(18, p.skills.nerve + rng.int(1, 2));
  p.standing += 4;
  w.metrics.veterans++;
  const scarred = rng.chance(0.15) && !has(p, 'scarred');
  if (scarred) gainTrait(w, p, 'scarred', where === 'the war' ? 'in the war' : `in the war, ${where}`);
  const drinking = rng.chance(0.1) && !has(p, 'drinker');
  if (drinking) gainTrait(w, p, 'drinker', 'since the war');
  if (p.id === w.player.charId) { raise(c, 'home_from_war', { where }); return; }
  if (p.houseId === w.player.houseId || p.standing >= 30) chron(w, { kind: 'war', text: `${nm(p)} came home from ${where}${scarred ? ' with a scar he would not explain' : ''}${drinking ? ', and started drinking at ten in the morning' : ''}. ${rng.pick(['He did not talk about it.', 'He talked about it once, at a wedding, and then never again.', 'He brought his mother a rosary from Rome.', 'He slept with the light on for a year.'])}`, people: [p.id], houses: [p.houseId], weight: 1, public: true });
}

// ---------------------------------------------------------------- the island

function takeStake(c: Ctx, o: Outfit) {
  const { w } = c;
  const st = ensureEras(w);
  if (yearOf(w.day) >= 1959) return;
  const stake = Math.round(Math.min(Math.max(0, o.cash) * 0.4, 30000));
  if (stake < 1000) return;
  o.cash -= stake;
  (st.island ??= {})[o.id] = (st.island[o.id] ?? 0) + stake;
  w.metrics.islandStakes++;
}

function islandMonthly(c: Ctx) {
  const { w } = c;
  const st = ensureEras(w);
  if (yearOf(w.day) >= 1959) return;
  for (const [k, v] of Object.entries(st.island ?? {})) {
    const o = w.outfits[Number(k)];
    if (!o || o.dissolved) { delete st.island![Number(k)]; continue; }
    o.clean += Math.round(v * 0.02);
  }
  const p = me(w);
  if (p && isAlive(p) && p.island) {
    const pay = Math.round(p.island * 0.02);
    p.wealth += pay;
    (w.ledger ??= []).push({ day: w.day, line: `your piece of a casino on ${ISLAND}`, amount: pay });
  }
}

/** For the Back Room: jump the city to the start of an era. Runs the clock, so the city lives the years. */
export function eraStartDay(key: string): number | undefined {
  const e = ERAS.find((x) => x.key === key);
  return e ? dayOf(e.start[0], e.start[1], 2) : undefined;
}

export { isAway };
