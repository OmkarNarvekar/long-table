// The letters of a man's own wars: a made man is dead and somebody has to answer, and the bosses have had enough of the two of you.
import { murder } from '../../acts';
import { He, him } from '../../text';
import { loyalty, remember } from '../../world';
import { COMMUNITIES, communityOf } from '../data/tables';
import { boss, era, free, known, lim, me, members, mine, skill, v2 } from '../kit';
import { apply, cent, end, other } from '../mywars';
import { Later, SumPart } from '../../directors/parts';
import { asWritten, Found, FoundOutfit, letters, note, Offer, Order, Reckoning, type Stage, them } from './kit';

const letter = letters({ stamp: 'YOUR OWN', art: 'bar' });
const don = () => new Found(({ w }) => boss(w, mine(w)), { stays: true });
/** The other man in it. */
const foe = () => new Found(({ w }, so) => { const f = v2(w).feuds.find((q) => q.id === Number(so.f)); return f && other(w, f); }, { stays: true });
const feud = (s: Stage) => v2(s.w).feuds.find((q) => q.id === s.n('f'));
const killing = (s: Stage) => v2(s.w).killings.find((q) => q.by === s.n('by') && q.dead === s.n('dead'));
const answered = (how: Parameters<typeof apply>[2]) => (s: Stage) => apply(s.c, killing(s)!, how);

// ---- you did it, and it has been talked over
const given = (s: Stage) => String(s.x.how) === 'give';
const flee = (s: Stage) => { const { w } = s, p = me(w); p.hiding = w.day + 300; p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.wealth *= 0.35; for (const v of w.venues) if (v.manager === p.id) v.manager = undefined; };

