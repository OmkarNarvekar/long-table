// Eight at one table. They're all fetched on one morning, him in his socks, and for ten months they sit in a row (vigils/data/eight.ts). One of
// them is making a deal. Afterwards there's whoever went inside, the one that he was wrong about, a Sunday at the lake, and, years later, a
// carpet shop in a flat town. How thick the case is comes from how he has really lived.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Name, Owes } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { dateOf, dayOf } from '../../../calendar';
import { Later, NotePart, SumPart } from '../../../directors/parts';
import { witnessProtection } from '../../../law';
import { die } from '../../../life';
import { era, free, isAlive, me } from '../../kit';
import { EIGHT_CAST, TENMONTHS } from '../../vigils/data/eight';
import { Opens } from '../../vigils/kit';
import { arrival, kinFeel } from '../cast';
import { SEATS, sits, thinCase } from '../eightfacts';
import { Deed, runOf, Story, Then } from '../kit';

/** The trial's in September, whenever that is: ten months from there there's snow in the window, and then flies. */
const september = (s: Stage) => { const r = runOf(s.w, s.x.run); if (!r) return; const { y } = dateOf(s.w.day), d = dayOf(y, 8, 8); r.next = 'trial'; r.day = d < s.w.day + 21 ? dayOf(y + 1, 8, 8) : d; };
const ended = (...how: string[]) => (s: Stage) => how.includes(String(s.x.eight));
const testified = (s: Stage) => ['cake', 'home', 'guilty', 'wrong', 'gone', 'out', 'alone'].includes(String(s.x.eight));
/** He has gone, with two marshals and a suitcase, if he's still there to go. */
const goes = (s: Stage) => { const p = s.p('rat'); if (testified(s) && p && isAlive(p) && free(s.w, p)) witnessProtection(s.c, p); };

