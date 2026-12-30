// The Annex: the port. 2001. They come without an umbrella, they don't sit down, and for the first time one of them says please. His people have
// been opening the boxes in the port for three generations, and nobody else knows what's in them. It costs him this: the drawer about him has
// to be typed again without his name in it, by somebody young whom he'd trust with it. So somebody of his reads the whole of it.
//
// It's the last of what they ask for, and it knows it. What's read out in it is what's really in the file (`annexOf`), and what's on the kitchen
// table is what the other stories left in the house. No building, no plane and no attack is named: September is as near as it goes.
import '../../../../cards/family/card';
import { Block, Bond, Esteem, Heat, Learns, Marker, Name, Owes, Slight, Wound, Written, type Does } from '../../../../cards/results';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart } from '../../../../directors/parts';
import { makeThing } from '../../../../things';
import type { Person, World } from '../../../../types';
import { yearOf } from '../../../kit';
import { by, Contact, notIn, stranger, sum } from '../../../scenes/cast';
import { Marks, pastOf, said, Story, Then } from '../../../scenes/kit';
import { Forgotten, Jailed } from '../../../scenes/results';
import { acquainted } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };
const neighbours = (w: World, p: Person) => Object.values(w.people).filter((q) => q.hood === p.hood && q.houseId !== p.houseId);
const lived = (w: World, k: string) => !!pastOf(w, `v2_a_${k}`);
const own = (w: World, kind: string) => (w.things ?? []).some((t) => t.kind === kind && t.gone === undefined && t.owner === w.player.charId);

/** Two or three lines out of his own file, as they stand in it: the oldest, and the newest that were there before this. */
const lines = (s: Stage) => { const f = (annexOf(s.w)?.file ?? []).map((l) => l.t), some = [f[0], f[Math.floor(f.length / 2)], f[f.length - 2]].filter((t, i, a): t is string => !!t && a.indexOf(t) === i); return some.map((t) => `"${t}"`).join('\n\n'); };
/** What the other stories have left in his kitchen, in one sentence. */
const table = (s: Stage) => {
  const { w } = s, on = [own(w, 'annex_tin') && 'a tin of peppermints that nobody\'s allowed to touch', own(w, 'annex_book') && 'an exercise book in red ink', own(w, 'annex_memo') && 'a page from a laboratory'].filter((x): x is string => !!x), sat = own(w, 'annex_chair');
  const what = on.length > 1 ? `${on.slice(0, -1).join(', ')} and ${on[on.length - 1]}` : on[0];
  return what ? `Beside them there's ${what}. ${sat ? 'All of it has always been in the house, like the old man\'s chair, and nobody had ever thought to ask.' : 'They\'ve always been in the house, and nobody had ever thought to ask.'}` : sat ? 'One of them is on the old man\'s chair, which has always been in the corner, and nobody had ever thought to ask.' : '';
};
/** The General, for whoever has been through more than one of those. */
const general = (s: Stage) => {
  const { w } = s, all = [lived(w, 'faraway') && 'in this one you\'re trying to kill him', lived(w, 'wontbetold') && 'in this one you\'re sending him handcuffs', lived(w, 'airfield') && 'in this one you\'re sending boots to the people who are trying to kill him'].filter((x): x is string => !!x);
  return all.length < 2 ? '' : `"It's the same man. It's the same railway," {G} says. "So ${all.join(', and ')}."`;
};
addWords({
  portLines: lines, portTable: table,
  portGeneral: (s) => general(s).replace('{G}', s.p('girl')?.first ?? 'the child'),
});
const spoon: Does = (s) => { if (!(s.w.things ?? []).some((t) => t.kind === 'annex_spoon' && t.gone === undefined)) makeThing(s.w, 'annex_spoon', 'A teaspoon', { owner: s.you, text: 'It was the only one that an office had, for eighty years, and it went round.' }); };
const closed: readonly Does[] = [spoon, did];

