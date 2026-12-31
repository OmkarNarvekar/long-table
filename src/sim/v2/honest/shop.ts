// An honest shop: its sums, its month, and everything that can be done with it. Every number that goes into a month is a `Factor` with its
// reason in words, so the page can show how a sum was reached, and what would change if he turned one thing.
import { newcomer, somebody } from '../../somebody';
import { he, He, his, nm } from '../../text';
import { age } from '../../world';
import { acts, anew, cap, era, free, isAlive, lim, me, P, pay, skill, tell, yearOf, $, type Ctx, type Person, type World, type Z } from '../kit';
import { goodIn } from '../day/kit';
import { liveShops, starters, TRADE, UP, UPS, weatherIn, type TradeDef, type WayDef } from './data/trades';
import { PRICE, GOODS, WAGE, LIKES, LEFT, CAME, COUNTER, HIRED } from './data/words';
import { SUPPLIER } from './data/markets';
import { growLifts } from './grow';
import { knownLift, knownMonth, markOf } from './known';
import { marketMonth, stockUp, supplyOf } from './market';
import { gladMonth, walksOut } from './family';
import { posted, postLift, suits } from './posts';
import type { Lift } from '../../data/shops/kit';
import { did, first, honestOf, jotShop, named, newId, shopAt, side } from './state';
import type { Dial, Likes, ShopV2 } from './types';

export const tradeOf = (s: ShopV2): TradeDef => TRADE[s.trade];
export const wayOf = (s: ShopV2): WayDef => tradeOf(s).wayOf(s.way);
export const liveTrades = (w: World) => liveShops(yearOf(w.day));
export const weather = (w: World) => weatherIn(yearOf(w.day));
const month = (w: World) => Math.floor((w.day % 365) / 30.44) + 1;
/** Everything that adds something to a month, with what the page calls it. What it is and how much is its own affair. */
const LIFTS: { t: (w: World, s: ShopV2) => string; of: (w: World, s: ShopV2) => Lift[] }[] = [
  { t: (_w, s) => wayOf(s).label, of: (_w, s) => [wayOf(s)] }, { t: () => 'Signs, lamps and the rest of it', of: (_w, s) => s.ups.map((k) => UP[k]).filter(Boolean).map(({ cost: _once, ...u }) => u) },
  { t: () => 'What it has grown into', of: (_w, s) => growLifts(s) }, { t: (_w, s) => cap(markOf(s)[0]), of: (_w, s) => [knownLift(s)] }, { t: () => 'Who does which job', of: (w, s) => [postLift(w, s)] }, { t: () => 'All the others that want looking after', of: (w) => [{ cost: Math.max(0, (honestOf(w)?.shops.length ?? 1) - 1) * 0.035 }] }, { t: () => 'Who sends it', of: (_w, s) => [{ good: SUPPLIER[s.from?.k ?? 'plain']?.good ?? 0 }] },
];
export const addLift = (x: (typeof LIFTS)[number]) => { if (!LIFTS.includes(x)) LIFTS.push(x); };
const add = (l: Lift[], k: keyof Lift) => l.reduce((a, x) => a + (x[k] ?? 0), 0);
const lifts = (w: World, s: ShopV2) => LIFTS.map((x) => ({ x, l: x.of(w, s) }));
const total = (w: World, s: ShopV2, k: keyof Lift) => lifts(w, s).reduce((a, { l }) => a + add(l, k), 0);
export const seats = (w: World, s: ShopV2) => tradeOf(s).seats(s.size) * (1 + total(w, s, 'reach'));
export const need = (s: ShopV2) => tradeOf(s).needs(s.size);
export const isShut = (w: World, s: ShopV2) => (s.shut ?? 0) > w.day;
export const safety = (w: World, s: ShopV2) => total(w, s, 'safe');
const keeper = (w: World, s: ShopV2) => (s === first(w) && s.keeper === undefined && !honestOf(w)!.owner ? me(w) : P(w, s.keeper));

