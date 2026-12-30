// Fixing a price. Four or five who sell the same thing sit down and agree what it costs. It works, for as long as everybody keeps to it, and
// each of them would do better by not keeping to it. He finds out who by sending the right person to the right shop.
import type { Offer } from '../../directors/caller';
import { evOpt as opt } from '../../events';
import { He, he, him, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, anew, cap, era, free, isAlive, lim, me, P, pay, skill, yearOf, $, type Ctx, type World, type Z } from '../kit';
import { tradeOf } from '../honest/shop';
import { did, honestOf, jotShop, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { CUTS, EYES } from './data/cuts';
import { cheated, fiddleNow, fiddleOf, neighbour, OfAFiddle, type Fiddle } from './kit';
import type { BakerV2, RingV2 } from './types';

const SHOPS = ['{l} and Sons', '{l}\'s', 'The Corner {l}', '{l} Brothers', 'Mrs. {l}\'s', 'The New {l}'];
export const ringOf = (w: World): RingV2 | undefined => fiddleOf(w)?.ring;
const inIt = (w: World, s: ShopV2) => { const r = ringOf(w); return r && r.trade === s.trade ? r : undefined; };
const cutters = (r: RingV2) => r.bakers.filter((b) => b.cuts);
const TRIPS = 3, MANY = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

export function openRing(c: Ctx, s: ShopV2): RingV2 {
  const { w, rng } = c, bakers: BakerV2[] = [], names = rng.shuffle([...SHOPS]);
  for (let i = 0; i < 4; i++) { const p = neighbour(c, s.hood, [me(w).id, ...bakers.map((b) => b.id)]); bakers.push({ id: p.id, shop: names[i].replace('{l}', p.last), greed: lim(rng.int(18, 74) + (p.traits.includes('greedy') ? 20 : 0) - (p.traits.includes('honest') ? 16 : 0)), nerve: lim(skill(p, 'nerve') * 6 + rng.int(-12, 16)), seen: [] }); }
  cheated(w, 'ring'); return (fiddleNow(w).ring = { since: w.day, trade: s.trade, hood: s.hood, bakers, errands: TRIPS, month: w.day, eyes: 4 });
}
export function endRing(w: World) { const f = fiddleOf(w); if (f) f.ring = undefined; }

function month(c: Ctx) {
  const { w, rng } = c, r = ringOf(w); if (!r) return; r.errands = TRIPS; r.month = w.day;
  const s = honestOf(w)?.shops.find((x) => x.trade === r.trade); if (!s) { endRing(w); return; }
  for (const b of [...r.bakers]) if (!free(w, P(w, b.id))) { r.bakers = r.bakers.filter((x) => x !== b); jotShop(w, `${b.shop} has shut. That's one fewer to agree with.`); }
  if (r.bakers.length < 2) { endRing(w); jotShop(w, 'There\'s nobody left to agree a price with.'); return; }
  const now = cutters(r);
  for (const b of r.bakers) if (!b.cuts && rng.chance((b.greed / 100) * (0.1 + now.length * 0.07))) { b.cuts = rng.pick(CUTS).key; b.since = w.day; b.found = undefined; b.seen = []; }
  const loud = cutters(r).filter((b) => !b.found); if (loud.length) { const b = rng.pick(loud); if (!r.talk || w.day - r.talk.d > 55 || !cutters(r).some((x) => x.cuts === r.talk!.way)) r.talk = { d: w.day, way: b.cuts! }; } else r.talk = undefined;
  if (cutters(r).length >= 3) { jotShop(w, 'Nobody is keeping to the price any more. The last one to notice was you.'); side(w, 'trade', -6); endRing(w); return; }
  r.eyes = lim(r.eyes + 1.2 + (s.price === 2 ? 1.4 : 0) + (yearOf(w.day) > 1975 ? 1 : 0)); side(w, 'street', -0.7);
}
/** Somebody has bought the same thing in every shop. */
const calls = ({ w, rng }: Ctx): Offer[] => { const r = ringOf(w), s = r && honestOf(w)?.shops.find((x) => x.trade === r.trade); return r && s && !r.asked && r.eyes > 22 && rng.chance((r.eyes - 20) / 155) ? [{ kind: 'v2_f_nine', with: { shop: s.id }, matters: 0.8, taken: () => { r.asked = true; } }] : []; };

// ---------------------------------------------------------------- the man who bought the same thing in nine shops

interface M { s: ShopV2; r: RingV2; first: BakerV2; fine: number }
export const NINE = new OfAFiddle<M>('v2_f_nine', {
  stamp: 'ON THE COUNTER', art: 'paper', size: 0.6, mood: 'tense', title: 'He bought the same thing in every shop on the street',
  words: ({ w }, { r, s }) => `He had a brown bag for each of them, with the name on it and the hour. He put them in a row on your counter, and yours was the last. "${cap(MANY[r.bakers.length + 1])} shops," he said, "and ${MANY[r.bakers.length + 1]} times the same price, to the cent. I'm from the Attorney General's office. My wife wants to know what we're going to do with it all."\n\nThen he told you how it works. The first of you who comes downtown and says how it was done goes home. The others don't. He has said the same thing to ${r.bakers.map((b) => P(w, b.id)!.first).join(', ').replace(/, ([^,]*)$/, ' and $1')}. He'll be at his desk from nine tomorrow.`,
  choices: ({ w }, { r, fine }) => [
    opt('first', 'Be on the step at half past eight', `You'd go home. ${cap(MANY[r.bakers.length])} people would know that it was you, and they all live here.`),
    opt('ring', 'Go round to each of them tonight', 'If nobody goes, he has a row of bags and nothing else. It goes by your presence, and by how frightened they are.'),
    opt('own', 'Go down at noon, and say that it was your idea', `It would cost you about ${$(fine)}. Nobody else would pay anything, and they'd know that as well.`),
    opt('wait', 'Say nothing, and see who goes', `One of them is thinking about it now.${cutters(r).length ? ' One of them was never very good at keeping to things.' : ''}`),
  ],
  auto: 'wait',
  chosen: (st, { s, r, first, fine }, k) => {
    const { w, rng } = st, you = me(w), p = P(w, first.id)!, all = r.bakers.map((b) => b.id); endRing(w);
    const lose = (line: string) => { pay(w, -Math.min(fine * 2, Math.max(0, you.wealth)), 'a fine, for a price'); s.name_ = lim(s.name_ - 14); side(w, 'city', -16); side(w, 'street', -14); did(w, 'Fixed a price with the whole street, and was fined for it.'); return line; };
    if (k === 'first') { for (const id of all) remember(w, id, you.id, { kind: 'wound', act: 'v2_f_went_first', w: 24 }); side(w, 'trade', -34); side(w, 'city', 8); did(w, 'Was the first to talk.', { crossed: true, knows: all[0] }); return `He gave you coffee, and it took an hour. When you came out there were two of them on the other side of the road, in their good hats. ${nm(p)} was one. ${He(p)} looked at the clock over the door, and then at you, and went home.`; }
    if (k === 'own') { pay(w, -fine, 'a fine, for a price'); for (const id of all) remember(w, id, you.id, { kind: 'debt', act: 'v2_f_took_it', w: 26 }); side(w, 'trade', 24); side(w, 'city', -6); did(w, 'Took the blame for a price that five people had agreed.'); return `"All your idea," he said. He wrote it down. He didn't believe it, and he didn't mind. That evening somebody left a ham on your step, and somebody else left a better one.`; }
    const calm = r.bakers.reduce((a, b) => a + b.nerve, 0) / r.bakers.length, odds = k === 'ring' ? lim(0.18 + skill(you, 'presence') * 0.028 + calm / 260 - cutters(r).length * 0.1, 0.08, 0.92) : lim(calm / 190, 0.04, 0.5);
    if (rng.chance(odds)) { did(w, 'Agreed a price with the whole street, and nobody ever proved it.', { crossed: true, knows: first.id }); return k === 'ring' ? `You sat in ${MANY[r.bakers.length]} kitchens, and said the same thing in each: he's got some bags. At nine the next morning all of you were behind your counters, and could see each other. He stayed at his desk until six. On Friday the prices were all different, and nobody had told anybody to do it.` : 'Nobody went. You found out later that every one of them had got as far as the corner. The prices were all different by Friday.'; }
    remember(w, you.id, first.id, { kind: 'wound', act: 'v2_f_went_first', w: 14 });
    return lose(`${nm(p)} was on the step at twenty past eight. ${k === 'ring' ? `${He(p)} had given you ${his(p)} hand on it, eleven hours before.` : `${He(p)} told him about the dinner, and who sat where.`} It was in the Clarion, with the prices. A woman you've served for years read it out to you, and then asked what it cost today.`);
  },
}, (s) => { const x = shopAt(s.w, Number(s.x.shop)), r = ringOf(s.w); return x && r ? { s: x, r, first: [...r.bakers].sort((a, b) => a.nerve - a.greed / 2 - (b.nerve - b.greed / 2))[0], fine: era(s.w, 260) } : undefined; });

// ---------------------------------------------------------------- what can be pressed

const S = (z: Z, t: number) => shopAt(z.w, t), B = (z: Z, id: number) => ringOf(z.w)?.bakers.find((b) => b.id === id);
const mine_ = (z: Z, t: number) => { const s = S(z, t); return s && inIt(z.w, s) ? undefined : ''; };
const CUT = Object.fromEntries(CUTS.map((x) => [x.key, x]));
acts('fr', {
  ring: { label: 'Have the others to dinner, and agree a price', hint: 'Four who sell what you sell. Everybody would make more.', hours: 3, price: (z) => era(z.w, 9), tip: 'Everybody puts it up on the same Monday. It\'s against the law, and the street pays for it. Each of them would do even better by quietly going lower than the rest, and sooner or later somebody will.',
    can: (z, t) => { const s = S(z, t); return !s || ringOf(z.w) || !(tradeOf(s).isA('food') || tradeOf(s).isA('shelf')) ? '' : z.w.day - (fiddleOf(z.w)?.past.ring ?? -9999) < 900 ? 'It\'s too soon after the last time.' : honestOf(z.w)!.sides.trade < 12 ? 'They wouldn\'t come. The trade doesn\'t think much of you.' : undefined; },
    run: (z, t) => { const r = openRing(z.c, S(z, t)!); return `${cap(r.bakers.map((b) => P(z.w, b.id)!.first).join(', ').replace(/, ([^,]*)$/, ' and $1'))} came, and nobody mentioned it until the fruit. Then somebody wrote a number on a matchbox, and it went round the table. It came back with nothing crossed out.`; } },
  send: { label: 'Send somebody in', hint: 'Buy something there, and see what happens.', hours: 1, tip: 'Three times a month, before anybody wonders why. Whoever you send can only see what they\'d see. If they find nothing, it may be the wrong person to have sent.', can: (z, id) => (!B(z, id) ? '' : B(z, id)!.found ? 'You know already.' : ringOf(z.w)!.errands <= 0 ? 'That\'s enough for this month. They\'ll notice.' : undefined),
    subs: (z, id) => EYES.filter((e) => !B(z, id)!.seen.includes(e.key)).map((e) => ({ key: e.key, label: e.label, hint: e.hint })),
    run: (z, id, a) => { const r = ringOf(z.w)!, b = B(z, id)!, e = EYES.find((x) => x.key === a); if (!e) return ''; r.errands--; b.seen.push(e.key); if (b.cuts && e.sees.includes(b.cuts)) { b.found = true; return `${CUT[b.cuts].seen} It's ${b.shop}.`; } return `${b.shop}: nothing. ${e.no}`; } },
  deal: { label: 'Have a word about it', hint: 'You know what they\'ve been doing.', hours: 1, can: (z, id) => (B(z, id)?.found ? undefined : ''), subs: (z, id) => { const p = P(z.w, id)!; return [
    { key: 'talk', label: 'Say that you know, and leave it there', hint: 'It goes by your presence. Some people only need to be seen.' }, { key: 'pay', label: 'Have them pay everybody back', hint: `In front of the others. ${He(p)} won't do it again, and won't forget it.` },
    { key: 'out', label: 'Put them out of it', hint: 'They\'ll sell at whatever price they like, and you\'ll be one fewer.' }, { key: 'like', label: 'Do the same, and say nothing', hint: 'You\'d get your customers back. If anybody sends somebody into your shop, it\'s finished.' }]; },
    run: (z, id, a) => {
      const { w, rng } = z, r = ringOf(w)!, b = B(z, id)!, p = P(w, id)!, s = honestOf(w)!.shops.find((x) => x.trade === r.trade)!, stop = (g: number) => { b.cuts = undefined; b.found = undefined; b.seen = []; b.greed = lim(b.greed - g); r.talk = undefined; };
      if (a === 'talk') { if (rng.chance(lim(0.2 + skill(z.me, 'presence') * 0.04, 0.2, 0.9))) { stop(14); return `You bought one, and paid ${his(p)} price for it, and then put the difference on the counter. ${He(p)} went red to the ears. "It was only until Easter," ${he(p)} said.`; } b.found = undefined; b.seen = []; b.cuts = rng.pick(CUTS.filter((x) => x.key !== b.cuts)).key; return `${He(p)} was very sorry. ${He(p)} said that it would never happen again, and that one won't.`; }
      if (a === 'pay') { stop(40); pay(w, era(w, 30), `${b.shop}, paying it back`); remember(w, id, z.me.id, { kind: 'humiliation', act: 'v2_f_paid_back', w: 14 }); b.nerve = lim(b.nerve - 18); return `${He(p)} counted it out on your table with everybody watching, and somebody's spoon going round in a cup. ${nm(p)} has never been one coin short in ${his(p)} life. When the man from downtown comes, ${he(p)}'ll remember that evening.`; }
      if (a === 'out') { r.bakers = r.bakers.filter((x) => x !== b); r.talk = undefined; r.eyes = lim(r.eyes + 7); s.custom *= 0.96; if (r.bakers.length < 2) endRing(w); return `Nobody told ${him(p)}. ${He(p)} came on the usual evening, with a cake, and there wasn't a light on.`; }
      cheated(w, 'ring'); s.custom *= 1.09; b.found = undefined; r.eyes = lim(r.eyes + 3); for (const x of r.bakers) x.greed = lim(x.greed + 14); return anew(z.c, 'v2:f:like', ['You put a basket by the till, and wrote SPOILED on it, and went and stood somewhere else.', 'You put a second card in the window at ten past six. You\'d thought that you\'d feel worse.']);
    } },
  stop: { label: 'Say that it\'s over', hint: 'Everybody goes back to charging what they like.', can: mine_, run: (z) => { endRing(z.w); return 'You told them one at a time. Two of them were relieved, one was angry, and one had stopped a month ago.'; } },
});
export const ringView = (z: Z, s: ShopV2) => {
  const r = inIt(z.w, s); if (!r) return undefined;
  return { since: r.since, trips: r.errands, talk: r.talk ? CUT[r.talk.way].talk : undefined, eyes: Math.round(r.eyes), word: r.eyes > 45 ? 'Somebody has been writing prices down' : r.eyes > 22 ? 'People have noticed that it\'s the same everywhere' : 'Nobody has thought about it',
    bakers: r.bakers.map((b) => ({ id: b.id, shop: b.shop, found: b.found && b.cuts ? CUT[b.cuts].name : undefined, tried: b.seen.map((k) => EYES.find((e) => e.key === k)!.label.replace(/,.*/, '')) })) };
};
export const RING: Fiddle = {
  key: 'ring', label: 'Agree a price with the others', gets: 'More money for all of you', pays: 'The street does. And then somebody goes behind your back.', acts: ['fr.ring', 'fr.stop'], month, calls,
  lift: (w, s) => (inIt(w, s) ? { t: 'What you all agreed', l: { spend: 0.13 } } : undefined),
  draw: (w, s) => { const r = inIt(w, s), n = r ? cutters(r).length : 0; return n ? { t: 'Somebody isn\'t keeping to the price', n: -0.055 * n } : undefined; },
  now: (z, s) => { const r = inIt(z.w, s); return r ? `${r.bakers.length + 1} of you charge the same` : undefined; }, keep: (w) => ringOf(w)?.bakers.map((b) => b.id) ?? [],
};
void isAlive;
