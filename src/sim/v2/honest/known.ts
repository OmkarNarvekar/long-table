// What a shop is known for. Somebody who works there thought of it, and it's his: if he goes, it goes with him, unless it was written down or
// he was given a reason to stay. The things themselves are on the shop's own sheet.
import { Card } from '../../cards/card';
import { Bond, Slight } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import type { Lift } from '../../data/shops/kit';
import { director } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { Later, NotePart, SumPart } from '../../directors/parts';
import { He, nm } from '../../text';
import { acts, cap, era, isAlive, lim, P, pay, skill, type Ctx } from '../kit';
import { TRADE } from './data/trades';
import { makerOf } from './posts';
import { Did, Fact_, Leans } from './results';
import { honestOf, jotShop, named, shopAt } from './state';
import type { ShopV2 } from './types';

export const markOf = (s: ShopV2, k = s.known?.k ?? s.trying?.k ?? 0) => TRADE[s.trade].marks[k] ?? TRADE[s.trade].marks[0];
export const knownLift = (s: ShopV2): Lift => { const n = (s.known?.fame ?? 0) / 100; return n ? { draw: n * 0.12, reach: n * 0.3, spend: n * 0.04 } : {}; };
/** How far the word has got. */
export const farWord = (n: number) => ['Two streets know about it', 'The ward knows about it', 'People come over the bridge for it', 'It\'s been in the paper', 'Visitors are brought to see it'][Math.min(4, Math.floor(n / 20))];

const at = (s: Stage) => shopAt(s.w, s.n('shop')), hand = (s: Stage) => at(s)?.hands.find((h) => h.id === s.n('who'));
/** It can be put on a counter with a cloth over it. */
const eaten = (s: Stage) => { const x = at(s); return !!x && TRADE[x.trade].isA('food'); };
const happier = (n: number) => (s: Stage) => { const h = hand(s); if (h) h.glad = lim(h.glad + n); };
const note = () => new NotePart(() => '', true), cast = { who: new Later(), shop: note(), mark: note(), line: note(), place: note(), paper: note() };
/** They've gone, and so has it. */
export function lose(c: Ctx, s: ShopV2, how: 'gone' | 'dead') {
  const { w } = c, k = s.known!, p = P(w, k.by), mark = markOf(s)[0]; s.known = undefined; named(s, -6);
  if (how === 'dead') { jotShop(w, `Nobody else ever knew how to do ${mark}.`); return; }
  if (p && isAlive(p)) { s.rival = { name: `${p.first} ${p.last}'s`, by: p.id, hard: 30 + k.fame * 0.4 }; jotShop(w, `${nm(p)} has opened across the road from ${s.name}, and ${mark} is in the window.`); }
}
const leaves = (s: Stage) => { const x = at(s); if (!x) return; x.hands = x.hands.filter((h) => h.id !== s.n('who')); if (x.known && !x.known.paper) lose(s.c, x, 'gone'); };
const wrote = (s: Stage) => { const x = at(s); if (x?.known) x.known.paper = true; };

