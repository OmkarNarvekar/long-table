// Between floors. Somebody very polite has been asking about the player for two years, and writes it down in a small green book. On the evening
// that the lights go out along the whole coast, the two of them are in the same lift. The night is a vigil (vigils/data/lift.ts). This is what
// leads up to it, what the man put in his report and who read it, and what comes on every ninth of November afterwards.
//
// Whoever's paying isn't an enemy, and settles the story (`truth`): somebody at home who wants to know if he's happy, a boss who wants to know
// what he wants, or somebody old with a good deal to leave, who wants to know what he's like when nobody's looking. The night answers it.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Heat, Learns, Name, Owes, Slight, Standing, Wound } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { Later, PersonPart, SumPart } from '../../../directors/parts';
import { wedding } from '../../../life';
import { askedOf } from '../../../scenekit';
import { dayOf } from '../../../calendar';
import { era, free, me } from '../../kit';
import { Opens } from '../../vigils/kit';
import { BETWEEN as NIGHT } from '../../vigils/data/lift';
import { arrival, notIn, Only, single } from '../cast';
import { Marks, On, runOf, Story, Then } from '../kit';
import { Dies } from '../results';

const { lady, porter, ...cast } = NIGHT.def.cast!;
/** What he put. Everything in it was done in the dark, and most of it by somebody who thought that nobody could tell. */
const REPORT: [string, string, string][] = [
  ['pulled', 'yes', 'Has a strong arm.'], ['hatgone', 'yours', 'Gave up a good hat, and has asked me not to say what for.'], ['hatgone', 'his', 'Owes me a hat.'],
  ['warm', 'yes', 'Got an old woman a mink through a gap of twelve inches.'], ['coat', 'yes', 'Gives half of a coat, and takes less than half.'], ['cake', 'cut', 'Handed up eighty slices of cake and counted them.'],
];
addWords({
  liftreport: (s) => { const done = REPORT.filter(([k, is]) => String(s.x[k]) === is).map(([, , t]) => t); if (s.n('calm') >= 1) done.unshift('Talked to a frightened man on the telephone, and never let him see that it had been noticed.'); return `"${[...done.slice(0, 3), 'Can\'t sing.'].join(' ')}"`; },
  liftput: (s) => ({ yes: 'Yes. Nobody was told.', tired: 'Tired.', mornings: 'In the mornings, before anybody\'s up.', boat: 'A boat.', chair: 'Your chair.', asked: 'To have been asked.', dark: 'I had to sit in the dark to find out.', worse: 'Says that everybody\'s worse. Isn\'t.', hum: 'Hums.' } as Record<string, string>)[String(s.x.put)] ?? 'Don\'t know. Have only met the once.',
});
/** The two whose cake it was did get married, ten floors up, by candlelight. */
const weds = (s: Stage) => { const a = s.p('groom'), b = s.p('bride'); if (a && b && free(s.w, a) && free(s.w, b) && single(s.w, a) && single(s.w, b)) wedding(s.c, a, b); };
const ninth = new On('day', 1965, 10, 9);

