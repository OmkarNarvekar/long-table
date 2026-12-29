// The store room: buying ahead, agreeing a price, choosing who sends it, and what he does with a cellar full of something that nobody else
// has got. The prices themselves are in market.ts.
import type { Goods } from '../../data/shops/kit';
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { director } from '../../director';
import { PersonPart } from '../../directors/parts';
import { evOpt as opt } from '../../events';
import { He, he, nm } from '../../text';
import { fmtMonth } from '../../calendar';
import { remember } from '../../world';
import { acts, cap, era, free, isAlive, lim, me, P, pay, skill, $, type World, type Z } from '../kit';
import { MARKET, SUPPLIER } from './data/markets';
import { ears, mainOf, marketOf, priceNow, shockOf } from './market';
import { sums, tradeOf } from './shop';
import { did, honestOf, jotShop, named, shopAt, side } from './state';
import type { NewsV2, ShopV2 } from './types';

/** What a month of it costs today, in the money of the day. */
export const monthOf = (w: World, s: ShopV2) => era(w, sums(w, { ...s, stock: undefined, fixed: undefined, shut: undefined }).goods);
/** How many months there's room for. What's made every morning out of fresh things won't keep for long. */
export const roomFor = (s: ShopV2) => (!tradeOf(s).isA('shelf') ? 0 : s.ups.includes('store') ? (tradeOf(s).isA('food') ? 8 : 12) : 3);
/** In the cellar, at today's price. Whoever is paying has paid. */
export const putBy = (w: World, s: ShopV2, n: number) => { const had = s.stock, at = priceNow(w, mainOf(s)); s.stock = { left: (had?.left ?? 0) + n, at: had ? (had.at * had.left + at * n) / (had.left + n) : at }; };
const lay = (w: World, s: ShopV2, n: number) => { pay(w, -monthOf(w, s) * n, `${MARKET[mainOf(s)].one}, for ${n} months`); putBy(w, s, n); };
const word = (p: number) => (p > 1.6 ? 'Twice what it should be, or near it' : p > 1.25 ? 'Very dear' : p > 1.08 ? 'Dear' : p < 0.78 ? 'Very cheap' : p < 0.93 ? 'Cheap' : 'What it usually is');
export const priceWord = word;
const agree = (w: World, s: ShopV2) => { s.fixed = { at: priceNow(w, mainOf(s)) * 1.04, until: w.day + 365 }; };
/** What's known about whoever is telling him. */
export function record(w: World, id: number): string {
  const p = P(w, id)!, [yes, no] = ears(w, id), n = (k: number) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`);
  return !yes && !no ? `${He(p)} has never told you anything like this before` : !no ? `${He(p)} has told you a thing of this sort ${n(yes)} before, and ${he(p)} was right` : !yes ? `${He(p)} has told you a thing of this sort ${n(no)} before, and nothing came of it` : `${He(p)} has been right ${n(yes)} and wrong ${n(no)}`;
}
const shopBuying = (w: World, g: Goods) => { const l = honestOf(w)!.shops; return l.find((s) => mainOf(s) === g) ?? l.find((s) => tradeOf(s).buys[g]); };

// ---------------------------------------------------------------- what he's told, and what he does when there isn't any

/** A letter about something that there may be a great deal of, or none. */
class OfTheTrade extends Live<{ g: Goods; s: ShopV2 | undefined; n: NewsV2 | undefined }> {
  constructor(id: string, def: LiveDef<{ g: Goods; s: ShopV2 | undefined; n: NewsV2 | undefined }>, private readonly find: (s: Stage, g: Goods) => { s: ShopV2 | undefined; n: NewsV2 | undefined }) { super(id, { waits: null, stamp: 'THE SHOP', art: 'paper', ...def }); }
  protected matter(s: Stage) { const g = s.x.g as Goods; return { g, ...this.find(s, g) }; }
}
const it = (g: Goods) => MARKET[g].label.replace(/ and .*/, '');

const WHISPER = new OfTheTrade('v2_h_whisper', {
  cast: { who: new PersonPart({ age: [0, 130], anywhere: true }) },
  title: (s, { g }) => `${s.p('who')?.first ?? 'Somebody'} has heard something about ${MARKET[g].one}`,
  words: ({ w, x }, { g, n }) => { const p = P(w, Number(x.who))!; return `${nm(p)} waited until there was nobody else in, and then ${he(p)} told you. ${n ? shockOf(n).told.replace(/\bHe\b/g, He(p)).replace(/\bhe\b/g, he(p)) : ''}\n\nIt would be ${fmtMonth(Number(x.day))}, or about then. ${record(w, p.id)}. ${it(g)} is ${word(priceNow(w, g)).toLowerCase()} today.`; },
  choices: ({ w }, { g, s, n }) => {
    const up = !n || shockOf(n).to >= 1, room = s && mainOf(s) === g ? roomFor(s) - (s.stock?.left ?? 0) : 0, one = s ? monthOf(w, s) : 0, buy = (m: number) => { const short = me(w).wealth < one * m; return opt(`buy${m}`, `Buy ${m} months of it for ${s!.name}`, `${$(one * m)}, today.${short ? ' You haven\'t got it.' : ''}`, short ? 'You haven\'t got it.' : undefined); };
    return [
      ...(up && room >= 3 ? [buy(3)] : []), ...(up && room >= 6 ? [buy(6)] : []),
      ...(up && s && mainOf(s) === g && !s.fixed ? [opt('fix', 'Agree a price for the year', 'Four per cent more than it is today, whatever happens. If it falls, you\'ll still be paying it.')] : []),
      opt('ask', 'Ask somebody who\'d know', 'It goes by your acumen. You might be told the truth, and you might be told what people say.'),
      opt('no', '"I\'ll bear it in mind."', up ? 'You\'ve heard things before.' : 'If it\'s true, it\'ll be cheaper soon. There\'s nothing to do but wait.'),
    ];
  },
  auto: 'no',
  chosen: ({ w, rng, x }, { s, n }, k) => {
    const p = P(w, Number(x.who))!;
    if (k.startsWith('buy') && s) { const m = Number(k.slice(3)); lay(w, s, m); return `It took ${m === 3 ? 'the whole of a Sunday' : 'two Sundays, and a neighbour\'s cellar'} to get it all in. You can't open the back door any more. ${p.first} carried some of it.`; }
    if (k === 'fix' && s) { agree(w, s); return 'You shook hands on it, in a yard, and he wrote it on the wall. That\'s how he does it. There are prices on that wall from before the war.'; }
    if (k === 'ask' && n) {
      if (!rng.chance(lim(0.32 + skill(me(w), 'acumen') * 0.04, 0.3, 0.92))) return 'You asked three people. One had heard it, one hadn\'t, and the third had heard it from the first.';
      return n.real ? 'You rang somebody who\'d know, and he said nothing for so long that you thought the line had gone. "Who told you?" he said. You can still buy: it\'s under the store room.' : 'You rang somebody who\'d know. He laughed until he had to put the telephone down. There\'s nothing in it.';
    }
    return `"Well," ${he(p)} said. "I've told you."`;
  },
}, ({ w, x }, g) => ({ s: shopBuying(w, g), n: marketOf(w).news.find((q) => q.g === g && q.k === x.k) }));

