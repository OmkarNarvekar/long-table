// Connected guys: people of the neighbourhood who stand at a post in one of the player's places for a wage. They are with him, and
// everybody knows it, so what is done to them is done to him. They are not in the outfit: `outfitId` stays null and the rank stays
// 'none', which is what keeps them off the chart and out of every count of men. `Person.conn` says where one stands, and the place's
// own book (`HouseBook.posts`) is the truth of it. Who says yes is worked out from what he needs and what sort of man he is, the
// trade, and the work; it uses no random numbers, so the page and the hiring always agree. The letters are in connletters.ts.
import { yearOf, YEAR } from './calendar';
import { POST, POSTS, type Post } from './data/houses';
import { ROLES } from './data/places';
import { RACKETS } from './data/rackets';
import { eligibleCutout } from './deniables';
import { sentiment } from './street';
import { He, he, his } from './text';
import type { HouseBook, Person, RacketKind, Venue, World } from './types';
import { age, ensureIndex, has, hatred, isAlive, isInside, loyalty, P, skill, type Ctx } from './world';

const me = (w: World): Person => w.people[w.player.charId];
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Set at startup by connletters.ts: the month at the posts, and the morning after a raid. */
export const connHooks: { monthly?: (c: Ctx, live: Venue[]) => void; raided?: (c: Ctx, v: Venue) => void } = {};

/** The connected guys at one place, and the post each has. */
export type Stand = Post | 'pit';
export const connAt = (w: World, v: Venue): { p: Person; k: Stand }[] => {
  const out: { p: Person; k: Stand }[] = [], pit = P(w, v.pit);
  if (pit?.conn && isAlive(pit)) out.push({ p: pit, k: 'pit' });
  if (v.book?.on) for (const k of POSTS) { const p = P(w, v.book.posts[k]); if (p?.conn && isAlive(p)) out.push({ p, k }); }
  return out;
};
/** The pit boss, if there is one and he is there. The place is still the player's to mind; this man does the minding. */
export const pitOf = (w: World, v: Venue): Person | undefined => {
  if (v.pit === undefined || v.manager !== w.player.charId) return undefined;
  const p = P(w, v.pit);
  return p?.conn && isAlive(p) && !isInside(w, p) && !(p.away && p.away.until > w.day) ? p : undefined;
};
/** Whoever really runs it from day to day. */
export const runner = (w: World, v: Venue): Person | undefined => pitOf(w, v) ?? P(w, v.manager);
/** A pit boss's wage, as a share of the month. */
export const PIT_PAY = 0.08;
/** What a connected guy is worth at a post, against a man of the crew: nobody tells him everything. */
export const TOLD = 0.7;
/** Every one of them at the places of one outfit. */
export const connOf = (w: World, oid: number): Person[] => w.venues.flatMap((v) => (v.owner === oid ? connAt(w, v).map((x) => x.p) : []));

// ---------------------------------------------------------------- who would do it

/** What decent people think of the trade. */
const TRADE: Partial<Record<RacketKind, number>> = {
  narcotics: -3.5, protection: -1.5, loansharking: -1, hijacking: -1, counterfeit: -1.2, chop: -0.6, fraud: -0.4,
  bootlegging: 0.8, numbers: 0.6, bookmaking: 0.4, afterhours: 0.3, vending: 1, parking: 1.2, realestate: 1, fish: 0.8, carting: 0.8, construction: 0.8,
};
/** Trades where a woman on the floor is nothing out of the way, and people who keep books for a living. */
const ROOMS = new Set<Venue['kind']>(['bar', 'restaurant', 'nightclub', 'candy_store', 'bakery', 'storefront', 'laundromat']);
const ROUGH = new Set<RacketKind>(['narcotics', 'protection', 'hijacking', 'loansharking', 'chop', 'docks']);
const LETTERED = new Set(['clerk', 'shopkeeper']);
const widowed = (w: World, x: Person) => { const s = P(w, x.spouse) ?? P(w, x.exSpouses?.[x.exSpouses.length - 1]); return !!s && !isAlive(s); };

/** Would anybody put a woman there, in that year? Her own books or counter, a decent room, or a widow's name on the licence; from the
 *  seventies the buying as well. Never the door or the pavement, and before then not while there is a husband at home to ask. */
