// The last table. A week before, he's asked to say it out loud, because the others can't, and somebody in a grey car would rather that he
// didn't. Then there's the lunch, which is a vigil (vigils/data/diner.ts). Afterwards there's a book to get rid of, or a new one with a ribbon
// in it, and a year later there's whoever's left in the booth, and somebody young in the car on the way home who'd like to know what they did.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Heat, Learns, Name, Secret, Shame, Slight, Standing, Wound, Written } from '../../../cards/results';
import type { Stage, When } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { NotePart, SumPart } from '../../../directors/parts';
import { age, isAlive, loyalty, type Ctx } from '../../../world';
import { free, me, mine } from '../../kit';
import { DINER as LUNCH } from '../../vigils/data/diner';
import { Opens } from '../../vigils/kit';
import { by, sum } from '../cast';
import { lived, Marks, Story, tellings, Then } from '../kit';
import { Forgotten, Noise, Talk } from '../results';

const CHAIRS = ['eldest', 'seller', 'hard', 'quiet'];
const left = (s: Stage) => CHAIRS.filter((k) => free(s.w, s.p(k)));
const ended = (s: Stage) => ['five', 'three', 'finished', 'pie'].includes(String(s.x.diner));
const boss: When = (s) => mine(s.w)?.boss === s.you.id;
/** Why it's him. If there's nothing to be said for him, he's only told where and when. */
const trusted = (s: Stage) => loyalty(s.w, s.n('eldest'), s.you.id) > 6 || s.you.rep.honour > 18 || s.holds(boss) || ['v2_supper', 'v2_mountains', 'v2_seating'].some((k) => s.holds(lived(k))) || s.rng.chance(0.55);
/** Something that he has really done, told in one sentence. The newest first. */
const tale = (n: number) => new NotePart((c) => tellings(c.w, 'v2_lasttable').slice().reverse()[n]?.line ?? '');
const told = (k: string): When => (s) => !!s.x[k];

