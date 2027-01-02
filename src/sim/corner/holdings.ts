// Clean money, put somewhere and left to get on with it. Somebody in the street brings him a way to put a sum where it earns by itself:
// a passbook, a building, a piece of a shop, a tip. What each is like is in data/holdings.ts, and nothing here goes by a name. An offer
// is like an angle (money.ts): a person, a place, and a while before it goes to somebody else. The difference is that it is his
// own money that goes in, it is clean when it comes out, nobody above him takes a share of it, and some of what is offered is rotten.
import { dateOf } from '../calendar';
import { HOLDS, RATES, SHOCKS, TIDES, type Hap, type HoldDef } from '../data/holdings';
import { tell } from './court';
import { $, busy, cap, cornerOf, deed, earn, era, fresh, lim, mark, me, monthNo, odds, once, rest, rested, say, spend, yr } from './kit';
import { ownPlaces } from './raids';
import type { Person, World } from '../types';
import { age, ensureIndex, hoursFor, isAlive, isInside, nid, noHours, P, spendHours, type Ctx } from '../world';
import type { Hold, Market, Offer } from './types';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>) => void;
export const holdHooks: { raise?: Raise } = {};

export const HDEF = new Map(HOLDS.map((x) => [x.k, x]));
/** A little, the usual and a great deal, as shares of the usual sum. */
export const SIZES: { k: string; label: string; n: number }[] = [{ k: '0', label: 'A little', n: 0.4 }, { k: '1', label: 'The usual', n: 1 }, { k: '2', label: 'A great deal', n: 3 }];
/** What it costs to make money out of the tin look as if it came from somewhere, as a share of what comes out. */
export const TIN_FEE = 0.1;
export const MAX_HOLDS = 8;
const MAX_OFFERS = 3;

const lerp = (t: [number, number][], y: number) => {
  if (y <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const [a, x] = t[i - 1], [b, z] = t[i]; return x + ((z - x) * (y - a)) / (b - a); }
  return t[t.length - 1][1];
};
/** Prices, as the game has them (kit.ts `infl`), but moving a month at a time. */
const priceAt = (day: number) => { const t = dateOf(day); return 1 + Math.max(0, t.y + t.m / 12 - 1945) / 60; };
/** What the banks pay in a year, as a fraction. */
export const rateOf = (w: World) => lerp(RATES, yr(w));

// ---------------------------------------------------------------- the market

export const marketOf = (w: World): Market => (cornerOf(w).mkt ??= { i: 100, hist: [100], at: monthNo(w) - 1 });
/** How much the market has gone up or down in the last twelve months, as a fraction. */
export const tideOf = (w: World): number => { const m = marketOf(w), then = m.hist[Math.max(0, m.hist.length - 13)]; return m.i / then - 1; };
/** Once a month: what the market did, since the last time anybody asked. Returns the gain as a fraction. */
export function marketMonthly(c: Ctx): number {
  const { w, rng } = c, m = marketOf(w), now = monthNo(w);
  let all = 1;
  for (let mo = Math.max(m.at + 1, now - 35); mo <= now; mo++) {
    const t = dateOf(Math.round(mo * 30.44)), y = t.y;
    let drift = 0, jump = 0.03;
    for (const [from, d, j] of TIDES) if (from <= y) { drift = d; jump = j; }
    const shock = SHOCKS.filter(([sy, sm]) => sy === y && sm === t.m).reduce((n, [, , f]) => n + f, 0);
    const r = lim(drift / 12 + rng.gauss() * jump + shock, -0.4, 0.3);
    m.i = Math.max(5, m.i * (1 + r)); m.hist.push(m.i); all *= 1 + r;
  }
  if (m.hist.length > 40) m.hist.splice(0, m.hist.length - 40);
  m.at = now;
  return all - 1;
}
/** The word for it, and what it is saying. */
export function tapeOf(w: World): { word: string; pct: number } {
  const n = tideOf(w), p = Math.round(n * 100), word = n > 0.2 ? 'Booming' : n > 0.05 ? 'Rising' : n > -0.05 ? 'Flat' : n > -0.2 ? 'Falling' : 'Crashing';
  return { word, pct: p };
}

// ---------------------------------------------------------------- what it is like

