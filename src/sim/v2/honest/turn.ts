// When a trade has had its day. Every sheet says when its years end, and people stop coming some time before that. He can turn the shop into
// something else, with the same people behind the counter, or put a name that everybody knows over another door.
import { cap, era, lim, yearOf, P, acts, type Ctx, type World } from '../kit';
import { nm } from '../../text';
import { liveShops, TRADE, UP } from './data/trades';
import { stockUp } from './market';
import { addLift, open, need, hire, tradeOf } from './shop';
import { allGlad, did, honestOf, jotShop, shopAt } from './state';
import type { ShopV2 } from './types';

/** How many years it has got left, if anybody can see the end of it. */
export const yearsLeft = (w: World, s: ShopV2): number | undefined => { const to = tradeOf(s).to; return to !== undefined && yearOf(w.day) > to - 9 ? to - yearOf(w.day) : undefined; };
/** What somebody would say who had been paying attention. */
export const endingWord = (n: number | undefined) => (n === undefined ? undefined : n > 5 ? 'There\'s something in the paper about how people will do without you one day' : n > 2 ? 'The young ones don\'t come in for this any more' : n > 0 ? 'The trade is nearly over, and everybody in it knows' : 'Nobody does this any more, except you');
addLift({ t: () => 'What people want these days', of: (w, s) => { const n = yearsLeft(w, s); return n !== undefined && n < 5 ? [{ draw: -Math.min(0.45, (5 - n) * 0.03) }] : []; } });

const into = (w: World, s: ShopV2) => liveShops(yearOf(w.day)).filter((t) => t.key !== s.trade && (t.to ?? 9999) - yearOf(w.day) > 9);
/** The same sort of work: what they know is still worth something. */
const kin = (a: string, b: string) => TRADE[a].is.some((k) => k !== 'shelf' && TRADE[b].is.includes(k)) || TRADE[a].sort === TRADE[b].sort;
export const turnCost = (w: World, s: ShopV2) => era(w, 420 * s.size);
/** What it could be, the nearest first, and what it costs. */
export const couldBe = (w: World, s: ShopV2) => into(w, s).sort((a, b) => Number(kin(s.trade, b.key)) - Number(kin(s.trade, a.key)));
export function turn(c: Ctx, s: ShopV2, to: string) {
  const { w, rng } = c, near = kin(s.trade, to), t = TRADE[to], was = s.name; s.trade = to; s.way = t.ways[0].key; s.name = rng.pick(t.names).replace('{last}', w.people[w.player.charId].last); if (honestOf(w)!.shops.some((x) => x !== s && x.name === s.name)) s.name = `${s.name} Too`;
  for (const h of s.hands) { h.craft = Math.max(18, h.craft * (near ? 0.8 : 0.55)); h.post = undefined; } s.name_ = lim(s.name_ * (near ? 0.92 : 0.8)); s.custom *= near ? 0.8 : 0.6;
  s.known = s.trying = s.stock = s.fixed = s.from = s.worked = undefined; s.grown = 0; s.ups = s.ups.filter((k) => !UP[k]?.only || t.isA(UP[k].only!)); stockUp(c, s); while (s.hands.length < need(s)) hire(c, s);
  jotShop(w, `${cap(was)} is ${s.name} now.`); did(w, `Turned a shop round before it was too late: it's ${t.label.charAt(0).toLowerCase()}${t.label.slice(1)} now.`);
}
acts('hs', {
  turn: { label: 'Turn it into something else', hint: 'The same walls, the same people, and another trade.', hours: 3, hard: true, price: (z, t) => { const s = shopAt(z.w, t); return s ? turnCost(z.w, s) : 0; },
    tip: 'No trade lasts for ever. Your people keep most of what they know if the new one is anything like the old one, and most of your customers will come and look. What it has grown into and what it was known for stay behind.',
    can: (z, t) => (shopAt(z.w, t) ? undefined : ''),
    subs: (z, t) => { const s = shopAt(z.w, t)!; return couldBe(z.w, s).slice(0, 7).map((x) => ({ key: x.key, label: x.label, hint: kin(s.trade, x.key) ? 'It\'s near enough to what they know.' : 'They\'d be starting again.' })); },
    run: (z, t, a) => { const s = shopAt(z.w, t)!; turn(z.c, s, a); allGlad(z.w, -2); return `You took the old sign down yourself. It's in the yard, with its face to the wall. ${cap(s.name)} opens on Monday, and ${s.hands[0] ? `${nm(P(z.w, s.hands[0].id)!)} has been practising` : 'somebody ought to practise'}.`; } },
  branch: { label: 'Put the name over another door', hint: 'The same shop, in another part of the city.', hours: 3, price: (z, t) => (shopAt(z.w, t) ? era(z.w, 950 * (1 + (honestOf(z.w)!.shops.length - 1) * 1.3)) : 0),
    tip: 'People over there have heard of you, so it doesn\'t begin with nothing. If what you\'re known for is written down, they can make it there as well.', can: (z, t) => { const s = shopAt(z.w, t); return !s || s.name_ < 45 ? '' : s.name_ < 60 ? 'They haven\'t heard of you over there yet.' : (yearsLeft(z.w, s) ?? 99) < 6 ? 'It\'s too late in the day for another one of these.' : undefined; },
    subs: (z, t) => { const s = shopAt(z.w, t)!; return z.w.hoods.filter((h) => !honestOf(z.w)!.shops.some((x) => x.trade === s.trade && x.hood === h.id)).slice(0, 8).map((h) => ({ key: String(h.id), label: h.name, hint: `${cap(s.name)}, of ${h.name}.` })); },
    run: (z, t, a) => { const s = shopAt(z.w, t)!, hood = Number(a), x = open(z.c, s.trade, hood, { ready: Math.round((s.name_ - 34) * 0.5) }); x.name = `${s.name} of ${z.w.hoods[hood].name}`; x.way = s.way; x.price = s.price; x.goods = s.goods; x.wage = s.wage; if (s.known?.paper) x.known = { ...s.known, fame: s.known.fame * 0.6, since: z.w.day, part: undefined }; jotShop(z.w, `There's a second one: ${x.name}.`); return `You stood on the other side of the road and looked at your own name for a while. It's the same sign, by the same man. He has made the letters bigger. It needs somebody to run it.`; } },
});

