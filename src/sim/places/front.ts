// A real shop, put in front of a place that the player's outfit holds. Somebody from the street stands behind the counter, people come in for
// bread, and the racket goes on behind the door. The shop pays its own way in clean money and it hides the back. It is also the first thing
// that the police walk through (kept.ts).
import { dateOf, yearOf } from '../calendar';
import { SHOPS, shopsFor as fits, weatherIn, type Shop } from '../data/shops';
import { infl } from '../kit';
import { newcomer, somebody } from '../somebody';
import { nm } from '../text';
import type { Person, Venue, World } from '../types';
import { isAlive, isInside, P, skill, type Ctx } from '../world';
import { findKept, Kept, LICENCE, type Reason } from './kept';
import { onRaid } from './raided';

const YEAR = 365;
/** How big it is: a place's own tier, as far as a shop goes by it. */
const size = (v: Venue) => Math.min(3, v.tier) as 1 | 2 | 3;
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const me = (w: World): Person | undefined => w.people[w.player.charId];
const money = (w: World, n: number) => Math.sign(n) * Math.round((Math.abs(n) * infl(w)) / 5) * 5;
export const frontHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};
export const shutNow = (w: World, v: Venue) => (v.closedUntil ?? 0) > w.day;

export class Front extends Kept {
  constructor(w: World, readonly v: Venue) { super(w); }
  get ref() { return `v${this.v.id}`; }
  get place() { return this.v.name; }
  get hood() { return this.v.hood; }
  get shop(): Shop { return SHOPS[this.s.trade]; }
  get racket() { return this.v.racket; }
  get keeper() { const p = P(this.w, this.s.who); return isAlive(p) ? p : undefined; }
  get full() { return lim(this.s.custom / this.seats, 0, 1); }
  get name() { return this.s.name; }
  get hits() { return this.s.hits; }
  get open() { return !shutNow(this.w, this.v) && !!this.v.racket && (this.v.turning ?? 0) <= this.w.day; }
  hurt(custom: number, name: number) { this.s.custom *= 1 - custom; this.s.name = lim(this.s.name - name, 0, 100); }
  rest(days: number) { this.v.turning = Math.max(this.v.turning ?? 0, this.w.day + days); }
  anew(c: Ctx) { this.s.who = this.v.proprietor = keeperFor(c, this.v, this.s.who).id; }
  lose() { this.v.shop = undefined; this.v.front = false; this.v.barred = this.w.day + 4 * YEAR; }

  private get s() { return this.v.shop!; }
  get seats() { return this.shop.seats(size(this.v)); }
  get way() { return this.shop.wayOf(this.s.way); }
  /** Why as many people come as do. */
  draws(way = this.way): Reason[] {
    const k = this.keeper, run = k && !isInside(this.w, k) ? (skill(k, 'presence') + skill(k, 'acumen')) / 2 : 0;
    return [
      { t: 'People who pass the door', n: 0.3, tip: 'There is always somebody who only wants what is in the window.' },
      { t: 'What people say about the shop', n: (this.s.name - 40) / 100 * 0.4, tip: 'It grows by itself, slowly, if nothing happens. A raid takes a good piece of it in one night.' },
      { t: way.label, n: (way.draw ?? 0) + (way.good ?? 0), tip: way.line },
      { t: k ? nm(k) : 'Nobody behind the counter', n: run ? (run - 7) * 0.014 : -0.16, tip: 'Whoever keeps the shop. Presence and a head for money are what count.' },
      ...this.brings(),
    ].filter((x) => Math.abs(x.n) >= 0.005);
  }
  share(way = this.way) { return lim(this.draws(way).reduce((n, x) => n + x.n, 0), 0.03, 0.92); }
  /** What a month comes to, by the shop's own sums. On an average one, when it's for the page. */
  sum(custom = this.s.custom, way = this.way, best = this.shop.best.includes(dateOf(this.w.day).m + 1)) {
    const year = yearOf(this.w.day);
    return this.shop.month({ custom, year, size: size(this.v), mood: weatherIn(year)[1], best, shut: shutNow(this.w, this.v), spend: way.spend, cost: way.cost });
  }
  /** What a month would come to, once people are used to it. */
  settled(way = this.way) { return money(this.w, this.sum(this.share(way) * this.seats, way, false).net); }
}
export const frontOf = (w: World, v: Venue): Front | undefined => (v.shop && SHOPS[v.shop.trade] ? new Front(w, v) : undefined);
const ours = (w: World, v: Venue) => { const p = me(w); return !!p && p.outfitId !== null && v.owner === p.outfitId; };
/** How much of the attention gets past the front: 1 where there is none. */
export const frontShows = (w: World, v: Venue): number => frontOf(w, v)?.shows ?? 1;

/** Somebody with a clean name, from that street if there is anybody. */
function keeperFor(c: Ctx, v: Venue, not?: number): Person {
  const { w, rng } = c, old = P(w, v.proprietor);
  if (isAlive(old) && old.outfitId === null && old.id !== not && !isInside(w, old)) return old;
  return somebody(c, { age: [24, 66], roles: ['shopkeeper', 'baker', 'clerk', 'seamstress', 'homemaker'], also: (p) => p.hood === v.hood && p.id !== not && p.houseId !== me(w)?.houseId && !w.venues.some((x) => x.proprietor === p.id) }, { hood: v.hood })
    ?? newcomer(c, { role: 'shopkeeper', heritage: rng.pick(w.hoods[v.hood].heritage), years: rng.int(28, 55), hood: v.hood });
}

// ---------------------------------------------------------------- what he can do about it

