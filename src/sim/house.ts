// A place taken in hand. Most places tick over: a man minds them and the money comes. The player can take a few in hand and run
// them properly: what goes back in, who it is for, who stands where, what is built into it, and which places feed one another.
// Condition and the people who come back build slowly and are lost quickly, so there is a time to build and a time to squeeze.
// Only so many can be in hand at once, whatever the player holds, which is what lets a small crew live well on three places.
//
// `houseCalc` is the one sum behind the money, the page and the forecast, so the three cannot disagree.
import type { HouseBook, Outfit, Person, Venue, World } from './types';
import { dateOf, YEAR } from './calendar';
import { RACKETS } from './data/rackets';
import {
  BACK, CROWD, CROWDS, FIT_KEYS, FITS, GROW, HIS_WAY, LINK_TAKE, ORDERS, RIVAL_MOST, RIVAL_TRADE, SPECS, TIMES, LINKS, MAX_LINKS, NAME_NEEDS, NAMES, POST, POST_PAY, POSTS, REGULARS, SORT, SPORTING, STEWARD_LEVELS, WAYS,
  type Crowd, type Fit, type NameKind, type Orders, type Setup, type SpecDef, type Post, type TradeSort, type Way,
} from './data/houses';
import { chron, has, hoursFor, isAlive, isInside, noHours, P, skill, spendHours, type Ctx } from './world';
import { infl } from './kit';
import { members } from './outfits';
import { isOwn } from './crews';
import { moveSentiment, usualGross } from './street';
import { mayRun, PACE, paceOfPlace } from './ground';
import { outNow } from './out';
import { first, He, nm } from './text';
import { ref } from './view';
import type { HouseLine, HousePlan, HouseRow, HousesView, InHandView } from './viewtypes';

const me = (w: World): Person => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const near10 = (n: number) => (Math.abs(n) >= 200 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);
/** What a place is when nobody is doing anything about it. Both come to exactly 1.00 in the sum. */
export const PLAIN = { cond: 50, reg: 40 };
export const houseHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

export const inHand = (v: Venue): boolean => !!v.book?.on;
export const sortOf = (v: Venue): TradeSort => (v.racket ? SORT[v.racket] : 'counter');

// ---------------------------------------------------------------- running a house: the man

