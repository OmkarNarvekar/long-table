// What things cost. Each market has a price that wanders, and now and then something happens to it a long way off. Somebody usually tells him
// first. Some people are nearly always right, and some never are, and the only way to know which is to remember.
import { heard, unheard } from '../../again';
import { newcomer, somebody } from '../../somebody';
import { dateOf } from '../../calendar';
import { He, his, nm } from '../../text';
import type { Goods } from '../../data/shops/kit';
import { anew, free, isAlive, lim, me, P, raise, yearOf, type Ctx, type Person, type World } from '../kit';
import type { Offer } from '../../directors/caller';
import { FAILED, GOODS_KEYS, MARKET, SHOCKS, SUPPLIER, type Shock } from './data/markets';
import { TRADE } from './data/trades';
import { honestOf, jotShop } from './state';
import type { MarketV2, NewsV2, ShopV2 } from './types';

export const marketOf = (w: World): MarketV2 => (honestOf(w)!.market ??= { p: {}, news: [], ears: {}, from: {} });
/** What it costs now, against an ordinary year. */
export const priceNow = (w: World, g: Goods): number => { const x = honestOf(w)?.market?.p[g]; return x?.length ? x[x.length - 1] / 100 : 1; };
export const mainOf = (s: ShopV2): Goods => (Object.entries(TRADE[s.trade].buys) as [Goods, number][]).sort((a, b) => b[1] - a[1])[0][0];
export const shockOf = (n: NewsV2): Shock => SHOCKS.find((x) => x.key === n.k)!;
/** What's told about it, before it comes, when it does, and if it doesn't. */
export const storyOf = (n: NewsV2) => shockOf(n).says[n.i ?? 0] ?? shockOf(n).says[0];
const ways = (x: Shock) => x.says.map((_, i) => i);
/** What the shop pays for what it sells, against an ordinary month: the markets, whoever sends it, a price that was agreed, and how he's thought of. */
export function supplyOf(w: World, s: ShopV2): number {
  const h = honestOf(w)!, main = mainOf(s), d = SUPPLIER[s.from?.k ?? 'plain'] ?? SUPPLIER.plain, own = 1 + (h.supply - 1) * (s.ups.includes('store') ? 0.5 : 1); let n = 0;
  for (const [g, q] of Object.entries(TRADE[s.trade].buys) as [Goods, number][]) { let p = priceNow(w, g); if (g === main) { if (s.fixed && s.fixed.until > w.day) p = s.fixed.at; else if (p > 1 && d.keeps) p = 1 + (p - 1) * d.keeps; } n += p * q; }
  return n * own * d.price;
}
/** How often somebody is right about things. It's his, and it doesn't change. */
const sure = (p: Person) => 0.42 + (((p.id * 2654435761) >>> 0) % 1000) / 1000 * 0.56;
export const ears = (w: World, id: number): [number, number] => honestOf(w)?.market?.ears[id] ?? [0, 0];

/** Three people who'd send it, for each thing that he buys. */
export function suppliers(c: Ctx, g: Goods) {
  const { w, rng } = c, m = marketOf(w), had = (m.from[g] ?? []).filter((x) => isAlive(P(w, x.id))), kinds = Object.keys(SUPPLIER);
  while (had.length < 3) {
    const k = rng.pick(kinds.filter((q) => !had.some((x) => x.k === q))), not = [me(w).id, ...Object.values(m.from).flatMap((l) => l!.map((x) => x.id)), ...had.map((x) => x.id)];
    const p = somebody(c, { age: [26, 62], also: (q) => q.outfitId === null && q.houseId !== me(w).houseId && ['shopkeeper', 'clerk', 'dockworker', 'mechanic', 'teamster'].includes(q.role) }, { hood: me(w).hood, not }) ?? newcomer(c, { role: 'shopkeeper', heritage: rng.pick(w.hoods[me(w).hood].heritage), years: rng.int(28, 58), hood: me(w).hood });
    had.push({ id: p.id, k });
  }
  m.from[g] = had; return had;
}
/** Two ordinary years, so that there's something to look back on. */
function history(c: Ctx) { const m = marketOf(c.w); for (const g of GOODS_KEYS) if (!m.p[g]) { let n = 100; m.p[g] = Array.from({ length: 24 }, () => (n = Math.round(lim(n + (100 - n) * 0.3 + (c.rng.next() - 0.5) * 12, 70, 140)))); } }
export function stockUp(c: Ctx, s: ShopV2) { history(c); const l = suppliers(c, mainOf(s)); if (!s.from || !isAlive(P(c.w, s.from.id))) { const x = l.find((q) => q.k === 'plain') ?? l[0]; s.from = { ...x }; } }

