// A place taken in hand. Most places tick over: a man minds them and the money comes. The player can take a few in hand and run
// them properly: what goes back in, who it is for, who stands where, what is built into it, and which places feed one another.
// Condition and the people who come back build slowly and are lost quickly, so there is a time to build and a time to squeeze.
// Only so many can be in hand at once, whatever the player holds, which is what lets a small crew live well on three places.
//
// `houseCalc` is the one sum behind the money, the page and the forecast, so the three cannot disagree.
import { Caller } from './directors/caller';
import type { HouseBook, Outfit, Person, RacketKind, SkillKey, Venue, World } from './types';
import { dateOf, fmtMonth, YEAR, yearOf } from './calendar';
import { RACKETS } from './data/rackets';
import { LABELS, WORDS, type Racket, type TradeSort } from './data/rackets/kit';
import { CARRY_PAY } from './data/links';
import { UNIONS } from './data/seats';
import {
  BACK, CROWD, CROWDS, FIT_KEYS, FITS, GROW, FIT_FULL, FIT_GROUPS, FIT_HEAT_LEAST, FIT_IDLE, FIT_FOR, FIT_LEAST, fitWorth, FULL_COST, FULL_FROM, FULL_KEEP, grown, HIS_WAY, LINK_TAKE, OVER_COST, ORDERS, RIVAL_MOST, RIVAL_TRADE, SPECS, LINKS, MAX_LINKS, NAME_NEEDS, NAMES, POST, POST_PAY, CONN_PAY, DRILL, POSTS, STEWARD_LEVELS, WAYS,
  type Crowd, type Fit, type FitGroup, type NameKind, type Orders, type Setup, type SpecDef, type Post, type Way,
} from './data/houses';
import { AGAINST, BEAT_DAYS, does, NIGHT_KEYS, NIGHT_REST, nightFits, NIGHTS, SIDE_CROWD, SIDE_KEYS, sideFits, SIDES, SIDES_FREE, termsFor, TRY_REST, type After, type Against, type Effect, type Night, type Side, type Term } from './data/houses2';
import { chron, has, hoursFor, isAlive, isInside, noHours, P, skill, spendHours, type Ctx } from './world';
import { infl } from './kit';
import { members } from './outfits';
import { isOwn } from './crews';
import { moveSentiment, usualGross } from './street';
import { mayRun, PACE, paceOfPlace } from './ground';
import { outNow } from './out';
import { dropMan, dropPost, hireBar, jobOf, openAndHis, patience, PIT_PAY, pitOf, refusers, runner, stoodLong, street, takeOn, takers, TOLD } from './connected';
import { first, He, nm } from './text';
import { ref } from './view';
import { listAct, listLine, listView, peopleOf } from './lists/list';
import { frontAct, frontShows, frontView, type FrontAct } from './places/front';
import { namesOn, perk } from './supply/named';
import { attention, carrier, carries, comesOut, coverWorth, lineAt, onLine, supplyMonthly, type OnLine } from './supply/line';
import type { HouseLine, HousePlan, HouseRow, HousesView, InHandView } from './viewtypes';

const me = (w: World): Person => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const near10 = (n: number) => (Math.abs(n) >= 200 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);
/** What a place is when nobody is doing anything about it. Both come to exactly 1.00 in the sum. */
export const PLAIN = { cond: 50, reg: 40 };
export const houseHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

export const inHand = (v: Venue): boolean => !!v.book?.on;
export const sortOf = (v: Venue): TradeSort => (v.racket ? RACKETS[v.racket].sort : 'counter');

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
/** Months it takes him to get the next point of a skill, on his own: the better he is already, the longer. */
const drillNeed = (p: Person, k: SkillKey): number => DRILL.months + p.skills[k];
const drillDone = (p: Person, k: SkillKey): boolean => (p.drill?.[k]?.n ?? 0) >= DRILL.most || p.skills[k] >= DRILL.top;
/** How quickly he picks things up. */
const quick = (p: Person): number => (has(p, 'diligent') ? 1.4 : has(p, 'lazy') ? 0.6 : 1) * (has(p, 'sharp') ? 1.3 : has(p, 'slow') ? 0.6 : 1);
/** A month at a post: he gets a little better at what the post asks for, faster under a master and much faster with a teacher. */
function drill(c: Ctx, p: Person, v: Venue, post: Post, master: boolean) {
  const { w } = c, k = POST[post].skill, b = v.book!, taught = (b.teach?.[post] ?? 0) > w.day;
  if (drillDone(p, k)) return;
  const d = ((p.drill ??= {})[k] ??= { x: 0, n: 0 });
  d.x += quick(p) * (taught ? DRILL.taught : master ? 1.3 : 1);
  if (d.x < drillNeed(p, k)) return;
  d.x = 0; d.n++; p.skills[k]++;
  if (!b.auto) note(w, v, `${nm(p)} is better ${POST[post].label.charAt(0).toLowerCase()}${POST[post].label.slice(1)} than ${p.sex === 'f' ? 'she' : 'he'} was: ${POST[post].word} ${skill(p, k)}.`);
}
/** Whoever could teach the man at this post: the best at it among the player, the man who minds the place, the others there and the player's crew. */
function teacherFor(w: World, v: Venue, post: Post): Person | undefined {
  const b = v.book!, p = P(w, b.posts[post]), pl = me(w), k = POST[post].skill;
  if (!p) return undefined;
  const o = w.outfits[v.owner!], all = [pl, runner(w, v), ...POSTS.map((q) => P(w, b.posts[q])), ...(o ? members(w, o).filter((x) => x.capo === pl.id || isOwn(w, x)) : [])];
  const best = all.filter((x): x is Person => !!x && isAlive(x) && !isInside(w, x) && x.id !== p.id).reduce<Person | undefined>((x, y) => (!x || skill(y, k) > skill(x, k) ? y : x), undefined);
  return best && skill(best, k) >= skill(p, k) + DRILL.better ? best : undefined;
}
/** Why there can be no lessons for this post today, if there can't. */
export function teachBar(w: World, v: Venue, post: Post): string | undefined {
  const b = v.book!, p = P(w, b.posts[post]);
  if (!p) return 'Nobody is there to teach.';
  if ((b.teach?.[post] ?? 0) > w.day) return 'Being taught already.';
  if (drillDone(p, POST[post].skill)) return `As good as ${p.sex === 'f' ? 'she' : 'he'} is going to get.`;
  if (!teacherFor(w, v, post)) return 'You have nobody who is enough better at it to teach it.';
  return b.till + me(w).wealth < sized(w, v, DRILL.cost) ? 'Not enough put by.' : undefined;
}
const WAY_SAID: Record<Way, string> = {
  bookman: 'The figures are done in ink, twice.', goodhost: 'Nobody waits for a drink, and everybody gets asked about his mother.', housekeeper: 'There is a list on the wall of what needs mending, and it is short.',
  tightfist: 'The plaster was bought off a man whose brother had some left over.', quiethouse: 'People go home by the side door, without singing.', slack: 'There is also a bucket under the sink that has been there since the spring.',
};

/** How many places the player can have in hand: three, and more for a good head for money and for a master at it. */
export function handsFor(p: Person): number { const a = skill(p, 'acumen'); return 3 + (a >= 12 ? 1 : 0) + (a >= 16 ? 1 : 0) + (stewardOf(p) >= 3 ? 1 : 0); }
export const handsUsed = (w: World): Venue[] => { const o = me(w)?.outfitId; return w.venues.filter((v) => v.book?.on && !v.book.auto && v.pit === undefined && v.owner === o); };

// ---------------------------------------------------------------- what it all comes to

