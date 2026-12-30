// The Annex: a long way away. 1961. A general in a hot country with one railway is to be dead, and nobody is to have asked for it. They've
// tried a pen, a pair of shoes and a cake, and they're embarrassed about it. For two chapters it's a farce: whoever he sends is beaten by the
// cards, by the sea or by the man's good manners. Then the people who were in the room begin to fall off things, and there was one cup too many.
//
// What nobody knows until the last chapter is that nothing was ever wrong with the cake. The old chemist couldn't do it, and never said so.
// Everything before that has to agree with it: whoever eats a peppermint is well, and the General's brothers-in-law are too.
import '../../../../cards/family/card';
import { Bond, Dread, Gain, Health, Heat, Marker, Name, Owes, Slight, Standing, Written, type Does } from '../../../../cards/results';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../../directors/parts';
import { die } from '../../../../life';
import { befell, makeThing } from '../../../../things';
import { nm } from '../../../../text';
import type { Person, World } from '../../../../types';
import { age, chron, isAlive, skill, type Ctx } from '../../../../world';
import { free, me } from '../../../kit';
import { arrival, Contact, notIn, stranger, sum } from '../../../scenes/cast';
import { Deed, Marks, metIn, said, Story, Then } from '../../../scenes/kit';
import { acquainted, contactFor } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
/** It's worth a door, whatever they think that it was. */
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };
const NUMBER: Record<number, string> = { 2: 'two', 5: 'five', 11: 'eleven', 12: 'twelve' };
const left = (s: Stage) => NUMBER[s.n('mints') || 12] ?? 'some';
const upstairs = (s: Stage) => s.holds('up:yes');
addWords({ farCups: (s) => (upstairs(s) ? 'seven' : 'six'), farHeads: (s) => (upstairs(s) ? 'six' : 'five'), farLeft: left });

const theTin = (s: Stage) => (s.w.things ?? []).find((t) => t.kind === 'annex_tin' && t.gone === undefined);
/** The tin is his from now on, and stays in the house whatever comes of the rest. */
const tin: Does = (s) => { if (!theTin(s)) makeThing(s.w, 'annex_tin', 'A tin of peppermints, one of which is something else', { owner: s.you, text: 'A chemist handed it across a green tablecloth, and said which one it was.' }); new Marks('tin', 'yes').run(s); };
const tinSays = (t: string): Does => (s) => { const x = theTin(s); if (x) befell(s.w, x, t); };
const abroad = (days: number): Does => (s) => { const p = s.p('hand'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + days, why: 'a sea voyage', where: 'a hot country with one railway' }; };
const home: Does = (s) => { const p = s.p('hand'); if (p) p.away = undefined; };
/** What has begun to happen while everybody's still laughing, and the night that somebody rings the bell. */
const quiet: readonly Does[] = [new Deed('ground', 80), new Deed('brakes', 118), new Deed('reservoir', 150), new Deed('roof', 206), new Then('bell', [226, 340])];
const falls = (s: Stage, key: string, how: string, line: (p: Person) => string) => { const p = s.p(key); if (!isAlive(p)) return; die(s.c, p, how); chron(s.w, { kind: 'death', text: line(p), people: [p.id], houses: [p.houseId], weight: 2, public: true }); };
const ground = (s: Stage) => falls(s, 'chemist', 'a fall', (p) => `${nm(p)}, a retired chemist, fell down the stairs at home on Sunday, and wasn't found until there were two bottles of milk at the door. The flat is on the ground floor.`);
const reservoir = (s: Stage) => falls(s, 'rail', 'drowned', (p) => `A car was found in the reservoir with ${nm(p)} at the wheel, who used to own a railway. Nobody who knew him had ever seen him drive.`);
const roof = (s: Stage) => falls(s, 'chief', 'a fall', (p) => `${nm(p)}, who worked for the government, fell from the roof of the main post office. The police think that ${p.sex === 'm' ? 'he' : 'she'} had gone up to look at the view.`);
/** A teacher, off the Thursday train. Other stories know them as the part `won`. */
const won = new Marks('won', (s) => arrival(s.c, { role: 'teacher', heritage: s.you.heritage, ages: [29, 37] }));
const later: readonly [number, number] = [1100, 1600];
const TWELVE = `"There are {farLeft} left in it," you said. "One of them isn't a peppermint. If I fall down my stairs, somebody will put one in the post to you every Monday." {guest.He} asked which one it was. You said that {chemist} was the only person who knew, and {chemist.he}'d fallen down {chemist.his}. {guest} held on to the banister all the way to the street.`;
const caught: readonly Does[] = [new Marks('knows', 'yes'), new Dread('guest', 'v2_far_tin', 34), new Marker('guest', 'large', 'a tin of peppermints, by the coats'), new Name('cunning', 8), new Bond('contact', 'v2_far_couch', 24), did, has('Whose the last cup was. The bill from a lunch, folded into a boat.'), writes('Took a tin of peppermints to a lunch. Nobody has fallen off anything since.'), tinSays('It was shown to somebody by the coats at the Harbour Club.'), new Then('birthday', later)];
/** The wrong one. It costs somebody a life, and he finds out whose cup it was from what's left on the cloth. */
const wrong: readonly Does[] = [new Marks('knows', 'yes'), new Standing(-3), new Deed('steps', 12), has('Whose the last cup was. The bill from a lunch, folded into a boat.'), new Then('birthday', later)];
const OFFICES = ['judge', 'politician', 'official', 'editor', 'prosecutor'] as const;
const worthy = (...not: string[]) => new PersonPart({ optional: true, life: false, roles: OFFICES, age: [44, 82], also: (p, c, so) => stranger(c.w, p) && notIn('hand', 'contact', 'chief', 'chemist', 'rail', ...not)(p, c, so), better: (p) => (p.tier === 'full' ? 6 : 1) });
/** Whoever would do, if he has nobody at all: somebody from his own street. */
const neighbours = (w: World, p: Person) => Object.values(w.people).filter((q) => q.hood === p.hood && q.houseId !== p.houseId);

