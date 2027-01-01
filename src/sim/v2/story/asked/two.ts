// Which of them will you lose? Two people whom the player needs, and who can't be in one room.
import { Bond, Esteem, Gain, Health, Heat, Name, Slight, Standing, Wound } from '../../../cards/results';
import { NotePart } from '../../../directors/parts';
import { wedding } from '../../../life';
import { scuffle } from '../../../threads/rivalry';
import type { Cast } from '../../../director';
import { closeKin, hatred, isAlive, type Ctx } from '../../../world';
import type { Stage } from '../../../cards/stage';
import { free } from '../../kit';
import { by, single, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Jailed, Talk } from '../../scenes/results';
import { about, from, question, ready, somebody, stands } from '../kit';

const eases = (share: number) => (s: Stage) => { for (const [a, b] of [['who', 'other'], ['other', 'who']]) { const r = s.w.rels[`${s.n(a)}>${s.n(b)}`]; for (const m of r?.mems ?? []) if (m.kind !== 'debt' && m.kind !== 'bond') m.w *= share; } };
const fight = (s: Stage) => { const a = s.p('who'), b = s.p('other'); if (a && b && free(s.w, a) && free(s.w, b)) scuffle(s.c, a, b, false); };
/** They could have fallen for each other, and nobody saw it. */
const couple = (s: Stage) => { const a = s.p('who'), b = s.p('other'); return !!a && !!b && a.sex !== b.sex && single(s.w, a) && single(s.w, b) && a.houseId !== b.houseId && !closeKin(s.w, a).includes(b) && Math.abs(a.born - b.born) < 12 * 365; };
const both = (c: Ctx, x: Cast): Cast => ({ both: isAlive(c.w.people[Number(x.who)]) && isAlive(c.w.people[Number(x.other)]) ? 'yes' : 'no' });
export const TWO = question('two', {
  name: 'Which of them will you lose?', about: 'Two people you need, who can\'t be in one room.',
  ask: 'Which will you lose, {who} or {other}?', tip: 'Two people who matter to you can\'t stand each other, and both of them expect you to choose. Whoever you\'ve done less for lately is the likelier to go.',
  rests: 6, first: 'saturday', near: { saturday: 1, story: 2, blows: 3, choose: 4, pair: 4, gone: 4 },
  suits: (c, x) => (x.knot?.k === 'two' && x.knot.who === x.who.id && ready(c, c.w.people[x.knot.other!]) ? 4 + about(x, 'outfit', 'home') : 0),
  given: (_c, x) => ({ other: x.knot!.other! }),
  cast: { who: somebody(), other: somebody({ also: (p, { w }, so) => !closeKin(w, p).some((q) => q.id === Number(so.who)), better: (p, { w }, so) => 1 + hatred(w, p.id, Number(so.who)) + (w.rels[`${p.id}>${w.player.charId}`]?.mems.length ?? 0) }), from: from() },
  later: { fee: sum(100), both: new NotePart(() => 'yes'), who_up: new NotePart(() => 'yes') },
  doors: { last: (s) => (couple(s) ? 'pair' : 'choose') },
  chapters: {
    saturday: {
      stamp: 'SATURDAY', art: 'table', mood: 'light', size: 0.4, title: ['They both want Saturday', 'Two invitations'], with: ['who', 'other'],
      words: [
        `{who.name} has asked you to supper on Saturday. So has {other.name}. Each of them has heard about the other one. It's the same night, and the same hour, and, as far as you can find out, the same fish.\n\nThey haven't spoken since there was some trouble between them. It's never been about fish before.`,
        `You've had two notes this morning. {who.name} would like you to be there on Saturday, and hopes that {other.name} won't be. {other.name} would like you to be there on Saturday too, and somewhere else. They've both underlined the same word.`,
      ],
      answers: {
        who: { say: `Go to {who}.`, hint: `{other} would lay a place for you anyway.`, does: [new Bond('who', 'v2_q_my_saturday', 9), new Slight('other', 'v2_q_saturday', 9), new Then('story', [30, 70])], ends: `It's a good fish. On the way home you pass {other}'s window, and there's a candle in it, and somebody sitting up very straight behind the candle.` },
        other: { say: `Go to {other}.`, hint: `{who} would hear what you ate.`, does: [new Bond('other', 'v2_q_my_saturday', 9), new Slight('who', 'v2_q_saturday', 9), new Then('story', [30, 70])], ends: `{other} has asked nine people, so that there'd be witnesses. By Sunday noon {who} could tell you what you had, and how many times.` },
        both: { say: `Eat twice.`, hint: `You'd have to keep looking at the clock. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.4), does: [new Esteem('who', 'v2_q_my_saturday', 7), new Esteem('other', 'v2_q_my_saturday', 7), new Then('story', [40, 80])], ends: `You have the soup with one and the fish with the other, and you run. At midnight you're lying on your own floor with your collar off. Neither of them has ever found out. You can't look at a lemon.` }, { does: [new Slight('who', 'v2_q_saturday', 7), new Slight('other', 'v2_q_saturday', 7), new Then('story', [25, 50])], ends: `You ask {other} for more of the soup. {other} didn't make any soup.` }] },
      },
    },
    story: {
      stamp: 'WHAT EACH OF THEM SAYS', art: 'bar', mood: 'plain', size: 0.45, title: 'They can\'t both be right', with: ['who', 'other'],
      words: `{who.name} would like you to know something about {other.name}, and doesn't enjoy saying it. Money has gone missing wherever {other.he} has been.\n\nAn hour later {other.name} would like you to know something about {who.name}. {other.He} doesn't enjoy it either. It's about the same money.`,
      answers: {
        check: { say: `Look into it yourself.`, hint: `It goes by your cunning. You might find out something that you'd rather not know.`, goes: [{ odds: by('cunning', 0.4), does: [new Esteem('who', 'v2_q_looked', 9), new Esteem('other', 'v2_q_looked', 9), eases(0.8), new Then('blows', [40, 80])], ends: `It was the cashier. He'd told each of them that it was the other one, seven years ago, and he's retired on it. You tell them both. They're quiet, and then they start on which of them had believed him first.` }, { does: [new Then('blows', [25, 50])], ends: `You ask eleven people, and get eleven answers. They all end with somebody saying that you didn't hear it from them.` }] },
        who: { say: `Tell {who} that you believe {who.him}.`, hint: `It'd be all round to {other} by dark.`, does: [new Bond('who', 'v2_q_believed', 11), new Wound('other', 'v2_q_not_believed', 11), new Then('blows', [20, 50])], ends: `{who} shuts {who.his} eyes for a moment. "Thank you," {who.he} says. {who.He}'d been up all night with what {who.he} would say if you didn't.` },
        other: { say: `Tell {other} that you believe {other.him}.`, hint: `It'd be all round to {who} by dark.`, does: [new Bond('other', 'v2_q_believed', 11), new Wound('who', 'v2_q_not_believed', 11), new Then('blows', [20, 50])], ends: `"I knew that you would," says {other}, and sits down rather suddenly. It's the first time that anybody has seen {other.him} take the good chair.` },
      },
    },
    blows: {
      stamp: 'BY THE TELEPHONE', art: 'street', mood: 'dark', size: 0.6, title: 'It took four people', with: ['who', 'other'], opens: [fight],
      words: `It happened by the telephone, in front of everybody. {who.name} wanted to use it, and {other.name} was using it, and somebody brought up the money. It took four people to get them apart. One of the four has lost a tooth, and it wasn't his quarrel.\n\nThey've each sent word to you. It's the same word. It's "choose".`,
      answers: {
        rest: { say: `"Not today. Go home, the two of you."`, hint: `It'd give you some weeks.`, does: [new Then('last', [30, 70])], ends: `They go home. They live on the same street, so it takes some time, with one on each side of the road.` },
        tooth: { say: `Make them pay for the tooth, together.`, hint: `They'd have to sit in the same waiting room. It goes by your presence.`, goes: [{ odds: by('presence', 0.45), does: [eases(0.65), new Name('cunning', 2), new Then('last', [50, 100])], ends: `It's an hour and a half, and there's one magazine. The dentist says that they passed it back and forth. He had never heard anybody turn pages like that.` }, { does: [new Standing(-2), new Then('last', [20, 40])], ends: `Each of them pays for the whole tooth. The man has two now, and is thinking about a third.` }] },
      },
    },
    choose: {
      stamp: 'CHOOSE', art: 'table', mood: 'tense', size: 0.8, title: ['One of them has to go', 'There are two chairs and a door'], with: ['who', 'other'], meets: ['fee'],
      words: `They're both here. {who.name} is on your left and {other.name} is on your right, and nobody has touched the bread. You've put it off for as long as anybody could have.\n\n[who_up:yes? {who} isn't worried. You've been good to {who.him} lately, and {who.he} can count.|{other} isn't worried. You've been good to {other.him} lately, and {other.he} can count.]`,
      brings: (c, x) => { const w = c.w, g = (k: string) => (w.rels[`${Number(x[k])}>${w.player.charId}`]?.mems ?? []).reduce((n, m) => n + (w.day - m.day > 500 ? 0 : ['debt', 'bond', 'esteem'].includes(m.kind) ? m.w : -m.w), 0); return { who_up: g('who') >= g('other') ? 'yes' : 'no' }; },
      answers: {
        who: { say: `"{other}, I'm sorry."`, hint: `You'd keep {who}. {other} would know everything that you've ever said in that room, and have nobody to keep it for.`, does: [new Bond('who', 'v2_q_chose_me', 30), new Wound('other', 'v2_q_chose', 32), new Heat(4), new Name('honour', 2)], ends: `{other.He} folds the napkin. "No," {other.he} says, "I can see that." At the door {other.he} stops, and tells you which of the stairs wants mending. You hear {other.him} miss that one out on the way down.` },
        other: { say: `"{who}, I'm sorry."`, hint: `You'd keep {other}. {who} would go a long way, and not far enough.`, does: [new Bond('other', 'v2_q_chose_me', 30), new Wound('who', 'v2_q_chose', 32), new Heat(4), new Name('honour', 2)], ends: `{who} gets up, and the chair goes over, and {who.he} picks it up again and puts it straight. "I'd have picked me," says {who}. It isn't said to anybody. {other} looks at the bread.` },
        neither: { say: `"Then I'll do without both of you."`, hint: `They'd have something in common at last. It goes by what you mean to them.`, goes: [
          { when: (s) => stands(s, 'who') >= 8 && stands(s, 'other') >= 8, does: [eases(0.3), new Esteem('who', 'v2_q_both_or_none', 20), new Esteem('other', 'v2_q_both_or_none', 20), new Talk(2, 4)], ends: `Nobody moves. Then {who} pushes the bread across. {other} takes a piece, and looks at it, and breaks it. It's the worst piece on the plate. Each of them gives you an account, later on, of how {who} gave way first, or {other}.` },
          { does: [new Wound('who', 'v2_q_both_out', 18), new Wound('other', 'v2_q_both_out', 18), eases(0.5)], ends: `They look at each other for the first time in a year. They go down the stairs together. You hear one of them say something, and the other one laugh, and it's that, more than the door, that you keep hearing.` },
        ] },
        sell: { say: `Let the police have whichever talks first. {fee}.`, hint: `You'd be paid. They'd both find out, in the end.`, does: [new Gain('fee'), new Jailed('other', 1.5, 'some money that had gone missing'), new Wound('other', 'v2_q_sold_first', 36), new Wound('who', 'v2_q_sold_second', 15), new Name('honour', -12)], ends: `{other} was the first. {other.He} only said that there'd been some money. {who} comes to see you that evening, and stands there, with what {who.he}'d wanted, and doesn't seem to know where to put it.` },
      },
    },
    pair: {
      stamp: 'CHOOSE', art: 'church', mood: 'light', size: 0.7, title: 'You should sit down', with: ['who', 'other'], meets: ['fee'],
      words: `They've come together. {who.name} holds the door, and {other.name} walks through it, and neither of them will look at you. It seems that it started in a waiting room, or else at the telephone. They've been arguing about which. It's been months.\n\nThey'd like to get married. They'd like you to pay for the fish.`,
      answers: {
        pay: { say: `Pay for the fish. {fee}.`, cost: 'fee', booked: 'a great deal of fish', hint: `You'd have both of them, at one table, for the rest of your life.`, does: [(s) => { const a = s.p('who')!, b = s.p('other')!; if (couple(s)) wedding(s.c, a.sex === 'm' ? a : b, a.sex === 'm' ? b : a); }, eases(0.1), new Bond('who', 'v2_q_the_fish', 32), new Bond('other', 'v2_q_the_fish', 32), new Name('generosity', 5)], ends: `The man with the tooth is the best man. There's a fight by the telephone at about eleven, for old times' sake, and the bride wins it.` },
        laugh: { say: `Laugh. You can't help it.`, hint: `It'd cost you one evening of their good opinion. They'd do it anyway.`, does: [(s) => { const a = s.p('who')!, b = s.p('other')!; if (couple(s)) wedding(s.c, a.sex === 'm' ? a : b, a.sex === 'm' ? b : a); }, eases(0.1), new Slight('who', 'v2_q_laughed', 6), new Slight('other', 'v2_q_laughed', 6)], ends: `You have to hold on to the table. They wait for you to stop. "We thought you'd be angry," says {other}. "We'd a speech," says {who}. You ask to hear it, and they can't agree on how it began.` },
        no: { say: `"I can't have that. I need you both, and I need you apart."`, hint: `It's the truth. Nobody should ever hear it.`, does: [new Wound('who', 'v2_q_kept_apart', 26), new Wound('other', 'v2_q_kept_apart', 26), eases(0.2)], ends: `They go out the way that they came in. They're married by the spring, in another parish, and there isn't a card. Somebody tells you that there was soup.` },
      },
    },
    gone: { brings: both, stamp: 'ONE CHAIR', art: 'table', mood: 'plain', size: 0.4, title: 'It was settled for you', words: `You don't have to choose. [both:yes? Something has come between them that isn't you, and one of them won't be at your table for a long time.|One of them is dead. The other one has asked twice, in a quiet voice, what time the service is.]`, answers: { bread: { say: `Put out the bread for whoever comes.`, hint: `Somebody will.`, does: [new Name('honour', 2)], ends: `The other chair stays where it was. Nobody is asked to move it, and after a month or two somebody puts a coat there.` } } },
  },
  memories: {
    v2_q_my_saturday: '{who} came to {your} table on a Saturday in {yr}, and could have been somewhere else.', v2_q_saturday: '{you} laid a place for {who} on a Saturday in {yr}.', v2_q_looked: '{who} looked into something in {yr}, when everybody else only talked.', v2_q_believed: '{who} believed {you} in {yr}.', v2_q_not_believed: '{who} believed somebody else in {yr}, about some money.',
    v2_q_chose_me: '{who} had to choose in {yr}, and chose {you}.', v2_q_chose: '{who} had to choose in {yr}, and didn\'t choose {you}.', v2_q_both_or_none: '{who} said in {yr} that it was both of them or neither.', v2_q_both_out: '{who} showed {you} the door in {yr}, with somebody else.',
    v2_q_sold_first: '{who} let the police have {you} in {yr}, for talking first.', v2_q_sold_second: '{who} sold somebody in {yr}, and it could have been {you}.', v2_q_the_fish: '{who} paid for the fish at {your} wedding, in {yr}.', v2_q_laughed: '{you} told {who} something important in {yr}, and {who} had to hold on to the table.', v2_q_kept_apart: '{who} wanted {you} kept apart from somebody in {yr}.',
  },
  after: (s, e) => (s.there('who') && s.there('other') ? { who: '{you} had to choose between {who.name} and {other.name}, and kept {who.first}.', other: '{you} had to choose between {who.name} and {other.name}, and kept {other.first}.', neither: '{you} told {who.name} and {other.name} that it was both or neither.', sell: '{who.name} and {other.name} both wanted {you} to choose, and {you} sold one of them.', pay: '{who.name} and {other.name} couldn\'t be in one room, and {you} paid for the wedding.', laugh: '{who.name} and {other.name} couldn\'t be in one room, and then they got married.', no: '{you} tried to keep {who.name} and {other.name} apart, and wasn\'t asked to the wedding.' } as Record<string, string> : {})[e],
});
