// Eight at one table. They're all fetched on one morning, him in his socks or not, and for ten months they sit in a row (vigils/data/eight.ts).
// One of them is making a deal. Afterwards there's a scarf, the one that he was wrong about, a Sunday at the lake, or an evening across the
// road, and, years later, a carpet shop in a flat town. How thick the case is comes from how he has really lived.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Name, Owes } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { dateOf, dayOf } from '../../../calendar';
import { Later, NotePart, SumPart } from '../../../directors/parts';
import { witnessProtection } from '../../../law';
import { die } from '../../../life';
import { jail } from '../../../prison';
import { feel } from '../../../world';
import { era, free, has, isAlive, me } from '../../kit';
import { EIGHT_CAST, TENMONTHS } from '../../vigils/data/eight';
import { Opens } from '../../vigils/kit';
import { arrival, kinFeel } from '../cast';
import { SEATS, sits, thinCase } from '../eightfacts';
import { Deed, Marks, runOf, Story, Then } from '../kit';

/** The trial's in September, whenever that is: ten months from there there's snow in the window, and then flies. */
const september = (s: Stage) => { const r = runOf(s.w, s.x.run); if (!r) return; const { y } = dateOf(s.w.day), d = dayOf(y, 8, 8); r.next = 'trial'; r.day = d < s.w.day + 21 ? dayOf(y + 1, 8, 8) : d; };
const ended = (...how: string[]) => (s: Stage) => how.includes(String(s.x.eight));
/** Everybody at the table saw him get into the box, or heard who it was. By himself he'd only have heard it later, and there's a deed for that. */
const testified = (s: Stage) => ['cake', 'home', 'guilty', 'wrong', 'gone', 'out', 'plea'].includes(String(s.x.eight));
const here = (k: string) => (s: Stage) => { const p = s.p(k); return !!p && isAlive(p) && free(s.w, p); };
/** He has gone, with two marshals and a suitcase, if he's still there to go. */
const west = (s: Stage) => { const p = s.p('rat'); if (p && here('rat')(s) && p.id !== me(s.w).id) witnessProtection(s.c, p); };
/** Years afterwards, by a car that wants a part. */
const LATER: readonly [number, number] = [2400, 3000];
const YEARS = () => new Then('years', LATER);
/** What was said to the one that it wasn't, and it's said again in the letter. */
const SAID = `[eight:wrong? You told them that it was me|You asked me if it was me]`, LOUD = `[eight:wrong? YOU TOLD THEM IT WAS ME|YOU ASKED ME IF IT WAS ME], it says. I HAVE BEEN THINKING WHAT I SHOULD OF SAID. I SHOULD OF SAID WHY, ARE YOU LONELY.`;
const note = (how: string) => `{accused.name} hasn't said a word to anybody about it. You'd have heard. {accused.He} still sends a card at the holidays, with everybody's name on it, and yours spelled right.\n\nToday there's an envelope under your door, and it isn't a holiday. ${how}\n\nThere's a ham sandwich in with it, in wax paper.`;

const scarf = (last: string) => `It's a parcel, tied up in grey wool. She has put her name on it, now that she's allowed to: {juror.name}.\n\nIt's a scarf, and it's nine feet long. "I did a row for every day," she has written. "Grey when I believed them and red when I believed you. You may have to turn it sideways." It's grey for a yard. [reds:yes? Then there's a red bit, and you know what that is, and who was sitting next to you.|There's one thread of red in it, right at the beginning, and you've no idea what you'd done.]\n\n${last}`;

