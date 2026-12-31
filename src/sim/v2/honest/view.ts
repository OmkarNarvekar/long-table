// The pages about a shop, as whoever owns it would see them. What isn't known to him isn't here: whether a rumour is true never leaves the sim.
import { fmtMonth } from '../../calendar';
import { era, isAlive, offers, P, yearOf, cap, type World, type Z } from '../kit';
import type { backView } from './back';
import { GOODS_KEYS, MARKET, SUPPLIER } from './data/markets';
import { POSTS } from './data/posts';
import { GUESTS } from './data/guests';
import { UP } from './data/trades';
import { GOODS, LIKES, PRICE, SIDES, WAGE } from './data/words';
import { envelopeView } from './envelope';
import { kinTo } from './family';
import { has, ladder } from './grow';
import { farWord, markOf } from './known';
import { ears, mainOf, marketOf, priceNow, shockOf, storyOf } from './market';
import { orderView } from './orders';
import { doorway } from './owner';
import { posted, suits, wordFor } from './posts';
import { draws, isShut, limit, need, rate, seats, settled, share, shopActs, tradeOf, wayOf, weather, worth } from './shop';
import { first, honestOf, isHonest } from './state';
import { priceWord, record, roomFor } from './stores';
import { endingWord, yearsLeft } from './turn';
import type { ShopV2, Side } from './types';

type Other = ReturnType<typeof import('../fiddle/fiddle').fiddleView>;
/** Anything else that has something to show on a shop's page adds it here, under a name of its own. */
const MORE: ((z: Z, s: ShopV2) => Record<string, unknown> | undefined)[] = [];
export const addToPage = (f: (typeof MORE)[number]) => { if (!MORE.includes(f)) MORE.push(f); };

const WORDY = (n: number, xs: string[]) => xs[Math.min(xs.length - 1, Math.floor((n / 100) * xs.length))];
const CRAFT = ['Learning', 'Does it well enough', 'Good', 'People ask for them'], GLAD = ['Looking for something else', 'Not very happy', 'Happy enough', 'Wouldn\'t work anywhere else'];