export const MYWAR_LETTERS = [
  letter('v2_answer', {
    settled: (s) => (!killing(s) ? {} : undefined),
    formula: asWritten(new Reckoning('to')),
    cast: {
      to: them(), by: new Later({ you: true }), dead: new Later(),
      whose: note(({ w }, so) => (Number(so.by) === w.player.charId ? 'you' : 'him')),
      custom: note(({ w }, so) => COMMUNITIES[communityOf(w.outfits[Number(so.to)].heritage)].custom),
      price: new SumPart(({ w }) => Math.min(Math.max(0, mine(w)?.cash ?? 0) * 0.5, era(w, 9000))),
    },
    title: ['They want an answer tonight', 'It has to be answered for', 'They have come about {dead.full}'],
    words: [`Three cars, nobody shouting. {to} have come to ask about {dead.full}, who was made, and whom nobody was given leave to touch. [whose:you?They think that it was you. It was you.|They say that it was {by.full}, and they have brought the button from {by.his} coat.] {custom} Their man has put his hat on the table, crown down. He says that it can go home with something in it.`,
      `They rang first, which is worse. {to} want to know who gave leave for {dead.full}, and nobody did. [whose:you?You were seen, and whoever saw you has been very exact about the coat.|They have it that {by.full} did it, and they know what {by.he} had for supper afterwards.] Two of them are sitting in your front room, on the edge of the sofa. They'd like to take an answer home, and they've said that they can wait until midnight.`,
      `{to} had a chair carried in and put down across from yours. It was {dead.full}'s, and their man is standing behind it. [whose:you?He has looked at your hands for some time.|He has said one name, and it was {by.full}'s.] Nobody asked anybody before it was done, and now somebody has to answer for it. He'd like it to be tonight, while the chair is here.`,
    ],
    auto: 'pay',
    answers: {
      give: { is: 'own', if: (s) => s.n('by') !== s.you.id, say: 'Give them {by.full}', hint: 'It ends there. Everybody who ever worked for you will know that you did it.', does: [answered('give')], ends: ['You did not say {by.his} name. You looked at the door that {by.he} was behind. {by.full} came out when {by.he} was called, and asked if {by.he} should bring a coat.', '{by.full} was in the next room, playing cards, and winning. You let {by.him} finish the hand.'] },
      pay: { is: 'pay', say: 'Pay: {price}, and a place of theirs to choose', hint: 'Expensive, and it is over, mostly.', does: [answered('pay')], ends: ['They counted it on the billiard table. The man picked up his hat, and it was heavier.', 'They wanted the money in one pile, and the keys on top of it. They said good night. They hadn\'t said good evening.'] },
      deny: { is: 'deny', say: `"It wasn't us."`, hint: 'Somebody else may be blamed for it. Or they may find out that you lied, too.', does: [answered('deny')], ends: ['You swore. The man looked at you for a long time, and then he looked round the room at everybody else.', 'You said it with a hand on your heart, and were asked to say it again with the hand on the table. You did that too. Somebody has written down the time.'] },
      stand: { is: 'stand', say: `[whose:you?"I'm not going anywhere."|"{by.He}'s ours, and {by.he} stays ours."]`, hint: [['people of his own', 'Your own people will love you. It is a war.'], ['!people of his own', 'It is a war.']], does: [answered('stand')], ends: [`Their man picked up his hat and put it on. "I said that to my wife," he said. "I said, {you.he}'ll say that." [whose:you?Nobody in the room has looked at you since|{by.full} hasn't been able to speak since].`, `"Well," he said, "I was only sent to ask." He finished what was in his glass, and shook hands with everybody, [whose:you?and left you until last|and with {by.full} twice].`] },
    },
  }),
  letter('v2_mine', {
    formula: asWritten(new Reckoning('boss')),
    cast: { boss: don(), dead: new Later(), to: new FoundOutfit(() => undefined, { optional: true, stays: true }), how: note() },
    title: ['You were the one who did it', 'They\'ve been talking about you', 'It has your name on it'],
    words: [
      ['how:give', '{boss.full} was three hours in a room with them about {dead.full}. Then {boss.he} came out and could not look at you. A friend of yours who was holding the coats says that you have been given to them, and that you have until it gets dark.'],
      ['how:give', `Nobody would look at you at the club this morning, and your coffee had been paid for. They have had a table about {dead.full}, and {boss.full} gave them a name, so that there wouldn't be a war. It was yours. You have until it gets dark.`],
      ['how:pay', '{dead.full} has been paid for, and so have you. {boss.full} had the sum written on a piece of paper, and put it down in front of you, and made you read it out.'],
      ['how:deny', `{boss.full} put {boss.his} hand on a child's head and swore that you never touched {dead.full}. "Now tell me that I didn't lie," {boss.he} says, "and look at me while you say it."`],
      ['how:stand', `They came for a name, about {dead.full}, and {boss.full} gave them their hats. "That one's ours," {boss.he} said. It's a war now, and the younger ones keep coming over to shake your hand.`],
      ['how:pay', '{boss.full} was three hours in a room with them about {dead.full}. It has been paid for. It cost more than you will earn in ten years, and {boss.he} told you the figure twice.'],
      ['how:deny', '{boss.full} was three hours in a room with them about {dead.full}. {boss.He} swore to them that it was not you. Now {boss.he} wants you to swear it to {boss.him}.'],
      ['how:stand', `{boss.full} was three hours in a room with them about {dead.full}. {boss.He} told them that you're ours. It is a war, and it has your name on it.`],
    ],
    auto: (s) => (given(s) ? 'run' : 'sorry'),
    answers: {
      run: { is: 'run', if: given, say: `Out of the back, now, with what you're wearing`, hint: 'You lose everything that is not in your pockets, and you live.', does: [flee], ends: [`You went over two walls and through somebody's kitchen. There was a woman there making soup, and she pointed at the other door with the spoon.`, `You left the lamp on and the tap running. By the time that somebody turned it off, you were on a train without a ticket.`] },
      stay: {
        is: 'own', if: given, say: 'Finish your coffee, and go with them', hint: 'Sometimes a man who does not run is let off with less.',
        goes: [
          { odds: (s) => 0.55 + skill(s.you, 'nerve') / 60, does: [(s) => { s.you.health = Math.max(15, s.you.health - 45); s.you.standing = Math.min(100, s.you.standing + 6); }], ends: ['They took you to a garage. Their boss had a chair brought. The man said that he had expected to have to look for you. It was both hands and a knee, in the end, and he sent his own doctor.', `They asked why you had come. You said that you'd been sent for. Their boss had to think about that, and it was a hand, in the end, and some ribs, and a lift home.`] },
          { does: [(s) => { const p = s.you; murder(s.c, members(s.w, s.w.outfits[s.n('to')]).find((q) => free(s.w, q)) ?? p, p, { reason: 'he was given up at a table', sanctioned: true }); }], ends: ['It was a nice car. You sat in the middle.', 'They let you finish the coffee. They were very good about it.'] },
        ],
      },
      own: { is: 'stand', if: (s) => !given(s), say: `"I'd do it again."`, hint: 'Some will love it.', does: [(s) => { const b = boss(s.w, mine(s.w)); known(s.w, mine(s.w), 2, 3); s.you.standing = Math.min(100, s.you.standing + 3); if (b) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'answered_back', w: 8 }); }], ends: ['{boss.He} shut {boss.his} eyes. Two of the younger ones outside the door had heard it, though, and it was all round the club by night.', `"You didn't say that," {boss.he} told you. You had, though, and somebody had a glass against the wall.`] },
      sorry: { is: 'own', if: (s) => !given(s), say: `"I'll make it good."`, hint: 'You owe {boss.him}, and you both know how much.', does: [(s) => { const b = boss(s.w, mine(s.w)); if (b) remember(s.w, s.you.id, b.id, { kind: 'debt', act: 'stood_by_me', w: 20 }); }], ends: ['"Yes," {boss.he} said. "You will."', `{boss.He} didn't say how, or by when. {boss.He} asked you to shut the door behind you.`] },
    },
  }),
  letter('v2_patience', {
    settled: (s) => (!feud(s) ? {} : undefined),
    formula: asWritten(new Order('boss')),
    cast: {
      boss: don(), foe: foe(),
      sides: note(({ w }, so) => { const f = v2(w).feuds.find((q) => q.id === Number(so.f)); return f && f.ao !== f.bo ? 'two' : 'one'; }),
      over: note(({ w }, so) => v2(w).feuds.find((q) => q.id === Number(so.f))?.over ?? 'something'),
    },
    title: ['The two of you have been sent for', 'They have heard enough about it'],
    words: ['{boss.full} has had enough. [sides:two?So has the other one. They are sitting side by side, which you had not seen before|{boss.He} is sitting behind the desk with {boss.his} coat on], and there are two chairs in front of [sides:two?them|{boss.him}]. {foe.full} is in one already. It began about {over}, and nobody in the room can say how that turned into this.',
      `A car came for you, and {foe.full} was in the back of it already. Neither of you spoke for twenty minutes. {boss.full} [sides:two?and the other one have two glasses of water in front of them|has two glasses of water in front of {boss.him}], and neither glass is for you until this is finished. It was {over}, to begin with.`],
    auto: 'shake',
    answers: {
      shake: { is: 'do', say: 'Shake {foe.his} hand', hint: 'It is over. Whoever was ahead stays ahead.', does: [(s) => settle(s)], ends: ['{foe.His} hand was wet. So was yours. They made the two of you share a car home.', `You shook, and then you were made to do it again, properly. {foe.He} has a stronger hand than you'd thought.`] },
      case: {
        is: 'more', say: '"May I say something?"', hint: [['a boss over him', 'If your boss likes you, you may come out of it with something in your hand.'], ['!a boss over him', 'You may come out of it with something in your hand.']],
        goes: [
          { when: (s) => !!boss(s.w, mine(s.w)), odds: (s) => lim(0.35 + loyalty(s.w, boss(s.w, mine(s.w))!.id, s.you.id) / 150 + (feud(s)!.score * cent(s.w, feud(s)!)) / 300, 0.05, 0.9), does: [(s) => end(s.c, feud(s)!, 'It was settled in your favour.', s.you, other(s.w, feud(s)!))], ends: ['You talked for four minutes, and you were fair to {foe.him}, which surprised everybody. It was settled your way. {foe.He} shook hands like somebody posting a letter.', '{foe.He} was asked if any of what you had said was untrue, and {foe.he} thought about it for too long. So it was settled your way, and you shook hands.'] },
          { does: [(s) => settle(s)], ends: ['"No," {boss.he} said, before you had finished breathing in. So you shook hands.', `You got as far as the second name. "I know the names," {boss.he} said. You shook hands.`] },
        ],
      },
      no: { is: 'refuse', say: 'Leave your hands in your pockets', hint: `It isn't over. It just is not allowed any more.`, does: [(s) => { const b = boss(s.w, mine(s.w)); feud(s)!.patience = 25; if (b) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'refused_orders', w: 14 }); s.you.standing = Math.max(0, s.you.standing - 6); }], ends: ['Nobody said anything. A clock was going. You were told that you could go, and you noticed that {foe.he} was not told that {foe.he} could.', `{foe.He} had {foe.his} hand out, and it stayed there. In the end {foe.he} looked at it and put it away. You'll be watched now, both of you, and you first.`] },
    },
  }),
  letter('v2_yield', {
    settled: (s) => (!feud(s) ? {} : undefined),
    formula: asWritten(new Offer('foe')),
    cast: { foe: foe(), won: note() },
    title: [['won:1', '{foe.He} has had enough'], ['won:1', `It's yours, if you want it`], ['!won:1', 'You have had enough'], ['!won:1', 'At noon, on the corner']],
    words: [
      ['won:1', `{foe.full} has sent somebody to see you, a man with a hat in his hands and a list. {foe.He} will give up what it was about, and one of the gangs that pay {foe.him}, and {foe.he}'d be obliged if it could be kept quiet.`],
      ['won:1', `A man whom you've never seen has put a key on your desk, with a paper label on it. {foe.full} has finished, he says. You can have what it was about, and one of the gangs that pay {foe.him}, and nobody is to make a song of it.`],
      ['!won:1', `You have run out of people to send. {foe.full} knows that, because {foe.he} asked two of them. {foe.He}'ll stop as soon as you've said that you lost, at noon, on the corner, in front of whoever is there.`],
      ['!won:1', `Your drivers have started coming to work by bus. {foe.full} has sent word that {foe.he} will stop when you say that you have lost. {foe.He}'d like you to say it to {foe.him}, on the corner, at noon.`],
    ],
    auto: (s) => (s.n('won') ? 'take' : 'say'),
    answers: {
      take: { is: 'take', if: 'won:1', say: `Take it, and shake the man's hand`, hint: 'You win. {foe.He} remembers.', does: [(s) => end(s.c, feud(s)!, `${He(other(s.w, feud(s)!))} gave way.`, s.you, other(s.w, feud(s)!))], ends: ['The gang came over on the Saturday, a bit shy. One of them had already learnt how you take your coffee.', `It was all handed over in a quarter of an hour, with a receipt, which nobody had asked for. {foe.He} stayed in the car.`] },
      easy: { is: 'take', if: 'won:1', say: 'Take half, and send {foe.him} a bottle', hint: 'You win less, and {foe.he} is not your enemy.', does: [(s) => { const q = other(s.w, feud(s)!); end(s.c, feud(s)!, `You let ${him(q)} keep half.`); s.you.standing = Math.min(100, s.you.standing + 4); remember(s.w, q.id, s.you.id, { kind: 'esteem', act: 'showed_mercy', w: 18 }); }], ends: [`{foe.He} sent the bottle back with a better one. You've got two, now, and {foe.he} has asked after your health.`, `Half of it went back the same evening. {foe.He} wrote to thank you, in pencil. Two words had been crossed out, and you could still read them.`] },
      say: { is: 'take', if: '!won:1', say: 'Go to the corner at noon', hint: 'It costs you a gang, and some skin.', does: [(s) => end(s.c, feud(s)!, 'You gave way.', other(s.w, feud(s)!), s.you)], ends: [`You said it. There were about forty people there who had just happened to be passing. {foe.He} was decent about it, and that is what you can't get out of your teeth.`, `You said it at one minute past, and loud enough. {foe.He} nodded, and somebody at the back clapped, once.`] },
      on: {
        is: 'refuse', say: '[won:1?"Not yet."|Go on]', hint: '[won:1?You could finish {foe.him}. The bosses have stopped smiling.|You have a few men left.]',
        does: [(s) => { const f = feud(s)!; f.score *= 0.7; f.patience = Math.min(f.patience, 22); }],
        goes: [
          { when: 'won:1', ends: [`The man put his hat on. "{foe.He} said you'd say that," he said, "and I'm to say that {foe.he}'s sorry in advance."`, `You sent the man home with it. {foe.full} is said to have put the good plates away.`] },
          { ends: [`You sent the message back with the corner of it torn off. It's an old way of saying no, and you had to explain it to the boy.`, `At noon you were at home with your feet on a chair. {foe.He} stood on the corner for ten minutes, and people bought things that they didn't need so as to watch.`] },
        ],
      },
    },
  }),
];
/** The bosses end it, for whoever was ahead if anybody was. */
function settle(s: Stage) {
  const f = feud(s)!, p = s.you, q = other(s.w, f), ahead = f.score * cent(s.w, f);
  end(s.c, f, 'The bosses ended it.', ahead > 20 ? p : ahead < -20 ? q : undefined, ahead > 20 ? q : ahead < -20 ? p : undefined);
}