/** The people who were round the table: the head of the office, the one who made the cake, and the one whose railway it was. */
const room = (c: Ctx, x: Cast): Cast => {
  if (x.chief !== undefined) return {};
  const { w } = c, had = metIn(w, 'v2_barrels', 'chemist'), old = had === undefined ? undefined : w.people[had];
  return { chief: arrival(c, { role: 'official', ages: [52, 61] }), chemist: old && free(w, old) && age(w, old) < 88 ? old.id : arrival(c, { role: 'retired', ages: [68, 77] }), rail: arrival(c, { role: 'retired', ages: [66, 74], sex: 'm' }) };
};

export const FARAWAY = new Story('v2_a_faraway', {
  name: 'The Annex: a long way away', about: '1961. Somebody is to be dead a long way off, and nobody is to have asked for it. They\'ve tried a cake.',
  years: [1960, 1964], rests: 80, first: 'stairs', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    hand: new Close([RING.men, RING.siblings, RING.cousins, RING.nephews, RING.matesSiblings, RING.friends, RING.mates, neighbours], { age: [20, 62], also: notIn('contact') }),
  },
  later: {
    chief: new Later(), chemist: new Later(), rail: new Later(), dentist: new Later(), won: new Later(),
    guest: worthy(), one: worthy('guest'), two: worthy('guest', 'one'),
    reporter: new PersonPart({ optional: true, roles: ['reporter'], age: [24, 66], also: (p, c, so) => stranger(c.w, p) && notIn('hand', 'contact', 'guest')(p, c, so) }),
    high: new NotePart((c) => (['boss', 'underboss', 'consigliere', 'capo'].includes(me(c.w).rank) ? 'yes' : 'no')),
    loan: sum(320), stone: sum(240),
  },
  doors: { wire: (s) => (isAlive(s.p('hand')) ? 'cards' : 'bell'), deck: (s) => (isAlive(s.p('hand')) ? 'green' : 'bell') },
  deeds: {
    ground,
    brakes: (s) => { const p = s.p('hand'); if (!upstairs(s) || !free(s.w, p)) return; new Marks('hurt', 'yes').run(s); new Health('hand', -22).run(s); chron(s.w, { kind: 'life', text: `The brakes went on ${nm(p!)}'s car at the bottom of the hill, and it stopped inside a shop that sells wedding dresses.`, people: [p!.id], houses: [p!.houseId], weight: 2, public: true }); },
    reservoir, roof,
    steps: (s) => falls(s, 'contact', 'a fall', (p) => `${nm(p)}, a clerk, was found at the bottom of the steps by the ferry. There had been a paper bag of bread, and the gulls had had it.`),
  },
  chapters: {
    stairs: {
      stamp: 'OVER A SHOP', art: 'door', mood: 'plain', size: 0.4, with: ['contact', 'hand'],
      title: 'You needn\'t come up',
      words: `People aren't asked up to the office, as a rule. The shop under it still has one umbrella in the window. The rest is luggage. {contact} is on the pavement without a hat, and has been there for some time. {hand.name}, your {hand.kin}, drove you over, and is waiting in the car.\n\n"It's an hour," {contact.he} says. "There's coffee. [high:yes? You've had people doing what you want for years, and nobody has ever been able to say what it was that you asked. They'd like to know how it's done.|You know people who know people, and you've never been asked up. They'd like to meet you.]" {contact.He} looks up at the first-floor window. The blind's drawn.\n\n"You needn't come up, you know," {contact.he} says. {contact.He} has never said that to you before.`,
      answers: {
        up: { say: `Go up, and take {hand} with you.`, hint: `{hand.He}'s been in the car since nine, and hasn't had anything to eat.`, does: [new Marks('up', 'yes'), new Then('cake')], ends: `The stairs have had new lino, and somebody has got it wrong at the turn. {contact} went first. Halfway up {contact.he} stopped as if {contact.he}'d forgotten something, and then went on.` },
        alone: { say: `"You stay with the car," you tell {hand}.`, hint: `Whatever it is, {hand.he}'ll only have it from you.`, does: [new Marks('up', 'no'), new Then('cake')], ends: `{hand} said that {hand.he} hadn't had any breakfast. You went up by yourself. At the turn of the stairs {contact} stopped, and looked back down at the street door, and then went on.` },
        no: { say: `"Then I won't."`, hint: `It's the only day that you'll be able to say it.`, does: [writes('Was asked up, and wouldn\'t come. I\'d have done the same.'), new Heat(3), new Name('cunning', 3), new Then('spare', [240, 360])], ends: `"Good," {contact.he} said, and went in, and you heard {contact.him} going up, one stair at a time.\n\nFor six weeks your post came late. When it came it had been opened, and stuck down again by somebody who was cross.` },
      },
    },
    cake: {
      stamp: 'OVER A SHOP', art: 'table', mood: 'light', size: 0.6, with: ['contact', 'hand'], meets: ['high'],
      brings: room,
      title: 'They wondered how you\'d put it',
      words: `There's a green cloth, {farCups} cups, and one teaspoon that goes round. {chief} runs the office. {chief.He} can't abide heights, so the blind's down, and you're one floor up. {chemist} is the chemist. {chemist.He} lives on the ground floor at home, and two people had to help {chemist.him} with the stairs. {rail.name} came in a cab. He never learned to drive, because he always had a train.\n\nIt's in a hot country, that train, and it's the only one that they've got. A general took it off him. It goes up into the mountains on Thursdays, full, and it comes down empty. {rail} stops, and stirs, and passes the spoon.\n\nThey've sent the General a pen, with something in the ink, and a pair of shoes, with something in the heel. He wrote to say how well they fitted.\n\n"And the cake," says {chemist}. "It was a very good cake. Nobody has said so."[up:yes?  {hand} asks if there's any left.]\n\n"It would want somebody with a clean conscience," {chief} tells the teaspoon, "and a steady hand. Nobody's asking. We only wondered how you people would put it."\n\nThere are {farHeads} of you. Somebody drank out of the last cup and went before you came. There's a cigar band in the saucer, folded into a very small boat.`,
      answers: {
        send: { say: `"{hand} has a clean conscience. And steady hands."`, hint: `{hand.He}'d have to hand it to the man, at table. [up:yes? {hand.He}'s sitting beside you, and has gone quiet.|{hand.He}'s down in the car, and doesn't know yet.]`, does: [tin, new Marks('mints', () => 2), did, writes('Lent us somebody with a clean conscience.'), abroad(60), new Then('wire', [38, 55])], ends: `{chemist} gave you a tin. Eleven of them were peppermints, {chemist.he} said, and the one by the hinge wasn't.\n\n[up:yes? {hand} held it up to {hand.his} ear and shook it, to see if it was full. Nobody spoke for a while after that.|You took it down to {hand} in the car, who held it up to {hand.his} ear and shook it, to see if it was full.] {hand.He} sails on Saturday.` },
        nobody: { say: `"I've got just the person."`, hint: `You haven't got anybody. To check, they'd have to ask.`, does: [tin, new Marks('stove', 'yes'), new Name('cunning', 3), did, new Then('reports', [55, 75])], ends: `"What's his name?" {chief} said. You were looking at the stove. "Walter," you said. "Walter Stove."\n\n{contact} wrote it down, and then {contact.he} looked at the stove as well. {chemist} gave you a tin for him. Eleven were peppermints, {chemist.he} said, and the one by the hinge wasn't. You put it in your pocket and went down the stairs, and by the street nobody could have said which one that was.` },
        sick: { say: `Say that {hand} will go, and tell {hand.him} to be sick on the boat.`, hint: `Nobody was ever blamed for the sea.`, does: [tin, new Marks('mints', () => 5), did, abroad(40), new Then('deck', [24, 38])], ends: `{chemist} gave you a tin. Eleven of them were peppermints, {chemist.he} said, and the one by the hinge wasn't. {hand} held it up to {hand.his} ear and shook it, to see if it was full.\n\nYou told {hand.him} about the rail at the back of the boat. {hand.He} said that {hand.he} was never sick. You said that {hand.he} would be.` },
        tell: { say: `Say that you'll see to it, and write to the General.`, hint: `His address is on the letter about the shoes.`, does: [tin, new Marks('mints', () => 11), new Marks('told', 'yes'), did, new Then('medal', [50, 80])], ends: `{chemist} gave you a tin. Eleven of them were peppermints, {chemist.he} said, and the one by the hinge wasn't. While they were looking for the teaspoon you took the letter about the shoes as well. The General has beautiful handwriting.\n\nYou wrote to him that night, and you put the tin in with it.` },
        no: { say: `"We'd say that he looks tired. Then we'd go home."`, hint: `It's an answer, and nobody would have to go anywhere. You'll still have heard the question.`, does: [new Marks('tin', 'no'), writes('Was asked how it\'s put. We\'re all saying "tired" now.'), new Name('honour', 3), ...quiet], ends: `"Tired," said {chief}, and wrote it down, and showed it to the others. They thanked you for coming. {contact} walked you to the street.\n\nYou'd got as far as the corner before it struck you that everybody else in that room had been given something to do.` },
      },
    },
    cards: {
      stamp: 'A WIRE', art: 'envelope', mood: 'light', size: 0.6, brings: room, opens: [new Marks('owes', 'yes')],
      title: 'HE LOSES ON PURPOSE STOP',
      words: `HE PLAYS CARDS STOP HE LOSES ON PURPOSE STOP WHAT DO I DO\n\nThat's from {hand}, and there was a letter behind it, nine pages, from a hotel with one fan. The General sits down with {hand.him} every night after dinner. He loses, and writes it in a little book, and never pays. He owes the whole dining room. "Every one of them was sent here to do it," {hand} writes, "and he owes them all so much that they take turns to taste his dinner."\n\nHe's had ten of the peppermints. He'd like to know where you get them.\n\nThere's a train, too. It goes up on a Thursday with a face at every window, and on the Friday it comes down with the windows open, to air. Nobody at breakfast will talk about it. {hand} has asked.`,
      answers: {
        last: { say: `GIVE HIM THE OTHER TWO STOP`, hint: `It's what {hand.he} was sent for. One of the two isn't a peppermint.`, does: [home, new Slight('hand', 'v2_far_sent', 10), new Name('menace', 3), writes('Got through ten of the twelve. The General never takes the last of anything.'), tinSays('The General had ten of them, and closed the lid himself.'), ...quiet], ends: `{hand} put the tin down by the General's plate, and couldn't feel {hand.his} own feet. The General looked at the two that were left, and closed the lid, and pushed it back. One never takes the last of anything, he said. His mother had been firm about it.\n\n{hand} was on the boat by dark. {hand.He} says that {hand.he}'d have done it. {hand.He} has said so a good many times.` },
        thursday: {
          say: `PLAY HIM FOR THURSDAY STOP`, hint: `Every time, he loses. It goes by how well {hand} can look bored.`, does: [home, tinSays('The General had ten of them, over cards.'), ...quiet],
          goes: [
            { odds: (s) => { const p = s.p('hand'); return p ? Math.min(0.85, 0.35 + skill(p, 'discretion') * 0.02 + skill(p, 'cunning') * 0.02) : 0.4; }, does: [won, new Marks('train', 'yes'), new Owes('won', 'v2_far_thursday', 40), new Bond('won', 'v2_far_thursday', 30, 'hand'), new Name('honour', 6), new Name('generosity', 4), writes('Won a Thursday off the General at cards. We don\'t know where to file it.'), new Written('{you} is said to have won a day of the week at cards, from a general, by wire.', () => [], { weight: 2 })], ends: `He lost it. He wrote it down in the little book: one Thursday. The train went up that week with {hand} on it, in a seat by the window, and a man to sweep. Two hundred people walked home from the station.\n\nOne of them came back on the boat with {hand.him}, a teacher called {won.name}, who'd given it to a class as a sum: a train goes up with two hundred on it, and comes down with none. It was only the one Thursday. The General had been careful about that.` },
            { does: [writes('Asked the General for a Thursday, and didn\'t get it.')], ends: `The General stopped looking at the cards and looked at {hand}'s hands. Then he won. It was the only time that he'd won all month. "You see?" he said. "I can."\n\n{hand} watched the train go up from the steps of the hotel. {hand.He} came home on the Saturday, and {hand.he} won't play cards.` },
          ],
        },
        back: { say: `COME HOME STOP`, hint: `There's a boat on Saturday. You'd think of something to tell them.`, does: [home, new Bond('hand', 'v2_far_home', 10), writes('Got nearer than anybody has, and came back with the tin.'), tinSays('It went a long way in somebody\'s pocket, and came home with two in it.'), ...quiet], ends: `{hand.He} came down the gangway in a straw hat, with two peppermints and the names of everybody at breakfast. {chief} was very nice about it. Nobody had ever got so near, and brought the tin back.\n\n"He told me how he does it," {hand} said in the car. "You borrow from anybody who might want you dead. Then they've got to look after you."` },
      },
    },
    reports: {
      stamp: 'YOUR KITCHEN', art: 'paper', mood: 'light', size: 0.5, with: ['contact'], broken: 'bell', brings: room,
      title: 'Walter Stove is being very careful',
      words: `Walter Stove has been out there for two months, and he's the best man that they've ever had. You write him on the first of the month, at the kitchen table, out of an atlas and a calendar from a fruit company. He doesn't trust the water. In the last one he thought that he'd been followed, and {chief} didn't sleep.\n\nThey've put him in for a pension. {chemist} has knitted him a cardigan, for the evenings. Now there's a form, because there's always a form. It has fourteen questions on it, and the first is what the General has for breakfast.\n\n{contact} has brought it round, and stands there while you read it. "He writes very like you," {contact.he} says.`,
      answers: {
        on: { say: `Fill it in.`, hint: `As long as he's careful, nobody will send for anybody else.`, does: [new Name('cunning', 5), writes('Walter Stove is the best man that we\'ve ever had. I\'ve seen the stove.'), ...quiet], ends: `"Eggs," you wrote, and then you worried about it all night. By Friday everybody in the office knew about the eggs. {chief} said that you could tell a great deal about a man from that.\n\nYou've bought another atlas. The first one had a railway in the wrong place.` },
        dead: { say: `Write that he was last seen on a Thursday, getting on the train.`, hint: `Then there'd be no more forms.`, does: [new Marks('stove', 'dead'), new Name('honour', -2), writes('We have lost Walter Stove. There\'s a hook in the hall that nobody uses.'), ...quiet], ends: `They stood up for a minute, in the office, with the teaspoon on the table. There's a hook in the hall with nothing on it, and a card over it with his name. {chemist} wouldn't have the cardigan unpicked.\n\n{contact} told you all that, and thanked you, and didn't look at the stove.` },
        truth: { say: `"{contact}, there isn't any Walter."`, hint: `{contact.He} could lose {contact.his} job for knowing it.`, does: [new Marks('stove', 'ours'), new Bond('contact', 'v2_far_stove', 18), writes('Walter Stove is the best man that we\'ve ever had. I\'ve seen the stove.'), has('Walter Stove\'s pension, and what he has for breakfast.'), ...quiet], ends: `"No," {contact.he} said. "I looked at the stove as well."\n\n{contact.He} sat down and turned the form round. As long as they'd got Walter, {contact.he} said, nobody would have to ask anybody real. Then {contact.he} asked what you thought that he'd have for breakfast, and you did it together. It took until two in the morning, and {contact.he} washed up.` },
      },
    },
    green: {
      stamp: 'THE FERRY SHED', art: 'piers', mood: 'light', size: 0.5, with: ['hand'], broken: 'bell',
      brings: (c, x): Cast => ({ ...room(c, x), ...(x.dentist !== undefined ? {} : { dentist: arrival(c, { role: 'doctor', ages: [40, 56], sex: 'm' }) }) }),
      opens: [home],
      title: 'Four of them, at one rail',
      words: `{hand} is home, and {hand.he}'s the colour of a lime. You'd told {hand.him} to be sick on the boat, so {hand.he} was, at the rail at the back, where people go. There were three others at it. By the second night they'd got talking.\n\nThere was a dentist, {dentist.name}, who'd been told to be sick by his wife. There was a man with a sample case who'd had it from his lawyer. All four of them had something in their pocket for the General, and none of them got off. They're going to have a dinner, once a year.\n\nSomebody at the rail had said that peppermint was good for it. {hand} had eaten seven before {hand.he} thought. There are five left.\n\nThe office would like a report.`,
      answers: {
        balcony: { say: `"{hand.He} could see the man's balcony."`, hint: `You can, from the boat. It isn't a lie.`, does: [new Marks('near', 'yes'), new Name('cunning', 3), writes('Got within sight of the balcony. Nobody had before.'), ...quiet], ends: `"His balcony," said {chief}, and had everybody write it down.\n\nIt's the nearest that they've ever been. They'd like {hand} to go again when {hand.he}'s stronger, and {hand.he} has bought {hand.self} a bucket.` },
        sick: { say: `"{hand.He} was sick."`, hint: `It's short, and it's so.`, does: [new Name('honour', 3), writes('The man that we were lent was sick. So were two of ours.'), ...quiet], ends: `{chief} read it out, and then nobody round the table would look at anybody. It turned out that two of the other three had been theirs as well.` },
        dentist: { say: `"I'd like to meet that dentist."`, hint: `Somebody sent him too.`, does: [new Marks('teeth', 'yes'), new Name('cunning', 4), new Bond('dentist', 'v2_far_rail', 10, 'hand'), writes('The man that we were lent was sick. So were two of ours.'), ...quiet], ends: `He came to dinner with his wife, who'd been right about the boat. He'd never been told the name of whoever sent him. It was somebody important, at a club, who'd folded the bill into a little boat while they talked.\n\n"I'd know the teeth, though," {dentist} said. "Upper left, two gold ones. It's beautiful work. I'd know them anywhere, if I could get a good laugh out of them."` },
      },
    },
    medal: {
      stamp: 'A CRATE', art: 'crane', mood: 'light', size: 0.6, brings: room, opens: [new Marks('owes', 'yes')],
      title: 'The Order of the Railway',
      words: `It's a crate with a locomotive stencilled on it, and it takes two men to get it up your stairs. There's straw, and some mangoes that didn't live, and a medal the size of a saucer. It's the Order of the Railway, Second Class. He has the First Class himself.\n\n"My friend," says the letter, in that handwriting. "I gave the pen to one of my brothers-in-law, and the shoes to the other. They're both very well, I'm sorry to say. The cake went to my wife's mother, who has asked for the recipe. I've had one of your peppermints, because I was curious, and I return the rest.\n\n"When somebody would like you dead, borrow money from him. I owe everybody. They light candles for me. What would you like to be owed?"`,
      answers: {
        thursday: {
          say: `"A Thursday. The one with the train."`, hint: `It goes up full, and it comes down empty. He'll have to think that it's a joke.`, does: quiet,
          goes: [
            { odds: (s) => Math.min(0.85, 0.35 + skill(s.you, 'presence') * 0.035), does: [won, new Marks('train', 'yes'), new Owes('won', 'v2_far_thursday', 40), new Name('honour', 6), new Name('generosity', 4), writes('Has a medal from somebody that we don\'t know. We can\'t think how.'), new Written('{you} was given a day of the week by a general, and has a photograph of it.', () => [], { weight: 2 })], ends: `It was a month before he answered. He'd thought it a very odd thing to want, he wrote, when he'd been going to give you a horse. There was a photograph with it, of a platform with nobody on it.\n\nThe week after that a teacher called {won.name} got off a boat with one bag and your address. {won.He}'d given it to a class as a sum: a train goes up with two hundred on it, and comes down with none.` },
            { does: [writes('Has two medals from somebody that we don\'t know. We can\'t think how.')], ends: `He wrote that he couldn't think what you meant. He sent you the First Class, by the next boat, in a crate that somebody had lined with old timetables. On every one of them the Thursdays had been cut out.` },
          ],
        },
        nothing: { say: `"Nothing. I'd sooner that you went on owing it."`, hint: `He never pays. You'd be somebody that he has to be nice to, for once.`, does: [new Marks('book', 'yes'), new Name('cunning', 6), writes('Has a medal from somebody that we don\'t know. We can\'t think how.'), ...quiet], ends: `He was delighted. Nobody had ever thought of it before. On the first of every month there's a card now, with a locomotive on it, to say that he hasn't forgotten and you won't be getting it.` },
        contact: { say: `Show the letter to {contact}.`, hint: `{contact.He}'d know what you did, and {contact.he}'d know about the brothers-in-law.`, if: 'contact', does: [new Marks('shared', 'yes'), new Bond('contact', 'v2_far_letter', 18), has('A letter from a general, about a cake.'), writes('The General knows about the peppermints. Nobody can think how.'), ...quiet], ends: `{contact} read it standing up, and then {contact.he} sat down and read it again. "She asked for the recipe," {contact.he} said, and {contact.he} laughed until you had to get {contact.him} some water.\n\nThen {contact.he} put the letter in your stove, and watched it until it had gone. "I never saw that," {contact.he} said. "You might take the medal off the wall."` },
      },
    },
    bell: {
      stamp: 'TWENTY TO THREE', art: 'door', mood: 'dark', size: 0.8, with: ['contact'], broken: 'birthday', brings: room, meets: ['guest', 'reporter', 'loan'],
      // the bell can be reached by a shorter road, if whoever was sent has died. By the time that it rings, these three have
      opens: [ground, reservoir, roof],
      title: 'Somebody has rung the bell',
      words: `It's {contact}. {contact.He} has never rung it before. {contact.He}'s always been sitting there when you came in.\n\n{contact.He} doesn't sit. {contact.He} counts them off along the backs of your kitchen chairs. {chemist} fell down the stairs at home. {chemist.He} lived on the ground floor. {rail} drove into the reservoir. He never learned to drive. On Tuesday {chief} went off the roof of the post office, where {chief.he}'d gone to look at the view.[hurt:yes?  You'd thought that {hand}'s brakes were only {hand}'s brakes.]\n\n[tin:no? {contact.He} has put a tin on the table. Eleven of them are peppermints, {contact.he} says, and one isn't, and it was all that there was in {chemist}'s desk. ]"I did the washing-up that day," {contact} says. "There were {farCups} cups."`,
      answers: {
        lunch: { say: `"Who drank out of the last one?"`, hint: `{contact.He} was never told. {contact.He} knows where they have lunch.`, does: [tin, new Bond('contact', 'v2_far_couch', 16), new Then('lunch', [6, 24])], ends: `One isn't told, {contact.he} said. But nobody else gets up those stairs except the committee that signs for the coal. There are six of them, and they have lunch upstairs at the Harbour Club on the first Friday of the month. {contact.He}'d never been asked.\n\n{contact.He} slept on your couch with {contact.his} shoes on. In the morning every cup that you own had been washed.` },
        stove: { say: `"Walter Stove's still out there."`, hint: `There are six on the committee. They've never seen him, and he knows all of them.`, if: 'stove:yes,ours,dead', does: [tin, did, new Name('cunning', 8), new Bond('contact', 'v2_far_stove', 22), writes('Walter Stove has written to the whole committee. He writes very like somebody.'), new Marks('cards', 'yes'), new Then('birthday', later)], ends: `[stove:dead? {contact} said that he was dead. You said that it hadn't stopped him yet.|{contact} sat down, for the first time that night.] You wrote them between you, one for each of the committee.\n\n"I hear that there's been trouble with stairs. I'm quite well. I've written it all down, in case I stop. W. Stove." They went off in the pockets of anybody who was going anywhere, and the stamps were from six different countries. One of the committee has moved to a bungalow. Nobody else has fallen off anything.` },
        owe: { say: `"I'd like to borrow some money."`, hint: `The General's still alive. There are six on the committee, and any one of them will do.`, if: 'owes:yes', does: [tin, new Gain('loan'), new Marks('knows', 'yes'), new Slight('guest', 'v2_far_loan', 8), new Marker('guest', 'small', 'a handrail, already paid for'), new Name('cunning', 8), did, has('Six loans, from six members of one committee, and none of them called in.'), writes('Owes money to the entire committee. They ask after {his} health.'), new Then('birthday', later)], ends: `You borrowed from all six of them, over their own lunch, and none of them could say no in front of the others. Then you didn't pay. They write to you every quarter now, to ask how you are.\n\nIn the third week a man came and put a handrail on your stairs. It had been paid for already. {contact} asked him who by, and wrote it down: {guest.name}.` },
        paper: { say: `"Then let's tell everybody."`, hint: `Nobody gets pushed for a thing that's been in the paper. {contact.He} won't have a job.`, if: 'reporter', does: [tin, new Marks('page', 'yes'), new Name('honour', 6), new Slight('contact', 'v2_far_page', 6), new Written('The paper had six lines on a room over a luggage shop, and a cake.', 'reporter', { weight: 2, public: true }), (s) => { const a = annexOf(s.w), was = s.p('contact'); if (!a || !was) return; const p = contactFor(s.c); a.contact = p.id; a.since = s.w.day; written(s.w, `${nm(was)} left the drawer to ${nm(p)}, and went to Weights and Measures.`); }, new Then('birthday', later)], ends: `{reporter.name}, of the paper, had it for a week, and nobody would believe {reporter.him}. It ran on page nine, six lines, under a dog that could count. A senator said that he had never eaten cake.\n\nBut everybody had read it by then. {contact} was moved to Weights and Measures, where {contact.he} goes round the shops with a little case. {contact.He} rang you once, to say that the stairs there were very good.` },
        door: { say: `"You shouldn't have come here."`, hint: `Whoever it is might have followed {contact.him}. You've got people in this house.`, does: [tin, new Marks('shut', 'yes'), new Deed('steps', 16), new Name('honour', -5), new Then('birthday', later)], ends: `"No," {contact.he} said. "I thought that you'd want to know about the stairs." {contact.He} went down yours holding on to the rail, and shut the street door behind {contact.him} so that it wouldn't bang.` },
      },
    },
    lunch: {
      stamp: 'THE FIRST FRIDAY', art: 'table', mood: 'tense', size: 0.7, meets: ['one', 'two', 'guest', 'high'], with: ['guest', 'one', 'two'], broken: 'birthday', brings: (c, x): Cast => ({ ...room(c, x), ...(x.dentist !== undefined || x.teeth !== 'yes' ? {} : { dentist: arrival(c, { role: 'doctor', ages: [40, 56], sex: 'm' }) }) }),
      title: 'It has a mast now',
      words: `They have the upstairs room at the Harbour Club, six of them, on the first Friday. [high:yes? The tablecloths come from a laundry that's a friend of yours, so nobody asked.|The waiter had a cold, so you have his jacket.] After the coffee you send a tin of peppermints round. It's an ordinary one, from the station. The other one's in your pocket.\n\n{one.name} takes one without looking, and goes on about the harbour dues. {guest.name} looks at the lid for as long as it takes to read it, and says that {guest.he} never does, after lunch, and goes back to folding the bill into a little boat. This one has a mast. {two.name} says no, thank you, it's {two.his} teeth.\n\n[teeth:yes? {dentist} is at the next table, behind a menu. ]The others have had one each, and they're all very well.\n\nIn a minute they'll want their coats. You could have a word with one of them, and only one, before the other five begin to wonder what about.`,
      answers: {
        one: { say: `"A word, {one.name}? By the coats."`, hint: `{one.He} took one without looking.`, does: wrong, ends: `{one} read the lid, and laughed, and had another. {one.He} thought that you were selling them.\n\nWhen you got back there was an empty chair. On the cloth in front of it was the bill, folded into a very small boat. It was {guest}'s chair.` },
        guest: { say: `"A word, {guest.name}? By the coats."`, hint: `{guest.He} never does, after lunch.`, does: caught, ends: `You took the other tin out, by the coats, and let {guest.him} read the lid. ${TWELVE}` },
        two: { say: `"A word, {two.name}? By the coats."`, hint: `{two.He} said that it was {two.his} teeth.`, does: wrong, ends: `It was {two.his} teeth. {two.He} took them out and showed you.\n\nWhen you got back there was an empty chair. On the cloth in front of it was the bill, folded into a very small boat. It was {guest}'s chair.` },
        laugh: { say: `Tell the one about the bishop, and let {dentist} look.`, hint: `He'd know the teeth.`, if: ['teeth:yes', 'dentist'], does: caught, ends: `It's a long story, and the bishop comes out of it badly. "Upper left," said {dentist}, behind the menu. "It's beautiful work." So you asked {guest.name} for a word by the coats, and took out the other tin. ${TWELVE}` },
      },
    },
    birthday: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'warm', size: 0.6, meets: ['stone'],
      brings: (c, x): Cast => { const now = annexOf(c.w)?.contact ?? x.contact; return { ...room(c, x), contact: now, same: x.same ?? (now === x.contact ? 'yes' : 'no') }; },
      title: 'Eleven eggs',
      words: `[same:yes? {contact} is on the bench|{contact}, who has the other one's desk, is on the bench] by the ferry, with something in a napkin. It's cake. The General's seventy on Thursday, and he's a friend now. There was a change of policy, and nobody can say who changed it. The office has sent him one as well, with a locomotive on it in icing.\n\n{contact.He} has a page for you, too. It had fallen down behind the gas meter. It's out of {chemist}'s order book, in a very steady hand. For the pen: ink. For the shoes: a tin of polish. For the cake: eleven eggs, butter, almonds, the good flour, and that's all there is on it.\n\nAt the bottom it says one tin of peppermints, and what they cost.\n\n[same:yes? "{chemist.He} did tell us that it was very good," {contact} says. "We thought that {chemist.he} was being touchy."|"There's a note here that {chemist.he} was touchy about it," says {contact}, who never met {chemist.him}. "Nobody seems to have asked why."]`,
      answers: {
        have: { say: `Open the tin. "Have one."`, hint: `It's what the page says. It's only a page.`, does: [new Bond('contact', 'v2_far_mint', 20), tinSays('Two people ate out of it on a bench by the ferry, and went home.'), writes('Offered me a peppermint. I had one.')], ends: `{contact} looked at the tin, and at the page, and took one. You had the one by the hinge. The ferry came in, and people got off it, and it went out again.\n\nThey were very old peppermints. "He'll live to be ninety, you know," {contact} said. "They do."` },
        shut: { say: `Put the page in with them, and shut the lid.`, hint: `[knows:yes? {guest} still thinks that one of them isn't.|Somebody may have to think that one of them isn't.]`, does: [new Name('cunning', 4), has('A page from an order book. Eggs, butter, almonds, the good flour.'), tinSays('There\'s a page in it now, in a very steady hand.'), writes('Was shown a page from an order book, and has it still.')], ends: [['knows:yes', `You've never told {guest}. When you had the flu {guest.he} sent you a card, and asked twice about your stairs.`], ['!knows:yes', `It's on the top shelf in the kitchen, behind the flour. Everybody in the house has been told not to. There's nothing the matter with them, and you've never said so.`]] },
        stone: { say: `Buy {chemist} a stone, and have it say so.`, hint: `Nobody ever did.`, cost: 'stone', booked: 'a stone, with one line on it', does: [new Name('honour', 6), new Name('generosity', 6), has('A page from an order book. Eggs, butter, almonds, the good flour.'), writes('Paid for a stone. There\'s been a meeting about the wording.')], ends: `It's a plain one, on the side where the trees are. It has {chemist.his} name on it, and under that it says IT WAS A VERY GOOD CAKE. The mason asked whether you were sure.\n\nThere's been a long meeting at the office about who could have done it. {contact} took the minutes.` },
      },
    },
    spare: {
      stamp: 'TWENTY TO THREE', art: 'door', mood: 'dark', size: 0.6, with: ['contact'],
      title: 'Somebody has rung the bell',
      words: `It's {contact}. {contact.He} has never rung it before. {contact.He}'s always been sitting there when you came in.\n\nThere were five people in the room that you didn't go up to. One lived on the ground floor, and fell down the stairs at home. One had never learned to drive, and drove into the reservoir. One couldn't abide heights, and went off the roof of the post office. "That's three," {contact} says. "There's me. And there's somebody who'd gone down the back way when I came up again, and left a cup."\n\n{contact.He}'s glad that you didn't come. {contact.He} thought that {contact.he}'d tell somebody. There's a toothbrush in {contact.his} top pocket.`,
      answers: {
        bed: { say: `"There's a couch."`, hint: `Somebody may come looking for {contact.him}, and it's your couch.`, does: [new Bond('contact', 'v2_far_couch', 30), new Marker('contact', 'life', 'ten weeks on a couch'), new Name('generosity', 5), did, writes('Has a couch. It\'s four inches too short.')], ends: `{contact.He} stayed for ten weeks, and washed up everything that you own. Then there was a change of policy, and somebody important was made an ambassador, a long way off.\n\n{contact} went back to the office. There's a teaspoon on your rack that isn't yours.` },
        no: { say: `"You said that I needn't come up. You needn't have either."`, hint: `It isn't your business. You took care that it wasn't.`, does: [new Deed('steps', 16), new Name('honour', -4)], ends: `"No," said {contact}. "I've thought about that." {contact.He} buttoned the pocket with the toothbrush in it, and let {contact.self} out.` },
      },
    },
  },
  memories: {
    v2_far_sent: '{who} sent {you} a long way off in {yr}, with a tin of peppermints, and knew what was meant to be in it.',
    v2_far_home: '{who} sent {you} a wire in {yr} that said to come home, and {you} did.',
    v2_far_thursday: '{who} won a Thursday at cards in {yr}, and {you} walked home from the station.',
    v2_far_rail: '{who} was sick next to {you} on a boat in {yr}, for the same reason.',
    v2_far_tin: '{who} showed {you} a tin of peppermints by the coats in {yr}, and {you} has held on to banisters ever since.',
    v2_far_loan: '{who} borrowed money from {you} in {yr}, in front of five other people, and has never paid it back.',
    v2_far_couch: '{who} opened the door to {you} at twenty to three in the morning, in {yr}.',
    v2_far_stove: '{who} and {you} kept a man called Walter Stove alive between them, in {yr}.',
    v2_far_letter: '{who} let {you} read a letter from a general in {yr}, and {you} laughed until there had to be water.',
    v2_far_page: 'It was in the paper in {yr}, because of {who}, and {you} had to go and weigh things.',
    v2_far_mint: '{who} offered {you} a peppermint on a bench in {yr}, and they each had one.',
  },
  after: (s, ending) => (ending === 'stone' ? '{you} once bought a chemist a stone, and had it say that it was a very good cake.' : s.holds(said('stairs:no')) ? '{you} was asked up a flight of stairs once, and didn\'t go. Three of the people who did were dead inside a year.' : s.holds('train:yes') ? '{you} once won a Thursday from a general, and two hundred people walked home.' : s.holds('stove:yes,ours,dead') ? '{you} had a man a long way off for the government once. His name was Walter Stove, and there was no such person.' : '{you} was once asked, in a room over a luggage shop, how one would put it. The General was very well when they last heard.'),
  fades: 'There\'s somebody else at the desk over the luggage shop now, and nobody there can remember having asked you for anything.',
});