/** Who does what, and how well. */
function people(z: Z, s: ShopV2) {
  const { w } = z, on = posted(w, s), k = P(w, s.keeper);
  return {
    keeper: s.keeper !== undefined && k ? { id: k.id } : undefined, mine: s === first(w) && s.keeper === undefined && !honestOf(w)!.owner, need: need(s),
    hands: s.hands.filter((q) => P(w, q.id)).map((q) => { const job = on.find((x) => x.h === q)?.d; return { id: q.id, kin: kinTo(w, P(w, q.id)!), craft: WORDY(q.craft, CRAFT), glad: WORDY(q.glad, GLAD), low: q.glad < 25, job: job && { key: job.key, label: job.label, tip: job.tip, word: wordFor(suits(w, q, job)), n: Math.round(suits(w, q, job) * 100) }, acts: offers(z, q.id, 'hw.post') }; }),
    empty: POSTS.filter((d) => !on.some((x) => x.d === d)).map((d) => ({ label: d.label, tip: d.tip })),
    regulars: s.regulars.map((r) => ({ id: r.id, likes: LIKES[r.likes].word, glad: WORDY(r.glad, ['Is thinking of going elsewhere', 'Comes in, and says so', 'Wouldn\'t go anywhere else']), low: r.glad < 33 })),
  };
}
function stores(w: World, s: ShopV2) {
  const g = mainOf(s), room = roomFor(s), p = s.from && P(w, s.from.id);
  return { good: MARKET[g].label, now: priceWord(priceNow(w, g)), from: p ? { id: p.id, label: SUPPLIER[s.from!.k].label, line: SUPPLIER[s.from!.k].line } : undefined, room, left: Math.round((s.stock?.left ?? 0) * 10) / 10, fixed: s.fixed && s.fixed.until > w.day ? { until: fmtMonth(s.fixed.until), pct: Math.round(s.fixed.at * 100) } : undefined };
}
function standing(w: World, s: ShopV2) {
  const k = s.known, mark = k ? markOf(s) : undefined, left = yearsLeft(w, s);
  return {
    steps: ladder(s).map((x, i) => ({ label: x.label, desc: x.desc, act: x.act, done: i < has(s).length })),
    known: k && mark ? { mark: cap(mark[0]), line: mark[1], by: k.by, fame: Math.round(k.fame), word: farWord(k.fame), paper: !!k.paper, part: !!k.part } : undefined,
    trying: s.trying ? { mark: cap(markOf(s, s.trying.k)[0]), by: s.trying.by, done: Math.min(99, Math.round(s.trying.done)) } : undefined,
    wall: [...(s.wall ?? [])].reverse().map((x) => ({ y: yearOf(x.d), t: x.t, best: !!x.best })), ending: endingWord(left),
  };
}
/** Every market that he buys from, for the last two years, and what people have told him about them. */
function market(w: World) {
  const h = honestOf(w)!, m = marketOf(w), mine = GOODS_KEYS.filter((g) => h.shops.some((s) => tradeOf(s).buys[g]));
  return {
    rows: mine.map((g) => ({ key: g, label: MARKET[g].label, one: MARKET[g].one, main: h.shops.filter((s) => mainOf(s) === g).map((s) => cap(s.name)), now: Math.round(priceNow(w, g) * 100), word: priceWord(priceNow(w, g)), row: m.p[g] ?? [] })),
    news: m.news.filter((n) => mine.includes(n.g) && (n.on || (n.who !== undefined && isAlive(P(w, n.who))))).map((n) => { const x = shockOf(n); return n.on ? { g: MARKET[n.g].label, t: storyOf(n)[1], when: `It has been like this since ${fmtMonth(n.from)}` } : { g: MARKET[n.g].label, who: n.who, t: `It'll be ${x.to > 1 ? 'dearer' : 'cheaper'}, if it's true`, when: `${cap(fmtMonth(n.from))}, or about then`, record: record(w, n.who!) }; }),
    ears: Object.keys(m.ears).map(Number).filter((id) => isAlive(P(w, id))).map((id) => ({ id, yes: ears(w, id)[0], no: ears(w, id)[1] })).sort((a, b) => b.yes - b.no - (a.yes - a.no)).slice(0, 8),
  };
}
function shopView(z: Z, s: ShopV2) {
  const { w } = z, t = tradeOf(s), sh = share(w, s), last = s.books[s.books.length - 1], room = seats(w, s), next = settled(w, s), staff = offers(z, s.id, ...shopActs.people);
  /** Whoever could be asked, so that they come with their faces. */
  const asked = staff.filter((a) => a.key.startsWith('hf.ask:') || a.key.startsWith('hs.keeper:')).flatMap((a) => (a.subs ?? []).map((x) => ({ id: Number(x.key) })));
  return {
    id: s.id, name: cap(s.name), trade: t.label, hood: w.hoods[s.hood].name, since: yearOf(s.since), way: wayOf(s).label, wayLine: wayOf(s).line, price: PRICE[s.price].label, goods: GOODS[s.goods].label, wage: WAGE[s.wage].label, shut: isShut(w, s) ? Math.ceil((s.shut! - w.day) / 7) : 0, size: ['One room', 'Two rooms', 'The whole ground floor'][s.size - 1], owned: s.owned, worth: Math.round(era(w, worth(w, s))),
    fame: Math.round(s.name_), fameWord: WORDY(s.name_, ['Nobody has heard of it', 'It\'s there if you need it', 'People send their children', 'People cross town for it', 'They tell visitors about it']), custom: Math.round(s.custom), seats: Math.round(room), heading: sh * room > s.custom * 1.04 ? 'More every month' : sh * room < s.custom * 0.96 ? 'Fewer every month' : 'About the same',
    why: draws(w, s).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).map((f) => ({ t: f.t, n: Math.round(f.n * room) })), next: Math.round(era(w, Math.abs(next)) * Math.sign(next)),
    books: last ? { sales: last.sales, goods: last.goods, wages: last.wages, rent: last.rent, tax: last.tax, other: last.other, net: last.net, why: last.why } : undefined,
    ...people(z, s), couldAsk: asked, stores: stores(w, s), ...standing(w, s), ups: s.ups.map((u) => UP[u]?.label ?? u), rival: s.rival ? { name: cap(s.rival.name), found: !!s.rival.found, word: s.rival.hard > 35 ? 'Cheaper than you, and it doesn\'t seem to need the money' : 'Still there' } : undefined,
    order: orderView(w, s), acts: { mind: offers(z, s.id, ...shopActs.mind), day: offers(z, s.id, ...shopActs.day), people: staff, stores: offers(z, s.id, ...shopActs.stores), grow: offers(z, s.id, ...shopActs.grow) }, rivalActs: s === first(w) ? offers(z, 0, 'hh.rival') : [],
    ...Object.assign({}, ...MORE.map((f) => f(z, s))) as { back?: ReturnType<typeof backView>; other?: Other },
  };
}
export function honestView(z: Z) {
  const { w } = z, h = honestOf(w); if (!h || (h.owner && !h.shops.length)) return doorway(z); const y = weather(w);
  return {
    on: isHonest(w), year: yearOf(w.day), owner: !!h.owner, since: yearOf(h.since), weather: y[2], supply: h.supply > 1.2 ? 'Dear, and getting talked about' : h.supply > 1.07 ? 'A little dear' : h.supply < 0.93 ? 'Cheap' : 'What it should be',
    sides: (['city', 'trade', 'street'] as Side[]).map((k) => ({ key: k, label: SIDES[k].label, n: Math.round(h.sides[k]), word: h.sides[k] > 62 ? SIDES[k].high : h.sides[k] < 20 ? SIDES[k].low : SIDES[k].mid })),
    bank: { owed: h.loan ? Math.round(h.loan.owed) : 0, pays: h.loan?.pays ?? 0, credit: Math.round(h.credit), word: WORDY(h.credit, ['They look at your shoes', 'They know your name', 'They\'d lend to you', 'They\'d lend to you over lunch', 'He stands up when you come in']), limit: Math.round(era(w, limit(w))), rate: (rate(w) * 100).toFixed(1), acts: offers(z, 0, 'hs.borrow', 'hs.repay') }, open: offers(z, 0, 'hs.open'), all: offers(z, 0, 'ho.all'),
    shops: h.shops.map((s) => shopView(z, s)), market: market(w),
    table: { sat: h.table.sat !== undefined, asked: h.table.asked.filter((a) => isAlive(P(w, a.id))).map((a) => { const p = P(w, a.id)!, g = GUESTS.find((q) => q.side === a.side && q.is(w, p)) ?? GUESTS.find((q) => q.side === a.side && q.any)!; return { id: a.id, side: SIDES[a.side].label, who: cap(g.who(w, p)), offers: g.offers, heard: g.heard }; }), past: h.table.past.slice(-5).reverse().map((x) => ({ id: x.id, y: yearOf(x.d) })), acts: offers(z, 0, 'ht.sit') },
    envelope: envelopeOn(z), hands: [...h.hands].reverse().slice(0, 40).map((x) => ({ y: yearOf(x.d), t: x.t, crossed: !!x.crossed, out: !!x.out, by: x.crossed && !x.out && x.knows !== undefined && isAlive(P(w, x.knows)) ? x.knows : undefined })), clean: !h.hands.some((x) => x.crossed), handsActs: offers(z, 0, 'hh.leave'), log: [...h.log].reverse().slice(0, 14).map((x) => ({ d: x.d, t: x.t })),
  };
}
function envelopeOn(z: Z) { const v = envelopeView(z); return v && { ...v, police: honestOf(z.w)!.envelope!.police.map((x) => ({ id: x.id })), allies: v.allies.map((a) => ({ ...a, acts: a.acts.length ? offers(z, a.id, 'hn.talk') : [] })), acts: offers(z, 0, ...v.acts) }; }
/** What is said about it on every frame, for the menu. */
export const honestBrief = (w: World) => (honestOf(w) ? { on: isHonest(w), shops: honestOf(w)!.shops.length } : undefined);
