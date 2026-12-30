// The last table. A week before, he's asked to say it out loud, because the others can't, and somebody in a grey car would rather that he
// didn't. Then there's the lunch, which is a vigil (vigils/data/diner.ts). Afterwards there's a book to get rid of, or a new one with a ribbon
// in it, and a year later there's whoever's left in the booth, and somebody young in the car on the way home who'd like to know what they did.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Heat, Learns, Name, Secret, Shame, Slight, Standing, Wound, Written } from '../../../cards/results';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, SumPart } from '../../../directors/parts';
import { END_DAY } from '../../../ending';
import { age, kinWord, loyalty } from '../../../world';
import { era, free, me, mine } from '../../kit';
import { DINER as LUNCH } from '../../vigils/data/diner';
import { Opens } from '../../vigils/kit';
import { by } from '../cast';
import { Deed, lived, Marks, Story, tellings, Then } from '../kit';
import { Forgotten, Noise, Talk } from '../results';

const CHAIRS = ['eldest', 'seller', 'hard', 'quiet'];
const left = (s: Stage) => CHAIRS.filter((k) => free(s.w, s.p(k)));
const ended = (s: Stage) => ['five', 'three', 'finished', 'pie'].includes(String(s.x.diner));
const boss: When = (s) => mine(s.w)?.boss === s.you.id;
/** Why it's him. If there's nothing to be said for him, he's only told where and when. */
const trusted = (s: Stage) => loyalty(s.w, s.n('eldest'), s.you.id) > 6 || s.you.rep.honour > 18 || s.holds(boss) || ['v2_supper', 'v2_mountains', 'v2_seating'].some((k) => s.holds(lived(k))) || s.rng.chance(0.55);
/** Something that he has really done, told in one sentence, with his name in it. The newest first. */
const tale = (n: number) => new NotePart((c) => tellings(c.w, 'v2_lasttable').slice().reverse()[n]?.line ?? '');
/** The next one is on its way as soon as he has said that he'll come, with a night's sleep first. */
const lunch = [new Opens(LUNCH), new Then('after', [3, 6])];
/** The people from the diner keep to it for as long as the story lasts. After that it's up to the city. */
const keepShut = (s: Stage) => { if (!ended(s)) return; const { w } = s; if (w.commission) w.commission.booksOpen = false; for (const p of [...left(s).map((k) => s.p(k)), s.you]) { const o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; if (o && !o.dissolved) o.booksShut = END_DAY; } };
/** What he did with the book in the kitchen, and it's a year later. So many of them are left to have an opinion about it. */
const book = (how: string, n = 1) => (s: Stage) => s.x.book === how && left(s).length >= n;
const plain = (s: Stage) => left(s).length > 0 && !['burned', 'pages', 'kept', 'sold'].includes(String(s.x.book));
const KEPT = `It's a year. {waitress.first} has kept the booth, and laid it for five, because nobody has told her not to.`;
const home = new Then('home');
/** Whoever drives him home has found out something for himself, and it depends on where the book went. */
const fetched = (what: string) => `{young.first} came to fetch you. {young.He}'s [friend:yes? a friend of yours|your {young.kin}], and {young.he}'s {young.age}, and {young.he} has been quiet since the car park. The sun's going down behind the gas tanks.\n\n${what}`;
const lifted = (what: string) => `{theirs.first} gives you a lift. {theirs.He}'s {theirs.age}, and has {hard.first}'s chin. [hard? {theirs.He} came to fetch {hard.him}, and {hard.he} won't be fetched. {hard.He}'s having another cup.|{theirs.He} came to ask {waitress.first} for {hard.first}'s hat, which has been on that stand since the last time.]\n\n${what}`;
const three_ = (kidney: string, hip: string, house: string) => `[reason:kidney? ${kidney}|][reason:hip? ${hip}|][reason:house? ${house}|]`;