/** Months of it he has behind him. A man nobody has watched yet starts with what his head for money and his years would have taught him. */
export const houseXp = (p: Person): number => p.house ?? (p.rank === 'soldier' || p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss' ? Math.max(0, (skill(p, 'acumen') - 7) * 2) : 0);
export const stewardOf = (p: Person): number => { const x = houseXp(p); let l = 0; while (l < 3 && x >= STEWARD_LEVELS[l + 1].at) l++; return l; };
export const wayOf = (p: Person | undefined): Way | undefined => (p ? WAYS.find((t) => p.traits.includes(t)) : undefined);

/** The way he settles into, the month he becomes able: whatever in him is strongest. */
function wayFor(p: Person): Way {
  const n = (ks: string[]) => ks.filter((t) => has(p, t)).length;
  const s: [Way, number][] = [
    ['bookman', skill(p, 'acumen') + n(['patient', 'paranoid', 'collegeman', 'honest']) * 3],
    ['goodhost', skill(p, 'presence') + n(['generous', 'handsome', 'proud']) * 3],
    ['housekeeper', 8 + n(['diligent', 'familyman', 'humble', 'oldschool']) * 4],
    ['tightfist', 5 + n(['greedy']) * 7 + n(['envious', 'humble']) * 2],
    ['quiethouse', skill(p, 'discretion') + n(['patient', 'lonewolf', 'plain']) * 3],
    ['slack', n(['lazy']) * 16 + n(['drinker', 'addict', 'gambler', 'spendthrift']) * 6],
  ];
  return s.sort((a, b) => b[1] - a[1])[0][0];
}
/** A month of it teaches him something, and more beside a master. */
function learn(c: Ctx, p: Person, n: number, where: string) {
  const was = stewardOf(p);
  p.house = Math.min(90, houseXp(p) + n * (0.7 + skill(p, 'acumen') / 25));
  const now = stewardOf(p);
  if (now <= was && !(now >= 1 && !wayOf(p))) return;
  const got = (p.got ??= {});
  let line = '';
  if (now >= 1 && !wayOf(p)) {
    const t = wayFor(p);
    p.traits.push(t); got[t] = { d: c.w.day, w: `running ${where}` };
    line = WAY_SAID[t];
  }
  if (now > was) got.house = { d: c.w.day, w: `running ${where}` };
  const you = p.id === c.w.player.charId;
  const text = now > was ? (now === 1 ? `${you ? 'You' : nm(p)} can run a house now, and ${where} has been the better for it.` : now === 2 ? `${you ? 'You are' : `${nm(p)} is`} good at running a house. ${cap(where)} opens on time, and the ice doesn't run out.` : `${you ? 'You know' : `${nm(p)} knows`} as much about running a house as anybody in the city. ${you ? 'Men ask you' : 'Men ask'} what to do about their drains.`) : `${you ? 'You have' : `${nm(p)} has`} a way of doing things at ${where} now.`;
  chron(c.w, { kind: 'notice', text: `${text}${line ? ` ${line}` : ''}`, people: [p.id], houses: [c.w.player.houseId], weight: 1, public: false });
}
const WAY_SAID: Record<Way, string> = {
  bookman: 'The figures are done in ink, twice.', goodhost: 'Nobody waits for a drink, and everybody gets asked about his mother.', housekeeper: 'There is a list on the wall of what needs mending, and it is short.',
  tightfist: 'The plaster was bought off a man whose brother had some left over.', quiethouse: 'People go home by the side door, without singing.', slack: 'There is also a bucket under the sink that has been there since the spring.',
};

/** How many places the player can have in hand: three, and more for a good head for money and for a master at it. */
export function handsFor(p: Person): number { const a = skill(p, 'acumen'); return 3 + (a >= 12 ? 1 : 0) + (a >= 16 ? 1 : 0) + (stewardOf(p) >= 3 ? 1 : 0); }
export const handsUsed = (w: World): Venue[] => { const o = me(w)?.outfitId; return w.venues.filter((v) => v.book?.on && !v.book.auto && v.owner === o); };

// ---------------------------------------------------------------- what it all comes to

export const postRoom = (v: Venue): number => Math.min(3, v.tier + 1);
export const fitRoom = (v: Venue): number => v.tier + 1;
export const fits = (v: Venue, k: Fit): boolean => { const f = FITS[k]; return (!f.kinds || f.kinds.includes(v.kind)) && (!f.rackets || (!!v.racket && f.rackets.includes(v.racket))) && (!f.front || v.front); };
export const fitCost = (w: World, v: Venue, k: Fit): number => Math.round((FITS[k].cost * (0.5 + v.tier * 0.5) * infl(w)) / 10) * 10;

/** Is he standing at his post? A man who is locked up, dead, gone or out on a job tonight is not. */
const atPost = (w: World, b: HouseBook, k: Post, out: Set<number>): Person | undefined => { const p = P(w, b.posts[k]); return p && isAlive(p) && !isInside(w, p) && !out.has(p.id) ? p : undefined; };
/** The door man's nerve, for whoever tries to take the place. */
export const doorHelp = (w: World, v: Venue): number => { if (!v.book?.on || v.book.posts.door === undefined) return 0; const p = atPost(w, v.book, 'door', outNow(w)); return p ? 1 + skill(p, 'nerve') / 4 : 0; };
/** Is somebody counting who would notice? */
export const watched = (w: World, v: Venue): boolean => !!v.book && (v.book.fit.includes('counting') || (v.book.on && (v.book.posts.book !== undefined && isAlive(P(w, v.book.posts.book)) || wayOf(P(w, v.manager)) === 'bookman')));

const NEXT_DOOR = 80;
/** Is it the same neighbourhood, or the next one over? */
const close = (w: World, a: number, b: number) => a === b || Math.hypot(w.hoods[a].x - w.hoods[b].x, w.hoods[a].y - w.hoods[b].y) <= NEXT_DOOR;
/** Whose places count as run together: the crew of the man who minds it, by its captain. */
const crewKey = (w: World, v: Venue): number | undefined => { const m = P(w, v.manager); return m ? (m.rank === 'capo' || m.rank === 'underboss' || m.rank === 'consigliere' || m.rank === 'boss' ? m.id : m.capo) : undefined; };
/** The places that feed this one: a trade that goes with its own, close by, in the same crew or in hand as well. One of each trade counts. */
export function linksOf(w: World, v: Venue, racket = v.racket): { v: Venue; line: string }[] {
  if (!racket || v.owner === undefined) return [];
  const key = crewKey(w, v), out: { v: Venue; line: string }[] = [], seen = new Set<string>();
  for (const l of LINKS) {
    const other = l.a === racket ? l.b : l.b === racket ? l.a : undefined;
    if (!other || seen.has(other)) continue;
    const x = w.venues.find((q) => q.id !== v.id && q.owner === v.owner && q.racket === other && !((q.closedUntil ?? 0) > w.day) && !((q.turning ?? 0) > w.day) && close(w, q.hood, v.hood) && (q.book?.on || (key !== undefined && crewKey(w, q) === key)));
    if (x) { seen.add(other); out.push({ v: x, line: l.line }); if (out.length >= MAX_LINKS) break; }
  }
  return out;
}

/** What the neighbourhood and the other places do to it. Looked up once, however many months are being worked out. */
interface Around { out: Set<number>; links: { v: Venue; line: string }[]; rivals: number; month: number }
function around(w: World, v: Venue, out = outNow(w)): Around {
  return { out, links: v.book?.on ? linksOf(w, v) : [], rivals: v.book?.on ? w.venues.filter((q) => q.id !== v.id && q.hood === v.hood && q.racket === v.racket && q.owner !== undefined && !((q.closedUntil ?? 0) > w.day)).length : 0, month: dateOf(w.day).m };
}
function setupOf(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, at: State, a: Around, pace: number): Setup {
  const n = (k: Post) => { const p = atPost(w, b, k, a.out); return p ? skill(p, POST[k].skill) : 0; };
  return { racket: v.racket!, crowd: b.crowd, fit: b.fit, pace: pace > 1 ? 'squeeze' : pace < 1 ? 'quiet' : 'steady', cond: at.cond, reg: at.reg, links: a.links.length, linked: a.links.map((l) => l.v.racket!), book: n('book'), floor: n('floor'), door: n('door'), full: POSTS.filter((k) => atPost(w, b, k, a.out)).length >= postRoom(v), level: mgr ? stewardOf(mgr) : 0 };
}
/** The specialities this trade could have. */
const specsFor = (v: Venue): SpecDef[] => SPECS.filter((d) => v.racket && (!d.sort || d.sort === SORT[v.racket]) && (!d.rackets || d.rackets.includes(v.racket)));
const specOf = (v: Venue, s: Setup): SpecDef | undefined => specsFor(v).filter((d) => d.needs.every((x) => x.ok(s))).sort((a, b) => b.take - a.take)[0];

interface Sum { take: number; heat: number; wear: number; care: number; gain: number; loss: number; upkeep: number; respect: number; lines: HouseLine[] }
interface State { cond: number; reg: number }
/** The whole sum for a place, as it stands or as it would stand. */
export function houseCalc(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, at: State = b, a: Around = around(w, v), pace: { take: number } = paceOfPlace(v)): Sum {
  const out = a.out;
  const sort = sortOf(v), lines: HouseLine[] = [];
  let take = 1, heat = 1;
  const mul = (label: string, f: number, tip: string) => { take *= f; if (Math.abs(f - 1) >= 0.005) lines.push({ label, pct: Math.round((f - 1) * 100), tip }); };
  mul('Condition', 0.75 + at.cond / 200, 'An ordinary place is at 50. Every 10 points are worth 5% of the take, up or down.');
  mul(REGULARS[sort], 0.8 + at.reg / 200, 'An ordinary place is at 40. Every 10 points are worth 5% of the take, up or down.');
  const on = b.on;
  const level = on && mgr ? stewardOf(mgr) : 0, way = on ? wayOf(mgr) : undefined;
  let wear = 3, care = 3, gain = 1 + (at.cond - 50) / 25, loss = 1, respect = 0, extra = 0;
  if (on) {
    if (b.crowd === 'block') { mul(CROWD.block.label[sort], 0.94, CROWD.block.hint); heat *= 0.67; gain += 0.6; respect += 0.25; }
    if (b.crowd === 'sport') { mul(CROWD.sport.label[sort], v.racket && SPORTING.includes(v.racket) ? 1.15 : 1.06, CROWD.sport.hint); heat *= 1.25; wear *= 1.2; }
    if (b.crowd === 'quality') { mul(CROWD.quality.label[sort], lim(0.72 + (w.hoods[v.hood].wealth - 1) * 0.09 + (at.cond >= 65 ? 0.18 : 0), 0.7, 1.26), CROWD.quality.hint); gain -= 0.4; }
    if (level) { extra += 0.03 * level; lines.push({ label: mgr!.id === w.player.charId ? 'You know how to run it' : `${first(mgr!)} knows how to run it`, pct: 3 * level, tip: '3% for each step from green to master.' }); }
    if (way === 'bookman') { extra += 0.05; lines.push({ label: 'A careful bookkeeper', pct: 5, tip: 'His way with a house. Nothing is kept back, either.' }); }
    const bk = atPost(w, b, 'book', out), fl = atPost(w, b, 'floor', out), dr = atPost(w, b, 'door', out);
    if (bk) { const n = 0.03 + lim((skill(bk, 'acumen') - 4) * 0.01, 0, 0.12); extra += n; lines.push({ label: `${first(bk)} on the book`, pct: Math.round(n * 100), tip: POST.book.hint }); }
    if (fl) gain += skill(fl, 'presence') / 7;
    if (dr) { const n = skill(dr, 'nerve'); heat *= 1 - Math.min(0.3, n * 0.02); wear *= 1 - Math.min(0.2, n * 0.012); }
    gain += level * 0.25;
    if (way === 'goodhost') gain *= 1.5;
    if (way === 'tightfist') gain *= 0.85;
    if (way === 'quiethouse') heat *= 0.75;
    wear *= (1 - 0.15 * level) * (way === 'housekeeper' ? 0.6 : way === 'slack' ? 1.3 : 1);
    care += [0, 0, 1.5, 3][b.back];
  }
  for (const k of b.fit) {
    const f = FITS[k];
    if (!fits(v, k)) continue;
    if (f.take) { extra += f.take; lines.push({ label: f.label, pct: Math.round(f.take * 100), tip: f.desc }); }
    if (f.heat) heat *= f.heat;
    if (f.wear) wear *= f.wear;
    if (f.grow) gain += f.grow;
  }
  if (on) for (const l of a.links) { extra += LINK_TAKE; lines.push({ label: `Feeds off ${l.v.name}`, pct: Math.round(LINK_TAKE * 100), tip: `${l.line}.` }); }
  if (b.name && on) { const n = NAMES[b.name]; extra += n.take; heat *= n.heat; if (b.name === 'straight') respect += 0.4; lines.push({ label: `A name ${n.label.charAt(0).toLowerCase()}${n.label.slice(1)}`, pct: Math.round(n.take * 100), tip: n.hint }); }
  if (on && v.racket) {
    const s = specOf(v, setupOf(w, v, b, mgr, at, a, pace.take));
    if (s) { extra += s.take; heat *= s.heat ?? 1; lines.push({ label: s.label, pct: Math.round(s.take * 100), tip: s.desc }); }
    if (a.rivals) { const n = Math.min(RIVAL_MOST, a.rivals * RIVAL_TRADE); extra -= n; lines.push({ label: a.rivals === 1 ? 'Another in the same trade nearby' : 'Others in the same trade nearby', pct: -Math.round(n * 100), tip: 'Each place in this neighbourhood that runs the same trade costs 5%, whoever owns it, up to 15%.' }); }
  }
  take *= 1 + extra;
  if (on && b.auto && take > 1) { const was = take; take = 1 + (take - 1) * HIS_WAY[level]; lines.push({ label: mgr ? `${first(mgr)} runs it, not you` : 'Nobody runs it', pct: Math.round((take / was - 1) * 100), tip: 'A man gets between 35% and 65% of the extra out of a place, going by how good he is at running one. You would get all of it.' }); }
  const t = on && v.racket ? TIMES[v.racket] : undefined;
  if (t && t.up.includes(a.month)) mul('A good time of year', 1 + t.n, t.line);
  else if (t && t.down.includes(a.month)) mul('A slow time of year', 1 - t.n, t.line);
  if (pace.take > 1) { wear *= 1.8; loss += 3.5; } else if (pace.take < 1) { wear *= 0.6; gain += 0.8; }
  // money attracts notice: half of whatever it makes above the ordinary comes back as heat
  heat *= 1 + Math.max(0, take - 1) * 0.5;
  return { take, heat, wear, care, gain: Math.max(0, gain), loss, upkeep: 0.05 * (way === 'tightfist' ? 0.5 : 1), respect, lines };
}
/** What it does to the month, for the street's own sum. A place nobody ever touched is exactly 1. */
export function houseFactors(w: World, v: Venue, mgr: Person | undefined): { take: number; heat: number } {
  return v.book && v.racket ? houseCalc(w, v, v.book, mgr) : { take: 1, heat: 1 };
}
/** A month of wear, care and custom. `paid` is how much of the upkeep was met, 0 to 1. */
function settleMonth(s: State, k: Sum, paid: number, floor = 0) {
  s.cond = lim(s.cond + k.care * paid * (100 - s.cond) / 50 - k.wear, 0, 100);
  s.reg = lim(s.reg + k.gain * (100 - s.reg) / 60 - k.loss, floor, 100);
}
const regFloor = (b: HouseBook) => (b.name === 'straight' ? 60 : 0);

// ---------------------------------------------------------------- the month

const tillMost = (w: World, v: Venue) => (v.tier < 3 ? growCost(w, v) : Math.round(900 * infl(w)));
/** Taken off the top before the split: what goes back in, and what the men at the posts are paid. Returns what is left to divide. */
export function houseMonth(c: Ctx, v: Venue, o: Outfit, mgr: Person | undefined, gross: number): number {
  const { w } = c, b = v.book;
  if (!b?.on) return gross;
  const out = outNow(w), k = houseCalc(w, v, b, mgr, b, around(w, v, out));
  let left = gross;
  for (const key of POSTS) {
    const p = atPost(w, b, key, out);
    if (!p) continue;
    const n = Math.round(gross * POST_PAY);
    p.wealth += n; left -= n;
    learn(c, p, mgr && stewardOf(mgr) >= 3 ? 1 : 0.7, v.name);
  }
  if (mgr) learn(c, mgr, 1, v.name);
  const put = Math.round(gross * BACK[b.back].share);
  left -= put; b.till += put;
  // a till with more in it than there is anything to buy is a temptation: the rest goes round the table like any other money
  const most = tillMost(w, v);
  if (b.till > most) { left += Math.round(b.till - most); b.till = most; }
  const need = Math.round(gross / k.take * k.upkeep), pays = Math.min(need, Math.round(b.till));
  b.till -= pays;
  settleMonth(b, k, need ? pays / need : 1, regFloor(b));
  if (k.respect) moveSentiment(w, v.hood, o.id, k.respect, 0);
  b.hist.push(gross);
  if (b.hist.length > 24) b.hist.shift();
  b.best = b.cond >= NAME_NEEDS.cond && b.reg >= NAME_NEEDS.reg ? (b.best ?? 0) + 1 : 0;
  return Math.max(0, left);
}

/** Before the money: places that are no longer his to run go back to ticking over, men who have gone leave their posts, and a shut place loses its people. */
export function housesMonthly(c: Ctx) {
  const { w, rng } = c, pl = me(w);
  const live: Venue[] = [];
  if (pl && w.player.orders && !w.player.auto) for (const v of w.venues) if (v.racket && !v.book?.on && v.owner === pl.outfitId && v.manager !== undefined && v.manager !== pl.id && mayRun(w, v)) handOver(c, v, w.player.orders);
  for (const v of w.venues) {
    const b = v.book;
    if (!b) continue;
    if (b.on && (w.player.auto || !pl || !isAlive(pl) || !mayRun(w, v))) letGo(b);
    if (!b.on) {
      b.cond += lim(PLAIN.cond - b.cond, -3, 3); b.reg += lim(PLAIN.reg - b.reg, -3, 3);
      if (!b.fit.length && b.cond === PLAIN.cond && b.reg === PLAIN.reg) v.book = undefined;
      continue;
    }
    for (const k of POSTS) { const p = P(w, b.posts[k]); if (b.posts[k] !== undefined && (!isAlive(p) || p!.outfitId !== v.owner || v.manager === p!.id)) delete b.posts[k]; }
    if (!v.racket || (v.closedUntil ?? 0) > w.day || (v.turning ?? 0) > w.day) { b.reg = Math.max(regFloor(b), b.reg - 3); b.cond = Math.max(0, b.cond - 1); b.best = 0; continue; }
    if (b.auto) { if (dateOf(w.day).m % 3 === v.id % 3) hisWay(c, v); continue; }
    live.push(v);
  }
  if (!live.length || w.player.auto) return;
  const ready = live.find((v) => !v.book!.name && (v.book!.best ?? 0) >= NAME_NEEDS.months && w.day - (v.book!.asked ?? -9999) > YEAR);
  if (ready) { ready.book!.asked = w.day; houseHooks.raise?.(c, 'house_name', { venue: ready.id }); return; }
  const cool = (w.player.cool ??= {});
  if ((cool.house ?? 0) > w.day || w.pending.length >= 2 || !rng.chance(0.14 + live.length * 0.05)) return;
  const v = rng.pick(live);
  cool.house = w.day + 110;
  houseHooks.raise?.(c, 'house_matter', { venue: v.id });
}
/** The man who minds it runs it. Once a quarter he looks round: who it is for, how hard, what it can buy, and who could stand where. */
function hisWay(c: Ctx, v: Venue) {
  const { w } = c, b = v.book!, m = P(w, v.manager);
  if (!b.auto || !isAlive(m)) return;
  b.back = b.auto === 'build' && b.fit.length < fitRoom(v) ? 2 : 1;
  b.crowd = b.auto === 'quiet' ? 'block' : stewardOf(m) < 1 ? 'any' : v.racket && SPORTING.includes(v.racket) ? 'sport' : w.hoods[v.hood].wealth >= 4 && b.cond >= 65 ? 'quality' : b.crowd === 'quality' ? 'any' : b.crowd;
  if (!(w.player.delegate?.street && me(w).rank === 'boss')) {
    if (b.auto === 'quiet') v.pace = 'quiet';
    else if (b.auto === 'earn') v.pace = v.heat > 40 ? undefined : v.pace === 'squeeze' ? (b.reg > 42 && b.cond > 42 ? 'squeeze' : undefined) : b.reg > 62 && b.cond > 58 ? 'squeeze' : undefined;
    else v.pace = v.heat > 50 ? 'quiet' : undefined;
  }
  // his own crew's boys, the ones nobody else has a use for
  const taken = new Set<number>(w.player.guys ?? []);
  for (const q of w.venues) { if (q.manager !== undefined) taken.add(q.manager); if (q.book?.on) for (const p of Object.values(q.book.posts)) taken.add(p); }
  const key = crewKey(w, v), o = w.outfits[v.owner!];
  for (const k of POSTS) {
    if (b.posts[k] !== undefined || Object.keys(b.posts).length >= Math.min(postRoom(v), 1 + stewardOf(m))) continue;
    const x = members(w, o).filter((y) => y.rank === 'associate' && y.capo === key && !y.pledge && y.id !== w.player.charId && !taken.has(y.id) && !isInside(w, y)).sort((p, q) => skill(q, POST[k].skill) - skill(p, POST[k].skill) || p.id - q.id)[0];
    if (x) { b.posts[k] = x.id; taken.add(x.id); }
  }
  if (b.fit.length < fitRoom(v)) {
    const f = FIT_KEYS.filter((k) => !b.fit.includes(k) && fits(v, k) && fitCost(w, v, k) <= b.till).sort((p, q) => (b.auto === 'quiet' ? (FITS[p].heat ?? 1) - (FITS[q].heat ?? 1) : (FITS[q].take ?? 0) - (FITS[p].take ?? 0)) || p.localeCompare(q))[0];
    if (f) { b.till -= fitCost(w, v, f); b.fit.push(f); }
  }
}
function letGo(b: HouseBook) { b.on = false; b.posts = {}; b.name = undefined; b.best = 0; b.till = 0; b.auto = undefined; }
/** It has gone to somebody else. The walls stay, and so does whatever was built into them. */
export function houseLost(v: Venue) {
  const b = v.book;
  if (!b) return;
  letGo(b); b.cond *= 0.8; b.reg *= 0.5; b.hist = [];
}
/** Another trade, another set of people. */
export function houseTurned(v: Venue) { const b = v.book; if (b) { b.reg *= 0.6; b.name = undefined; b.best = 0; b.crowd = 'any'; } }

// ---------------------------------------------------------------- the player's hand on it

export type HouseAct = 'take' | 'leave' | 'back' | 'crowd' | 'post' | 'fit' | 'strip' | 'orders' | 'grow';
/** It is his to run from now on, on these orders. The posts, the till and whatever is built into it stay as they are. */
function handOver(c: Ctx, v: Venue, k: Orders) {
  v.book = v.book ? { ...v.book, on: true } : blank(c.w);
  v.book.auto = k; v.book.name = undefined; v.book.best = 0;
  hisWay(c, v);
}
/** The same word to every man who minds a place for him and has not had one: they run their own. `undefined` calls it off. */
export function ordersAll(c: Ctx, k?: string): string {
  const { w } = c, pl = me(w);
  if (!pl || !isAlive(pl) || isInside(w, pl)) return 'Not possible.';
  if (pl.rank === 'boss' && w.player.delegate?.street) return 'Your underboss sees to the street.';
  if (!k || !(k in ORDERS)) {
    w.player.orders = undefined;
    for (const v of w.venues) if (v.book?.auto && v.owner === pl.outfitId) { v.pace = undefined; letGo(v.book); }
    return 'Everybody goes back to doing what they did before, which was mostly sitting down.';
  }
  w.player.orders = k as Orders;
  let n = 0;
  for (const v of w.venues) if (v.racket && v.owner === pl.outfitId && v.manager !== undefined && v.manager !== pl.id && mayRun(w, v) && (!v.book?.on || v.book.auto)) { handOver(c, v, k as Orders); n++; }
  const text = n ? `You told ${n === 1 ? 'the man who minds your place' : 'every man who minds a place for you'} the same thing: ${ORDERS[k as Orders].label.toLowerCase()}. How well it's done is up to ${n === 1 ? 'him' : 'each of them'}.` : 'There is nobody minding a place for you to tell. It will go for the next one who does.';
  chron(w, { kind: 'action', text, people: [pl.id], houses: [pl.houseId], weight: 1, public: false });
  return text;
}
/** Why this man can't stand at a post here, if he can't. */
export function postBar(w: World, v: Venue, x: Person): string | undefined {
  const pl = me(w), top = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere';
  if (!isAlive(x) || x.outfitId !== v.owner || x.id === pl.id || (x.rank !== 'associate' && x.rank !== 'soldier')) return 'He is not a man you could put there.';
  if (isInside(w, x)) return `${He(x)} is locked up.`;
  if (!(top || x.capo === pl.id || isOwn(w, x) || (w.player.guys ?? []).includes(x.id))) return `${He(x)} does not answer to you.`;
  if (w.venues.some((q) => q.manager === x.id)) return `${He(x)} has a place of his own to mind.`.replace('his own', x.sex === 'f' ? 'her own' : 'his own');
  if (w.venues.some((q) => q.id !== v.id && q.book?.on && !q.book.auto && Object.values(q.book.posts).includes(x.id))) return `${He(x)} stands at a post somewhere else.`;
  return undefined;
}
const blank = (w: World): HouseBook => ({ on: true, since: w.day, cond: PLAIN.cond, reg: PLAIN.reg, till: 0, back: 1, crowd: 'any', posts: {}, fit: [], hist: [] });

function whyNot(w: World, v: Venue | undefined): string | undefined {
  const pl = me(w);
  if (!v || !pl || !isAlive(pl) || !mayRun(w, v)) return 'That is not yours to settle.';
  if (isInside(w, pl)) return 'You are locked up. It will wait.';
  if (pl.rank === 'boss' && w.player.delegate?.street) return 'Your underboss sees to the street.';
  return undefined;
}
export function houseAct(c: Ctx, id: number, act: HouseAct, key?: string, who?: number): string {
  const { w } = c, v = w.venues.find((x) => x.id === id), pl = me(w), bar = whyNot(w, v);
  if (bar || !v) return bar ?? 'Not possible.';
  const say = (msg: string) => { chron(w, { kind: 'action', text: msg, people: [pl.id], houses: [pl.houseId], weight: 1, public: false }); return msg; };
  if (act === 'orders') {
    if (!key || !(key in ORDERS) || !v.racket) return 'Not possible.';
    if (v.manager === undefined || v.manager === pl.id) return 'You mind it yourself. There is nobody to leave it to.';
    if (v.book?.auto === key) return '';
    handOver(c, v, key as Orders);
    return say(`${nm(P(w, v.manager)!)} runs ${v.name} ${P(w, v.manager)!.sex === 'f' ? 'her' : 'his'} own way now. You said one thing about it: ${ORDERS[key as Orders].label.toLowerCase()}.`);
  }
  if (act === 'take') {
    if (v.book?.on && !v.book.auto) return '';
    if (!v.racket) return 'There is no trade there to run yet.';
    const n = handsFor(pl);
    if (handsUsed(w).length >= n) return `You have ${n} places in hand, and that is as many as you can keep your eye on. Let one of them tick over first.`;
    if ((w.player.ap ?? 0) < hoursFor('take_over_running')) return noHours(hoursFor('take_over_running'));
    spendHours(w, hoursFor('take_over_running'));
    v.book = v.book ? { ...v.book, on: true, auto: undefined, since: w.day, ...(v.book.on ? {} : { back: 1, crowd: 'any' as Crowd }) } : blank(w);
    return say(`You went through ${v.name} with a pencil, from the roof to the drains. It's in hand now.`);
  }
  const b = v.book;
  if (!b?.on) return 'It is not in hand.';
  if (b.auto && act !== 'leave') return 'It is his to run. Take it in hand first.';
  switch (act) {
    case 'leave': { const till = Math.round(b.till), o = w.outfits[v.owner!]; o.cash += till; letGo(b); return say(`${cap(v.name)} can look after itself.${till ? ` The $${till.toLocaleString('en-US')} it had put by went to the house.` : ''}`); }
    case 'back': { const n = Number(key); if (!BACK[n]) return 'Not possible.'; b.back = n; return ''; }
    case 'crowd': if (!CROWDS.includes(key as Crowd)) return 'Not possible.'; if (b.crowd !== key) { b.crowd = key as Crowd; b.reg = Math.max(regFloor(b), b.reg - 8); } return '';
    case 'post': {
      const k = key as Post;
      if (!POST[k]) return 'Not possible.';
      if (who === undefined) { delete b.posts[k]; return ''; }
      const x = P(w, who), no = x ? postBar(w, v, x) : 'Not possible.';
      if (no || !x) return no ?? 'Not possible.';
      for (const p of POSTS) if (b.posts[p] === x.id) delete b.posts[p];
      if (b.posts[k] === undefined && Object.keys(b.posts).length >= postRoom(v)) return `There is only room for ${postRoom(v)} men besides the one who minds it.`;
      for (const q of w.venues) if (q.book?.auto) for (const p of POSTS) if (q.book.posts[p] === x.id) delete q.book.posts[p];
      b.posts[k] = x.id;
      return '';
    }
    case 'fit': {
      const k = key as Fit;
      if (!FITS[k] || b.fit.includes(k) || !fits(v, k)) return 'Not possible.';
      if (b.fit.length >= fitRoom(v)) return 'There is no room for anything else. Something would have to come out.';
      const cost = fitCost(w, v, k);
      if (b.till + pl.wealth < cost) return `It costs $${cost.toLocaleString('en-US')}, and between the till and your pocket there isn't that much.`;
      const mine = payFrom(c, v, cost, `work done at ${v.name}`);
      b.fit.push(k);
      return say(`${FITS[k].label} at ${v.name}. $${cost.toLocaleString('en-US')}${mine ? mine === cost ? ', out of your own pocket' : `, $${mine.toLocaleString('en-US')} of it out of your own pocket` : ', and the place paid for it itself'}.`);
    }
    case 'grow': {
      const no = growBar(w, v);
      if (no) return no;
      const cost = growCost(w, v);
      payFrom(c, v, cost, `knocking through at ${v.name}`);
      v.tier++; v.turning = w.day + GROW.days; v.earned = 0;
      return say(`The wall came down on a Monday. ${cap(v.name)} has the shop next door as well now, and it's shut till they find somewhere to put the bricks.`);
    }
    case 'strip': { const k = key as Fit; if (!b.fit.includes(k)) return ''; b.fit = b.fit.filter((x) => x !== k); return say(`${FITS[k].label} came out of ${v.name}. The man who took it away wanted paying for that too.`); }
  }
  return 'Not possible.';
}
export const growCost = (w: World, v: Venue): number => Math.round((GROW.cost * v.tier * infl(w)) / 50) * 50;
/** Why it can't be made bigger, if it can't. */
function growBar(w: World, v: Venue): string | undefined {
  const b = v.book!;
  if (v.tier >= 3) return 'It is as big as it can get.';
  if (b.cond < GROW.cond || b.reg < GROW.reg) return `It has to be worth it first: condition at ${GROW.cond}, and ${REGULARS[sortOf(v)].toLowerCase()} at ${GROW.reg}.`;
  if ((v.turning ?? 0) > w.day) return 'It is shut already.';
  if (b.till + me(w).wealth < growCost(w, v)) return 'Not enough put by.';
  return undefined;
}
/** Out of the till first, and then out of the player's pocket. Returns what the player put in. */
export function payFrom(c: Ctx, v: Venue, n: number, line: string): number {
  const b = v.book!, till = Math.min(n, Math.floor(b.till)), mine = n - till;
  b.till -= till;
  if (mine > 0) { me(c.w).wealth -= mine; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -mine }); }
  return mine;
}
export function giveName(v: Venue, k: NameKind) { if (v.book) v.book.name = k; }

