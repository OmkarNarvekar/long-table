// Who stands behind whom (affiliates.ts): the day a family sends for you, the man who would like you, and the gangs of your own that waver.
import { addWords, speak } from '../../cards/say';
import { He, he, him, rankPhrase } from '../../text';
import { isAlive, remember } from '../../world';
import { bringIn, contact, drop, strike, under } from '../affiliates';
import { gameOf } from '../small';
import { boss, cred, era, has, known, lim, me, members, mine, nid, noise, orgOf, skill, teach, v2 } from '../kit';
import { Later, SumPart } from '../../directors/parts';
import { Dread, Esteem, EVENT, him as person, letters, named, note, NotePart, Owes, Slight, type Stage, sum, Talk } from './kit';

const letter = letters({ stamp: 'THE CORNER', art: 'table' });
const needOutfit = (s: Stage) => (mine(s.w) ? undefined : {});

// ---- lunch
const sent = (s: Stage) => { gameOf(s.w).invited = undefined; };
/** It is the first time that anybody has explained this to him. */
const explain = (s: Stage) => {
  const p = s.p('who')!;
  teach(s.c, 'affiliate', 'What it means to have a friend', `Your friend with the good memory explains it on the way home. A gang can pay a family and be left alone. It can be on record, which means that they come when you are in trouble. Or it can be close, and then their wars are your wars. What you have is a deal with one man, ${speak(s, '{who.full}')}. If ${he(p)} goes, some of it may go with ${him(p)}. You'll find it under The Corner.`);
};
const lunched = [sent, explain];
const onRecord = (cut: number, leash: number) => (s: Stage) => { const p = s.p('who')!; strike(s.c, mine(s.w)!, s.w.outfits[s.n('from')], { capo: p.rank === 'capo' ? p.id : undefined, depth: 'record', cut, leash }); };
const goodTerms = (s: Stage) => lim(0.25 + cred(orgOf(s.w, mine(s.w)!)) / 90 + skill(s.you, 'presence') * 0.015, 0.1, 0.85);
const takeUsIn = (s: Stage) => {
  const { w } = s, p = s.p('who')!, o = mine(w)!, mePl = me(w), strong = cred(orgOf(w, o)) > 38, friends = members(w, o).filter((q) => q.id !== mePl.id), yrs = bringIn(s.c, o, w.outfits[s.n('from')], p);
  mePl.rank = 'associate'; mePl.capo = p.rank === 'capo' ? p.id : undefined; mePl.standing = Math.max(mePl.standing, strong ? 19 : 6); mePl.joined = w.day;
  for (const q of friends) { q.rank = 'associate'; q.sponsor = undefined; if (strong) q.sponsor = mePl.id; }
  s.x.strong = strong ? 'yes' : 'no'; s.x.yrs = yrs === 1 ? 'a year' : `${yrs === 2 ? 'two' : 'three'} years`;
};
const LUNCH = `The boy who brought the message said your name properly, both halves of it. So on Tuesday you're in the back of a restaurant in a borrowed tie, and {who.full}, {rank} in {from}, is cutting up a sole for the two of you. {who.He} talks about the sole.`;

// ---- somebody else would like you
/** The deal that he has now, and whoever he deals with. */
const dealNow = (s: Stage) => { const o = mine(s.w), n = s.w.outfits[s.n('now')], d = o && v2(s.w).deals.find((q) => q.gang === o.id && q.to === n?.id), man = d ? contact(s.w, d) : undefined; return { o: o!, n, d: d!, man }; };
const unrung = (s: Stage) => (!mine(s.w) ? {} : dealNow(s).d ? undefined : { said: 'By the time you rang, the number belonged to a dentist.' });
const ourMan = (s: Stage) => (mine(s.w) ? dealNow(s).man : undefined);
const goOver = (s: Stage) => {
  const { w } = s, { o, n, d, man } = dealNow(s);
  drop(w, d); strike(s.c, o, w.outfits[s.n('from')], { depth: 'record', cut: 0.1, leash: 56 }); (n.grudges ??= {})[o.id] = (n.grudges[o.id] ?? 0) + 16;
  if (man) remember(w, man.id, w.player.charId, { kind: 'betrayal', act: 'walked_out', w: 18 });
};
const showHim = (s: Stage) => { const { d, man } = dealNow(s); d.leash = lim(d.leash + 14); d.cut = Math.max(0.1, d.cut - 0.03); s.x.man = man?.id ?? ''; s.x.cut = Math.round(d.cut * 100); };
const payBoth = (s: Stage) => { const { w } = s; v2(w).deals.push({ id: nid(w), gang: mine(w)!.id, to: s.n('from'), depth: 'paying', cut: 0.1, war: false, since: w.day, leash: 45 }); };

