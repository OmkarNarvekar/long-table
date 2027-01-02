// The letters that come of having things, and of not having them. Which of them there's a reason for is worked out here; whether this is the
// month for it is the Director's business.
import { Card } from '../../cards/card';
import { Bond, Esteem, Heat, Slight, Standing } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import type { Cast, Pitch } from '../../director';
import { NotePart, PersonPart, SumPart, type AsksPerson } from '../../directors/parts';
import { era, free, isAlive, lim, loyalty, me, P, pay, skill, type Ctx, type Person, type World } from '../kit';
import { WANTS, askers, type WantDef } from './data/wants';
import { corner, loudness, over, show, showOf } from './show';
import { def, family, gone, indoors, ownOf, sortOf, the, thing, use, useOf, wearing, wrote } from './state';
import { give } from './things';
import type { Item } from './types';

/** One of a few people, whom the mechanic can name. */
export class OneOf extends PersonPart {
  constructor(private readonly few: (w: World) => (Person | undefined)[], want: AsksPerson = {}) { super({ age: [0, 120], ...want }); }
  protected pool({ w }: Ctx) { return this.few(w).filter((p): p is Person => !!p); }
}
export const it = (s: Stage) => thing(s.w, s.n('thing')), loses = (t: string) => (s: Stage) => { const x = it(s); if (x) gone(s.w, x, t.replace('{who}', s.p('who')?.first ?? 'somebody')); };
export const named = (of: (w: World, so: Cast) => Item | undefined) => ({ thing: new NotePart(({ w }, so) => of(w, so)?.id ?? 0), what: new NotePart(({ w }, so) => { const x = of(w, so); return x ? def(x).n : 'coat'; }) });
const quiet = (part: number) => (s: Stage) => { ownOf(s.w).loud *= part; };
const note = () => new NotePart(() => '');

// ---------------------------------------------------------------- what the family would like

class Want extends Card {
  constructor(readonly d: WantDef) {
    super(`v2_o_want_${d.key}`, {
      cast: { who: new OneOf((w) => askers(w, d)), cost: new SumPart(({ w }) => d.cost(w)) }, stamp: 'AT HOME', art: 'table', mood: 'warm', size: 0.35, title: d.title, words: d.words, auto: 'no',
      answers: {
        yes: { say: d.yes, hint: d.hint, cost: 'cost', does: [new Bond('who', 'v2_o_asked', 13), (s) => { const q = s.p('who'); ownOf(s.w).had[`gave:${q?.id}`] = s.w.day; if (q) d.does?.({ c: s.c, w: s.w, rng: s.rng, me: s.you, v: s.w.v2! }, q); }], ends: d.done },
        no: { say: 'Say that it isn\'t a good time.', hint: 'It may be true.', does: [new Slight('who', 'v2_o_not_now', 4)], ends: d.not },
      },
    });
  }
}
export const WANT_CARDS = WANTS.map((d) => new Want(d));

// ---------------------------------------------------------------- the rest

const nice = (w: World) => wearing(w).filter((x) => ['coat', 'hat', 'watch', 'ring'].includes(def(x).sort) && def(x).show >= 3 && !x.whose).sort((p, q) => def(q).show - def(p).show)[0];
const friends = (w: World) => [...(w.v2?.small?.friends ?? []).map((f) => P(w, f.id)), ...(w.player.guys ?? []).map((id) => P(w, id))];
const taken = (w: World) => wearing(w).filter((x) => x.whose !== undefined && isAlive(P(w, x.whose)) && free(w, P(w, x.whose)) && sortOf(x).worn);