export interface Factor { t: string; n: number }
/** Anything else in the game that has a say in who comes, or in what a month does to a shop, says so here. The shop never knows who it was. */
const DRAWS: ((w: World, s: ShopV2) => Factor[])[] = [], MONTHS: ((c: Ctx, s: ShopV2) => void)[] = [];
export const addDraw = (f: (typeof DRAWS)[number]) => { if (!DRAWS.includes(f)) DRAWS.push(f); };
export const addMonth = (f: (typeof MONTHS)[number]) => { if (!MONTHS.includes(f)) MONTHS.push(f); };
/** Why as many people come as do, out of everybody who could. */
export function draws(w: World, s: ShopV2): Factor[] {
  const k = keeper(w, s), run = k && free(w, k) ? (skill(k, 'presence') + skill(k, 'acumen')) / 2 : 0, all = lifts(w, s), best = [0.02, 0.1, 0.17][s.goods] + all.reduce((a, { l }) => a + add(l, 'good'), 0);
  return [
    { t: 'People who pass the door', n: 0.12 }, { t: `What you sell, and who makes it`, n: best }, { t: PRICE[s.price].why, n: [0.09, 0, -0.17 + best * 0.4][s.price] },
    { t: 'What people say about you', n: (s.name_ - 40) / 100 * 0.42 }, ...all.map(({ x, l }) => ({ t: x.t(w, s), n: add(l, 'draw') })),
    { t: k === me(w) ? 'You, behind the counter' : k ? `${nm(k)}, who runs it` : 'Nobody is running it', n: run ? (run - 8) * 0.012 : -0.14 }, { t: `Your name in ${w.hoods[s.hood].name}`, n: goodIn(w, s.hood) / 100 * 0.1 },
    ...(s.hands.length < need(s) ? [{ t: 'Too few hands', n: -0.09 * (need(s) - s.hands.length) }] : []), ...(s.rival ? [{ t: `${cap(s.rival.name)}, across the road`, n: -0.05 - s.rival.hard / 100 * (s.price === 0 ? 0.1 : 0.2) * (1 - best * 0.6) }] : []), ...DRAWS.flatMap((f) => f(w, s)),
  ].filter((f) => Math.abs(f.n) >= 0.005);
}
export const share = (w: World, s: ShopV2) => lim(draws(w, s).reduce((a, f) => a + f.n, 0), 0.03, 0.96);
/** A month's sums, for as many households as buy there. */
export function sums(w: World, s: ShopV2, custom = s.custom) {
  const t = tradeOf(s), h = honestOf(w)!, own = h.shops.some((x) => x !== s && !isShut(w, x) && tradeOf(x).feeds?.includes(s.trade));
  return { ...t.month({
    custom, year: yearOf(w.day), price: s.price, goods: s.goods, wage: s.wage, size: s.size, owned: s.owned, hands: s.hands.length, keeper: s.keeper !== undefined, supply: s.stock ? 0 : supplyOf(w, s), mood: weather(w)[1],
    best: t.best.includes(month(w)), shut: isShut(w, s), spend: total(w, s, 'spend'), save: Math.min(0.42, total(w, s, 'save') + (own ? 0.08 : 0)), run: total(w, s, 'run'), cost: total(w, s, 'cost'),
  }), own };
}
/** What a month would come to once everybody had got used to a change. */
export const settled = (w: World, s: ShopV2, change: Partial<ShopV2> = {}) => { const x = { ...s, stock: undefined, ...change }; return sums(w, x, share(w, x) * seats(w, x)).net; };
const real = (w: World, n: number) => Math.sign(n) * era(w, Math.abs(n));
export const worth = (w: World, s: ShopV2) => Math.max(260, settled(w, { ...s, rival: undefined, shut: undefined }) * 20) + (s.owned ? 1500 * s.size : 0);