// ---- one of your gangs has been offered more
const theirs = (s: Stage) => { const g = s.w.outfits[s.n('gang')]; return { g, t: s.w.outfits[s.n('to')], d: v2(s.w).deals.find((q) => q.gang === g?.id && q.to === mine(s.w)?.id)!, b: boss(s.w, g)! }; };
const leads2 = (s: Stage) => { const b = theirs(s).b; if (b) s.x.head = b.id; };
const gone = (s: Stage) => { const { g, t, d } = theirs(s); drop(s.w, d); strike(s.c, g, t, { depth: 'record', cut: 0.1 }); };
const itsBoss = (s: Stage) => [theirs(s).b];

// ---- nobody has come
const sour = (s: Stage) => under(s.w, mine(s.w)!).filter((d) => d.leash < 40);
const all = (s: Stage, n: number, cut = 0) => { for (const d of sour(s)) { d.leash = lim(d.leash + n); d.cut = Math.max(0.08, d.cut - cut); } };
const bought = [(s: Stage) => { all(s, 6); mine(s.w)!.cash -= era(s.w, 400); }];

addWords({
  /** Whoever he deals with at the family that he is with now. */
  v2contact: (s) => { const m = ourMan(s); return m ? He(m).toLowerCase() : 'he'; },
});

export const GANG_LETTERS = [
  letter('v2_lunch', {
    settled: (s) => {
    if (!mine(s.w)) return {};
    if (isAlive(s.p('who'))) return undefined;
    sent(s); return { said: 'Your host was dead by the weekend, so it did not come up.' };
  },
    formula: EVENT,
    cast: {
      who: person(), from: named(), kind: new NotePart(() => 'price'),
      rank: new NotePart((c, so) => rankPhrase(c.w, c.w.people[Number(so.who)])),
      tribute: new SumPart(({ w }) => { const o = mine(w); return era(w, 40 + (o ? members(w, o).length : 0) * 6); }),
      strong: new NotePart(() => '', true), yrs: new NotePart(() => 'a year'),
    },
    title: ['Lunch', '{who.He} got your name right', 'You are to have the fish'],
    words: [
      ['kind:offer', `${LUNCH} Then {who.he} says that {who.he} has been hearing about {outfit}, that a young man can get tired of looking over his own shoulder, and that {who.he} knows some people who could look over it for him.`],
      ['kind:price', `${LUNCH} Then {who.he} says that {outfit} have been working on a street where {from} have always had friends, and that friends generally send something. {who.He} thinks {tribute} a month. {who.He} has bones on the side of {who.his} plate in a very neat row.`],
      ['kind:warning', `${LUNCH} Then {who.he} says that there has been a great deal of noise. Policemen have been waking up. {who.He} puts down the knife. "I'd hate for them to be told whose noise it is," {who.he} says.`],
    ],
    gone: 'Your host was dead by the weekend, so it did not come up.',
    auto: 'yes',
    answers: {
      yes: {
        say: [['kind:offer', `"I'd be glad of it."`], ['!kind:offer', '"What does it take?"']], hint: 'You are on record with them. A cut every month, and somebody who comes when you call. They will expect you to come, too.',
        does: [...lunched, onRecord(0.17, 58), new Talk(5, 2)], ends: `{who.He} poured you some wine, and told you about {who.his} daughter's teeth. 17 per cent, on the first of the month. You walked home down the middle of the pavement.`,
      },
      bargain: {
        say: '"Ten per cent, and we pick our own work."', hint: 'A lighter hand, if you have the name to ask for it.', does: lunched,
        goes: [
          { odds: goodTerms, does: [onRecord(0.1, 52), (s) => { const o = orgOf(s.w, mine(s.w)!); o.word = lim(o.word + 6); }, new Talk(5, 2)], ends: `{who.He} looked at you for the time it takes to butter bread. "Ten," {who.he} said. "For the first year. Because I liked how you asked."` },
          { does: [onRecord(0.17, 40), new Talk(5, 2)], ends: `"No," {who.he} said, quite kindly. "Seventeen." And {who.he} gave you {who.his} potato.` },
        ],
      },
      stall: { say: `"I'd have to talk to my friends."`, hint: `It buys a season. It also uses up {who.his} patience.`, does: [...lunched, (s) => { gameOf(s.w).invited = { from: s.n('from'), stage: 1, since: s.w.day + 70 }; }, new Slight('who', 'kept_waiting', 5)], ends: `"Talk to your friends," {who.he} said. "Give them my regards." {who.He} paid for the fish and let you see what it had cost.` },
      no: {
        say: `"We're doing all right."`, hint: 'Nobody has a hold on you, and nobody will pick up the telephone for you either.',
        does: [...lunched, (s) => { gameOf(s.w).refused = s.w.day; }, new Talk(4, 7), new Slight('who', 'refused_hand', 9), (s) => { const t = s.w.outfits[s.n('from')], o = mine(s.w)!; (t.grudges ??= {})[o.id] = (t.grudges[o.id] ?? 0) + 8; }],
        ends: `{who.He} nodded for some time. "That's a shame," {who.he} said, "because I was going to say yes to the pudding." You had the bus fare, and you walked anyway.`,
      },
      join: {
        say: '"Take us in. All of us."', hint: [[(s) => !!mine(s.w) && cred(orgOf(s.w, mine(s.w)!)) > 38, 'You go in as somebody, with your own men and your own places.'], [(s) => !mine(s.w) || cred(orgOf(s.w, mine(s.w)!)) <= 38, 'You go in at the bottom, with your friends beside you.']],
        does: [...lunched, takeUsIn], ends: `{who.He} put down the fork and shook your hand with the fish still on {who.his} fingers. You are with {from} now, all of you. [strong:yes?You keep your places and your own few men, and you answer to him.|You start where everybody starts, by the door, holding coats.] It'll be {yrs} before any of you has a say in anything.`,
      },
    },
  }),
  letter('v2_poach', {
    settled: unrung,
    formula: EVENT,
    cast: { from: named(), now: named(), head: person(true), man: new Later(), cut: new NotePart(() => 17) },
    needs: ['men who answer to him'],
    title: ['Somebody else would like you', 'A number on a matchbook', 'Somebody has asked what you pay'],
    words: [
      `There was a man at the back at your cousin's wedding, or at somebody's, and he knew all the words. He got you by the coats. {from} have been watching how {now} treat you, he said, and they'd be ashamed. [head? {head.full}|His boss] would take ten in the hundred. He wrote a number inside a matchbook, and danced off with somebody's aunt.`,
      `"What do they do for it?" asked the man next to you. He meant {now}, and what you send them. You had to think. He is with {from}, it turned out, and [head? {head.full}|his boss] would take ten in the hundred and be there the same night. He left you his matches. There's a number in the lid.`,
      `Somebody from {from} drove past you three times on Tuesday. The fourth time he stopped, and asked if you'd like to sit down out of the wind. [head? {head.full}|His boss] takes ten in the hundred, he said, and never forgets a birthday. He didn't say one word against {now}. He gave you a light, and told you to keep the matchbook.`,
      `A man has bought your whole table a drink. He is with {from}. He's heard that {now} take seventeen in the hundred and never send a card at Christmas. [head? {head.full}|His boss] would take ten. There was some talk of getting a cousin of yours out of Coldwater, and some talk of one of you being made one day. He left his number on a matchbook.`,
    ],
    auto: 'burn',
    answers: {
      go: { say: 'Ring the number', hint: 'A lighter cut and new friends. The old ones will hear within the week.', does: [goOver, new Talk(3, -5)], ends: ['It was a woman who answered. She said, "Oh good." There has been a different car at the end of the street since then, and the first car has not left.', '"Which matchbook?" they asked. You read them the lid. It was done in two minutes, and {now} knew about it by the Thursday.'] },
      tell: {
        say: 'Take the matchbook to your own man', hint: `{v2contact}'ll be pleased with you. {v2contact} may even do something about the seventeen.`,
        does: [showHim, new Esteem((s) => [ourMan(s)], 'told_the_truth', 14)], ends: [`[man? {man.full}|Your man] read the matchbook on both sides. "Seventeen," he said. "Did we say seventeen?" It's {cut} now.`, `[man? {man.full}|Your man] thanked you, and struck one of the matches to see if they were any good. It's {cut} in the hundred from now on. Nobody has said why.`],
      },
      both: {
        say: 'Pay both of them, and tell neither', hint: `Two umbrellas. Some outfits don't mind, and some mind a great deal.`,
        goes: [
          { when: (s) => orgOf(s.w, s.w.outfits[s.n('now')]).policy === 'us', does: [payBoth], ends: 'You pay on the first and the fifteenth, with two different boys. {now} have a rule about that.' },
          { does: [payBoth], ends: `You pay on the first and the fifteenth, with two different boys. {now} have never said that you couldn't.` },
        ],
      },
      burn: { say: 'Light a cigarette with it', hint: 'You gave your word.', does: [new Talk(0, 3)], ends: ['It burnt very well. The man had gone by then, and he had paid for the drinks.', 'You struck them one after another until there weren\'t any. By the last one you\'d forgotten the number.', 'You gave the matchbook to a boy who collects them. He had that one already.'] },
    },
  }),
  letter('v2_poached', {
    settled: (s) => { const { t, d, b } = theirs(s); return d && b && t ? undefined : { said: 'They had already gone.' }; },
    formula: EVENT,
    cast: { gang: named(), to: named(), head: person(true), cost: sum(250) },
    title: ['One of your gangs has been offered more', 'Ten in the hundred, and somebody to call', '{to} have been talking to {gang}'],
    words: [
      `{gang} were short this month, and the boy who brought it had been told to wait for an answer. {to} would take ten in the hundred from them, and there'd be somebody to call at night. [head? {head.full}|Their leader] came up the stairs behind him in the end. "I'd sooner you heard it from me," {v2lead.he} said.`,
      `You'd been told that somebody from {to} had bought {gang} a dinner, all of them, with a pudding. [head? {head.full}|Their leader] doesn't deny the pudding. The price would be ten in the hundred. {v2lead.He} hasn't said yes. {v2lead.He} wanted to see your face first.`,
      `[head? {head.full}|Their leader] asked after your health twice, which {v2lead.he} has never done before. Then it came out. {to} have offered {gang} a lighter cut and a telephone that somebody answers. {v2lead.He} has until Friday, and {v2lead.he} hoped that you'd say something first.`,
      `[head? {head.full}|Their leader] has come to see you with {v2lead.his} hat in {v2lead.his} hands, and it's the hat that worries you. {to} have offered {gang} ten in the hundred and somebody to call at night. {v2lead.He} thought you should hear it from {v2lead.him}. {v2lead.He} is looking at the hat.`,
    ],
    gone: 'They had already gone.',
    auto: 'match',
    answers: {
      match: { say: 'Take less from them', hint: 'They stay. The others will hear what you gave.', does: [leads2, (s) => { const { d } = theirs(s); d.cut = Math.max(0.08, d.cut - 0.05); d.leash = lim(d.leash + 20); }], ends: ['{v2lead} put on {v2lead.his} hat. {v2lead.He} was humming by the time {v2lead.he} got to the stairs.', '{v2lead} worked it out on {v2lead.his} fingers, and then shook your hand with the same ones. {gang} are staying.', 'You named a figure, and {v2lead.he} said that {v2lead.he} would have settled for less. You both thought about that. {gang} are staying.'] },
      gift: { say: '{cost}, and your arm round {v2lead.his} shoulders', hint: 'Money once instead of every month.', cost: 'cost', booked: 'something for {gang}', does: [leads2, (s) => { const { d } = theirs(s); d.leash = lim(d.leash + 30); }, new Owes(itsBoss, 'generous', 14)], ends: ['{v2lead.He} tried to give some of it back. You both pretended that {v2lead.he} was going to.', '{v2lead} looked inside the envelope and shut it again quickly. {gang} have all had new boots since then.'] },
      scare: {
        say: '"And who walks you home?"', hint: 'It works on some people.', does: [leads2],
        goes: [
          { odds: (s) => 0.35 + skill(s.you, 'nerve') * 0.025, does: [(s) => { const { d } = theirs(s); d.leash = lim(d.leash + 9); }, new Dread(itsBoss, 'threatened', 12)], ends: ['{v2lead.He} said that {v2lead.he} had only come to tell you. {v2lead.He} left by the back, and somebody saw {v2lead.him} running.', '{v2lead} thought about the way home, and how many corners there are in it. "We\'re very happy where we are," {v2lead.he} said.'] },
          { does: [gone], ends: ['{v2lead.He} thought about that. The next envelope went to {to}, with a note in it about you.', '"We\'ve got somebody for that now," {v2lead.he} said, and there was, at the bottom of the stairs, from {to}.'] },
        ],
      },
      let: { say: '"Go on, then. No hard feelings."', hint: 'You lose them, and they never forget that you said it.', does: [leads2, gone, new Esteem(itsBoss, 'fair_end', 16)], ends: '{v2lead} shook your hand for a long time. {v2lead.He} still sends you a bottle on your birthday.' },
    },
  }),
  letter('v2_together', {
    settled: needOutfit,
    formula: EVENT,
    cast: { who: person(), n: new NotePart(() => 3), left: new NotePart(() => 'there were 2 envelopes') },
    title: ['Nobody has come', 'There are no envelopes'],
    words: [
      `By nine on Friday you had one envelope, and there was a button in it. {who.full} brought it. {who.He} speaks for {n} gangs, {who.he} said, and they've all sworn on it, and gone to the cinema together so that nobody can be got at alone. They want what they were promised, and they want the cut down. "The button's from me," {who.he} said. "I didn't like to come with nothing."`,
      `It is Friday, and there are no envelopes. At ten {who.full} came in alone, sat down without being asked, and said that {who.he} was speaking for {n} gangs. They want what they were promised, and they want the cut down. "They're all sitting in a cinema," {who.he} said. "It's a musical. I said I'd be back before the end."`,
    ],
    auto: 'give',
    answers: {
      give: { say: 'Give them the better cut', hint: 'They pay on Monday, all of them. So does everybody else who hears, at the new price.', does: [(s) => all(s, 24, 0.05), new Talk(0, 5)], ends: ['{who.He} shook hands, looked at the clock and ran. {who.He} was only just in time to stop them voting on it again.', '{who.full} had brought a list of things to say if you said no. {who.He} left it on your table, and you\'ve read it. Some of it was fair.'] },
      buy: {
        say: 'Offer {who.him} something for yourself', hint: '{who.He} may take it. The others may find out.',
        goes: [
          { when: (s) => has(s.p('who')!, 'greedy'), does: bought, ends: '{who.He} was a long time putting it in {who.his} coat. {who.He} told them that {who.he} had got the best deal there was.' },
          { odds: 0.45, does: bought, ends: '{who.He} was a long time putting it in {who.his} coat. {who.He} told them that {who.he} had got the best deal there was.' },
          { does: [(s) => all(s, -8)], ends: '{who.He} left it on the table. {who.He} told them how much it was, too.' },
        ],
      },
      split: { say: 'Send a car to the cinema for one of them', hint: `You don't need all of them. You need the first one to break.`, does: [(s) => { const ds = sour(s), rest = ds.slice(1); for (const d of rest) d.leash = lim(d.leash + 14); if (ds[0]) drop(s.w, ds[0]); s.x.left = rest.length === 1 ? 'there was one envelope' : `there were ${rest.length} envelopes`; }], ends: 'By midnight {left} on the table and one name that nobody would say.' },
      hard: {
        say: 'Make an example of {who.him}', hint: 'They will all pay. Some of them will pay you back.',
        does: [(s) => { const p = s.p('who')!; p.health = Math.max(8, p.health - 45); remember(s.w, p.id, s.w.player.charId, { kind: 'wound', act: 'beaten_for_it', w: 24 }); all(s, -6); known(s.w, mine(s.w), 3, -4); noise(s.w, mine(s.w), 'rackets', 8); }],
        ends: 'They heard about it as they were coming out of the cinema. The envelopes came, every one of them, and not one of the boys who brought them sat down.',
      },
    },
  }),
];
