// Will they marry? One of the player's own has fallen for somebody that he has business with.
import { Bond, Dread, Esteem, Name, Slight, Standing, Wound } from '../../../cards/results';
import { atOdds, Close, RING } from '../../../directors/close';
import { NotePart } from '../../../directors/parts';
import { wedding } from '../../../life';
import { age, closeKin, isAlive } from '../../../world';
import type { Stage } from '../../../cards/stage';
import { me } from '../../kit';
import { by, single, sum } from '../../scenes/cast';
import { Marks, Then } from '../../scenes/kit';
import { Talk } from '../../scenes/results';
import { did, about, from, question, somebody, stands } from '../kit';

const wed = (s: Stage) => { const a = s.p('kin'), b = s.p('who'); if (a && b && single(s.w, a) && single(s.w, b)) wedding(s.c, a.sex === 'm' ? a : b, a.sex === 'm' ? b : a); };
export const VOWS = question('vows', {
  name: 'Will they marry?', about: 'One of your own has fallen for somebody you do business with.',
  ask: 'Will {kin} marry {who}?', tip: 'One of your family has fallen for somebody you have business with. What you do to that person in any other letter will be talked over at your own table. It can end with a wedding, or with an empty chair at yours.',
  rests: 7, first: 'dancing', near: { dancing: 1, caller: 2, drawer: 3, altar: 4, station: 4, gone: 4 },
  suits: (c, x) => (single(c.w, x.who) && x.who.houseId !== me(c.w).houseId && age(c.w, x.who) < 48 ? 1.5 + about(x, 'home') * 2 : 0),
  cast: {
    who: somebody({ age: [18, 48], also: (p, { w }) => single(w, p) && p.houseId !== me(w).houseId && !closeKin(w, me(w)).includes(p) }),
    kin: new Close([RING.children, RING.siblings, RING.nephews, RING.cousins, RING.matesSiblings], { age: [18, 45], never: [atOdds], also: (p, { w }, so) => { const q = w.people[Number(so.who ?? -1)]; return !!q && single(w, p) && p.sex !== q.sex && p.houseId !== q.houseId && Math.abs(p.born - q.born) < 14 * 365 && !closeKin(w, q).includes(p); } }), from: from(),
  },
  later: { fee: sum(200), both: new NotePart(() => 'yes'), kept: new NotePart(() => 'no') },
  doors: { day: (s) => (did(s, 'caller:no') || stands(s) <= -12 ? 'station' : 'altar') },
  chapters: {
    dancing: {
      stamp: 'THE DANCE HALL', art: 'stage', mood: 'warm', size: 0.4, title: ['Eleven dances', 'The same song'], with: ['who', 'kin'],
      words: [`Your {kin.kin} {kin} has been out dancing. That isn't news. {kin.He} danced eleven dances, and they were all with {who.name}. By the last one the band had run out of slow ones, and played the first again.\n\n[from:money? You and {who} have some business that isn't finished. Nobody had thought to mention it to {kin}.|Four people have told you already. One of them had counted.]`, `{who.name} has started walking home by your street. It isn't on the way to anywhere. Your {kin.kin} {kin} has started to water the plants at the front at twenty past six.\n\nThere are two plants. They're drowning.`],
      answers: {
        smile: { say: `Say nothing, and ask what the band was like.`, hint: `{kin} would tell you everything, in {kin.his} own time.`, does: [new Bond('kin', 'v2_q_the_band', 10), new Then('caller', [60, 110])], ends: `"What band?" says {kin}.` },
        warn: { say: `Tell {kin} who {who.he} is, and what {who.he} does.`, hint: `{kin.He} knows. {kin.He} might like to hear that you'd tell {kin.him}.`, does: [new Slight('kin', 'v2_q_told_who', 6), new Then('caller', [50, 90])], ends: `{kin} listens to all of it, with {kin.his} head on one side. "And what is it that you do?" {kin.he} says.` },
        word: { say: `Have a word with {who}.`, hint: `{who.He} would be careful. {kin} would find out why.`, does: [new Dread('who', 'v2_q_a_word', 12), new Slight('kin', 'v2_q_a_word_kin', 8), new Then('caller', [40, 80])], ends: `"I walk home that way," says {who}. You ask {who.him} where {who.he} lives. {who.He} tells you. It's a long silence, for two people who can both read a map.` },
      },
    },
    caller: {
      stamp: 'YOUR PARLOUR', art: 'door', mood: 'light', size: 0.45, title: 'A clean collar', with: ['who', 'kin'],
      words: `{who.name} has come to see you, and for once it isn't about business. {who.He} has flowers for the house and a cake for somebody, and has forgotten which is which, and holds out both.\n\n"I'd like to ask you something," says {who}. Upstairs a floorboard creaks. It has been creaking for some time.`,
      answers: {
        yes: { say: `"Yes. Sit down before you drop the cake."`, hint: `It'd put your business and your supper at the same table.`, does: [new Bond('who', 'v2_q_sit_down_cake', 16), new Bond('kin', 'v2_q_said_yes', 16), new Then('drawer', [40, 90])], ends: `There's a noise on the stairs like a piano coming down them. It's {kin}. {who} has sat on the flowers.` },
        ask: { say: `"What have you got, besides a cake?"`, hint: `It's a fair question. {who.He} might not think so.`, does: [new Slight('who', 'v2_q_besides_cake', 5), new Then('drawer', [40, 90])], ends: `{who} tells you, to the dollar. {who.He} owes some, and says to whom. Nobody has ever told you that without being held upside down.` },
        no: { say: `"No."`, hint: `They're grown. They'd have each other's word, and you'd have the cake.`, does: [new Wound('kin', 'v2_q_said_no', 18), new Wound('who', 'v2_q_said_no', 12), new Then('day', [40, 80])], ends: `{who} puts the flowers down, and the cake on top of them. The floorboard has stopped. You hadn't noticed how used to it you'd got.` },
      },
    },
    drawer: {
      stamp: 'IN A DRAWER', art: 'paper', mood: 'tense', size: 0.55, title: 'There was somebody before', with: ['who', 'kin'], meets: ['fee'],
      words: `Somebody has sent you a letter about {who.name}. It isn't signed. It says that there was a wedding once before, in another city, and that {who.he} was the one who didn't come to it.\n\nIt's true. You've had it looked into. {kin} doesn't know.`,
      answers: {
        who: { say: `Give the letter to {who}. Let {who.him} say it.`, hint: `{who.He} would have to go upstairs and do it. Or go home.`, does: [new Bond('who', 'v2_q_the_letter', 14), new Name('honour', 4), new Then('day', [50, 90])], ends: `{who.He} reads it twice, and goes up. You can hear a voice, and then nothing, and then something breaks. Then somebody laughs. They come down an hour later, and there's one vase fewer in the house.` },
        kin: { say: `Show it to {kin}.`, hint: `{kin.He}'d hear it from you. {kin.He}'d always have heard it from you.`, does: [new Slight('kin', 'v2_q_showed_me', 9), new Slight('who', 'v2_q_showed_it', 14), new Then('day', [50, 90])], ends: `{kin} folds it up very small. "Who else did you have looked into?" {kin.he} says. You say nobody. {kin.He} nods, and puts it in the stove, and stands there until it's gone.` },
        keep: { say: `Put it in a drawer.`, hint: `You might need it one day. So might whoever sent it.`, does: [new Then('day', [60, 110]), new Marks('kept', 'yes')], ends: `It's the drawer that sticks. You've always meant to have it seen to.` },
      },
    },
    altar: {
      stamp: 'THE CHURCH', art: 'church', mood: 'warm', size: 0.75, title: ['Twenty to three', 'Somebody has to go in first'], with: ['who', 'kin'], meets: ['fee'],
      words: `It's twenty to three. There are two hundred people in there, and half of them have looked at the exits. {kin.name} is next to you, in white gloves, and has stopped talking.\n\n[kept:yes? You've got the letter in your inside pocket. You don't know why you brought it.|{who} has been at the front since one o'clock.] "Tell me that it's all right," says {kin}.`,
      answers: {
        walk: { say: `"It's all right." Walk {kin.him} in. {fee}.`, cost: 'fee', booked: 'a wedding', hint: `{who} would be family. Whatever you did to {who.him} after that, you'd be doing to your own.`, does: [wed, new Bond('kin', 'v2_q_all_right', 34), new Bond('who', 'v2_q_gave_hand', 26), new Talk(3, 2), new Name('generosity', 4)], ends: `{kin.He} holds on so hard that you've got the marks for a week. {who} sees the two of you coming, and has to be told by the best man to breathe. There are eleven dances. You're in one.` },
        truth: { say: `Tell {kin.him} what was in the drawer.`, if: 'kept:yes', hint: `It's very late to be honest. {kin.He}'d never forget where you were standing.`, goes: [{ odds: 0.5, does: [wed, new Wound('kin', 'v2_q_at_the_door', 14), new Name('honour', 5)], ends: `{kin.He} reads it, by the door, with the organ going. "I know," {kin.he} says. "{who} told me in April. Have you had that in your pocket all this time?" {kin.He} goes in by {kin.self}.` }, { does: [new Wound('kin', 'v2_q_at_the_door', 30), new Wound('who', 'v2_q_showed_it', 30)], ends: `{kin.He} gives you back the letter, and then the gloves. {who} waits at the front until ten past five. It's the second time that there's been a wedding with one person at it, and this time it was {who.him}.` }] },
        ask: { say: `"Do you want to go home?"`, hint: `Nobody has ever asked {kin.him} that. {kin.He} might say yes.`, goes: [{ odds: 0.75, does: [wed, new Bond('kin', 'v2_q_go_home', 28), new Esteem('who', 'v2_q_gave_hand', 10)], ends: `{kin} looks at the car, and at the door. "Do you know," {kin.he} says, "I really don't." {kin.He} sounds amazed. {kin.He} walks in ahead of you, and you've got to run.` }, { does: [new Bond('kin', 'v2_q_go_home', 36), new Wound('who', 'v2_q_one_at_altar', 28), new Standing(-4)], ends: `{kin} thinks about it. Then {kin.he} gets back into the car. You go for a drive, and eat something with your hands, by the water, in your good clothes. Two hundred people are still in there. You can't think who'll tell them.` }] },
      },
    },
    station: {
      stamp: 'THE STATION', art: 'car', mood: 'tense', size: 0.75, title: 'The bed hasn\'t been slept in', with: ['who', 'kin'], meets: ['fee'],
      words: `{kin}'s bed hasn't been slept in. There's a note, and the plants have been watered. There's a train at ten past nine, and somebody has seen {who.name} on the platform with two suitcases and a cake.\n\nIt's five to nine. You've got a car.`,
      answers: {
        go: { say: `Drive. Give them your blessing, and {fee}.`, cost: 'fee', booked: 'two tickets, and something for the journey', hint: `They'd come home some time. You'd have to run.`, does: [wed, new Bond('kin', 'v2_q_the_platform', 32), new Bond('who', 'v2_q_the_platform', 24), new Name('generosity', 4)], ends: `You get there at nine minutes past with one shoe undone. You can't speak. You hold out the envelope through the window, and {kin} takes your hand and not the envelope, and the train starts, and you go along with it for quite a way.` },
        stop: { say: `Drive. Bring {kin} home.`, hint: `{kin.He}'d come. {kin.He}'d never really be there again.`, does: [new Wound('kin', 'v2_q_brought_home', 30), new Wound('who', 'v2_q_brought_home', 24), new Name('menace', 4)], ends: `{kin} gets down without any fuss. {who} stands there with two suitcases, and one of them isn't {who.his}. All the way home {kin} tells you the name of every street, quite politely, as you would to somebody from out of town.` },
        sit: { say: `Water the plants.`, hint: `They'd be married by Tuesday. You'd hear of it from somebody.`, does: [wed, new Slight('kin', 'v2_q_didnt_come', 14), new Esteem('kin', 'v2_q_didnt_come', 8)], ends: `You hear it go. You can hear it from the front step, if the wind's right. There isn't any need to water them. They've been drowning for months.` },
      },
    },
    gone: { brings: (c, x) => ({ both: isAlive(c.w.people[Number(x.who)]) && isAlive(c.w.people[Number(x.kin)]) ? 'yes' : 'no' }), stamp: 'TWO PLANTS', art: 'door', mood: 'dark', size: 0.45, title: 'Twenty past six', words: `There isn't going to be a wedding. [both:yes? One of them has gone where nobody can follow, and it may be years.|One of them is dead.] Nobody has watered the plants, and they're doing much better.`, answers: { sit: { say: `Sit on the step at twenty past six.`, hint: `Somebody ought to be there.`, does: [new Name('honour', 2)], ends: `People nod to you as they go by. One of them slows down, and then sees that it's only you.` } } },
  },
  memories: {
    v2_q_the_band: '{who} asked {you} what the band was like, in {yr}.', v2_q_told_who: '{who} told {you} in {yr} what sort of person {you} had been dancing with.', v2_q_a_word: '{who} had a word with {you} in {yr}, about the way home.', v2_q_a_word_kin: '{who} had a word with somebody in {yr}, on {your} account.', v2_q_sit_down_cake: '{who} said yes in {yr}, before {you} had dropped the cake.',
    v2_q_said_yes: '{who} said yes in {yr}, and {you} came down the stairs like a piano.', v2_q_besides_cake: '{who} asked in {yr} what {you} had besides a cake.', v2_q_said_no: '{who} said no to {you} in {yr}, over a cake.', v2_q_the_letter: '{who} had a letter about {you} in {yr}, and gave it to {you}.', v2_q_showed_me: '{who} showed {you} a letter in {yr} that hadn\'t been signed.', v2_q_showed_it: '{who} had a letter about {you} in {yr}, and showed it to the one person who mattered.',
    v2_q_all_right: '{who} told {you} that it was all right, outside a church in {yr}, and it was.', v2_q_gave_hand: '{who} gave {you} somebody\'s hand in {yr}.', v2_q_at_the_door: '{who} gave {you} a letter at the door of a church, in {yr}.', v2_q_go_home: '{who} asked {you} in {yr} if {you} wanted to go home.', v2_q_one_at_altar: '{you} waited at the front of a church until ten past five, in {yr}. {who} had driven the car.',
    v2_q_the_platform: '{who} ran along a platform for {you} in {yr}, with one shoe undone.', v2_q_brought_home: '{who} got to a station in time in {yr}, and {you} didn\'t catch the train.', v2_q_didnt_come: '{you} looked for {who} on a platform in {yr}.',
  },
  after: (s, e) => (s.there('kin') && s.there('who') ? { walk: '{you} walked {kin} into a church, and {who} had to be told to breathe.', truth: '{you} had a letter in a pocket on the day that {kin} was to marry {who}.', ask: '{you} asked {kin} outside a church if it was time to go home.', go: '{kin} and {who} ran away to be married, and {you} ran after them with an envelope.', stop: '{you} got to the station in time, and brought {kin} home from {who}.', sit: '{kin} and {who} ran away to be married, and {you} watered the plants.' } as Record<string, string> : {})[e],
});