/** Every post can be filled in every place. What stops him is the wages, and who else he could have used them for. */
export const postRoom = (_v: Venue): number => POSTS.length;
/** The player can put in as many improvements as he can pay for. A man left to it stops when he runs out of ideas, and a better one has more of them. */
const hisRoom = (v: Venue, m: Person): number => v.tier + 1 + stewardOf(m);
export const fits = (v: Venue, k: Fit): boolean => { const f = FITS[k]; return !!f && (!f.after || !!v.book?.fit.includes(f.after)) && (!f.kinds || f.kinds.includes(v.kind)) && (!f.rackets || (!!v.racket && f.rackets.includes(v.racket))) && (!f.asks || (!!v.racket && !!RACKETS[v.racket].uses?.includes(k))) && (!f.sorts || f.sorts.includes(sortOf(v))) && (!f.front || v.front); };
/** Has anybody invented it? */
const made = (w: World, k: Fit): boolean => yearOf(w.day) >= (FITS[k].from ?? 0);
/** How many times it has been done: 0 if it isn't there. */
export const gradeOf = (b: HouseBook | undefined, k: Fit): number => (b?.fit.includes(k) ? b.grade?.[k] ?? 1 : 0);
/** How many improvements crowd the place. The steps of the trade itself do not. */
const built = (b: HouseBook | undefined): number => b?.fit.filter((k) => !FITS[k].step).length ?? 0;
/** What it costs to put one in, or to do it over better if it is there already. */
export function fitCost(w: World, v: Venue, k: Fit): number {
  const n = gradeOf(v.book, k), full = n ? 1 : 1 + FULL_COST * Math.max(0, built(v.book) - FULL_FROM);
  // a counting room for a cheap trade is a table and a lamp: it has to pay for itself out of less
  const ln = lineAt(w, v.id), own = (ln && perk(namesOn(w, ln), 'cheap')) ?? 1; // his own builders, on a line that has them
  const size = own * (FITS[k].step || !v.racket ? 1 : lim(RACKETS[v.racket].income / FIT_FOR, FIT_LEAST, 1));
  return Math.max(10, Math.round((FITS[k].cost * size * (0.5 + v.tier * 0.5) * infl(w) * OVER_COST ** n * full) / 10) * 10);
}
/** The figures on an improvement that has been done `n` times. */
const fitEffect = (k: Fit, n: number): Effect => { const f = FITS[k], g = grown(n); return { take: f.take && (f.take > 0 ? f.take * g : f.take), heat: f.heat && f.heat ** g, wear: f.wear && f.wear ** g, gain: f.grow && f.grow * g }; };
/** What the improvements in a place add to its take, all told, with nothing off for there being a lot of them. */
export const builtInto = (v: Venue, b: HouseBook): number => b.fit.reduce((n, k) => n + (fits(v, k) ? Math.max(0, fitEffect(k, gradeOf(b, k)).take ?? 0) : 0), 0);
const allGrades = (b: HouseBook): number => b.fit.reduce((n, k) => n + (FITS[k].step ? 0 : gradeOf(b, k)), 0);
const termOf = (v: Venue, b: HouseBook): Term | undefined => (v.racket && b.term ? termsFor(v.racket).find((t) => t.key === b.term) : undefined);
const sidesOf = (v: Venue, b: HouseBook): Side[] => (b.sides ?? []).filter((k) => sideFits(v.racket, v.kind, k));
/** Something was done to it. The page keeps the last of them. */
function note(w: World, v: Venue, t: string) { const b = v.book; if (!b) return; (b.log ??= []).push({ d: w.day, t }); if (b.log.length > 16) b.log.shift(); }

/** Is he standing at his post? A man who is locked up, dead, gone or out on a job tonight is not. */
const atPost = (w: World, b: HouseBook, k: Post, out: Set<number>): Person | undefined => { const p = P(w, b.posts[k]); return p && isAlive(p) && !isInside(w, p) && !out.has(p.id) && !(p.away && p.away.until > w.day) ? p : undefined; };
const payOf = (p: Person): number => (p.conn ? CONN_PAY * (p.conn.more ? 1.5 : 1) : POST_PAY);
/** The door man's nerve, for whoever tries to take the place. */
export const doorHelp = (w: World, v: Venue): number => { if (!v.book?.on || v.book.posts.door === undefined) return 0; const p = atPost(w, v.book, 'door', outNow(w)); return p ? 1 + skill(p, 'nerve') / 4 : 0; };
/** Is somebody counting who would notice? */
export const watched = (w: World, v: Venue): boolean => !!v.book && (v.book.fit.includes('counting') || (v.book.on && (v.book.posts.book !== undefined && isAlive(P(w, v.book.posts.book)) || wayOf(runner(w, v)) === 'bookman')));

const NEXT_DOOR = 80;
/** Is it the same neighbourhood, or the next one over? */
export const close = (w: World, a: number, b: number) => a === b || Math.hypot(w.hoods[a].x - w.hoods[b].x, w.hoods[a].y - w.hoods[b].y) <= NEXT_DOOR;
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
interface Around { named?: ReturnType<typeof listLine>; out: Set<number>; links: { v: Venue; line: string }[]; rivals: number; month: number; /** The supply line it is on, for a book and a state that may not be the real ones. */ line?: (b: HouseBook, reg: number) => OnLine | undefined }
/** The other places in the neighbourhood in the same trade that are still in its way. */
export const rivalsOf = (w: World, v: Venue): Venue[] => w.venues.filter((q) => q.id !== v.id && q.hood === v.hood && q.racket === v.racket && q.owner !== undefined && !((q.closedUntil ?? 0) > w.day));
const beaten = (w: World, b: HouseBook | undefined, q: Venue): boolean => (b?.beat?.[q.id] ?? 0) > w.day;
function around(w: World, v: Venue, out = outNow(w)): Around {
  return { out, named: v.book?.on ? listLine(w, v) : undefined, links: v.book?.on ? linksOf(w, v) : [], rivals: v.book?.on ? rivalsOf(w, v).filter((q) => !beaten(w, v.book, q)).length : 0, month: dateOf(w.day).m, line: v.book?.on && lineAt(w, v.id) ? (b, reg) => onLine(w, v, out, { id: v.id, b, reg }) : undefined };
}
function setupOf(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, at: State, a: Around, pace: number): Setup {
  const n = (k: Post) => { const p = atPost(w, b, k, a.out); return p ? skill(p, POST[k].skill) : 0; };
  return { racket: v.racket!, crowd: b.crowd, fit: b.fit, pace: pace > 1 ? 'squeeze' : pace < 1 ? 'quiet' : 'steady', cond: at.cond, reg: at.reg, links: a.links.length, linked: a.links.map((l) => l.v.racket!), book: n('book'), floor: n('floor'), door: n('door'), deal: n('deal'), street: n('street'), sides: sidesOf(v, b).length, grade: b.fit.reduce((x, k) => Math.max(x, gradeOf(b, k)), 0), full: POSTS.filter((k) => atPost(w, b, k, a.out)).length >= 4, level: mgr ? stewardOf(mgr) : 0 };
}
/** The specialities this trade could have. */
const specsFor = (v: Venue): SpecDef[] => SPECS.filter((d) => v.racket && (!d.sort || d.sort === RACKETS[v.racket].sort) && (!d.rackets || d.rackets.includes(v.racket)));
const specOf = (v: Venue, s: Setup): SpecDef | undefined => specsFor(v).filter((d) => d.needs.every((x) => x.ok(s))).sort((a, b) => b.take - a.take)[0];