export const ADMIRE = new Card('v2_o_admire', {
  cast: { who: new OneOf(friends, { age: [15, 80] }), ...named(nice) }, stamp: 'YOUR OWN BACK', art: 'door', mood: 'warm', size: 0.3, title: ['{who} can\'t stop looking at the {what}', 'It\'s only the {what}'],
  words: [`{who.name} has asked what time it is, and whether it's raining, and both times {who.he} was looking at the {what}. {who.He} has never had anything that wasn't his brother's first, or his father's, or somebody's.\n\nThe others have noticed. They're waiting to see what you'll do.`.replace(/his brother/g, '{who.his} brother').replace(/his father/g, '{who.his} father'), `"That's a good {what}," said {who.name}. It's the third time tonight. {who.He} put out a finger and touched it, and then {who.he} said sorry to it.`],
  auto: 'no', answers: {
    give: { say: `Take it off, and hold it out.`, hint: `You'd have to buy another one. {who.He} would never forget it.`, does: [(s) => { const x = it(s), q = s.p('who'); if (x && q) give(s.w, x, q); }, new Standing(1)], ends: `{who.He} wouldn't take it, and wouldn't take it, and then {who.he} had it on. {who.He} walked home in the middle of the road, where the lamps are.` },
    lend: { say: `"Wear it till Sunday."`, hint: `You'd get it back.`, does: [new Bond('who', 'v2_o_lent', 6), (s) => { const x = it(s); if (x) wrote(s.w, x, `${s.p('who')?.first} had it for a week.`); }], ends: `{who.He} brought it back on Sunday, wrapped in a pillowcase. {who.He} had been to see {who.his} mother in it.` },
    no: { say: `Tell {who.him} what it cost.`, hint: `{who.He}'d know what to aim for.`, does: [new Esteem('who', 'v2_o_priced', 3)], ends: `{who.He} said the number to {who.self}, twice. You could see it going in.` },
  },
});
export const ABOVE = new Card('v2_o_above', {
  cast: { who: new OneOf((w) => [over(w)]), ...named(nice) }, stamp: 'A WORD', art: 'table', mood: 'tense', size: 0.5, title: ['{who} has noticed the {what}', '{who} wants to know who your tailor is'],
  words: [`{who.name} got up when you came in, and walked all the way round you, and felt the {what} between two fingers. "Look at this," {who.he} said to the room. "Look what I've got working for me."\n\nEverybody laughed. {who} laughed for longer than anybody. {who.His} own is four years old, and it was a good one.`, `"What do I give you?" said {who.name}. You told {who.him}. {who.He} looked at the {what}, and counted something on {who.his} fingers, and ran out.`],
  auto: 'away', answers: {
    give: { say: `"I was hoping that you'd like it. It's for you."`, hint: `It's the oldest answer there is. {who.He}'d know that, and take it.`, does: [(s) => { const x = it(s), q = s.p('who'); if (x && q) give(s.w, x, q); }, new Standing(2)], ends: `{who.He} had it on before you'd finished. {who.He} looked at {who.self} in the window. "It was made for me," {who.he} said, and nobody in the room breathed out until {who.he} smiled.` },
    joke: { say: `"I'm paying for it until I'm ninety."`, hint: `It goes by your presence.`, goes: [{ odds: (s) => lim(0.3 + skill(s.you, 'presence') * 0.03, 0.2, 0.9), does: [new Bond('who', 'v2_o_laughed', 5)], ends: `{who.He} hit you on the back. {who.He} has told it to three people since, as something that {who.he} said.` }, { does: [new Slight('who', 'v2_o_outdone', 8)], ends: `"Ninety," said {who}. {who.He} said it again on {who.his} way to the door, without the joke in it.` }] },
    away: { say: `Leave it at home for a while.`, hint: `You'd look like less. It's sometimes a good idea.`, does: [(s) => { const x = it(s); if (x) use(s.w, x, false); }], ends: `You came in the old one on Monday. {who} didn't say anything about it. {who.He} moved over, and there was room on the bench.` },
    stand: { say: `"I earn it."`, hint: `It's true. The others would like it. {who} wouldn't.`, does: [new Slight('who', 'v2_o_outdone', 12), new Standing(3)], ends: `Nobody laughed that time. "So you do," said {who}, and sat down, and asked for the book.` },
  },
});
export const WHOSE = new Card('v2_o_whose', {
  cast: { who: new OneOf((w) => taken(w).map((x) => P(w, x.whose))), ...named((w, so) => taken(w).find((x) => x.whose === Number(so.who)) ?? taken(w)[0]), cost: new SumPart(({ w }, so) => Math.max(1, Math.round(era(w, 100) / 100 * def(thing(w, Number(so.thing)) ?? { k: 'nickel' }).price * 0.6))) }, stamp: 'ON THE TRAM', art: 'street', mood: 'tense', size: 0.5, title: ['{who} knows that {what}', 'Somebody is looking at the {what}'],
  words: [`{who.name} has been looking at it since the bridge, and has moved two seats to look at it from the other side. "Excuse me," {who.he} said. "There's a scratch underneath that looks like a seven."\n\nThere is. You've often wondered about it.\n\n"I did that," said {who}. "I was six."`, `"That was my father's," said {who.name}. {who.He} said it quite quietly. {who.He} wasn't asking. The {what} was in a drawer, {who.he} said, and then one night the drawer was on the floor.\n\nThe whole tram was reading its newspaper.`],
  auto: 'back', answers: {
    back: { say: `Take it off, and give it back.`, hint: `You'd have nothing. {who.He} would know something about you, and it wouldn't be what you'd think.`, does: [new Bond('who', 'v2_o_gave_back', 22), new Heat(-3), loses('given back to {who}')], ends: `{who.He} held it in both hands. {who.He} asked for your name, and you told {who.him} it, and it was the right one. {who.He} got off at the next stop, which wasn't {who.hers} at all.`.replace('{who.hers}', '{who.his} stop') },
    pay: { say: `"What was it worth to you?" Give {who.him} {cost}.`, cost: 'cost', hint: `Then it'd be yours.`, does: [new Slight('who', 'v2_o_paid_for', 3), (s) => { const x = it(s), q = s.p('who'); if (q) q.wealth += s.n('cost'); if (x) { x.whose = undefined; wrote(s.w, x, `You paid ${q?.first} for it, on a tram.`); } }], ends: `{who.He} looked at the money for two stops. {who.He} took it. "It never kept time," {who.he} said, and looked out of the window.` },
    no: { say: `"There must be a lot of them."`, hint: `There's only one with a seven on it. {who.He} might go to somebody about it.`, does: [new Slight('who', 'v2_o_denied', 12)], goes: [{ odds: 0.4, does: [new Heat(9), (s) => { const x = it(s); if (x) x.seen = lim((x.seen ?? 0) + 45); }], ends: `{who.He} said that there must be. On Thursday a sergeant asked you the time.` }, { ends: `{who.He} said that there must be. {who.He} watched you get off. {who.He} hadn't blinked since the bridge.` }] },
  },
});
export const SEEN = new Card('v2_o_seen', {
  cast: { who: new PersonPart({ roles: ['patrolman', 'sergeant', 'detective'], life: false, age: [21, 66] }), ...named((w) => wearing(w).find((x) => (x.seen ?? 0) > 25 && def(x).sort === 'car') ?? wearing(w).find((x) => (x.seen ?? 0) > 25)) }, stamp: 'OUTSIDE YOUR DOOR', art: 'street', mood: 'tense', size: 0.5, title: ['{who} is walking round the {what}', 'Somebody has described the {what}'],
  words: `{who.name} was standing next to you when you noticed {who.him}. {who.He} has a page in {who.his} notebook with a drawing on it, and it isn't a bad drawing. It's the {what}. Somebody saw it from an upstairs window, on a night that you'd remember.\n\n"There can't be many of these about," {who.he} said. {who.He} sounded sorry about it.`,
  auto: 'lent', answers: {
    lent: { say: `"I lent it to somebody."`, hint: `It goes by your cunning. {who.He}'d want to know who.`, goes: [{ odds: (s) => lim(0.25 + skill(s.you, 'cunning') * 0.035, 0.2, 0.9), does: [(s) => { const x = it(s); if (x) x.seen = undefined; }], ends: `You gave {who.him} a name. It's on a stone in Saint Anne's churchyard, and it's spelled the same way. {who} wrote it down, and shut the book on the drawing.` }, { does: [new Heat(12)], ends: `"Which somebody?" said {who}. You both waited. {who.He} wrote down that you were thinking about it.` }] },
    gift: { say: `"Would you like it?"`, hint: `It'd be gone, and so would the drawing. {who} would have been bought.`, does: [new Bond('who', 'v2_o_gave', 12), new Heat(-6), loses('{who} has it now')], ends: `{who.He} looked up the street, and down it. "My brother-in-law could use one of those," {who.he} said, and tore out the page.` },
    book: { say: `"Then you'll be able to find the others."`, hint: `It's what somebody would say who hadn't done anything.`, does: [new Heat(5)], ends: `{who.He} shut the notebook. {who.He} has walked past every evening since, on the other side, and looked at it.` },
  },
});
export const TAX = new Card('v2_o_tax', {
  cast: { who: new PersonPart({ roles: ['official', 'clerk', 'detective'], life: false, age: [24, 66] }), sum: new SumPart(({ w }) => ownOf(w).loud), cost: new SumPart(({ w }) => ownOf(w).loud * 0.35), what: new NotePart(({ w }) => { const x = indoors(w).filter((y) => def(y).sort !== 'drink').sort((p, q) => def(q).show - def(p).show)[0]; return x && def(x).show >= 4 ? the(x) : 'the house'; }) }, stamp: 'TWO O\'CLOCK, WEDNESDAY', art: 'papers', waits: null, mood: 'tense', size: 0.6,
  title: ['{who} has been adding you up', 'Somebody has been asking what you paid for it'],
  words: [`{who.name} is from the tax office. {who.He} has a cold, and a briefcase, and a list. {who.He} has been to your tailor, and the garage, and the butcher, and {who.he} hopes that you don't mind. It comes to {sum} more than anybody can think of a reason for.\n\n{who.He} blew {who.his} nose. "I expect that it's quite simple," {who.he} said.`, `They sent {who.name}, who is very polite. {who.He} admired {what}. {who.He} wondered what a thing like that costs, and you told {who.him}, and {who.he} already had it written down.\n\nThere's {sum}, {who.he} said, that {who.he} would like to understand.`],
  auto: 'pay', answers: {
    pay: { say: `"I was going to come and see you about that." Pay {cost}.`, cost: 'cost', hint: `It would be over, and the money would be yours.`, does: [quiet(0)], ends: `{who.He} wrote you a receipt, and blotted it. {who.He} seemed disappointed. {who.He} had brought sandwiches.` },
    luck: { say: `"I've been very lucky with horses."`, hint: `It goes by your cunning, and by how much there is to explain. It'd be worse if {who.he} doesn't believe you.`, goes: [{ odds: (s) => lim(0.62 + (skill(s.you, 'cunning') - 9) * 0.035 - loudness(s.w) / 260, 0.1, 0.88), does: [quiet(0.3)], ends: `{who.He} asked which horses. You told {who.him}. {who.He} follows them {who.self}, a little, {who.he} said, and you talked about it until it was dark.`.replace(', a little,', ', on Saturdays,') }, { does: [new Heat(12), quiet(0.8), (s) => { const n = Math.min(s.you.wealth, s.n('cost') * 1.5); pay(s.w, -n, 'what was owed, and a penalty'); }], ends: `{who.He} asked which horses. {who.He} had a list of those too. There was a penalty, and then there was a penalty for the first one.` }] },
    name: { say: `"It belongs to one of the family."`, if: (s) => !!ownOf(s.w).name && isAlive(P(s.w, ownOf(s.w).name!.who)), hint: `You've got the paper that says so.`, does: [quiet(0.15)], ends: `You showed {who.him} the paper. {who.He} read both sides of it. "They must be very fond of you," {who.he} said.` },
    call: { say: `"You'd better talk to my lawyer."`, hint: `It'd take months, and they'd look at everything else as well.`, does: [new Heat(7), quiet(0.65)], ends: `"Of course," said {who}, and wrote down the lawyer's name. {who.He} already knew how to spell it.` },
  },
});
export const TITLE = new Card('v2_o_name', {
  cast: { who: new OneOf((w) => [P(w, ownOf(w).name?.who)]), sum: new SumPart(({ w }) => ownOf(w).name?.n ?? 0), cost: new SumPart(({ w }) => (ownOf(w).name?.n ?? 0) * 0.25) }, stamp: 'IN THE FAMILY', art: 'papers', mood: 'plain', size: 0.45, title: ['{who} has been reading {who.his} copy', '{who} owns a good deal, it turns out'],
  words: `You put {sum} of yours in {who.name}'s name, and {who.he} signed for it, and {who.he} laughed. {who.He} isn't laughing now. {who.He} has had a word with somebody who knows about these things.\n\n"I only want to understand it," {who.he} said. "Suppose I wanted to sell some of it."`,
  auto: 'part', answers: {
    part: { say: `"Then have some of it." Give {who.him} {cost}.`, cost: 'cost', hint: `{who.He}'d sign it back.`, does: [new Bond('who', 'v2_o_asked', 8), (s) => { const q = s.p('who'); if (q) q.wealth += s.n('cost'); ownOf(s.w).name = undefined; }], ends: `{who.He} signed it back to you at the kitchen table, and then {who.he} asked if you'd got any more that needed looking after.` },
    talk: { say: `Remind {who.him} whose it is.`, hint: `It goes by what {who.he} thinks of you.`, goes: [{ odds: (s) => { const q = s.p('who'); return q ? lim(0.45 + loyalty(s.w, q.id, s.you.id) / 200, 0.15, 0.92) : 0.5; }, does: [(s) => { ownOf(s.w).name = undefined; }], ends: `{who.He} went red, and got the paper out of the drawer, and tore it across. Then you both had to look for the pieces, because you needed them.` }, { does: [new Slight('who', 'v2_o_not_now', 9), (s) => { const n = Math.min(s.you.wealth, s.n('sum') * 0.4); pay(s.w, -n, 'what was in somebody else\'s name'); ownOf(s.w).name = undefined; }], ends: `"It says here that it's mine," said {who}. {who.He} sold what {who.he} could by the end of the week. {who.He}'ll be at your mother's on Sunday, and so will you.` }] },
    leave: { say: `"Leave it as it is. You'll never have to do anything."`, hint: `{who.He}'ll be back.`, does: [new Slight('who', 'v2_o_not_now', 3)], ends: `{who.He} folded it up along the old folds. You heard the drawer.` },
  },
});
export const TIN = new Card('v2_o_tin', {
  cast: { who: new OneOf((w) => family(w).filter((p) => p.outfitId === null && p.id !== me(w).spouse && p.id !== me(w).mother), { age: [16, 60] }), cost: new SumPart(({ w }) => me(w).wealth * 0.12) }, stamp: 'UNDER THE FLOOR', art: 'door', mood: 'tense', size: 0.5, title: ['One of the boards is loose', 'It\'s lighter than it was'],
  words: `You count it on the first of the month, with the curtain shut. It's {cost} short. You counted it again. The dust on the tin has a hand in it, and it isn't your hand.\n\n{who.name} was here on Tuesday. {who.He} asked for a glass of water, and was a long time finding the glasses. {who.He} has new shoes.`,
  auto: 'leave', answers: {
    ask: { say: `Ask {who.him} about the shoes.`, hint: `You might get some of it back. It'd be said, though.`, does: [new Slight('who', 'v2_o_shoes', 7)], goes: [{ odds: 0.55, does: [(s) => pay(s.w, -s.n('cost') * 0.4, 'what was gone from the tin')], ends: `{who.He} took the shoes off, there and then, and put them on your table. Most of the rest was in the left one.` }, { does: [(s) => pay(s.w, -s.n('cost'), 'what was gone from the tin')], ends: `They were a present, {who.he} said. {who.He} told you who from, and {who.he} cried, and you've no idea.` }] },
    leave: { say: `Move the tin, and say nothing.`, hint: `You'd know. {who.He}'d know that you know.`, does: [new Bond('who', 'v2_o_said_nothing', 9), (s) => pay(s.w, -s.n('cost'), 'what was gone from the tin')], ends: `It's behind the flue now. {who} came on Sunday in the old shoes, and washed up without being asked, and then did the windows.` },
    gift: { say: `Buy {who.him} a coat to go with them.`, if: (s) => s.you.wealth > era(s.w, 200), hint: `It'd cost you more. Nobody has ever thought of a worse punishment.`, does: [new Bond('who', 'v2_o_gave', 16), (s) => pay(s.w, -s.n('cost') - era(s.w, 18), 'what was gone, and a coat')], ends: `{who.He} put it on very slowly. {who.He} has paid back a dollar every Friday since, in an envelope, and neither of you has mentioned it.` },
  },
});
export const LATE = new Card('v2_o_late', {
  cast: { who: new PersonPart({ age: [0, 120], anywhere: true }), dealer: note(), what: note(), cost: new SumPart(({ w }, so) => ownOf(w).dealers[String(so.dealer)]?.tick?.owed ?? 0) }, stamp: 'IN FRONT OF PEOPLE', post: true, art: 'street', waits: null, mood: 'plain', size: 0.3, title: ['{who} would like to be paid', 'The {what} isn\'t yours yet'],
  words: `{who.name} came up to you outside church, with {who.his} hat in {who.his} hand. {who.He} said that it looked well on you, the {what}, and that it had been three months. {who.He} has a very clear voice. It's {cost}.`,
  auto: 'pay', answers: {
    pay: { say: `Pay {who.him}. {cost}.`, cost: 'cost', hint: `There, on the steps.`, does: [(s) => { const d = ownOf(s.w).dealers[String(s.x.dealer)], q = s.p('who'); if (d) { d.tick = undefined; } if (q) q.wealth += s.n('cost'); }], ends: `You counted it into the hat. A few people had stopped to look at the saints over the door.` },
    wait: { say: `"Next month."`, hint: `{who.He}'d tell the others who sell things.`, does: [new Slight('who', 'v2_o_unpaid', 8), new Standing(-1), (s) => { for (const [k, d] of Object.entries(ownOf(s.w).dealers)) { d.good = Math.max(0, d.good - (k === String(s.x.dealer) ? 25 : 8)); if (k === String(s.x.dealer) && d.tick) { d.tick.due = s.w.day + 31; d.tick.owed = Math.round(d.tick.owed * 1.1); } } }], ends: `"Next month," said {who}, so that it could be heard at the back. {who.He} put {who.his} hat on.` },
    back: { say: `Give it back.`, hint: `You'd owe nothing, and you'd have nothing.`, does: [(s) => { const d = ownOf(s.w).dealers[String(s.x.dealer)], n = d?.tick?.what; if (d) { d.tick = undefined; d.good = Math.max(0, d.good - 10); } const x = ownOf(s.w).things.find((y) => def(y).n === n); if (x) gone(s.w, x, 'it was never paid for'); }], ends: `{who.He} looked it over in the light, and found a mark on it. "I'll say nothing about that," {who.he} said.` },
  },
});
export const DRAWER = new Card('v2_o_passed', {
  cast: { who: new PersonPart({ age: [0, 200], anywhere: true, optional: true }), thing: note(), what: note(), past: note(), had: note() }, stamp: 'WHAT WAS IN THE DRAWER', post: true, art: 'papers', waits: null, mood: 'warm', size: 0.5, title: ['It\'s yours now', 'Somebody has put it on the table for you'],
  words: `It was wrapped in a handkerchief, and nobody had wanted to be the one to undo it. It's the {what}. {past}\n\n{had}`,
  auto: 'wear', answers: {
    wear: { say: `Put it on.`, hint: `People would know it. They'd look at it, and then at you.`, does: [(s) => { const x = it(s); if (x) use(s.w, x); }, new Standing(2)], ends: `It's heavier than you'd thought. On the way to the church three people said good morning to it.` },
    keep: { say: `Wrap it up again, and put it away.`, hint: `It'd keep.`, does: [(s) => { const x = it(s); if (x) use(s.w, x, false); }], ends: `You put it at the back, behind the winter things. You know exactly where it is.` },
  },
});
/** The paper about it, with whatever has been written down over the years. */
export function drawer(w: World, x: Item): Cast {
  const said = x.log.slice(0, -1).filter((l) => !l.t.startsWith('It was there')).slice(-2).map((l) => l.t).join(' '), who = x.had.map((id) => w.people[id]?.first).filter(Boolean);
  return { thing: x.id, what: def(x).n, past: said || 'Nobody can tell you where it came from.', had: who.length > 2 ? `It has been through ${who.length - 1} pairs of hands: ${who.slice(0, -1).join(', then ')}. You're the next.` : 'You\'re the second to have it.', who: x.had[x.had.length - 2] };
}