export function rightFor(w: World, v: Venue, x: Person, k: Post): boolean {
  if (x.sex === 'm') return true;
  const year = yearOf(w.day), late = year >= 1970, husband = P(w, x.spouse);
  if (v.racket && ROUGH.has(v.racket) && k !== 'front') return false;
  if (!late && husband && isAlive(husband)) return false;
  if (k === 'book') return LETTERED.has(x.role);
  if (k === 'floor') return ROOMS.has(v.kind) && (v.kind !== 'bar' || year >= 1942);
  if (k === 'front') return x.role === 'shopkeeper' || widowed(w, x);
  return k === 'deal' && late;
}

/** The same person gives the same answer all year, and may think again the next. */
const mood = (w: World, x: Person) => { let h = (Math.imul(x.id + 11, 2654435761) ^ Math.imul(Math.floor(w.day / (2 * YEAR)) + 3, 40503)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return (h % 1000) / 1000; };

const YES = 2.4;
/** How much he wants the work, and the chief thing that is against it. */
export function willing(w: World, v: Venue, x: Person, k: Post): { yes: boolean; no: string } {
  const pl = me(w);
  // a man who already does your work does not get asked
  if (x.cutout && !x.cutout.done && x.cutout.by === pl.id) return { yes: true, no: '' };
  let n = mood(w, x) * 3 - 1, worst = 0, no = `${he(x)} has work already, and sleeps at night`;
  const add = (d: number, why?: string) => { n += d; if (why && d < worst) { worst = d; no = why; } };
  const t = (key: string, d: number, why?: string) => { if (has(x, key)) add(d, why); };
  add(x.wealth < 60 ? 1.2 : x.wealth < 200 ? 0.5 : x.wealth > 600 ? -1 : 0, `${he(x)} doesn't need the money`);
  if (x.role === 'idle') add(1.5);
  else if (x.role === 'teacher') add(-3, `${he(x)} teaches school, and would like to go on teaching it`);
  else if (x.role === 'shopkeeper' || x.role === 'baker') add(-0.8, `${he(x)} has ${his(x)} own counter to stand behind`);
  else if (x.role === 'dockworker' || x.role === 'student') add(0.5);
  t('honest', -4, `${he(x)} is honest, and tells people so`); t('devout', -2.5, `${he(x)} would have to tell the priest`); t('just', -1.8, `${he(x)} thinks it's wrong`);
  t('content', -1.8, `${he(x)} likes ${his(x)} life the way it is`); t('coward', k === 'door' ? -4 : -1.8, `${he(x)} is afraid of who might come through the door`);
  t('familyman', x.children.length ? -1.5 : -0.5, `${he(x)} has a family to think of`); t('humble', -0.7, `${he(x)} doesn't care to be looked at`);
  for (const [key, d] of [['crooked', 2], ['hardened', 2], ['greedy', 1.8], ['gambler', 1.5], ['ambitious', 1.2], ['climber', 1.2], ['addict', 1], ['godless', 0.8], ['spendthrift', 0.8], ['fearless', 0.6], ['drinker', 0.5]] as const) t(key, d);
  const trade = v.racket ? TRADE[v.racket] ?? 0 : 0;
  add(trade, `${he(x)} won't go near ${v.racket ? RACKETS[v.racket].label : 'it'}`);
  if (k === 'front') add(-0.8, `${he(x)} won't have ${his(x)} name on the paper`);
  if (v.heat > 45) add(-1.2, `${he(x)} has seen the police cars outside`);
  const s = v.owner !== undefined ? sentiment(w, v.hood, v.owner) : undefined;
  if (s) add(lim(s.respect / 30, -2, 1.5), `${he(x)} doesn't like what your people have done to the neighbourhood`);
  add(lim(loyalty(w, x.id, pl.id) / 25, -1, 2.5));
  if (x.sex === 'f' && widowed(w, x)) add(1.2);
  if (x.hood !== v.hood) add(-0.8, `it's a long walk home at that hour`);
  // somebody vouched for him, or paid him, or got his brother out of something
  if ((w.player.corner?.won[x.id] ?? 0) > w.day) add(4);
  return { yes: n >= YES, no };
}

/** Why this person can't be put at this post, if there is a reason. */
export function hireBar(w: World, v: Venue, x: Person, k?: Post): string | undefined {
  const pl = me(w), mineOffBooks = !!x.cutout && !x.cutout.done && x.cutout.by === pl.id;
  if (x.conn) return x.conn.venue === v.id ? (k ? postFit(w, v, x, k) : undefined) : `${He(x)} stands at a post somewhere else.`;
  if (mineOffBooks) { if (isInside(w, x) || x.cutout!.caught) return `${He(x)} is locked up.`; if (x.cutout!.busy) return `${He(x)} is out on something for you.`; }
  else if (!eligibleCutout(w, x)) return `${He(x)} is not somebody you could put there.`;
  if (age(w, x) < 18) return `${He(x)} is too young for it.`;
  if (!mineOffBooks && x.hood !== v.hood && !nextDoor(w, v.hood).has(x.hood)) return `${He(x)} isn't from round there.`;
  if (hatred(w, x.id, pl.id) > 20) return `${He(x)} wouldn't cross the road for you.`;
  const no = k ? postFit(w, v, x, k) : undefined;
  if (no || !k) return no;
  const yes = willing(w, v, x, k);
  return yes.yes ? undefined : `${He(x)} said no: ${yes.no}.`;
}
function postFit(w: World, v: Venue, x: Person, k: Post): string | undefined {
  if (!rightFor(w, v, x, k)) return `It isn't work anybody would give ${x.first}.`;
  if (k === 'front' && ((x.heat ?? 0) > 12 || x.kills > 0 || (x.cutout?.jobs ?? 0) > 0 || has(x, 'hardened'))) return `The licence needs a clean name, and ${his(x)} isn't.`;
  return undefined;
}

/** The neighbourhoods a man would walk to work from. */
const NEXT = new WeakMap<object, Map<number, Set<number>>>();
export function nextDoor(w: World, hood: number): Set<number> {
  let m = NEXT.get(w.hoods); if (!m) NEXT.set(w.hoods, (m = new Map()));
  let s = m.get(hood); if (!s) { const a = w.hoods[hood]; m.set(hood, (s = new Set(w.hoods.filter((b) => b.id !== hood && Math.hypot(a.x - b.x, a.y - b.y) <= 80).map((b) => b.id)))); }
  return s;
}

/** The neighbourhood, sorted once: everybody who might be asked. */
export function street(w: World, v: Venue): Person[] {
  const out: Person[] = [], near = nextDoor(w, v.hood);
  for (const id of ensureIndex(w).alive) { const x = w.people[id]; if ((x.hood === v.hood || x.cutout || near.has(x.hood)) && x.outfitId === null && !x.conn && !hireBar(w, v, x)) out.push(x); }
  return out;
}
/** Who would take this post, the best at it first. */
export const takers = (w: World, v: Venue, k: Post, from = street(w, v)): Person[] =>
  from.filter((x) => !hireBar(w, v, x, k)).sort((x, y) => skill(y, POST[k].skill) - skill(x, POST[k].skill) || x.id - y.id);
/** The best of the ones who would be good at something here and will not do it, and why. */
export function refusers(w: World, v: Venue, from: Person[], n = 3): { p: Person; why: string }[] {
  const out: { p: Person; why: string; s: number }[] = [];
  for (const x of from) {
    let s = 0, why = '';
    for (const k of POSTS) { if (postFit(w, v, x, k)) continue; const a = willing(w, v, x, k); if (a.yes) { s = -1; break; } const q = skill(x, POST[k].skill); if (q > s) { s = q; why = a.no; } }
    if (s >= 10) out.push({ p: x, why, s });
  }
  return out.sort((a, b) => b.s - a.s || a.p.id - b.p.id).slice(0, n);
}

// ---------------------------------------------------------------- coming and going

/** He starts on Monday. A deniable who is given a post is no deniable any more: the whole street has seen him at the door. */
export function takeOn(c: Ctx, v: Venue, x: Person) {
  const { w } = c;
  if (x.cutout && !x.cutout.done) { x.cutout.done = 'posted'; x.cutout.ended = w.day; }
  if (x.conn?.venue !== v.id) { const by = w.player.corner?.used[`by:${x.id}`]; x.conn = { venue: v.id, since: w.day, ...(by !== undefined ? { by } : {}) }; }
  // the ones the player hired himself are kept in detail; a man his men took on is a face at the door
  if (!v.book?.auto && x.tier !== 'full') { x.tier = 'full'; ensureIndex(w).full.add(x.id); }
}
/** A post is empty again, and whoever stood there goes home. */
export function dropPost(w: World, b: HouseBook, k: Post) {
  const x = P(w, b.posts[k]);
  if (x) { x.conn = undefined; if (x.away?.why === 'a wedding') x.away = undefined; }
  delete b.posts[k];
  if (b.at) delete b.at[k];
  if (b.teach) delete b.teach[k];
}
/** Take one person off whatever post he has in this place. */
export function dropMan(w: World, v: Venue, x: Person) { const b = v.book; if (b) for (const k of POSTS) if (b.posts[k] === x.id) dropPost(w, b, k); if (v.pit === x.id) { v.pit = undefined; x.conn = undefined; if (x.away?.why === 'a wedding') x.away = undefined; } }

/** Why the player can't have a pit boss here, or not this one. */
export function pitBar(w: World, v: Venue, x?: Person): string | undefined {
  const pl = me(w);
  if (!v.racket || v.owner !== pl.outfitId) return 'That is not yours to settle.';
  if (v.manager !== pl.id) return 'Somebody of yours minds it already. A pit boss runs a place that you mind yourself.';
  if (!x) return undefined;
  if (x.outfitId !== null) return `${He(x)} is in the outfit. Let ${he(x) === 'he' ? 'him' : 'her'} mind the place and be done with it.`;
  return ordersBar(w, x) ?? hireBar(w, v, x, 'book');
}
/** Keeping the count is one thing and giving the orders another: before 1970 a woman runs a place if she has run her own, or buried the man who did. */
const ordersBar = (w: World, x: Person) => (x.sex === 'f' && yearOf(w.day) < 1970 && x.role !== 'shopkeeper' && !widowed(w, x) ? `The men there wouldn't take her orders, and she knows it.` : undefined);
/** Who could run it: whoever has a post there already and is let near the books, and anybody in the neighbourhood who would. */
export const pits = (w: World, v: Venue): Person[] => (pitBar(w, v) ? [] : [...connAt(w, v).filter((x) => x.k !== 'pit' && !postFit(w, v, x.p, 'book') && !ordersBar(w, x.p)).map((x) => x.p), ...takers(w, v, 'book').filter((x) => !ordersBar(w, x))]).sort((a, b) => skill(b, 'acumen') - skill(a, 'acumen') || a.id - b.id).slice(0, 8);
export function setPit(c: Ctx, v: Venue, x?: Person) {
  const { w } = c, was = P(w, v.pit);
  if (was) dropMan(w, v, was);
  v.pit = undefined;
  if (!x) return;
  const since = x.conn?.venue === v.id ? x.conn.since : undefined;
  dropMan(w, v, x); takeOn(c, v, x);
  if (since !== undefined && x.conn) x.conn.since = since;
  v.pit = x.id;
}

/** What a clean name on the licence does for the time a place is shut by the law: from three quarters of it down to half. */
export function frontHelp(w: World, v: Venue): number {
  const p = v.book?.on ? P(w, v.book.posts.front) : undefined;
  return p && isAlive(p) ? 0.75 - lim(skill(p, 'discretion') / 80, 0, 0.25) : 1;
}

/** Days before a man of the outfit has had enough of standing in another man's place. A contented man never does, and one who means to get on has had enough by the summer. */
export function patience(x: Person): number {
  if (has(x, 'content')) return Infinity;
  if (has(x, 'ambitious') || has(x, 'climber') || x.ambition.kind === 'rise' || x.ambition.kind === 'chair') return YEAR / 2;
  return has(x, 'humble') || has(x, 'lazy') ? YEAR * 1.5 : YEAR;
}
/** Has he a post, and no place of his own, and had enough of it? */
export const stoodLong = (w: World, x: Person): boolean => x.outfitId !== null && w.venues.some((v) => v.book?.on && POSTS.some((k) => v.book!.posts[k] === x.id && w.day - (v.book!.at?.[k] ?? w.day) > patience(x))) && !w.venues.some((v) => v.manager === x.id);

export const jobOf = (x: Person): string => ROLES[x.role]?.label ?? x.role;