export const LASTTABLE = new Story('v2_lasttable', {
  name: 'The last table', about: 'Five old bosses meet in a diner, to decide whether to end it.',
  years: [2006, 2019], rests: 80, first: 'begin', weight: 3, cast: LUNCH.def.cast!, arranges: LUNCH.def.arranges,
  later: {
    ...LUNCH.def.later,
    young: new Close([RING.grandchildren, RING.children, RING.nephews, RING.cousins, RING.siblings], { optional: true, age: [9, 40], never: [(p, { w }) => age(w, p) >= age(w, me(w))] }),
    theirs: new Close([RING.grandchildren, RING.children, RING.nephews], { to: 'hard', optional: true, age: [12, 60], never: [] }),
    offer: new SumPart((c: Ctx, so) => Number(sum(700).fits(c, so)[0][0])),
    tale0: tale(0), tale1: tale(1), tale2: tale(2),
    still: new NotePart(({ w }, so) => ['none', 'one', 'two', 'three', 'four'][CHAIRS.filter((k) => free(w, w.people[Number(so[k])])).length]),
  },
  doors: {
    begin: (s) => (trusted(s) ? 'asked' : 'told'),
    after: (s) => { const end = String(s.x.diner); return ended(s) ? 'kitchen' : end === 'bill' ? 'yours' : end === 'row' ? 'fork' : 'second'; },
    home: (s) => (s.p('young') ? 'car' : s.p('theirs') ? 'lift' : ''),
  },
  chapters: {
    asked: {
      stamp: 'THE BATHS', art: 'piers', mood: 'light', size: 0.4, title: 'The shallow end', with: ['eldest'],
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
        go: { say: `Find a cardigan.`, hint: `You'd be walking in on something, and you wouldn't know what.`, does: [new Opens(LUNCH), new Then('after', [3, 6])] },
        ask: { say: `Let it be known that you're going.`, hint: `If it matters to anybody, they'd come and tell you so.`, does: [new Then('grey', [1, 3])], ends: `You mention it in two places where people talk. By the evening there's a clean grey car at the end of your street, with its engine off.` },
        no: { say: `Put it in the bin.`, hint: `It's a long way to go for a sandwich.`, does: [new Slight('eldest', 'v2_last_no', 4)], ends: `There's another card the next month, and the month after that. Then there isn't.` },
      },
    },
    grey: {
      stamp: 'A GREY CAR', art: 'car', mood: 'tense', size: 0.5, title: 'The name, and not the people', with: ['buyer', 'eldest'], opens: [new Marks('lawyer', 'yes')],
      words: `It smells of new leather and salad. {buyer.name} is {buyer.age}, and has brought a lawyer, and neither of them has made a joke since school.\n\n"We're not interested in the people," says {buyer.first}. "The people are old. We're interested in the brand." It takes you a moment to see that {buyer.he} means the book. If somebody buys another, {buyer.he}'d like to be the first name in it. {buyer.He}'d like you to keep your hand down on Thursday, and it's worth {offer}. "We need three. We've got one of them already. It was something medical."\n\nThe lawyer looks at {buyer.him}, and {buyer.he} stops.`,
      answers: {
        take: { say: `Take it.`, hint: `They'd expect to get what they'd paid for. Nobody's going to sue you, whatever you do on the day.`, does: [new Gain('offer'), new Marks('took', 'yes'), new Marks('medical', 'yes'), new Opens(LUNCH), new Then('after', [3, 6])] },
        medical: { say: `"Medical?"`, hint: `{buyer.He} shouldn't have said it, and {buyer.he} knows. The lawyer's got a hand on the door.`, does: [new Marks('medical', 'yes'), new Learns('you', 'cunning', 0.6), new Then('visit', [1, 2])], ends: `"I'm not able to discuss individual shareholders," says {buyer.first}. The lawyer gives you a card, and a very good pen to think about it with, and they drop you exactly where they found you.` },
        why: { say: `"What do you want it for?"`, hint: `Nobody has asked {buyer.him}. It might be a real question.`, does: [new Marks('brand', 'yes'), new Esteem('buyer', 'v2_last_asked', 8), new Then('visit', [1, 2])], ends: `{buyer.first} looks out of the window for a street and a half. "I asked them to put me in it," {buyer.he} says. "Twice. One of them laughed." Then {buyer.he} says some more about the brand, but you've stopped writing it down.` },
        no: { say: `Get out at the lights.`, hint: `You'd have told them something, and you'd have to walk.`, does: [new Slight('buyer', 'v2_last_lights', 6), new Name('honour', 3), new Then('visit', [1, 2])], ends: `The lawyer leans over and holds out a card and a pen through the window, and goes on holding them until the lights change. You take them. It seems to be the only way to make it stop.` },
      },
    },
    visit: {
      stamp: 'WEDNESDAY', art: 'door', mood: 'plain', size: 0.4, title: 'Time for one of them', with: ['hard', 'quiet', 'seller', 'eldest'],
      words: `It's tomorrow. There are four of them, and one's been bought, and you've got time to look in on one before you have to sit down and eat with all of them. You could take a cake. People that old will tell you nearly anything if there's cake.`,
      answers: {
        hard: { say: `Look in on {hard}.`, hint: `{hard.He}'s the one who'll never put a hand up. There might be a reason for it on the wall.`, does: [new Marks('knowsv', (s) => (s.p('victim') ? 'yes' : 'no')), new Marks('seen', 'hard'), new Opens(LUNCH), new Then('after', [3, 6])] },
        quiet: { say: `Look in on {quiet}.`, hint: `Nobody ever does.`, does: [new Marks('lunch', 'yes'), new Marks('seen', 'quiet'), new Opens(LUNCH), new Then('after', [3, 6])] },
        seller: { say: `Look in on {seller}.`, hint: `{seller.He}'s been selling {seller.his} furniture. It's been noticed.`, does: [new Marks('medical', 'yes'), new Marks('phone', 'yes'), new Marks('seen', 'seller'), new Opens(LUNCH), new Then('after', [3, 6])] },
        none: { say: `Eat the cake yourself, and go to bed.`, hint: `You'd go in fresh.`, does: [new Opens(LUNCH), new Then('after', [3, 6])] },
      },
    },
    kitchen: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'plain', size: 0.6, title: 'It was under them',
      words: [[(s) => s.x.diner === 'pie', `The undertaker has sent round a parcel. It was underneath {eldest.name} when they came to move {eldest.him}, and he'd like to know if it's a cushion.\n\nSo it's on your kitchen table, with a rubber band round it, and gravy on the cover. There are {names} names in it, and {alive} of those would go to prison for what's written next to them. Four people have rung up already to ask if you got home all right. None of them has ever rung you before.`],
        `They wouldn't have it back. {eldest.first} says that {eldest.he}'s got a proper cushion now. So it's on your kitchen table, with a rubber band round it, and gravy on the cover. There are {names} names in it, and {alive} of those would go to prison for what's written next to them.\n\nThree people have rung up already to ask if you got home all right. None of them has ever rung you before.`],
      answers: {
        burn: { say: `Burn it in the oven, with the window open.`, hint: `It'd take all evening. It's good paper. You'd sleep, and so would {alive} other people.`, does: [new Forgotten(0.5), new Marks('book', 'burned'), new Name('honour', 6), new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_burned', 14), new Then('year', [330, 380])], ends: `You do it a page at a time. It goes brown from the outside in, so that the last thing left of everybody is the middle of their name. The neighbours ask what you're cooking.` },
        pages: { say: `Take it apart, and give everybody back their own page.`, hint: `There are {alive} of them. It'd be a week of ringing doorbells.`, does: [new Marks('book', 'pages'), new Name('generosity', 8), new Standing(5), new Talk(6, 8), new Heat(5), new Then('year', [330, 380])], ends: `They come to the door in their slippers. Most of them put it straight on the stove. One has his framed. One old woman reads hers twice through, and says that it wasn't her that did that, it was her sister, and gives it back.` },
        keep: { say: `Keep it.`, hint: `You'd know something about everybody who's left. They'd know that you did.`, does: [new Marks('book', 'kept'), new Name('cunning', 8), new Secret('buyer', { kind: 'skim', severity: 3 } as never), new Dread((s) => left(s).map((k) => s.p(k)), 'v2_last_kept', 12), new Noise('rackets', 5), new Heat(8), new Then('year', [330, 380])], ends: `You put it on the top shelf, behind the good plates. People are very nice to you after that. They ask after your health, and they sound as though they really want to know.` },
        buyer: { say: `Let {buyer} have it.`, if: 'buyer', hint: `It's full, and it's shut, and {buyer.he}'d still pay. {buyer.He}'d have all of their names, and all of their children would have {buyer.him}.`, does: [new Gain('offer', 0.5), new Marks('book', 'sold'), new Name('honour', -16), new Wound((s) => left(s).map((k) => s.p(k)), 'v2_last_sold', 24), new Then('year', [330, 380])], ends: `{buyer.first} doesn't open it. {buyer.He} weighs it in {buyer.his} hands. "It smells of soup," {buyer.he} says.` },
      },
    },
    second: {
      stamp: 'A NEW BOOK', art: 'paper', mood: 'tense', size: 0.5, title: 'It has a ribbon', with: ['buyer'], broken: 'year',
      words: `{buyer.name} has sent a car for you, and then come down to open the door of it {buyer.self}. There's a room with a glass wall. There's water in small bottles. And there's a book on the table, in green leather, with a ribbon to keep the place.\n\n[took:yes? "We were very pleased with Thursday," {buyer.he} says. "[up:yes? Although the lawyer has a question about which hand.|You're somebody that we can do business with.]"|"I've got {seller.first}'s chair," {buyer.he} says. "I'd rather have had yours."] The first page is blank. {buyer.He} would like yours to be the first name on it, and {buyer.he} would like it to look as if you'd offered.`,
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
      stamp: 'THURSDAY', art: 'table', mood: 'warm', size: 0.5, title: 'Table for five',
      words: [[(s) => left(s).length >= 2, `It's a year. {waitress.first} has kept the booth, and laid it for five, because nobody has told her not to. There are {still} of them there, with their coats on. They've already ordered.\n\n[lunch:kept? They've come every month. It's the best attended table in the city, now that nothing's decided at it.|Nobody says why they've come. There isn't anything on the agenda.]`],
        [(s) => left(s).length === 1, `It's a year. {waitress.first} has kept the booth, and laid it for five, because nobody has told her not to. There's one of them there, in the middle, with a coat on and four clean plates.`],
        `It's a year. {waitress.first} has kept the booth, and laid it for five. Nobody's in it. Four of those plates have been clean since she put them down, and she has given up looking at the door every time that it opens.`],
      answers: {
        sit: { say: `Sit down.`, if: (s) => left(s).length > 0, hint: `The special's still the special.`, does: [new Bond((s) => left(s).map((k) => s.p(k)), 'v2_last_year', 14), new Then('home')], ends: `You have the meat loaf. Somebody's moved the salt. For two hours and ten minutes nobody at that table says anything that you'd mind a policeman hearing, and it's the best lunch that you've had in years.` },
        five: { say: `Order five specials, and eat one.`, hint: `{waitress.first} would bring them. She wouldn't ask.`, does: [new Esteem('waitress', 'v2_last_five', 12), new Name('generosity', 3), new Then('home')], ends: `She puts them down in the right places without being told whose they were. When you've finished she wraps the other four, and you find them on the back seat, still warm.` },
        tip: { say: `Leave something under the sugar, and go.`, hint: `You only meant to see if it was still there.`, does: [new Then('home')], ends: `She comes out after you with it in her hand. "It's too much," she says. Then she looks at the booth, and puts it in her apron.` },
      },
    },
    car: {
      stamp: 'THE WAY HOME', art: 'car', mood: 'warm', size: 0.6, title: '"What did you do?"', meets: ['young'], with: ['young'],
      words: `{young.first} came to fetch you. {young.He}'s your {young.kin}, and {young.he}'s {young.age}, and {young.he} has been quiet since the lights.\n\n"Those people," says {young.first}. "I looked one of them up." The sun's going down behind the gas tanks. "What did they do? What did you do?"`,
      answers: {
        t0: { say: `"{tale0}"`, if: told('tale0'), hint: `It's true, and nobody else would tell {young.him}. {young.He}'d have it for good.`, does: [new Bond('young', 'v2_last_told', 18), new Learns('young', 'cunning', 1)], ends: `{young.first} drives for a while. "Is that it?" {young.he} says. You say no. You say that there's some more of it, and {young.he} misses the turning, and doesn't go back.` },
        t1: { say: `"{tale1}"`, if: told('tale1'), hint: `You've never said it aloud. It sounds shorter than it was.`, does: [new Bond('young', 'v2_last_told', 18), new Learns('young', 'presence', 1)], ends: `"No," says {young.first}. "You didn't." And {young.he} looks at your hands, which are only in your lap.` },
        t2: { say: `"{tale2}"`, if: told('tale2'), hint: `It isn't the best of them, but it's one that you can tell in a car.`, does: [new Bond('young', 'v2_last_told', 14)], ends: `{young.first} laughs, and then {young.he} stops, and drives past your door, and all the way round again, so as to hear the end.` },
        theirs: { say: `"One of them had a {vkin} who wasn't in a book."`, if: ['knowsv:yes', (s) => !!s.p('victim')], hint: `It's their story, and not yours. There's hardly anybody left to mind.`, does: [new Bond('young', 'v2_last_told', 12), new Name('honour', 3)], ends: `You tell it properly, with the Friday, and the wine. {young.first} asks what {victim.his} name was. "{victim.first}," you say, and {young.he} says it too, to see what it's like.` },
        lunch: { say: `"We had lunch."`, hint: `It would end with you. That was the idea, wasn't it?`, does: [new Name('cunning', 3), new Marks('silent', 'yes'), new Esteem('young', 'v2_last_lunch', 4)], ends: `"What did you have?" says {young.first}, after a mile or so. You tell {young.him}. You tell {young.him} about the meat loaf, and the pie, and the salt, and {young.he} nods at all of it, and doesn't believe a word.` },
      },
    },
    lift: {
      stamp: 'THE WAY HOME', art: 'car', mood: 'warm', size: 0.6, title: '"What did they do?"', meets: ['theirs'], with: ['theirs'],
      words: `{theirs.first} gives you a lift. {theirs.He} came for {hard.first}'s things, or to bring them, and {theirs.he}'s {theirs.age}, and has {hard.his} chin.\n\n"You knew them," says {theirs.first}. "Nobody at home'll say anything. I looked it up, and it said that they were in cement." The sun's going down behind the gas tanks. "What did they really do?"`,
      answers: {
        truth: { say: `Tell {theirs.him}.`, hint: `You're the only one left who could. {theirs.He} might wish that {theirs.he} hadn't asked.`, does: [new Bond('theirs', 'v2_last_told', 18), new Name('honour', 6)], ends: `It takes from the diner to the bridge. {theirs.first} doesn't say anything, and at the lights {theirs.he} turns the radio off, though it wasn't on.` },
        brother: { say: `Tell {theirs.him} about {victim}.`, if: ['knowsv:yes', (s) => !!s.p('victim')], hint: `{theirs.He}'d be hearing the name for the first time.`, does: [new Bond('theirs', 'v2_last_told', 22), new Bond('hard', 'v2_last_first', 10)], ends: `"There was a {vkin}?" says {theirs.first}. {theirs.He} pulls over, and gets out, and stands there on the hard shoulder with {theirs.his} back to you, looking at the river.` },
        lunch: { say: `"They were very good at lunch."`, hint: `It would end there. That was the idea.`, does: [new Marks('silent', 'yes'), new Name('cunning', 3)], ends: `{theirs.first} thinks about that for a mile. "They were, though," {theirs.he} says.` },
      },
    },
  },
  memories: {
    v2_last_word: '{who} marched on the spot next to {you} in {yr}, up to the chest, and gave {you} an answer.',
    v2_last_no: '{you} asked {who} to a lunch in {yr}, and {who} didn\'t come.',
    v2_last_asked: '{who} asked {you} in {yr} what {you} wanted it for. Nobody else has.',
    v2_last_lights: '{who} got out of {your} car at the lights, in {yr}.',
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
    v2_last_five: '{who} ordered five specials in {yr}, and ate one.',
    v2_last_told: '{who} told {you} something in a car, in {yr}, and it was true.',
    v2_last_lunch: '{you} asked {who} a question in a car in {yr}. {who} said that they\'d had lunch.',
  },
  after: (s) => ({
    five: 'Five people put their hands up in a diner, and {you} was one of them, and that was the end of it.', three: 'It was put to a vote in a diner, and {you} said it out loud, and it was carried.', finished: 'A waitress asked {you} and four others if they\'d finished, and they had.',
    pie: 'It ended in a diner, by a show of hands, and one of the hands had died. {you.He} was there.', on: '{you} had lunch with four very old people, and nothing was decided.', sold: '{you} counted the hands in a diner, and was one short, and it had been paid for.',
    row: '{you} was at the lunch where the bread roll was thrown.', month: '{you} had lunch with four very old people, and nobody liked to say it.', bill: '{you} paid for a lunch in a diner once, and it came with a book.',
  } as Record<string, string>)[String(s.x.diner)],
});