/** What it pays in a year, as a fraction of what it is worth (or of what went in, for paper). */
/** Money sticks to an earner (types2.ts): more is offered, less of it is rotten, he can see through it, and it pays a quarter more. */
export const isEarner = (w: World) => cornerOf(w).type === 'earner';
export const EARNER = { offers: 0.65, rot: 0.5, thin: 0.7, look: 0.12, pays: 1.25, grow: 0.02 };
export const yearly = (w: World, d: HoldDef, q: 0 | 1 | 2 = 0): number => (d.rate ? rateOf(w) * d.rate : d.yld ?? 0) * (q === 1 ? 0.6 : 1) * (isEarner(w) ? EARNER.pays : 1);
/** The chance that asking round about an offer shows it for what it is. */
export const lookOdds = (w: World) => lim(odds(w, 'acumen', 0.3) + (cornerOf(w).partners.some((q) => q.as === 'brain') ? 0.1 : 0) + (isEarner(w) ? EARNER.look : 0), 0.1, 0.92);
export const sizeCost = (w: World, d: HoldDef, size: number) => era(w, d.cost * SIZES[size].n);
/** How much it jumps about: the words on the page. */
export function riskOf(d: HoldDef): { word: string; tip: string } {
  const s = Math.hypot(d.vol, (d.beta ?? 0) * 0.04);
  return s < 0.008 ? { word: 'Steady', tip: 'It hardly moves from one month to the next. What you get is what you were told.' }
    : s < 0.055 ? { word: 'Bumpy', tip: 'It goes up and down, and now and then something goes wrong with it and it costs money. Over some years it mostly comes out.' }
      : { word: 'Wild', tip: 'It can be worth ten times what you paid, or nothing at all, and nobody can tell you which. Put in what you can watch go.' };
}
export const WAYS: Record<HoldDef['way'], { label: string; tip: string }> = {
  paper: { label: 'Paper', tip: 'Somebody has promised it back, with something on top. It pays the same every month and does not care what the market does. Prices eat a little of it.' },
  shares: { label: 'Shares', tip: 'A little of something that is listed. It moves with the market, and the market is what it is this year.' },
  bricks: { label: 'Bricks', tip: 'A building, let. It pays rent each month, keeps up with prices, and costs something to mend. Getting out takes a buyer, and the buyer takes a slice.' },
  stake: { label: 'A piece of a business', tip: 'It pays what the business makes, and somebody else runs it. A good man makes it a lot, and a bad one makes it his own.' },
  rights: { label: 'Rights', tip: 'A share of something that earns for as long as people want it. It pays well at the start, and less as the years go by.' },
  land: { label: 'Land', tip: 'Ground, and whatever grows on it. It pays a little, and it does not go anywhere.' },
  wild: { label: 'A gamble in a clean shirt', tip: 'It pays nothing, and it might be worth a fortune or nothing at all. It is clean money, but it is not a sensible way of keeping it.' },
};

// ---------------------------------------------------------------- finding them

export const offerOf = (w: World, id: number) => { const o = cornerOf(w).offers?.find((x) => x.id === id), d = o && HDEF.get(o.k); return o && d && P(w, o.who) ? { o, d } : undefined; };
export const holdOf = (w: World, id: number) => { const h = cornerOf(w).holds?.find((x) => x.id === id), d = h && HDEF.get(h.k); return h && d ? { h, d } : undefined; };
/** The man who sold it, or whoever keeps it now. Nobody else would have been let in on it. */
export function keeperOf(w: World, h: { who: number; hood: number }): Person {
  const p = P(w, h.who);
  if (isAlive(p)) return p;
  const near = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.hood === h.hood && q.outfitId === null && age(w, q) >= 22 && q.id !== me(w).id);
  return near.length ? near[h.who % near.length] : me(w);
}
/** {p} is the place, {h} the neighbourhood. */
export const holdText = (w: World, x: { place: string; hood: number }, who: Person, t: string) => tell(t.replace(/(^|[.!?] )\{p\}/g, (_, q: string) => q + cap(x.place)).replace(/\{p\}/g, x.place).replace(/\{h\}/g, w.hoods[x.hood]?.name ?? 'the neighbourhood'), who);