export const EIGHT = new Story('v2_eight', {
  name: 'Eight at one table', about: 'Eight defendants, ten months, and one of them is making a deal.',
  years: [1983, 1997], rests: 99, weight: 1.2, first: 'socks', needs: ['in the life'],
  cast: { ...EIGHT_CAST },
  later: { thin: new NotePart(({ w }) => (thinCase(w) ? 'yes' : 'no')), rat: new Later(), double: new Later(), accused: new Later(), told: new Later(), mid: new Later(), hurt: new Later(), spared: new Later(), artist: new Later(), new: new Later(), downN: new NotePart(() => 'nobody'), fare: new SumPart(({ w }) => era(w, 60)), rents: new SumPart(({ w }) => era(w, 900)) },
  doors: {
    after: (s) => (ended('named')(s) ? 'lake' : ended('safe')(s) ? 'floor' : ended('deal')(s) ? 'shop' : ended('alone')(s) ? 'bench' : s.x.hurt !== undefined || ended('wrong')(s) ? 'letter' : ended('guilty')(s) ? 'carpets' : 'scarf'),
    // she put it round his neck herself, if he was going in by the other door
    post: (s) => (ended('guilty')(s) ? 'carpets' : 'scarf'),
    years: (s) => (s.p('rat')?.cause === 'witsec' ? 'carpets' : ''),
  },
  deeds: {
    gone: (s) => { if (testified(s)) west(s); },
    west,
    // the other seven, by themselves
    verdict: (s) => { for (const id of String(s.x.down ?? '').split(',').filter(Boolean)) { const p = s.w.people[Number(id)]; if (free(s.w, p)) jail(s.c, p, s.rng.int(4, 9), 'the Enterprise Act'); } west(s); },
    sunday: (s) => { const p = s.p('rat'), who = s.p('mid'); if (p && isAlive(p) && !p.away && p.id !== me(s.w).id) { die(s.c, p, 'murder', who && who.id !== p.id ? who.id : undefined, { place: 'on the lake', reason: `${p.sex === 'f' ? 'She' : 'He'} had been talking.` }); kinFeel(s.w, p, me(s.w), 'wound', 'v2_eight_sunday', 16); } },
  },
  chapters: {
    socks: {
      stamp: 'SIX IN THE MORNING', art: 'door', mood: 'plain', size: 1.2, meets: ['thin'], title: 'There isn\'t time',
      brings: (c, x) => ({ counsel: x.counsel ?? arrival(c, { role: 'lawyer', ages: [38, 62] }), chief: x.chief ?? arrival(c, { role: 'prosecutor', ages: [34, 50] }) }),
      words: `They ring the bell. There are six of them on the step, and one is wiping his feet. It's the Enterprise Act, he says, and would you like to put some shoes on, and then somebody behind him says there isn't time.\n\nThere's a van at the kerb, with the back open, and seven people in it, on two benches. {s1.first} is in pyjamas, with an overcoat. {s2.first} has soap in one ear. {s3.first} has come fully dressed, in a tie, and wants everybody to know that it's only because of the dog. You've known them all for years, and you've never seen one of them before breakfast.\n\n"Anybody bring anything to eat?" says {s4.first}.`,
      answers: {
        sit: { say: `Go in your socks, and get in between {s1} and {s2}.`, hint: `There's a gap on the bench, just your width.`, does: [new Marks('how', 'sit'), new Bond('s1', 'v2_eight_bench', 6), new Bond('s2', 'v2_eight_bench', 6), new Then('lawyer', [2, 5])], ends: `They move up. Nobody says anything about your socks until it's nearly noon, and then all of them do.` },
        shoes: { say: `Go back in, and get your shoes.`, hint: `There are six of them, and it's ten past six.`, does: [new Marks('how', 'shoes'), new Name('menace', 2), new Heat(2), new Then('lawyer', [2, 5])], ends: `It takes them by surprise. You do up both laces, sitting on the stairs, with a double knot, while six people stand on your mat and look at the wallpaper. Most of the other seven are in socks, or worse, and you'll hear about it for ten months.` },
        who: { say: `Stand there, and count them.`, hint: `It's a strange eight. Somebody has been choosing.`, does: [new Marks('how', 'count'), new Then('lawyer', [2, 5])], ends: `Eight, with you. There are people that you'd have put in that van before {s5.first}, and people that you'd never have put in it at all. {s5.first} is counting as well. You both get to the end at the same time.` },
      },
    },
    lawyer: {
      stamp: 'THE LAWYER\'S OFFICE', art: 'table', mood: 'tense', size: 1, meets: ['thin'], title: 'By yourself, or with the rest of them',
      words: [
        [(s) => s.x.thin === 'yes', `"They've hardly got anything on you," says {counsel.name}. "You're in there to make up the number. I could have you tried by yourself. You'd be home by the spring."\n\nThe other seven are in the next room, with the door open. [how:shoes? They were telling somebody about your shoes, and they've stopped.|It has gone quiet in there.] With you at the table, a jury would look along the row, and wonder. Without you there'd only be the seven of them to look at. They all know that. Nobody says it.\n\n{s1.name} comes in with a cup of coffee, and puts it down by your hand. It has one sugar in it. "I was making some," says {s1.first}, and goes out again.`],
        `"I won't tell you that it's good," says {counsel.name}. The indictment's on the desk, and nine pages of it are about you. "I've added it up. It's thirty years."\n\nThe other seven are in the next room, with the door open. [how:shoes? They were telling somebody about your shoes, and they've stopped.|It has gone quiet in there.] They've all got pages of their own, and yours are the most. They can do sums. They know what thirty years would buy from the government, if somebody wanted to sell it something.\n\n{s1.name} comes in with a cup of coffee, and puts it down by your hand, and stands there. "Sugar?" says {s1.first}.`,
      ],
      answers: {
        stay: { say: `"We'll all sit together."`, hint: `Ten weeks, they say. It could go on longer than that.`, does: [new Esteem('s1', 'v2_eight_stayed', 14), new Name('honour', 3), new Marks('stayed', 'yes'), september], ends: `You say it loudly enough. In the next room everybody begins to talk at once, about a boxer. {counsel} writes something down, and underlines it, and looks sorry for you. It'll be September.` },
        self: { say: `"Then ask the judge. I'd sooner be at home."`, if: (s) => s.x.thin === 'yes', hint: `The door's open. They'd have ten weeks to be polite to you in.`, does: [new Marks('sought', 'yes'), september], ends: `"It'll be the winter before we hear," says {counsel}. "You'll have to sit in there with them until it comes, from September." {counsel.He} gets up, and shuts the door. Nobody comes back for the cup.` },
        wait: { say: `"Ask me again when it's snowing."`, if: (s) => s.x.thin === 'yes', hint: `The offer will be there. It'll cost more every month, and not only money.`, does: [september], ends: `"It'll be dearer," says {counsel}. "It starts in September." You drink the coffee. It's the best cup of coffee that you've ever had in that office, and you've had a good many.` },
        price: { say: `"What would they want, for less?"`, if: (s) => s.x.thin !== 'yes', hint: `{s1} is still standing there, with the spoon.`, does: [new Marks('priced', 'yes'), september], ends: `"A name," says {counsel}. "They always want a name. You'd have until September." {s1.first} puts in one sugar, and stirs it for a good deal longer than it needs, and takes the spoon back to the others. You can hear {s1.him} telling them, and then you can hear them not talking about it.` },
        list: { say: `"Is one of them talking to the government?"`, hint: `{counsel.He} isn't allowed to say. {counsel.He} might look at a door.`, does: [new Marks('warned', 'yes'), september], ends: `{counsel} doesn't answer. {counsel.He} gets up, and shuts the door on the seven of them, and sits down again. "It starts in September," {counsel.he} says. "I'd watch what I said at lunch."` },
      },
    },
    trial: {
      dated: false, stamp: 'COURTROOM NINE', art: 'court', mood: 'plain', size: 1.4, title: 'The defence table',
      // somebody has died since, or gone away, and there's a chair with a name on it
      brings: (c, x) => { const now: Record<string, number> = {}; for (const k of SEATS) { const p = c.w.people[Number(x[k])]; if (free(c.w, p) && p.outfitId === me(c.w).outfitId) continue; const so = { ...x, ...now, [k]: 0 }, q = Object.values(c.w.people).find((o) => free(c.w, o) && sits(o, c, so)); if (q) { now[k] = q.id; now.new = q.id; } } return now; },
      words: [['new', `They've had to put {new.name} in, because the indictment says eight, and one of the eight couldn't come. The government doesn't mind which eight it is, as long as it adds up.\n\nThere isn't a table in the building that's long enough, so they've put three together, and thrown a cloth over the joins. The indictment came in on a trolley. The judge says that it'll take ten weeks. In the jury, number six gets out some grey wool, and casts on. The clock over the door says twenty to four, and it's five past nine in the morning.\n\nThere are eight chairs, with a name on each, on a piece of card. Somebody has already put a cup of coffee in front of yours.`], `There isn't a table in the building that's long enough, so they've put three together, and thrown a cloth over the joins. There are eight chairs behind it, with a name on each, on a piece of card, and they've spelled three of them wrong. Somebody has already put a cup of coffee in front of yours.\n\nThe indictment came in on a trolley. The judge says that it'll take ten weeks. In the jury, number six gets out some grey wool, and casts on. The clock over the door says twenty to four, and it's five past nine in the morning.`],
      answers: {
        jury: { say: `Sit down, and look at number six.`, hint: `She's the only one of the twelve who has brought something to do.`, does: [new Opens(TENMONTHS, () => ({ look: 'six' })), new Then('after', [4, 9]), new Deed('gone', 2)], ends: `She counts under her breath, and looks along the eight of you as if you were a row that she'd have to undo. Then she sees you looking, and holds it up against you, for the length.` },
        chief: { say: `Sit down, and look at the government.`, hint: `There are four of them, and a lot of boxes.`, does: [new Opens(TENMONTHS, () => ({ look: 'chief' })), new Then('after', [4, 9]), new Deed('gone', 2)], ends: `{chief.name} is the one in front, with one suit, and an apple. There are two who write, and a young one who carries the boxes. {chief} lines {chief.his} papers up with the edge of the table, and asks {chief.his} first question, and gets just what {chief.he} wanted.` },
        row: { say: `Sit down, and look along your own.`, hint: `You've known all of them for years. You've never had to look at them for ten weeks.`, does: [new Opens(TENMONTHS, () => ({ look: 'row' })), new Then('after', [4, 9]), new Deed('gone', 2)], ends: `Seven faces, all in a line, looking at the flag. Nobody has told them to. They look like people having their photograph taken by somebody they don't like.` },
      },
    },
    lake: {
      dated: false, stamp: 'THE LAKE', art: 'piers', mood: 'dark', size: 1.2, broken: 'scarf', title: 'What should I bring?',
      words: `{rat} has brought a pie. {rat.He} has it on {rat.his} knees all the way out there, in a cloth, because there's a bend in the road, and {rat.he} says that it's cherry. There are two cars. You're in the second one.\n\n{mid.name} has the boat ready. It only holds three. "You coming?" says {mid} to you, over the top of the car, and holds out a hand to help {rat} down the bank. {rat} gives you the pie to hold.`,
      with: ['rat', 'mid'],
      answers: {
        hold: { say: `Hold the pie.`, hint: `The boat only holds three.`, does: [new Deed('sunday', 0), new Dread('mid', 'v2_eight_pie', 4), new Then('coat', [6, 12])], ends: `It's still warm. You stand on the bank with it. They go out a long way, and you can hear {rat} telling them something, and then somebody laughing at it, and it carries, over water. When the boat comes back there are two in it.` },
        turn: { say: `"Leave it. {rat} is coming home with me."`, hint: `They've waited all year for this. It'd be up to {mid}, and what {mid.he} thinks of you.`, goes: [
          { odds: (s) => Math.max(0.2, Math.min(0.8, 0.4 + feel(s.w, Number(s.x.mid), me(s.w).id).affection * 0.008)), does: [new Owes('rat', 'v2_eight_bank', 45), new Name('menace', 4), new Deed('west', 1), YEARS()], ends: `Nobody moves. Then {mid} lets go of the hand, and wipes {mid.his} own down {mid.his} coat. {rat} rides home in front with you, with the pie, and says nothing for twenty miles, and then asks you if you'd like it.\n\nThere's a bus that goes west at ten. You stand there until it has turned the corner.` },
          { does: [new Deed('sunday', 0), new Then('coat', [6, 12])], ends: `"You're the one who told us," says {mid}, quite gently. {rat} looks at you, and at the pie. Then {rat.he} gets into the boat by {rat.self}, without being helped.` }] },
        home: { say: `Say that you've left something on the stove.`, hint: `You'd be in the car, with the radio on. It'd be a Sunday.`, does: [new Deed('sunday', 0), new Name('honour', -4), new Then('coat', [6, 12])], ends: `You're eleven miles down the road before you see that you've still got the pie.` },
      },
    },
    coat: {
      dated: false, stamp: 'A HALLWAY', art: 'door', mood: 'plain', title: 'It was in the coat',
      words: `They've sent you {rat}'s overcoat, because somebody at the house said that you were such friends. It's a good coat. You try it on, in the hall, and it's no good, and you take it off again.\n\nThere's a leaflet in the inside pocket, folded in four. OWN YOUR OWN CARPET STORE, it says, over a picture of a street with nothing on it but sky. All down the side {rat.he} has done sums in pencil: so much a yard, so much for the ends of rolls, so much for rent. {rat.He} has got it wrong, and crossed it out, and got it right. At the bottom, {rat.he} has written eight names in a column, and what size hall each of you has got.`,
      answers: { keep: { say: `Put it back in the pocket.`, hint: `Somebody could use the coat.`, does: [new Name('honour', 1)], ends: `You give the coat to the caterer's boy. He comes back the next day with the leaflet. He thought that it might be something you'd want.` }, look: { say: `See what {rat.he} had put for yours.`, hint: `You've never measured it.`, does: [new Bond('mid', 'v2_eight_bench', 3)], ends: `Nine by four. You get down on the floor with a tape, that night, with the light on. It's nine by four, with a piece out of it for the radiator, and {rat.he} had put that in as well.` } },
    },
    letter: {
      dated: false, stamp: 'BY HAND', art: 'envelope', mood: 'warm', title: 'It wasn\'t', broken: 'scarf', with: ['accused'],
      words: [
        // the one who has only just learned to
        [(s) => s.x.secret === 'reads' && s.x.accused === s.x.double, note(`It's done in capitals, very square, and some of them have been gone over twice. ${LOUD}`)],
        [(s) => s.x.secret === 'ill' && s.x.accused === s.x.double, note(`It's on the back of a card from the hospital, with all eleven of the dates crossed off. ${SAID}, it says. I've had a good deal of time lying down to think what I should have said. I should have said, why, are you lonely?`)],
        [(s) => { const p = s.p('accused'); return !!p && (has(p, 'bookish') || has(p, 'collegeman')); }, note(`It's a page of the indictment, with the back used. ${SAID}, it says, in pencil. I've been thinking what I should have said. I should have said, why, are you lonely?`)],
        note(`It's on the back of a page of the indictment, in capitals, by somebody who doesn't write many letters. ${LOUD}`),
      ],
      answers: {
        go: { say: `Go round there, and eat it at {accused.his} table.`, hint: `You'd have to knock.`, does: [new Bond('accused', 'v2_eight_table', 22), new Then('post', [30, 60])], ends: `{accused.He} opens the door in {accused.his} socks. {accused.He} looks at the sandwich. "I made that this morning," {accused.he} says. "It'll be dry." {accused.He} goes to find you some mustard, and leaves the door open.` },
        write: { say: `Write back.`, hint: `It'd have to be longer than that.`, does: [new Esteem('accused', 'v2_eight_wrote', 10), new Then('post', [30, 60])], ends: `It takes you four evenings, and it's two lines. You hear that it's on the wall over there, in a frame, next to a first communion.` },
        leave: { say: `Put it in a drawer.`, hint: `You'd have to think what to say. There's no hurry.`, does: [new Then('post', [30, 60])], ends: `It's the drawer with the string in it, so you see that envelope about once a week.` },
      },
    },
    floor: {
      dated: false, stamp: 'AFTER DARK', art: 'telephone', mood: 'tense', title: 'Nobody else to ring', with: ['rat'], broken: 'scarf',
      words: `It's {rat}, in a telephone box, with the traffic going by. The government won't speak to {rat.him}. Two marshals came for the suit.\n\n"I'm at the end of your road," {rat.he} says. "I didn't like to come up. I keep thinking they're all being nice to me. Were they always as nice as that?" You can hear {rat.him} putting in another coin. "{mid} sent me a cushion," {rat.he} says.`,
      answers: {
        out: { say: `Give {rat.him} the fare, and a name to use.`, cost: 'fare', booked: 'a ticket, one way, to somewhere flat', hint: `{rat.He}'d be gone in the morning. Somebody would ask you where.`, does: [new Owes('rat', 'v2_eight_fare', 30), new Deed('west', 0), new Then('scarf', [30, 60])], ends: `{rat.He} counts it, and gives you back what's over. "What'll I do there?" {rat.he} says. You say that everybody's got a floor.` },
        cushion: { say: `"Come up. I'll ring {mid}."`, hint: `You'd have to say that it was you who told them, and go on saying it.`, does: [new Owes('rat', 'v2_eight_ham', 20), new Esteem('mid', 'v2_eight_rang', 6), new Then('scarf', [30, 60])], ends: `{mid} says that it was only a cushion. {mid.He} says that {mid.he}'d bought two. {rat} sits in your kitchen until it gets light, eating toast, and hears you say it four times.` },
        nothing: { say: `"They were always as nice as that."`, hint: `You'd be the last one that {rat.he} asked.`, does: [new Deed('sunday', 6), new Then('coat', [10, 16])], ends: `"That's what I thought," says {rat}. {rat.He} sounds a good deal better. You can hear that {rat.he}'s smiling. "All right," {rat.he} says. "Then I'll go on Sunday."` },
      },
    },
    scarf: {
      dated: false, stamp: 'BY POST', art: 'envelope', mood: 'light', title: 'Number six', meets: ['juror'],
      words: [
        [(s) => s.x.eight === 'plea', scarf(`[mind:for? "They sent us home before we'd said," she has put. "You ought to have waited. I'd got the red out."|"They sent us home before we'd said," she has put. "It was going to be grey, all the way to the end. I'm glad that you didn't wait."]`)],
        scarf(`The last row of all is green. "That's for the day that we went out," she has put. "I'd run out of red."`),
      ],
      answers: {
        wear: { say: `Wear it.`, if: (s) => here('mid')(s), hint: `It goes round three times.`, does: [new Esteem('juror', 'v2_eight_scarf', 12), YEARS()], ends: `The first person that you meet in it is {mid.name}, who puts a finger on a place somewhere past the middle. "That's when I had the cold," says {mid.first}.` },
        cut: { say: `Cut it into eight.`, hint: `There'd be a bit over a foot each.`, does: [new Bond('mid', 'v2_eight_bench', 8), YEARS()], ends: [[(s) => here('rat')(s), `You take the last bit for yourself. When you next see {rat}, {rat.he} has {rat.his} on inside {rat.his} shirt, where the other thing used to be.`], `You take the last bit for yourself. There's one piece over, and you don't put it anywhere in particular, and it's still on the hall table in the spring.`] },
        keep: { say: `Put it on the back of your chair.`, hint: `You'd see it every evening.`, does: [YEARS()], ends: `Visitors ask who made it. You say, somebody that you never spoke to, and that you'd spent ten months with her.` },
      },
    },
    bench: {
      dated: false, stamp: 'THE BACK ROW', art: 'court', mood: 'plain', title: 'A chair that was yours', with: ['mid'], broken: 'carpets',
      words: `They tried you by yourself, in eleven days, and let you go. The other seven are still in there. You go back once, to look, and sit in the public seats, between a man with a flask and a woman eating an orange.\n\nThere are seven of them at the table, and a chair that was yours. They look smaller from here. Twelve people are looking at them, and there's nobody else in the row to look at. At noon there's a sandwich in front of the chair, in its paper. {mid.name} pours eight cups of coffee, and gets to the last one, and goes on pouring.`,
      answers: {
        stay: { say: `Stay until they've seen you.`, hint: `It could take all day.`, does: [new Esteem('mid', 'v2_eight_back', 6), new Deed('verdict', 100), new Then('without', [103, 110])], ends: `{mid.first} sees you at ten to four. {mid.He} doesn't wave. {mid.He} holds up the cup, to ask if you want it.` },
        go: { say: `Go, before they look round.`, hint: `You'd told yourself that you were only passing.`, does: [new Marks('slipped', 'yes'), new Deed('verdict', 100), new Then('without', [103, 110])], ends: `The one with the flask moves his knees for you. "They all did it, you know," he says. "You can tell."` },
      },
    },
    without: {
      dated: false, stamp: 'ACROSS THE ROAD', art: 'street', mood: 'dark', size: 1.1, title: 'They kept bringing it', with: ['mid'], broken: 'carpets',
      words: `It was on the radio at six. It's guilty, for {downN}. There were seven of them to look at, for ten months, and the jury had looked.\n\nWhen you go to pull the curtain {mid.name} is across the road, under the lamp, with something in wax paper. {mid.He} doesn't come over. So you go down, and cross, and {mid.he} holds it out.\n\n"It's yours," says {mid}. "They kept bringing it."`,
      answers: {
        eat: { say: `Eat it, there, in the road.`, hint: `It's Thursday's.`, does: [new Bond('mid', 'v2_eight_crusts', 14), YEARS()], ends: `{mid.He} watches you do it, crusts and all. "Was it nice, at home?" {mid.he} says. {mid.He} wants to know. You say that it was quiet.` },
        ask: { say: `"What did they say about me?"`, hint: `You'd sooner hear it from {mid.him}.`, does: [new Name('cunning', 1), YEARS()], ends: `"The jury sent a note out," says {mid}. "It said, where's the other one, and what did you all do to get rid of an honest person?" {mid.He} waits, to see if you'll laugh. "It was {rat}, by the way," {mid.he} says. "Since October. [slipped:yes? I saw you go, that day. I'd poured it.|You'd have known. You were always writing things down.]"` },
        rents: { say: `Ask what the families need.`, cost: 'rents', booked: 'the rent, for three houses', hint: `Three houses, and nobody in them who's earning.`, does: [(s) => { for (const id of String(s.x.down ?? '').split(',').filter(Boolean)) { s.x.fell = Number(id); new Owes('fell', 'v2_eight_rents', 16).run(s); } delete s.x.fell; }, new Name('honour', 4), YEARS()], ends: `{mid.He} tells you, to the dollar. {mid.He} has had it written down for a week, in case you asked.` },
      },
    },
    shop: {
      dated: false, stamp: 'A MARSHAL\'S CAR', art: 'car', mood: 'plain', title: 'There\'s a carpet shop',
      words: `"There's a shop goes with it," says the marshal. "Carpets." He passes the leaflet back to you, over the seat. It has a street on the front, and a great deal of sky. "It was meant for somebody else," he says. "It's flat, but people are very friendly. You'd have a new name. You could pick it, off a list."\n\nYou're parked across from your own front door. Somebody has been by, and left something on the step. It's a cushion.`,
      answers: {
        stay: { say: `Get out, and pick up the cushion.`, hint: `You'd be the first in New Harrow who had sold them and stayed.`, does: [new Name('menace', 6), new Name('honour', -4), new Dread('mid', 'v2_eight_stayedon', 12)], ends: `It's a good one, with feathers in it. You put it on the chair by the window, where it can be seen from the street, and you sit on it every evening, with the lamp on.` },
        list: { say: `Ask to see the list.`, hint: `You could always look.`, does: [new Heat(-10), new Name('honour', -4)], ends: `They're all the sort of name that you'd never remember. You read it to the end. Then you give it back, and get out of the car, and stand on the step for a while with your key in your hand.` },
      },
    },
    carpets: {
      dated: false, stamp: 'NINE HUNDRED MILES WEST', art: 'street', mood: 'warm', size: 1.2, title: 'Everybody\'s got a floor',
      words: `The car wants a part, and it won't be here until four. There's one street, and it's flat all the way to the sky. There's a bank, a diner and a carpet shop, and it's the carpet shop that has a chair in the window.\n\n{rat.He}'s on {rat.his} knees, with {rat.his} back to you, cutting, and {rat.he} does it well. There's a name sewn on the shirt, and it's the wrong one. "Which room?" {rat.he} says. Then {rat.he} turns round, and gets up. {rat.He}'s got old, and thin, and brown. {rat.He} looks at you, and then at the street behind you, to see who else has come.`,
      answers: {
        hall: { say: `"It's for a hall."`, hint: `You haven't got the measurements with you.`, does: [new Name('honour', 3)], ends: `"Nine by four," {rat.he} says. {rat.He} hasn't written anything down. "With a piece out, for the radiator."\n\nIt comes in a month, in brown paper, and there's no bill with it. It fits to the inch. Under one corner, where nobody would ever look, somebody has signed it, in pencil, with a name. It's the old one.` },
        name: { say: `Say {rat.his} name.`, hint: `Nobody will have said it to {rat.him} for years.`, does: [new Name('cunning', 1)], ends: `{rat.He} sits down on a roll of something green. {rat.He} asks you to say it again. [last:mercy? "You could have asked me anything, that day," {rat.he} says. "I had an answer ready for all of it."|"You'll have come about that Thursday in May," {rat.he} says.] Then {rat.he} gets up, and turns the sign round on the door, and makes you a cup of coffee, and remembers about the sugar.` },
        look: { say: `"Just looking."`, hint: `{rat.He}'d know, from then on, that you knew where {rat.he} was.`, does: [new Name('menace', 5)], ends: `You look at every carpet in the shop. It takes three quarters of an hour, and {rat.he} stands there. At the door you say that it's a nice town. When you go by at four, with the car mended, there's a sign up, and the chair's gone from the window.` },
      },
    },
  },
  memories: {
    v2_eight_bench: '{who} and {you} were fetched on the same morning in {yr}, and sat on the same bench.', v2_eight_stayed: '{who} could have been tried apart from {you} in {yr}, and stayed.', v2_eight_sunday: 'They say that it was {who} who gave them the name, in {yr}.', v2_eight_pie: '{who} stood on the bank and held a pie for {you}, in {yr}.',
    v2_eight_rang: '{who} rang {you} in the middle of a night, in {yr}, and said the same thing four times.', v2_eight_crusts: '{who} stood in the road with {you}, in {yr}, and ate a sandwich three days old.', v2_eight_rents: '{who} paid the rent, in {yr}, when {you} went inside.',
    v2_eight_bank: '{who} wouldn\'t let {you} get into a boat, in {yr}.', v2_eight_table: '{who} came round in {yr}, and ate a dry sandwich at {your} table.', v2_eight_wrote: '{who} wrote {you} two lines in {yr}, and {you} had them framed.', v2_eight_fare: '{who} paid {your} fare out of New Harrow in {yr}.',
    v2_eight_scarf: '{you} knitted {who} a scarf, in {yr}, with every day of a trial in it.', v2_eight_back: '{who} came and sat at the back, in {yr}, and {you} held up a cup.', v2_eight_stayedon: '{who} sold them all in {yr}, and never even moved house.',
  },
  after: (s, _ending) => (s.x.eight === undefined ? undefined : ended('alone')(s) ? 'When eight of them were tried together, {you} was tried alone, and home before the end of the month.' : ended('deal')(s) ? undefined : 'There were eight of them at one table for ten months, and {you} knew by the spring what number six was knitting.'),
  arranges: (c) => { if (c.rng.chance(0.5)) me(c.w).heat = 70; },
});