// ---------------------------------------------------------------- the page

const planned = (b: HouseBook, plan: HousePlan): HouseBook => ({ ...b, on: true, back: plan.back ?? b.back, crowd: plan.crowd ?? b.crowd, posts: { ...b.posts, ...(plan.posts ?? {}) }, fit: plan.fit ? [...b.fit, ...plan.fit] : b.fit });
/** Two years of it, month by month, with nothing else changing. `take` is the first year, before anybody is paid; `net` is what is left to
 *  divide in an ordinary month of the second, when everything has settled. */
function forecast(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, base: number, a: Around, pace: { take: number } = paceOfPlace(v)): { take: number[]; net: number; cond: number; reg: number } {
  const s: State = { cond: b.cond, reg: b.reg }, take: number[] = [], run = pace.take / paceOfPlace(v).take;
  let till = b.till, net = 0, cond = 0, reg = 0;
  const posts = POSTS.filter((k) => atPost(w, b, k, a.out)).length;
  for (let i = 0; i < 24; i++) {
    const k = houseCalc(w, v, b, mgr, s, { ...a, month: (a.month + 1 + i) % 12 }, pace), g = base * run * k.take, need = base * run * k.upkeep;
    till += g * BACK[b.back].share;
    const pays = Math.min(till, need); till -= pays;
    if (i >= 12) net += g * (1 - BACK[b.back].share - posts * POST_PAY) / 12;
    settleMonth(s, k, need ? pays / need : 1, regFloor(b));
    if (i < 12) take.push(Math.round(g));
    if (i === 11) { cond = Math.round(s.cond); reg = Math.round(s.reg); }
  }
  return { take, net, cond, reg };
}

