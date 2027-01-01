// Is your word any good? He has broken it before, and now he needs somebody to take it.
import { Bond, Esteem, Name, Slight, Standing, Wound } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Talk } from '../../scenes/results';
import { did, from, question, somebody, stands } from '../kit';

const kept = (s: Stage) => ['needs:cash', 'small:go', 'late:go'].filter((k) => did(s, k)).length + (stands(s) >= 12 ? 1 : 0);
export const WORD = question('word', {
  name: 'Is your word any good?', about: 'You\'ve broken your word, and the one you need has heard.',
  ask: 'Will {who} ever take your word again?', tip: 'You\'re known for breaking your word, and {who} has heard. Small promises count here. Keep enough of them, and there\'s one person in the city who\'ll say that you\'re good for it.',
  rests: 8, first: 'needs', near: { needs: 1, small: 2, late: 3, door: 4, shut: 4, gone: 4 },
  suits: (_c, x) => (x.natures.includes('false') ? 4.5 + (x.lead ? 1 : 0) : 0),
  cast: { who: somebody({ age: [22, 78] }), from: from() }, later: { fee: sum(90) },
  doors: { end: (s) => (kept(s) >= 2 ? 'door' : 'shut') },
  chapters: {
    needs: {
      stamp: 'NO', art: 'table', mood: 'tense', size: 0.45, title: ['"I\'ve heard about you"', 'In writing'], with: ['who'], meets: ['fee'],
      words: [
        `You need a small thing from {who.name}: a name, and a word put in with somebody. It's nothing. {who.He} has done it for people that {who.he} met on a tram.\n\n"I've heard about you," says {who}. {who.He} tells you what {who.he} has heard. {who.He} has it in order, with the dates. "So I'd want it in writing," {who.he} says, "and I don't believe I'd read it."`,
        `{who.name} was going to come in on something with you, and isn't going to. {who.He} could have sent word. {who.He} has come round to say it. "It's what you said to those people," says {who}. "You looked at them just the way that you're looking at me."`,
      ],
      answers: {
        cash: { say: `Put {fee} on the table. "Hold this until you do."`, cost: 'fee', booked: 'something to hold', hint: `{who.He} would have your money, and you'd have a start.`, does: [new Esteem('who', 'v2_q_hold_this', 8), new Then('small', [40, 80])], ends: `{who} doesn't count it. {who.He} gets a tin, and puts it in, and writes the date on the lid. There are some other dates on the lid. You don't ask.` },
        swear: { say: `Swear that it'll be different.`, hint: `You've got a good voice for it. {who.He} has heard about the voice.`, does: [new Slight('who', 'v2_q_swore', 6), new Then('small', [50, 90])], ends: `{who} listens with {who.his} eyes shut. "That's very good," {who.he} says at the end. "Is that how you did it?"` },
        who: { say: `"Who told you that?"`, hint: `You'd get a name. {who.He}'d know what you wanted it for.`, does: [new Slight('who', 'v2_q_who_says', 9), new Name('menace', 2), new Then('small', [40, 80])], ends: `"Everybody," says {who}. {who.He} gives you a few of them, on {who.his} fingers, and runs out of fingers. One of them is your barber.` },
      },
    },
    small: {
      stamp: 'TEN O\'CLOCK, TUESDAY', art: 'street', mood: 'plain', size: 0.4, title: 'You said you\'d be there', with: ['who'],
      words: `It was only something to say, as you were leaving. {who.name} had a wardrobe to move, and you said that you'd come on Tuesday, at ten. It's Tuesday. It's twenty to. It's raining, and there's somebody waiting to see you who could make you a good deal of money.\n\nIt's only a wardrobe.`,
      answers: {
        go: { say: `Go and move the wardrobe.`, hint: `You'd be wet, and poorer. {who.He} has told the neighbours that you won't come.`, does: [new Bond('who', 'v2_q_wardrobe', 14), new Standing(-2), new Name('honour', 4), new Then('late', [50, 100])], ends: `{who} opens the door and looks at the clock, and then at you. It won't go round the turn in the stairs. You're there till four. "I had a bet on," says {who}, when it's in. {who.He} doesn't say with whom, or on what, but {who.he} doesn't seem to mind losing.` },
        send: { say: `Send two men who are good at wardrobes.`, hint: `It'd get moved. It wasn't the wardrobe.`, does: [new Slight('who', 'v2_q_two_men', 5), new Standing(2), new Then('late', [50, 100])], ends: `It takes them six minutes. {who} gives them a cup of tea. {who.He} had put out two cups, and has to go and look for another.` },
        forget: { say: `Stay. Send word that something came up.`, hint: `Something did.`, does: [new Wound('who', 'v2_q_came_up', 9), new Standing(4), new Then('late', [40, 80])], ends: `{who} moves it {who.self}, a foot at a time. By dark it's as far as the landing. {who.He} leaves it there. For some weeks everybody in the house has to climb over it, and they all know whose it is.` },
      },
    },
    late: {
      stamp: 'A PROMISE', art: 'church', mood: 'tense', size: 0.65, title: 'Somebody has made you a better offer', with: ['who'], meets: ['fee'],
      words: `{who.name} told you something last night, and asked you not to say it. You gave your word. This morning a man has offered you {fee} for the same thing. He doesn't know what it is. He only knows that there's something.\n\nNobody would ever find out. He says so himself. It's in the way that he says it, as if he'd said it to somebody else, about you.`,
      answers: {
        go: { say: `"There isn't anything to tell."`, hint: `You'd get nothing for it. There'd only be you who knew.`, does: [new Bond('who', 'v2_q_kept_it', 16), new Name('honour', 8), new Then('end', [50, 90])], ends: `He's very surprised. He asks if you want more. Then he goes, and you find out the next day that he went straight across the road, to {who}, and told {who.him} what you'd said. {who.He} had sent him.` },
        sell: { say: `Take the {fee}.`, hint: `It goes by your cunning. He'd have to keep his mouth shut, too.`, goes: [{ odds: by('cunning', 0.15), does: [(s) => { s.you.wealth += s.n('fee'); }, new Name('honour', -8), new Then('end', [60, 110])], ends: `He counts it out. It's all in new notes. {who} never says a word about it. You think that {who.he} looked at you for a moment too long, on the Sunday, but then you would.` }, { does: [new Wound('who', 'v2_q_sold_it', 30), new Name('honour', -12), new Talk(-4, -4), new Then('end', [20, 50])], ends: `You tell him. He says it back to you, to be sure of it. "Thank you," he says. "{who} thought that you might." He leaves the money. It's from a tin, and there's a date on the band.` }] },
      },
    },
    door: {
      stamp: '"I\'LL SAY SO"', art: 'table', mood: 'warm', size: 0.75, title: ['{who} stood up', 'Somebody spoke for you'], with: ['who'],
      words: `There were thirty people there, and somebody said that your word wasn't worth the breath. They all laughed. They've been laughing at that one for years. Then {who.name} stood up.\n\n"It was raining," {who.he} said. "It was a wardrobe." Nobody knew what {who.he} was talking about. {who.He} didn't explain. "I'd take it," said {who}. "I'd take it tomorrow."`,
      answers: {
        thank: { say: `Go and thank {who.him}.`, hint: `{who.He} would be embarrassed. You both would.`, does: [new Bond('who', 'v2_q_stood_up', 32), new Name('honour', 20), new Talk(7, 6), new Standing(5)], ends: `"Don't thank me," says {who}. "Be there on Tuesday." There's another wardrobe. It's the same one. {who.He} wants it back where it was.` },
        quiet: { say: `Say nothing, and never be late again.`, hint: `It's what {who.he} asked for, more or less.`, does: [new Esteem('who', 'v2_q_stood_up', 26), new Name('honour', 24), new Talk(5, 5)], ends: `You're ten minutes early for everything that year. People begin to set their clocks. {who} sends you the tin back, with the lid on. There's one date on it that has been crossed out.` },
      },
    },
    shut: {
      stamp: 'NOBODY CAME', art: 'table', mood: 'dark', size: 0.8, title: ['Eleven chairs', 'You sent word to eleven people'], with: ['who'],
      words: `You sent word to eleven people that you needed them tonight, and that it was serious. It was. You've put out eleven chairs.\n\n{who.name} has come. {who.He} stands in the door and looks at the other ten. {who.He} hasn't taken off {who.his} coat. "They asked me if it was true," says {who}. "I said I didn't know."`,
      answers: {
        true: { say: `Tell {who.him} the worst thing that you've done.`, hint: `{who.He} might believe that.`, goes: [{ odds: by('presence', 0.4), does: [new Bond('who', 'v2_q_worst_thing', 26), new Name('honour', 10), new Standing(-3)], ends: `It takes until two. You don't make it any better than it was. When it's over {who} has {who.his} coat off. {who.He} starts to put the chairs away, and stops, and leaves one out. "For next time," {who.he} says.` }, { does: [new Slight('who', 'v2_q_worst_thing', 8), new Standing(-6)], ends: `{who} hears you out. "I knew that one," {who.he} says. "I hoped that there'd be something else." You listen to {who.him} go down the stairs. {who.He} stops at the turn, where the wardrobe was.` }] },
        sit: { say: `"Then sit down. That's one."`, hint: `You'd have to begin again, with one.`, does: [new Esteem('who', 'v2_q_thats_one', 16), new Standing(-5), new Name('honour', 5)], ends: `{who} sits. It's a very large room for two people. You get through what there was to do by yourselves, and it takes three times as long, and it isn't done very well.` },
        fear: { say: `Find out where the other ten live.`, hint: `They'd come next time. They'd come as people do to a dentist.`, does: [new Wound('who', 'v2_q_other_ten', 14), new Name('menace', 12), new Name('honour', -8), new Standing(4)], ends: `You've got all ten by Friday. Next time there are eleven people on eleven chairs, and it's serious again, and they all agree with you about everything. You go home no wiser. {who} sat nearest to the door.` },
      },
    },
    gone: { stamp: 'A TIN', art: 'envelope', mood: 'plain', size: 0.35, title: 'With a date on the lid', words: `[who? {who.name} won't be taking anybody's word for anything for some time. {who.He}'s been taken where they search you for it.|{who.name} is dead.] Somebody has brought you a tin. It's got your name on the bottom, and two dates on the lid, and the second one hasn't got anything next to it.`, answers: { keep: { say: `Write today's date next to it.`, hint: `Nobody would know but you.`, does: [new Name('honour', 6)], ends: `The pen doesn't take, on tin. You go over it three times.` }, throw: { say: `See if there's anything in it.`, hint: `There might be.`, ends: `There's a button, and a tram ticket.` } } },
  },
  memories: {
    v2_q_hold_this: '{who} gave {you} money to hold in {yr}, because a promise wouldn\'t do.', v2_q_swore: '{who} swore to {you} in {yr}, in a very good voice.', v2_q_who_says: '{who} wanted to know in {yr} who had been talking to {you}.', v2_q_wardrobe: '{who} came at ten on a Tuesday in {yr}, in the rain, and moved {your} wardrobe.', v2_q_two_men: '{who} sent two men to move {your} wardrobe, in {yr}.',
    v2_q_came_up: 'Something came up in {yr}, and {you} moved a wardrobe alone. {who} had said ten o\'clock.', v2_q_kept_it: '{who} was offered money for {your} secret in {yr}, and said that there wasn\'t one.', v2_q_sold_it: '{who} sold {your} secret in {yr}, to somebody {you} had sent.', v2_q_stood_up: '{you} stood up in {yr}, in front of thirty people, and said that {who} was good for it.',
    v2_q_worst_thing: '{who} told {you} the worst of it in {yr}. It took until two in the morning.', v2_q_thats_one: '{you} were the only one who came in {yr}, and {who} said, "That\'s one."', v2_q_other_ten: '{who} sent for eleven people in {yr}. {you} saw what happened to the other ten.',
  },
  after: (_s, e) => ({ thank: '{who.name} stood up in front of thirty people, and said that {you}\'s word was good.', quiet: '{who.name} stood up in front of thirty people, and said that {you}\'s word was good.', true: '{you} sent for eleven people, and one of them came.', sit: '{you} sent for eleven people, and one of them came.', fear: '{you} sent for eleven people, and found out where ten of them lived.' } as Record<string, string>)[e],
});
