// Who'd tell you the truth? Everybody is afraid of him, and something is wrong, and nobody will say so.
import { Block, Bond, Dread, Esteem, Heat, Name, Slight, Standing, Wound } from '../../../cards/results';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Talk } from '../../scenes/results';
import { did, from, question, somebody, stands } from '../kit';

export const FEAR = question('fear', {
  name: 'Who\'d tell you the truth?', about: 'Everybody is afraid of you, and something is wrong, and nobody will say so.',
  ask: 'Would {who} tell you the truth?', tip: 'People are afraid of you, so they tell you what you\'d like to hear. {who} knows something that you need to know. What {who} has seen happen to others decides whether you\'ll hear it in time.',
  rests: 8, first: 'fine', near: { fine: 1, dog: 2, slip: 3, told: 4, late: 4, gone: 4 },
  suits: (_c, x) => (x.natures.includes('hard') ? 3.5 + (x.lead ? 1 : 0) : 0),
  cast: { who: somebody({ age: [18, 78] }), from: from() }, later: { fee: sum(160) },
  doors: { end: (s) => (did(s, 'slip:thank') || (stands(s) >= 8 && !did(s, 'slip:shout')) ? 'told' : 'late') },
  chapters: {
    fine: {
      stamp: 'IT\'S FINE', art: 'table', mood: 'light', size: 0.35, title: ['Everything\'s fine', 'The soup'], with: ['who'],
      words: [
        `The soup was off. You knew at the first spoonful. There were nine people at that table, and you watched them eat it, all of it, and two of them asked for more. {who.name} was one of the two. You asked {who.him} how it was.\n\n"It's very good," said {who}. {who.He} was a bad colour.`,
        `You told a joke at supper, and got the end wrong. They all laughed. They laughed for some time. {who.name} had to wipe {who.his} eyes. Then you remembered how it really ended, and told them that, and they laughed at that too, for just as long.`,
      ],
      answers: {
        ask: { say: `Ask {who.him} what {who.he} really thought.`, hint: `{who.He}'d look for the right answer.`, does: [new Dread('who', 'v2_q_really_thought', 5), new Then('dog', [50, 90])], ends: `{who} looks at your hands, and then at the door, and then at the spoon. "What did you think?" says {who}.` },
        first: { say: `Say it first: "That was terrible."`, hint: `Somebody might agree with you.`, does: [new Esteem('who', 'v2_q_was_terrible', 8), new Then('dog', [50, 90])], ends: `Nobody breathes. Then {who} says, very low, "It was a bit terrible," and looks as surprised as if somebody else had said it. {who.He} isn't at work on the Monday. {who.He}'s only ill. It was the soup.` },
        leave: { say: `Let it go. It's only manners.`, hint: `It's what they'd call manners.`, does: [new Then('dog', [40, 80])], ends: `You have it again the next week. Somebody has told the cook that you like it.` },
      },
    },
    dog: {
      stamp: 'NOBODY LIKED TO SAY', art: 'street', mood: 'plain', size: 0.45, title: 'It has been like that for a month', with: ['who'], meets: ['fee'],
      words: `There's a hole in the roof of the place on the corner. It's been raining on the card table. They've moved the table four times, and put out pans. It's been a month, and {fee} worth of cards and carpet.\n\nNobody had liked to say. You only know because you came in by the back, and {who.name} was up a ladder, with an umbrella.`,
      answers: {
        laugh: { say: `Go up the ladder and have a look.`, hint: `They'd see you wet. It goes some way.`, does: [new Bond('who', 'v2_q_the_ladder', 10), new Name('menace', -3), new Then('slip', [40, 90])], ends: `{who} holds the ladder. You put your foot through what's left of the roof. There's a silence, down there, that you could walk on. Then you laugh, and after a while {who} tries it as well, to see if it holds.` },
        who: { say: `Find out who knew, and since when.`, hint: `They'd all tell you next time. Or they'd hide it better.`, does: [new Dread('who', 'v2_q_who_knew', 11), new Name('menace', 4), new Then('slip', [40, 80])], ends: `They all knew. It takes an hour to get that far. By the end of it there are nine people looking at their shoes, and it has started to rain on the tenth.` },
        rule: { say: `Say that bad news gets a dollar, from now on.`, hint: `You'd hear about some roofs. You might hear about something else.`, does: [new Esteem('who', 'v2_q_a_dollar', 9), new Name('cunning', 3), new Then('slip', [40, 90])], ends: `It costs you thirty-one dollars by the Friday. Most of it's about drains. {who} is the only one who hasn't been to you with anything, and {who.he} can't seem to look at the box.` },
      },
    },
    slip: {
      stamp: 'HALF A SENTENCE', art: 'door', mood: 'tense', size: 0.6, title: ['"It\'s nothing"', 'Half a sentence'], with: ['who'],
      words: `{who.name} came to your door last night, and stood there, and said that it was a nice evening. It was hailing. This morning {who.he} came again. "If somebody," {who.he} said, and stopped. {who.He} looked at your hands. "It's nothing," {who.he} said.\n\nIt isn't nothing. {who.He}'s still on the step.`,
      answers: {
        thank: { say: `Sit down on the step, and wait.`, hint: `It could take all morning. You'd have to keep your hands where {who.he} could see them.`, does: [new Bond('who', 'v2_q_on_the_step', 13), new Then('end', [6, 20])], ends: `It's cold, on a step. A cart goes by, and a boy with a loaf. "I'm finding something out," says {who} at last. "I'll know by the end of the month. I'd want to be sure, before I said it to you." You say that that's all right. {who} looks as if you'd given {who.him} a chair.` },
        shout: { say: `"Say it, or get off my step."`, hint: `{who.He}'d do one of them.`, does: [new Dread('who', 'v2_q_off_my_step', 16), new Then('end', [20, 45])], ends: `{who} gets off your step. {who.He} goes down the road quite fast, with {who.his} collar up. At the corner {who.he} looks back, to see if you're coming.` },
        pay: { say: `Ask what it would cost.`, hint: `You'd be showing {who.him} that it's worth something.`, does: [new Slight('who', 'v2_q_what_cost', 7), new Then('end', [15, 40])], ends: `"It isn't that," says {who}. {who.He} seems to be sorry for you. It's been a long time since anybody was, and it takes you until dinner to work out what it had been.` },
      },
    },
    told: {
      stamp: 'THE TRUTH', art: 'car', mood: 'warm', size: 0.85, title: ['Don\'t get into the car', '"I\'m going to say it now"'], with: ['who'],
      words: `"I'm going to say it now," says {who.name}, "and then I'm going to be sick." It's the car. It's been the car for a week. Somebody has been paid to do something to it, and it's meant for tomorrow, when you go to the races. Everybody in the garage knew. They were all waiting for somebody else to tell you.\n\n{who.He} says it, and is.`,
      answers: {
        hold: { say: `Hold {who.his} hat for {who.him}.`, hint: `{who.He}'d never be afraid of you again. Others might hear of it.`, does: [new Bond('who', 'v2_q_held_hat', 40), new Name('menace', -6), new Name('honour', 6), new Talk(4, 2)], ends: `You stand there in the yard with a hat in your hand. After a while {who} straightens up. "The soup was off, too," says {who}. "That time." You say that you know. "And it's the lawyer who steals the cigars," {who.he} says. It goes on till lunch.` },
        garage: { say: `Thank {who.him}, and go to the garage.`, hint: `They all knew. They'd all remember that you did.`, does: [new Bond('who', 'v2_q_told_about_car', 28), new Name('menace', 12), new Heat(6), new Standing(5)], ends: `You ask who'd like to come to the races. Nobody would. You say that there's plenty of room. You have them all sit in it, and you put the key in, and hold it there, and ask again who it was. You get nine answers at once.` },
        right: { say: `"From now on you sit next to me."`, hint: `You'd have one person who'd say it.`, does: [new Bond('who', 'v2_q_sits_next', 34), new Esteem('who', 'v2_q_sits_next', 10), new Name('cunning', 8), new Standing(3)], ends: `{who} sits next to you that night, and when the soup comes {who.he} tastes it, and puts down the spoon, and shakes {who.his} head. Nine people put down their spoons. You can hear them being grateful.` },
      },
    },
    late: {
      stamp: 'THE CAR', art: 'car', mood: 'dark', size: 0.95, title: ['Everybody knew', 'It was meant for you'], with: ['who'],
      opens: [(s) => { s.you.health = Math.max(5, s.you.health - 35); }, new Heat(5)],
      words: `It was the car. You'd gone back for your gloves, so you were on the steps, and not in it. You can't hear anything yet. People's mouths are moving. They've all come out to look, and not one of them is surprised.\n\n{who.name} is nearest. {who.He} has {who.his} hands over {who.his} face. You can see what {who.he}'s saying. {who.He}'s saying, "I was going to tell you."`,
      answers: {
        why: { say: `Ask {who.him} why {who.he} didn't.`, hint: `You'd have to read it off {who.his} lips.`, goes: [{ odds: by('presence', 0.5), does: [new Bond('who', 'v2_q_why_didnt', 22), new Name('menace', -10), new Name('honour', 5)], ends: `{who.He} tells you. You can't hear a word. {who.He} tells you for a long time, with {who.his} whole face, and somewhere in it {who.he} stops being afraid, because you only nod. The hearing comes back on the Thursday. You never say that you missed it.` }, { does: [new Dread('who', 'v2_q_why_didnt', 20), new Standing(-4)], ends: `{who} looks at you. Then {who.he} looks at your hands. It's as clear as if {who.he} had written it down.` }] },
        end: { say: `Somebody has to answer for it. {who} knew.`, hint: `Nobody would ever keep anything from you again. Nobody would ever tell you anything, either.`, does: [new Dies('who', 'shot', 'you', { place: 'in front of everybody', reason: 'something that was never said' }), new Name('menace', 20), new Standing(-6), new Heat(12), new Block(-6)], ends: `{who.He} starts to say it again, and doesn't get to the end. The others go in. Somebody has put out soup, and you sit down to it, with your ears ringing. You ask how it is. It's very good. They all say so.` },
        home: { say: `Go in, and wash your face.`, hint: `They'd wait to see what you did. They'd wait for years.`, does: [new Wound('who', 'v2_q_never_asked', 6), new Dread('who', 'v2_q_never_asked', 14), new Name('menace', 5)], ends: `You have the gloves on, still. You take them off, one finger at a time, and nobody says anything about the blood. Somebody hands you a towel. You ask how bad it looks. "It's fine," they say.` },
      },
    },
    gone: { stamp: 'IT\'S NOTHING', art: 'door', mood: 'plain', size: 0.4, title: 'Somebody was going to tell you', words: `{who.name} was going to tell you something. [who? {who.He}'s been taken away, and it may be years. They don't let you ask about that sort of thing through the glass.|{who.He}'s dead. You went to the house, and asked, and they said that {who.he} had never mentioned anything, and thanked you for the flowers.]`, answers: { soup: { say: `Ask how the soup is.`, hint: `They'd tell you.`, ends: `It's very good.` }, back: { say: `Start going in by the back.`, hint: `You'd see some things.`, does: [new Name('cunning', 4)], ends: `They hang a bell on it, within the week. They say that it's for the cat.` } } },
  },
  memories: {
    v2_q_really_thought: '{who} asked {you} in {yr} what {you} really thought.', v2_q_was_terrible: '{who} said in {yr} that it was terrible, and it was.', v2_q_the_ladder: '{who} went up a ladder in {yr}, and put a foot through the roof. {you} held it.', v2_q_who_knew: '{who} spent an hour in {yr} finding out who had known about a roof.', v2_q_a_dollar: '{who} paid a dollar for bad news in {yr}.',
    v2_q_on_the_step: '{who} sat on a cold step with {you} in {yr}, and waited.', v2_q_off_my_step: '{who} told {you} in {yr} to say it, or get off the step.', v2_q_what_cost: '{who} asked {you} in {yr} what the truth would cost.', v2_q_held_hat: '{who} held {your} hat in {yr}, in a yard.', v2_q_told_about_car: '{you} told {who} about a car in {yr}.',
    v2_q_sits_next: '{who} gave {you} the next chair in {yr}, because of a car.', v2_q_why_didnt: '{who} asked {you} in {yr} why {you} hadn\'t said. There was still smoke.', v2_q_never_asked: '{who} knew in {yr} that {you} had known about the car, and never asked.',
  },
  after: (_s, e) => ({ hold: '{who.name} told {you} about the car, and was sick, and {you} held the hat.', garage: '{who.name} told {you} about the car a day before it went up.', right: '{who.name} told {you} about the car, and sat next to {you} after that.', why: 'Everybody had known about the car, and nobody had liked to tell {you}.', end: 'Everybody had known about the car. {who.name} was the one who paid for it.', home: 'Everybody had known about the car, and {you} went in and washed.' } as Record<string, string>)[e],
});