const buying = (w: World) => new Set(honestOf(w)!.shops.flatMap((s) => Object.keys(TRADE[s.trade].buys) as Goods[]));
function newsOf(c: Ctx, x: Shock, g: Goods, who: Person | undefined, real: boolean, ahead: number): NewsV2 {
  const { w, rng } = c, from = w.day + Math.round(ahead * 30.44);
  return { k: x.key, g, from, until: from + Math.round(rng.int(...x.months) * 30.44), real, i: unheard(c, `v2:shock:${x.key}`, ways(x)), ...(who ? { who: who.id } : {}) };
}
function begin(c: Ctx, n: NewsV2) {
  const { w } = c, x = shockOf(n); heard(w, `v2:shock:${n.k}`, ways(x), n.i ?? 0);
  marketOf(w).news.push(n); if (n.who !== undefined && !w.player.auto && honestOf(w)!.shops.some((s) => !s.orders && TRADE[s.trade].buys[n.g])) raise(c, 'v2_h_whisper', { who: n.who, k: n.k, g: n.g, day: n.from });
}
/** Somebody who'd hear things: he works for him, or buys from him, or sends him what he sells. */
const listeners = (w: World) => { const h = honestOf(w)!; return [...new Set([...h.shops.flatMap((s) => [...s.hands.map((x) => x.id), ...s.regulars.map((x) => x.id), ...(s.from ? [s.from.id] : [])])])].map((id) => P(w, id)).filter((p): p is Person => free(w, p)); };
/** What one of them could have heard today, if it's about anything that he buys. What he has been told lately waits its turn, and so does whoever told him last. */
function rumour(c: Ctx, real?: boolean): { n: NewsV2; told: () => void } | undefined {
  const { w, rng } = c, h = honestOf(w)!, m = marketOf(w), mine = buying(w), y = yearOf(w.day), pool = SHOCKS.flatMap((x) => (x.fixed || (x.years && (y < x.years[0] || y > x.years[1])) ? [] : x.on.filter((g) => mine.has(g) && !m.news.some((n) => n.g === g)).map((g) => ({ x, g }))));
  const all = listeners(w), who = all.filter((p) => p.id !== h.had.ear); if (!pool.length || !all.length) return undefined;
  const keys = pool.map((q) => `${q.x.key}.${q.g}`), k = unheard(c, 'v2:shocks', keys), { x, g } = pool[keys.indexOf(k)], p = rng.pick(who.length ? who : all);
  return { n: newsOf(c, x, g, p, real ?? rng.chance(sure(p)), rng.int(1, 2)), told: () => { heard(w, 'v2:shocks', keys, k); h.had.ear = p.id; } };
}
/** One of them hears something today. `real` is what the Back Room wants it to be. */
export function whisper(c: Ctx, real?: boolean): boolean { const x = rumour(c, real); if (x) { x.told(); begin(c, x.n); } return !!x; }
/** The same, for the Director: it's only news once he has been told. */
export function whispers(c: Ctx): Offer[] {
  const { w, rng } = c, h = honestOf(w); if (!h?.market || h.market.news.some((n) => !n.on) || !rng.chance(0.2)) return [];
  const x = rumour(c), n = x?.n; return n && h.shops.some((s) => !s.orders && TRADE[s.trade].buys[n.g]) ? [{ kind: 'v2_h_whisper', with: { who: n.who!, k: n.k, g: n.g, day: n.from }, taken: () => { x.told(); heard(w, `v2:shock:${n.k}`, ways(shockOf(n)), n.i ?? 0); marketOf(w).news.push(n); } }] : [];
}

