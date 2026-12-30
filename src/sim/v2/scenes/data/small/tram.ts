// The last tram. Somebody was sent to find him, gets on after midnight, and doesn't recognise him. The night itself is a vigil (vigils/data/
// tram.ts). This is how it begins, and what comes to the door some days later, by how it went.
import { Bond, Dread, Esteem, Gain, Heat, Learns, Name, Shame, Slight, Works, Written, Wound } from '../../../../cards/results';
import '../../../../cards/family/card';
import { Later, PersonPart, SumPart } from '../../../../directors/parts';
import { askedOf } from '../../../../scenekit';
import { me } from '../../../kit';
import { Opens } from '../../../vigils/kit';
import { TRAM as NIGHT } from '../../../vigils/data/tram';
import { by } from '../../cast';
import { Story, Then } from '../../kit';
import { Forgotten, Joins, Noise, Talk } from '../../results';

const { conductor: _conductor, ...cast } = NIGHT.def.cast!;
export const TRAM = new Story('v2_s_tram', {
  name: 'The last tram', about: 'The only other passenger was sent to find you, and hasn\'t recognised you yet.', small: true,
  years: [1920, 1956], rests: 45, first: 'late', cast, arranges: NIGHT.def.arranges,
  later: {
    him: new Later(), sender: new Later(),
    shop: new PersonPart({ life: false, age: [30, 75], roles: ['baker', 'shopkeeper'], optional: true }), sarge: new PersonPart({ roles: ['sergeant'], optional: true }),
    favour: new SumPart(({ w }) => askedOf(w, me(w), 40)),
  },
  doors: { after: (s) => ({ soup: 'early', monday: 'early', hired: 'friday', sent: 'friday', dead: 'wreaths', lamp: 'desk', shot: 'pears', wrong: s.there('inside') ? 'card' : '', off: s.x.truth === 'letter' ? 'early' : '' } as Record<string, string>)[String(s.x.tram)] ?? '' },
  chapters: {
    late: {
      stamp: 'THE STREET', art: 'street', mood: 'dark', size: 0.3, title: 'The last tram',
      words: [
        `It's gone midnight, and it's raining, and you've stayed later than you meant to. There isn't a cab in the whole of the city. At the bottom of the hill there's a tram with its lights on, and one man in it, counting nickels.`,
        `You've missed everything except the last tram. It's standing at the bottom of the hill with its lights on and its doors open, and the rain's going in.`,
      ],
      answers: {
        on: { say: `Get on.`, hint: `It goes to the end of your street. It's half an hour, and you've got a newspaper.`, does: [new Opens(NIGHT), new Then('after', [3, 6])] },
        walk: { say: `Walk.`, hint: `It's a long way, and your hat would never be the same.`, does: [new Learns('you', 'discretion', 0.2)], ends: `You're wet to the knees by the bridge. The tram goes past you there with somebody in it who wasn't in it before, sitting very straight, and looking at the numbers of the houses.` },
      },
    },
    early: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'warm', size: 0.4, title: 'He\'s early', with: ['him'], meets: ['shop'],
      words: `[tram:off? It has taken him until now, and he has asked at every door between here and the river. He's got a letter for you, and a watch, and one shoe that lets the water in.|It's twenty to seven, and {him.first} has been on the step since six, with his hair wet.] He can drive a truck, he says, and sew a mailbag, and he doesn't sleep much. He has told {him.his} whole story to the milkman.`,
      answers: {
        ours: { say: `Give him to one of your own.`, if: 'an outfit', hint: `He'd do anything that you asked him to. That's what's the matter with it.`, does: [new Joins('him'), new Bond('him', 'v2_tram_work', 16), new Learns('him', 'discretion', 1)], ends: `He says yes before you've got to what it is. By Friday they're calling him the Lodger, and he has cleaned the inside of a truck that nobody has ever seen the floor of.` },
        honest: { say: `[shop? Find him something at {shop.name}'s.|Find him something with an apron.]`, cost: 'favour', booked: 'a start in life, for somebody else', hint: `It'd cost you a little, every week, for {shop.first} to have somebody that nobody needed.`, if: 'shop', does: [new Works('him', 'baker'), new Bond('him', 'v2_tram_work', 22), new Esteem('shop', 'v2_tram_lodger', 8), new Name('honour', 5)], ends: `{shop.first} rings you on the Thursday. "He's washed the ceiling," {shop.he} says. "Where did you get him? Have they got any more?"` },
        no: { say: `"It isn't a good time."`, hint: `He'd understand. He's had practice.`, does: [new Wound('him', 'v2_tram_no', 10), new Slight('sender', 'v2_tram_turned', 10)], ends: `"No," he says. "No, I can see that." He wipes his feet again on the way out.` },
      },
    },
    friday: {
      stamp: 'FRIDAY', art: 'table', mood: 'tense', size: 0.5, title: 'The other half', with: ['sender'],
      words: `[tram:hired? {him.first} is to go to the back room of a restaurant tonight and say that it's done. {sender.name} wants to see something of yours before he pays. A hat would do, he told him, if there was a name in it.|It's Friday. In the back room of a restaurant {sender.name} is waiting to be told that you're dead, and has ordered for two.]`,
      answers: {
        hat: { say: `Give him your hat. Then go in for it.`, if: ['tram:hired', 'him'], hint: `You'd give it a minute, so that {sender} had time to pay.`, goes: [
          { odds: by('presence', 0.45), does: [new Gain('fee', 2), new Shame('sender', 'v2_tram_hat', 18), new Dread('sender', 'v2_tram_hat', 26), new Name('cunning', 6), new Talk(3, 1)], ends: `{sender.first} has just finished counting out {fee/2} when you come in and ask if anybody has seen your hat. Nobody at the table can find anything to say. You take the hat, and {him.first} takes the money, and somebody holds the door.` },
          { does: [new Gain('fee', 2), new Wound('sender', 'v2_tram_hat', 14), new Noise('jobs', 3)], ends: `You give it a minute, and it's a minute too long. {sender.first} has paid, and gone out by the kitchen, wearing it.` },
        ] },
        plate: { say: `Go yourself, and put the photograph by {sender.his} plate.`, hint: `{sender.He}'d see that you've still got the half with you in it.`, does: [new Dread('sender', 'v2_tram_plate', 20)], ends: `You don't sit down. You put it next to the bread, and straighten it. "It's a good one of you," you say, though all that there is of {sender.him} is a hand. {sender.He}'s wearing the ring now, and {sender.he} puts that hand under the table.` },
        wait: { say: `Let {sender.him} eat by {sender.self}.`, hint: `{sender.He} doesn't know what you know. It might be worth more than {sender.his} face would be.`, does: [new Learns('you', 'cunning', 0.6), new Slight('sender', 'v2_tram_nobody', 6)], ends: `Nobody comes. {sender.first} sits there until they put the chairs up, and eats both dinners.` },
      },
    },
    wreaths: {
      stamp: 'YOUR FUNERAL', art: 'church', mood: 'light', size: 0.4, title: 'You\'ve been dead since Easter',
      words: `[truth:gun? {sender.name} has told somebody, who has told everybody.|It has gone round the city faster than you'd have thought, and rather further.] There have been eleven wreaths so far, a ham, and a man who says that you owed him forty dollars. [truth:gun? The largest of the wreaths is {sender.first}'s. It has "With regret" on it, in gold, and {sender.he} has paid by the letter.|One of them has come from {sender.first}'s people. It's paper flowers, and somebody must have sat up all night over it.]`,
      answers: {
        thank: { say: `Open the door, and thank everybody for coming.`, hint: `You'd have to eat the ham.`, does: [new Talk(4, 0), new Name('cunning', 2), new Written(`{you.name} was dead for three days, and says that it was very restful.`, () => [], { weight: 1, public: true })], ends: `Two women scream, and the man who was owed forty dollars asks if he could have it now. You keep the wreaths up until Sunday. It seems a waste.` },
        week: { say: `Stay dead until the end of the week.`, hint: `The police would close your file. Everybody at home would have to be told why there's a ham.`, does: [new Forgotten(0.55), new Heat(-6)], ends: `Two detectives come to be sure, and take their hats off to an empty chair. When you walk back in on the Monday there's a precinct that has to look for a file again, and it has already used the folder for something else.` },
        back: { say: `Go to the {service} for yourself, and sit at the back.`, hint: `You'd see who came, and who only sent something.`, does: [new Learns('you', 'cunning', 0.6), new Esteem('friend', 'v2_tram_came', 8)], ends: `[friend? {friend.name} is there, in the second row, and has got your name right.|There are eleven people there, and four of them know when to kneel.] {clergy} says that you were a quiet neighbour. You leave before the plate comes round.` },
      },
    },
    desk: {
      stamp: 'THE PRECINCT', art: 'bars', mood: 'light', size: 0.4, title: 'Somebody asked for you', meets: ['sarge'],
      words: `A policeman has come about {him.name}, who walked in off the street on Saturday night[truth:gun? with a loaded gun in his coat|with a letter in his hand], took his hat off, and asked the desk where he could find you. [sarge? It's {sarge.name}, and {sarge.he} has come {sarge.self}, because {sarge.he} wanted to see your face.|He has been laughing, you can tell. He has stopped for the stairs.]`,
      answers: {
        never: { say: `"I've never seen him before in my life."`, hint: `It's nearly true.`, does: [new Noise('jobs', -4)], ends: `"No," says the policeman. "He says that he's never seen you either." He writes it down. It's the first time that he has ever had the two of them agree.` },
        thank: { say: `"Tell him he's got the right street."`, hint: `It'd be all round the precinct by lunch. They'd like you a little better, and know you a little better too.`, does: [new Heat(3), new Talk(3, 0), new Esteem('sarge', 'v2_tram_desk', 8)], ends: `He has to hold on to the banister. For a year after that, whenever anybody lost anything in the ninth ward, the desk told them to ask at your house.` },
        lawyer: { say: `Send a lawyer down for him.`, cost: 'favour', booked: 'a lawyer, for a man on a tram', hint: `He'd want to know why. So would whoever sent him.`, does: [new Bond('him', 'v2_tram_lawyer', 18), new Name('honour', 3)], ends: `[truth:gun? He gets sixty days for the gun. He sends you a card from the county farm, with a cow on it, and on the back he has written down the name of who paid him, and spelt it wrong: {sender.name}.|They give him the letter back, and he brings it to you in the afternoon, with his hair combed. It's from {sender.name}. The police have corrected the spelling.]` },
      },
    },
    card: {
      stamp: 'COLDWATER', art: 'bars', mood: 'dark', size: 0.5, title: 'Did he get there?', with: ['inside'],
      words: `There's a card from {inside.first}. They're allowed one a month. It says that the food's the same, and that a boy called {him.first} should have been to see you by now, and did he get there. "He'll have been early," it says.`,
      answers: {
        never: { say: `Write that he never came.`, hint: `People don't, always. {inside.He}'d believe it.`, does: [new Slight('inside', 'v2_tram_never', 4), new Learns('you', 'cunning', 0.4)], ends: `"That isn't like him," says the next one.` },
        well: { say: `Write that he's doing well.`, hint: `You'd have to think of something every month.`, does: [new Bond('inside', 'v2_tram_well', 10), new Name('honour', -6)], ends: `He's got a job in a bakery. He has washed the ceiling. By the summer there's a girl, and by the autumn you've had to give them a dog. {inside.first} has got them all up on the wall.` },
        truth: { say: `Write down what happened.`, hint: `{inside.He} has a long time to think about it, and then one day {inside.he}'ll be out.`, does: [new Wound('inside', 'v2_tram_wrong', 30), new Name('honour', 8)], ends: `There isn't a card the next month, or the one after that. It turns out that you'd been counting.` },
      },
    },
    pears: {
      stamp: 'VISITING HOURS', art: 'door', mood: 'plain', size: 0.4, title: 'Six pears', with: ['sender'],
      words: `You can sit up. There have been flowers from people whom you hardly know. There's a basket of fruit from {sender.name}, with six pears in it, and a card that says "Get well soon". Whoever wrote it was pressing hard enough to go through to the back.`,
      answers: {
        bite: { say: `Send them back, with one bite out of each.`, hint: `{sender.He}'d understand it. {sender.He} might not like how well.`, does: [new Dread('sender', 'v2_tram_pears', 16), new Name('cunning', 3)], ends: `It takes you all afternoon, and you don't even like pears.` },
        ring: { say: `Send back the photograph instead.`, if: 'knows:yes', hint: `You've got the half with {sender.his} hand in it.`, does: [new Dread('sender', 'v2_tram_plate', 24), new Name('cunning', 4)], ends: `You've drawn in the rest of {sender.him} yourself, in pencil. You've had a lot of time. The likeness is quite good, though you never could do hands, and that was the one thing that you didn't have to.` },
        thanks: { say: `Write {sender.him} a nice note.`, hint: `{sender.He} doesn't know what you know, and there's no hurry.`, does: [new Learns('you', 'cunning', 0.5)], ends: `"So thoughtful," you put. "I shall do the same for you."` },
      },
    },
  },
  memories: {
    v2_tram_work: '{who} found {you} something to do in {yr}, when all that {you} had was a letter.',
    v2_tram_lodger: '{who} sent {you} somebody in {yr} who washed the ceiling.',
    v2_tram_no: '{you} stood on {who}\'s step in {yr} with wet hair, and it wasn\'t a good time.',
    v2_tram_turned: '{you} sent a boy to {who} in {yr}, and {who} sent him away.',
    v2_tram_hat: '{who} came in for a hat in {yr}, a minute after {you} had paid to be told that {who} was dead.',
    v2_tram_plate: '{who} gave {you} back half of a photograph in {yr}. It was the half with {your} hand in it.',
    v2_tram_nobody: '{you} waited for somebody in a restaurant in {yr}, and thinks that {who} could say why he never came.',
    v2_tram_came: '{who} was dead for a week in {yr}, and {you} went to the service.',
    v2_tram_desk: '{who} told {you} something in {yr} that the desk is still laughing about.',
    v2_tram_lawyer: '{who} sent a lawyer down for {you} in {yr}, and they\'d hardly met.',
    v2_tram_never: '{you} sent a boy to {who} in {yr}. {who} says that he never came.',
    v2_tram_well: '{who} wrote to {you} every month from {yr}, about a boy, and a girl, and a dog.',
    v2_tram_pears: '{you} sent {who} six pears in {yr}. They came back.',
  },
  after: (s) => ({
    soup: 'A boy just out of prison got on the last tram to look for {you}, and sat down opposite {you.him}, and asked {you.him} the way.', monday: 'A boy just out of prison got on the last tram to look for {you}, and asked {you.him} the way.',
    hired: 'Somebody was paid to shoot {you} on the last tram, and got off it working for {you.him}.', sent: 'Somebody was sent to shoot {you} on the last tram, and {you.he} paid the fare home.',
    dead: 'For three days in the spring {you} was dead, and there were eleven wreaths and a ham.', lamp: 'A man with a gun asked {you} for {you.his} own address, and {you.he} sent him to the police station.',
  } as Record<string, string>)[String(s.x.tram)],
});