export const LIFT = new Story('v2_lift', {
  name: 'Between floors', about: 'The power fails, and you\'re in a lift until morning with somebody who\'s been looking for you.',
  years: [1963, 1965], rests: 60, weight: 4, first: 'razor',
  cast: { ...cast, soon: new Only(({ w }) => w.day < dayOf(1965, 8, 1)) },
  later: {
    lady, porter, him: new Later(), payer: new Later(), bride: NIGHT.def.later!.bride, groom: NIGHT.def.later!.groom,
    cutter: new PersonPart({ life: false, age: [24, 76], also: (p, c, so) => p.houseId !== me(c.w).houseId && notIn('old', 'foe', 'friend', 'home')(p, c, so), better: (p, { w }) => (p.hood === me(w).hood ? 6 : 1), optional: true }),
    tip: new SumPart(({ w }) => askedOf(w, me(w), 20)), present: new SumPart(({ w }) => askedOf(w, me(w), 30)), legacy: new SumPart(({ w }) => era(w, 3000)),
  },
  doors: {
    // the lights only go out once. If he's a fortnight late for it, he wasn't there
    day: (s) => (s.w.day - (runOf(s.w, s.x.run)?.day ?? s.w.day) > 9 ? 'missed' : 'dark'),
    after: (s) => (s.x.lift === 'fell' ? 'shaft' : s.x.truth === 'home' ? 'eggs' : s.x.truth === 'boss' ? 'summoned' : 'bedside'),
    year: (s) => (s.x.lift === 'fell' ? '' : s.x.knows === 'yes' ? 'parcel' : 'wrongdoor'),
    ten: (s) => (free(s.w, s.p('him')!) ? 'ten' : 'shoes'),
  },
  chapters: {
    razor: {
      stamp: 'A HAIRCUT', art: 'paper', mood: 'plain', size: 0.4, title: 'Three sugars', meets: ['cutter'],
      words: `[cutter? {cutter.name} does your hair, and has had the scissors in the air for some time.|The person who does your hair has had the scissors in the air for some time.] There's been somebody in asking about you. A very nice man, in a good brown hat. He had a trim that he didn't need, tipped far too well, and put it all down in a small green book. He wanted to know if you whistle. He wanted to know how you take your coffee.

"I told him three sugars. Was that all right?"

[truth:home? It's bad coffee that you've been getting lately, at home, and somebody watches you drink it.|][truth:boss? You think of {boss.first}, on Friday, asking you how you were. {boss.He} had never asked before. You'd said "fine", and {boss.he} went on looking.|][truth:old? You think of {old.name}, down the street, who hasn't said good morning to anybody in ten years, and has said it to you twice this week.|]`,
      answers: {
        see: { say: `Have him followed home.`, cost: 'tip', booked: 'a boy, to follow a brown hat', hint: `You'd know his face before he knew yours.`, does: [new Marks('seen', 'yes'), new Marks('knows', (s) => (s.rng.chance(0.3) ? 'yes' : 'no')), new Then('tuesdays', [25, 70])], ends: `The boy comes back on the Thursday with wet feet and a good deal to say. There's a hotel by the station. There's a landlady, and she likes him.` },
        limp: { say: `"Next time, tell him I've got a limp."`, hint: `Everybody in the street would want to help. That's what might be the matter with it.`, does: [new Marks('seen', 'yes'), new Marks('knows', 'no'), new Marks('limp', 'yes'), new Name('cunning', 2), new Then('tuesdays', [25, 70])], ends: `By the end of the week you've got a limp, a glass eye, and a brother in the navy. The baker's wife has added a harp. He writes it all down, and goes back to his hotel, and is seen through the window with his head in his hands.` },
        stop: { say: `Have somebody ask him to stop.`, if: 'in the life', hint: `He'd have to be asked in a way that he remembered.`, does: [new Marks('seen', 'no'), new Marks('knows', 'yes'), new Marks('hurt', 'yes'), new Name('menace', 2), new Then('window', [25, 70])], ends: `They ask him behind the station, and he loses a tooth over it, at the back on the left. He says thank you, which upsets them. After that nobody sees him anywhere. It doesn't feel like having got rid of him.` },
        let: { say: `"Let him ask."`, hint: `You've got nothing to hide from a man who tips like that. He'd find out what you look like.`, does: [new Marks('seen', 'no'), new Marks('knows', 'yes'), new Then('window', [25, 70])], ends: `He's been to your tailor, and the school that you went to, and a woman who sold you a dog. They've all told him the truth. You hear from every one of them what a nice man he was.` },
      },
    },
    tuesdays: {
      stamp: 'A HOTEL BY THE STATION', art: 'door', mood: 'plain', size: 0.4, title: 'Every other Tuesday', brings: (c, x) => ({ him: arrival(c, { role: 'clerk', ages: [50, 60], sex: 'm' }), payer: Number(x[String(x.truth)]) }),
      words: `His name's {him.name}, and he's {him.age}. He came from somewhere else to do this, and nobody writes to him. He feeds a cat that isn't his. [limp:yes? He's asked nine people what you look like, and he's got nine people written down.|He's got no picture of you. He's asked for one all over the city, and somebody always gets to the shop first.]

Every other Tuesday, at twenty past five, he goes up in the lift of an office building downtown, to the twenty-sixth floor. A quarter of an hour later he comes down with his hat in his hand. There are nineteen doors on that corridor, and he's careful.`,
      answers: {
        up: { say: `Go up with him, one Tuesday in November.`, hint: `He'd stand next to you, and never know it. You'd see which door.`, does: [ninth, new Learns('you', 'nerve', 0.3)], ends: `You buy a new hat for it. It seems only polite. The next month has five Tuesdays in it, and you pick the second.` },
        room: { say: `Have his room gone through first.`, cost: 'tip', booked: 'an hour in somebody\'s hotel room', hint: `He'd have the green book on him. There might be something else. He might notice.`, does: [new Marks('roomed', 'yes'), new Marks('knows', (s) => (s.rng.chance(0.4) ? 'yes' : s.x.knows ?? 'no')), ninth], ends: `There are two shirts in the drawer, and a tin of sardines for the cat. In the wallet that he's left behind there's a lady in a feathered hat, with a price on the back. On the pillow, squared up with the edge of it, there's a note. "Please mind the cat," it says.` },
      },
    },
    window: {
      stamp: 'THE PHOTOGRAPHER\'S', art: 'street', mood: 'tense', size: 0.4, title: 'The one from the side', brings: (c, x) => ({ him: x.him ?? arrival(c, { role: 'clerk', ages: [50, 60], sex: 'm' }), payer: Number(x[String(x.truth)]) }),
      words: `There was a picture of you in the photographer's window, from somebody's wedding, with a card on it that said it wasn't for sale. It's been sold.

"He was so nice about it," says the woman in the shop. He'd looked at it for a long time. He'd asked if she had one from the side. He'd wanted to know if you'd been cold that day, because you'd got your hands in your sleeves.`,
      answers: {
        what: { say: `"What did he look like?"`, hint: `She'd have looked at his money.`, does: [new Marks('asked1', 'yes'), ninth], ends: `She thinks hard. "Like a man who'd hold the door for you," she says.` },
        rest: { say: `Buy all the others.`, cost: 'present', booked: 'every photograph of you in the shop', hint: `He's got the one. He needn't have the set.`, does: [new Marks('bought', 'yes'), ninth], ends: `There are nine. You look worried in all of them, and in one of them you're eating. That's the one that you can't stop thinking about.` },
      },
    },
    dark: {
      stamp: 'DOWNTOWN', art: 'door', mood: 'plain', size: 0.7, title: 'Twenty past five', with: ['him'], broken: 'missed',
      words: `[seen:yes? He's in the lobby before you, brushing his hat with his sleeve. You've seen him from across a good many streets by now. This close, he smells of peppermint.|You've got somebody to see on the twenty-second floor about your eyes. It's nothing. You've been holding the paper further away.] It's dark outside, and everybody's going home, and all the lights in the city are on.

The lift's standing there with its gate open. There's an old woman going into it backwards, with a box as big as a drum.`,
      answers: {
        in: { say: `Get in.`, hint: `[seen:yes? Twenty-six floors, and he'd be standing next to you.|It's twenty-two floors.]`, does: [new Opens(NIGHT), new Then('after', [2, 5])] },
        stairs: { say: `Take the stairs.`, hint: `You'd get there. It'd be you that was out of breath.`, does: [new Then('missed', [2, 5])], ends: `You're on the eleventh floor when the lights go out. You sit down on the step where you are, with your hand on the rail. Somewhere above you there's a bang, and a voice says, quite calmly, that nobody's to touch anything.` },
      },
    },
    missed: {
      stamp: 'THE MORNING AFTER', art: 'paper', mood: 'light', size: 0.4, title: 'You\'re in hats', meets: ['lady'], brings: (c, x) => ({ him: x.him ?? arrival(c, { role: 'clerk', ages: [50, 60], sex: 'm' }), payer: Number(x[String(x.truth)]) }),
      words: `On the night that the lights went out along the whole coast, a lift stuck between two floors downtown for thirteen hours. {him.name} was in it. So was {lady.name}, who does cakes, and so was a man in hats, from Albany, who never stopped talking.

{lady.first} has come to tell you about it. The one with the green book asked the hat man who he was, she says, and she doesn't know what came over her. "I said that he was you."`,
      answers: {
        leave: { say: `Leave it like that.`, hint: `Whoever's paying would hear that you're a bore, and have a brother in Utica.`, does: [new Esteem('lady', 'v2_lift_said', 14), new Name('cunning', 3), new Heat(-3), new On('ten', 1975, 10, 9)], ends: `The report runs to eleven pages, and nine of them are about felt. He's never seen again on your side of the city. You get a hat in the post that Christmas, from Albany, with a very warm letter.` },
        truth: { say: `Send {him} a card, and tell him.`, hint: `He'd had thirteen hours of it.`, does: [new Bond('him', 'v2_lift_card', 18), new Marks('knows', 'yes'), new Name('honour', 3), new On('ten', 1975, 10, 9)], ends: `"Thank God," it says on the one that comes back.` },
      },
    },
    // ---------------------------------------------------------------- who read it
    eggs: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'warm', size: 0.6, title: 'Where have you been?', with: ['home'], broken: 'ten', opens: [weds],
      words: `"In a lift," you say, and {home.first} says "Of course you were," and that was some days ago. It was in all the papers. {home.He} cut it out.

Now there's an envelope behind the clock that smells of vanilla, and a sheet of paper on the table, by your plate, face up. {home.He} hasn't hidden it. {liftreport} it says. And at the bottom, where there's a question with a box beside it, it says: "{liftput}"

{home.He}'s got {home.his} back to you. {home.He} has made the coffee. It has three sugars in it.`,
      answers: {
        yes: { say: `Drink it, and say that it's good coffee.`, hint: `{home.He} asked a stranger. It'd be some sort of answer.`, does: [new Bond('home', 'v2_lift_coffee', 24), new Marks('found', 'yes'), new On('year', 1966, 10, 9)], ends: `It isn't. It's been terrible since the spring. "I knew there was something," says {home.first}. "He couldn't find out what it was." You sit there and drink the whole pot.` },
        ask: { say: `"You could have asked me."`, hint: `It's true. {home.He}'d have something to say to it.`, does: [new Marks('found', 'yes'), new Learns('you', 'presence', 0.4), new Bond('home', 'v2_lift_asked', 10), new On('year', 1966, 10, 9)], ends: `"I did," says {home.first}. "Every morning. You said 'fine'." {home.He} puts the plate down. "I got a trunk full of notebooks out of him."` },
        cost: { say: `"What did he charge you?"`, hint: `It was two years. It was your money.`, does: [new Slight('home', 'v2_lift_cost', 16), new Marks('found', 'yes'), new On('year', 1966, 10, 9)], ends: `{home.first} tells you, to the penny. It came out of the housekeeping. You think back over two years of dinners, and several things are explained.` },
      },
    },
    summoned: {
      stamp: 'THE BACK ROOM', art: 'table', mood: 'tense', size: 0.7, title: 'Go on', with: ['boss'], broken: 'ten', opens: [weds],
      words: `{boss.name} has sent for you, and has sent everybody else for coffee. There's one typed sheet on the table. {boss.He} has got a finger on it.

"I pay a man two years," says {boss.first}, "and I get this." {boss.He} turns it round, so that you can read it. {liftreport} And underneath, after a question that somebody has typed in capitals, there's the answer: "{liftput}"

{boss.He} waits. It's the voice that never says hello.`,
      answers: {
        stand: { say: `"That's what I said."`, hint: `[put:chair? You said it in the dark, to a man in a hat. You'd be saying it again in the light.|It's down there in ink.]`, goes: [
          { when: 'put:chair', odds: (s) => 0.45 + (s.x.lift === 'ash' ? 0 : 0.1), does: [new Esteem('boss', 'v2_lift_chair', 22), new Standing(8), new Marks('found', 'yes'), new On('year', 1966, 10, 9)], ends: `{boss.first} looks at you for as long as it takes to fold a sheet of paper in four. "Six people work for me who want it," {boss.he} says. "I had them all looked at. You're the only one who told anybody." {boss.He} doesn't say what it's worth. {boss.He} pulls out the chair next to {boss.his}, and that's where you sit, after that.` },
          { when: 'put:chair', does: [new Dread('you', 'v2_lift_watched', 8), new Slight('boss', 'v2_lift_chair', 18), new Marks('found', 'yes'), new On('year', 1966, 10, 9)], ends: `"It's a hard chair," says {boss.first}. {boss.He} gets up out of it, and lets you look. Then {boss.he} sits down again. For the whole of the next year there's somebody in a parked car outside your house, and he isn't nearly as polite.` },
          { when: 'put:boat', does: [new Bond('boss', 'v2_lift_boat', 16), new Marks('found', 'yes'), new Marks('boat', 'yes'), new On('year', 1966, 10, 9)], ends: `"A boat," says {boss.first}. {boss.He} says it twice more, and the third time {boss.he}'s laughing. In the spring there's a boat outside your house, on a truck. It's nineteen feet long, and nobody will tell you where it came from.` },
          { does: [new Esteem('boss', 'v2_lift_asked', 16), new Standing(4), new Marks('found', 'yes'), new On('year', 1966, 10, 9)], ends: `"So I'm asking," says {boss.first}. It takes you both by surprise. You're in there for an hour and a half. The coffee's cold by the time that they're let back in with it, and nobody ever finds out what was said.` },
        ] },
        joke: { say: `"He can't sing either."`, hint: `{boss.He} hired him. {boss.He} might have wondered.`, does: [new Bond('boss', 'v2_lift_joke', 10), new Marks('found', 'yes'), new Learns('you', 'presence', 0.4), new On('year', 1966, 10, 9)], ends: `{boss.first}'s face doesn't move at all. Then {boss.he} wants to know what you sang. By the time that the others come back with the coffee, {boss.he}'s doing the bass.` },
        why: { say: `"You see me every week."`, hint: `It's a fair thing to say. Not everybody would say it to {boss.him}.`, does: [new Marks('found', 'yes'), new Slight('boss', 'v2_lift_week', 6), new Name('honour', 3), new On('year', 1966, 10, 9)], ends: `"Every week," says {boss.first}, "everybody tells me that they're fine." {boss.He} tears the sheet across, and then across again. "I shan't do that twice," {boss.he} says. {boss.He} rings you up on the Friday, and asks how you are, and waits for all of it.` },
      },
    },
    bedside: {
      stamp: 'A HOUSE WITH A NURSE', art: 'door', mood: 'warm', size: 0.6, title: 'The last of six', with: ['old'], broken: 'ten', opens: [weds],
      words: `A lawyer rings, and then there's a car. It's only four streets. {old.name} is in a high bed, with a clock on the wall that somebody has stopped because of the noise, and a nurse who turns the pages.

{old.He} has got a house, and money, and nobody. So {old.he} had six people in the neighbourhood looked at, for two years, to see what they were like when nobody was looking. "Read it again," {old.he} says, and the nurse reads it again. {liftreport} "{liftput}"

"Was it very dark?" says {old.first}.`,
      answers: {
        best: { say: `"Was I the best of them?"`, hint: `{old.He}'d tell you. {old.He} hasn't time to be polite.`, does: [new Marks('found', 'yes'), new Gain('legacy'), new Bond('you', 'v2_lift_last', 10), new Then('house', [30, 60])], ends: `"No," says {old.first}. "The baker was. He died." {old.He} shuts {old.his} eyes. "You were the last."` },
        dark: { say: `"You couldn't see your hand."`, hint: `It's what {old.he} asked.`, does: [new Marks('found', 'yes'), new Esteem('old', 'v2_lift_last', 18), new Gain('legacy'), new Then('house', [30, 60])], ends: `"Good," says {old.first}. "They'd all have been nice in the light." You stay until the lamp's lit. {old.He} wants to hear about the cake.` },
        give: { say: `"Give it to {lady.name}. She was there first."`, if: 'lady', hint: `She's been baking since four in the morning for forty years.`, does: [new Marks('found', 'yes'), new Marks('gave', 'yes'), new Name('honour', 10), new Owes('lady', 'v2_lift_shop', 40), new Esteem('old', 'v2_lift_last', 12), new Then('house', [30, 60])], ends: `The nurse stops turning the page. {old.first} looks at you for some time. "He never put that," {old.he} says. The lawyer has to get his pen out again.` },
      },
    },
    house: {
      stamp: 'FOUR STREETS AWAY', art: 'church', mood: 'warm', size: 0.4, title: 'They\'ve started the clock', opens: [new Dies('old', 'old age')],
      words: `{old.name} died on a Sunday, in {old.his} sleep, with the nurse reading. There were four at the {service}, and one of them was {him.name}, at the back, in a good brown hat. [gave:yes? {lady.first} has got the front room of the house for a shop. She's put a table in the window, and there's a plate on it every day with your name in icing.|There's a house to be emptied. The clock's going again. Nobody can say who started it.]`,
      answers: {
        him: { say: `Ask {him} what he put about the baker.`, if: 'him', hint: `He'd remember. It's all that he does.`, does: [new Bond('him', 'v2_lift_baker', 10), new On('year', 1966, 10, 9)], ends: `"'Leaves the lamp on in the yard,'" says {him.first}, "'and says that he forgot.'" He's got it by heart. He puts his hat on. "Every night," he says.` },
        home: { say: `Walk home the long way.`, hint: `It's a nice street. You'd never looked at it.`, does: [new Learns('you', 'discretion', 0.4), new On('year', 1966, 10, 9)], ends: `Two people say good evening to you, and you catch yourself wondering who they'd tell.` },
      },
    },
    shaft: {
      stamp: 'THE CORONER', art: 'court', mood: 'dark', size: 0.6, title: 'He slipped', meets: ['lady'], opens: [weds],
      words: `{lady.name} has told the coroner that he slipped. She told it well, with her hands in her lap. They've given her his hat, because there wasn't anybody else to give it to, and she's brought it to you.

Behind the lining there's a page from a small green book. It has your name at the top, and one question, and he'd answered it. It's dated the night of the ninth. [truth:home? "Is {you.he} happy? Better company than I was told."|][truth:boss? "What does {you.he} want? I like {you.him}. I'll say I couldn't find out."|][truth:old? "What's {you.he} like when nobody's looking? Ask me in the morning."|]`,
      answers: {
        burn: { say: `Burn it.`, hint: `There'd be nothing left of him but a cat.`, does: [new Wound('lady', 'v2_lift_burnt', 12), new Heat(-2)], ends: `It takes no time at all. {lady.first} watches it to the end. She doesn't bake for you after that, though she's always very civil.` },
        send: { say: `Send it to whoever was paying for it.`, hint: `You'd have to find out who. It's not hard, now that somebody's waiting to hear from him.`, does: [new Marks('found', 'yes'), new Name('honour', 4), new Slight('payer', 'v2_lift_page', 8)], ends: `It was {payer.name}. You post it without a letter. The next time that you see {payer.him}, neither of you says anything, and it's the longest that you've ever talked.` },
        cat: { say: `Go and see about the cat.`, hint: `There's a hotel by the station. Somebody ought to.`, does: [new Marks('cat', 'yes'), new Learns('you', 'discretion', 0.3)], ends: `It was never his, says the landlady. It comes home with you anyway, in a hatbox. It looks at you. You put it in the kitchen at night, and shut the door.` },
      },
    },
    // ---------------------------------------------------------------- the ninth of November
    parcel: {
      stamp: 'THE NINTH OF NOVEMBER', art: 'paper', mood: 'light', size: 0.3, title: 'A year ago tonight', with: ['him'],
      words: `There's a parcel on the mat, in brown paper, tied with cake string. [hatgone:yours? It's a hat. It's a better one than you gave up, and it's got your own name in it, in gold.|It's a candle, a whole one, with a bit of string round it to show how far it would burn.] There's a card. "In case," it says, and then: "{him.first}".

He's taken two rooms round the corner from you. He says that he knew everybody there already.`,
      answers: {
        flask: { say: `Send him a flask.`, cost: 'present', booked: 'a flask, for the ninth of November', hint: `It'd hold four cups.`, does: [new Bond('him', 'v2_lift_ninth', 16), new On('ten', 1975, 10, 9)], ends: `He rings you up. He can't speak at first. "Four," he says. It gets sent back and forth every year from then on, in better and better paper, and neither of you has ever had a drink out of it.` },
        up: { say: `Go round, and take him up in a lift.`, hint: `He's been using the stairs.`, does: [new Bond('him', 'v2_lift_again', 24), new Name('honour', 2), new On('ten', 1975, 10, 9)], ends: `He holds the rail the whole way. At nineteen he takes his hat off. It goes straight past, and the two of you stand there on thirty with nothing to do, and go down again.` },
        nothing: { say: `Don't answer it.`, hint: `He knows where you live. He knows what you do about most things.`, does: [new Slight('him', 'v2_lift_nothing', 8), new On('ten', 1975, 10, 9)], ends: `There's another one the next year, and the year after that. He'd have been surprised if you had, he tells {home.first} once, over the fence.`.replace('{home.first}', 'somebody') },
      },
    },
    wrongdoor: {
      stamp: 'THE NINTH OF NOVEMBER', art: 'paper', mood: 'light', size: 0.3, title: 'For {liftname}', with: ['him'],
      words: `{him.name} has been trying to send somebody a present. It's for a person called {liftname}, who's in {lifttrade}, and was in a lift with him a year ago tonight. He's been to every shop in the city. He's quite worried. He's put a line in the paper.

He's still looking for you, as well. He does that in the mornings.`,
      answers: {
        write: { say: `Answer the line in the paper, as {liftname}.`, hint: `You'd have to do it every year.`, does: [new Bond('him', 'v2_lift_letters', 18), new Name('cunning', 3), new On('ten', 1975, 10, 9)], ends: `He writes back by return. He tells you all about the person that he's looking for, and asks you what you think. You think that he ought to give it up. He says that it's funny, everybody says that.` },
        tell: { say: `Go round, and say who you are.`, hint: `Both of you.`, does: [new Bond('him', 'v2_lift_told2', 24), new Marks('knows', 'yes'), new Name('honour', 4), new On('ten', 1975, 10, 9)], ends: `He opens the door, and he's so pleased. "{liftname}!" he says. You tell him the other thing. He has to sit down on the stairs. "Then who," says {him.first}, "have I been following?"` },
        leave: { say: `Leave it in the paper.`, hint: `{liftname} has gone back to wherever people like that go.`, does: [new Learns('you', 'discretion', 0.4), new On('ten', 1975, 10, 9)], ends: `It runs for a month. "Would like to know that you got home," it says at the bottom.` },
      },
    },
    ten: {
      stamp: 'THE NINTH OF NOVEMBER', art: 'paper', mood: 'warm', size: 0.4, title: 'Ten years', with: ['him'], broken: 'shoes',
      words: `{him.name} is {him.age}, and he's given it up. He's brought you the last of it, on the ninth of November, in a biscuit tin: every notebook that he had left, and the pencil. [found:yes? |It was {payer.name}, he says, who was paying. He reckons that ten years is long enough to have kept his word for.]

He's been meaning to ask you something. In all that time there was only the one thing that he couldn't put down, because he didn't know the word for it. "What were you doing in that lift?" he says.`,
      answers: {
        you: { say: `"Looking for you."`, hint: `It's true, more or less.`, does: [new Bond('him', 'v2_lift_ten', 16)], ends: `He writes it down. He's got nothing to write it in, so it goes on the lid of the tin.` },
        eyes: { say: `"I'd gone to see a man about my eyes."`, hint: `He'd like that.`, does: [new Bond('him', 'v2_lift_ten', 14)], ends: `He laughs until he has to hold on to the gate. He's still at it when he gets to the corner. You can hear him all the way round it, and then a door.` },
        read: { say: `Open the tin when he's gone.`, hint: `It's two years of you. You'd be older than the person in it.`, does: [new Learns('you', 'cunning', 0.5), new Bond('him', 'v2_lift_ten', 10)], ends: `You sit up with it. You'd forgotten the dog. On the last page he had drawn a small square, with three people in it, and no door.` },
      },
    },
    shoes: {
      stamp: 'THE NINTH OF NOVEMBER', art: 'paper', mood: 'plain', size: 0.3, title: 'Ten years',
      words: `Nothing comes this year. {him.name} would have sent it by now. You find that you've got a parcel of your own done up, on the hall table, in cake string, and you stand there with it.`,
      answers: {
        lady: { say: `Take it to somebody who's afraid of the dark.`, if: 'porter', hint: `There's a night porter downtown. He'd say that he wasn't.`, does: [new Bond('porter', 'v2_lift_shoes', 14)], ends: `{porter.first} opens it at his desk, with every lamp in the basement on. It's a candle. "What would I want with that?" he says, and he puts it where he can reach it.` },
        light: { say: `Light it yourself.`, hint: `It's a whole one.`, ends: `It burns for about five hours. You'd always meant to time it.` },
      },
    },
  },
  arranges: (c) => { void c; },
  memories: {
    v2_lift_said: '{who} told a man in the dark in {yr} that somebody else was {you}, and it did no harm at all.'.replace('{who} told', '{you} told').replace('was {you},', 'was {who},'),
    v2_lift_card: '{who} wrote to {you} in {yr} to say that {you} had spent a whole night with the wrong person.',
    v2_lift_coffee: '{who} drank the whole pot, in {yr}, and said that it was good.',
    v2_lift_asked: '{you} paid to be told something about {who} in {yr}, and then got it for nothing.',
    v2_lift_cost: '{you} wanted to know if {who} was happy, in {yr}, and {who} wanted to know what it had cost.',
    v2_lift_chair: '{who} told a stranger in the dark in {yr} what {who} wanted. It was {your} chair.',
    v2_lift_watched: '{you} said something in a lift in {yr}, and {who} had it typed.',
    v2_lift_boat: '{who} wanted a boat, in {yr}. {you} has never got over it.',
    v2_lift_joke: '{who} taught {you} the bass part of something, in {yr}.',
    v2_lift_week: '{who} said to {your} face in {yr} that {you} could have asked.',
    v2_lift_last: '{you} wanted to know in {yr} what {who} was like when nobody was looking, and had it read out twice.',
    v2_lift_shop: '{who} was offered a house in {yr}, and said to give it to {you}.',
    v2_lift_baker: '{who} asked {you} about the baker, at a funeral, in {yr}.',
    v2_lift_burnt: '{who} burned the last page in {yr}, and {you} watched it go.',
    v2_lift_page: '{who} sent {you} a page out of a green book in {yr}, and no letter with it.',
    v2_lift_ninth: '{who} sent {you} a flask in {yr}, for the ninth of November. It holds four cups.',
    v2_lift_again: '{who} took {you} up thirty floors in {yr}, and held {your} elbow at nineteen.',
    v2_lift_nothing: '{you} sent {who} a parcel in {yr}, and wasn\'t surprised.',
    v2_lift_letters: '{who} has written to {you} every year since {yr}, under a name out of a hat.',
    v2_lift_told2: '{who} came to {your} door in {yr}, and turned out to be two people.',
    v2_lift_ten: '{you} gave {who} a biscuit tin in {yr}, with {who} in it.',
    v2_lift_shoes: '{who} gave {you} a candle in {yr}. {you} wasn\'t nervous.',
  },
  after: (s) => ({
    stairs: 'On the night that the lights went out, {you} was stuck in a lift, and sang a frightened man up thirty-one floors in the dark.', nobody: '{you} spent thirteen hours in a lift with the man who was looking for {you.him}, and he never found out.',
    morning: '{you} spent thirteen hours in a lift with the man who was looking for {you.him}, and got out knowing more than he did.', told: '{you} was stuck in a lift for thirteen hours with a man who\'d been looking for {you.him}, and in the end {you.he} told him.',
    since: '{you} lied to a man in a lift for most of a night, and he\'d known the whole time.', ash: '{you} was in a lift on the night that the lights went out, and kept warm by burning a book.', name: '{you} was in a lift on the night that the lights went out, and gave a name that nobody believed.',
    hatch: '{you} climbed out of a lift on the night that the lights went out, and forgot to mention it to anybody.',
  } as Record<string, string>)[String(s.x.lift)],
});
