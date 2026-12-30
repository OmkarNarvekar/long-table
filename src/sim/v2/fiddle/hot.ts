// Stolen stock. Half the price, and the boxes have numbers on. It was somebody's, and whoever it was keeps a shop four streets away and
// comes in for his own things now and then.
import { evOpt as opt } from '../../events';
import { He, he, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, cap, isAlive, lim, me, P, pay, skill, $, type Person, type World } from '../kit';
import { monthOf, putBy, roomFor } from '../honest/stores';
import { did, named, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { cheated, fiddleNow, fiddleOf, neighbour, OfAFiddle, type Fiddle } from './kit';
import type { HotV2 } from './types';

const hotOf = (w: World) => fiddleOf(w)?.hot;
const done = (w: World) => { const f = fiddleOf(w); if (f) f.hot = undefined; };
interface M { h: HotV2; s: ShopV2; own: Person; hand?: Person; cost: number }
export const NUMBERS = new OfAFiddle<M>('v2_f_numbers', {
  stamp: 'THE STORE ROOM', art: 'door', size: 0.55, mood: 'tense', title: (_s, { own }) => `${own.first} is looking at one of your boxes`,
  words: (_s, { own, s }) => `${nm(own)} only came in to ask if you had change. ${He(own)} keeps a shop too, or did, until somebody took the back door off it in the night. The door to your store room was open. There's a box by it, and it has a number on the side in blue pencil, and a small drawing of a fish.\n\n"That's funny," ${he(own)} said. "My boy draws those."\n\n${cap(s.name)} went very quiet. There are eleven more behind it.`,
  choices: ({ w }, { cost, hand, h, own }) => [
    opt('back', 'Give them all back, and say where they came from', `You'd be about ${$(cost)} down, and ${P(w, h.from)?.first ?? 'whoever sold them to you'} would hear about it.`),
    opt('lie', '"I bought them at the auction."', 'You\'d have to say it well. It goes by your cunning.'),
    ...(hand ? [opt('hand', `Call ${hand.first} in, and ask who let these into the shop`, `${He(hand)} would be out by tonight. ${He(own)} would believe you.`)] : []),
    opt('buy', 'Shut the door, and ask what it would take', `About ${$(cost * 2)}. ${He(own)} needs it. ${He(own)} wouldn't forget why.`),
  ],
  auto: 'back',
  chosen: ({ w, rng }, { h, s, own, hand, cost }, k) => {
    const you = me(w), thief = P(w, h.from); done(w);
    if (k === 'back') { s.stock = undefined; pay(w, -Math.min(cost, Math.max(0, you.wealth)), 'boxes that weren\'t yours'); remember(w, own.id, you.id, { kind: 'debt', act: 'v2_f_gave_back', w: 24 }); if (thief) remember(w, thief.id, you.id, { kind: 'wound', act: 'v2_f_named_me', w: 16 }); named(s, 3); side(w, 'trade', 8); did(w, 'Gave a neighbour back what had been stolen.'); return `You carried them out to ${own.first}'s cart yourself. ${He(own)} counted them, and there was one too many, and ${he(own)} gave it back. "That's yours," ${he(own)} said. It has been a long time since you were so ashamed of a box.`; }
    if (k === 'buy') { pay(w, -Math.min(cost * 2, Math.max(0, you.wealth)), `${own.first}, about some boxes`); remember(w, own.id, you.id, { kind: 'humiliation', act: 'v2_f_bought_me', w: 16 }); did(w, `Paid ${nm(own)} not to say whose boxes they were.`, { crossed: true, knows: own.id }); return `${He(own)} took it. ${He(own)} has a wife, and a door to mend. On the way out ${he(own)} turned the box round, so that the fish was against the wall.`; }
    if (k === 'hand' && hand) { s.hands = s.hands.filter((x) => x.id !== hand.id); remember(w, hand.id, you.id, { kind: 'humiliation', act: 'v2_f_blamed_me', w: 32 }); for (const x of s.hands) x.glad = lim(x.glad - 16); did(w, `Let ${nm(hand)} go for something that you'd done.`, { crossed: true, knows: hand.id }); return `${nm(hand)} looked at you for as long as it takes to understand something. Then ${he(hand)} took the apron off, and folded it, and put it on the counter. ${nm(own)} said that ${he(own)} was sorry to have caused any trouble.`; }
    if (rng.chance(lim(0.22 + skill(you, 'cunning') * 0.04, 0.15, 0.9))) { h.seen = true; fiddleNow(w).hot = h; return `"The auction," ${he(own)} said. "On Pearl Street?" You said Water Street. There was one there, on the ninth, and you knew it because you read things like that. ${He(own)} nodded, and bought a box of ${his(own)} own things from you, and carried it home.`; }
    s.stock = undefined; remember(w, own.id, you.id, { kind: 'wound', act: 'v2_f_my_boxes', w: 26 }); named(s, -16); side(w, 'trade', -22); side(w, 'street', -8); did(w, 'Sold a neighbour\'s stolen goods, and was seen to.', { crossed: true, knows: own.id }); return `"There hasn't been an auction since March," ${he(own)} said. ${He(own)} came back with a policeman, and a boy of about seven, and the boy drew a fish. They took all of it. The whole street was on the pavement.`;
  },
}, (st) => { const h = hotOf(st.w), s = h && shopAt(st.w, h.shop), own = h && P(st.w, h.owner); if (!h || !s?.stock || !isAlive(own)) return undefined; const x = s.hands.map((q) => P(st.w, q.id)).find((q) => isAlive(q)); return { h, s, own, hand: x, cost: Math.round(monthOf(st.w, s) * 1.5) }; });

acts('fh', {
  buy: { label: 'Buy from a van in the lane', hint: 'Half price, after dark. Don\'t ask whose it was.', hours: 1, hard: true, tip: 'It goes into your store room, and lasts until it\'s sold. The boxes have numbers on them, and they belonged to somebody who keeps a shop not far from yours. You can buy a cover for a roof, but not for a box.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s || roomFor(s) < 3 ? '' : hotOf(z.w) ? 'You haven\'t sold the last of it.' : (s.stock?.left ?? 0) > roomFor(s) - 3 ? 'There\'s no room.' : undefined; },
    price: (z, t) => { const s = shopAt(z.w, t); return s ? Math.round(monthOf(z.w, s) * 1.5) : 0; },
    run: (z, t) => { const { w } = z, s = shopAt(w, t)!, own = neighbour(z.c, s.hood, [me(w).id]), thief = neighbour(z.c, s.hood, [me(w).id, own.id]); thief.role = 'driver'; putBy(w, s, 3); s.stock!.at *= 0.72; cheated(w, 'hot'); fiddleNow(w).hot = { shop: s.id, from: thief.id, owner: own.id, until: w.day + 200 }; did(w, 'Bought a vanload at night, for half of what it was worth.', { crossed: true, knows: thief.id }); return `${nm(thief)} backed it up to the door with the lights off. Everything has a number on it in blue pencil. "They come off with a bit of spit," ${he(thief)} said, and spat, and showed you. It didn't come off.`; } },
  scrub: { label: 'Take the numbers off', hint: 'Every box, with a wire brush. It\'ll take most of a night.', hours: 6, can: (z, t) => { const h = hotOf(z.w); return h && h.shop === t ? undefined : ''; }, run: (z) => { done(z.w); return 'You finished at four in the morning. Your hands were blue. On the last one somebody had drawn a little fish, and you did that one twice.'; } },
});
export const HOT: Fiddle = {
  key: 'hot', label: 'Buy what somebody else has lost', gets: 'Three months of stock, at half price', pays: 'Whoever it was stolen from. The boxes have numbers on.', acts: ['fh.buy', 'fh.scrub'],
  now: (z, s) => { const h = hotOf(z.w); return h?.shop === s.id ? 'There are numbers on the boxes in your store room' : undefined; }, keep: (w) => { const h = hotOf(w); return h ? [h.from, h.owner] : []; },
  month: ({ w }) => { const h = hotOf(w); if (!h) return; const s = shopAt(w, h.shop); if (!s?.stock || h.until < w.day || !isAlive(P(w, h.owner))) done(w); },
  calls: ({ w, rng }) => { const h = hotOf(w); return h && !h.seen && shopAt(w, h.shop)?.stock && isAlive(P(w, h.owner)) && rng.chance(0.26) ? [{ kind: 'v2_f_numbers', with: { shop: h.shop, who: h.owner }, matters: 0.8 }] : []; },
};
