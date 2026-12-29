// The letters of a man's own wars: a made man is dead and somebody has to answer, and the bosses have had enough of the two of you.
import { murder } from '../../acts';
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
    title: 'They want an answer tonight',
    words: `Three cars, nobody shouting. {to} have come to ask about {dead.full}, who was made, and whom nobody was given leave to touch. [whose:you?They think that it was you. It was you.|They say that it was {by.full}, and they have brought the button from {by.his} coat.] {custom} Their man has put his hat on the table, crown down. He says that it can go home with something in it.`,
    auto: 'pay',
    answers: {
      give: { is: 'own', if: (s) => s.n('by') !== s.you.id, say: 'Give them {by.full}', hint: 'It ends there. Everybody who ever worked for you will know that you did it.', does: [answered('give')], ends: 'You did not say {by.his} name. You looked at the door that {by.he} was behind. {by.full} came out when {by.he} was called, and asked if {by.he} should bring a coat.' },
      pay: { is: 'pay', say: 'Pay: {price}, and a place of theirs to choose', hint: 'Expensive, and it is over, mostly.', does: [answered('pay')], ends: 'They counted it on the billiard table. The man picked up his hat, and it was heavier.' },
      deny: { is: 'deny', say: `"It wasn't us."`, hint: 'Somebody else may be blamed for it. Or they may find out that you lied, too.', does: [answered('deny')], ends: 'You swore. The man looked at you for a long time, and then he looked round the room at everybody else.' },
      stand: { is: 'stand', say: `[whose:you?"I'm not going anywhere."|"{by.He}'s ours, and {by.he} stays ours."]`, hint: [['people of his own', 'Your own people will love you. It is a war.'], ['!people of his own', 'It is a war.']], does: [answered('stand')], ends: `Their man picked up his hat and put it on. "I said that to my wife," he said. "I said, {you.he}'ll say that." [whose:you?Nobody in the room has looked at you since|{by.full} hasn't been able to speak since].` },
    },
  }),
  letter('v2_mine', {
    formula: asWritten(new Reckoning('boss')),
    cast: { boss: don(), dead: new Later(), to: new FoundOutfit(() => undefined, { optional: true, stays: true }), how: note() },
    title: 'You were the one who did it',
    words: [
      ['how:give', '{boss.full} was three hours in a room with them about {dead.full}. Then {boss.he} came out and could not look at you. A friend of yours who was holding the coats says that you have been given to them, and that you have until it gets dark.'],
      ['how:pay', '{boss.full} was three hours in a room with them about {dead.full}. It has been paid for. It cost more than you will earn in ten years, and {boss.he} told you the figure twice.'],
      ['how:deny', '{boss.full} was three hours in a room with them about {dead.full}. {boss.He} swore to them that it was not you. Now {boss.he} wants you to swear it to {boss.him}.'],
      ['how:stand', `{boss.full} was three hours in a room with them about {dead.full}. {boss.He} told them that you're ours. It is a war, and it has your name on it.`],
    ],
    auto: (s) => (given(s) ? 'run' : 'sorry'),
    answers: {
      run: { is: 'run', if: given, say: `Out of the back, now, with what you're wearing`, hint: 'You lose everything that is not in your pockets, and you live.', does: [flee], ends: `You went over two walls and through somebody's kitchen. There was a woman there making soup, and she pointed at the other door with the spoon.` },
      stay: {
        is: 'own', if: given, say: 'Finish your coffee, and go with them', hint: 'Sometimes a man who does not run is let off with less.',
        goes: [
          { odds: (s) => 0.55 + skill(s.you, 'nerve') / 60, does: [(s) => { s.you.health = Math.max(15, s.you.health - 45); s.you.standing = Math.min(100, s.you.standing + 6); }], ends: 'They took you to a garage. Their boss had a chair brought. The man said that he had expected to have to look for you. It was both hands and a knee, in the end, and he sent his own doctor.' },
          { does: [(s) => { const p = s.you; murder(s.c, members(s.w, s.w.outfits[s.n('to')]).find((q) => free(s.w, q)) ?? p, p, { reason: 'he was given up at a table', sanctioned: true }); }], ends: 'It was a nice car. You sat in the middle.' },
        ],
      },
      own: { is: 'stand', if: (s) => !given(s), say: `"I'd do it again."`, hint: 'Some will love it.', does: [(s) => { const b = boss(s.w, mine(s.w)); known(s.w, mine(s.w), 2, 3); s.you.standing = Math.min(100, s.you.standing + 3); if (b) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'answered_back', w: 8 }); }], ends: '{boss.He} shut {boss.his} eyes. Two of the younger ones outside the door had heard it, though, and it was all round the club by night.' },
      sorry: { is: 'own', if: (s) => !given(s), say: `"I'll make it good."`, hint: 'You owe {boss.him}, and you both know how much.', does: [(s) => { const b = boss(s.w, mine(s.w)); if (b) remember(s.w, s.you.id, b.id, { kind: 'debt', act: 'stood_by_me', w: 20 }); }], ends: '"Yes," {boss.he} said. "You will."' },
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
    title: 'The two of you have been sent for',
    words: '{boss.full} has had enough. [sides:two?So has the other one. They are sitting side by side, which you had not seen before|{boss.He} is sitting behind the desk with {boss.his} coat on], and there are two chairs in front of [sides:two?them|{boss.him}]. {foe.full} is in one already. It began about {over}, and nobody in the room can say how that turned into this.',
    auto: 'shake',
    answers: {
      shake: { is: 'do', say: 'Shake {foe.his} hand', hint: 'It is over. Whoever was ahead stays ahead.', does: [(s) => settle(s)], ends: '{foe.His} hand was wet. So was yours. They made the two of you share a car home.' },
      case: {
        is: 'more', say: '"May I say something?"', hint: [['a boss over him', 'If your boss likes you, you may come out of it with something in your hand.'], ['!a boss over him', 'You may come out of it with something in your hand.']],
        goes: [
          { when: (s) => !!boss(s.w, mine(s.w)), odds: (s) => lim(0.35 + loyalty(s.w, boss(s.w, mine(s.w))!.id, s.you.id) / 150 + (feud(s)!.score * cent(s.w, feud(s)!)) / 300, 0.05, 0.9), does: [(s) => end(s.c, feud(s)!, 'It was settled in your favour.', s.you, other(s.w, feud(s)!))], ends: 'You talked for four minutes, and you were fair to {foe.him}, which surprised everybody. It was settled your way. {foe.He} shook hands like a man posting a letter.' },
          { does: [(s) => settle(s)], ends: '"No," {boss.he} said, before you had finished breathing in. So you shook hands.' },
        ],
      },
      no: { is: 'refuse', say: 'Leave your hands in your pockets', hint: `It isn't over. It just is not allowed any more.`, does: [(s) => { const b = boss(s.w, mine(s.w)); feud(s)!.patience = 25; if (b) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'refused_orders', w: 14 }); s.you.standing = Math.max(0, s.you.standing - 6); }], ends: 'Nobody said anything. A clock was going. You were told that you could go, and you noticed that {foe.he} was not told that {foe.he} could.' },
    },
  }),
  letter('v2_yield', {
    settled: (s) => (!feud(s) ? {} : undefined),
    formula: asWritten(new Offer('foe')),
    cast: { foe: foe(), won: note() },
    title: [['won:1', '{foe.He} has had enough'], ['!won:1', 'You have had enough']],
    words: [
      ['won:1', `{foe.full} has sent {foe.his} brother to see you. The brother has a hat in his hands and a list. {foe.He} will give up what it was about, and one of the gangs that pay {foe.him}, and {foe.he}'d be obliged if it could be kept quiet.`],
      ['!won:1', `Your drivers have started coming to work by bus. {foe.full} has sent word that {foe.he} will stop when you say that you have lost. {foe.He}'d like you to say it to {foe.him}, on the corner, at noon.`],
    ],
    auto: (s) => (s.n('won') ? 'take' : 'say'),
    answers: {
      take: { is: 'take', if: 'won:1', say: `Take it, and shake the brother's hand`, hint: 'You win. {foe.He} remembers.', does: [(s) => end(s.c, feud(s)!, 'He gave way.', s.you, other(s.w, feud(s)!))], ends: 'The gang came over on the Saturday, a bit shy. One of them had already learnt how you take your coffee.' },
      easy: { is: 'take', if: 'won:1', say: 'Take half, and send {foe.him} a bottle', hint: 'You win less, and {foe.he} is not your enemy.', does: [(s) => { const q = other(s.w, feud(s)!); end(s.c, feud(s)!, 'You let him keep half.'); s.you.standing = Math.min(100, s.you.standing + 4); remember(s.w, q.id, s.you.id, { kind: 'esteem', act: 'showed_mercy', w: 18 }); }], ends: `{foe.He} sent the bottle back with a better one. You've got two, now, and {foe.he} has asked after your mother.` },
      say: { is: 'take', if: '!won:1', say: 'Go to the corner at noon', hint: 'It costs you a gang, and some skin.', does: [(s) => end(s.c, feud(s)!, 'You gave way.', other(s.w, feud(s)!), s.you)], ends: `You said it. There were about forty people there who had just happened to be passing. {foe.He} was decent about it, and that is what you can't get out of your teeth.` },
      on: {
        is: 'refuse', say: '[won:1?"Not yet."|Go on]', hint: '[won:1?You could finish him. The bosses have stopped smiling.|You have a few men left.]',
        does: [(s) => { const f = feud(s)!; f.score *= 0.7; f.patience = Math.min(f.patience, 22); }],
        goes: [
          { when: 'won:1', ends: `The brother put his hat on. "He said you'd say that," he said, "and he said to say he's sorry in advance."` },
          { ends: `You sent the message back with the corner of it torn off. It's an old way of saying no, and you had to explain it to the boy.` },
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
