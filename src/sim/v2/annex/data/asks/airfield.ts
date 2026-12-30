// The Annex: the airfield. The eighties. Crates of boots and tinned milk go out to some brave people a long way off, from a field that's his, and
// for once the one who comes to see him is proud of something. The planes don't come back empty. It's a story in figures: at which lamp a plane
// stops, what a thing costs on a corner on the day after. He has to add it up by himself, and it comes out at somebody that he knows by name.
//
// The contact doesn't know either. That's the chapter in the hut, with the coffee, and everything before it is there so that it can be told.
import '../../../../cards/family/card';
import { Block, Bond, Esteem, Health, Heat, HoodHeat, Marker, Name, Owes, Slight, Written, type Does } from '../../../../cards/results';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart } from '../../../../directors/parts';
import { die } from '../../../../life';
import { befell, makeThing } from '../../../../things';
import type { Person, World } from '../../../../types';
import { isAlive } from '../../../../world';
import { mine } from '../../../kit';
import { Again, by, Contact, knownFrom, notIn, stranger, sum } from '../../../scenes/cast';
import { Deed, Marks, pastOf, said, Story, Then } from '../../../scenes/kit';
import { Earns, Noise } from '../../../scenes/results';
import { acquainted } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };
const cool = (s: Stage) => { const a = annexOf(s.w); if (a) a.stands = 'cool'; };
const neighbours = (w: World, p: Person) => Object.values(w.people).filter((q) => q.hood === p.hood && q.houseId !== p.houseId);

/** Four landings, out of {minder}'s book. A plane that's empty stops at the fourth lamp, or at the fifth when the grass is wet. One of them
 *  didn't, and which one it was is `odd`. It says "empty" beside all four. */
const ROWS = ['one', 'two', 'three', 'four'] as const, DAYS = ['The first landing', 'The second', 'The third', 'The fourth'], CRATES = ['forty', 'thirty-eight', 'forty', 'forty-one'];
const landings = (s: Stage) => { const odd = Math.max(0, ROWS.indexOf(String(s.x.odd) as typeof ROWS[number])), wet = (odd + 2) % 4;
  return ROWS.map((_, i) => `${DAYS[i]}. ${i === wet ? 'Grass wet' : 'Grass dry'}. Out: ${CRATES[i]} crates, off the ground at the seventh lamp. Back: empty. Stopped at the ${i === odd ? 'eighth' : i === wet ? 'fifth' : 'fourth'}.`).join('\n\n'); };
addWords({ airLandings: landings });

/** The neat copy. It's his, whatever becomes of the rough one. */
const book: Does = (s) => { if (!(s.w.things ?? []).some((t) => t.kind === 'annex_book' && t.gone === undefined)) makeThing(s.w, 'annex_book', 'An exercise book, in red ink', { owner: s.you, text: 'Every landing on a field upstate: what went out, what came back, and at which lamp it stopped.' }); };
const inBook = (t: string): Does => (s) => { const x = (s.w.things ?? []).find((q) => q.kind === 'annex_book' && q.gone === undefined); if (x) befell(s.w, x, t); };
const ticked: readonly Does[] = [new Marks('saw', 'yes'), new Name('cunning', 4), new Esteem('minder', 'v2_air_tick', 12), new Then('corner', [16, 26])];
const crossed: readonly Does[] = [new Marks('saw', 'yes'), new Then('corner', [16, 26])];
const CROSS = `{minder} wrote "See me" beside it, in red. You were already there, so {minder.he} told you.\n\nA plane with nothing in it stops at the fourth lamp, or the fifth in the wet. One of them had run on to the eighth. "So it was as heavy as when it went," {minder} said. "And whoever flew it told me empty."`;
const lamp = (k: typeof ROWS[number], say: string) => ({ say, hint: `[odd:${k}? Look at the lamps.|Look at the lamps.]`, goes: [
  { when: `odd:${k}`, does: ticked, ends: `You got a tick, in red ink, and {minder} doesn't give them away.\n\nA plane with nothing in it stops at the fourth lamp, or the fifth in the wet. That one had run on to the eighth. "It was as heavy as when it went," {minder} said. "I asked what was in it, and he whistled at me."` },
  { does: crossed, ends: CROSS },
] });