export const EIGHT = new Story('v2_eight', {
  name: 'Eight at one table', about: 'Eight defendants, ten months, and one of them is making a deal.',
  years: [1983, 1997], rests: 99, weight: 1.2, first: 'socks', needs: ['in the life'],
  cast: { ...EIGHT_CAST },
  later: { thin: new NotePart(({ w }) => (thinCase(w) ? 'yes' : 'no')), rat: new Later(), double: new Later(), accused: new Later(), told: new Later(), mid: new Later(), hurt: new Later(), spared: new Later(), artist: new Later(), new: new Later(), fare: new SumPart(({ w }) => era(w, 60)) },
  doors: {
    after: (s) => (ended('named')(s) ? 'lake' : s.x.hurt !== undefined || ended('wrong')(s) ? 'letter' : ended('safe')(s) ? 'floor' : ended('eight')(s) ? 'scarf' : ended('deal')(s) ? 'shop' : ended('alone')(s) ? 'bench' : 'scarf'),
    years: (s) => (testified(s) || ended('safe', 'gone')(s) ? 'carpets' : ''),
  },
  deeds: {
    gone: goes,
    sunday: (s) => { const p = s.p('rat'), who = s.p('mid'); if (p && isAlive(p) && !p.away && p.id !== me(s.w).id) { die(s.c, p, 'murder', who && who.id !== p.id ? who.id : undefined, { place: 'on the lake', reason: 'He had been talking.' }); kinFeel(s.w, p, me(s.w), 'wound', 'v2_eight_sunday', 16); } },
  },
  chapters: {
    socks: {
      stamp: 'SIX IN THE MORNING', art: 'door', mood: 'plain', size: 1.2, meets: ['thin'], title: 'In your socks',
      brings: (c, x) => ({ counsel: x.counsel ?? arrival(c, { role: 'lawyer', ages: [38, 62] }), chief: x.chief ?? arrival(c, { role: 'prosecutor', ages: [34, 50] }) }),
      words: `They ring the bell. There are six of them on the step, and one is wiping his feet. It's the Enterprise Act, he says, and would you like to put some shoes on, and then somebody behind him says there isn't time.\n\nSo you go in your socks. There's a room with no windows on the fourth floor, with a bench round it, and there are seven people on the bench. {s1.first} is in pyjamas, with an overcoat. {s2.first} has soap in one ear. {s3.first} has come fully dressed, in a tie, and wants everybody to know that it's only because of the dog. You've known them all for years, and it's the first time since somebody's wedding that you've all been in one room.\n\n"Anybody bring anything to eat?" says {s4.first}.`,
      answers: {
        sit: { say: `Sit down between {s1} and {s2}.`, hint: `There's a gap on the bench, just your width.`, does: [new Bond('s1', 'v2_eight_bench', 6), new Bond('s2', 'v2_eight_bench', 6), new Then('lawyer', [2, 5])], ends: `They move up. Nobody says anything about your socks until it's nearly noon, and then all of them do.` },
        shoes: { say: `Go back in, and get your shoes.`, hint: `There are six of them, and it's ten past six.`, does: [new Name('menace', 2), new Heat(2), new Then('lawyer', [2, 5])], ends: `It takes them by surprise. You do up both laces, sitting on the stairs, with a double knot, while six people stand on the mat and look at the wallpaper. You're the only one of the eight in shoes, and you'll hear about it for ten months.` },
        who: { say: `Count them.`, hint: `It's a strange eight. Somebody has been choosing.`, does: [new Then('lawyer', [2, 5])], ends: `Eight. There are people that you'd have put on that bench before {s5.first}, and people that you'd never have put on it at all. {s5.first} is counting as well. You both get to the end at the same time.` },
      },
    },
    lawyer: {
      stamp: 'THE LAWYER\'S OFFICE', art: 'table', mood: 'tense', size: 1, meets: ['thin'], title: 'By yourself, or with the rest of them',
      words: [
        [(s) => s.x.thin === 'yes', `"They've hardly got anything on you," says {counsel.name}. "You're in there to make up the number. I could have you tried by yourself. You'd be home by the spring."\n\nThe other seven are in the next room, with the door open. It has gone quiet in there. With you at the table, a jury would look along the row, and wonder. Without you there'd only be the seven of them to look at. They all know that. Nobody says it.\n\n{s1.name} comes in with a cup of coffee, and puts it down by your hand. It has one sugar in it. "I was making some," says {s1.first}, and goes out again.`],
        `"I won't tell you that it's good," says {counsel.name}. {counsel.He} has your page of the indictment in front of {counsel.him}, and it's nine pages. "I've added it up. It's thirty years."\n\nThe other seven are in the next room, with the door open, and it has gone quiet in there. They've each got a page of their own. Yours is the longest. They can all do sums, and they know what somebody who's looking at thirty years might be worth to the government, and what he'd be worth to them.\n\n{s1.name} comes in with a cup of coffee, and puts it down by your hand, and stands there. "Sugar?" says {s1.first}.`,
      ],
      answers: {
        stay: { say: `"We'll all sit together."`, hint: `Ten weeks, they say. It could go on longer than that.`, does: [new Esteem('s1', 'v2_eight_stayed', 14), new Name('honour', 3), september], ends: `You say it loudly enough. In the next room everybody begins to talk at once, about a boxer. {counsel} writes something down, and underlines it, and looks sorry for you.` },
        wait: { say: `"Ask me again when it's snowing."`, hint: `The offer will be there. It'll cost more every month, and not only money.`, does: [september], ends: `"It'll be dearer," says {counsel}. You drink the coffee. It's the best cup of coffee that you've ever had in that office, and you've had a good many.` },
        list: { say: `"Who else has a page like mine?"`, hint: `{counsel.He} isn't allowed to say. {counsel.He} might look at a door.`, does: [september], ends: `{counsel} doesn't answer. {counsel.He} gets up, and shuts the door on the seven of them, and sits down again. "I'd watch what I said at lunch," {counsel.he} says.` },
      },
    },
    trial: {
      dated: false, stamp: 'COURTROOM NINE', art: 'court', mood: 'plain', size: 1.4, title: 'The defence table',
      // somebody has died since, or gone away, and there's a chair with a name on it
      brings: (c, x) => { const now: Record<string, number> = {}; for (const k of SEATS) { const p = c.w.people[Number(x[k])]; if (free(c.w, p) && p.outfitId === me(c.w).outfitId) continue; const so = { ...x, ...now, [k]: 0 }, q = Object.values(c.w.people).find((o) => free(c.w, o) && sits(o, c, so)); if (q) { now[k] = q.id; now.new = q.id; } } return now; },
      words: [['new', `They've had to put {new.name} in, because the indictment says eight, and one of the eight couldn't come. The government doesn't mind which eight it is, as long as it adds up.\n\nThere's a flag, and a calendar, and a clock that has stopped. There are twelve people in a box, and one of them has brought her knitting. Your name's on a chair, on a piece of card. Somebody has already put a cup of coffee in front of it.`], `There's a flag, and a calendar, and a clock that has stopped. There are twelve people in a box, and one of them has brought her knitting. There are three tables pushed together, with a cloth over them, and eight chairs, and each has a name on it on a piece of card. They've spelled three of them wrong.\n\nSomebody has already put a cup of coffee in front of yours.`],
      answers: { sit: { say: `Sit down.`, hint: `They'll be bringing the lunch at noon.`, does: [new Opens(TENMONTHS), new Then('after', [4, 9]), new Deed('gone', 2)] } },
    },
    lake: {
      dated: false, stamp: 'THE LAKE', art: 'piers', mood: 'dark', size: 1.2, broken: 'scarf', title: 'What should I bring?',
      words: `{rat} has brought a pie. {rat.He} has it on {rat.his} knees all the way out there, in a cloth, because there's a bend in the road, and {rat.he} says that it's cherry. There are two cars. You're in the second one.\n\n{mid.name} has the boat ready. It only holds three. "You coming?" says {mid} to you, over the top of the car, and holds out a hand to help {rat} down the bank. {rat} gives you the pie to hold.`,
      with: ['rat', 'mid'],
      answers: {
        hold: { say: `Hold the pie.`, hint: `The boat only holds three.`, does: [new Deed('sunday', 0), new Dread('mid', 'v2_eight_pie', 4), new Then('coat', [6, 12])], ends: `It's still warm. You stand on the bank with it. They go out a long way, and you can hear {rat} telling them something, and then somebody laughing at it, and it carries, over water. When the boat comes back there are two in it.` },
        turn: { say: `"Leave it. He's coming home with me."`, if: (s) => s.p('rat')?.sex === 'm', hint: `Six of them have waited all year. They might not wait for you.`, goes: [{ odds: (s) => (me(s.w).id === undefined ? 0 : 0.45), does: [new Owes('rat', 'v2_eight_bank', 45), new Name('menace', 4), new Then('years', [20, 40])], ends: `Nobody moves. Then {mid} lets go of the hand, and wipes his own on his trousers. {rat} rides home in front with you, with the pie, and says nothing for twenty miles, and then asks you if you'd like it.` }, { does: [new Deed('sunday', 0), new Then('coat', [6, 12])], ends: `"You're the one who told us," says {mid}, quite gently. {rat} looks at you, and at the pie. Then {rat.he} gets into the boat by himself, without being helped.` }] },
        home: { say: `Say that you've left something on the stove.`, hint: `You'd be in the car, with the radio on. It'd be a Sunday.`, does: [new Deed('sunday', 0), new Name('honour', -4), new Then('coat', [6, 12])], ends: `You're eleven miles down the road before you see that you've still got the pie.` },
      },
    },
    coat: {
      dated: false, stamp: 'A HALLWAY', art: 'door', mood: 'plain', title: 'It was in the coat',
      words: `They've sent you {rat}'s overcoat, because somebody at the house said that you were such friends. It's a good coat. It's too small for you.\n\nThere's a leaflet in the inside pocket, folded in four. OWN YOUR OWN CARPET STORE, it says, over a picture of a street with nothing on it but sky. All down the side {rat.he} has done sums in pencil: so much a yard, so much for the ends of rolls, so much for rent. {rat.He} has got it wrong, and crossed it out, and got it right. At the bottom, {rat.he} has written eight names in a column, and what size hall each of you has got.`,
      answers: { keep: { say: `Put it back in the pocket.`, hint: `Somebody could use the coat.`, does: [new Name('honour', 1)], ends: `You give the coat to the caterer's boy. He comes back the next day with the leaflet. He thought that it might be something you'd want.` }, look: { say: `See what {rat.he} had put for yours.`, hint: `You've never measured it.`, does: [new Bond('s1', 'v2_eight_bench', 3)], ends: `Nine by four. You get down on the floor with a tape, that night, with the light on. It's nine by four, with a piece out of it for the radiator, and {rat.he} had put that in as well.` } },
    },
    letter: {
      dated: false, stamp: 'BY HAND', art: 'envelope', mood: 'warm', title: 'It wasn\'t', broken: 'scarf', with: ['accused'],
      words: `{accused.name} hasn't said a word to anybody about it. You'd have heard. {accused.He} still sends a card at the holidays, with everybody's name on it, and yours spelled right.\n\nToday there's an envelope under your door, and it isn't a holiday. It's done in capitals, very square, and some of them have been gone over twice. YOU ASKED ME IF IT WAS ME, it says. I HAVE BEEN THINKING WHAT I SHOULD OF SAID. I SHOULD OF SAID WHY, ARE YOU LONELY.\n\nThere's a ham sandwich in with it, in wax paper.`,
      answers: {
        go: { say: `Go round there, and eat it at {accused.his} table.`, hint: `You'd have to knock.`, does: [new Bond('accused', 'v2_eight_table', 22), new Then('years', [30, 60])], ends: `{accused.He} opens the door in a vest. {accused.He} looks at the sandwich. "I made that this morning," {accused.he} says. "It'll be dry." {accused.He} takes the pickle off it, and holds the door open with {accused.his} foot.` },
        write: { say: `Write back.`, hint: `It'd have to be longer than that.`, does: [new Esteem('accused', 'v2_eight_wrote', 10), new Then('years', [30, 60])], ends: `It takes you four evenings, and it's two lines. You hear that it's on the wall over there, in a frame, next to somebody's first communion.` },
        leave: { say: `Put it away with the others.`, hint: `There aren't any others.`, does: [new Then('years', [30, 60])], ends: `You eat the sandwich over the sink. It isn't ham.` },
      },
    },
    floor: {
      dated: false, stamp: 'AFTER DARK', art: 'telephone', mood: 'tense', title: 'Nobody else to ring', with: ['rat'], broken: 'scarf',
      words: `It's {rat}. {rat.He} is in a box, with the traffic going by. The government won't speak to {rat.him}. Two marshals came for the suit.\n\n"I'm at the end of your road," {rat.he} says. "I didn't like to come up. I keep thinking they're all being nice to me. Were they always as nice as that?" You can hear {rat.him} putting in another coin. "{mid} sent me a cushion," {rat.he} says.`,
      answers: {
        out: { say: `Give {rat.him} the fare, and a name to use.`, cost: 'fare', booked: 'a ticket, one way, to somewhere flat', hint: `{rat.He}'d be gone in the morning. Somebody would ask you where.`, does: [new Owes('rat', 'v2_eight_fare', 30), (s) => { const p = s.p('rat'); if (p && isAlive(p)) witnessProtection(s.c, p); }, new Then('years', [30, 60])], ends: `{rat.He} counts it, and gives you back what's over. "What'll I do there?" {rat.he} says. You say that everybody's got a floor.` },
        cushion: { say: `"Come up. I'll ring {mid}."`, hint: `You'd have to say that it was you, and go on saying it.`, does: [new Owes('rat', 'v2_eight_ham', 20), new Esteem('mid', 'v2_eight_stayed', 6)], ends: `{mid} says that it was only a cushion. {mid.He} says that {mid.he}'d bought two. {rat} sits in your kitchen until it gets light, eating toast, and hears you say it four times.` },
        nothing: { say: `"They were always as nice as that."`, hint: `You'd be the last one that {rat.he} asked.`, does: [new Deed('sunday', 6), new Then('coat', [10, 16])], ends: `"That's what I thought," says {rat}. {rat.He} sounds a good deal better. You can hear that {rat.he}'s smiling. "All right," {rat.he} says. "Then I'll go on Sunday."` },
      },
    },
    scarf: {
      dated: false, stamp: 'BY POST', art: 'envelope', mood: 'light', title: 'Number six', meets: ['juror'],
      words: `It's a parcel, tied with what's left of the red. She has put her name on it, now that she's allowed to: {juror.name}.\n\nIt's a scarf, and it's nine feet long. "I did a row for every day," she has written. "Grey when I believed them and red when I believed you. You may have to turn it sideways." It's grey for a yard. Then there's a red bit, and you know what that is, and who was sitting next to you. One row, near the end, is a green that isn't anywhere else in it.\n\n"I ran out," she has put, "but it turned out to be right."`,
      answers: {
        wear: { say: `Wear it.`, hint: `It goes round three times.`, does: [new Esteem('juror', 'v2_eight_scarf', 12), new Then('years', [60, 90])], ends: `The first person that you meet in it is {s3.name}, who looks at it for some time, and puts a finger on a place in the middle. "That's when I had the cold," says {s3.first}.` },
        cut: { say: `Cut it into eight.`, hint: `There'd be a bit over a foot each.`, does: [new Bond('s1', 'v2_eight_bench', 8), new Bond('s4', 'v2_eight_bench', 8), new Then('years', [60, 90])], ends: `You take the green bit for yourself. There's one piece left over, at the end, and you don't put it anywhere in particular, and it's still on the hall table in the spring.` },
      },
    },
    bench: {
      dated: false, stamp: 'THE BACK ROW', art: 'court', mood: 'plain', title: 'They still bring sixteen', meets: ['mid'],
      words: `You go back once, to look. You sit in the public seats, at the back, between a man with a flask and somebody's aunt. There are seven of them at the table, and a chair. There's a sandwich in front of the chair, in its paper.\n\nThey look smaller from here. Twelve people are looking at them, and there's nobody else in the row to look at. At noon {s1.name} pours eight cups of coffee, and gets to the last one, and goes on pouring.`,
      answers: { stay: { say: `Stay until they've seen you.`, hint: `It could take all day.`, does: [new Esteem('s1', 'v2_eight_back', 6), new Then('years', [30, 60])], ends: `{s1.first} sees you at ten to four. {s1.He} doesn't wave. {s1.He} holds up the cup, to ask if you want it.` }, go: { say: `Go, before the lights come up.`, does: [new Then('years', [30, 60])], ends: `The one with the flask moves his knees for you. "They all did it, you know," he says. "You can tell."` } },
    },
    shop: {
      dated: false, stamp: 'A MARSHAL\'S CAR', art: 'car', mood: 'plain', title: 'There\'s a carpet shop',
      words: `"There's a shop goes with it," says the marshal. "Carpets." He passes the leaflet back to you, over the seat. It has a street on the front, and a great deal of sky. "It's flat," he says, "but people are very friendly. You'd have a new name. You could pick it, off a list."\n\nYou're parked across from your own front door. Somebody has been by, and left something on the step. It's a cushion.`,
      answers: {
        stay: { say: `Get out, and pick up the cushion.`, hint: `You'd be the only one in New Harrow who sold them and stayed.`, does: [new Name('menace', 6), new Name('honour', -4), new Dread('s1', 'v2_eight_stayedon', 12)], ends: `It's a good one, with feathers in it. You put it on the chair by the window, where it can be seen from the street, and you sit on it every evening, with the lamp on.` },
        list: { say: `Ask to see the list.`, hint: `You could always look.`, does: [new Heat(-10), new Name('honour', -4)], ends: `They're all the sort of name that you'd never remember. You read it to the end. Then you give it back, and get out of the car, and stand on the step for a while with your key in your hand.` },
      },
    },
    carpets: {
      dated: false, stamp: 'NINE HUNDRED MILES WEST', art: 'street', mood: 'warm', size: 1.2, title: 'Everybody\'s got a floor',
      words: `The car wants a part, and it won't be here until four. There's one street, and it's flat all the way to the sky. There's a bank, a diner and a carpet shop, and it's the carpet shop that has a chair in it.\n\nHe's on his knees with his back to you, cutting, and he does it well. There's a name on his shirt, and it isn't his. He turns round, and gets up, and he's got old, and thin, and brown. He wipes his hands. He looks at you, and then at the street behind you, to see who else has come.\n\n"Can I help you?" he says.`,
      answers: {
        hall: { say: `"I need something for a hall."`, hint: `You haven't got the measurements with you.`, does: [new Name('honour', 3)], ends: `"Nine by four," he says. He hasn't written anything down. "With a piece out, for the radiator."\n\nIt comes in a month, in brown paper, and there's no bill with it. It fits to the inch. Under one corner, where nobody would ever look, somebody has marked it in pencil: ONE HAM.` },
        name: { say: `Say his name. The old one.`, hint: `Nobody will have said it to him for years.`, does: [new Name('cunning', 1)], ends: `He sits down on a roll of something green. He asks you to say it again. Then he gets up, and turns the sign round on the door, and makes you a cup of coffee, and he remembers about the sugar.` },
        look: { say: `"Just looking."`, hint: `He'd know. He'd know for the rest of his life that you knew where he was.`, does: [new Name('menace', 5)], ends: `You look at every carpet in the shop. It takes three quarters of an hour, and he stands there. At the door you tell him it's a nice town. When you go by at four, with the car mended, there's a sign up, and the chair's gone from the window.` },
      },
    },
  },
  memories: {
    v2_eight_bench: '{who} and {you} were fetched on the same morning in {yr}, and sat on the same bench.', v2_eight_stayed: '{who} could have been tried apart from {you} in {yr}, and stayed.', v2_eight_sunday: 'They say that it was {who} who gave them the name, in {yr}.', v2_eight_pie: '{who} stood on the bank and held a pie for {you}, in {yr}.',
    v2_eight_bank: '{who} wouldn\'t let {you} get into a boat, in {yr}.', v2_eight_table: '{who} came round in {yr}, and ate a dry sandwich at {your} table.', v2_eight_wrote: '{who} wrote {you} two lines in {yr}, and {you} had them framed.', v2_eight_fare: '{who} paid {your} fare out of New Harrow in {yr}.',
    v2_eight_scarf: '{you} knitted {who} a scarf, in {yr}, with every day of a trial in it.', v2_eight_back: '{who} came and sat at the back, in {yr}, and {you} held up a cup.', v2_eight_stayedon: '{who} sold them all in {yr}, and never even moved house.',
  },
  after: (s, _ending) => (s.x.eight === undefined ? undefined : ended('alone')(s) ? 'When eight of them were tried together, {you} was tried alone, and home before the end of the month.' : ended('deal')(s) ? undefined : 'There were eight of them at one table for ten months, and {you} knew by the spring what number six was knitting.'),
  arranges: (c) => { if (c.rng.chance(0.5)) me(c.w).heat = 70; },
});