export const LASTTABLE = new Story('v2_lasttable', {
  name: 'The last table', about: 'Five old bosses meet in a diner, to decide whether to end it.',
  years: [2006, 2019], rests: 80, first: 'begin', weight: 3, cast: LUNCH.def.cast!, arranges: LUNCH.def.arranges,
  later: {
    ...LUNCH.def.later,
    young: new Close([RING.grandchildren, RING.children, RING.nephews, RING.cousins, RING.siblings, RING.siblingsMates, RING.friends], { optional: true, age: [17, 45], never: [(p, { w }) => age(w, p) >= age(w, me(w)) + 6] }),
    theirs: new Close([RING.grandchildren, RING.children, RING.nephews], { to: 'hard', optional: true, age: [12, 60], never: [] }),
    offer: new SumPart((_c, so) => Number(so.price)), friend: new NotePart(({ w }, so) => (so.young !== undefined && !kinWord(w, me(w), w.people[Number(so.young)]) ? 'yes' : 'no')), chair: new SumPart(({ w }) => era(w, 12)),
    tale0: tale(0), tale1: tale(1), ask: new Later(),
    there: new NotePart(({ w }, so) => { const n = CHAIRS.filter((k) => free(w, w.people[Number(so[k])])).length; return n === 1 ? 'There\'s one of them' : `There are ${['none', 'one', 'two', 'three', 'four'][n]} of them`; }),
    bribed: new NotePart((_c, so) => (so.took === 'yes' && so.up === 'yes' ? 'yes' : 'no')),
    still: new NotePart(({ w }, so) => ['none', 'one', 'two', 'three', 'four'][CHAIRS.filter((k) => free(w, w.people[Number(so[k])])).length]),
  },
  doors: {
    begin: (s) => (trusted(s) ? 'asked' : 'told'),
    after: (s) => { const end = String(s.x.diner); return ended(s) ? 'kitchen' : end === 'bill' ? 'yours' : end === 'row' ? 'fork' : 'second'; },
    home: (s) => (s.p('young') ? 'car' : s.p('theirs') ? 'lift' : ''),
  },
  deeds: { shut: keepShut },
  chapters: {
    asked: {
      stamp: 'THE BATHS', art: 'piers', mood: 'light', size: 0.4, title: 'The shallow end', with: ['eldest'], opens: [new Marks('invited', 'yes')],
      words: `You were told to bring a towel. {eldest.name} is {eldest.age}, and {eldest.he}'s in the shallow end of the municipal baths with eleven other old people and a foam noodle, because nobody can wear a wire in a pool. There's music. You're beside {eldest.him}, up to your chest, marching on the spot.\n\n"We've got a book," {eldest.he} says. "It's nearly full. On Thursday four of us are having lunch about it, and we'd like you to be the fifth. Somebody's got to say that we shouldn't buy another one. If I say it, I'm ill. If {hard} says it, somebody got to {hard.him}." {eldest.He} does the arms. "I did ask two other people. They've both died."`,
      answers: {
        yes: { say: `"I'll say it."`, hint: `You'd have given your word to somebody in a bathing cap. It would still be your word.`, does: [new Bond('eldest', 'v2_last_word', 10), new Marks('promised', 'yes'), new Then('grey', [1, 3])], ends: `{eldest.first} shakes your hand under the water, so that nobody sees. "Half past three," {eldest.he} says. "The diner with the ramp. Have the special."` },
        come: { say: `"I'll come. I don't promise what I'll say."`, hint: `{eldest.He}'d rather have that than a yes that didn't mean anything.`, does: [new Esteem('eldest', 'v2_last_word', 6), new Then('grey', [1, 3])], ends: `"Good," says {eldest.first}. "I wouldn't have believed the other one." Then everybody has to turn round and march the other way.` },
        no: { say: `Get out, and dry yourself.`, hint: `They'd find a fifth. It wouldn't be anybody that they wanted.`, does: [new Slight('eldest', 'v2_last_no', 8)], ends: `From the changing room you can hear the music stop, and somebody clapping, and {eldest.first}'s voice, a long way off, asking who's next on the list.` },
      },
    },
    told: {
      stamp: 'A CARD', art: 'envelope', mood: 'plain', size: 0.35, title: 'Bring a cardigan', with: ['eldest'],
      words: `There's a card under your door, in handwriting that must be eighty years old. "Thursday, half past three," it says. "The diner off the highway, the one with the ramp. There will be five of us. Bring a cardigan, they have the air on." It isn't signed. [an outfit? It turns out that your people have always had a chair at this, and that whoever had it before you came home and said that it was three hours about feet.|You've never been in anything that had a chair. It says so, underneath: "It wants to be somebody who isn't one of us."]`,
      answers: {
        go: { say: `Find a cardigan.`, hint: `You'd be walking in on something, and you wouldn't know what.`, does: lunch },
        ask: { say: `Let it be known that you're going.`, hint: `If it matters to anybody, they'd come and tell you so.`, does: [new Then('grey', [1, 3])], ends: `You mention it in two places where people talk. By the evening there's a clean grey car at the end of your street, with its engine off.` },
        no: { say: `Put it in the bin.`, hint: `It's a long way to go for a sandwich.`, does: [new Slight('eldest', 'v2_last_no', 4)], ends: `There's another card the next month, and the month after that. Then there isn't.` },
      },
    },
    grey: {
      stamp: 'A GREY CAR', art: 'car', mood: 'tense', size: 0.5, title: 'The name, and not the people', with: ['buyer', 'eldest'], opens: [new Marks('lawyer', 'yes')],
      words: `It smells of new leather and salad. {buyer.name} is {buyer.age}, and has brought a lawyer, and neither of them has made a joke since school.\n\n"We're not interested in the people," says {buyer.first}. "The people are old. We're interested in the brand." It takes you a moment to see that {buyer.he} means the book. If somebody buys another, {buyer.he}'d like to be the first name in it. {buyer.He}'d like you to keep your hand down on Thursday, and it's worth {offer}. "We need three. We've got one of them already. [reason:house? It was only a mortgage.|It was something medical.]"\n\nThe lawyer looks at {buyer.him}, and {buyer.he} stops.`,
      answers: {
        take: { say: `Take it.`, hint: `They'd expect to get what they'd paid for. Nobody's going to sue you, whatever you do on the day.`, does: [new Gain('offer'), new Marks('took', 'yes'), new Marks('medical', 'yes'), new Then('visit', [1, 2])], ends: `It's in a folder, with a tab. The lawyer gives you a card as well, and a very good pen, in case you'd like to sign for it. You don't sign for it. They drop you two streets from where they found you, for discretion.` },
        medical: { say: `[reason:house? "Whose mortgage?"|"Medical?"]`, hint: `{buyer.He} shouldn't have said it, and {buyer.he} knows. The lawyer's got a hand on the door.`, does: [new Marks('medical', 'yes'), new Learns('you', 'cunning', 0.6), new Then('visit', [1, 2])], ends: `"I'm not able to discuss individual shareholders," says {buyer.first}. The lawyer gives you a card, and a very good pen to think about it with, and they drop you exactly where they found you.` },
        why: { say: `"What do you want it for?"`, hint: `Nobody has asked {buyer.him}. It might be a real question.`, does: [new Marks('why_', 'yes'), new Esteem('buyer', 'v2_last_asked', 8), new Then('visit', [1, 2])], ends: `{buyer.first} looks out of the window for a street and a half. "I asked them to put me in it," {buyer.he} says. "Twice. One of them laughed." Then {buyer.he} goes back to the brand, and the lawyer gives you a card, and a very good pen to think about it with.` },
        no: { say: `Get out at the lights.`, hint: `You'd have told them something, and you'd have to walk.`, does: [new Slight('buyer', 'v2_last_lights', 6), new Name('honour', 3), new Then('visit', [1, 2])], ends: `The lawyer leans over and holds out a card and a pen through the window, and goes on holding them until the lights change. You take them. It seems to be the only way to make it stop.` },
      },
    },
    visit: {
      stamp: 'WEDNESDAY', art: 'door', mood: 'plain', size: 0.4, title: 'Time for one of them', with: ['hard', 'quiet', 'seller', 'eldest'],
      words: `It's tomorrow. There are four of them, and one's been bought, and you've got time to look in on one of them before you have to sit down and eat with the lot. You could take a cake. People that old will tell you nearly anything if there's cake.`,
      answers: {
        hard: { say: `Look in on {hard}.`, hint: `{hard.He}'s the one who'll never put a hand up. There might be a reason for it on the wall.`, does: [new Then('wall')] },
        quiet: { say: `Look in on {quiet}.`, hint: `Nobody ever does.`, does: [new Then('dry')] },
        seller: { say: `Look in on {seller}.`, hint: `{seller.He}'s been selling {seller.his} furniture. It's been noticed.`, does: [new Then('chairs')] },
        none: { say: `Eat the cake yourself, and go to bed.`, hint: `You'd go in fresh.`, does: lunch },
      },
    },
    wall: {
      stamp: 'THE HALL', art: 'door', mood: 'plain', size: 0.4, title: 'A clean patch on the wall', with: ['hard'], opens: [new Marks('seen', 'hard')],
      words: [['victim', `{hard.first} cuts the cake with a very big knife, and gives you the corner. The whole of the hall is photographs: weddings, a boat, eleven people in front of a car. In the middle there's a nail with nothing on it, and a clean square of wallpaper round the nail.\n\n"It's being cleaned," says {hard.first}. You haven't asked. {hard.He} stands with {hard.his} back against it until you've finished your coffee, and there's plaster on {hard.his} cardigan when {hard.he} comes away.`],
        `{hard.first} cuts the cake with a very big knife, and gives you the corner. The whole of the hall is photographs: a boat, a prize fight, eleven people in front of a car. {hard.He} goes along the car with the point of the knife. "Dead," {hard.he} says. "Dead. Florida. Dead."\n\nThere's one left, on the end, holding everybody's hats. "That's me," says {hard.first}.`],
      answers: {
        nail: { say: `"Who goes on the nail?"`, if: (s) => !!s.p('victim'), hint: `{hard.He}'d either tell you, or take the cake back.`, does: [new Marks('knowsv', 'yes'), new Marks('fond', 'hard'), new Bond('hard', 'v2_last_nail', 12), ...lunch], ends: `"My {vkin}," says {hard.first}. "{victim.first}. {vyear}. Going in the book on the Friday, and it was the Wednesday." {hard.He} looks at the nail. "I keep the picture in a safe place." Then {hard.he} wraps up what's left of the cake for you, and it's most of it.` },
        cake: { say: `Have another piece, and ask how the salt is.`, hint: `{hard.He} isn't meant to have it. {hard.He}'d like somebody to complain to.`, does: [new Marks('fond', 'hard'), new Esteem('hard', 'v2_last_cake', 6), ...lunch], ends: `It's forty minutes about salt. The doctor's a child, the salt's a scandal, and {hard.he}'s taking {hard.his} own tomorrow. At the door {hard.he} says that you've got a bit of sense, and looks as though {hard.he}'d like to have it back.` },
      },
    },
    dry: {
      stamp: 'OVER THE DRY CLEANER\'S', art: 'door', mood: 'plain', size: 0.4, title: 'One chair', with: ['quiet'], opens: [new Marks('seen', 'quiet'), new Marks('lunch', 'yes')],
      words: `It smells of steam and other people's suits. {quiet.first} is so surprised that {quiet.he} says "Who's died?" There's a table, and a bed, and one chair, and {quiet.he} makes you have it, and sits on the bed with the plate on {quiet.his} knees.\n\nThere's a calendar from the shop downstairs. Somebody's put a ring round the first Thursday of every month, right to the end, and in the other squares there's nothing at all. "I've got my coat ready," says {quiet.first}. It's on the door. It's been brushed.`,
      answers: {
        chair: { say: `Go down, and come back up with a second chair.`, hint: `There's a shop on the corner. {quiet.He}'d say that there wasn't any need.`, cost: 'chair', booked: 'a kitchen chair, second hand', does: [new Marks('fond', 'quiet'), new Name('generosity', 3), new Bond('quiet', 'v2_last_chair', 18), ...lunch], ends: `"There wasn't any need," says {quiet.first}. {quiet.He} tries it by the window, and by the table, and by the bed. When you go {quiet.he} has still got it in {quiet.his} hands. You can hear it being put down in different places, all the way to the street.` },
        ask: { say: `"What do you think they ought to do?"`, hint: `{quiet.He}'ll tell you what somebody else thinks. You'd find out who.`, does: [new Marks('fond', 'quiet'), new Esteem('quiet', 'v2_last_cake', 6), ...lunch], ends: `{quiet.first} thinks that [lead:hard? {hard.first}|{eldest.first}] would know. "I've always put my hand up when [lead:hard? {hard.first}|{eldest.first}] did," {quiet.he} says. "You can't go wrong." {quiet.He} thinks about that, and has some more cake.` },
      },
    },
    chairs: {
      stamp: 'THE FRONT ROOM', art: 'door', mood: 'plain', size: 0.4, title: 'Where the sideboard was', with: ['seller'], opens: [new Marks('seen', 'seller'), new Marks('medical', 'yes')],
      words: `There's a dark patch on the carpet as long as a sideboard, and a smaller one where the clock was. {seller.first} gives you your cake standing up. "We're having a clear-out," {seller.he} says.\n\n${three_(`There's a photograph on the window sill, because there's nothing else to put it on. It's {kid.first}, who's {kid.age}, in a hospital gown, with a thumb up.`, `There's a bed made up in the kitchen, next to the stove. It's {mate.first}'s. {mate.He} hasn't been up those stairs since the winter, and calls out to ask who it is.`, `There's a letter from the bank on the window sill, with a cup on it, and there are five more underneath. None of them has been opened.`)} A telephone starts to ring, and {seller.first} lets it, looking at you, until it stops.`,
      answers: {
        clock: { say: `"How much did they give you for the clock?" Pay it, and ask for it back.`, hint: `{seller.He}'d have it on the wall again by Friday. {seller.He}'d know why.`, cost: 'share', booked: 'a clock that was already sold', does: [new Marks('fond', 'seller'), new Name('generosity', 4), new Bond('seller', 'v2_last_clock', 16), ...lunch], ends: `"It never kept time," says {seller.first}. {seller.He} counts what you've given {seller.him}, and gives you some of it back, because that's what it fetched. At the door {seller.he} nearly tells you something. You can see it get as far as {seller.his} teeth.` },
        cake: { say: `Eat your cake, and don't look at the carpet.`, hint: `{seller.He} knows that you've seen it.`, does: [new Marks('phone', 'yes'), new Learns('you', 'discretion', 0.4), ...lunch], ends: `You talk about the weather, and then about the weather in other years. The telephone rings again. It's {buyer.last}'s office, and {seller.first} says that {seller.he} doesn't want any, thank you, and hangs up on it, and wipes {seller.his} hand on {seller.his} front.` },
      },
    },
    kitchen: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'plain', size: 0.6, title: 'It was under them', opens: [new Deed('shut', 90), new Deed('shut', 180), new Deed('shut', 270), (s) => { if (s.x.took === 'yes' && s.x.up === 'yes') new Slight('buyer', 'v2_last_owed', 14).run(s); }],
      words: [[(s) => s.x.diner === 'pie', `The undertaker has sent round a parcel. It was underneath {eldest.name} when they came to move {eldest.him}, and he'd like to know if it's a cushion.\n\nSo it's on your kitchen table, with a rubber band round it, and gravy on the cover. There are {names} names in it, and {alive} of those would go to prison for what's written next to them. Four people have rung up already to ask if you got home all right. None of them has ever rung you before.[bribed:yes? The lawyer has sent an invoice.|]`],
        `None of them would take it home. {eldest.first} put it in through the window of your car, and said that {eldest.he}'d got a proper cushion now. So it's on your kitchen table, with a rubber band round it, and gravy on the cover. There are {names} names in it, and {alive} of those would go to prison for what's written next to them.\n\nThree people have rung up already to ask if you got home all right. None of them has ever rung you before.[bribed:yes? The lawyer has sent an invoice.|]`],
      answers: {
        burn: { say: `Burn it in the oven, with the window open.`, hint: `It'd take all evening. {alive} people would sleep. It's the only place where it says that any of them were anybody.`, does: [new Forgotten(0.5), new Marks('book', 'burned'), new Name('honour', 6), new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_burned', 14), new Then('year', [330, 380])], ends: `You do it a page at a time. It goes brown from the outside in, so that the last thing left of everybody is the middle of their name. You read each of them first. Somebody ought to have.` },
        pages: { say: `Take it apart, and give everybody back their own page.`, hint: `There are {alive} of them. It'd be a week of ringing doorbells.`, does: [new Marks('book', 'pages'), new Name('generosity', 8), new Standing(5), new Talk(6, 8), new Heat(5), new Then('year', [330, 380])], ends: `They come to the door in their slippers. Most of them put it straight on the stove. One has his framed. One old woman reads hers twice through, and says that it wasn't her that did that, it was her sister, and gives it back.` },
        keep: { say: `Keep it.`, hint: `You'd know something about everybody who's left. They'd know that you did.`, does: [new Marks('book', 'kept'), new Name('cunning', 8), new Secret('buyer', { kind: 'skim', severity: 3 } as never), new Dread((s) => left(s).map((k) => s.p(k)), 'v2_last_kept', 12), new Noise('rackets', 5), new Heat(8), new Then('year', [330, 380])], ends: `You put it on the top shelf, behind the good plates. People are very nice to you after that. They ask after your health, and they sound as though they really want to know.` },
        buyer: { say: `Let {buyer} have it.`, if: ['buyer', (s) => s.x.line !== 'buyer'], hint: `It's full, and it's shut, and {buyer.he}'d still pay. They'd all find out whose hands it was in, and whose hands it had come from.`, does: [new Gain('offer', 0.5), new Marks('book', 'sold'), new Name('honour', -16), new Wound((s) => left(s).map((k) => s.p(k)), 'v2_last_sold', 24), new Then('year', [330, 380])], ends: `{buyer.first} doesn't open it. {buyer.He} weighs it in {buyer.his} hands, and says that they'll be putting in a rope.` },
      },
    },
    second: {
      stamp: 'A NEW BOOK', art: 'paper', mood: 'tense', size: 0.5, title: 'It has a ribbon', with: ['buyer'], broken: 'year',
      words: [[(s) => s.x.took === 'yes' && s.x.up === 'yes', `{buyer.name} has sent a car for you, and then come down to open the door of it {buyer.self}. There's a room with a glass wall. There's water in small bottles. And there's a book on the table, in green leather, with a ribbon to keep the place.\n\n"We were very pleased with Thursday," {buyer.he} says. "Although the lawyer has a question about which hand." The first page is blank. {buyer.He} would like yours to be the first name on it, and {buyer.he} would like it to look as if you'd offered.`],
        [(s) => s.x.took === 'yes', `{buyer.name} has sent a car for you, and then come down to open the door of it {buyer.self}. There's a room with a glass wall. There's water in small bottles. And there's a book on the table, in green leather, with a ribbon to keep the place.\n\n"We were very pleased with Thursday," {buyer.he} says. "You're somebody that we can do business with." The first page is blank. {buyer.He} would like yours to be the first name on it, and {buyer.he} would like it to look as if you'd offered.`],
        `{buyer.name} has sent a car for you, and then come down to open the door of it {buyer.self}. There's a room with a glass wall. There's water in small bottles. And there's a book on the table, in green leather, with a ribbon to keep the place.\n\n"I've got {seller.first}'s chair," {buyer.he} says. "I'd rather have had yours." The first page is blank. {buyer.He} would like yours to be the first name on it, and {buyer.he} would like it to look as if you'd offered.`],
      answers: {
        sign: { say: `Sign it.`, hint: `You'd be at the front of the next hundred years, underneath a letterhead.`, does: [new Bond('buyer', 'v2_last_signed', 16), new Standing(8), new Talk(6, -6), new Marks('book', 'signed'), new Then('year', [330, 380])], ends: `The pen glides. {buyer.first} blots it with something that was made for blotting, and has a photograph taken of the page. Nobody says what it is that you've joined. There's a leaflet.` },
        name: { say: `Write {hard}'s {vkin}'s name in it.`, if: [(s) => !!s.p('victim'), 'knowsv:yes'], hint: `{victim.name} has been waiting since {vyear}. {buyer} wouldn't know who it was until {buyer.he} asked somebody.`, does: [new Bond('hard', 'v2_last_first', 34), new Slight('buyer', 'v2_last_name', 12), new Name('honour', 6), new Marks('book', 'victim'), new Then('year', [330, 380])], ends: `{buyer.first} reads it, and thanks you, and shuts it before the ink's dry. It takes {buyer.him} eleven days to find out who {victim.first} was. By then there are nine names underneath, and you can't take out a first page without the last one coming loose.` },
        no: { say: `"I'd have thought you'd want the old one."`, hint: `{buyer.He} does. It's all that {buyer.he} ever wanted. You'd be putting your finger right on it.`, goes: [
          { odds: by('presence', 0.35), does: [new Shame('buyer', 'v2_last_old', 10), new Dread('buyer', 'v2_last_old', 12), new Marks('book', 'old'), new Then('year', [330, 380])], ends: `{buyer.first} doesn't say anything. Behind {buyer.him}, through the glass, somebody's putting a name on a door. "They sit on it," {buyer.he} says at last. "I've seen them. They sit on it, like a cushion." And {buyer.he} looks so miserable about it that you nearly like {buyer.him}.` },
          { does: [new Slight('buyer', 'v2_last_old', 14), new Marks('book', 'old'), new Then('year', [330, 380])], ends: `"We're having it digitised," says the lawyer.` },
        ] },
      },
    },
    fork: {
      stamp: 'THE WALL', art: 'table', mood: 'light', size: 0.4, title: 'Two invitations', with: ['hard', 'eldest'], broken: 'year',
      words: `They aren't speaking. {hard.first} has had a card printed, for the first Thursday, at the diner. {eldest.first} has had a card printed, for the first Thursday, at the diner. {waitress.first} has rung you up, because she has only got one booth with a ramp to it, and she wants to know which of them is going to be told.`,
      answers: {
        both: { say: `Tell both of them that the other one isn't coming.`, hint: `They'd be sitting down before they saw. It takes each of them four minutes to get up again.`, goes: [
          { odds: by('cunning', 0.45), does: [new Bond('hard', 'v2_last_mended', 14, 'eldest'), new Bond('eldest', 'v2_last_mended', 14, 'hard'), new Name('cunning', 5), new Then('year', [300, 370])], ends: `By the time that the bread comes they've agreed that it was your fault. They have the special. {waitress.first} says that you could've heard them from the road, telling each other what you were.` },
          { does: [new Slight('hard', 'v2_last_trick', 6), new Slight('eldest', 'v2_last_trick', 6), new Then('year', [300, 370])], ends: `They both see it at once. Neither of them can get out of the booth, because each of them would have to ask the other to move.` },
        ] },
        paint: { say: `Go and paint the wall yourself.`, hint: `Somebody ought to. You'd be up a ladder when they came in, and they'd have to say something.`, does: [new Esteem('waitress', 'v2_last_wall', 14), new Esteem('hard', 'v2_last_wall', 6), new Esteem('eldest', 'v2_last_wall', 6), new Name('generosity', 4), new Then('year', [300, 370])], ends: `{hard.first} says that you've missed a bit. {eldest.first}, at the other end of the room, says that {eldest.he} was about to say that. It's the first thing that they've agreed on since the bread roll.` },
        leave: { say: `"Put them at the counter, and face them the other way."`, hint: `They'd have to talk to somebody.`, does: [new Learns('you', 'presence', 0.4), new Then('year', [300, 370])], ends: `They sit with four stools between them, and each of them tells {waitress.first} what to tell the other one. She doesn't pass any of it on. She's been doing this for forty years.` },
      },
    },
    yours: {
      stamp: 'YOUR TABLE', art: 'table', mood: 'warm', size: 0.5, title: 'They ring you now',
      words: `It weighs about as much as a small dog. You've read as far as page sixty. Everybody rings you now. They ask if they can put somebody up for it, and if they can move a cousin from one end of the city to the other, and one of them asked whether it was all right to have his knee done.\n\n[buyer? {buyer.name} came {buyer.self}, without the lawyer, and stood on the step. {buyer.He}'d like to know what {buyer.he}'d have to do. There's one line left, and it's up to you.|There's one line left in it, and it's up to you who has it.]`,
      answers: {
        buyer: { say: `Put {buyer} in.`, if: 'buyer', hint: `{buyer.He}'s asked three times now. The last time, {buyer.he} said please.`, does: [new Bond('buyer', 'v2_last_line', 34), new Marks('book', 'buyer'), new Name('honour', 3), new Then('year', [330, 380])], ends: `{buyer.first} looks at it for so long that you wonder if you've spelt it wrong. "It's in pencil," {buyer.he} says. You say that they all are, really.` },
        victim: { say: `Send for {hard}, and turn it round to the last page.`, if: ['hard', (s) => !!s.p('victim')], hint: `{hard.He} had a {vkin}, {victim}, who was going to be put in, and died first.`, does: [new Bond('hard', 'v2_last_first', 40), new Marks('book', 'victim'), new Name('generosity', 5), new Then('year', [330, 380])], ends: `{hard.first} comes in a cab, with a clean shirt on. {hard.He} writes it {hard.self}. Afterwards {hard.he} wants to pay you for it, and you have quite an argument on the stairs.` },
        shut: { say: `Leave the line, and tell everybody that it's full.`, hint: `They'd believe you. You're the only one who can look.`, does: [new Marks('book', 'kept'), new Name('cunning', 6), new Dread('buyer', 'v2_last_full', 8), new Then('year', [330, 380])], ends: `Nobody asks to see it. The ones who were waiting go home, and after a while some of them find other things to do in the evenings.` },
      },
    },
    year: {
      stamp: 'THURSDAY', art: 'table', mood: 'warm', size: 0.5, title: 'Table for five', meets: ['young', 'theirs'],
      // one of those who are left does the talking, and the one who never does is asked first
      brings: (c, x) => { const k = ['quiet', 'hard', 'eldest', 'seller'].find((q) => free(c.w, c.w.people[Number(x[q])])); const out: Cast = {}; if (k) out.ask = x[k]; return out; },
      words: [
        [book('sold'), `It's a year. There's a rope across the booth, a red one with brass ends, and a card on it that says MEMBERS. The book's in there, in a glass case with a light in it, open at a page that has gravy on it.\n\n{there} on the wrong side of the rope, standing up, next to the pies. Everybody knows whose hands it had come from. "We're not on the list," says {ask.first}. {ask.He} doesn't say it to you.`],
        [(s) => s.x.book === 'sold', `It's a year. There's a rope across the booth, a red one with brass ends, and a card on it that says MEMBERS. The book's in there, in a glass case with a light in it, open at a page that has gravy on it. {waitress.first} still lays it for five. She has to get under the rope to do it.`],
        [book('burned'), `${KEPT} {there} in it, eating.\n\n{ask.first} waits until you've got your coat off. {ask.He} has been waiting for a good deal longer than that. "You'd have read them," {ask.he} says. "Before they went in the oven. I would have." {ask.He} moves the ketchup out of the way, so that there's nothing between you. "What did it say, next to me?"`],
        [book('pages', 2), `${KEPT} {there} in it, eating, and out come the pages that you gave back to them, folded up small. They've got as far as reading them out, and saying that it was never like that.\n\nThe door opens, and it's two policemen. They sit down at the counter, and look at the pies.`],
        [book('pages'), `${KEPT} {ask.first} has it to {ask.self}, and is eating, and gets out the page that you gave back, folded up small. {ask.He} has got as far as reading it out to you, and saying that it was never like that.\n\nThe door opens, and it's two policemen. They sit down at the counter, and look at the pies.`],
        [book('kept', 2), `${KEPT} {there} in it, and they stop talking when the door opens. Then they get up. It takes some time, with the sticks. Nobody at that table has ever got up for anybody.\n\nThey've left you the middle, with the good cushion. "You look well," says {ask.first}. The rest of them say so too, one after another, all the way round.`],
        [book('kept'), `${KEPT} {ask.first} has it to {ask.self}, and gets up when you come in. It takes some time, with the stick. {ask.He} never got up for anybody.\n\n{ask.He} has left you the middle, with the good cushion. "You look well," {ask.he} says, and then {ask.he} looks at you, to see if that was the right thing.`],
        [(s) => left(s).length > 0, `${KEPT} {there} in it, with the bread and the soup.[line:buyer? {buyer.first} has the chair, with {buyer.his} back to the door, and has had the liver.|]\n\n[lunch:kept? They've come every month. It's the best attended table in the city, now that nothing's decided at it.|Nobody says why they've come. There isn't anything on the agenda.]`],
        `It's a year. {waitress.first} has kept the booth, and laid it for five. Nobody's in it. Four of those plates have been clean since she put them down, and she has given up looking at the door every time that it opens.`],
      answers: {
        sit: { say: `Sit down.`, if: plain, hint: `The special's still the special.`, does: [new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_year', 14), home], ends: `You have the meat loaf. Somebody's moved the salt. For two hours and ten minutes nobody at that table says anything that you'd mind a policeman hearing, and it's the best lunch that you've had in years.` },
        // it's gone, and he's the only one who read it
        word: { say: `Tell {ask.him}.`, if: book('burned'), hint: `It was one word, and it had a question mark.`, does: [new Esteem('ask', 'v2_last_said', 12), new Name('honour', 3), home], ends: `"Reliable," you say. "With a question mark." {ask.first} thinks about who'd have had the pencil that year. "I'd have put the same," {ask.he} says, and eats all of {ask.his} meat loaf, and then some of yours.` },
        better: { say: `Make it better than it was.`, if: book('burned'), hint: `There's nowhere that {ask.he} could look it up.`, does: [new Bond('ask', 'v2_last_better', 22), new Name('cunning', 2), home], ends: `You give {ask.him} a whole line. You put in a date, and a bridge, and somebody who's dead, and what they'd said about {ask.him} afterwards. {ask.first} asks you to go through it again, slower. "I never knew that anybody saw that," {ask.he} says.` },
        didnt: { say: `"I didn't look."`, if: book('burned'), hint: `{ask.He}'d know. You'd be asking {ask.him} not to say so.`, does: [new Learns('you', 'discretion', 0.5), home], ends: `{ask.first} nods. {ask.He} butters some bread, all the way out to the edges. "No," {ask.he} says. "You wouldn't have."` },
        // there's a page each, and they're all out on the table
        eat: { say: `Put yours in your mouth.`, if: book('pages'), hint: `It's one page each, and it's good paper.`, does: [new Forgotten(0.3), new Marks('ate', 'yes'), new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_ate', 16), home], ends: `There's a pause, and then {ask.first} does it as well, and reaches for the gravy. One of the policemen turns round, and looks at the whole of that booth, chewing. "Is that the special?" he says, and he has it.` },
        read: { say: `"Go on. What does it say next?"`, if: book('pages'), hint: `They're both about twenty-five. You'd be betting that they wouldn't know what any of it was.`, does: [new Heat(6), new Name('menace', 3), new Esteem('ask', 'v2_last_said', 10), home], ends: `{ask.first} reads it, quite loudly, right down to the date. They've both turned round. "My grandmother's like that," says one of them to the other, and they pay for everybody's pie. Only the other one goes on looking, while he waits for his change.` },
        // he's got all of them on the top shelf
        middle: { say: `Sit in the middle.`, if: book('kept'), hint: `Whatever you said, they'd agree with it.`, does: [new Standing(4), new Dread((s) => left(s).map((k) => s.p(k)), 'v2_last_gotup', 8), home], ends: `You say that the meat loaf's dry, and it's dry. You say that it's better than last year, and it's better. At the end {ask.first} asks if that'll be all, and sits there until you've said that it is.` },
        ashes: { say: `"I'm burning it tonight. You can all sit down."`, if: book('kept'), hint: `You'd have to do it. You'd be the one with the worst seat again.`, does: [new Marks('burns', 'yes'), new Forgotten(0.5), new Name('honour', 6), new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_burned', 16), home], ends: `"What, all of it?" says {ask.first}. {ask.He} looks at you for a bit. Then {ask.he} sits down in the middle, on the good cushion. "You took your time," {ask.he} says, and wants to know if you're going to eat that.` },
        // and they're on the wrong side of a rope
        rope: { say: `Unhook the rope.`, if: book('sold'), hint: `{waitress.first} has been told to ring somebody if anybody does.`, does: [new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_rope', 16), new Slight('buyer', 'v2_last_unhooked', 12), new Name('honour', 5), home], ends: `{waitress.first} watches you do it. "I'm supposed to ring somebody," she says, and goes to look for the number, and is two hours and ten minutes looking. {ask.first} sits down with {ask.his} back to the glass case, and has the meat loaf, and doesn't thank you.` },
        stand: { say: `Have it standing up, next to the pies.`, if: book('sold'), hint: `They mightn't move along for you.`, does: [new Esteem('ask', 'v2_last_said', 5), home], ends: `{ask.first} does move along, in the end, by about an inch. You have the special off the top of the ice cream freezer. "They've got it open at mine," {ask.he} says, after a while. "They liked the gravy."` },
        five: { say: `Order for the ones who aren't here, as well.`, if: (s) => left(s).length < 4, hint: `{waitress.first} would bring them. She wouldn't ask.`, does: [new Esteem('waitress', 'v2_last_five', 12), new Name('generosity', 3), home], ends: `She puts them down in the right places, without being told whose they were. When you've finished she wraps them all up, and you find them on the back seat, still warm.` },
        tip: { say: `Leave something under the sugar, and go.`, hint: `You only meant to see if it was still there.`, does: [home], ends: `{waitress.first} comes out after you with it in her hand. "It's too much," she says. Then she looks at the booth, and puts it in her apron.` },
      },
    },
    car: {
      stamp: 'THE WAY HOME', art: 'car', mood: 'warm', size: 0.6, title: '"What did you do?"', meets: ['young', 'friend', 'tale0', 'tale1'], with: ['young'],
      words: [
        [(s) => s.x.book === 'burned', fetched(`"I looked those people up," says {young.first}. "There isn't anything. There's one photograph, of a car, and somebody has cut the end off it. You'd think that they'd never done a thing." {young.He} waits for the lights to change. "What did they do? What did you do?"`)],
        [(s) => s.x.book === 'pages', fetched(`"One of them gave me this to hold, on the ramp," says {young.first}, "and never asked for it back." It's a page, folded up small. "There's a date on it, and a street, and a word that I had to look up." {young.He} hasn't given it to you. "What did they do? What did you do?"`)],
        [(s) => s.x.book === 'kept', fetched(`"I was getting the good plates down, at your house," says {young.first}. "There's a book behind them." {young.He} keeps {young.his} eyes on the road. "I only read the one page. I looked for yours."`)],
        [(s) => s.x.book === 'sold', fetched(`"You can look them up now," says {young.first}. "There's a screen, in the hall of {buyer.last}'s building. You put in a name, and it gives you the page." {young.He} waits for the lights to change. "I put in yours."`)],
        fetched(`"Those people," says {young.first}. "I looked one of them up. What did they do? What did you do?"`)],
      answers: {
        was: { say: `Tell {young.him} one, and say that it was somebody else.`, hint: `{young.He}'d know. You could both go on as if {young.he} didn't.`, does: [new Bond('young', 'v2_last_told', 18), new Learns('young', 'cunning', 1)],
          ends: [[(s) => !!s.x.tale0 && !!s.x.tale1, `"{tale1}" You say it as if it was somebody that you used to know. {young.first} drives for a while. "What else did they do?" {young.he} says, so you tell {young.him}. "{tale0}" {young.He} misses the turning, and doesn't go back.`],
            ['tale0', `"{tale0}" You say it as if it was somebody that you used to know. {young.first} drives for a while. "What were they like?" {young.he} says. You say that they weren't as tall as people thought. {young.He} misses the turning, and doesn't go back.`],
            `You tell {young.him} about somebody that you used to know, and a book, and the last lunch that they all came to. It takes as far as the bridge. "And did they put a hand up?" says {young.first}. You say that you were looking at the pie. {young.He} misses the turning, and doesn't go back.`] },
        theirs: { say: `"One of them had a {vkin}, {victim}."`, if: ['knowsv:yes', (s) => !!s.p('victim')], hint: `It's their story, and not yours. There's hardly anybody left to mind.`, does: [new Bond('young', 'v2_last_told', 12), new Name('honour', 3)], ends: `You tell it properly, with the Friday, and the wine. "{victim.first}," says {young.first}, to see what it's like to say. Nobody has said it in that car before.` },
        lunch: { say: `"We had lunch."`, hint: `It would end with you. That was the idea, wasn't it?`, does: [new Name('cunning', 3), new Marks('silent', 'yes'), new Esteem('young', 'v2_last_lunch', 4)], ends: [[(s) => ['kept', 'sold'].includes(String(s.x.book)), `"It says more than that," says {young.first}. {young.He} says it kindly enough. At the bridge {young.he} asks if you're warm, and turns the heater up, and that's all that either of you says.`], `"What did you have?" says {young.first}, after a mile or so. You tell {young.him}. You tell {young.him} about the meat loaf, and the pie, and the salt, and {young.he} nods at all of it, and doesn't believe a word.`] },
        yours: { say: `"Then you'd better have it."`, if: (s) => s.x.book === 'kept' && s.x.burns !== 'yes', hint: `{young.He}'d know something about everybody. Everybody would know that {young.he} did.`, does: [new Marks('book', 'young'), new Bond('young', 'v2_last_given', 14), new Learns('young', 'cunning', 1.5), new Dread((s) => left(s).map((k) => s.p(k)), 'v2_last_gotup', 4)], ends: `{young.first} doesn't say anything until the bridge. "Where would I put it?" {young.he} says. You tell {young.him} about the plates.` },
      },
    },
    lift: {
      stamp: 'THE WAY HOME', art: 'car', mood: 'warm', size: 0.6, title: '"What did they do?"', meets: ['theirs'], with: ['theirs'],
      words: [
        [(s) => s.x.book === 'burned', lifted(`"You knew them," says {theirs.first}. "Nobody at home'll say anything, and when I looked them up there wasn't anything there. There was just the one photograph, of a car." The sun's going down behind the gas tanks. "What did they really do?"`)],
        [(s) => s.x.book === 'pages', lifted(`"You brought this round," says {theirs.first}. It's {hard.first}'s page. It has been behind the clock at home ever since, and nobody there will talk about it. "It says cement," {theirs.he} says. The sun's going down behind the gas tanks. "What did they really do?"`)],
        [(s) => s.x.book === 'kept', lifted(`"They say at home that you've got a book," says {theirs.first}. "They won't say what's in it. They said to drive carefully, and to call you sir or madam, or whatever you liked." The sun's going down behind the gas tanks. "What did they really do?"`)],
        [(s) => s.x.book === 'sold', lifted(`"There's a screen, in the hall of {buyer.last}'s building," says {theirs.first}. "You put in a name. I put in {hard.first}'s, and it said cement, and then it asked me if I'd like to be a member." The sun's going down behind the gas tanks. "What did they really do?"`)],
        lifted(`"You knew them," says {theirs.first}. "Nobody at home'll say anything. I looked them up, and it said cement." The sun's going down behind the gas tanks. "What did they really do?"`)],
      answers: {
        truth: { say: `Tell {theirs.him}.`, hint: `You're the only one left who could. {theirs.He} might wish that {theirs.he} hadn't asked.`, does: [new Bond('theirs', 'v2_last_told', 18), new Name('honour', 6)], ends: `It takes from the diner to the bridge. {theirs.first} doesn't say anything, and at the lights {theirs.he} turns the radio off, though it wasn't on.` },
        brother: { say: `Tell {theirs.him} about {victim}.`, if: ['knowsv:yes', (s) => !!s.p('victim')], hint: `{theirs.He}'d be hearing the name for the first time.`, does: [new Bond('theirs', 'v2_last_told', 22), new Bond('hard', 'v2_last_first', 10)], ends: `"{hard.He} had a {vkin}?" says {theirs.first}. {theirs.He} pulls over, and gets out, and stands there on the hard shoulder with {theirs.his} back to you, looking at the river.` },
        lunch: { say: `"They were very good at lunch."`, hint: `It would end there. That was the idea.`, does: [new Marks('silent', 'yes'), new Name('cunning', 3)], ends: `{theirs.first} thinks about that for a mile. "They were, though," {theirs.he} says.` },
      },
    },
  },
  memories: {
    v2_last_word: '{who} marched on the spot next to {you} in {yr}, up to the chest, and gave {you} an answer.',
    v2_last_no: '{you} asked {who} to a lunch in {yr}, and {who} didn\'t come.',
    v2_last_asked: '{who} asked {you} in {yr} what {you} wanted it for. Nobody else has.',
    v2_last_lights: '{who} got out of {your} car at the lights, in {yr}.',
    v2_last_nail: '{who} asked {you} in {yr} who went on the nail.',
    v2_last_cake: '{who} brought {you} a cake in {yr}, and stayed to eat it.',
    v2_last_chair: '{who} bought {you} a second chair in {yr}, so that somebody could come.',
    v2_last_clock: '{who} bought {your} clock back in {yr}.',
    v2_last_owed: '{who} took {your} money in {yr}, and put a hand up anyway.',
    v2_last_burned: '{who} burned the book in {yr}, a page at a time, with {your} name in it.',
    v2_last_kept: '{who} still has the book, as far as {you} knows. That was in {yr}.',
    v2_last_sold: '{who} sold the book in {yr}, with {you} in it.',
    v2_last_signed: '{who} was the first name in {your} green book, in {yr}.',
    v2_last_first: '{who} saw to it in {yr} that somebody of {your} own was written down.',
    v2_last_name: '{who} wrote somebody else\'s name in {your} new book, in {yr}, on the first page.',
    v2_last_old: '{who} knew in {yr} which book it was that {you} had really wanted.',
    v2_last_mended: '{who} and {you} made it up in {yr}, by agreeing whose fault it was.',
    v2_last_trick: '{who} told {you} in {yr} that somebody else wasn\'t coming.',
    v2_last_wall: '{who} painted the wall of a diner in {yr}, and missed a bit.',
    v2_last_line: '{who} put {you} on the last line in {yr}. {you} had asked three times.',
    v2_last_full: '{who} said in {yr} that the book was full. {you} never saw it.',
    v2_last_year: '{who} came back in {yr}, and had the special.',
    v2_last_five: '{who} ordered lunch in {yr} for everybody who wasn\'t there.',
    v2_last_said: '{who} was at the booth with {you} in {yr}, a year after the book was shut.', v2_last_better: '{who} told {you} in {yr} what it had said in the book, next to {your} name. It was a whole line.', v2_last_ate: '{who} and {you} ate a page each in a diner, in {yr}, with gravy.', v2_last_gotup: '{you} got up when {who} came in, in {yr}. {you.He} had never done that for anybody.',
    v2_last_rope: '{who} unhooked a rope in a diner in {yr}, so that {you} could sit down.', v2_last_unhooked: '{who} took the rope off {your} booth in {yr}, and let anybody in.', v2_last_given: '{who} gave {you} a book in {yr}, and told {you} where to keep it.',
    v2_last_told: '{who} told {you} something in a car, in {yr}, and it was true.',
    v2_last_lunch: '{you} asked {who} a question in a car in {yr}. {who} said that they\'d had lunch.',
  },
  after: (s) => ({
    five: 'Five people put their hands up in a diner, and {you} was one of them, and that was the end of it.', three: 'It was put to a vote in a diner, and {you} said it out loud, and it was carried.', finished: 'A waitress asked {you} and four others if they\'d finished, and they had.',
    pie: 'It ended in a diner, by a show of hands, and one of the hands had died. {you.He} was there.', on: '{you} had lunch with four very old people, and nothing was decided.', sold: '{you} counted the hands in a diner, and was one short, and it had been paid for.',
    row: '{you} was at the lunch where the bread roll was thrown.', month: '{you} had lunch with four very old people, and it was left as it was.', bill: '{you} paid for a lunch in a diner once, and it came with a book.',
  } as Record<string, string>)[String(s.x.diner)],
});