export const AIRFIELD = new Story('v2_a_airfield', {
  name: 'The Annex: the airfield', about: 'The eighties. Boots and tinned milk go out from a field of his. The planes don\'t come back empty.',
  years: [1982, 1989], rests: 80, first: 'field', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    minder: new Again('v2_a_faraway', 'won', new PersonPart({ roles: ['teacher'], life: false, age: [48, 82], also: (p, c, so) => stranger(c.w, p) && notIn('contact')(p, c, so) })),
    hurt: new Close([RING.siblings, RING.cousins, RING.nephews, RING.matesSiblings, RING.siblingsMates, RING.children, RING.childrensMates, RING.friends, RING.men, RING.mates, neighbours], { age: [20, 58], also: notIn('contact', 'minder') }),
  },
  later: {
    reporter: new PersonPart({ optional: true, roles: ['reporter'], age: [24, 66], also: (p, c, so) => stranger(c.w, p) && notIn('contact', 'minder', 'hurt')(p, c, so) }),
    odd: new NotePart((c) => c.rng.pick([...ROWS])),
    deals: new NotePart((c) => (mine(c.w)?.narcotics ? 'yes' : 'no')),
    far: new NotePart((c) => (pastOf(c.w, 'v2_a_faraway') ? 'yes' : 'no')),
    train: knownFrom('v2_a_faraway', 'won', 'minder'),
    small: sum(120), cut: sum(2600),
  },
  deeds: {
    gone: (s) => { const p = s.p('hurt'); if (isAlive(p)) die(s.c, p, 'an overdose'); },
  },
  chapters: {
    field: {
      stamp: 'A FLAT FIELD', art: 'car', mood: 'warm', size: 0.4, with: ['contact', 'minder'], meets: ['far'],
      title: 'Boots, and tinned milk',
      words: `{contact} has driven you upstate with the windows down, and has brought sandwiches. It's a field, with a hut and a windsock, and by the time that you've eaten it turns out to be yours. They'd like it to belong to somebody who doesn't answer letters.\n\nThere are some people a long way off, in the mountains at the end of a railway, who are being very brave with nothing on their feet. [far:yes? "You'll remember the railway," {contact.he} says.] So there'd be a plane, once a fortnight, at night. Boots would go out in it, and tinned milk.\n\n"I packed the first one myself," {contact} says.\n\nIn all this time {contact.he} has never told you what was in anything. {contact.He} has gone pink. {contact.He} holds up the lamp, to show you how they'd do it, and it's the middle of the day.`,
      answers: {
        yes: { say: `"They can have the field."`, hint: `It's worth a door. All that you'd have to do is not look.`, does: [did, new Bond('contact', 'v2_air_field', 12), writes('Lent us a field. Didn\'t ask what the milk was for.'), new Then('corner', [70, 110])], ends: `{contact} shook your hand, and then forgot that {contact.he} had, and did it again. The first one went up on the Thursday, at the seventh lamp, very heavy, and a lot of birds got out of the hedge.` },
        count: { say: `"They can have it. I'm putting somebody in the hut."`, hint: `{minder.name} taught arithmetic for thirty years, and would like some air.`, does: [did, new Marks('counted', 'yes'), new Esteem('minder', 'v2_air_hut', 10), new Bond('contact', 'v2_air_field', 8), writes('Lent us a field. There\'s a teacher in the hut, who counts.'), new Then('hut', [50, 70])], ends: `{contact} thought that it was a lovely idea.\n\n[train:yes? You've known {minder} since {minder.he} came off a boat with your address. {minder.He} said that {minder.he}'d once had some trouble over a sum about a train, and this would make a change.|{minder} went up on the bus with a primus stove, eleven exercise books and a bottle of red ink.] {minder.He} paced out the strip on the first day, and gave every lamp a number.` },
        look: { say: `Open a crate.`, hint: `{contact.He} would be hurt. You'd know.`, does: [did, new Marks('left', 'yes'), new Slight('contact', 'v2_air_opened', 4), has('Forty crates of boots, and all of them for the left foot.'), writes('Opened a crate, in front of me. It was boots. I could have said.'), new Then('corner', [70, 110])], ends: `It was boots. {contact} stood there with {contact.his} hands in {contact.his} pockets while you looked. They were good ones, and every one of them was for the left foot.\n\n"The others go by sea," {contact.he} said. "In case anything's stolen."` },
        no: { say: `"Not on my grass."`, hint: `They'll find another field. They wouldn't ask again for a good while.`, does: [new Slight('contact', 'v2_annex_no', 5), new Name('honour', 3), cool, new Heat(3), writes('Wouldn\'t lend us a field. I ate both the sandwiches.')], ends: `{contact} looked at the windsock for a bit. Then {contact.he} wrapped up what was left of the sandwiches, and drove you home, and talked about the road.\n\nYou got a parking ticket every day for five weeks. They'd found somebody else's field by then. You can hear it go over, on a Thursday, if the wind's right.` },
      },
    },
    hut: {
      stamp: 'A HUT, UPSTATE', art: 'paper', mood: 'plain', size: 0.5, with: ['minder'], broken: 'corner', meets: ['odd'],
      title: 'One of these is wrong',
      words: `{minder} does everything twice, rough and then neat. The hut smells of paraffin and red ink. There are nine lamps down the side of the strip, and {minder.he} has turned the book round so that you can read it.\n\n{airLandings}\n\n"I haven't corrected it," {minder} says. "I'd like to see if you can."`,
      answers: { one: lamp('one', `"The first."`), two: lamp('two', `"The second."`), three: lamp('three', `"The third."`), four: lamp('four', `"The fourth."`) },
    },
    corner: {
      stamp: 'YOUR OWN STREET', art: 'street', mood: 'dark', size: 0.7, with: ['hurt', 'contact'], broken: 'milk', meets: ['deals', 'small'],
      title: 'They call it milk',
      words: `[deals:yes? It's got cheap. You know to the dollar what it ought to be, because your own people sell it, and this isn't yours.|It's got cheap. You've always kept out of powder, and told anybody who'd listen why, so it was the barber who told you.] It's down by a third since the hedge was cut, and it's very good, and it's on every corner in {hurt.hood}. It goes down again on the day after a plane comes in.\n\n[saw:yes? You can put a lamp to every one of those days.] They've got a name for it on the street. Somebody saw a tin. They call it milk.\n\n{hurt} came by on Sunday, with {hurt.his} sleeves buttoned down. {hurt.He} has lost the job, and the good coat, and some of the weight that {hurt.he} was always going on about. {hurt.He} wanted a small loan. {hurt.He} was asleep in the chair before you'd found your wallet, with {hurt.his} mouth open, and the light on.`,
      answers: {
        hut: { say: `Drive {hurt} up to the hut tonight, and lock the car.`, hint: `There's a stove there, and {minder}, and nothing else for eleven miles.`, does: [new Marks('dry', 'yes'), new Health('hurt', 10), new Owes('hurt', 'v2_air_hut', 34), new Name('generosity', 4), new Marker('hurt', 'large', 'five weeks in a hut'), new Then('milk', [30, 40])], ends: `It took five weeks. {hurt.He} called {minder} everything that there is. {minder} had taught the third form, and had heard it.\n\nIn the fourth week {minder.he} gave {hurt.him} a page of sums, to stop {hurt.him} looking at {hurt.his} hands. {hurt.He} got nine of them right.` },
        wait: { say: `Go up to the field by yourself, and wait for the next one.`, hint: `{hurt} would still be in the chair.`, does: [new Name('cunning', 2), new Then('milk', [6, 14])], ends: `You put a coat over {hurt.him}, and turned the light off.\n\nThe grass was wet. You counted the lamps when it came in, and it went on past the fifth, and the sixth, and the seventh. It takes a lot of nothing to weigh that much.` },
        money: { say: `Give {hurt} the loan.`, hint: `It's what {hurt.he} asked you for.`, cost: 'small', booked: 'a loan, on a Sunday', does: [new Marks('lost', 'yes'), new Deed('gone', 9), new Name('honour', -3), new Then('milk', [24, 34])], ends: `{hurt.He} was very grateful. {hurt.He} said that it was only until Friday. {hurt.He} put on {hurt.his} jacket, and folded up the blanket that you'd put on {hurt.him}, and squared the corners.` },
        seller: {
          say: `Ask the nearest corner where it gets it.`, hint: `It goes by your nerve. They're not used to being asked.`, does: [new Then('milk', [6, 14])],
          goes: [
            { odds: by('nerve', 0.3), does: [new Name('menace', 4), new Block(4, 4), new Noise('jobs', 3), new Marks('van', 'yes')], ends: `It comes in a van, on a Friday, from upstate, they said, and they turned out all their pockets to show you that it was so. You had a look at the van. There was long grass caught up in the wheel arches, still green, and one of your own cowslips.` },
            { does: [new Health('you', -8), new Heat(4)], ends: `Somebody hit you with a bicycle pump. From where you were lying you could see under the van. There was long grass caught up in the wheel arches, still green.` },
          ],
        },
      },
    },
    milk: {
      stamp: 'TWO IN THE MORNING', art: 'table', mood: 'tense', size: 0.9, with: ['contact'], meets: ['reporter', 'cut'],
      title: 'It doesn\'t pour',
      words: `{contact} is making coffee on the ring in the hut. {contact.He} likes it up here. {contact.He} held the lamp for it to come in, and waved.\n\nA few tins always come back, because they've got a dent, and you can't send brave people a dented tin. So there's milk. {contact.He} makes two holes in the lid with a penknife, and tips it over your cup.\n\nIt doesn't pour.\n\n{contact.He} tips it up further. {contact.He} looks into the holes. {contact.He} puts a finger to one, and then {contact.he} looks at the finger for some time.\n\n"It's gone off," {contact.he} says, and opens another.\n\nThere are eleven of them in a row on the table by the time that {contact.he} stops. {contact.He} doesn't say anything. The coffee has boiled over, and neither of you gets up.`,
      answers: {
        book: { say: `Give {contact.him} {minder}'s book.`, hint: `Every landing, in red, with the lamps. {contact.He}'d take it upstairs.`, if: 'counted:yes', does: [new Bond('contact', 'v2_air_milk', 18), new Name('honour', 6), writes('I have been shown some figures. They add up.'), new Then('upstairs', [20, 40])], ends: `{contact.He} read it by the lamp, all of it, with one finger under the line. At the end {contact.he} went back to the first page and read who'd packed it.\n\nIn the morning {contact.he} washed out eleven tins, and dried them, and drove to the office with the book inside {contact.his} coat.` },
        tell: { say: `Tell {contact.him} about {hurt}.`, hint: `{contact.He} has only ever had it from the other end.`, if: 'hurt', does: [new Bond('contact', 'v2_air_milk', 14), new Name('honour', 4), writes('I have been told somebody\'s name.'), new Then('upstairs', [20, 40])], ends: `You told {contact.him} about the sleeves, and the coat, and the chair. {contact.He} asked what {hurt.his} other name was, and how {hurt.he} spelt it.\n\n"I'll take it upstairs," {contact.he} said. "They won't have known." {contact.He} said that three times on the way to the car.` },
        beans: { say: `"I'm having this ploughed in the morning."`, hint: `There'd be one more plane in the air, and nobody will have told it.`, does: [new Marks('beans', 'yes'), new Name('honour', 6), new Block(5), new Slight('contact', 'v2_air_ploughed', 3), has('Eleven tins, with two holes in each.'), writes('Has ploughed up the runway. It\'s going to be beans.'), new Then('gliders', [260, 400])], ends: `It took a man and a tractor until noon.\n\nThe next one came in on the Thursday, in the dark, with forty tins of milk that wouldn't have poured. It's still there. Whoever was in it walked away across the furrows, whistling, and nobody has ever sent for it. It's upside down, and the beans have gone up one wing.` },
        cut: { say: `"What's it worth, the whole table?"`, hint: `It's coming in whether you like it or not. It comes over your grass.`, does: [new Earns('cut', 1, 'the use of a field'), did, new Marks('took', 'yes'), new Name('honour', -14), new Slight('contact', 'v2_air_cut', 12), new Block(-6), new HoodHeat(5), has('Eleven tins, with two holes in each.'), writes('Has a share in the milk. I\'d thought that I was only wrong about the tins.')], ends: `{contact} looked at you, and went on looking. "I thought it was only the tins that I'd got wrong," {contact.he} said.\n\nThere's an envelope on the first of the month now, and it's a thick one. It smells of grass. {hurt} was at your door again on the Sunday, and you had somebody say that you were out.` },
        tail: { say: `Read {reporter} the number on the tail.`, hint: `It'd be the end of it. {contact} waved to it, with a lamp. It'd be the end of {contact.him} as well.`, if: 'reporter', does: [new Marks('told', 'yes'), new Name('honour', 8), new Block(6), new Marker('reporter', 'large', 'eleven characters off a tail'), new Slight('contact', 'v2_air_tail', 14), cool, new Written('The paper had the number off the tail of a plane, and a photograph of a tin of milk with two holes in the lid.', 'reporter', { weight: 3, public: true }), has('The number on a tail.'), writes('It has been in the paper. I\'ve been asked who held the lamp.'), new Then('gliders', [260, 400])], ends: `It was on the front page for nine days. A man with a great many ribbons on his chest told a committee that he couldn't recall, forty-one times. Somebody counted.\n\n{contact} was asked who'd held the lamp. {contact.He} said that {contact.he} had. {contact.He}'s the only one of them who said yes to anything.` },
      },
    },
    upstairs: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'tense', size: 0.7, with: ['contact'],
      title: 'It\'s complicated',
      words: `{contact} has a new coat. {contact.He} took it upstairs, all of it, and everybody was very concerned, and they've given {contact.him} a bigger desk.\n\n"It's complicated," {contact.he} says. The boots have to be paid for. Nobody would have chosen it. There are some very brave people out there, and it would be a pity if it all came to nothing because of a few tins. {contact.He} says it well. {contact.He} must have said it on the stairs.\n\n[counted:yes? The book has been mislaid.|They've asked {contact.him} to forget the name.] {contact.He}'s holding {contact.his} cup in both hands, and {contact.he} hasn't drunk any of it. You'd given it to {contact.him} black.\n\n"I did ask," {contact} says.`,
      answers: {
        rough: { say: `"That was the rough copy."`, hint: `{minder} does everything twice. The neat one's behind your flour.`, if: 'counted:yes', does: [book, new Marks('neat', 'yes'), new Name('cunning', 8), new Bond('contact', 'v2_air_rough', 22), did, has('An exercise book in red ink. Every landing, and at which lamp it stopped. It\'s the neat one.'), writes('There is a neat copy. I was so pleased that I had to look out of the window.'), new Then('gliders', [260, 400])], ends: `You put it on the table. It had a margin. {contact} didn't touch it. Then {contact.he} took off the new coat, and hung it on the back of the chair.\n\n"What would they have to do," {contact.he} said slowly, "for nobody to read that?" {contact.He} went and told them. There hasn't been a plane since the Thursday. They took back the desk.` },
        beans: { say: `"Then I'll be growing beans on it."`, hint: `They can be as complicated as they like, in somebody else's field.`, does: [new Marks('beans', 'yes'), new Name('honour', 6), new Block(5), new Esteem('contact', 'v2_air_ploughed', 6), writes('Has ploughed up the runway. It\'s going to be beans. I was asked to be cross.'), new Then('gliders', [260, 400])], ends: `"Beans," said {contact}, and nearly smiled, and put on the new coat. {contact.He} held the door for a moment. "You'll want to do it before Thursday," {contact.he} said.\n\nYou did it on the Wednesday. The one that came in on the Thursday is still there, upside down, and they've gone up one wing.` },
        drop: { say: `"Drink your coffee."`, hint: `{contact.He} did ask. So did you.`, does: [did, new Marks('took', 'no'), new Name('honour', -6), new Block(-5), new HoodHeat(4), new Slight('contact', 'v2_air_drop', 6), writes('Let it go. I\'d hoped that {he} wouldn\'t.')], ends: `{contact} drank it. {contact.He} said that it was very good coffee, and washed up the cup, and stood there drying it for a long time after it was dry.\n\nIt still comes over on a Thursday. It's down by a half on the corners. {contact} has never told you again what was in anything.` },
      },
    },
    gliders: {
      stamp: 'A FLAT FIELD', art: 'car', mood: 'warm', size: 0.5, with: ['minder'],
      brings: (c, x): Cast => ({ well: x.dry === 'yes' && isAlive(c.w.people[Number(x.hurt)]) ? 'yes' : 'no' }),
      title: 'Up, down, nothing',
      words: `Some people have asked for the use of the field on Sundays. They've got a club, and a flask, and two gliders. [beans:yes? They land between the beans, very carefully, and they have to go round the other one.] They go up with nothing in them, and they come down with nothing in them.\n\n[well:yes? {hurt} has the hut now. {hurt.He} went up there for five weeks, and that was the year before. {hurt.He} writes it in the book every time: up, down, nothing. {minder} comes on the bus on the last Sunday of the month, and goes through it in red.|{minder} still writes it in the book, every time, rough and then neat. Up, down, nothing.]\n\nYou've brought sandwiches.`,
      answers: {
        up: { say: `Go up in one.`, hint: `There's no engine. They say that that's the good part.`, does: [new Esteem('minder', 'v2_air_tick', 6), inBook('The last line says: up, down, one passenger, nothing to declare.'), new Name('honour', 2)], ends: `There's no noise at all. You could see the lamps, all nine of them, and the road, and quite a lot of the state. You came down at the third.\n\n{minder} wrote it in. "One passenger," {minder.he} said. "Heavier than {you.he} looks."` },
        read: { say: `Ask to see the book.`, hint: `There's a page near the front that you still know by heart.`, does: [book, inBook('Somebody read it on a Sunday, from the beginning, and gave it back.'), new Bond('minder', 'v2_air_hut', 10)], ends: `It goes on for eleven pages, in red, and at the last landing there's a line ruled under it, twice. After that it's Sundays.\n\n[well:yes? On one of them {hurt} had put "nothing" with three t's. "See me," it said beside it.|You turned over, and turned over, and it was nothing all the way to the end.]` },
        sit: { say: `Eat your sandwiches.`, hint: `It's Sunday.`, does: [new Health('you', 3)], ends: `One of them went over very low, and its shadow went over the hut, and the hedge, and you. The birds stayed where they were.` },
      },
    },
  },
  memories: {
    v2_air_field: '{who} lent {you} a field in {yr}, and {you} held the lamp.',
    v2_air_opened: '{who} opened a crate in front of {you} in {yr}, and it was boots.',
    v2_air_hut: '{who} drove up to the hut with {you} in {yr}.',
    v2_air_tick: '{who} looked at a page of {your} figures in {yr}, and saw it.',
    v2_air_milk: '{who} was there in {yr}, at two in the morning, when it didn\'t pour.',
    v2_air_ploughed: '{who} ploughed up the runway in {yr}, and planted beans.',
    v2_air_cut: '{who} saw what was in the tins, in {yr}, and asked {you} what it was worth.',
    v2_air_tail: '{who} read a newspaper the number on a tail in {yr}, and {you} said who had held the lamp.',
    v2_air_rough: '{who} told {you} in {yr} that that was the rough copy.',
    v2_air_drop: '{who} told {you} in {yr} to drink {your} coffee, and {you} did.',
  },
  after: (s) => (s.holds(said('field:no')) ? undefined : s.holds('took:yes') ? undefined : s.holds('neat:yes') ? '{you} once stopped an air force with an exercise book. It was the neat copy.' : s.holds('told:yes') ? '{you} read somebody the number off the tail of a plane, and a man with ribbons on couldn\'t recall it, forty-one times.' : s.holds('beans:yes') ? '{you} grew beans on a runway once, with an aeroplane in them.' : '{you} lent the government a field for some boots. They came back as something else.'),
  fades: 'The windsock has gone from the field. Nobody has asked for it back, and nobody has said what it was for.',
});