/** Somebody to work there, from the street if there is anybody. */
export function hire(c: Ctx, s: ShopV2, years: [number, number] = [18, 52]): Person {
  const { w, rng } = c, t = tradeOf(s), busy = new Set(honestOf(w)!.shops.flatMap((x) => x.hands.map((h) => h.id)));
  const p = somebody(c, { age: years, also: (q) => q.hood === s.hood && q.outfitId === null && !busy.has(q.id) && ['clerk', 'shopkeeper', 'baker', 'seamstress', 'dockworker', 'laborer', 'factory', 'waiter', 'waitress', 'maid', 'cook', 'idle', 'homemaker', t.role].includes(q.role) }, { hood: s.hood, not: [me(w).id] }) ?? newcomer(c, { role: t.role, heritage: rng.pick(w.hoods[s.hood].heritage), years: rng.int(...years), hood: s.hood });
  if (['idle', 'dockworker', 'laborer', 'factory', 'waiter', 'waitress', 'maid', 'cook'].includes(p.role)) p.role = t.role; s.hands.push({ id: p.id, craft: rng.int(28, 58), glad: 55 }); return p;
}
export function meetRegular(c: Ctx, s: ShopV2): Person | undefined {
  const { w, rng } = c, had = new Set([...s.regulars.map((r) => r.id), ...s.hands.map((h) => h.id)]), p = somebody(c, { age: [19, 84], also: (q) => q.hood === s.hood && !had.has(q.id) && q.houseId !== me(w).houseId }, { hood: s.hood, not: [me(w).id] });
  if (p) s.regulars.push({ id: p.id, likes: rng.pick(['price', 'goods', 'kind', 'quick'] as Likes[]), glad: 52, since: w.day }); return p;
}
export function open(c: Ctx, trade: string, hood: number, o: { ready?: number } = {}): ShopV2 {
  const { w, rng } = c, t = TRADE[trade], h = honestOf(w)!, used = new Set(h.shops.map((s) => s.venue)), at = t.hosts.map((k) => w.venues.find((v) => v.kind === k && v.hood === hood && !v.racket && v.owner === undefined && !used.has(v.id))).find(Boolean);
  const s: ShopV2 = { id: newId(w), trade, name: rng.pick(t.names).replace('{last}', me(w).last), hood, venue: at?.id, since: w.day, price: 1, goods: 1, wage: 1, way: t.ways[0].key, name_: 34 + (o.ready ?? 0), custom: 0, hands: [], regulars: [], ups: [], size: 1, owned: false, books: [] };
  for (let n = 0, was = s.name; h.shops.some((x) => x.name === s.name); n++) s.name = `${was} ${['Too', 'Three', 'Four', 'Five', 'Six'][n] ?? n + 2}`;
  h.shops.push(s); while (s.hands.length < need(s)) hire(c, s); for (let i = 0; i < 4; i++) meetRegular(c, s); s.custom = share(w, s) * seats(w, s) * (o.ready ? 0.8 : 0.45); if (at) at.proprietor = me(w).id; stockUp(c, s); return s;
}

// ---------------------------------------------------------------- the month

