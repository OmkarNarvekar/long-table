// A shop that's left to somebody. Whoever runs it is told one thing, and sees to the rest: who works there, what it buys, what it charges,
// what it puts back and what it grows into. It's paid for out of what the shop makes. A good one gets round to more of it. Nobody does it as
// well as somebody who owns the place and stands in it.
import { He, nm } from '../../text';
import { acts, cap, era, free, isAlive, lim, me, P, pay, skill, yearOf, type Ctx, type World, type Z } from '../kit';
import { UPS } from './data/trades';
import { MARKET } from './data/markets';
import { doWork, growNext, ladder, ready } from './grow';
import { markOf, startOn } from './known';
import { mainOf, marketOf, shockOf } from './market';
import { minder } from './owner';
import { makerOf } from './posts';
import { addMonth, hire, isShut, need, settled, tradeOf } from './shop';
import { first, honestOf, jotShop, named, shopAt, side } from './state';
import { monthOf, putBy, roomFor } from './stores';
import { couldBe, turn, turnCost, yearsLeft } from './turn';
import type { Dial, Order, ShopV2 } from './types';

interface OrderDef { key: Order; label: string; hint: string; /** How much of a good month goes back into the shop. */ back: number }
export const ORDERS: OrderDef[] = [
  { key: 'build', label: 'Build it up', hint: 'A good share goes back in, and buys whatever it can afford. It\'s slow, and it lasts.', back: 0.45 },
  { key: 'earn', label: 'Bring in the money', hint: 'Whatever brings in most this year. A little goes back in, for what can\'t be put off.', back: 0.12 },
  { key: 'quiet', label: 'Keep it quiet', hint: 'Good wages, and nothing clever. Less money, and people who stay for years.', back: 0.16 },
];
export const orderOf = (s: ShopV2) => ORDERS.find((o) => o.key === s.orders);
/** How good somebody is at running a place without being asked: from 0 to 3. */
const LEVEL = ['Has to be told twice', 'Sees to most of it', 'Sees to it', 'Has seen to it already'];
const levelOf = (w: World, s: ShopV2) => { const p = P(w, s.keeper), n = p ? (skill(p, 'presence') + skill(p, 'acumen')) / 2 : 0; return n >= 13 ? 3 : n >= 10.5 ? 2 : n >= 8 ? 1 : 0; };
const wrote = (w: World, s: ShopV2, t: string) => { (s.done ??= []).push({ d: w.day, t }); if (s.done.length > 8) s.done.shift(); };
const small = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Less than this a month, and it's only just keeping its doors open. */
const THIN = 25;
/** Prices, goods and wages, the way that the order would have them. One of them a month. */
function dials(w: World, s: ShopV2, k: Order): boolean {
  const set = (key: 'price' | 'goods' | 'wage', v: Dial, t: string) => { if (s[key] === v) return false; s[key] = v; wrote(w, s, t); return true; }, sure = settled(w, s);
  // nobody who's any good runs a place at a loss because he was told to be generous
  if (k === 'earn' || sure < THIN) {
    const price = ['Put the prices down', 'Put the prices back to what the street charges', 'Put the prices up'], goods = ['Bought the cheap kind', 'Bought the ordinary kind', 'Bought the best there is'];
    const all = ([0, 1, 2] as Dial[]).flatMap((v) => [{ key: 'price' as const, v, t: price[v] }, { key: 'goods' as const, v, t: goods[v] }, ...(v < s.wage && v > 0 ? [{ key: 'wage' as const, v, t: 'Put the wages back to what the street pays' }] : [])]).filter((x) => s[x.key] !== x.v).map((x) => ({ ...x, n: settled(w, s, { [x.key]: x.v }) - sure })).sort((a, b) => b.n - a.n)[0];
    return !!all && all.n > 10 && set(all.key, all.v, all.t);
  }
  const bears = (ch: Partial<ShopV2>) => settled(w, s, ch) > Math.max(THIN * 2, sure * 0.65);
  return set('price', 1, 'Put the prices back to what the street charges') || (k === 'build' && bears({ goods: 2 }) && set('goods', 2, 'Bought the best there is')) || (k === 'quiet' && set('goods', 1, 'Bought the ordinary kind')) || (bears({ wage: 2 }) && set('wage', 2, 'Put the wages up'));
}
/** One thing a month, out of what's in the tin. */
function sees(c: Ctx, s: ShopV2, k: Order) {
  const { w, rng } = c, t = tradeOf(s), till = s.till ?? 0, y = yearOf(w.day), buy = (n: number) => { s.till = Math.max(0, (s.till ?? 0) - n); };
  // a trade that's nearly over: everything else can wait
  const left = yearsLeft(w, s); if (left !== undefined && left <= 2) { const to = couldBe(w, s)[0], n = turnCost(w, s); if (to && till >= n) { buy(n); const was = s.name; turn(c, s, to.key); wrote(w, s, `Turned ${was} into ${small(to.label)}`); } return; }
  if (dials(w, s, k)) return;
  // somebody has heard something, and there's room downstairs
  const g = mainOf(s), news = marketOf(w).news.find((n) => n.g === g && !n.on && n.who !== undefined && shockOf(n).to > 1.2), room = roomFor(s) - (s.stock?.left ?? 0), one = monthOf(w, s);
  if (k !== 'quiet' && news && room >= 2 && till >= one * 2 && one > 0) { buy(one * 2); putBy(w, s, 2); wrote(w, s, `Bought two months of ${MARKET[g].one} ahead, after hearing something`); return; }
  if (k === 'quiet') { for (const r of s.regulars) r.glad = lim(r.glad + 2); side(w, 'trade', 0.6); }
  const next = ladder(s)[s.grown ?? 0], price = next ? era(w, next.cost) : 0;
  if (k === 'build' && next && till >= price && ready(s)) { buy(price); growNext(w, s); wrote(w, s, `Paid for something new: ${small(next.label)}`); return; }
  const up = UPS.filter((u) => !s.ups.includes(u.key) && (u.from ?? 0) <= y && (u.to ?? 9999) >= y && (!u.only || t.isA(u.only)) && era(w, u.cost) <= till && (k === 'quiet' ? (u.safe ?? 0) > 0 : settled(w, s, { ups: [...s.ups, u.key] }) > settled(w, s) + 6))[0];
  if (up && (k !== 'earn' || till > era(w, up.cost) * 1.5)) { buy(era(w, up.cost)); s.ups.push(up.key); wrote(w, s, `Put in ${small(up.label)}`); return; }
  const h = makerOf(w, s); if (k === 'build' && !s.known && !s.trying && h && h.craft >= 40 && till >= era(w, 40)) { buy(era(w, 40)); startOn(s, rng.int(0, t.marks.length - 1), h); wrote(w, s, `Set ${nm(P(w, h.id)!)} to work on something of the shop's own: ${markOf(s)[0]}`); return; }
  if (k !== 'quiet') { const said = doWork(c, s); if (said) wrote(w, s, said); }
}
/** Now and then one of them takes on something big, and tells him about it afterwards. */
function bigOne(c: Ctx, s: ShopV2, level: number) {
  const { w, rng } = c, last = s.books[s.books.length - 1]; if (!last || s.hands.length < 2 || !rng.chance(0.05)) return; const [what] = rng.pick(tradeOf(s).day.orders), ok = rng.chance(0.4 + level * 0.12 + s.hands.reduce((a, h) => a + h.craft, 0) / s.hands.length / 400), n = Math.round(last.sales * (ok ? 0.3 : 0.08));
  pay(w, n, what); named(s, ok ? 4 : -4); wrote(w, s, ok ? `Took on ${what}, and got it all out of the door` : `Took on ${what}, and it didn't all go`); if (ok) { (s.wall ??= []).push({ d: w.day, t: what }); if (s.wall.length > 9) s.wall.splice(Math.max(0, s.wall.findIndex((q) => !q.best)), 1); }
}
/** What there's any sense in putting by: the next thing it needs, and a bit over. After that he may as well have it. */
const enough = (w: World, s: ShopV2) => { const g = ladder(s)[s.grown ?? 0], y = yearsLeft(w, s); return 1.4 * Math.max(monthOf(w, s) * 2, era(w, 260), g && s.orders === 'build' ? era(w, g.cost) : 0, y !== undefined && y <= 4 ? turnCost(w, s) : 0); };
function tended(c: Ctx, s: ShopV2) {
  const { w, rng } = c, o = orderOf(s); if (!o) return;
  if (!free(w, P(w, s.keeper))) { const p = minder(w, s); if (!p) return; jotShop(w, `${nm(p)} runs ${s.name} now. ${He(p)} has been told what you want.`); }
  while (s.hands.length < need(s)) { const p = hire(c, s); wrote(w, s, `Took on ${nm(p)}`); }
  const net = s.books[s.books.length - 1]?.net ?? 0, keep = (s.till ?? 0) > enough(w, s) ? 0 : Math.round(Math.max(0, net) * o.back); if (keep) { pay(w, -keep, `put back into ${s.name}`); s.till = (s.till ?? 0) + keep; }
  if (isShut(w, s)) return; const level = levelOf(w, s); if (rng.chance(0.3 + level * 0.2)) sees(c, s, o.key); if (o.key !== 'quiet') bigOne(c, s, level);
}
/** A year of it at once, with enough in the tin (the Back Room). */
export function yearOfIt(c: Ctx) { const s = first(c.w)!; s.orders ??= 'build'; if (s.keeper === undefined) minder(c.w, s); for (let i = 0; i < 12; i++) { s.till = Math.max(s.till ?? 0, era(c.w, 400)); tended(c, s); } }
export const wireOrders = () => addMonth(tended);