/** What he can lay his hands on, and what it would cost to do it with money from the tin. */
export function canPay(w: World, cost: number): { ok: boolean; pocket: number; tin: number; fee: number } {
  const k = cornerOf(w), pocket = Math.min(cost, Math.max(0, me(w).wealth)), tin = cost - pocket, fee = Math.round(tin * TIN_FEE);
  return { ok: tin + fee <= k.env.stash, pocket, tin, fee };
}
export const worthAll = (w: World) => Math.round((cornerOf(w).holds ?? []).reduce((n, h) => n + (h.gone ? 0 : h.worth), 0));
/** About what the lot pays in a month, as things stand. */
export const paysAll = (w: World) => Math.round((cornerOf(w).holds ?? []).reduce((n, h) => { const d = HDEF.get(h.k); return n + (d && !h.gone && !h.dry ? monthly(w, d, h) : 0); }, 0));
export const monthly = (w: World, d: HoldDef, h: { q: 0 | 1 | 2; put: number; worth: number }) => ((d.way === 'paper' ? h.put : h.worth) * yearly(w, d, h.q)) / 12;

// ---------------------------------------------------------------- month by month

/** Once a month, whether or not he is there to see it: the market, what each pays, what happens to it. Then, if he is, somebody with an offer. */
export function holdingsMonthly(c: Ctx, auto: boolean) {
  const { w, rng } = c, k = cornerOf(w), r = marketMonthly(c);
  for (const h of [...(k.holds ?? [])]) {
    const d = HDEF.get(h.k);
    if (!d) { k.holds = k.holds!.filter((x) => x !== h); continue; }
    advance(c, h, d, r);
  }
  if (k.holds && !k.holds.length) delete k.holds;
  if (k.holds?.length && monthNo(w) % 3 === 0) deed(w, { clean: 0.5 });
  if (auto || isInside(w, me(w))) return;
  k.offers = (k.offers ?? []).filter((o) => o.until > w.day && !!P(w, o.who) && isAlive(P(w, o.who)));
  if (!k.offers.length) delete k.offers;
  offerNew(c);
  void rng;
}

function advance(c: Ctx, h: Hold, d: HoldDef, r: number) {
  const { w, rng } = c, k = cornerOf(w), y = yr(w), n = monthNo(w);
  // paper is paid back, whole, on the day
  if (h.left !== undefined && --h.left <= 0 && !h.gone) {
    const back = Math.round(h.put);
    earn(w, back, `${d.name.toLowerCase()}, paid back`); k.holds = k.holds!.filter((x) => x !== h);
    mark(w, `${d.name} came due, and was paid back to the dollar: ${$(back)}. It had paid you ${$(h.made)} on the way.`);
    return;
  }
  if (!h.gone && d.way !== 'paper') {
    const infM = priceAt(w.day) / priceAt(w.day - 30);
    const drift = (d.grow ?? 0) + (h.q === 1 ? -0.02 : 0) + (isEarner(w) && d.way !== 'wild' ? EARNER.grow : 0);
    let f = 1 + (d.beta ?? 0) * r + drift / 12 + rng.gauss() * d.vol;
    if (d.real) f *= infM;
    h.worth = Math.max(0, h.worth * lim(f, 0.4, 2));
  }
  // a rotten one holds up for a while
  if (!h.gone && h.q === 2 && h.turn !== undefined && n - Math.floor(h.since / 30.44) >= h.turn) {
    h.gone = true; h.worth = Math.round(h.worth * (0.02 + rng.next() * 0.12)); h.dry = undefined;
    const t = holdText(w, h, keeperOf(w, h), d.bust);
    h.last = { d: w.day, t }; mark(w, `${d.name}: ${t}`); hooks(c, h);
    return;
  }
  if (!h.gone) {
    if (h.dry) h.dry--;
    else { const inc = monthly(w, d, h) * (0.85 + rng.next() * 0.3); if (inc >= 1) { h.made += inc; earn(w, inc, d.name.toLowerCase()); } }
    // a market that has fallen off a shelf
    if (d.beta && r < -0.1 && (d.way === 'shares' || d.way === 'wild')) {
      const t = `The market fell ${Math.round(-r * 100)} in 100 in a month. ${cap(d.name.toLowerCase())} went down with it, and is worth ${$(h.worth)} now, against ${$(h.put)} that went in.`;
      h.last = { d: w.day, t }; mark(w, t); hooks(c, h);
    }
    const hap = d.haps.filter((x) => !x.yrs || (y >= x.yrs[0] && y <= x.yrs[1])).find((x) => rng.chance(x.p * (h.q === 2 ? 1.3 : 1)));
    if (hap) happens(c, h, d, hap);
  }
}
function happens(c: Ctx, h: Hold, d: HoldDef, x: Hap) {
  const { w } = c;
  if (x.worth) h.worth = Math.round(h.worth * x.worth);
  if (x.dry) h.dry = Math.max(h.dry ?? 0, x.dry);
  let t = holdText(w, h, keeperOf(w, h), x.say);
  if (x.bill) {
    const need = era(w, x.bill * SIZES[h.size].n), have = Math.min(need, Math.max(0, me(w).wealth));
    if (have > 0) spend(w, have, `to keep ${d.name.toLowerCase()} going`);
    if (have < need) { h.worth = Math.round(h.worth * 0.9); t += ' You could not cover it, and had to give up a tenth of what you own of it.'; }
    else t += ` It cost ${$(need)}.`;
  }
  h.last = { d: w.day, t }; mark(w, `${d.name}: ${t}`);
  if (x.big) hooks(c, h);
}
/** A letter, if it is a thing that he would want to hear about, and it is not the third that month. */
function hooks(c: Ctx, h: Hold) {
  const { w } = c;
  if (!rested(w, 'quiet')) return;
  rest(w, 'quiet', 70);
  holdHooks.raise?.(c, 'cn_quiet', { k: h.id });
}