const weeks = (days: number) => { const n = Math.max(1, Math.round(days / 7)); return n === 1 ? 'a week' : `${n} weeks`; };
export function inHandView(w: World, id: number): InHandView | undefined {
  const v = w.venues.find((x) => x.id === id), pl = me(w);
  if (!v || !pl || !mayRun(w, v) || !v.racket) return undefined;
  const mgr = P(w, v.manager), sort = sortOf(v), on = !!v.book?.on, b = v.book ? { ...v.book } : { ...blank(w), on: false };
  const usual = usualGross(w, v), base = usual / houseFactors(w, v, mgr).take;
  const out = outNow(w), live: HouseBook = { ...b, on: true, auto: undefined }, pace = paceOfPlace(v);
  // a place that ticks over is shown as it would be the day it was taken in hand
  const a = around(w, { ...v, book: live }, out), k = houseCalc(w, v, b, mgr, b, a);
  const now = forecast(w, v, live, mgr, base, a);
  const worth = (plan: HousePlan) => near10(forecast(w, v, planned(live, plan), mgr, base, a).net - now.net);
  const set = setupOf(w, v, live, mgr, live, a, pace.take), best = specOf(v, set);
  const his = mgr && mgr.id !== pl.id;
  const mineNow = on && !b.auto;
  const free = mineNow ? members(w, w.outfits[v.owner!]).filter((x) => !postBar(w, v, x)) : [];
  const men = (key: Post) => free.filter((x) => b.posts[key] !== x.id).sort((x, y) => skill(y, POST[key].skill) - skill(x, POST[key].skill) || x.id - y.id).slice(0, 10);
  const held = POSTS.filter((q) => b.posts[q] !== undefined).length;
  const level = mgr ? stewardOf(mgr) : 0, way = wayOf(mgr);
  const purse = b.till + pl.wealth;
  const could = LINKS.filter((l) => l.a === v.racket || l.b === v.racket).map((l) => (l.a === v.racket ? l.b : l.a));
  return {
    id: v.id, name: v.name, hood: w.hoods[v.hood].name, racket: RACKETS[v.racket].label, tier: v.tier, on, locked: whyNot(w, v),
    shut: (v.closedUntil ?? 0) > w.day ? `It is padlocked, for about ${weeks(v.closedUntil! - w.day)}. The sums are for when it opens.` : (v.turning ?? 0) > w.day ? `Nothing comes in for about ${weeks(v.turning! - w.day)}, while the work is done. The sums are for after that.` : undefined,
    hands: { used: handsUsed(w).length, max: handsFor(pl) },
    base: near10(base), take: near10(usual), pct: Math.round(k.take * 100), heat: Math.round(k.heat * pace.heat * 100), lines: k.lines, pace: v.pace ?? 'steady',
    cond: Math.round(b.cond), reg: Math.round(b.reg), regLabel: REGULARS[sort], till: Math.round(b.till), upkeep: near10(base * k.upkeep),
    trend: { cond: now.cond, reg: now.reg }, year: now.take, net: near10(now.net), past: b.hist.slice(),
    mgr: mgr ? { ref: ref(w, mgr), you: mgr.id === pl.id, level, word: STEWARD_LEVELS[level].word, next: level < 3 ? STEWARD_LEVELS[level + 1].at : undefined, xp: Math.floor(houseXp(mgr)), way } : undefined,
    back: BACK.map((x, i) => ({ key: i, label: x.label, hint: x.hint, on: b.back === i, d: i === b.back ? 0 : worth({ back: i }) })),
    crowd: CROWDS.map((x) => ({ key: x, label: CROWD[x].label[sort], hint: CROWD[x].hint, on: b.crowd === x, d: x === b.crowd ? 0 : worth({ crowd: x }) })),
    posts: POSTS.map((x) => { const p = P(w, b.posts[x]); return { key: x, label: POST[x].label, hint: POST[x].hint, word: POST[x].word, who: p ? { ref: ref(w, p), n: skill(p, POST[x].skill), out: !atPost(w, b, x, out) } : undefined, open: mineNow && (!!p || held < postRoom(v)), men: men(x).map((y) => ({ ref: ref(w, y), n: skill(y, POST[x].skill), d: p ? undefined : worth({ posts: { [x]: y.id } }) })) }; }),
    postRoom: postRoom(v),
    fitRoom: fitRoom(v),
    fits: FIT_KEYS.filter((x) => b.fit.includes(x) || fits(v, x)).map((x) => { const cost = fitCost(w, v, x), has_ = b.fit.includes(x), d = has_ ? 0 : worth({ fit: [x] }); return { key: x, label: FITS[x].label, desc: FITS[x].desc, cost, have: has_, idle: has_ && !fits(v, x), d, off: has_ ? undefined : b.fit.length >= fitRoom(v) ? 'No room left' : purse < cost ? 'Not enough put by' : undefined }; }),
    links: a.links.map((l) => ({ id: l.v.id, name: l.v.name, hood: w.hoods[l.v.hood].name, line: l.line })),
    could: [...new Set(could)].filter((x) => !a.links.some((l) => l.v.racket === x)).map((x) => ({ label: RACKETS[x].label, line: LINKS.find((l) => (l.a === x && l.b === v.racket) || (l.b === x && l.a === v.racket))!.line })),
    auto: b.auto, orders: his ? (Object.keys(ORDERS) as Orders[]).map((x) => ({ key: x, label: ORDERS[x].label, hint: ORDERS[x].hint, on: b.auto === x })) : [],
    specs: specsFor(v).map((d) => ({ key: d.key, label: d.label, desc: d.desc, on: mineNow && d === best, needs: d.needs.map((x) => ({ label: x.label, ok: x.ok(set) })) })).sort((x, y) => Number(y.on) - Number(x.on) || y.needs.filter((n) => n.ok).length / y.needs.length - x.needs.filter((n) => n.ok).length / x.needs.length),
    rivals: a.rivals, time: TIMES[v.racket] ? { up: TIMES[v.racket]!.up, down: TIMES[v.racket]!.down, n: Math.round(TIMES[v.racket]!.n * 100), line: TIMES[v.racket]!.line } : undefined, month: a.month,
    paces: (['quiet', 'steady', 'squeeze'] as const).map((x) => ({ key: x, label: PACE[x].label, hint: PACE[x].hint, on: (v.pace ?? 'steady') === x, d: near10(forecast(w, v, live, mgr, base, a, PACE[x]).net - now.net) })),
    grow: v.tier < 3 ? { cost: growCost(w, v), off: b.on ? growBar(w, v) : undefined, needs: { cond: GROW.cond, reg: GROW.reg }, days: GROW.days } : undefined,
    known: b.name ? { label: NAMES[b.name].label, hint: NAMES[b.name].hint } : undefined, best: b.best ?? 0, needs: NAME_NEEDS,
  };
}

