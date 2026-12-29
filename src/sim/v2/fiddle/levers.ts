// The Back Room's levers for cheating in business: every one of its bills, without waiting for it to come.
import type { CheatDef } from '../cheats';
import { first, honestOf } from '../honest/state';
import { isShut, tradeOf } from '../honest/shop';
import { putBy } from '../honest/stores';
import { free, me, P, raise, type Z } from '../kit';
import { CUTS } from './data/cuts';
import { fiddleNow, fiddleOf, neighbour } from './kit';
import { openRing, ringOf } from './ring';
import { perform } from '../kit';

const shop = (z: Z) => honestOf(z.w)?.shops.find((s) => !isShut(z.w, s)) ?? first(z.w), need = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : shop(z) ? undefined : 'You need a shop. There\'s one under An honest life.');
const goods = (z: Z) => honestOf(z.w)?.shops.find((s) => tradeOf(s).isA('food') || tradeOf(s).isA('shelf'));
export const fiddleLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'fiddle', label: 'OTHER WAYS TO MAKE MONEY', tip: 'What a shop can be used for, and the bill for each. They\'re on the shop\'s own page, under The other way.', cheats: {
    ring: { label: 'Five of you agree a price', hint: 'And one of them isn\'t keeping to it. Find out who.', can: (z) => need(z) ?? (goods(z) ? undefined : 'Your shop doesn\'t sell anything that has a price on it.'), run: (z) => { const r = openRing(z.c, goods(z)!), b = z.rng.pick(r.bakers); b.cuts = z.rng.pick(CUTS).key; b.since = z.w.day; r.talk = { d: z.w.day, way: b.cuts }; return 'It\'s on the shop\'s page, under The other way.'; } },
    nine: { label: 'Nine paper bags', hint: 'He bought the same thing in every shop on the street.', can: (z) => need(z) ?? (ringOf(z.w) ? undefined : 'You haven\'t agreed a price with anybody.'), run: (z) => { raise(z.c, 'v2_f_nine', { shop: honestOf(z.w)!.shops.find((s) => s.trade === ringOf(z.w)!.trade)?.id ?? shop(z)!.id }, true); return 'He\'s at the counter.'; } },
    boxes: { label: 'Somebody knows those boxes', hint: 'They were stolen, and whoever lost them has only come in for change.', can: need, run: (z) => { const s = shop(z)!, own = neighbour(z.c, s.hood, [me(z.w).id]), from = neighbour(z.c, s.hood, [me(z.w).id, own.id]); putBy(z.w, s, 3); fiddleNow(z.w).hot = { shop: s.id, from: from.id, owner: own.id, until: z.w.day + 200 }; raise(z.c, 'v2_f_numbers', { shop: s.id, who: own.id }, true); return 'The door to the store room is open.'; } },
    night: { label: 'Half past one in the morning', hint: 'You\'ve got the can, and it\'s your own shop.', can: (z) => need(z) ?? (fiddleOf(z.w)?.fire && !fiddleOf(z.w)!.fire!.end ? 'Finish the last one first.' : undefined), run: (z) => { const s = shop(z)!; if (!s.ups.includes('cover')) s.ups.push('cover'); delete fiddleNow(z.w).past.fire; fiddleNow(z.w).fire = undefined; perform(z.c, `ff.own:${s.id}`, ''); return 'You\'ve let yourself in.'; } },
    visit: { label: 'Somebody from the insurance', hint: 'The next visit, today.', can: (z) => { const f = fiddleOf(z.w)?.fire; return f && f.next && !f.end ? undefined : 'You haven\'t had a fire.'; }, run: (z) => { const f = fiddleOf(z.w)!.fire!; f.next = z.w.day; f.visit++; f.next = z.w.day + 9999; raise(z.c, 'v2_f_visit', { who: f.man }, true); return P(z.w, f.man) ? 'There\'s a hat going past the window.' : 'Nobody came.'; } },
    owe: { label: 'Order everything, and pay for nothing', hint: 'Three people are sending it. Stop in time.', can: need, run: (z) => { const s = shop(z)!; while (s.books.length < 8) s.books.push({ ...(s.books[0] ?? { sales: 0, goods: 0, wages: 0, rent: 0, tax: 0, other: 0, net: 0, custom: 0, why: [] }), d: z.w.day }); delete fiddleNow(z.w).past.strip; if (!fiddleNow(z.w).strip) perform(z.c, `fb.start:${s.id}`, ''); return 'You\'ve got the order book out.'; } },
    sacks: { label: 'A question of sacks', hint: 'The till has been saying more than it sold.', can: need, run: (z) => { const s = shop(z)!; fiddleNow(z.w).till[s.id] = { up: 3, sacks: 0, doubt: 50 }; raise(z.c, 'v2_f_sacks', { shop: s.id, who: neighbour(z.c, (s.hood + 5) % z.w.hoods.length, [me(z.w).id]).id }, true); return 'He\'s got a folder.'; } },
  },
};