/** Who brings it, and where. */
function offerNew(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), offers = k.offers ?? [], holds = k.holds ?? [];
  const cash = Math.max(0, me(w).wealth) + k.env.stash;
  if (offers.length >= MAX_OFFERS || holds.length >= MAX_HOLDS || cash < era(w, 160) || !rested(w, 'hoffer') || !rng.chance(isEarner(w) ? EARNER.offers : 0.45)) return;
  const y = yr(w), have = new Set([...offers.map((o) => o.k), ...holds.map((q) => q.k)]);
  const hs = new Set([...ownPlaces(w).map((v) => v.hood), k.hood]);
  const folk = rng.shuffle([...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => hs.has(p.hood) && p.outfitId === null && p.houseId !== me(w).houseId && age(w, p) >= 24 && !isInside(w, p)));
  const fits = HOLDS.filter((d) => (d.from ?? 0) <= y && (d.to ?? 9999) >= y && !have.has(d.k) && rested(w, `hd:${d.k}`) && cash >= sizeCost(w, d, 0));
  const pick = rng.weighted(fits, (d) => (d.way === 'wild' ? 0.5 : 1));
  if (!pick) return;
  const p = folk.find((x) => pick.roles?.includes(x.role)) ?? (rng.chance(0.4) ? folk[0] : undefined);
  const near = p && w.venues.filter((v) => v.hood === p.hood);
  if (!p || !near?.length) return;
  const e = isEarner(w), q: Offer['q'] = rng.chance(pick.rot(y) * (e ? EARNER.rot : 1)) ? 2 : rng.chance(pick.thin * (e ? EARNER.thin : 1)) ? 1 : 0;
  const o: Offer = { id: nid(w), k: pick.k, who: p.id, place: rng.pick(near).name, hood: p.hood, since: w.day, until: w.day + rng.int(110, 220), q };
  (k.offers ??= []).push(o);
  rest(w, 'hoffer', rng.int(40, 110)); rest(w, `hd:${pick.k}`, 5 * 365);
  if (!w.player.manner?.on || rng.chance(0.5)) holdHooks.raise?.(c, 'cn_chance', { k: o.id });
}

// ---------------------------------------------------------------- what he does