/** Every place he could take in hand, for the ledger: the ones that are, and then the best of the rest. */
export function houseRows(w: World): HousesView | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl) || pl.outfitId === null) return undefined;
  const all = w.venues.filter((v) => v.racket && mayRun(w, v)), out = outNow(w);
  if (!all.length) return undefined;
  const rows = all.map((v): HouseRow => {
    const b = v.book, m = P(w, v.manager);
    const want: string[] = [];
    if (b?.on && !b.auto) {
      if (b.best === NAME_NEEDS.months - 1) want.push('people are starting to talk');
      if (Object.keys(b.posts).length < postRoom(v)) want.push('a post is empty');
      if (b.fit.length < fitRoom(v) && FIT_KEYS.some((k) => !b.fit.includes(k) && fits(v, k) && fitCost(w, v, k) <= b.till)) want.push('it can pay for something new');
      if (b.cond < 35) want.push('it is falling to bits');
      if (b.cond > 80 && b.reg > 75 && v.pace !== 'squeeze') want.push('it would stand a squeeze');
      if (v.heat > 45) want.push('it is hot');
    }
    return { id: v.id, name: v.name, hood: w.hoods[v.hood].name, hoodId: v.hood, racket: RACKETS[v.racket!].label, on: !!b?.on && !b.auto, auto: b?.auto ? ORDERS[b.auto].label : undefined, spec: b?.on && !b.auto ? specOf(v, setupOf(w, v, b, m, b, around(w, v, out), paceOfPlace(v).take))?.label : undefined, take: near10(usualGross(w, v)), cond: Math.round(b?.cond ?? PLAIN.cond), reg: Math.round(b?.reg ?? PLAIN.reg), links: linksOf(w, v).length, mgr: m ? ref(w, m) : undefined, known: b?.name ? NAMES[b.name].label : undefined, want };
  }).sort((a, b) => Number(b.on) - Number(a.on) || b.take - a.take || a.id - b.id);
  return { rows: rows.slice(0, 14), more: Math.max(0, rows.length - 14), hands: { used: handsUsed(w).length, max: handsFor(pl) }, orders: (Object.keys(ORDERS) as Orders[]).map((x) => ({ key: x, label: ORDERS[x].label, hint: ORDERS[x].hint, on: w.player.orders === x })), theirs: all.filter((v) => v.manager !== undefined && v.manager !== pl.id).length };
}