/** Half of what's in the cellar, and what it would fetch. */
const half = (w: World, s: ShopV2) => { const n = Math.floor((s.stock?.left ?? 0) / 2); return { n, cost: monthOf(w, s) * n }; };
const rise = (n: NewsV2 | undefined) => (n ? shockOf(n).to : 1.4);
const SHORTAGE = new OfTheTrade('v2_h_shortage', {
  title: (_s, { g }) => `There isn't any ${MARKET[g].one}, and you've got a cellar full`,
  words: (_s, { s, n }) => `${n ? shockOf(n).comes : ''} You're standing in ${s?.name ?? 'the shop'} with your back against ${Math.round(s?.stock?.left ?? 0)} months of it.\n\nBy ten o'clock there were four other shopkeepers in the road outside, not looking at each other. They know. One of them has brought his hat to hold.`,
  choices: ({ w }, { s, n }) => (s && half(w, s).n > 0 ? [
    opt('dear', 'Sell half of it to whoever pays most', `About ${$(half(w, s).cost * rise(n) * 1.15)}. They'd pay it. They'd tell their children about it.`),
    opt('fair', 'Let them have half, for what you paid', 'You\'d make nothing. The whole street would owe you something, and people don\'t forget who it was.'),
    opt('keep', 'Say that you\'re sorry, and shut the door', 'You\'d be the only one open. You\'d have it all to yourself for months.'),
  ] : [opt('keep', 'Shut the door', 'It\'s nearly gone in any case.')]),
  auto: 'keep',
  chosen: ({ w }, { g, s, n }, k) => {
    if (!s?.stock) return 'It had all gone by the time that you looked.';
    const h = half(w, s);
    if (k === 'dear') { s.stock.left -= h.n; pay(w, h.cost * rise(n) * 1.15, `${MARKET[g].one}, at today's price`); side(w, 'trade', -16); named(s, -9); did(w, 'Sold what the street needed for what the street would pay.'); return 'They bid for it in the road, in their good coats. One of them paid with his wife\'s ring, and you gave him change.'; }
    if (k === 'fair') {
      s.stock.left -= h.n; pay(w, h.cost * (s.stock.at / Math.max(0.5, priceNow(w, g))), `${MARKET[g].one}, at what it cost`); side(w, 'trade', 26); side(w, 'city', 4); named(s, 9); did(w, 'Kept the whole street open through a shortage, and made nothing on it.');
      for (const q of Object.values(w.people).filter((p) => isAlive(p) && p.hood === s.hood && ['shopkeeper', 'baker'].includes(p.role)).slice(0, 4)) remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_h_cheap', w: 22 });
      return 'You weighed it out on the step. Nobody said much. A man who hasn\'t spoken to you since you opened carried the sacks for the others, and then his own, and shook your hand with the wrong one, because the right one was white.';
    }
    s.custom *= 1.16; side(w, 'trade', -5); return 'You had a queue to the corner by Thursday, and most of them were other people\'s customers. Some of them will stay.';
  },
}, ({ w, x }, g) => ({ s: shopAt(w, Number(x.shop)), n: marketOf(w).news.find((q) => q.g === g && !!q.on) }));