export const PORT = new Story('v2_a_port', {
  name: 'The Annex: the port', about: '2001. They\'d like to know what\'s in every box, and somebody of his has to read the file.',
  years: [2001, 2006], rests: 100, first: 'standing', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    girl: new Close([RING.grandchildren, RING.children, RING.nephews, RING.matesNephews, RING.siblings, RING.cousins, RING.childrensMates, RING.friends, RING.men, RING.mates, neighbours], { age: [18, 44], also: notIn('contact'), better: (p) => (p.sex === 'f' ? 2 : 1) }),
    checker: new PersonPart({ roles: ['dockworker', 'unionman', 'driver', 'labourer', 'mechanic', 'clerk'], life: false, age: [24, 70], also: (p, c, so) => stranger(c.w, p) && notIn('contact', 'girl')(p, c, so), better: (p) => (p.role === 'dockworker' ? 200 : p.role === 'unionman' ? 40 : 1) }),
  },
  later: {
    month: new NotePart((c) => (yearOf(c.w.day) <= 2002 ? 'yes' : 'no')),
    boots: new NotePart((c) => (lived(c.w, 'airfield') ? 'yes' : 'no')),
    rail: new NotePart((c) => (lived(c.w, 'faraway') || lived(c.w, 'wontbetold') || lived(c.w, 'airfield') ? 'yes' : 'no')),
    twice: new NotePart((c) => (['faraway', 'wontbetold', 'airfield'].filter((k) => lived(c.w, k)).length > 1 ? 'yes' : 'no')),
    left: new NotePart((c) => (['annex_tin', 'annex_book', 'annex_memo', 'annex_chair'].some((k) => own(c.w, k)) ? 'yes' : 'no')),
    lawyer: sum(1400), 
  },
  chapters: {
    standing: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'tense', size: 0.7, with: ['contact', 'checker'], meets: ['month'],
      title: 'Nobody has sat down',
      words: `It's raining, and {contact} hasn't brought an umbrella. {contact.He} hasn't washed anything up, either. {contact.He}'s standing in the middle of your kitchen in a wet coat, and there's somebody behind {contact.him} whom {contact.he} doesn't introduce, looking at the window catches.\n\n[month:yes? Since what happened in September they haven't been home much.|They haven't been home much, these last few years.] "There are eleven thousand boxes a day through that port," {contact} says. "We can open two hundred. I've been told that your people have looked in more than that since lunch."\n\nIt's so. {checker.name}'s grandfather opened them for whisky, and the next one did it for shirts, and {checker} can tell what's in a box from how it sits on the truck. Nobody else in the city knows. Nobody else ever wanted to.\n\n"Please," says {contact}.\n\nIn all the years that there's been an office, you don't believe that anybody in it has ever said that.`,
      answers: {
        yes: { say: `"Every box. What are you looking for?"`, hint: `They don't know. It's why they came to you.`, does: [did, new Name('honour', 4), new Esteem('contact', 'v2_port_yes', 14), writes('Said yes. I hadn\'t finished asking.'), new Then('drawer', [4, 9])], ends: `"We don't know," {contact.he} said. {contact.He} looked at the coffee, and at the chair, and stayed where {contact.he} was. "We'll know when it's there, or when it isn't."` },
        terms: {
          say: `"What's been taken stays taken. And nobody's name goes anywhere."`, hint: `Three generations of it. It goes by your presence, and they're in a hurry.`,
          goes: [
            { odds: by('presence', 0.45), does: [did, new Forgotten(0.4), new Name('cunning', 5), new Bond('checker', 'v2_port_name', 16), writes('Asked for a clean sheet for three generations of one family, and got it.'), new Then('drawer', [4, 9])], ends: `The one by the window said that that wasn't how it was done. "It is now," said {contact}, without turning round. Everything that ever fell off a truck at that port, from the whisky on, had never happened by the end of the week.` },
            { does: [did, writes('Asked for a clean sheet. I said that I\'d see. I did see.'), new Then('drawer', [4, 9])], ends: `"I can do the names," {contact} said. "I can't do the shirts." {contact.He} looked as if {contact.he}'d have liked to do the shirts. You shook hands on the names.` },
          ],
        },
        sit: { say: `"Sit down first, {contact}."`, hint: `{contact.He} has been on {contact.his} feet for a long time.`, does: [did, new Bond('contact', 'v2_port_sat', 22), new Name('generosity', 3), writes('Told me to sit down. I did.'), new Then('drawer', [4, 9])], ends: `{contact.He} sat down. After a while {contact.he} put {contact.his} hands flat on the table, one on each side of the cup, and looked at them until they'd stopped.\n\n"Every box," you said. {contact.He} nodded. {contact.He} washed up the cup before {contact.he} went.` },
        no: { say: `"I've got people who'd go to prison for what they know."`, hint: `It's so. They'd go about it their own way, and it's a clumsy way.`, does: [new Slight('contact', 'v2_annex_no', 4), new Name('honour', 2), writes('Said no. {he} was thinking of other people. I said so upstairs.'), new Then('raid', [12, 20])], ends: `"I know," said {contact}. "I'd have said it for you, if you hadn't." {contact.He} stood there for a moment longer, dripping on your floor, and then {contact.he} found a cloth, and wiped it up.` },
      },
    },
    drawer: {
      stamp: 'A CARDBOARD BOX', art: 'envelope', mood: 'plain', size: 0.6, with: ['contact', 'girl'],
      title: 'You\'re going to be a number',
      words: `They're moving. The office is going into a new building with four thousand other people and a gymnasium, and nothing on paper can go in there with a name on it. Everything about you has to be typed out again, and wherever it says who you are there'll be a number.\n\nIt can't be given to a typist. {contact.He} has looked at you while {contact.he} said it. It would have to be somebody who's yours, and who'd sooner lose a hand than talk.\n\n{girl} is your {girl.kin}. {girl.He}'s {girl.age}, and {girl.he} can type.\n\nIt came on Saturday in a taxi, in a box that used to have bananas in it. There's eighty years of the office in there, and a third of the box is you. The page on the top says:\n\n{portLines}`,
      answers: {
        whole: { say: `Give {girl} the box.`, hint: `{girl.He} has asked you often enough what it is that you do.`, does: [new Marks('read', 'all'), new Name('honour', 5), new Esteem('girl', 'v2_port_box', 10), writes('Has given it all to somebody in the family to type. {he} didn\'t take anything out.'), new Then('boxes', [6, 12])], ends: `You put it on the kitchen table, and said what was wanted. {girl.He} took the lid off, and read the first page, standing up. Then {girl.he} pulled out a chair with {girl.his} foot, without looking for it.` },
        cut: { say: `Take a few of the pages out, and then give it to {girl}.`, hint: `There are some that {girl.he} needn't see. They're numbered.`, does: [new Marks('read', 'cut'), new Name('cunning', 2), writes('Has given it to somebody in the family to type. Pages eleven and forty seem to have been lost in the taxi.'), new Then('boxes', [6, 12])], ends: `You took two out, and read them in the bathroom with the door locked. Then you folded them up small, and couldn't think where in your own house to put them.` },
        self: { say: `Type it yourself, with two fingers.`, hint: `It'd take you a month of nights. Somebody would hear.`, does: [new Marks('read', 'found'), writes('Is typing it alone, at night. I can hear it from the street.'), new Then('boxes', [10, 16])], ends: `You did eleven pages the first week. On the ninth night you fell asleep over it. When you woke up there was a blanket round you, and {girl} was on the other side of the table with the box on {girl.his} knees, a long way in.` },
      },
    },
    boxes: {
      stamp: 'THE PORT, AT NIGHT', art: 'crane', mood: 'tense', size: 0.7, with: ['checker', 'contact'], broken: 'asks', meets: ['boots', 'rail'],
      title: 'The one that they put back',
      words: `The list is in {checker}'s writing, on the backs of betting slips, and it goes to the office every night. Nine hundred cameras. Wedding dresses. Somebody's aunt, in a brass jar. [boots:yes? Four thousand boots, that have been going round the world for years, because they're all for the right foot.|Four tons of garlic, down as machine parts.] They've stopped two ships on it already. Nobody will say what for.\n\nThen there's the one that they put back.\n\n{checker} waits until the others have gone. {checker.He}'d had the seal off it on Tuesday, for shirts. There were nine people in it, and a birdcage. [rail:yes? They'd come from a country with one railway.|They'd come from somewhere hot, and they'd been in there for eleven days.] {checker.He} gave them {checker.his} sandwiches, and put the seal back, and {checker.he}'s been twice since then with water.\n\nIt's on row F. {contact} asked for every box.`,
      answers: {
        list: { say: `Put it on the list.`, hint: `You said every box. They'd be sent back.`, does: [new Marks('nine', 'no'), did, new Slight('checker', 'v2_port_listed', 14), new Name('honour', -8), writes('Every box. {he} had said every box, and it was.'), new Then('asks', [5, 11])], ends: `Two vans came for them before it was light, and somebody read them a card in the wrong language. They were let keep the birdcage.\n\n{checker} still brings you the list. {checker.He} holds it out at the end of {checker.his} arm, and lets go of it before you've got it.` },
        off: { say: `Leave it off.`, hint: `If it ever came out, it'd be your word that was worth nothing.`, does: [new Marks('nine', 'yes'), new Bond('checker', 'v2_port_nine', 26), new Name('honour', 8), new Block(4), new Then('asks', [5, 11])], ends: `The box was empty by the Thursday. There's a laundry on the hill that has more people in it than it did, and a bakery, and a man who does shoes.\n\nIt's down on the list as birdcages, one. {contact} has put a tick beside it.` },
        tell: {
          say: `Tell {contact}. Nobody else.`, hint: `{contact.He}'s frightened, and {contact.he} has a chief. {contact.He} also likes you.`,
          goes: [
            { odds: 0.7, does: [new Marks('nine', 'yes'), new Bond('contact', 'v2_port_nine', 20), new Bond('checker', 'v2_port_nine', 18), new Name('honour', 6), has('A box on row F, that somebody in a wet coat crossed out.'), new Then('asks', [5, 11])], ends: `{contact} looked at the slip for a long time. Then {contact.he} asked whether you had a pen.\n\n{contact.He} crossed it out {contact.self}. {contact.He} wrote "birdcages, one" over the top, in very small letters, and {contact.he} went down to row F in {contact.his} good shoes to see that they'd got somewhere to go.` },
            { does: [new Marks('nine', 'no'), new Slight('checker', 'v2_port_listed', 10), writes('Told me about row F. I wish that {he} hadn\'t. I wish that I\'d been somebody else.'), new Then('asks', [5, 11])], ends: `"Don't," said {contact}. "Don't tell me that." But you had. {contact.He} stood there holding the slip by the corner. "They count them now," {contact.he} said. "They count what I count."\n\nTwo vans came before it was light. {contact.He} had gone down there with blankets, and it was all that {contact.he} could do.` },
          ],
        },
      },
    },
    asks: {
      stamp: 'YOUR KITCHEN, AFTER MIDNIGHT', art: 'table', mood: 'tense', size: 0.9, with: ['girl'], broken: 'umbrella', meets: ['twice', 'left'],
      title: 'Which side',
      words: `{girl} has finished typing. {girl.He} has put it all in two heaps on the kitchen table, what you did for them, and what they let you off, and they've come out the same height.\n\n[left:yes? {portTable}]\n\n[read:cut? "There are numbers on these," {girl.he} says. "There's no eleven, and there's no forty."] {girl.He} has read all of it. {girl.He} read some of it twice. {girl.He} hasn't been in to work.\n\n{portLines}\n\n"Somebody was fond of you," says {girl}.\n\n[twice:yes? {portGeneral}]\n\nThe kettle has boiled, and switched itself off. {girl.He} squares up the heaps with the sides of {girl.his} hands.\n\n"I'm not cross," {girl.he} says. "I only want to know. Which side were you on?"`,
      answers: {
        ours: { say: `"Ours."`, hint: `It's short. {girl.He} may ask who that is.`, does: [new Marks('told', 'ours'), new Esteem('girl', 'v2_port_asked', 12), new Then('umbrella', [8, 16])], ends: `"Who's that?" said {girl}.\n\nYou looked round the kitchen. {girl.He} looked round it as well. There were the two of you, and the washing-up.` },
        polite: { say: `"Whichever of them had asked politely."`, hint: `It's a joke, and it's so.`, does: [new Marks('told', 'polite'), new Esteem('girl', 'v2_port_asked', 6), new Name('cunning', 2), new Then('umbrella', [8, 16])], ends: `{girl} laughed. Then {girl.he} looked down at the heap on the left, and picked up the page on the top of it, and {girl.he} stopped.\n\n"They always did, though," {girl.he} said. "Didn't they? It says so on every page."` },
        rest: { say: `Tell {girl.him} the rest. What they never wrote down.`, hint: `It would take until it's light, and {girl.he} could never not know it.`, does: [new Marks('told', 'all'), new Bond('girl', 'v2_port_told', 40), new Learns('girl', 'cunning', 2), new Name('honour', 6), new Then('umbrella', [8, 16])], ends: `You started with the first door that you ever held open for anybody, and you didn't leave out the ones that you'd have liked to. {girl.He} made toast at four. {girl.He} only stopped you once, to ask how somebody had spelt his name.\n\nAt half past six it was light, and {girl.he} was still there.` },
        nine: { say: `Take {girl.him} to see somebody who isn't on the list.`, hint: `It's a laundry, on the hill. They start at five.`, if: 'nine:yes', does: [new Marks('told', 'nine'), new Bond('girl', 'v2_port_told', 34), new Name('honour', 6), new Then('umbrella', [8, 16])], ends: `There's a bird in the window, and it was singing. A woman came out from the back with coffee in a glass, and she wouldn't let you pay for it, and she held on to your sleeve.\n\n"That isn't in there," {girl} said, in the car. {girl.He} meant the box.\n\nYou said no. {girl.He} drove home the long way round.` },
        them: { say: `Give {girl.him} what you've got on them.`, hint: `It's a thinner heap. You've never used it.`, if: (s) => (annexOf(s.w)?.on.length ?? 0) > 0, does: [new Marks('told', 'them'), new Marker('girl', 'large', 'what he had on them'), new Learns('girl', 'acumen', 2), new Bond('girl', 'v2_port_told', 20), new Then('umbrella', [8, 16])], ends: `It took {girl.him} ten minutes. When {girl.he}'d finished {girl.he} turned it over, to see if there was anything on the back.\n\n"You could have stopped them," {girl.he} said. "Any time you liked."\n\nYou told {girl.him} where you've always kept it, and that it's {girl.theirs}.` },
        stove: { say: `Put it all in the stove.`, hint: `Then nobody would ever have to ask you again.`, does: [new Marks('told', 'stove'), new Wound('girl', 'v2_port_stove', 8), new Name('honour', -3), new Then('umbrella', [8, 16])], ends: `{girl} didn't try to stop you. It took a long time, because eighty years is a lot of paper, and you had to keep opening the door to poke it down.\n\n"It's on a disk," {girl.he} said, when the last of it had gone. "I wasn't sure that you'd know about disks."` },
      },
    },
    umbrella: {
      stamp: 'IN THE DAYTIME', art: 'door', mood: 'warm', size: 0.7, with: ['contact', 'girl'],
      title: 'One line to go',
      words: `{contact} has come in the daytime, by the front door, and rung the bell. {contact.He} has an umbrella. It's from the shop, and it's the last one that they had. They sell telephones there now.\n\nNobody will ever tell you whether it helped, {contact.he} says. Nobody has told {contact.him}. They've got a desk each, in the new place, and a card on a ribbon with their own face on it, and there's a canteen.\n\n"I thought that you ought to have this," {contact.he} says. It's in a paper bag. It's a teaspoon. "There'll be plenty where we're going."\n\n{girl} is at the table with the last page. There's a number at the top of it, and there's no name on it anywhere, and it's all done except for the bottom line.\n\n"What do I put?" {girl.he} says.`,
      answers: {
        hers: {
          say: `"You put it. You've read it."`, hint: `{girl.He}'ll put what {girl.he} thinks. So will they, for ever.`, does: closed,
          goes: [
            { when: 'nine:yes', does: [writes('Left one off the list.'), new Name('honour', 6)], ends: `It didn't take {girl.him} long. {contact} read it over {girl.his} shoulder, and then {contact.he} put on {contact.his} hat, and it took {contact.him} two tries.\n\nIt says: Left one off the list.` },
            { when: 'told:all', does: [writes('Told me everything, when I asked. It took until half past six.')], ends: `{girl} looked at you, and then {girl.he} typed it, and {girl.he} didn't have to stop to think. {contact} read it, and asked whether {contact.he} might keep the ribbon.\n\nIt says: Told me everything, when I asked. It took until half past six.` },
            { when: 'told:stove', does: [writes('Burnt this. Then made us both some eggs.')], ends: `{girl} typed it with one finger, looking at you. {contact} read it, and said that they'd never had a line like that, and that {contact.he} would like to see them file it.\n\nIt says: Burnt this. Then made us both some eggs.` },
            { does: [writes('Was asked which side. Is still thinking about it.')], ends: `{girl} thought about it for as long as the kettle took. {contact} read it over {girl.his} shoulder, and dried the teaspoon, which was dry.\n\nIt says: Was asked which side. Is still thinking about it.` },
          ],
        },
        name: { say: `"Put my name."`, hint: `Keeping it out is the only thing that you asked them for.`, does: [spoon, did, new Name('honour', 10), new Heat(5), new Owes('girl', 'v2_port_name', 14), writes('This is {his} name. {he} asked for it to be put in, and I\'ve put it.'), new Written('There is said to be a page about {you} in a government building, with the name left in.', 'girl', { weight: 2 })], ends: `{girl} put it in full, with the middle one, and {girl.he} checked how it was spelt.\n\n{contact} read it. It couldn't go in the building like that, {contact.he} said. It would have to be lost. {contact.He} folded it in four and put it in {contact.his} inside pocket, and buttoned {contact.his} coat over it, and shook hands with you both.` },
        blank: { say: `"Leave it. They never knew what to put either."`, hint: `Then it isn't finished, and neither are you.`, does: [...closed, new Bond('contact', 'v2_port_sat', 10), new Name('cunning', 3)], ends: `So it stops there, with a line and nothing on it. {contact} said that a page couldn't be filed until it was finished. {contact.He} said it slowly, and looked at you, and picked up {contact.his} umbrella.\n\n{contact.He} has left the page with you. It's under the teaspoon.` },
      },
    },
    raid: {
      stamp: 'SIX IN THE MORNING', art: 'bars', mood: 'dark', size: 0.7, with: ['checker', 'contact'],
      title: 'They did it without you',
      words: `They did it without you. They had forty people out of bed at six in the morning, in front of the neighbours, and they've opened every box on row F with a saw.\n\nThere were nine people in one of them, and a birdcage. It's been on the news all day. There'd been a sandwich in there too, in a piece of greaseproof paper with a name on it, because {checker.name}'s family has always had its name on its sandwiches. So that's who they're holding.\n\n{checker.He} won't say anything. {checker.His} people never have. {contact} rang you at noon, and didn't say who it was, and didn't say anything else, and after some time {contact.he} put the telephone down.`,
      answers: {
        call: { say: `Ring back. "Let {checker} go, and you can have every box."`, hint: `They'd have what they came for. It would be you that gave it.`, does: [did, new Bond('checker', 'v2_port_name', 26), new Marker('checker', 'large', 'a morning in a cell'), new Name('honour', 4), writes('Rang back. {he} asked for one thing, and it was for somebody else.'), new Then('drawer', [4, 9])], ends: `"Yes," {contact} said, before you'd finished. {checker} was home for {checker.his} dinner, with the saw marks still on the news. The nine had gone by then. {contact.He} said that {contact.he} was sorry. {contact.He} hadn't known about row F. Nobody had told {contact.him} that there was anything to be told.` },
        lawyer: { say: `Send {checker} the best lawyer that there is.`, hint: `You said no because of people like that.`, cost: 'lawyer', booked: 'a lawyer, for a sandwich', does: [new Bond('checker', 'v2_port_name', 22), new Block(6), new Name('honour', 6), new Name('generosity', 4)], ends: `The lawyer held the sandwich paper up in front of a judge, and asked what sort of smuggler gives them his lunch. It took a week.\n\nThey've still got eleven thousand boxes a day, and they can open two hundred. {contact} hasn't been back. Somebody has put an umbrella through your letter box, and it's a good one.` },
        leave: { say: `Leave it. You said no.`, hint: `{checker} knew what was in the box, and so did you, by then.`, does: [new Jailed('checker', 2, 'smuggling'), new Name('honour', -8), new Block(-5), writes('Didn\'t ring back. I had thought that {he} would.')], ends: `{checker} got two years. {checker.He} never said whose people {checker.he} was.\n\nAt the port they've begun to leave the seals alone. Nobody has looked in a box for months. It's the first time in three generations that nobody in the city knows what's coming in.` },
      },
    },
  },
  memories: {
    v2_port_yes: '{who} said yes in {yr}, before {you} had finished asking.',
    v2_port_sat: '{who} told {you} to sit down, in {yr}, when nobody else had.',
    v2_port_name: '{who} kept {your} name out of it, in {yr}.',
    v2_port_box: '{who} gave {you} a box to type in {yr}, and hadn\'t taken anything out of it.',
    v2_port_listed: 'There were nine people in a box in {yr}, and {who} put it on the list.',
    v2_port_nine: 'There were nine people in a box in {yr}, and {who} left it off the list.',
    v2_port_asked: '{you} asked {who} in {yr} which side it had been, and got an answer.',
    v2_port_told: '{who} told {you} the rest of it, in {yr}, and it was light by the end.',
    v2_port_stove: '{who} burned it, in {yr}, sooner than tell {you}.',
  },
  after: (s) => (s.holds('nine:yes') ? '{you} once told the government what was in every box in the port, and left one off the list.' : s.holds('told:all') ? '{you} was asked by somebody in the family which side it had been, and talked until half past six in the morning.' : s.holds(said('raid')) ? '{you} was asked for every box in the port, and said no, and they went in with a saw.' : '{you} was a number in a government building, with a line at the bottom that somebody in the family had typed.'),
  fades: 'There\'s a shop on the corner that sells telephones. Nobody there has ever heard of an office upstairs.',
});