export const KNOWN_CARDS = [
  new Card('v2_h_mark', {
    cast, stamp: 'BEFORE YOU OPEN', art: 'table', waits: null, title: [[eaten, '{who} would like you to try something'], '{who} has got it right', 'It took four months', 'Something of your own'],
    words: [[eaten, `{who.name} has been in since four, and there's one on the counter with a cloth over it. {who.He} doesn't say anything. {who.He} takes the cloth off and looks at the wall.\n\nIt's {mark}. {line} You know what it is before you've finished with it. You look at each other.`],
      `"Don't look yet," says {who.name}. You look at the wall. You can hear how nervous {who.he} is, and then you're told that you can turn round.\n\nIt's {mark}. {line} Neither of you says anything. A customer has put his head in at the door, and he can't say anything either.`,
      `{who.name} has been staying behind for months, with the lamp on, and nobody was to ask. This morning {who.he} wanted you there before you opened, and {who.he} had put on a clean collar.\n\nIt's {mark}. {line} You asked {who.him} to do it again. It was just as good the second time.`,
      `You came in by the back, and they were all standing round {who.name}, and nobody was working. It's {mark}. {line}\n\n{who.He} has been at it since you asked, and it has cost {who.him} most of {who.his} Sundays. {who.He} looks as if {who.he} would like to sit down.`],
    auto: 'name', answers: {
      name: { say: `"Put your name on it."`, hint: `{who} would remember that. So would anybody who's looking for somebody like {who.him}.`, does: [happier(24), new Bond('who', 'v2_h_named', 18), (s) => { const x = at(s); if (x?.known) x.known.fame += 8; }], ends: [`There's a card in the window with {who.his} name on it, in {who.his} own writing. {who.He} has walked past it eleven times.`, `You painted it on the glass yourself. {who.He} came out to tell you that you'd spelled it right, and stood there for some time, checking.`, `{who.He} said that {who.he} didn't want any fuss. Nine people have been in to look at it since, and they've all got {who.his} nose.`] },
      shop: { say: `"It'll look very well under the shop's name."`, hint: `People will ask for the shop, and not for {who.him}. {who.He} may not mind.`, does: [happier(-6), (s) => named(at(s), 5)], ends: [`"Of course," {who.he} said. {who.He} folded a cloth in four, and then in eight.`, `{who.He} said that it was only fair. {who.He} used to hum.`] },
      paper: { say: `"Write it down for me. All of it."`, hint: `Then it belongs to the shop, whoever leaves. {who.He}'ll know why you're asking.`, does: [happier(-22), new Slight('who', 'v2_h_written', 6), wrote], ends: [`{who.He} wrote it out on the back of an invoice, standing up. {who.He} asked if you'd like it signed. It's in the safe.`, `It came to a page and a half. Under the last line {who.he} put the date, and the time, and pressed quite hard. It's in the safe.`] },
    },
  }),
  new Card('v2_h_mark_offer', {
    cast: { ...cast, more: new SumPart(({ w }) => era(w, 90)) }, stamp: 'CLOSING TIME', art: 'papers', waits: null, title: ['The Regent has written to {who}', 'Somebody wants {who}'],
    words: ['{who.name} showed you the letter {who.self}, which you\'ll remember. It\'s on hotel paper. They\'d like {who.him}, and they\'d like {mark}, and they\'ve underlined the second one. It\'s twice what you pay.\n\n[paper:1? You\'ve got it written down. {who.He} knows that, and hasn\'t mentioned it.|It isn\'t written down anywhere. It\'s in {who.his} hands.]',
      `There's a card with a gold edge on {who.name}'s bench, and {who.he} has turned it over so that you won't see it. You've seen it. A hotel would like {who.him}, and {mark}, by the first of the month. There's a figure, and it's twice yours.\n\n[paper:1? You'd still have it in the safe, on paper.|You've got nothing on paper. You've got {who.him}.]`,
      'A man in very good shoes had {mark}, and then he had another one, and then he asked who made it. {who.name} came to tell you about it afterwards with {who.his} apron still on. There\'d be a room, and a white hat, and twice the money.\n\n[paper:1? You\'ve got it written down, at any rate.|Nobody else knows how it\'s done. You\'ve never asked.]'],
    auto: 'raise', answers: {
      raise: { say: `Find {who.him} another {more}.`, cost: 'more', hint: `It'd do for now. They can write again.`, does: [happier(20)], ends: [`{who.He} took it, and said that {who.he} hadn't wanted to go. The hotel has a very big kitchen, and nobody in it sings.`, `{who.He} wrote back to them that night, and showed you the letter first. There was a line in it about you that you'd have liked on the wall.`, `"I'd have been somebody there," {who.he} said, and went back in, and was somebody here.`] },
      part: { say: `"Then have a part of it. A tenth."`, hint: `A tenth of what the shop makes, for good. {who.He}'d never leave.`, does: [happier(60), new Bond('who', 'v2_h_partner', 40), (s) => { const x = at(s); if (x?.known) x.known.part = true; }, Did('Gave a part of the shop to somebody who worked in it.')], ends: `{who.He} sat down on a sack. After a while {who.he} asked if {who.he} could tell {who.his} mother. On Monday {who.he} was in at three, and had moved the counter.` },
      write: { say: `"Will you write it down before you go?"`, if: (s) => !at(s)?.known?.paper, hint: `{who.He} might. It goes by your presence, and by how you've treated {who.him}.`, goes: [{ odds: (s) => lim(0.1 + (skill(s.you, 'presence') - 6) * 0.03 + (hand(s)?.glad ?? 40) / 200, 0.08, 0.9), does: [wrote, leaves, new Leans('trade', 4)], ends: `{who.He} did it at the kitchen table, over two evenings, with drawings. {who.He} left out one thing, and came back from the end of the street to tell you.` }, { does: [leaves], ends: `{who.He} looked at you for a while. "It isn't the sort of thing you can write down," {who.he} said. {who.He} left the apron on the hook, very straight. The hotel lasted a month, and then there was a sign across the road.` }] },
      go: { say: `Shake {who.his} hand, and wish {who.him} luck.`, hint: `[paper:1? You'd still have it on paper.|It'd go when {who.he} goes.]`, does: [new Bond('who', 'v2_h_luck', 14), leaves, Did('Let somebody go, and wished them luck.')], ends: `You gave {who.him} the good knife. [paper:1? Somebody else makes it now. It's the same, and people hold it up to the light.|The next day eleven people asked for it. You told them that it was finished, and one of them thought you meant for today.]` },
    },
  }),
  new Card('v2_h_mark_tins', {
    cast: { ...cast, sum: new SumPart(({ w }, x) => era(w, 900 + (shopAt(w, Number(x.shop))?.known?.fame ?? 40) * 26)) }, stamp: 'A MAN FROM OUT OF TOWN', art: 'papers', waits: null, title: ['They\'d like to put it in a tin', 'He has brought a drawing of the box'],
    words: `He has come on the train with a case full of coloured pictures. In all of them it's {mark}, and it has a face, and it's waving. His company would make it by the million. You'd have {sum}, today, and your name on the side in small letters.\n\nHe tried one while he talked. He stopped talking for a moment, and then he looked at his watch.`,
    auto: 'no', answers: {
      sell: { say: `Take the {sum}.`, hint: `Everybody would have heard of it. It wouldn't be yours.`, does: [(s) => { pay(s.w, s.n('sum'), 'a name on a tin'); const x = at(s); if (x?.known) { x.known.fame *= 0.35; named(x, -9); } }, happier(-30), new Fact_('Sold what the shop was known for, and it went into a tin.')], ends: `It's in every railway station. {who} bought one, and brought it in, and put it on the counter, and nobody opened it.` },
      no: { say: `"It doesn't travel."`, hint: `It'd get about that you'd said so.`, does: [happier(12), (s) => { const x = at(s); if (x?.known) x.known.fame = lim(x.known.fame + 9); named(x, 4); }, Did('Wouldn\'t have it put in a tin.')], ends: `He left you the drawing. It's up in the back, over the sink. Somebody has given it a moustache.` },
      own: { say: `"I'll put it in a tin myself."`, if: (s) => (at(s)?.grown ?? 0) >= 3, hint: `You've got what it takes to do it. It'd cost you, and it could go very well.`, cost: ['sum', 0.4], goes: [{ odds: (s) => lim(0.3 + skill(s.you, 'acumen') * 0.035, 0.2, 0.9), does: [(s) => { const x = at(s); if (x?.known) x.known.fame = lim(x.known.fame + 22); pay(s.w, s.n('sum') * 1.3, 'your own tins'); }, new Leans('trade', 8)], ends: `It has {who}'s face on it, not smiling. You sold nine thousand by the spring. The man from out of town has sent you a very short letter.` }, { does: [(s) => named(at(s), -3)], ends: `It doesn't travel. You'd told him so. You ate them till March.` }] },
    },
  }),
  new Card('v2_h_mark_copy', {
    cast: { ...cast, fee: new SumPart(({ w }) => era(w, 60)) }, stamp: 'ACROSS THE ROAD', art: 'street', waits: null, title: ['They\'re selling it at half price', 'That\'s yours, in their window', 'Somebody has borrowed {mark}'],
    words: [`There's a queue over there, and it's for {mark}. It isn't {mark}. It's the right shape and somebody has painted a sign. {who} went across in {who.his} hat and bought one, and has put it on your counter in two halves, like a doctor.`,
      `They've hung a banner right across the front of the place opposite, and it says that they had {mark} first. They've spelled "first" wrong. {who.name} has been standing in your window since eight, with {who.his} arms folded, counting who goes in.\n\nSome of them are yours.`,
      `A man stopped you in the street, to say how much he'd enjoyed {mark}. You thanked him. It was even cheaper than the last time, he said, and he pointed at the wrong side of the road.\n\n{who.name} has been across already. {who.He} came back, and washed {who.his} hands, and won't talk about it.`],
    auto: 'better', answers: {
      better: { say: `Hand out a hundred of the real one, in the street, for nothing.`, hint: `It goes by how good {who} is.`, goes: [{ odds: (s) => lim((hand(s)?.craft ?? 40) / 100 + 0.1, 0.2, 0.92), does: [(s) => { const x = at(s); if (x?.known) x.known.fame = lim(x.known.fame + 12); if (x) x.custom *= 1.05; }, happier(10)], ends: [`People stood in the road with one in each hand. By four o'clock they were standing in your queue. The sign over there says "Buttons" now.`, `It took all morning. The other queue turned round, one at a time, and came over to see what it had been queuing for.`] }, { does: [(s) => named(at(s), -3)], ends: [`It rained. A great many people said that they couldn't tell the difference, and one of them was {who}'s aunt.`, `You'd run out by eleven. Everybody who hadn't had any went across the road for it.`] }] },
      sign: { say: `Put up a sign: "The other one is across the road."`, hint: `It goes by your cunning.`, goes: [{ odds: (s) => lim(0.25 + skill(s.you, 'cunning') * 0.04, 0.2, 0.9), does: [(s) => { const x = at(s); if (x?.known) x.known.fame = lim(x.known.fame + 7); named(x, 3); }], ends: [`A reporter took a photograph of it. It was on page three, next to a flood.`, `People came over the bridge to look at the sign. Then they crossed the road the right way.`] }, { does: [(s) => named(at(s), -2)], ends: `So they went across the road.` }] },
      law: { say: `Send them a letter from a lawyer.`, cost: 'fee', hint: `It'd take a year. City Hall likes to see it done properly.`, does: [new Leans('city', 5)], ends: [`They've changed the name by one letter. The lawyer says that it's a very interesting letter.`, `They've put it up in their window. A good many people have stopped to read it, and it does say which of you was first.`] },
    },
  }),
];