export function shopMonth(c: Ctx) {
  const { w, rng } = c, h = honestOf(w)!; h.supply = lim(h.supply + (1 - h.supply) * 0.22 + (rng.next() - 0.5) * 0.03, 0.7, 2.4); marketMonth(c);
  for (const s of [...h.shops]) {
    const t = tradeOf(s), before = s.custom, why: string[] = [];
    s.hands = s.hands.filter((x) => { const p = P(w, x.id); if (isAlive(p) && p.outfitId === null && age(w, p) < 74 && x.glad > 6) return true; if (p && isAlive(p) && p.outfitId === null && x.glad <= 6 && walksOut(w, s, p)) return false; if (p) jotShop(w, isAlive(p) ? (x.glad <= 6 ? `${nm(p)} has left ${s.name}. ${He(p)} said it was the wages, and then ${he(p)} said the rest.` : `${nm(p)} doesn't work at ${s.name} any more.`) : `${nm(p)} has died. ${cap(his(p))} apron is still on the hook at ${s.name}.`); return false; });
    if (s.keeper !== undefined && !free(w, P(w, s.keeper))) { s.keeper = undefined; jotShop(w, `There's nobody running ${s.name}.`); }
    for (const x of s.hands) { x.craft = lim(x.craft + (100 - x.craft) * 0.006); x.glad = lim(x.glad + gladMonth(w, s, x)); }
    const jobs = posted(w, s), good = (k: string) => Math.max(0, ...jobs.filter((q) => q.d.month === k).map((q) => suits(w, q.h, q.d))), warm = good('regulars') * 1.6; h.credit = lim(h.credit + good('credit') * 0.3);
    // the ones he knows by name
    for (const r of [...s.regulars]) {
      const p = P(w, r.id); if (!isAlive(p) || p.hood !== s.hood) { s.regulars = s.regulars.filter((q) => q !== r); if (p && !isAlive(p)) why.push(`${nm(p)} has died`); continue; }
      r.glad = lim(r.glad + 0.4 + warm + { price: [3, 0, -5][s.price], goods: [-5, 0.5, 3][s.goods], kind: s.name_ > 55 ? 2 : s.name_ < 30 ? -3 : 0, quick: s.hands.length < need(s) ? -5 : 1 }[r.likes]);
      if (r.glad < 16) { s.regulars = s.regulars.filter((q) => q !== r); named(s, -1.5); s.custom *= 0.985; const l = anew(c, `v2:left:${r.likes}`, LEFT[r.likes]).replace('{n}', nm(p)); why.push(l); jotShop(w, l); }
    }
    if (s.regulars.length < 6 && rng.chance(0.12 + s.name_ / 300)) { const p = meetRegular(c, s); if (p) jotShop(w, anew(c, 'v2:came', CAME).replace('{n}', nm(p)).replace('{shop}', s.name)); }
    const best = s.goods * 0.6 + s.hands.reduce((a, x) => a + x.craft, 0) / Math.max(1, s.hands.length) / 100; s.name_ = lim(s.name_ + (30 + best * 32 - (s.price === 2 ? 9 : s.price === 0 ? -4 : 0) - s.name_) * 0.035);
    if (!isShut(w, s)) s.custom += (share(w, s) * seats(w, s) - s.custom) * 0.15;
    const x = sums(w, s), y = weather(w); const dear = supplyOf(w, s); if (s.stock) why.push('What you sold came out of the store room'); else if (dear > 1.12) why.push(`${cap(t.stuff)} costs ${Math.round((dear - 1) * 100)}% more than it should`); else if (dear < 0.88) why.push(`${cap(t.stuff)} costs ${Math.round((1 - dear) * 100)}% less than usual`); if (y[1] < 0.9) why.push(y[2]); if (t.best.includes(month(w))) why.push('It\'s one of your good months'); if (isShut(w, s)) why.push('You were shut');
    if (s.rival) { s.rival.hard = lim(s.rival.hard + (s.rival.by === undefined ? -1.6 : 0.3)); if (s.rival.hard < 8) { jotShop(w, `${cap(s.rival.name)} has shut. There's a rectangle on the wall where the sign was.`); s.rival = undefined; } else why.push(`${cap(s.rival.name)} is cheaper than you`); }
    const m = { d: w.day, sales: real(w, x.sales), goods: real(w, x.goods), wages: real(w, x.wages), rent: real(w, x.rent), tax: real(w, x.tax), other: real(w, x.other), net: real(w, x.net), custom: Math.round(s.custom), why: why.slice(0, 4) };
    if (Math.abs(s.custom - before) > before * 0.06) why.push(s.custom > before ? 'More people came than last month' : 'Fewer people came than last month');
    s.books.push(m); if (s.books.length > 24) s.books.shift(); pay(w, m.net, s.name); for (const f of MONTHS) f(c, s); knownMonth(c, s);
  }
  bank(c);
}
/** The bank wants its money, and lends to people whose books it can read. */
function bank(c: Ctx) {
  const { w } = c, h = honestOf(w)!, l = h.loan, p = me(w); if (!l) { h.credit = lim(h.credit + 0.35); }
  else {
    l.owed *= 1 + rate(w) / 12; const n = Math.min(l.owed, l.pays);
    if (p.wealth >= n) { pay(w, -n, 'the bank'); l.owed -= n; l.missed = 0; h.credit = lim(h.credit + 0.8); if (l.owed < 1) { h.loan = undefined; h.credit = lim(h.credit + 8); did(w, 'Paid back a bank, to the day.'); tell(c, 'The bank has given you the paper back', 'He stamped it twice, and then he turned it round so that you could see. The loan is paid. He asked after your mother, and said that if you ever wanted another one, his door sticks and you should push.'); } }
    else if (++l.missed >= 5 && h.shops.length) { const s = h.shops[h.shops.length - 1], got = era(w, worth(w, s)); close(w, s); l.owed -= got; h.credit = lim(h.credit - 25); l.missed = 0; if (l.owed < 1) h.loan = undefined; tell(c, `They've taken ${s.name}`, `Two men came with a list, and were very polite about the scales. The bank has sold it for ${$(got)}. ${h.shops.length ? 'It was that one or all of them.' : 'Somebody from the street has offered you a stall on Saturdays. You fed her children in the winter, and she hasn\'t said so.'}`); }
    else if (l.missed === 1 || l.missed === 3) { h.credit = lim(h.credit - 5); jotShop(w, 'You couldn\'t pay the bank this month. He was kind about it, and wrote it down.'); }
  }
  // he's never left with nothing at all: the street has a stall for somebody it knows
  if (!h.shops.length && !h.owner && p.wealth >= era(w, 90)) { const s = open(c, starters(yearOf(w.day))[0].key, p.hood); s.name = 'The Saturday stall'; pay(w, -era(w, 90), 'a stall'); s.custom *= 0.5; }
}
export const rate = (w: World) => lim(0.1 - (honestOf(w)?.credit ?? 0) * 0.0005, 0.045, 0.1);
export const limit = (w: World) => { const h = honestOf(w)!; return Math.max(0, h.shops.reduce((a, s) => a + Math.max(0, settled(w, s)), 0) * (4 + h.credit * 0.12) + (h.credit > 25 ? 400 : 0)); };
export const close = (w: World, s: ShopV2) => { const h = honestOf(w)!; h.shops = h.shops.filter((x) => x !== s); const v = w.venues.find((q) => q.id === s.venue); if (v && v.proprietor === me(w).id) v.proprietor = undefined; };