const LOOK = {
  sound: ['You asked round for a week, and nobody who was asked said a word against it. They said the name, and then the price of something else.', 'You had a look at the books, or at the man who keeps them. They are dull. That is the best you can say for books.', 'You walked round it twice, and talked to a man who has no reason to be kind. He was not. It stands up.'],
  thin: ['It is what it says. It is just not much. Somebody has been taking the best of it for years, and is happy to sell you the rest.', 'It is true, so far as it goes. It does not go far. The man has a gift for making a small thing sound like a large one.', 'You asked a man who knows. “It pays,” he said. “It pays a little. It will pay a little for a long time.”'],
  rotten: ['There is a man in it who has been in three other things like it. None of them is there now. You asked where they went, and he looked at the ceiling.', 'The figures are good. They are too good. They are a week old, and have never had a bad month, and nothing has.', 'You went to see it, and it was a door with a name on it, and no sound behind the door. The man who sold it has not been there in a while.'],
  none: ['You asked all round, and came back with nothing. Nobody knows anything about it, and that is an answer of a kind, but not of the kind that you can use.', 'Somebody said it was fine. Somebody else said that the first man had a reason to. You could not make the two of them come out even.'],
};
/** What is done with an offer or a holding: look into it, put money in, get out. */
export function holdAct(c: Ctx, id: number, what: string): string {
  const { w, rng } = c, k = cornerOf(w), no = busy(w), h = hoursFor('racket_word');
  if (no) return no;
  if (what === 'look') {
    const x = offerOf(w, id); if (!x) return 'Somebody else has got there.';
    const { o, d } = x, p = P(w, o.who)!;
    if (o.look) return 'You have asked round already.';
    if ((w.player.ap ?? 0) < h) return noHours(h);
    spendHours(w, h);
    const good = rng.chance(lookOdds(w));
    o.look = good ? { q: o.q, sure: true } : { q: o.q === 2 ? (rng.chance(0.5) ? 0 : -1) : o.q, sure: false };
    const l = o.look.q;
    return say(w, holdText(w, o, p, fresh(c, 'hlook', l === 2 ? LOOK.rotten : l === 1 ? LOOK.thin : l === 0 ? LOOK.sound : LOOK.none)), p);
  }
  if (what === 'sell') {
    const x = holdOf(w, id); if (!x) return 'It has gone.';
    const { h: q, d } = x, n = Math.round(q.worth * (1 - d.out));
    k.holds = k.holds!.filter((y) => y !== q);
    if (n > 0) earn(w, n, `${d.name.toLowerCase()}, sold`);
    deed(w, { money: n > q.put ? 2 : 0 });
    const t = q.gone ? `You let it go for ${$(n)}, which is what the bailiffs left on the table. It is clean, at least.` : n >= q.put * 1.05 ? `You got ${$(n)} for it, against ${$(q.put)} that went in. It had paid ${$(q.made)} besides. Nobody can say that you didn't know what you were doing.` : n >= q.put * 0.95 ? `You got ${$(n)} for it, which is about what went in. It paid ${$(q.made)} while you had it.` : `You got ${$(n)} for it, and ${$(q.put)} went in. It paid ${$(q.made)} along the way. You will not be telling that at dinner.`;
    mark(w, `${d.name}, sold. ${t}`);
    return say(w, t);
  }
  const m = /^buy(\d)$/.exec(what);
  if (m) {
    const x = offerOf(w, id); if (!x) return 'Somebody else has got there.';
    const { o, d } = x, p = P(w, o.who)!, size = Number(m[1]), cost = sizeCost(w, d, size), pay = canPay(w, cost);
    if ((k.holds ?? []).length >= MAX_HOLDS) return 'You have got enough of it out there to keep an eye on.';
    if (!pay.ok) return `It would take ${$(cost)}, and you haven't got it.`;
    if ((w.player.ap ?? 0) < h) return noHours(h);
    spendHours(w, h);
    if (pay.pocket > 0) spend(w, pay.pocket, d.name.toLowerCase());
    if (pay.tin > 0) { k.env.stash -= pay.tin + pay.fee; k.env.sus = lim(k.env.sus + 3, 0, 100); }
    k.offers = k.offers!.filter((y) => y !== o);
    (k.holds ??= []).push({ id: nid(w), k: o.k, who: o.who, place: o.place, hood: o.hood, since: w.day, q: o.q, put: cost, worth: cost, made: 0, size: size as 0 | 1 | 2, left: d.term ? Math.round(d.term * (0.8 + rng.next() * 0.4)) : undefined, turn: o.q === 2 ? rng.int(4, 20) : undefined, look: o.look });
    deed(w, { money: 3, clean: 3, reach: 1 });
    once(w, 'hold', `The first money that you put where nobody could say what it was: ${d.name.toLowerCase()}.`);
    mark(w, `${d.name}: ${$(cost)} put in${pay.tin > 0 ? ', some of it out of the tin' : ''}.`);
    return say(w, `${holdText(w, o, p, d.took)} ${pay.tin > 0 ? `${$(pay.tin)} of it came out of the tin, and it cost ${$(pay.fee)} to make that look as if it came from somewhere.` : 'Nobody asked where it came from.'}`.trim(), p);
  }
  return '';
}
