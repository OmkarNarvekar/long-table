// Buy on account until nobody will send any more, sell it out of the back, and shut. Three people send it, and each of them gets uneasy in a
// way of their own. He has to stop on the last good day, and nobody will tell him which day that is.
import { evOpt as opt } from '../../events';
import { He, he, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, cap, era, isAlive, lim, me, P, pay, raise, $, type Ctx, type World, type Z } from '../kit';
import { SUPPLIER } from '../honest/data/markets';
import { close, limit, worth } from '../honest/shop';
import { did, honestOf, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { cheated, fiddleNow, fiddleOf, neighbour, OfAFiddle, type Fiddle } from './kit';
import type { StripV2 } from './types';

/** What each kind of person does, from quite happy to about to come round. */
const SIGNS: string[][] = [
  ['sent it the same day, with a calendar', 'sent it, and asked how trade was', 'sent it with a boy, who was told to wait for a signature', 'telephoned twice, and put it down when you answered', 'has been seen across the road, eating a sandwich and counting your customers'],
  ['put it on the slate without looking up', 'said that it was a lot, for this time of year', 'asked if you were thinking of moving', 'sent half, and a note saying that the other half was on its way', 'wants to know if you\'d mind settling up, only because of an audit'],
  ['said that your word was good enough', 'laughed, and said that somebody was doing well', 'came to look at the shop, and said how nice and tidy it was', 'has started calling you sir', 'has a brother with a lorry, and the lorry is parked in the lane'],
];
const mood = (n: number) => (n > 78 ? 0 : n > 58 ? 1 : n > 38 ? 2 : n > 20 ? 3 : 4);
const stripOf = (w: World): StripV2 | undefined => fiddleOf(w)?.strip;
interface M { x: StripV2; s: ShopV2; one: number }
const line = (w: World, x: StripV2) => x.owes.map((o) => { const p = P(w, o.id); return p ? `${nm(p)} ${SIGNS[o.sign][mood(o.nerve)]}.` : ''; }).filter(Boolean).join(' ');
export const ORDERS = new OfAFiddle<M>('v2_f_orders', {
  stamp: 'ON ACCOUNT', art: 'paper', size: 0.55, mood: 'tense', title: (_s, { x }) => (x.n ? `Month ${x.n + 1}, and they\'re still sending it` : 'What do you order?'),
  words: ({ w }, { x, s }) => `${x.n ? `It comes in at the front of ${s.name} and goes out at the back, at two thirds of the price, to somebody who doesn't ask. You've put ${$(x.took)} away. You owe ${$(x.owes.reduce((a, o) => a + o.sum, 0))}.` : `You've always paid on the day. So nobody will think about it, the first time that you don't. You order from three people, and you sell it out of the back.`}\n\n${line(w, x)}`,
  choices: (_s, { one, x }) => [
    opt('some', 'The same as usual, and a bit more', `About ${$(one * 0.7)} to you. Nobody would look twice.`), opt('twice', 'Twice as much. Say that there\'s a wedding', `About ${$(one * 1.5)}. They\'d talk to each other about it.`),
    opt('all', 'Everything that they\'ve got', `About ${$(one * 3)}. After that you\'d want to be gone.`), opt('shut', 'Turn the sign round, tonight', x.n ? `You\'d keep the ${$(x.took)}, and the shop would be finished. So would your name, with three people and everybody that they know.` : 'You haven\'t taken anything yet. You could still think better of it.'),
  ],
  auto: 'shut',
  chosen: (st, { x, s, one }, k) => {
    const { w, rng, c } = st;
    if (k === 'shut') { if (!x.n) { fiddleNow(w).strip = undefined; return 'You paid all three of them on Friday, to the day. One of them sent you a calendar.'; } return finish(c, x, s, false); }
    const by = { some: [0.7, 9], twice: [1.5, 21], all: [3, 46] }[k as 'some'] ?? [0.7, 9]; x.n++; x.took += Math.round(one * by[0]);
    for (const o of x.owes) { o.sum += Math.round((one * by[0] * 1.5) / 3); o.nerve = lim(o.nerve - by[1] * (0.6 + rng.next() * 0.8)); }
    const gone = x.owes.filter((o) => isAlive(P(w, o.id)) && o.nerve < 9); if (gone.length) return `${nm(P(w, gone[0].id)!)} didn't telephone first.\n\n${finish(c, x, s, true)}`;
    return `It came on ${k === 'all' ? 'five lorries' : k === 'twice' ? 'three' : 'the usual one'}. By midnight it had gone again. ${line(w, x)}`;
  },
}, (st) => { const x = stripOf(st.w), s = x && shopAt(st.w, x.shop); return x && s ? { x, s, one: Math.max(era(st.w, 110), Math.round(era(st.w, worth(st.w, s)) * 0.4)) } : undefined; });
function finish(c: Ctx, x: StripV2, s: ShopV2, caught: boolean): string {
  const { w } = c, you = me(w), h = honestOf(w)!, back = caught ? Math.round(x.took * 0.75) : 0; fiddleNow(w).strip = undefined; cheated(w, 'strip'); pay(w, x.took - back, `${s.name}, out of the back`);
  for (const o of x.owes) if (isAlive(P(w, o.id))) { remember(w, o.id, you.id, { kind: 'wound', act: 'v2_f_stripped', w: 26 }); const p = P(w, o.id)!; p.wealth = Math.max(0, p.wealth - o.sum); }
  close(w, s); side(w, 'trade', -45); side(w, 'street', -14); h.credit = lim(h.credit - 40); const p = P(w, x.owes[0].id);
  did(w, `Bought on account for ${x.n} months, and shut ${s.name}, and never paid.`, { crossed: true, knows: x.owes[0].id });
  return caught ? `They'd all come at once, with the lorry, and they took the scales, and the counter, and most of what you'd put away. ${p ? `${nm(p)} took the sign down ${his(p) === 'his' ? 'himself' : 'herself'}, and was careful with it.` : ''} You've got ${$(x.took - back)}, and no shop.` : `You turned the sign round at nine o'clock, and nobody has ever turned it back. There were three letters on the mat in the first week, and eleven in the second. You've got ${$(x.took)}. ${p ? `${nm(p)} had to let two people go. ${He(p)} sent you a calendar every year, and ${he(p)} still does.` : ''}`;
}
acts('fb', {
  start: { label: 'Order everything, and pay for nothing', hint: 'Sell it out of the back until they notice. The shop won\'t survive it.', hours: 2, hard: true, tip: 'You use up the good name of a shop, all at once, for money. Every month you choose how much to order. Three people are sending it, and you\'ll hear how each of them is taking it. Stop before the first of them comes round.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s || stripOf(z.w) ? '' : s.books.length < 8 ? 'Nobody would trust it that far yet.' : z.w.day - (fiddleOf(z.w)?.past.strip ?? -99999) < 2900 ? 'Nobody in the trade would send you a matchstick.' : undefined; },
    run: (z, t) => { const { w, c, rng } = z, s = shopAt(w, t)!, owes: StripV2['owes'] = []; for (let i = 0; i < 3; i++) { const p = i === 0 && s.from && isAlive(P(w, s.from.id)) ? P(w, s.from.id)! : neighbour(c, s.hood, [me(w).id, ...owes.map((o) => o.id)]); owes.push({ id: p.id, k: Object.keys(SUPPLIER)[i % Object.keys(SUPPLIER).length], sum: 0, nerve: rng.int(74, 99), sign: i }); } fiddleNow(w).strip = { shop: s.id, n: 0, took: 0, owes }; raise(c, 'v2_f_orders', { shop: s.id }, true); return ''; } },
});
export const STRIP: Fiddle = {
  key: 'strip', label: 'Run up its credit, and strip it', gets: 'A lot of money, once', pays: 'Every person that it owed. They remember the name, and so do the people they tell.', acts: ['fb.start'],
  now: (z, s) => { const x = stripOf(z.w); return x?.shop === s.id ? `You owe three people ${$(x.owes.reduce((a, o) => a + o.sum, 0))}` : undefined; },
  month: (c) => { const { w } = c, x = stripOf(w); if (!x) return ''; const s = shopAt(w, x.shop); if (!s) { fiddleNow(w).strip = undefined; return; } if (w.player.auto) { finish(c, x, s, false); return; } if (!w.pending.some((e) => e.kind === 'v2_f_orders')) raise(c, 'v2_f_orders', { shop: s.id }); },
  keep: (w) => stripOf(w)?.owes.map((o) => o.id) ?? [],
};
void cap; void limit; void ((_z: Z) => 0);