export type FrontAct = 'shop' | 'shopway' | 'shopshut';
/** What could stand in front of this place. */
export const shopsFor = (w: World, v: Venue): Shop[] => fits(v.kind, yearOf(w.day));
export const shopCost = (w: World, v: Venue) => money(w, 280 * v.tier);
/** Why there can be no shop here, if there can't. */
export function shopBar(w: World, v: Venue): string | undefined {
  if ((v.barred ?? 0) > w.day) return `City Hall won't give this address another licence before ${yearOf(v.barred!) + 1}.`;
  if (!shopsFor(w, v).length) return 'It isn\'t the sort of place that anybody would walk into for something else.';
  if (shutNow(w, v)) return 'There is a padlock on the door.';
  return (me(w)?.wealth ?? 0) < shopCost(w, v) ? 'You haven\'t got the money for it.' : undefined;
}
const book = (w: World, line: string, amount: number) => { const p = me(w)!; p.wealth += amount; (w.ledger ??= []).push({ day: w.day, line, amount }); };
const low = (s: string) => s.replace(/^An? /, '').replace(/^./, (x) => x.toLowerCase());
export const aShop = (s: Shop) => s.label.charAt(0).toLowerCase() + s.label.slice(1);
/** `say` puts what was done in the chronicle. What couldn't be done is only said. */
export function frontAct(c: Ctx, v: Venue, act: FrontAct, say: (t: string) => string, key?: string): string {
  const { w } = c, f = frontOf(w, v);
  if (act === 'shop') {
    const s = SHOPS[key ?? ''], bar = f ? 'There is one there already.' : shopBar(w, v);
    if (bar) return bar;
    if (!s || !shopsFor(w, v).includes(s)) return 'Not possible.';
    book(w, `${aShop(s)} in front of ${v.name}`, -shopCost(w, v));
    const k = keeperFor(c, v); v.proprietor = k.id; v.front = true;
    v.shop = { trade: s.key, since: w.day, who: k.id, way: s.ways[0].key, custom: s.seats(size(v)) * 0.15, name: 36, hits: [] };
    return say(`${nm(k)} opened on the Monday, with ${s.stuff} on credit and a bell on the door. Real people came in and bought real things. There's a curtain at the back, and nobody has asked about the curtain.`);
  }
  if (!f) return 'There is no shop there.';
  if (act === 'shopway') { const x = f.shop.ways.find((q) => q.key === key); if (!x) return 'Not possible.'; v.shop!.way = x.key; return `${x.line} It starts on Monday.`; }
  const gone = `The ${low(f.shop.label)} has shut. ${f.keeper ? `${nm(f.keeper)} took the bell.` : 'Somebody took the bell.'} The back is only a back now, with a dirty window in front of it.`;
  v.shop = undefined; return say(gone);
}

// ---------------------------------------------------------------- the month, and the night they come

export function frontsMonthly(c: Ctx) {
  const { w } = c;
  for (const v of w.venues) {
    const s = v.shop, f = s && frontOf(w, v); if (!s) continue;
    if (!f || !ours(w, v)) { v.shop = undefined; continue; }
    if (!f.keeper || f.keeper.outfitId !== null) f.anew(c);
    s.name = lim(s.name + (58 + f.brings().reduce((n, x) => n + x.n, 0) * 90 - s.name) * 0.035, 0, 100);
    s.custom += shutNow(w, v) ? -s.custom * 0.08 : (f.share() * f.seats - s.custom) * 0.22;
    s.net = money(w, f.sum().net); if (s.net) book(w, `the ${low(f.shop.label)} at ${v.name}`, s.net);
  }
}
/** The front is where they come in. */
function raided(c: Ctx, v: Venue) {
  const { w } = c, f = frontOf(w, v); if (!f || !ours(w, v)) return;
  const who = f.keeper?.id, trade = f.shop.key, r = f.raid(c);
  if (r === 'lost') frontHooks.raise?.(c, 'front_licence', { place: v.name, trade, ...(who === undefined ? {} : { who }) });
  else if (who !== undefined) frontHooks.raise?.(c, 'front_raided', { place: f.ref, who });
}
export function wireFronts(raise: typeof frontHooks.raise) {
  frontHooks.raise = raise; onRaid(raided);
  findKept((w) => w.venues.flatMap((v) => (v.shop && ours(w, v) ? frontOf(w, v) ?? [] : [])));
}

// ---------------------------------------------------------------- the page

export interface FrontView {
  bar?: string; cost: number;
  /** What could be put there, when there is nothing yet. */
  could: { key: string; label: string; hint: string }[];
  now?: {
    label: string; keeper?: number; custom: number; seats: number; name: number; net?: number; next: number; hidden: number; marks: number; hits: number; years: number;
    cover: Reason[]; draws: Reason[]; ways: { key: string; label: string; hint: string; on: boolean; d: number }[];
  };
}
const whole = (xs: Reason[]): Reason[] => xs.map((x) => ({ ...x, n: Math.round(x.n * 100) }));
export function frontView(w: World, v: Venue): FrontView {
  const f = frontOf(w, v), here = f?.settled() ?? 0;
  return {
    bar: f ? undefined : shopBar(w, v), cost: shopCost(w, v),
    could: f ? [] : shopsFor(w, v).map((s) => ({ key: s.key, label: s.label, hint: s.ways[0].line })),
    now: f && {
      label: f.shop.label, keeper: f.keeper?.id, custom: Math.round(v.shop!.custom), seats: Math.round(f.seats), name: Math.round(f.name), net: v.shop!.net, next: here, hidden: Math.round((1 - f.shows) * 100), marks: f.marks, hits: LICENCE.hits, years: LICENCE.years,
      cover: whole(f.cover()), draws: whole(f.draws()), ways: f.shop.ways.map((x) => ({ key: x.key, label: x.label, hint: x.line, on: x === f.way, d: f.settled(x) - here })),
    },
  };
}