// ---------------------------------------------------------------- the word to them

const back = (w: World, s: ShopV2) => { if (s.till) pay(w, Math.round(s.till), `what was put by at ${s.name}`); s.till = undefined; s.orders = undefined; if (s === first(w) && !honestOf(w)!.owner) s.keeper = undefined; };
const tell_ = (w: World, s: ShopV2, k: Order) => { s.orders = k; return isAlive(P(w, s.keeper)) && s.keeper !== me(w).id ? P(w, s.keeper) : minder(w, s); };
const pick = (now?: Order) => ORDERS.filter((o) => o.key !== now).map((o) => ({ key: o.key as string, label: o.label, hint: o.hint }));
const TIP = 'Whoever runs it hires, buys, sets the prices and puts money back in, without asking you. It\'s paid for out of what the shop makes. The better they are with people and with figures, the more they get round to.';
acts('ho', {
  orders: {
    label: (z, t) => (shopAt(z.w, t)?.orders ? 'Change their orders' : 'Leave it to somebody'), hint: (z, t) => { const o = shopAt(z.w, t) && orderOf(shopAt(z.w, t)!); return o ? `They've been told: ${small(o.label)}.` : shopAt(z.w, t)?.keeper === undefined ? (settled(z.w, shopAt(z.w, t)!, { keeper: 0 }) < 12 ? 'There isn\'t enough coming in yet to pay somebody to run it. You\'d be out of pocket.' : 'Say what you want from it, and let it tick over. They\'d want paying every month.') : 'Say what you want from it, and let it tick over.'; }, tip: TIP, can: (z, t) => (shopAt(z.w, t) ? undefined : ''),
    subs: (z, t) => { const s = shopAt(z.w, t)!; return [...pick(s.orders), ...(s.orders ? [{ key: 'back', label: s === first(z.w) && !honestOf(z.w)!.owner ? 'Stand in it yourself again' : 'Decide things yourself again', hint: 'You\'d get back whatever has been put by.' }] : [])]; },
    run: (z, t, a) => { const { w } = z, s = shopAt(w, t)!; if (a === 'back') { back(w, s); return 'You hung your coat where you used to. Somebody had moved the nail.'; } const p = tell_(w, s, a as Order), o = orderOf(s)!; return p ? `You told ${nm(p)} what you wanted. ${o.hint} ${He(p)} wrote it on the back of ${p.sex === 'f' ? 'her' : 'his'} hand.` : 'There\'s nobody to leave it to. It\'ll go for whoever you find.'; },
  },
  all: {
    label: 'Tell all of them the same thing', hint: 'Every shop that somebody runs for you.', tip: `${TIP} A new shop is told the same thing.`, can: (z: Z) => ((honestOf(z.w)?.shops.length ?? 0) < 2 ? '' : undefined),
    subs: (z: Z) => [...pick(), ...(honestOf(z.w)!.shops.some((s) => s.orders) ? [{ key: 'back', label: 'Decide everything yourself again', hint: 'You\'d get back whatever has been put by.' }] : [])],
    run: (z: Z, _t: number, a: string) => { const { w } = z, h = honestOf(w)!, mine = h.shops.filter((s) => s.keeper !== undefined || h.owner || s !== first(w)); if (a === 'back') { h.orders = undefined; for (const s of h.shops) if (s.orders) back(w, s); return 'They were all relieved, and one of them was a little hurt.'; } h.orders = a as Order; for (const s of mine) tell_(w, s, h.orders); return `You had them all in on a Sunday, and told them the same thing. ${ORDERS.find((o) => o.key === a)!.hint}`; },
  },
});
/** What the page shows of it. */
export const orderView = (w: World, s: ShopV2) => { const o = orderOf(s), p = P(w, s.keeper); return o && p ? { label: o.label, hint: o.hint, who: p.id, word: LEVEL[levelOf(w, s)], till: Math.round(s.till ?? 0), done: [...(s.done ?? [])].reverse().slice(0, 5).map((x) => ({ d: x.d, t: cap(x.t) })) } : undefined; };