/** A month of it. */
export function marketMonth(c: Ctx) {
  const { w, rng } = c, m = marketOf(w), mine = buying(w), { y, m: month } = dateOf(w.day);
  for (const x of SHOCKS) if (x.fixed) for (const g of x.on) { const at = (x.fixed[0] - y) * 12 + x.fixed[1] - 1 - month; if (at === 2 && !m.news.some((n) => n.k === x.key && n.g === g)) begin(c, newsOf(c, x, g, mine.has(g) && rng.chance(0.8) ? listeners(w)[0] && rng.pick(listeners(w)) : undefined, true, 2)); }
  for (const n of [...m.news]) {
    const x = shockOf(n), hot = mine.has(n.g);
    if (n.from <= w.day && !n.on) {
      n.on = true; if (n.who !== undefined) { const e = (m.ears[n.who] ??= [0, 0]); e[n.real ? 0 : 1]++; }
      const [, comes, never] = storyOf(n), who = P(w, n.who); if (hot) jotShop(w, n.real ? comes : (never ?? 'It never came to anything.').replace('{his}', who ? his(who) : 'somebody\'s'));
      if (!n.real) { m.news = m.news.filter((q) => q !== n); continue; }
      if (hot && !w.player.auto && x.to > 1.2) { const s = honestOf(w)!.shops.find((q) => !q.orders && q.stock && q.stock.left >= 2 && mainOf(q) === n.g); if (s) raise(c, 'v2_h_shortage', { shop: s.id, k: x.key, g: n.g }); }
    }
    if (n.until < w.day) { m.news = m.news.filter((q) => q !== n); if (hot) jotShop(w, `${MARKET[n.g].is} is coming back to what it was.`); }
  }
  for (const g of GOODS_KEYS) { const now = priceNow(w, g), n = m.news.find((q) => q.g === g && q.on), aim = n ? shockOf(n).to : 1, row = (m.p[g] ??= [100]); row.push(Math.round(lim(now + (aim - now) * (n ? 0.5 : 0.3) + (rng.next() - 0.5) * 0.07, 0.55, 3) * 100)); if (row.length > 24) row.shift(); }
  // something that nobody heard about. What somebody has heard is told when the Director says so (`whispers`)
  if (rng.chance(0.012)) { const pool = SHOCKS.flatMap((x) => (x.fixed || (x.years && (y < x.years[0] || y > x.years[1])) ? [] : x.on.filter((g) => mine.has(g) && !m.news.some((n) => n.g === g)).map((g) => ({ x, g })))); if (pool.length) { const { x, g } = rng.pick(pool); begin(c, newsOf(c, x, g, undefined, true, 0)); } }
  for (const s of honestOf(w)!.shops) {
    stockUp(c, s); if (s.stock && --s.stock.left <= 0) { s.stock = undefined; jotShop(w, `The store room at ${s.name} is empty again.`); }
    if (s.fixed && s.fixed.until <= w.day) { s.fixed = undefined; jotShop(w, `The price that you agreed for ${s.name} has run out.`); }
    const d = SUPPLIER[s.from!.k], p = P(w, s.from!.id); if (d?.fails && p && !s.stock && rng.chance(d.fails)) { s.custom *= 0.95; jotShop(w, anew(c, 'v2:nosupply', FAILED).replace('{n}', nm(p)).replace('{He}', He(p)).replace('{his}', his(p))); }
  }
  const alive = Object.keys(m.ears).filter((id) => isAlive(P(w, Number(id)))); if (alive.length < Object.keys(m.ears).length) m.ears = Object.fromEntries(alive.map((id) => [id, m.ears[Number(id)]]));
}
