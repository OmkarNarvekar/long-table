// The till says more than it sold. It explains money that came from somewhere else, up to what a shop like that could have sold. Anybody can
// count sacks. So to say that he sold more bread, he has to buy more flour, and tip it in the river.
import { evOpt as opt } from '../../events';
import { He, he, his, nm } from '../../text';
import { acts, era, lim, me, pay, skill, $, type Person, type World, type Z } from '../kit';
import { isShut, seats, sums, tradeOf } from '../honest/shop';
import { did, honestOf, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { addPay } from '../openly';
import { cheated, fiddleNow, fiddleOf, neighbour, OfAFiddle, type Fiddle } from './kit';

const STEPS = [{ label: 'What it sold', hint: 'Every cent of it, and nothing else.' }, { label: 'A good month', hint: 'Nobody would wonder.' }, { label: 'A very good month', hint: 'Somebody who stood outside with a pencil might.' }, { label: 'More than there are people on the street', hint: 'It only has to be read by somebody who has seen the shop.' }];
const tillOf = (w: World, id: number) => (fiddleOf(w)?.till[id]);
const tillNow = (w: World, id: number) => (fiddleNow(w).till[id] ??= { up: 0, sacks: 0, doubt: 0 });
const month = (w: World, s: ShopV2) => era(w, sums(w, s).sales);
/** What the till says, on top of what it took. */
export const extra = (w: World, s: ShopV2) => { const t = tillOf(w, s.id); return t?.up && !isShut(w, s) ? Math.round(month(w, s) * [0, 0.25, 0.7, 1.5][t.up]) : 0; };
/** How many could have come, against how many the book says did. Above nothing, it can't be true. */
const beyond = (w: World, s: ShopV2) => { const t = tillOf(w, s.id); if (!t?.up) return 0; const says = s.custom * (1 + [0, 0.25, 0.7, 1.5][t.up]); return Math.max(0, says / Math.max(1, seats(w, s)) - 1); };

interface M { s: ShopV2; p: Person; sum: number }
const clean = (w: World, s: ShopV2) => (tillOf(w, s.id)?.sacks ?? 0) > 0;
export const SACKS = new OfAFiddle<M>('v2_f_sacks', {
  stamp: 'THE TAX OFFICE', art: 'paper', size: 0.6, mood: 'tense', title: 'It\'s a question of sacks',
  words: (_s, { s, p }) => `${nm(p)} has your returns in a folder, and a letter from whoever sends you your ${tradeOf(s).stuff}. ${He(p)} has done a sum on the back of it. ${He(p)} isn't unfriendly.\n\n"I only want to know how you do it," ${he(p)} said. "My wife would like to do it as well. This says how much you bought, and this says how much you sold, and there's more of the second than the first."`.replace('My wife would like', 'There are people at home who would like'),
  choices: ({ w }, { s, sum }) => [
    ...(clean(w, s) ? [opt('river', 'Show the receipts for all of it', 'You bought it. It\'s nobody\'s business that the fish had it.')] : []),
    opt('pay', 'Pay what it says that you owe', `${$(sum)}. You'd be paying tax on money that you never made there, and that's what the money is for.`), opt('talk', '"We make it go a long way."', 'It goes by your acumen.'), opt('fold', 'Say that there was a mistake, and that you\'ve let somebody go', 'It stops here, and so does the till.'),
  ],
  auto: 'pay',
  chosen: ({ w, rng }, { s, p, sum }, k) => {
    const t = tillNow(w, s.id);
    if (k === 'river' && clean(w, s)) { t.doubt = 0; t.sacks = Math.max(0, t.sacks - 1); return `${He(p)} added it up, and it came out. ${He(p)} added it up again. "Well," ${he(p)} said. ${He(p)} bought something on the way out, and ate it on the step, slowly, trying to work it out.`; }
    if (k === 'pay') { pay(w, -Math.min(sum, Math.max(0, me(w).wealth)), 'tax, on a very good year'); t.doubt = 8; return `${He(p)} had the receipt ready. "Most people argue," ${he(p)} said. ${He(p)} stopped at the door. "Most people who haven't got it argue," ${he(p)} said.`; }
    if (k === 'fold') { t.up = 0; t.doubt = 14; side(w, 'city', -4); return `You said that it was somebody's nephew, and that he couldn't add. ${He(p)} wrote down "nephew". It looks as if there are quite a lot of nephews in ${his(p)} book.`.replace('It looks as if there are quite a lot of', 'There are already several'); }
    if (rng.chance(lim(0.2 + skill(me(w), 'acumen') * 0.035, 0.1, 0.85))) { t.doubt = 20; return `You told ${his(p) === 'his' ? 'him' : 'her'} about air, and how it's most of what anybody buys, and you showed where it goes in. ${He(p)} wrote down two pages. ${He(p)}'ll be back when somebody explains it to ${his(p) === 'his' ? 'him' : 'her'} properly.`; }
    t.up = 0; t.doubt = 0; pay(w, -Math.min(sum * 2.5, Math.max(0, me(w).wealth)), 'a fine, about some sacks'); side(w, 'city', -20); s.name_ = lim(s.name_ - 8); did(w, `Was fined for what the till said at ${s.name}.`); return `${He(p)} let you finish. Then ${he(p)} asked you to make one, in front of ${his(p) === 'his' ? 'him' : 'her'}, and weighed it. It cost you ${$(sum * 2.5)}, and it was in the paper, with the weight.`;
  },
}, (st) => { const s = shopAt(st.w, Number(st.x.shop)), p = st.p('who'); return s && p && tillOf(st.w, s.id)?.up ? { s, p, sum: Math.max(era(st.w, 40), Math.round(extra(st.w, s) * 2.2)) } : undefined; });

acts('ft', {
  up: { label: 'Have the till say something else', hint: 'It explains money that came from somewhere else.', hours: 1, tip: 'Whatever the till says, you pay tax on, and then nobody can ask where that money came from. A shop can only have sold so much. The more that the book says beyond that, the sooner somebody counts what you bought.',
    can: (z, t) => (shopAt(z.w, t) ? undefined : ''), subs: (z, t) => { const s = shopAt(z.w, t)!, at = tillOf(z.w, t)?.up ?? 0; return STEPS.map((x, i) => ({ key: String(i), label: x.label, hint: i ? `${$(Math.round(month(z.w, s) * [0, 0.25, 0.7, 1.5][i]))} a month that you could explain. ${x.hint}` : x.hint })).filter((_x, i) => i !== at); },
    run: (z, t, a) => { const x = tillNow(z.w, t); x.up = Number(a); if (x.up) { cheated(z.w, 'till'); did(z.w, `Had the till at ${shopAt(z.w, t)!.name} say more than it sold.`, { crossed: true, knows: shopAt(z.w, t)!.keeper }); return 'You rang it up yourself, after closing, with nobody in the shop. It makes the same noise.'; } return 'You wrote down what it took. It looked very small.'; } },
  river: { label: 'Buy more than you need, and tip it in the river', hint: 'Then the sums come out.', hours: 3, price: (z, t) => { const s = shopAt(z.w, t); return s ? Math.round(extra(z.w, s) * 0.45) : 0; }, tip: 'It costs you money, and it buys you a receipt. One night of it covers about six months.', can: (z, t) => { const x = tillOf(z.w, t); return x?.up ? (x.sacks >= 4 ? 'You\'ve got enough receipts.' : undefined) : ''; },
    run: (z, t) => { const x = tillNow(z.w, t); x.sacks += 1; x.doubt = lim(x.doubt - 30); return z.rng.pick(['It went in off the coal pier, a sack at a time. The gulls came. You hadn\'t thought about the gulls.', 'You cut each one open first, so that it would sink. By the end you were white from head to foot, and you met a priest.', 'There was somebody else there, doing the same thing with coffee. You nodded to each other.']); } },
});
export const TILL: Fiddle = {
  key: 'till', label: 'Have the till say something else', gets: 'Money that you can explain', pays: 'You do, in tax. And if the book says more than you could have sold, somebody counts the sacks.', acts: ['ft.up', 'ft.river'],
  now: (z, s) => { const t = tillOf(z.w, s.id); return t?.up ? `The book says ${$(extra(z.w, s))} a month more than it took. ${beyond(z.w, s) > 0.4 ? 'There aren\'t that many people on the street.' : beyond(z.w, s) > 0 ? 'It would be a very busy shop.' : 'It could be true.'}${t.sacks ? ` You've got receipts for about ${Math.round(t.sacks * 6)} months.` : ''}` : undefined; },
  month: ({ w }) => { const f = fiddleOf(w); if (!f) return; for (const s of honestOf(w)?.shops ?? []) { const t = f.till[s.id]; if (!t?.up) continue; pay(w, -Math.round(extra(w, s) * 0.14), `tax, on what the till says at ${s.name}`); if (t.sacks > 0) { t.sacks = Math.max(0, t.sacks - 0.16); continue; } t.doubt = lim(t.doubt + 0.6 + beyond(w, s) * 7 + t.up * 0.7); } },
  calls: (c) => { const { w, rng } = c; return (honestOf(w)?.shops ?? []).flatMap((s) => { const t = tillOf(w, s.id); return t?.up && t.sacks <= 0 && t.doubt > 20 && rng.chance((t.doubt - 16) / 220) ? [{ kind: 'v2_f_sacks', with: { shop: s.id, who: neighbour(c, (s.hood + 5) % w.hoods.length, [me(w).id]).id }, matters: 0.7, taken: () => { t.doubt -= 14; } }] : []; }); },
};
export const wireTill = () => addPay((w) => (honestOf(w)?.shops ?? []).map((s) => ({ t: `What the till says at ${s.name}`, n: extra(w, s) })));
void ((_z: Z) => 0);