interface Sum { take: number; heat: number; wear: number; care: number; gain: number; loss: number; upkeep: number; respect: number; lines: HouseLine[] }
interface State { cond: number; reg: number }
/** The whole sum for a place, as it stands or as it would stand. */
/** An outsider does a post at seven tenths of what a man of the crew would: he is told what he needs and no more. */
const told = (x: Person): number => (x.conn ? TOLD : 1);
export function houseCalc(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, at: State = b, a: Around = around(w, v), pace: { take: number } = paceOfPlace(v)): Sum {
  const out = a.out;
  const words = WORDS[sortOf(v)], lines: HouseLine[] = [];
  let take = 1, heat = 1;
  const mul = (label: string, f: number, tip: string) => { take *= f; if (Math.abs(f - 1) >= 0.005) lines.push({ label, pct: Math.round((f - 1) * 100), tip }); };
  mul('Condition', 0.75 + at.cond / 200, 'An ordinary place is at 50. Every 10 points are worth 5% of the take, up or down.');
  mul(words.regulars, 0.8 + at.reg / 200, 'An ordinary place is at 40. Every 10 points are worth 5% of the take, up or down.');
  const on = b.on;
  const level = on && mgr ? stewardOf(mgr) : 0, way = on ? wayOf(mgr) : undefined;
  let wear = 3, care = 3, gain = 1 + (at.cond - 50) / 25, loss = 1, respect = 0, extra = 0;
  // the ones with names, where the trade lives off people like that
  const { named } = a; if (on && named) mul(named.label, named.factor, named.tip);
  if (on) {
    if (b.crowd === 'block') { mul(words.crowd.block, 0.94, CROWD.block.hint); heat *= 0.67; gain += 0.6; respect += 0.25; }
    if (b.crowd === 'sport') { mul(words.crowd.sport, v.racket && RACKETS[v.racket].sporting ? 1.15 : 1.06, CROWD.sport.hint); heat *= 1.25; wear *= 1.2; }
    if (b.crowd === 'quality') { mul(words.crowd.quality, lim(0.72 + (w.hoods[v.hood].wealth - 1) * 0.09 + (at.cond >= 65 ? 0.18 : 0), 0.7, 1.26), CROWD.quality.hint); gain -= 0.4; }
    if (level) { extra += 0.03 * level; lines.push({ label: mgr!.id === w.player.charId ? 'You know how to run it' : `${first(mgr!)} knows how to run it`, pct: 3 * level, tip: '3% for each step from green to master.' }); }
    if (way === 'bookman') { extra += 0.05; lines.push({ label: 'A careful bookkeeper', pct: 5, tip: 'His way with a house. Nothing is kept back, either.' }); }
    const bk = atPost(w, b, 'book', out), fl = atPost(w, b, 'floor', out), dr = atPost(w, b, 'door', out);
    if (bk) { const n = (0.03 + lim((skill(bk, 'acumen') - 4) * 0.01, 0, 0.12)) * told(bk); extra += n; lines.push({ label: `${first(bk)} on the book`, pct: Math.round(n * 100), tip: POST.book.hint }); }
    if (fl) gain += (skill(fl, 'presence') / 7) * told(fl);
    if (dr) { const n = skill(dr, 'nerve') * told(dr); heat *= 1 - Math.min(0.3, n * 0.02); wear *= 1 - Math.min(0.2, n * 0.012); }
    gain += level * 0.25;
    if (way === 'goodhost') gain *= 1.5;
    if (way === 'tightfist') gain *= 0.85;
    if (way === 'quiethouse') heat *= 0.75;
    wear *= (1 - 0.15 * level) * (way === 'housekeeper' ? 0.6 : way === 'slack' ? 1.3 : 1);
    care += [0, 0, 1.5, 3][b.back];
    const dl = atPost(w, b, 'deal', out), st = atPost(w, b, 'street', out);
    if (dl) { const n = (0.02 + lim((skill(dl, 'cunning') - 4) * 0.007, 0, 0.08)) * told(dl); extra += n; lines.push({ label: `${first(dl)} on the deals`, pct: Math.round(n * 100), tip: POST.deal.hint }); }
    if (st) { const n = skill(st, 'discretion') * told(st); heat *= 1 - Math.min(0.2, n * 0.013); gain += n / 16; }
    const fr = atPost(w, b, 'front', out);
    if (fr) heat *= 1 - Math.min(0.2, skill(fr, 'discretion') * 0.013);
    const add = (e: Effect) => { extra += e.take ?? 0; heat *= e.heat ?? 1; wear *= e.wear ?? 1; gain += e.gain ?? 0; loss += e.loss ?? 0; };
    const term = termOf(v, b), sides = sidesOf(v, b);
    if (term) { add(term); if (term.take) lines.push({ label: term.label, pct: Math.round(term.take * 100), tip: `${term.desc} ${does(term)}` }); }
    for (const x of sides) { add(SIDES[x]); lines.push({ label: SIDES[x].label, pct: Math.round((SIDES[x].take ?? 0) * 100), tip: `On the side. ${SIDES[x].desc} ${does(SIDES[x])}` }); }
    loss += SIDE_CROWD * Math.max(0, sides.length - SIDES_FREE);
  }
  let built = 0, cool = 1;
  for (const k of b.fit) {
    if (!fits(v, k)) continue;
    const g = gradeOf(b, k), e = fitEffect(k, g);
    if (e.take) { built += e.take; lines.push({ label: g > 1 ? `${FITS[k].label}, grade ${g}` : FITS[k].label, pct: Math.round(e.take * 100), tip: `${FITS[k].desc} ${does(e)}` }); }
    cool *= e.heat ?? 1; wear *= e.wear ?? 1; gain += e.gain ?? 0;
  }
  heat *= Math.max(FIT_HEAT_LEAST, cool);
  const worth = fitWorth(built);
  if (built - worth >= 0.005) lines.push({ label: 'A lot under one roof', pct: -Math.round((built - worth) * 100), tip: `Improvements count in full up to ${Math.round(FIT_FULL * 100)}% between them. Past that, each one adds less than the last, though it always adds something.` });
  built = worth;
  if (!on && built > 0) { lines.push({ label: 'Nobody makes the most of it', pct: -Math.round(built * (1 - FIT_IDLE) * 100), tip: 'What is built into the walls is worth half as much in a place that only ticks over.' }); built *= FIT_IDLE; }
  extra += built;
  if (on) for (const l of a.links) { extra += LINK_TAKE; lines.push({ label: `Feeds off ${l.v.name}`, pct: Math.round(LINK_TAKE * 100), tip: `${l.line}.` }); }
  if (b.name && on) { const n = NAMES[b.name]; extra += n.take; heat *= n.heat; if (b.name === 'straight') respect += 0.4; lines.push({ label: `A name ${n.label.charAt(0).toLowerCase()}${n.label.slice(1)}`, pct: Math.round(n.take * 100), tip: n.hint }); }
  if (on && v.racket) {
    const s = specOf(v, setupOf(w, v, b, mgr, at, a, pace.take));
    if (s) { extra += s.take; heat *= s.heat ?? 1; lines.push({ label: s.label, pct: Math.round(s.take * 100), tip: s.desc }); }
    if (a.rivals) { const n = Math.min(RIVAL_MOST, a.rivals * RIVAL_TRADE); extra -= n; lines.push({ label: a.rivals === 1 ? 'Another in the same trade nearby' : 'Others in the same trade nearby', pct: -Math.round(n * 100), tip: 'Each place in this neighbourhood that runs the same trade costs 5%, whoever owns it, up to 15%.' }); }
  }
  const sl = on && !b.auto ? a.line?.(b, at.reg) : undefined, usual = take * (1 + extra);
  if (sl) { heat *= sl.heat; lines.push({ label: sl.name, pct: Math.round(sl.share * 100), tip: 'The supply line that it is on. What the line makes is shared out evenly between the places on it, in dollars, so on a cheap trade it looks like a great deal, and on a dear one it looks like less.' }); }
  take *= 1 + extra + (sl?.share ?? 0);
  if (sl?.cover) { take *= 1 + sl.cover.n; lines.push({ label: `Looked after by ${sl.cover.name}`, pct: Math.round(sl.cover.n * 100), tip: `${sl.cover.by > 2 ? 'Three times' : 'Twice'} what is built into the place that looks after this line. It comes on top of everything else here, whatever that is.` }); }
  const over = take / Math.max(0.01, usual);
  if (on && b.auto && take > 1) { const was = take; take = 1 + (take - 1) * HIS_WAY[level]; lines.push({ label: mgr ? `${first(mgr)} runs it, not you` : 'Nobody runs it', pct: Math.round((take / was - 1) * 100), tip: 'A man gets between 35% and 65% of the extra out of a place, going by how good he is at running one. You would get all of it.' }); }
  const t = on && v.racket ? RACKETS[v.racket].season : undefined;
  if (t && t.up.includes(a.month)) mul('A good time of year', 1 + t.n, t.line);
  else if (t && t.down.includes(a.month)) mul('A slow time of year', 1 - t.n, t.line);
  if (pace.take > 1) { wear *= 1.8; loss += 3.5; } else if (pace.take < 1) { wear *= 0.6; gain += 0.8; }
  // money attracts notice: half of whatever it makes above the ordinary comes back as heat
  heat *= 1 + Math.max(0, take / over - 1) * 0.5;   // a line has its own heat, which is in it already
  return { take, heat, wear, care, gain: Math.max(0, gain), loss, upkeep: 0.05 * (1 + FULL_KEEP * Math.max(0, allGrades(b) - FULL_FROM)) * (way === 'tightfist' ? 0.5 : 1), respect, lines };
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

/** What it is saving for, if it is still something it could have. */
const goalOf = (w: World, v: Venue): Fit | 'grow' | undefined => { const g = v.book?.goal; return !g ? undefined : g === 'grow' ? (v.tier < 3 ? g : undefined) : fits(v, g) ? g : undefined; };
const goalCost = (w: World, v: Venue, g: Fit | 'grow'): number => (g === 'grow' ? growCost(w, v) : fitCost(w, v, g));
const tillMost = (w: World, v: Venue) => { const g = goalOf(w, v), plain = v.tier < 3 ? growCost(w, v) : Math.round(900 * infl(w)); return g ? Math.max(plain, goalCost(w, v, g)) : plain; };
/** It has put by enough for what it was saving for, and nobody has to be asked. */
function buyGoal(c: Ctx, v: Venue) {
  const { w } = c, b = v.book!, g = goalOf(w, v);
  if (!g) { b.goal = undefined; return; }
  const cost = goalCost(w, v, g);
  if (b.till < cost || (g === 'grow' && growBar(w, v))) return;
  b.goal = undefined;
  let what: string;
  if (g === 'grow') { b.till -= cost; knock(c, v); what = 'It had saved up for next door, and the wall came down on a Monday.'; }
  else { b.till -= cost; what = putIn(c, v, g); }
  const pl = me(w);
  chron(w, { kind: 'notice', text: `${cap(v.name)} paid for it out of its own till, $${cost.toLocaleString('en-US')}. ${what}`, people: [pl.id], houses: [pl.houseId], weight: 1, public: false });
}
/** It goes in, or it is done over. */
function putIn(c: Ctx, v: Venue, k: Fit): string {
  const b = v.book!, n = gradeOf(b, k);
  if (n) (b.grade ??= {})[k] = n + 1; else b.fit.push(k);
  const t = n ? `${FITS[k].label}, done over. It's at grade ${n + 1} now.` : `${FITS[k].label}, put in.`;
  note(c.w, v, t);
  return t;
}
function knock(c: Ctx, v: Venue) { v.tier++; v.turning = c.w.day + GROW.days; v.earned = 0; note(c.w, v, 'Knocked through into next door.'); }

/** Taken off the top before the split: what goes back in, and what the men at the posts are paid. Returns what is left to divide. */
export function houseMonth(c: Ctx, v: Venue, o: Outfit, mgr: Person | undefined, gross: number): number {
  const { w } = c, b = v.book, pit = pitOf(w, v), wage = pit ? Math.round(gross * PIT_PAY) : 0;
  if (pit) { pit.wealth += wage; if (!b?.on) learn(c, pit, 0.7, v.name); }
  if (!b?.on) return gross - wage;
  const out = outNow(w), k = houseCalc(w, v, b, mgr, b, around(w, v, out));
  let left = gross - wage;
  for (const key of POSTS) {
    const p = atPost(w, b, key, out);
    if (!p) continue;
    const n = Math.round(gross * payOf(p));
    p.wealth += n; left -= n;
    learn(c, p, mgr && stewardOf(mgr) >= 3 ? 1 : 0.7, v.name);
    drill(c, p, v, key, !!mgr && stewardOf(mgr) >= 3);
  }
  if (mgr) learn(c, mgr, 1, v.name);
  const sl = lineAt(w, v.id), at = sl ? sl.v.indexOf(v.id) - 1 : -1, by = sl && at >= 0 ? carrier(w, sl, at, out) : undefined;
  if (by) { const n = Math.round(gross * CARRY_PAY); by.wealth += n; left -= n; }
  const put = Math.round(gross * BACK[b.back].share);
  left -= put; b.till += put;
  // a till with more in it than there is anything to buy is a temptation: the rest goes round the table like any other money
  const most = tillMost(w, v);
  if (b.till > most) { left += Math.round(b.till - most); b.till = most; }
  const need = Math.round(gross / k.take * k.upkeep), pays = Math.min(need, Math.round(b.till));
  b.till -= pays;
  settleMonth(b, k, need ? pays / need : 1, regFloor(b));
  if (k.respect) moveSentiment(w, v.hood, o.id, k.respect, 0);
  buyGoal(c, v);
  b.hist.push(gross);
  if (b.hist.length > 24) b.hist.shift();
  b.best = b.cond >= NAME_NEEDS.cond && b.reg >= NAME_NEEDS.reg ? (b.best ?? 0) + 1 : 0;
  return Math.max(0, left);
}

/** Before the money: places that are no longer his to run go back to ticking over, men who have gone leave their posts, and a shut place loses its people. */
export function housesMonthly(c: Ctx) {
  const { w } = c, pl = me(w);
  if (pl && w.player.orders && !w.player.auto) for (const v of w.venues) if (v.racket && !v.book?.on && v.owner === pl.outfitId && v.manager !== undefined && (v.manager !== pl.id || pitOf(w, v)) && mayRun(w, v)) handOver(c, v, w.player.orders);
  for (const v of w.venues) {
    if (v.pit !== undefined) { const p = P(w, v.pit); if (!pl || !isAlive(p) || !p.conn || p.outfitId !== null || v.manager !== pl.id || w.player.auto) { if (p) dropMan(w, v, p); v.pit = undefined; } }
    const b = v.book;
    if (!b) continue;
    if (b.on && (w.player.auto || !pl || !isAlive(pl) || !mayRun(w, v))) letGo(w, b);
    if (!b.on) {
      b.cond += lim(PLAIN.cond - b.cond, -3, 3); b.reg += lim(PLAIN.reg - b.reg, -3, 3);
      if (!b.fit.length && b.cond === PLAIN.cond && b.reg === PLAIN.reg) v.book = undefined;
      continue;
    }
    for (const k of POSTS) {
      const p = P(w, b.posts[k]);
      if (b.posts[k] === undefined) continue;
      if (p?.conn && p.outfitId !== null) p.conn = undefined;       // somebody has taken him into the life
      if (!isAlive(p) || (p.outfitId !== v.owner && !p.conn) || v.manager === p.id || (k === 'front' && !p.conn)) { dropPost(w, b, k); continue; }
      (b.at ??= {})[k] ??= w.day;
    }
    if (!v.racket || (v.closedUntil ?? 0) > w.day || (v.turning ?? 0) > w.day) { b.reg = Math.max(regFloor(b), b.reg - 3); b.cond = Math.max(0, b.cond - 1); b.best = 0; continue; }
    if (b.auto) { if (dateOf(w.day).m % 3 === v.id % 3) hisWay(c, v); continue; }
  }
  supplyMonthly(c);
}
/** What comes up in the places he runs himself. */
export const HOUSE_CALLS = new Caller('the places he runs', {
  offers: (c) => {
    const { w, rng } = c, live = openAndHis(w); if (!live.length) return [];
    const ready = live.find((v) => !v.book!.name && (v.book!.best ?? 0) >= NAME_NEEDS.months && w.day - (v.book!.asked ?? -9999) > YEAR), cool = (w.player.cool ??= {});
    if (ready) return [{ kind: 'house_name', with: { venue: ready.id }, taken: () => { ready.book!.asked = w.day; } }];
    if ((cool.house ?? 0) > w.day || !rng.chance(0.16 + live.length * 0.055)) return [];
    return [{ kind: 'house_matter', with: { venue: rng.pick(live).id }, taken: () => { cool.house = w.day + 110; } }];
  },
});
/** The man who minds it runs it. Once a quarter he looks round: who it is for, how hard, what it can buy, and who could stand where. */
function hisWay(c: Ctx, v: Venue) {
  const { w } = c, b = v.book!, m = runner(w, v);
  if (!b.auto || !isAlive(m)) return;
  b.back = b.auto === 'build' && built(b) < hisRoom(v, m) ? 2 : 1;
  b.crowd = b.auto === 'quiet' ? 'block' : stewardOf(m) < 1 ? 'any' : v.racket && RACKETS[v.racket].sporting ? 'sport' : w.hoods[v.hood].wealth >= 4 && b.cond >= 65 ? 'quality' : b.crowd === 'quality' ? 'any' : b.crowd;
  if (!(w.player.delegate?.street && me(w).rank === 'boss')) {
    if (b.auto === 'quiet') v.pace = 'quiet';
    else if (b.auto === 'earn') v.pace = v.heat > 40 ? undefined : v.pace === 'squeeze' ? (b.reg > 42 && b.cond > 42 ? 'squeeze' : undefined) : b.reg > 62 && b.cond > 58 ? 'squeeze' : undefined;
    else v.pace = v.heat > 50 ? 'quiet' : undefined;
  }
  // people of the neighbourhood, for a wage. A man of the crew who has had enough of it goes back to the crew
  for (const k of POSTS) { const x = P(w, b.posts[k]); if (x && !x.conn && w.day - (b.at?.[k] ?? w.day) > patience(x)) dropPost(w, b, k); }
  const room = Math.min(postRoom(v), 1 + stewardOf(m));
  if (Object.keys(b.posts).length < room) {
    const from = street(w, v);
    for (const k of POSTS) {
      if (b.posts[k] !== undefined || Object.keys(b.posts).length >= room) continue;
      const x = takers(w, v, k, from).find((y) => !y.conn && !y.cutout);
      if (x) { b.posts[k] = x.id; (b.at ??= {})[k] = w.day; takeOn(c, v, x); }
    }
  }
  if (built(b) < hisRoom(v, m)) {
    const f = FIT_KEYS.filter((k) => !FITS[k].step && k !== 'gun' && !b.fit.includes(k) && made(w, k) && fits(v, k) && fitCost(w, v, k) <= b.till).sort((p, q) => (b.auto === 'quiet' ? (FITS[p].heat ?? 1) - (FITS[q].heat ?? 1) : (FITS[q].take ?? 0) - (FITS[p].take ?? 0)) || p.localeCompare(q))[0];
    if (f) { b.till -= fitCost(w, v, f); putIn(c, v, f); }
  }
}
function letGo(w: World, b: HouseBook) { for (const k of POSTS) dropPost(w, b, k); b.on = false; b.posts = {}; b.at = undefined; b.name = undefined; b.best = 0; b.till = 0; b.auto = undefined; b.goal = undefined; b.sides = undefined; b.term = undefined; }
/** It has gone to somebody else. The walls stay, and so does whatever was built into them. */
export function houseLost(w: World, v: Venue) {
  comesOut(w, v.id);
  const p = P(w, v.pit); if (p) dropMan(w, v, p); v.pit = undefined; v.ask = undefined; v.names = undefined;
  const b = v.book;
  if (!b) return;
  letGo(w, b); b.cond *= 0.8; b.reg *= 0.5; b.hist = []; b.log = undefined; b.beat = undefined;
}
/** Another trade, another set of people. */
export function houseTurned(v: Venue) { const b = v.book; v.names = undefined; if (b) { b.reg *= 0.6; b.name = undefined; b.best = 0; b.crowd = 'any'; b.term = undefined; b.sides = undefined; b.beat = undefined; b.goal = undefined; } }

// ---------------------------------------------------------------- the player's hand on it

export type HouseAct = FrontAct | 'name' | 'take' | 'leave' | 'back' | 'crowd' | 'post' | 'fit' | 'strip' | 'orders' | 'grow' | 'goal' | 'term' | 'side' | 'night' | 'rival' | 'teach';
/** It is his to run from now on, on these orders. The posts, the till and whatever is built into it stay as they are. */
function handOver(c: Ctx, v: Venue, k: Orders) {
  v.book = v.book ? { ...v.book, on: true } : blank(c.w);
  comesOut(c.w, v.id); v.book.auto = k; v.book.name = undefined; v.book.best = 0; v.book.goal = undefined;
  hisWay(c, v);
}
/** The same word to every man who minds a place for him and has not had one: they run their own. `undefined` calls it off. */
export function ordersAll(c: Ctx, k?: string): string {
  const { w } = c, pl = me(w);
  if (!pl || !isAlive(pl) || isInside(w, pl)) return 'Not possible.';
  if (pl.rank === 'boss' && w.player.delegate?.street) return 'Your underboss sees to the street.';
  if (!k || !(k in ORDERS)) {
    w.player.orders = undefined;
    for (const v of w.venues) if (v.book?.auto && v.owner === pl.outfitId) { v.pace = undefined; letGo(w, v.book); }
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
export function postBar(w: World, v: Venue, x: Person, k?: Post): string | undefined {
  if (isAlive(x) && x.outfitId === null) return hireBar(w, v, x, k);
  if (k === 'front') return 'The licence needs a clean name, from outside the outfit.';
  const pl = me(w), top = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere';
  if (!isAlive(x) || x.outfitId !== v.owner || x.id === pl.id || (x.rank !== 'associate' && x.rank !== 'soldier')) return 'He is not a man you could put there.';
  if (isInside(w, x)) return `${He(x)} is locked up.`;
  if (!(top || x.capo === pl.id || isOwn(w, x) || (w.player.guys ?? []).includes(x.id))) return `${He(x)} does not answer to you.`;
  if (w.venues.some((q) => q.manager === x.id)) return `${He(x)} has a place of his own to mind.`.replace('his own', x.sex === 'f' ? 'her own' : 'his own');
  if (carries(w, x.id)) return `${He(x)} takes things across for you, on a supply line.`;
  if (w.venues.some((q) => q.id !== v.id && q.book?.on && !q.book.auto && Object.values(q.book.posts).includes(x.id))) return `${He(x)} stands at a post somewhere else.`;
  return undefined;
}
/** It ticks over by itself from now on. What it had put by goes to the house. */
export function letTick(w: World, v: Venue): number { const b = v.book, o = w.outfits[v.owner!]; if (!b) return 0; const till = Math.round(b.till); if (o) o.cash += till; comesOut(w, v.id); letGo(w, b); return till; }
/** Takes a place in hand because of what it is joined to: whoever joined it has paid for that already. */
export function takeUp(c: Ctx, v: Venue) {
  if (v.book?.on && !v.book.auto) return;
  v.book = v.book ? { ...v.book, on: true, auto: undefined, since: c.w.day, ...(v.book.on ? {} : { back: 1, crowd: 'any' as Crowd }) } : blank(c.w);
  peopleOf(c.w, v)?.begin(c);
}
takeUp.blank = (w: World): HouseBook => blank(w);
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
    const run = runner(w, v);
    if (!run || run.id === pl.id) return 'You mind it yourself. There is nobody to leave it to.';
    if (v.book?.auto === key) return '';
    handOver(c, v, key as Orders);
    return say(`${nm(run)} runs ${v.name} ${run.sex === 'f' ? 'her' : 'his'} own way now. You said one thing about it: ${ORDERS[key as Orders].label.toLowerCase()}.`);
  }
  if (act === 'take') {
    if (v.book?.on && !v.book.auto) return '';
    if (!v.racket) return 'There is no trade there to run yet.';
    const n = handsFor(pl);
    if (attention(w) >= n) return `You have ${n} places in hand, and that is as many as you can keep your eye on. Let one of them tick over first.`;
    if ((w.player.ap ?? 0) < hoursFor('take_over_running')) return noHours(hoursFor('take_over_running'));
    spendHours(w, hoursFor('take_over_running'));
    takeUp(c, v);
    return say(`You went through ${v.name} with a pencil, from the roof to the drains. It's in hand now.`);
  }
  const b = v.book;
  if (!b?.on) return 'It is not in hand.';
  if (b.auto && act !== 'leave') return 'It is his to run. Take it in hand first.';
  switch (act) {
    case 'shop': case 'shopway': case 'shopshut': return frontAct(c, v, act, say, key);
    case 'name': return listAct(c, v, key, say);
    case 'leave': { const till = letTick(w, v); return say(`${cap(v.name)} can look after itself.${till ? ` The $${till.toLocaleString('en-US')} it had put by went to the house.` : ''}`); }
    case 'back': { const n = Number(key); if (!BACK[n]) return 'Not possible.'; b.back = n; return ''; }
    case 'crowd': if (!CROWDS.includes(key as Crowd)) return 'Not possible.'; if (b.crowd !== key) { b.crowd = key as Crowd; b.reg = Math.max(regFloor(b), b.reg - 8); } return '';
    case 'post': {
      const k = key as Post;
      if (!POST[k]) return 'Not possible.';
      if (who === undefined) { dropPost(w, b, k); return ''; }
      const x = P(w, who), no = x ? postBar(w, v, x, k) : 'Not possible.';
      if (no || !x) return no ?? 'Not possible.';
      if (b.posts[k] === x.id) return '';
      const from = POSTS.find((p) => b.posts[p] === x.id), since = from && b.at?.[from], conn = x.conn;
      if (b.posts[k] === undefined && from === undefined && Object.keys(b.posts).length >= postRoom(v)) return `There is only room for ${postRoom(v)} men besides the one who minds it.`;
      for (const q of w.venues) if (q.book?.auto) for (const p of POSTS) if (q.book.posts[p] === x.id) dropPost(w, q.book, p);
      if (from) dropPost(w, b, from);
      dropPost(w, b, k);
      b.posts[k] = x.id; (b.at ??= {})[k] = since ?? w.day;
      if (x.outfitId === null) { x.conn = conn; takeOn(c, v, x); }
      return '';
    }
    case 'teach': {
      const k = key as Post;
      if (!POST[k]) return 'Not possible.';
      const no = teachBar(w, v, k), p = P(w, b.posts[k]), t = teacherFor(w, v, k);
      if (no || !p || !t) return no ?? 'Not possible.';
      const cost = sized(w, v, DRILL.cost);
      payFrom(c, v, cost, `lessons at ${v.name}`);
      if (t.id !== pl.id) t.wealth += cost;
      (b.teach ??= {})[k] = w.day + DRILL.days;
      return say(`${t.id === pl.id ? 'You are' : `${nm(t)} is`} showing ${nm(p)} how it's done at ${v.name}, for the next four months. The first lesson was how to hang up a coat.`);
    }
    case 'fit': {
      const k = key as Fit;
      if (!FITS[k] || !fits(v, k) || !made(w, k)) return 'Not possible.';
      const cost = fitCost(w, v, k);
      if (b.till + pl.wealth < cost) return `It costs $${cost.toLocaleString('en-US')}, and between the till and your pocket there isn't that much.`;
      const mine = payFrom(c, v, cost, `work done at ${v.name}`), what = putIn(c, v, k);
      if (b.goal === k) b.goal = undefined;
      return say(`${cap(v.name)}: ${what.charAt(0).toLowerCase()}${what.slice(1)} $${cost.toLocaleString('en-US')}${mine ? mine === cost ? ', out of your own pocket' : `, $${mine.toLocaleString('en-US')} of it out of your own pocket` : ', and the place paid for it itself'}.`);
    }
    case 'goal': {
      if (!key || key === b.goal) { b.goal = undefined; return ''; }
      if (key === 'grow' ? v.tier >= 3 : !FITS[key as Fit] || !fits(v, key as Fit) || !made(w, key as Fit)) return 'Not possible.';
      b.goal = key as Fit | 'grow';
      return '';
    }
    case 'term': {
      const t = termsFor(v.racket!).find((x) => x.key === key);
      if (!t) return 'Not possible.';
      if ((b.term ?? 'usual') === t.key) return '';
      b.term = t.key === 'usual' ? undefined : t.key;
      b.reg = Math.max(regFloor(b), b.reg - TERM_COST);
      note(w, v, `${t.label}. That's how it's done now.`);
      return '';
    }
    case 'side': {
      const k = key as Side;
      if (b.sides?.includes(k)) { b.sides = b.sides.filter((x) => x !== k); note(w, v, `${SIDES[k].label}: no more of that.`); return ''; }
      if (!SIDES[k] || !sideFits(v.racket, v.kind, k)) return 'Not possible.';
      (b.sides ??= []).push(k); b.reg = Math.max(regFloor(b), b.reg - SIDE_COST);
      note(w, v, `${SIDES[k].label}, on the side.`);
      return '';
    }
    case 'night': return holdNight(c, v, key as Night);
    case 'rival': { const [how, q] = (key ?? '').split(':'); return dealWith(c, v, how as Against, Number(q)); }
    case 'grow': {
      const no = growBar(w, v);
      if (no) return no;
      payFrom(c, v, growCost(w, v), `knocking through at ${v.name}`);
      knock(c, v); if (b.goal === 'grow') b.goal = undefined;
      return say(`The wall came down on a Monday. ${cap(v.name)} has the shop next door as well now, and it's shut till they find somewhere to put the bricks.`);
    }
    case 'strip': { const k = key as Fit; if (!b.fit.includes(k)) return ''; b.fit = b.fit.filter((x) => x !== k); if (b.grade) delete b.grade[k]; while (Object.keys(b.posts).length > postRoom(v)) dropPost(w, b, POSTS.filter((x) => b.posts[x] !== undefined).pop()!); note(w, v, `${FITS[k].label}, ripped out.`); return say(`${FITS[k].label} came out of ${v.name}. The man who took it away wanted paying for that too.`); }
  }
  return 'Not possible.';
}
/** Custom lost by changing how the trade is worked, and by starting something on the side. */
const TERM_COST = 5, SIDE_COST = 2;
export const sized = (w: World, v: Venue, n: number) => Math.round((n * (0.5 + v.tier * 0.5) * infl(w)) / 10) * 10;
/** The best head for it among the player, the man who minds the place and the men at their posts. */
function bestFor(w: World, v: Venue, k: SkillKey): Person {
  const b = v.book!, out = outNow(w), m = runner(w, v), men = [me(w), ...POSTS.map((x) => atPost(w, b, x, out))];
  if (m && isAlive(m) && !isInside(w, m) && !out.has(m.id)) men.push(m);
  return men.filter((x): x is Person => !!x).reduce((x, y) => (skill(y, k) > skill(x, k) ? y : x));
}
const nightOdds = (w: World, v: Venue, k: Night) => lim(0.35 + skill(bestFor(w, v, NIGHTS[k].skill), NIGHTS[k].skill) * 0.03 + (v.book!.reg - 40) * 0.002, 0.15, 0.92);
const rivalOdds = (w: World, how: Against) => (how === 'split' ? 1 : lim(0.2 + skill(me(w), AGAINST[how].skill) * 0.035, 0.15, 0.85));
/** Something is put on for one night. It goes by the best man there for it, and by how many people already come. */
function holdNight(c: Ctx, v: Venue, k: Night): string {
  const { w } = c, b = v.book!, d = NIGHTS[k], h = hoursFor('house_night');
  if (!d || !nightFits(v.racket, k)) return 'Not possible.';
  if ((v.closedUntil ?? 0) > w.day || (v.turning ?? 0) > w.day) return 'It is shut.';
  if ((b.night ?? 0) > w.day) return 'They are still sweeping up after the last one.';
  const cost = sized(w, v, d.cost);
  if (b.till + me(w).wealth < cost) return 'Neither the till nor your pocket has it.';
  if ((w.player.ap ?? 0) < h) return noHours(h);
  const ok = c.rng.chance(nightOdds(w, v, k)), x = ok ? d.good : d.bad;
  spendHours(w, h);
  if (cost) payFrom(c, v, cost, `${d.label.toLowerCase()} at ${v.name}`);
  b.night = w.day + NIGHT_REST;
  const till = x.till ? sized(w, v, x.till) : 0;
  b.till += till;
  b.reg = Math.max(regFloor(b), lim(b.reg + (x.reg ?? 0), 0, 100)); b.cond = lim(b.cond + (x.cond ?? 0), 0, 100);
  v.heat = lim(v.heat * (x.heatBy ?? 1) + (x.heat ?? 0), 0, 100);
  if (x.love) moveSentiment(w, v.hood, v.owner!, x.love, 0);
  if (x.teach) for (const p of new Set([P(w, v.manager), ...POSTS.map((q) => P(w, b.posts[q]))])) if (p && isAlive(p)) learn(c, p, x.teach, v.name);
  const came = afterText(w, v, x);
  note(w, v, `${d.label}. ${ok ? 'It went well.' : 'It could have gone better.'}`);
  const text = `${x.say}${came ? ` ${came}` : ''}`;
  chron(w, { kind: 'action', text: `${d.label} at ${v.name}. ${text}`, people: [me(w).id], houses: [me(w).houseId], weight: 1, public: false });
  return text;
}
/** What a night left behind it, in figures. */
function afterText(w: World, v: Venue, x: After): string {
  const s: string[] = [], n = (k: number | undefined, what: string) => { if (k) s.push(`${what} ${k > 0 ? 'up' : 'down'} ${Math.abs(k)}`); };
  if (x.till) s.push(`$${sized(w, v, x.till).toLocaleString('en-US')} into the till`);
  n(x.reg, 'custom'); n(x.cond, 'condition');
  if (x.heatBy) s.push(`the heat on the place cut by ${Math.round((1 - x.heatBy) * 100)}%`);
  if (x.heat) s.push(`${x.heat} more heat on the place`);
  if (x.love) s.push('the street thinks better of you');
  if (x.teach) s.push(x.teach > 1 ? `${x.teach} months\' worth of learning for everybody there` : 'a month\'s worth of learning for everybody there');
  return s.length ? `${cap(s.join(', '))}.` : '';
}
/** Somebody in the same trade, in the same neighbourhood, is dealt with. */
function dealWith(c: Ctx, v: Venue, how: Against, id: number): string {
  const { w } = c, b = v.book!, d = AGAINST[how], q = rivalsOf(w, v).find((x) => x.id === id), h = hoursFor('house_rival');
  if (!d || !q || beaten(w, b, q) || !!d.own !== (q.owner === v.owner)) return 'Not possible.';
  if ((b.tried ?? 0) > w.day) return 'Let it lie for a while first.';
  const cost = sized(w, v, d.cost);
  if (b.till + me(w).wealth < cost) return 'Neither the till nor your pocket has it.';
  if ((w.player.ap ?? 0) < h) return noHours(h);
  const ok = c.rng.chance(rivalOdds(w, how));
  spendHours(w, h);
  if (cost) payFrom(c, v, cost, `the competition near ${v.name}`);
  b.tried = w.day + TRY_REST;
  if (ok) {
    (b.beat ??= {})[q.id] = w.day + BEAT_DAYS;
    if (!d.own) b.reg = lim(b.reg + 6, 0, 100);
    if (how === 'word') moveSentiment(w, v.hood, v.owner!, 0, 2);
  } else if (how === 'word') { v.heat = lim(v.heat + 12, 0, 100); moveSentiment(w, v.hood, v.owner!, -3, 0); }
  else b.reg = Math.max(regFloor(b), b.reg - 3);
  const text = ok ? `${d.good} ${cap(q.name)} is out of your way for two years.${d.own ? '' : ' Custom up 6.'}` : `${d.bad}${how === 'word' ? '' : ' Custom down 3.'}`;
  note(w, v, ok ? `${cap(q.name)} is no trouble any more.` : `${cap(q.name)} is still there.`);
  chron(w, { kind: 'action', text, people: [me(w).id], houses: [me(w).houseId], weight: 1, public: false });
  return text;
}
export const growCost = (w: World, v: Venue): number => Math.round((GROW.cost * v.tier * infl(w)) / 50) * 50;
/** Why it can't be made bigger, if it can't. */
function growBar(w: World, v: Venue): string | undefined {
  const b = v.book!;
  if (v.tier >= 3) return 'It is as big as it can get.';
  if (b.cond < GROW.cond || b.reg < GROW.reg) return `It has to be worth it first: condition at ${GROW.cond}, and ${WORDS[sortOf(v)].regulars.toLowerCase()} at ${GROW.reg}.`;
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

const planned = (b: HouseBook, plan: HousePlan): HouseBook => {
  const x: HouseBook = { ...b, on: true, back: plan.back ?? b.back, crowd: plan.crowd ?? b.crowd, posts: { ...b.posts, ...(plan.posts ?? {}) } };
  if (plan.term !== undefined) x.term = plan.term;
  if (plan.side) x.sides = b.sides?.includes(plan.side) ? b.sides.filter((k) => k !== plan.side) : [...(b.sides ?? []), plan.side];
  if (plan.fit) { const k = plan.fit, n = gradeOf(b, k); if (n) x.grade = { ...b.grade, [k]: n + 1 }; else x.fit = [...b.fit, k]; }
  return x;
};
/** Two years of it, month by month, with nothing else changing. `take` is the first year, before anybody is paid; `net` is what is left to
 *  divide in an ordinary month of the second, when everything has settled. */
function forecast(w: World, v: Venue, b: HouseBook, mgr: Person | undefined, base: number, a: Around, pace: { take: number } = paceOfPlace(v)): { take: number[]; net: number; cond: number; reg: number } {
  const s: State = { cond: b.cond, reg: b.reg }, take: number[] = [], run = pace.take / paceOfPlace(v).take;
  const pit = pitOf(w, v) ? PIT_PAY : 0;
  let till = b.till, net = 0, cond = 0, reg = 0;
  const wages = POSTS.reduce((n, k) => { const p = atPost(w, b, k, a.out); return n + (p ? payOf(p) : 0); }, 0);
  for (let i = 0; i < 24; i++) {
    const k = houseCalc(w, v, b, mgr, s, { ...a, month: (a.month + 1 + i) % 12 }, pace), g = base * run * k.take, need = base * run * k.upkeep;
    till += g * BACK[b.back].share;
    const pays = Math.min(till, need); till -= pays;
    if (i >= 12) net += g * (1 - BACK[b.back].share - wages - pit) / 12;
    settleMonth(s, k, need ? pays / need : 1, regFloor(b));
    if (i < 12) take.push(Math.round(g));
    if (i === 11) { cond = Math.round(s.cond); reg = Math.round(s.reg); }
  }
  return { take, net, cond, reg };
}

/** How he is coming on at a post, for the page. */
function schooling(w: World, v: Venue, post: Post, p: Person) {
  const k = POST[post].skill, t = v.book ? teacherFor(w, v, post) : undefined, until = v.book?.teach?.[post] ?? 0;
  return { gained: p.drill?.[k]?.n ?? 0, most: DRILL.most, next: drillDone(p, k) ? undefined : Math.min(99, Math.round(((p.drill?.[k]?.x ?? 0) / drillNeed(p, k)) * 100)),
    lessons: until > w.day ? weeks(until - w.day) : undefined, teacher: t ? `${t.id === me(w).id ? 'You' : nm(t)} (${POST[post].word} ${skill(t, k)})` : undefined, cost: sized(w, v, DRILL.cost), off: v.book ? teachBar(w, v, post) : 'It is not in hand.' };
}
const SKILL_WORD: Record<SkillKey, string> = { nerve: 'nerve', cunning: 'cunning', acumen: 'head for money', presence: 'presence', discretion: 'discretion' };
const weeks = (days: number) => { const n = Math.max(1, Math.round(days / 7)); return n === 1 ? 'a week' : `${n} weeks`; };
export function inHandView(w: World, id: number): InHandView | undefined {
  const v = w.venues.find((x) => x.id === id), pl = me(w);
  if (!v || !pl || !mayRun(w, v) || !v.racket) return undefined;
  const mgr = runner(w, v), words = WORDS[sortOf(v)], { season } = RACKETS[v.racket], on = !!v.book?.on, b = v.book ? { ...v.book } : { ...blank(w), on: false };
  const usual = usualGross(w, v), base = usual / houseFactors(w, v, mgr).take;
  const out = outNow(w), live: HouseBook = { ...b, on: true, auto: undefined }, pace = paceOfPlace(v);
  // a place that ticks over is shown as it would be the day it was taken in hand
  const a = around(w, { ...v, book: live }, out), k = houseCalc(w, v, b, mgr, b, a);
  const now = forecast(w, v, live, mgr, base, a);
  // a place that looks after its line is worth building up for what it does to the others
  const ln = on ? lineAt(w, v.id) : undefined, others = (x: HouseBook) => (ln && RACKETS[v.racket!].covers ? coverWorth(w, ln, (q) => usualGross(w, q), { id: v.id, b: x, reg: x.reg }) : 0), rest = others(live);
  const worth = (plan: HousePlan) => near10(forecast(w, v, planned(live, plan), mgr, base, a).net - now.net + (plan.fit ? others(planned(live, plan)) - rest : 0));
  const set = setupOf(w, v, live, mgr, live, a, pace.take), best = specOf(v, set);
  const his = mgr && mgr.id !== pl.id;
  const mineNow = on && !b.auto;
  const free = mineNow ? members(w, w.outfits[v.owner!]).filter((x) => !postBar(w, v, x)) : [];
  const near = mineNow ? street(w, v) : [];
  const hired = (key: Post) => (mineNow ? takers(w, v, key, [...near, ...POSTS.flatMap((q) => { const p = P(w, b.posts[q]); return p?.conn && q !== key ? [p] : []; })]).slice(0, 5) : []);
  const men = (key: Post) => key === 'front' ? [] : free.filter((x) => b.posts[key] !== x.id).sort((x, y) => skill(y, POST[key].skill) - skill(x, POST[key].skill) || x.id - y.id).slice(0, 6);
  const held = POSTS.filter((q) => b.posts[q] !== undefined).length;
  const level = mgr ? stewardOf(mgr) : 0, way = wayOf(mgr);
  const purse = b.till + pl.wealth;
  const could = LINKS.filter((l) => l.a === v.racket || l.b === v.racket).map((l) => (l.a === v.racket ? l.b : l.a));
  return {
    id: v.id, name: v.name, hood: w.hoods[v.hood].name, racket: RACKETS[v.racket].label, told: toldOf(w, v.racket), tier: v.tier, on, locked: whyNot(w, v),
    shut: (v.closedUntil ?? 0) > w.day ? `It is padlocked, for about ${weeks(v.closedUntil! - w.day)}. The sums are for when it opens.` : (v.turning ?? 0) > w.day ? `Nothing comes in for about ${weeks(v.turning! - w.day)}, while the work is done. The sums are for after that.` : undefined,
    hands: { used: attention(w), max: handsFor(pl) },
    base: near10(base), take: near10(usual), pct: Math.round(k.take * 100), heat: Math.round(k.heat * pace.heat * frontShows(w, v) * 100), front: frontView(w, v), names: listView(w, v, base), nameRefs: Object.fromEntries((peopleOf(w, v)?.shown() ?? []).map((p) => [p.id, ref(w, p)])), frontKeeper: v.shop?.who !== undefined && P(w, v.shop.who) ? ref(w, P(w, v.shop.who)!) : undefined, lines: k.lines, pace: v.pace ?? 'steady',
    cond: Math.round(b.cond), reg: Math.round(b.reg), regLabel: words.regulars, till: Math.round(b.till), upkeep: near10(base * k.upkeep),
    trend: { cond: now.cond, reg: now.reg }, year: now.take, net: near10(now.net), past: b.hist.slice(),
    mgr: mgr ? { ref: ref(w, mgr), you: mgr.id === pl.id, pit: mgr.id === v.pit, level, word: STEWARD_LEVELS[level].word, next: level < 3 ? STEWARD_LEVELS[level + 1].at : undefined, xp: Math.floor(houseXp(mgr)), way } : undefined,
    back: BACK.map((x, i) => ({ key: i, label: x.label, hint: x.hint, on: b.back === i, d: i === b.back ? 0 : worth({ back: i }) })),
    crowd: CROWDS.map((x) => ({ key: x, label: words.crowd[x], hint: CROWD[x].hint, on: b.crowd === x, d: x === b.crowd ? 0 : worth({ crowd: x }) })),
    posts: POSTS.map((x) => { const p = P(w, b.posts[x]); return { key: x, label: POST[x].label, hint: POST[x].hint, word: POST[x].word, who: p ? { ref: ref(w, p), n: skill(p, POST[x].skill), out: !atPost(w, b, x, out), conn: !!p.conn, long: stoodLong(w, p), ...schooling(w, v, x, p) } : undefined, open: mineNow && (!!p || held < postRoom(v)), men: [...men(x), ...hired(x)].map((y) => ({ ref: ref(w, y), n: skill(y, POST[x].skill), conn: y.outfitId === null ? (y.cutout && !y.cutout.done ? 'your deniable' : jobOf(y)) : undefined, d: p ? undefined : worth({ posts: { [x]: y.id } }) })) }; }),
    postRoom: postRoom(v), refused: refusers(w, v, near).map((x) => ({ ref: ref(w, x.p), why: x.why })),
    groups: (Object.keys(FIT_GROUPS) as FitGroup[]).map((g) => ({ key: g, label: FIT_GROUPS[g].label, hint: FIT_GROUPS[g].hint })),
    fits: FIT_KEYS.filter((x) => b.fit.includes(x) || (fits(v, x) && made(w, x))).map((x) => {
      const cost = fitCost(w, v, x), n = gradeOf(b, x), idle = n > 0 && !fits(v, x), f = FITS[x], better = !!(f.heat || f.wear || f.grow || (f.take ?? 0) > 0);
      const also = f.also ? ` ${f.also}` : '', next = better ? does(fitEffect(x, n + 1)) : '';
      return { key: x, group: f.group, label: f.label, cost, grade: n, idle, d: idle || (n > 0 && !better) ? 0 : worth({ fit: x }), goal: b.goal === x, over: n > 0 && !idle && better,
        desc: `${f.desc} ${n ? does(fitEffect(x, n)) : does(fitEffect(x, 1))}${also}`.replace(/ +/g, ' ').trim(), next: n && better && !idle ? next : undefined, off: purse < cost ? 'Not enough put by' : undefined };
    }),
    crowded: Math.round(FULL_COST * 100 * Math.max(0, built(b) - FULL_FROM)), grades: allGrades(b),
    goal: ((g) => (g ? { key: g, label: g === 'grow' ? 'next door' : `${FITS[g].label.charAt(0).toLowerCase()}${FITS[g].label.slice(1)}${gradeOf(b, g) ? `, grade ${gradeOf(b, g) + 1}` : ''}`, cost: goalCost(w, v, g) } : undefined))(b.on ? goalOf(w, v) : undefined),
    tillMost: tillMost(w, v),
    terms: termsFor(v.racket).map((t) => { const isOn = (b.term ?? 'usual') === t.key; return { key: t.key, label: t.label, hint: `${t.desc}${does(t) ? ` ${does(t)}` : ' Nothing gained and nothing lost.'}`, on: isOn, d: isOn ? 0 : worth({ term: t.key }) }; }),
    sides: SIDE_KEYS.filter((x) => sideFits(v.racket, v.kind, x)).map((x) => ({ key: x, label: SIDES[x].label, hint: `${SIDES[x].desc} ${does(SIDES[x])}`, on: !!b.sides?.includes(x), d: worth({ side: x }) })),
    nights: mineNow ? NIGHT_KEYS.filter((x) => nightFits(v.racket, x)).map((x) => {
      const d = NIGHTS[x], who = bestFor(w, v, d.skill), cost = sized(w, v, d.cost);
      return { key: x, label: d.label, desc: d.desc, cost, odds: Math.round(nightOdds(w, v, x) * 100), by: `${who.id === pl.id ? 'your own' : `${first(who)}'s`} ${SKILL_WORD[d.skill]}, ${skill(who, d.skill)}`, good: afterText(w, v, d.good), bad: afterText(w, v, d.bad) || 'Nothing.', off: purse < cost ? 'Not enough put by' : undefined };
    }) : [],
    rest: (b.night ?? 0) > w.day ? weeks(b.night! - w.day) : undefined, tried: (b.tried ?? 0) > w.day ? weeks(b.tried! - w.day) : undefined,
    against: mineNow ? rivalsOf(w, v).map((q) => {
      const own = q.owner === v.owner, done = beaten(w, b, q);
      return { id: q.id, name: q.name, who: own ? 'your own people' : w.outfits[q.owner!].name, done: done ? weeks(b.beat![q.id] - w.day) : undefined,
        ways: done ? [] : (Object.keys(AGAINST) as Against[]).filter((x) => !!AGAINST[x].own === own).map((x) => { const cost = sized(w, v, AGAINST[x].cost); return { key: `${x}:${q.id}`, label: AGAINST[x].label, desc: AGAINST[x].desc, cost, odds: Math.round(rivalOdds(w, x) * 100), off: purse < cost ? 'Not enough put by' : undefined }; }) };
    }) : [],
    log: (b.log ?? []).slice(-8).reverse().map((x) => ({ date: fmtMonth(x.d), t: x.t })),
    links: a.links.map((l) => ({ id: l.v.id, name: l.v.name, hood: w.hoods[l.v.hood].name, line: l.line })),
    could: [...new Set(could)].filter((x) => !a.links.some((l) => l.v.racket === x)).map((x) => ({ label: RACKETS[x].label, line: LINKS.find((l) => (l.a === x && l.b === v.racket) || (l.b === x && l.a === v.racket))!.line })),
    auto: b.auto, orders: his ? (Object.keys(ORDERS) as Orders[]).map((x) => ({ key: x, label: ORDERS[x].label, hint: ORDERS[x].hint, on: b.auto === x })) : [],
    specs: specsFor(v).map((d) => ({ key: d.key, label: d.label, desc: d.desc, on: mineNow && d === best, needs: d.needs.map((x) => ({ label: x.label, ok: x.ok(set) })) })).sort((x, y) => Number(y.on) - Number(x.on) || y.needs.filter((n) => n.ok).length / y.needs.length - x.needs.filter((n) => n.ok).length / x.needs.length),
    rivals: a.rivals, time: season ? { up: season.up, down: season.down, n: Math.round(season.n * 100), line: season.line } : undefined, month: a.month,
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
    const b = v.book, m = runner(w, v);
    const want: string[] = [];
    if (b?.on && !b.auto) {
      if (b.best === NAME_NEEDS.months - 1) want.push('people are starting to talk');
      if (Object.keys(b.posts).length < postRoom(v)) want.push('a post is empty');
      if (POSTS.some((k) => { const p = P(w, b.posts[k]); return p && stoodLong(w, p); })) want.push('a man at a post wants a place of his own');
      if (!b.goal && FIT_KEYS.some((k) => !b.fit.includes(k) && made(w, k) && fits(v, k) && fitCost(w, v, k) <= b.till)) want.push('it can pay for something new');
      if (b.cond < 35) want.push('it is falling to bits');
      if (b.cond > 80 && b.reg > 75 && v.pace !== 'squeeze') want.push('it would stand a squeeze');
      if (v.heat > 45) want.push('it is hot');
    }
    return { id: v.id, name: v.name, hood: w.hoods[v.hood].name, hoodId: v.hood, racket: RACKETS[v.racket!].label, told: toldOf(w, v.racket!), on: !!b?.on && !b.auto, auto: b?.auto ? ORDERS[b.auto].label : undefined, spec: b?.on && !b.auto ? specOf(v, setupOf(w, v, b, m, b, around(w, v, out), paceOfPlace(v).take))?.label : undefined, take: near10(usualGross(w, v)), cond: Math.round(b?.cond ?? PLAIN.cond), reg: Math.round(b?.reg ?? PLAIN.reg), links: linksOf(w, v).length, mgr: m ? ref(w, m) : undefined, known: b?.name ? NAMES[b.name].label : undefined, want };
  }).sort((a, b) => Number(b.on) - Number(a.on) || b.take - a.take || a.id - b.id);
  return { rows: rows.slice(0, 14), more: Math.max(0, rows.length - 14), hands: { used: attention(w), max: handsFor(pl) }, orders: (Object.keys(ORDERS) as Orders[]).map((x) => ({ key: x, label: ORDERS[x].label, hint: ORDERS[x].hint, on: w.player.orders === x })), theirs: all.filter((v) => v.manager !== undefined && v.manager !== pl.id).length };
}

/** What a man would tell you about a racket: what it is, who looks after it, who comes for it, and the union it needs. */
export function toldOf(w: World, k: RacketKind): string {
  const r: Racket = RACKETS[k], unions = UNIONS.filter((u) => r.unions?.includes(u.key) && (u.opens ?? 0) <= yearOf(w.day)).map((u) => u.name);
  return [r.blurb, ...r.is.map((l) => LABELS[l]), unions.length ? `${unions.length > 1 ? 'The unions with a say in it are' : 'The union with a say in it is'} the ${unions.join(', and the ')}.` : ''].filter(Boolean).join(' ');
}
