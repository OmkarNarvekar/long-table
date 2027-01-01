// Was it a mistake? He lets people off. One of them has worked out what that's worth.
import { Bond, Dread, Esteem, Heat, Name, Slight, Standing, Wound } from '../../../cards/results';
import { leaveLife } from '../../../scenekit';
import type { Stage } from '../../../cards/stage';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Jailed, Talk } from '../../scenes/results';
import { did, from, question, somebody, stands } from '../kit';

export const MERCY = question('mercy', {
  name: 'Was it a mistake?', about: 'You let people off. One of them has done something that you can\'t let off.',
  ask: 'Was it a mistake to let {who} off?', tip: 'You\'re known for letting people off. {who} has had more of that than most, and has worked out what it\'s worth. It can end with somebody who\'d never cross you again, or with somebody you should have stopped the first time.',
  rests: 9, first: 'again', near: { again: 1, girl: 2, excuse: 3, last: 4, turned: 4, gone: 4 },
  // it says that you've let them off before, so there has to be something that you did for them
  suits: (c, x) => (x.natures.includes('soft') && (c.w.rels[`${x.who.id}>${c.w.player.charId}`]?.mems ?? []).some((m) => (m.kind === 'debt' || m.kind === 'bond') && !m.inherited && m.w > 5) ? 4.5 : 0),
  cast: { who: somebody({ age: [17, 60] }), from: from() }, later: { fee: sum(140) },
  doors: { end: (s) => (did(s, 'excuse:hard') || (stands(s) >= 14 && !did(s, 'again:pay')) ? 'turned' : 'last') },
  chapters: {
    again: {
      stamp: 'THE SAME AGAIN', art: 'bar', mood: 'plain', size: 0.4, title: ['{who} is sorry', 'It won\'t happen again'], with: ['who'], meets: ['fee'],
      words: [
        `{who.name} has come to say sorry. There was {fee} that was supposed to go to somebody, and it went to the track. {who.He} has {who.his} hat in both hands. {who.He} stands where there's a good light.\n\nIt's a very good sorry. It ought to be. You've let {who.him} off before, and {who.he} has kept in the parts that worked.`,
        `{who.name} has hit a man with a bottle, over a seat on a tram. He wasn't anybody, {who} says. {who.He} has told the man's family that you'd see to it. {who.He} says that it's what you're like.\n\nIt'd be {fee}, with the dentist.`,
      ],
      answers: {
        pay: { say: `Pay it. {fee}.`, cost: 'fee', booked: 'somebody else\'s mistake', hint: `{who.He}'d be grateful until about Thursday.`, does: [new Esteem('who', 'v2_q_paid_again', 7), new Name('generosity', 4), new Then('girl', [40, 90])], ends: `{who} takes your hand in both of {who.theirs}. {who.His} eyes are wet. At the door {who.he} puts the hat on, and looks in the mirror to see how it went.` },
        work: { say: `Let {who.him} work it off.`, hint: `It'd take a year. {who.He}'d have to get up in the morning.`, does: [new Slight('who', 'v2_q_work_it_off', 6), new Then('girl', [60, 110])], ends: `"Work," says {who}. {who.He} says it the way that you'd say the name of somebody you'd been at school with. {who.He} comes on the Monday. {who.He} comes on the Tuesday, at eleven.` },
        no: { say: `"Not this time."`, hint: `Nobody would expect it of you. {who.He} certainly doesn't.`, does: [new Dread('who', 'v2_q_not_this_time', 12), new Name('generosity', -2), new Then('girl', [60, 120])], ends: `{who} waits for the rest of it. {who.He} looks behind {who.him}, in case you were talking to somebody else. It's some time before {who.he} thinks of putting the hat on.` },
      },
    },
    girl: {
      stamp: 'IN YOUR NAME', art: 'door', mood: 'tense', size: 0.55, title: 'Somebody has been using your name', with: ['who'],
      words: `There's a woman at the door with a receipt. She keeps a shop for buttons. {who.name} has been coming on Fridays, and has been taking a little, for you. She'd like to know if it could be every second Friday, until her boy's well.\n\nYou've never taken a cent from her. The receipt has got your name on it, and it's spelt right.`,
      answers: {
        back: { say: `Give her all of it back, out of {who}'s pocket.`, hint: `{who.He}'d have to hand it to her. People would be watching.`, does: [new Wound('who', 'v2_q_buttons', 10), new Dread('who', 'v2_q_buttons', 9), new Name('honour', 6), new Then('excuse', [40, 80])], ends: `{who} counts it on to her counter. She gives {who.him} a receipt. {who.He} looks at it for a while, and asks if {who.he} can keep the pencil.` },
        talk: { say: `Ask {who} about it, quietly.`, hint: `{who.He}'d have a reason. {who.He} always has.`, does: [new Esteem('who', 'v2_q_quietly', 5), new Then('excuse', [30, 60])], ends: `There's a mother in it, and a doctor, and a man with a dog. You find that you're nodding. You're home before you remember that {who.he} told you about the funeral of that mother, three years ago, and you paid for it.` },
        let: { say: `Say that there must have been a mistake.`, hint: `She'd know what you meant by it.`, does: [new Name('honour', -5), new Talk(0, -3), new Then('excuse', [20, 50])], ends: `"Yes," she says. "There must." She folds up the receipt and puts it in her purse. She'd brought you some buttons. She doesn't say so. You find them on the step.` },
      },
    },
    excuse: {
      stamp: 'SAINT ANNE\'S, WARD FOUR', art: 'hospital', mood: 'dark', size: 0.75, title: ['She\'s in the hospital', 'It was about a Friday'], with: ['who'],
      words: `The woman with the buttons is in Saint Anne's. She told {who.name} that she wouldn't pay any more, and that she'd spoken to you. She's got a boy of nine, who did the talking when the police came. He said that it was a man from you.\n\n{who} is in your kitchen. {who.He} has {who.his} hat in both hands.`,
      answers: {
        hard: { say: `Take {who.him} to the ward. Make {who.him} look.`, hint: `You'd see if there was anybody in there.`, does: [new Dread('who', 'v2_q_ward_four', 16), new Then('end', [60, 110])], ends: `{who} looks at her feet, for a start. Then the boy comes back with a glass of water, and there isn't a chair, and {who} gets up to give him {who.his}. {who.He} doesn't say that {who.he}'s sorry. It's the first time.` },
        police: { say: `Give {who.him} to the police, with the hat.`, hint: `{who.He} would go to prison, and {who.he}'d know who'd sent {who.him}.`, does: [new Jailed('who', 4, 'what was done to a woman with a shop'), new Wound('who', 'v2_q_with_the_hat', 34), new Name('honour', 4), new Name('generosity', -4)], ends: `{who} goes quietly. {who.He} thinks that it's a lesson. {who.He} keeps looking round, all the way to the car, for you to come out and say that it's gone far enough.` },
        pay: { say: `Pay for the ward, and send {who.him} home to bed.`, hint: `You've done it before.`, does: [new Talk(-2, -6), new Name('honour', -6), new Heat(5), new Then('end', [30, 60])], ends: `{who} sleeps till noon. {who.He} tells somebody, over breakfast, that you were very good about it.` },
      },
    },
    turned: {
      stamp: 'BUTTONS', art: 'street', mood: 'warm', size: 0.6, title: 'Somebody has been sweeping', with: ['who'],
      words: `You went by the button shop. {who.name} was behind the counter, in an apron, with the boy, sorting the blue ones from the black ones. {who.He} has been going every day for months. {who.He} hadn't told anybody. She still won't speak to {who.him}, and {who.he} still goes.\n\n"Don't," says {who}, when {who.he} sees your face. "I'm no good at this."`,
      answers: {
        sort: { say: `Take off your coat and do the blue ones.`, hint: `You'd be there until six.`, does: [new Bond('who', 'v2_q_blue_ones', 36), new Name('honour', 6), new Talk(4, 5)], ends: `There are more blues than you'd think. Nobody talks. At six she comes out from the back and looks at what the three of you have done. "Those are black," she says. It's the first thing that she's said to {who}, and {who.he} can't find anything to do with {who.his} hands.` },
        leave: { say: `Close the door, and leave {who.him} to it.`, hint: `{who.He} would know that you'd seen.`, does: [new Esteem('who', 'v2_q_saw_apron', 24), new Name('honour', 4)], ends: `The bell goes as you shut it. Behind you the boy says, "Who was that?" and {who} says, "Nobody. Somebody I owe."` },
      },
    },
    last: {
      stamp: 'IT WAS AN ACCIDENT', art: 'street', mood: 'dark', size: 0.95, title: ['The boy', 'He was nine'], with: ['who'],
      opens: [new Heat(8)],
      words: `It was the boy. He'd been going to tell it again, to a judge. {who.name} only meant to talk to him, {who.he} says. It was by the canal, and it was dark, and he ran.\n\n{who.He}'s in your kitchen. {who.He} has lost the hat. Everybody knows whose kitchen {who.he} would go to. "You know what I'm like," says {who}. "You always said."`,
      answers: {
        end: { say: `Get your coat. Get {who.his}.`, hint: `You'd do it yourself. Nobody in the city would say a word, and you would hear about it all the same.`, does: [new Dies('who', 'shot', 'you', { place: 'by the canal', reason: 'a boy of nine' }), new Name('generosity', -14), new Name('honour', 8), new Name('menace', 10), new Standing(5), new Heat(6)], ends: `{who} walks a little ahead, and talks. {who.He} thinks that you're going to the station, and then that you're going to a friend with a boat. By the canal {who.he} stops. "You wouldn't," says {who}. {who.He} has known you for a long time, and {who.he} says it quite kindly.` },
        law: { say: `Sit with {who.him} until the police come.`, hint: `{who.He}'d hang, or as good as. {who.He}'d have company until then.`, does: [new Jailed('who', 24, 'the death of a boy'), new Wound('who', 'v2_q_sat_with', 20), new Name('honour', 12), new Talk(4, 3)], ends: `It takes them an hour and ten minutes. You make coffee, and {who.he} drinks it. Once {who.he} asks you what was the first thing that you ever let {who.him} off. You both try to remember it. It was something to do with a window.` },
        off: { say: `Give {who.him} a hat, and a ticket, and {fee}.`, cost: 'fee', booked: 'a ticket', hint: `You'd have let {who.him} off. That's what you're like.`, does: [(s: Stage) => { const p = s.p('who'); if (p) { leaveLife(s.c, p, false); p.away = { since: s.w.day, until: s.w.day + 6000, why: 'his health', where: 'somewhere sunny' }; } }, new Name('honour', -25), new Standing(-10), new Talk(-10, -8), new Heat(10)], ends: `It fits quite well. {who.He} writes, at Christmas. It's sunny there, and the people are very kind, and {who.he}'s been a fool but {who.he} has met somebody. The woman has shut the shop. There are buttons in the gutter outside for weeks.` },
      },
    },
    gone: { stamp: 'FRIDAY', art: 'door', mood: 'plain', size: 0.4, title: 'Nobody came on Friday', words: `{who.name} won't be coming on Fridays. [who? {who.He} has been put where {who.he} can't get at anybody, for now.|{who.He}'s dead, and it wasn't you who stopped {who.him}.] The woman with the buttons has sent you a card of six. There isn't a note with them.`, answers: { sew: { say: `Have them sewn on something.`, hint: `You'd see them every day.`, does: [new Name('honour', 2)], ends: `They're good buttons. They don't match anything that you've got.` } } },
  },
  memories: {
    v2_q_paid_again: '{who} paid for {your} mistake in {yr}, again.', v2_q_work_it_off: '{who} made {you} work something off in {yr}.', v2_q_not_this_time: '{who} said "Not this time" to {you} in {yr}. Nobody had ever heard it before.', v2_q_buttons: '{who} made {you} count money on to a shopkeeper\'s counter in {yr}.', v2_q_quietly: '{who} asked {you} about some money in {yr}, quietly.',
    v2_q_ward_four: '{who} took {you} to ward four in {yr}, and made {you} look.', v2_q_with_the_hat: '{who} gave {you} to the police in {yr}, with {your} hat.', v2_q_blue_ones: '{who} sat down in {yr} and sorted buttons with {you} until six.', v2_q_saw_apron: '{who} saw {you} in an apron in {yr}, and shut the door, and never said a word about it.', v2_q_sat_with: '{who} sat with {you} in {yr}, until the police came.',
  },
  after: (_s, e) => ({ police: '{you} had let {who.name} off many times, and then didn\'t.', sort: '{who.name} did something that couldn\'t be let off, and spent a year sorting buttons.', leave: '{who.name} did something that couldn\'t be let off, and spent a year sorting buttons.', end: '{you} had let {who.name} off many times. The last one was a boy of nine.', law: '{you} sat with {who.name} until the police came, and tried to remember the first time.', off: '{who.name} was let off once more, and a shop for buttons shut.' } as Record<string, string>)[e],
});