// ---------------------------------------------------------------- what can be pressed

const X = (z: Z, t: number) => shopAt(z.w, t)!, has = (z: Z, t: number) => (shopAt(z.w, t) ? undefined : '');
const guess = (z: Z, s: ShopV2, ch: Partial<ShopV2>) => { const n = settled(z.w, s, ch) - settled(z.w, s); return Math.abs(n) < 3 ? 'About the same money, once people are used to it.' : `About ${$(era(z.w, Math.abs(n)))} a month ${n > 0 ? 'more' : 'less'}, once people are used to it.`; };
const dial = (k: 'price' | 'goods' | 'wage', words: { label: string; hint: string; done: string }[], label: string, hint: string, tip: string) => ({
  label, hint, tip, can: has, subs: (z: Z, t: number) => words.map((x, i) => ({ key: String(i), label: x.label, hint: X(z, t)[k] === i ? 'As it is now.' : `${x.hint} ${guess(z, X(z, t), { [k]: i as Dial })}` })).filter((_x, i) => X(z, t)[k] !== i),
  run: (z: Z, t: number, a: string) => { const s = X(z, t); s[k] = Number(a) as Dial; if (k === 'wage') for (const h of s.hands) h.glad = lim(h.glad + (Number(a) - 1) * 8); return words[Number(a)].done; },
});
const NEW = 950;
acts('hs', {
  counter: { label: 'Stand behind the counter', hint: 'Talk to people, and find out how it\'s going.', hours: 3, tip: 'Whoever is in the shop that day gets to know you. It adds to what people say about the place.', can: (z, t) => has(z, t) ?? (isShut(z.w, X(z, t)) ? 'It\'s shut.' : undefined),
    run: (z, t) => { const s = X(z, t), r = s.regulars.length ? z.rng.pick(s.regulars) : undefined, p = r && P(z.w, r.id); named(s, 1.4 + Math.max(0, skill(z.me, 'presence') - 8) * 0.15); if (r) r.glad = lim(r.glad + 9); if (!p) return 'Nobody that you know came in. By the end of the day you knew nine of them.'; return `${anew(z.c, 'v2:counter', COUNTER).replace(/\{n\}/g, nm(p)).replace(/\{he\}/g, he(p)).replace(/\{He\}/g, He(p)).replace(/\{his\}/g, his(p))} ${LIKES[r!.likes].told.replace('{He}', He(p))}`; } },
  price: dial('price', PRICE, 'Change the prices', 'What you charge, against what the street charges.', 'Lower prices bring people in and leave less from each. Higher prices need something worth paying for.'),
  goods: dial('goods', GOODS, 'Change what you buy', 'What goes into it.', 'The best costs a fifth more, and people talk about it.'),
  wage: dial('wage', WAGE, 'Change the wages', 'What you pay the people who work there.', 'People who are paid well stay, and get better at it every year. Somebody who leaves takes that with them.'),
  way: { label: 'Run it another way', hint: 'There are three ways to run any trade.', can: has, tip: 'Each way brings different people. You can change it whenever you like.', subs: (z, t) => { const s = X(z, t); return tradeOf(s).ways.filter((x) => x.key !== s.way).map((x) => ({ key: x.key, label: x.label, hint: `${x.line} ${guess(z, s, { way: x.key })}` })); }, run: (z, t, a) => { const s = X(z, t); s.way = a; return `${wayOf(s).line} You start on Monday.`; } },
  add: { label: 'Add something', hint: 'A sign, a shutter, a van.', can: has, subs: (z, t) => { const s = X(z, t), y = yearOf(z.w.day); return UPS.filter((u) => !s.ups.includes(u.key) && (u.from ?? 0) <= y && (u.to ?? 9999) >= y && (!u.only || tradeOf(s).isA(u.only))).map((u) => ({ key: u.key, label: `${u.label}: ${$(era(z.w, u.cost))}`, hint: `${u.line} ${u.safe && u.safe > 0 && !u.draw ? 'It helps on a bad night.' : guess(z, s, { ups: [...s.ups, u.key] })}` })); },
    run: (z, t, a) => { const u = UP[a], n = era(z.w, u.cost); if (z.me.wealth < n) return `You haven't got ${$(n)}.`; pay(z.w, -n, u.label.toLowerCase()); X(z, t).ups.push(a); return u.line; } },
  hire: { label: 'Take somebody on', hint: 'Whoever is looking for work on the street.', hours: 1, tip: 'You get whoever turns up, and you can\'t choose. To ask for somebody by name, ask one of the family.', can: (z, t) => has(z, t) ?? (X(z, t).hands.length >= need(X(z, t)) + 1 ? '' : undefined), run: (z, t) => { const s = X(z, t), p = hire(z.c, s); return anew(z.c, 'v2:hired', HIRED).replace(/\{n\}/g, nm(p)).replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{his\}/g, his(p)); } },
  keeper: { label: 'Have somebody run it', hint: 'So that you don\'t have to be there. They\'re paid for it.', hours: 1, tip: 'Every shop after the first needs somebody to run it. How well they do depends on their presence and their acumen.', can: has,
    subs: (z, t) => { const s = X(z, t), kin = Object.values(z.w.people).filter((p) => free(z.w, p) && p.outfitId === null && p.houseId === z.me.houseId && p.id !== z.me.id && age(z.w, p) >= 18 && age(z.w, p) < 70), taken = new Set(honestOf(z.w)!.shops.map((x) => x.keeper)); return [...new Set([...kin, ...s.hands.map((h) => P(z.w, h.id)!)])].filter((p) => p && !taken.has(p.id)).slice(0, 9).map((p) => { const n = (skill(p, 'presence') + skill(p, 'acumen')) / 2; return { key: String(p.id), label: nm(p), hint: `${p.houseId === z.me.houseId ? 'Family. ' : 'Works there already. '}${n >= 12 ? 'Would be very good at it.' : n >= 9 ? 'Would do it well enough.' : 'Would find it hard.'}` }; }); },
    run: (z, t, a) => { const s = X(z, t), p = P(z.w, Number(a))!; s.keeper = p.id; const h = s.hands.find((x) => x.id === p.id); if (h) h.glad = lim(h.glad + 20); return `${nm(p)} has the keys to ${s.name}. ${He(p)} has already moved the till.`; } },
  bigger: { label: 'Knock through next door', hint: 'Room for a good many more people, and two more to serve them.', price: (z, t) => { const s = shopAt(z.w, t); return s ? era(z.w, s.size === 1 ? 1500 : 6200) : 0; }, can: (z, t) => { const s = shopAt(z.w, t); return !s || s.size === 3 ? '' : s.custom < seats(z.w, s) * 0.5 ? 'You don\'t fill the room you\'ve got yet.' : undefined; }, run: (z, t) => { const s = X(z, t); s.size++; while (s.hands.length < need(s)) hire(z.c, s); return 'It took eleven days and a great deal of plaster. Somebody had written on the wall behind the wall, in 1884. You left a piece of it showing.'; } },
  buy: { label: 'Buy the building', hint: 'No more rent, and nobody can put you out.', price: (z, t) => { const s = shopAt(z.w, t); return s ? era(z.w, 1900 * s.size) : 0; }, tip: 'A landlord can sell you to somebody else. If you own the walls, he can\'t.', can: (z, t) => { const s = shopAt(z.w, t); return !s || s.owned ? '' : undefined; }, run: (z, t) => { X(z, t).owned = true; did(z.w, 'Owns the walls round the shop.'); return 'The landlord kept you standing for a while, out of habit. Then he got up and gave you the chair.'; } },
  sell: { label: 'Sell it', hint: 'To somebody who has plans for it.', hard: true, can: has, run: (z, t) => { const s = X(z, t), n = era(z.w, worth(z.w, s)) + Math.round(s.till ?? 0); close(z.w, s); pay(z.w, n, `${s.name}, sold`); return `You got ${$(n)} for ${s.name}. He's going to change the colour. You told him about the step.`; } },
  open: { label: 'Open another shop', hint: 'In another street, or another trade.', hours: 3, price: (z) => era(z.w, NEW * (1 + Math.max(0, (honestOf(z.w)?.shops.length ?? 1) - 1) * 1.3)), tip: 'It takes about a year for people to find it, and each one costs more to open than the last. Somebody has to run it for you. Some trades supply others, and that saves money at both ends.', can: (z) => { const h = honestOf(z.w); return !h ? '' : h.shops.some((s) => s.keeper === undefined && !s.orders && (h.owner || s !== first(z.w))) ? 'One of yours has nobody running it already.' : undefined; },
    subs: (z) => { const h = honestOf(z.w)!, hoods = [z.me.hood, ...z.w.hoods.map((x) => x.id)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3); return liveTrades(z.w).filter((t) => !h.shops.some((s) => s.trade === t.key && s.hood === hoods[0])).slice(0, 7).map((t, i) => { const at = hoods[i % hoods.length], fed = h.shops.some((s) => tradeOf(s).feeds?.includes(t.key)); return { key: `${t.key}:${at}`, label: `${t.label}, in ${z.w.hoods[at].name}`, hint: `It needs ${t.hands} to run it.${fed ? ' One of yours would supply it.' : ''}` }; }); },
    run: (z, _t, a) => { const [k, hood] = a.split(':'), s = open(z.c, k, Number(hood)), h = honestOf(z.w)!; const p = s.hands[0]; side(z.w, 'trade', 4); if (h.orders) s.orders = h.orders; return `${cap(s.name)} opened on a Thursday. ${nm(P(z.w, p.id)!)} was there before you, on the step, with a broom. ${s.orders ? 'Somebody will be running it by the end of the month, the way that you run the others.' : 'It needs somebody to run it.'}`; } },
  borrow: { label: 'Borrow from the bank', hint: 'They\'ll want to see the books.', hours: 1, tip: 'What they\'ll lend depends on what you earn and on how long they\'ve known you. A crook can\'t do this at all, because he has no books that he\'d show to anybody.', can: (z) => { const h = honestOf(z.w); return !h ? '' : h.owner ? 'He\'d want to know where the rest of it came from.' : h.loan ? 'You owe them already.' : limit(z.w) < 150 ? 'They don\'t know you well enough yet.' : undefined; },
    subs: (z) => [0.35, 0.65, 1].map((q) => { const n = Math.round(limit(z.w) * q / 50) * 50; return { key: String(n), label: $(era(z.w, n)), hint: `${$(era(z.w, n / 40))} a month, at ${(rate(z.w) * 100).toFixed(1)}%.` }; }), run: (z, _t, a) => { const n = era(z.w, Number(a)); honestOf(z.w)!.loan = { owed: n, pays: Math.max(5, Math.round(n / 40)), since: z.w.day, missed: 0 }; pay(z.w, n, 'the bank'); side(z.w, 'trade', 2); return 'He read your books with a pencil behind his ear and never took it down. That\'s a good sign, he said. It\'s when he takes it down.'; } },
  repay: { label: 'Pay the bank off', hint: 'All of it, today.', price: (z) => Math.round(honestOf(z.w)?.loan?.owed ?? 0), can: (z) => (honestOf(z.w)?.loan ? undefined : ''), run: (z) => { const h = honestOf(z.w)!; h.loan = undefined; h.credit = lim(h.credit + 10); did(z.w, 'Paid back a bank before it asked.'); return 'He looked almost sorry. He\'d enjoyed the visits.'; } },
});
/** What can be done with a shop, by the part of the page that it's on. */
export const shopActs = { day: ['hs.counter', 'hg.work', 'hs.price', 'hs.way', 'bd.ask'], mind: ['ho.orders'], people: ['hs.hire', 'hf.ask', 'hs.keeper', 'hs.wage'], stores: ['hs.goods', 'hm.stock', 'hm.fix', 'hm.from'], grow: ['hg.grow', 'hk.try', 'hs.add', 'hs.bigger', 'hs.buy', 'hs.branch', 'hs.turn', 'hs.sell'] };
