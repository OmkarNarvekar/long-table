// A strike that somebody has paid for. The people who come out don't know that. They have children, and some of them are his own people's
// cousins, and it's their month without wages that he has bought.
import { evOpt as opt } from '../../events';
import { He, he, him, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, cap, era, free, isAlive, lim, me, P, pay, skill, $, type Ctx, type Person, type World, type Z } from '../kit';
import { did, glad, honestOf, jotShop, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { cheated, fiddleNow, fiddleOf, neighbour, OfAFiddle, type Fiddle } from './kit';
import { ringOf } from './ring';
import type { StrikeV2 } from './types';

/** Whoever sells what he sells, near enough to hurt. */
export interface Target { key: string; name: string; owner?: number }
export function targets(w: World, s: ShopV2): Target[] {
  const r = ringOf(w), out: Target[] = []; if (s.rival) out.push({ key: 'rival', name: cap(s.rival.name) });
  if (r && r.trade === s.trade) out.push(...r.bakers.map((b) => ({ key: String(b.id), name: b.shop, owner: b.id })));
  return out.length ? out : [{ key: 'other', name: 'The other one, on the avenue' }];
}
/** It's gone, or it's shut: whatever that does to whoever was competing with him. */
export function hurt(w: World, s: ShopV2, t: Target, gone: boolean) {
  if (t.key === 'rival' && s.rival) { if (gone || s.rival.hard < 34) s.rival = undefined; else s.rival.hard = lim(s.rival.hard - 28); }
  const r = ringOf(w); if (gone && r && t.owner !== undefined) r.bakers = r.bakers.filter((b) => b.id !== t.owner);
}
const strikeOf = (w: World): StrikeV2 | undefined => fiddleOf(w)?.strike;
const on = (w: World) => { const x = strikeOf(w); return x && x.until > w.day ? x : undefined; };

interface M { x: StrikeV2; d: Person; s: ShopV2; sum: number }
export const DELEGATE = new OfAFiddle<M>('v2_f_delegate', {
  stamp: 'AT CLOSING TIME', art: 'door', size: 0.55, mood: 'tense', title: (_s, { d }) => `${d.first} was wondering how your people are`,
  words: (_s, { d, x, s }) => `${nm(d)} sat on the counter. ${He(d)} has never done that before. "It worked so well, over at ${x.who.replace(/^The /, 'the ')}," ${he(d)} said. "I tell everybody. I don't say whose idea it was."\n\n${He(d)} looked at the ones who were sweeping up in ${s.name}, and asked if they'd ever thought of joining anything. ${He(d)} has the cards in ${his(d)} pocket. It'd be Monday, unless you and ${he(d)} could think of something.`,
  choices: (_s, { sum, s }) => [
    opt('pay', 'Think of something', `${$(sum)}, and the same next year. ${s.hands.length} people would never know what they were worth.`), opt('join', '"Sign them up. All of them."', 'You\'d pay what the union says. It\'s what they should have been paid anyway.'),
    opt('tell', 'Tell your own people what you did, before anybody else does', 'Some of them have cousins who were out for that month.'), opt('no', '"Get off my counter."', 'It goes by your nerve. If it doesn\'t work, you\'ll be shut on Monday.'),
  ],
  auto: 'pay',
  chosen: ({ w, rng }, { x, d, s, sum }, k) => {
    const you = me(w), f = fiddleNow(w);
    if (k === 'pay') { pay(w, -Math.min(sum, Math.max(0, you.wealth)), `${d.first}, about Monday`); f.past.delegate = w.day; return `${He(d)} counted it with ${his(d)} thumb, without looking. "I'll put you down as a friend," ${he(d)} said, and ${he(d)} has a book, and did.`; }
    f.strike = undefined;
    if (k === 'join') { s.wage = 2; for (const h of s.hands) h.glad = lim(h.glad + 22); side(w, 'street', 8); did(w, 'Let the union in, and paid what it asked.'); return `${He(d)} had only brought the cards to frighten you with. ${He(d)} had to go out and borrow a pen. It costs you a good deal every month, and ${nm(d)} has nothing on you, and looks at you now as if you'd cheated at something.`; }
    if (k === 'tell') { for (const h of s.hands) h.glad = lim(h.glad - 12); for (const id of x.workers) if (isAlive(P(w, id))) remember(w, id, you.id, { kind: 'wound', act: 'v2_f_our_month', w: 18 }); side(w, 'street', -12); did(w, 'Paid for a strike at somebody else\'s shop, and told them so.'); const old = honestOf(w)!.hands.find((q) => q.crossed && q.t.startsWith('Paid for a strike')); if (old) old.out = true; return `You told them on Saturday, before you paid them. Nobody shouted. One of them asked how much a month like that had cost, and you told her, and she said that it was less than she'd have thought.`; }
    if (rng.chance(lim(0.14 + skill(you, 'nerve') * 0.045, 0.1, 0.85))) return `${He(d)} got down. If it came out who'd paid, it would come out who'd been paid, and you watched ${him(d)} get as far as that. ${He(d)} took a packet of something from the shelf on the way out, so as to have won.`;
    s.shut = w.day + 26; for (const h of s.hands) h.glad = lim(h.glad - 8); side(w, 'street', -10); return `On Monday they were all on the pavement, with a brazier. They were quite friendly about it. It lasted for twenty-six days, and you know better than anybody what it cost them.`;
  },
}, (st) => { const x = strikeOf(st.w), d = x && P(st.w, x.delegate), s = honestOf(st.w)?.shops[0]; return x && free(st.w, d) && s?.hands.length ? { x, d, s, sum: era(st.w, 90) } : undefined; });

const cost = (z: Z) => era(z.w, 170);
acts('fs', {
  call: { label: 'Have their people come out on strike', hint: 'There\'s somebody at the union who can be asked.', hours: 2, hard: true, price: cost, tip: 'They\'d be shut for a month or more, and some of their customers would stay with you. The people who come out won\'t have been told why. Whoever arranged it will always know.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s ? '' : on(z.w) ? 'There\'s one going on.' : z.w.day - (fiddleOf(z.w)?.past.strike ?? -9999) < 700 ? 'You\'ve only just done that.' : undefined; }, subs: (z, t) => targets(z.w, shopAt(z.w, t)!).map((x) => ({ key: x.key, label: x.name, hint: x.owner !== undefined ? `${nm(P(z.w, x.owner)!)} would be behind the counter alone.` : 'They\'d have a brazier outside, and nobody inside.' })),
    run: (z, t, a) => {
      const { w, c } = z, s = shopAt(w, t)!, x = targets(w, s).find((q) => q.key === a); if (!x) return ''; const d = neighbour(c, s.hood, [me(w).id, x.owner ?? -1]); d.role = 'foreman'; const staff: Person[] = []; for (let i = 0; i < 3; i++) staff.push(neighbour(c, s.hood, [me(w).id, d.id, x.owner ?? -1, ...staff.map((q) => q.id)]));
      cheated(w, 'strike'); fiddleNow(w).strike = { who: x.name, owner: x.owner, delegate: d.id, d: w.day, until: w.day + z.rng.int(30, 55), workers: staff.map((q) => q.id) }; hurt(w, s, x, false);
      did(w, `Paid for a strike at ${x.name.replace(/^The /, 'the ')}.`, { crossed: true, knows: d.id }); const kin = shopAt(w, t)!.hands.find((h) => staff.some((q) => q.houseId === P(w, h.id)?.houseId)); if (kin) glad(w, kin.id, -20);
      return `${nm(d)} listened to all of it with ${his(d)} hat on. They came out on Monday, for nine cents an hour, which they ought to have had years ago. ${staff[0].first} ${staff[0].last} was at the front, with a drum.`;
    } },
});
export const STRIKE: Fiddle = {
  key: 'strike', label: 'Pay for a strike at somebody else\'s', gets: 'They shut for a month, and you don\'t', pays: 'The people who come out, who don\'t know why. And you, whenever whoever arranged it is short of money.', acts: ['fs.call'],
  draw: (w) => (on(w) ? { t: `${on(w)!.who} is shut`, n: 0.09 } : undefined), now: (z) => { const x = on(z.w); return x ? `They're still out, at ${x.who.replace(/^The /, 'the ')}` : undefined; },
  month: ({ w }) => { const x = strikeOf(w); if (!x) return; if (!isAlive(P(w, x.delegate))) { fiddleNow(w).strike = undefined; return; } if (x.until <= w.day && x.until > w.day - 31) jotShop(w, `They've gone back, at ${x.who.replace(/^The /, 'the ')}. They got four cents.`); },
  calls: ({ w, rng }) => { const x = strikeOf(w); return x && isAlive(P(w, x.delegate)) && w.day - (fiddleNow(w).past.delegate ?? x.until) > 250 && rng.chance(0.13) ? [{ kind: 'v2_f_delegate', with: { who: x.delegate } }] : []; },
  keep: (w) => { const x = strikeOf(w); return x ? [x.delegate, ...x.workers] : []; },
};