// ---------------------------------------------------------------- which of them there's a reason for

const since = (w: World, k: string) => w.day - (ownOf(w).had[k] ?? -99999);
export const SCENES = [...WANT_CARDS, ADMIRE, ABOVE, WHOSE, SEEN, TIN, TITLE];
export function reasons({ w }: Ctx): Pitch[] {
  const out: Pitch[] = [], o = ownOf(w), up = over(w), add = (scene: Card, weight: number, matters: number, years = 1.5) => { if (since(w, scene.id) > years * 365) out.push({ scene, weight, matters }); };
  for (const x of WANT_CARDS) if (since(w, x.id) > x.d.years * 365 && askers(w, x.d).length) out.push({ scene: x, weight: 2, matters: 0.5 });
  if (nice(w)) { if (friends(w).some((p) => free(w, p))) add(ADMIRE, 1, 0.3, 3); if (up && show(w) > showOf(w, up)) add(ABOVE, 3, 0.7, 2); }
  if (taken(w).length) add(WHOSE, 2.5, 0.7, 1); if (wearing(w).some((x) => (x.seen ?? 0) > 25)) add(SEEN, 4, 0.7, 0.7);
  if (corner(w).key === 'miser' && !useOf(w, 'safe') && me(w).wealth > era(w, 1200)) add(TIN, 1.6, 0.6, 4);
  if (o.name && w.day - o.name.day > 300 && free(w, P(w, o.name.who))) add(TITLE, 2, 0.6, 1);
  return out;
}