/** How it's coming on, and how far the word of it has got. */
export function knownMonth(c: Ctx, s: ShopV2) {
  const { w, rng } = c, t = s.trying;
  if (t) {
    const x = s.hands.find((q) => q.id === t.by); if (!x) { s.trying = undefined; jotShop(w, `Whoever was working on ${markOf(s, t.k)[0]} has gone.`); }
    else { t.done += 9 + x.craft * 0.2 + (s.goods === 2 ? 7 : 0) + rng.int(0, 6); if (t.done >= 100) { s.trying = undefined; s.known = { k: t.k, by: t.by, fame: 10, since: w.day }; const [mark, line] = markOf(s); jotShop(w, `${cap(mark)} is on sale at ${s.name}.`); if (!w.player.auto && !s.orders) director.bring(c, 'v2_h_mark', { who: t.by, shop: s.id, mark, line, place: s.name }, true); } }
  }
  const k = s.known; if (!k) return; const x = s.hands.find((q) => q.id === k.by), p = P(w, k.by), craft = x?.craft ?? makerOf(w, s)?.craft ?? 25;
  if (!x && !k.paper) { lose(c, s, isAlive(p) ? 'gone' : 'dead'); return; }
  k.fame = lim(k.fame + ((craft - 22) / 38 + [-1, 0.3, 1][s.goods]) * (1 - k.fame / 110) - (x ? 0 : 0.35)); if (x && k.part) { x.glad = Math.max(x.glad, 80); const n = s.books[s.books.length - 1]?.net ?? 0; if (n > 0) pay(w, -Math.round(n / 10), `${p!.first}'s tenth of ${s.name}`); }
}
/** Whoever else has heard of it, for the Director to choose from: a hotel, a man with a drawing of a tin, and the shop across the road. */
export const KNOWN_CALLS = new Caller('what the shop is known for', {
  offers: ({ w, rng }) => {
    const h = honestOf(w); if (!h || w.day - (h.had.mark ?? -999) < 240) return [];
    return h.shops.flatMap((s): Offer[] => {
      const k = s.known; if (!k || !s.hands.some((q) => q.id === k.by)) return [];
      const [mark, line] = markOf(s), out: Offer[] = [], add = (kind: string, more?: () => void) => out.push({ kind, with: { who: k.by, shop: s.id, mark, line, place: s.name, paper: k.paper ? 1 : 0 }, taken: () => { h.had.mark = w.day; more?.(); } });
      if (!k.part && k.fame > 22 && rng.chance(0.08)) add('v2_h_mark_offer');
      if (k.fame > 48 && !h.had[`tins:${s.id}`] && rng.chance(0.066)) add('v2_h_mark_tins', () => { h.had[`tins:${s.id}`] = w.day; });
      if (k.fame > 30 && !s.rival && !s.orders && rng.chance(0.044)) add('v2_h_mark_copy');
      return out;
    });
  },
});