export function wireStores() { director.add(WHISPER, SHORTAGE); }

const S = (z: Z, t: number) => shopAt(z.w, t);
acts('hm', {
  stock: { label: 'Buy ahead', hint: 'As much as there\'s room for, at today\'s price.', hours: 2, tip: 'You pay for it all today. Until it runs out, it doesn\'t matter what the price does. A store room holds a good deal more than a back passage.', can: (z, t) => { const s = S(z, t); return !s || !roomFor(s) ? '' : roomFor(s) - (s.stock?.left ?? 0) < 1 ? 'There\'s no room for any more.' : undefined; },
    subs: (z, t) => { const s = S(z, t)!, one = monthOf(z.w, s), room = roomFor(s) - (s.stock?.left ?? 0); return [1, 3, 6, 9, 12].filter((n) => n <= room).map((n) => ({ key: String(n), label: `${n === 1 ? 'A month' : `${n} months`} of it: ${$(one * n)}`, hint: n * one > z.me.wealth ? 'You haven\'t got that much.' : `${MARKET[mainOf(s)].label.replace(/ and .*/, '')} is ${word(priceNow(z.w, mainOf(s))).toLowerCase()} today.` })); },
    run: (z, t, a) => { const s = S(z, t)!, n = Number(a); if (monthOf(z.w, s) * n > z.me.wealth) return 'You haven\'t got that much.'; lay(z.w, s, n); return n > 3 ? 'It came on two lorries. The man counted it in, and you counted it in, and you were one apart, so you did it again.' : 'It\'s in the passage. You have to turn sideways now.'; } },
  fix: { label: 'Agree a price for a year', hint: 'Four per cent more than it is today, whatever happens.', hours: 2, tip: 'If it goes up, you\'ll be the only one who isn\'t paying it. If it comes down, you\'ll be the only one who is.', can: (z, t) => { const s = S(z, t); return !s || !tradeOf(s).isA('shelf') ? '' : s.fixed ? 'You\'ve agreed one.' : undefined; }, run: (z, t) => { agree(z.w, S(z, t)!); return 'He spat on his hand first. You\'d heard that he did that.'; } },
  from: { label: 'Buy from somebody else', hint: 'There are three who\'d send it.', hours: 1, tip: 'Some are cheap, and some come when they say. Whoever you leave will hear about it.', can: (z, t) => { const s = S(z, t); return !s || !s.from || (marketOf(z.w).from[mainOf(s)]?.length ?? 0) < 2 ? '' : undefined; },
    subs: (z, t) => { const s = S(z, t)!; return (marketOf(z.w).from[mainOf(s)] ?? []).filter((x) => x.id !== s.from!.id && free(z.w, P(z.w, x.id))).map((x) => ({ key: String(x.id), label: `${nm(P(z.w, x.id)!)}: ${SUPPLIER[x.k].label.charAt(0).toLowerCase()}${SUPPLIER[x.k].label.slice(1)}`, hint: SUPPLIER[x.k].line })); },
    run: (z, t, a) => { const s = S(z, t)!, x = marketOf(z.w).from[mainOf(s)]!.find((q) => q.id === Number(a))!; s.from = { ...x }; if (s.fixed) { s.fixed = undefined; jotShop(z.w, 'You\'d agreed a price with the last one. He rubbed it off the wall.'); } return `${cap(nm(P(z.w, x.id)!))} came round to see where the door was. ${SUPPLIER[x.k].line}`; } },
});