export const startOn = (s: ShopV2, k: number, h: { id: number; glad: number }) => { s.trying = { k, by: h.id, done: 0 }; h.glad = lim(h.glad + 6); };
acts('hk', {
  try: {
    label: 'Come up with something of your own', hint: 'Something that people would cross the bridge for.', hours: 2, price: (z, t) => (shopAt(z.w, t) ? era(z.w, 40) : 0),
    tip: 'Whoever does the work tries things out before you open, for about four months. If it comes off, the shop is known for it, and people come from further away every year. It belongs to whoever thought of it.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s || s.known ? '' : s.trying ? 'Somebody is at it already.' : !makerOf(z.w, s) ? 'Nobody here does the work itself.' : makerOf(z.w, s)!.craft < 34 ? 'Nobody here is good enough yet.' : undefined; },
    subs: (z, t) => TRADE[shopAt(z.w, t)!.trade].marks.map(([name, line], i) => ({ key: String(i), label: cap(name), hint: line })),
    run: (z, t, a) => { const s = shopAt(z.w, t)!, h = makerOf(z.w, s)!, p = P(z.w, h.id)!; startOn(s, Number(a), h); return `You asked ${nm(p)} if it could be done. ${He(p)} said no, and was still there at nine o'clock, with the lamp on.`; },
  },
});
