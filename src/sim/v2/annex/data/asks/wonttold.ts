// The Annex: he won't be told. The seventies. There's a ship that a union won't load, and an honest old man whom everybody on the waterfront
// believes. The Annex would like him to say eight words. They'd never harm him: they've used the word twice. He comes to the player's every
// Sunday with his own chair on his shoulder, and he can tell from the way that the bread's passed that something's wrong.
//
// What he does by himself, if he's let, is better than anything that the player can think of. So the best answers here are the ones that get
// out of his way.
import '../../../../cards/family/card';
import { Block, Bond, Esteem, Heat, Marker, Name, Slight, Standing, Wound, Written, type Does } from '../../../../cards/results';
import type { Stage } from '../../../../cards/stage';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart } from '../../../../directors/parts';
import { holderOf, seatsOf } from '../../../../seats';
import { befell, makeThing } from '../../../../things';
import type { Cast } from '../../../../director';
import type { Person, World } from '../../../../types';
import { age, isAlive, type Ctx } from '../../../../world';
import { free, me } from '../../../kit';
import { Again, Contact, knownFrom, notIn, stranger, sum } from '../../../scenes/cast';
import { Marks, said, Story, Then } from '../../../scenes/kit';
import { Talk } from '../../../scenes/results';
import { acquainted } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };
const way = (as: string) => new Marks('way', as);
const longshore = (w: World) => { const s = seatsOf(w).find((x) => x.kind === 'union' && x.key === 'longshore'); return s && holderOf(w, s)?.id; };
/** His chair, which stays. */
const chair: Does = (s) => { if (!(s.w.things ?? []).some((t) => t.kind === 'annex_chair' && t.gone === undefined)) makeThing(s.w, 'annex_chair', 'A kitchen chair with a mended leg', { owner: s.you, text: 'It came up the street every Sunday on an old man\'s shoulder, and one Sunday it was left.' }); };
const sat = (t: string): Does => (s) => { const x = (s.w.things ?? []).find((q) => q.kind === 'annex_chair' && q.gone === undefined); if (x) befell(s.w, x, t); };
/** Is the child at the table? They may be too small to say anything, or in prison, or dead by now. */
const atTable = ({ w }: Ctx, x: Cast): Cast => { const kid = x.kid === undefined ? undefined : w.people[Number(x.kid)]; return { young: x.tie === 'kid' && free(w, kid) && age(w, kid!) >= 4 ? 'yes' : 'no' }; };
const week: readonly [number, number] = [6, 7];

const owing = (before: string) => `He comes at one, up the middle of the street, with the chair on his shoulder. He hasn't brought any eggs. He hasn't brought anything. He stands in the kitchen door until everybody has seen.\n\nHe eats what he's given, and has some more. He tells the one about the foreman and the goat. When he's had his coffee he gets up, and puts on his cap, and doesn't pick up the chair.\n\n"Your stairs are getting steeper," {old} says. "These Sundays. It can stop here."\n\nHe looks at the corner, and at the chair in it, and at what's left of the beans.\n\n${before} He says it carefully. He's never had to before, and he'd like to have got it right.`;

export const WONTBETOLD = new Story('v2_a_wontbetold', {
  name: 'The Annex: he won\'t be told', about: 'The seventies. They need an honest old man to say eight words, and he comes to dinner on Sundays.',
  years: [1971, 1979], rests: 80, first: 'card', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    old: new Again('v2_candidate', 'man', new PersonPart({ sex: 'm', roles: ['unionman'], life: false, age: [60, 86], also: (p, c, so) => stranger(c.w, p) && notIn('contact')(p, c, so), better: (p, c) => (p.id === longshore(c.w) ? 400 : p.traits.includes('honest') ? 6 : p.traits.includes('crooked') ? 0.02 : 1) }), (p, c) => p.sex === 'm' && age(c.w, p) >= 52 && stranger(c.w, p)),
    kid: new Close([RING.children], { optional: true, age: [0, 60], never: [], also: notIn('contact', 'old') }),
  },
  later: {
    knew: knownFrom('v2_candidate', 'man', 'old'),
    // what he is to the house: the child's godfather, or the player's own, or the oldest friend that there is
    tie: new NotePart((c, so) => { const { w } = c, old = w.people[Number(so.old)], kid = so.kid === undefined ? undefined : w.people[Number(so.kid)], held = (p: Person) => age(w, old) - age(w, p) >= 18; return isAlive(kid) && held(kid) ? 'kid' : held(me(w)) && age(w, me(w)) < 45 ? 'god' : 'friend'; }),
    reporter: new PersonPart({ optional: true, roles: ['reporter'], age: [24, 66], also: (p, c, so) => stranger(c.w, p) && notIn('contact', 'old')(p, c, so) }),
    same: sum(260),
  },
  doors: { after: (s) => (s.holds('way:pressed') ? 'empty' : 'nine') },
  chapters: {
    card: {
      stamp: 'YOUR KITCHEN', art: 'paper', mood: 'plain', size: 0.5, with: ['contact', 'old'],
      title: 'One sentence, at one meeting',
      words: `{contact} has a card with a sentence typed on it, and turns it round on the table so that it's the right way up for you. It says: I've looked in the boxes, and it's tractors.\n\nThere's a ship at the end of the pier, for a country with a locomotive on its flag, and the longshoremen won't load her. They vote on Thursday week. If {old.name} got up and said that, she'd be loaded by the Friday, because nobody on the waterfront has ever known him to tell a lie. They can't ask him themselves. He'd want to know what they did for a living.\n\n[tie:kid? He stood up for {kid} when {kid.he} was named, and he has never missed a birthday.][tie:god? He stood up for you when you were named, and says that you were heavy.][tie:friend? He's the oldest friend that you've got.] He has dinner with you every Sunday. They seem to know that.\n\n"We'd never harm him," {contact.he} says. "I'd like you to know that. Nobody has said a word about harm."`,
      answers: {
        take: { say: `Take the card.`, hint: `It's one sentence. He'll be here on Sunday.`, does: [writes('Took the card. Put it in {his} inside pocket.'), new Then('sunday', [2, 5])], ends: `{contact} thanked you. {contact.He} asked whether he took sugar, and wrote down that he didn't.` },
        boxes: { say: `"What's in the boxes?"`, hint: `{contact.He} might not know. You've got people who could look.`, does: [new Marks('knows', 'yes'), has('A box at the end of the pier. Four hundred pairs, in tissue paper.'), writes('Asked what was in the boxes. I said that I\'d been told tractors.'), new Then('sunday', [2, 5])], ends: `"Tractors," {contact.he} said, and then {contact.he} looked at the card. "I haven't been told that it isn't."\n\nSo you had one opened, in the night. There was tissue paper, the good sort, and in the tissue paper there were handcuffs, four hundred pairs to a box. Somebody had oiled every one of them.` },
        no: { say: `"He won't be told. And I won't tell him."`, hint: `They'd have to ask him themselves.`, does: [new Name('honour', 4), new Marks('refused', 'yes'), writes('Wouldn\'t ask him. I hadn\'t really thought that {he} would.'), new Then('table', [4, 9])], ends: `{contact} put the card back in {contact.his} wallet, and went down to the hall, and asked him {contact.self}.\n\nHe said that he never talked business with anybody he hadn't eaten with. They could do that on Sunday, he said, at yours.` },
      },
    },
    sunday: {
      stamp: 'SUNDAY, ONE O\'CLOCK', art: 'table', mood: 'warm', size: 0.5, with: ['old', 'contact'], brings: atTable,
      title: 'He looks at the bread',
      words: `He comes at one, up the middle of the street, with a kitchen chair on his shoulder. His back went, some years ago, and he says that yours are too soft. When it rains he wears the chair on his head. He'll take it home again after the coffee, as he always does, and he has brought six eggs, because that's what he'll eat.\n\n[knew:yes? You've known him since he had one suit and a leaflet with his name spelt wrong.|He has been in handcuffs four times, all of them for other people's wages, and he has never owed anybody anything.] [young:yes? He asks {kid} a question about {kid.his} week, and listens to the whole of the answer.]\n\nYou pass him the bread. He takes it, and stops, and looks at the bread. Then he looks at your hands.\n\n"All right," {old} says. "Who's died?"`,
      answers: {
        ask: { say: `Put the card by his plate.`, hint: `You'd be asking him. He can say no.`, does: [new Esteem('old', 'v2_told_asked', 8), new Then('table', week)], ends: `He read it at arm's length, and then he read it again. "Who wrote this?" he said. You said that it was somebody who'd never met him.\n\n"Then they'd better come and eat," he said. "I don't say anything for anybody that I haven't eaten with. Next Sunday. Tell them there's beans."` },
        trick: { say: `"Nobody. I was thinking about that ship. I've had a look, and it's tractors."`, hint: `[knows:yes? It's handcuffs. He'd believe you.|You haven't looked. He'd believe you.]`, does: [way('tricked'), did, new Name('honour', -6), writes('Told him that it was tractors, and was thanked for the trouble.'), new Then('hall', [4, 4])], ends: `He went on looking at the bread. "You've had a look," he said.\n\nYou said that you had. He nodded, and began to eat. He said that he'd tell them on Thursday, then, and it was a weight off him, and could he have the salt.` },
        warn: { say: `Tell him who's asking, and what for.`, hint: `{contact} would know who'd told him.`, does: [new Marks('warned', 'yes'), new Bond('old', 'v2_told_warned', 20), new Name('honour', 4), new Then('table', week)], ends: `He'd known for a month. There's been somebody at the back of the hall, he said, with a newspaper that never got any older. [knows:yes? You told him about the tissue paper, and he put his fork down.] "Have they had their dinner, these people?" he said.\n\nYou said that you didn't think that they ever did.\n\n"Next Sunday," he said. "I'll bring another two eggs."` },
        nothing: { say: `"Nobody's died. Eat."`, hint: `He'll know. He won't say so.`, does: [way('silent'), new Name('honour', -2), writes('Hadn\'t found the moment. I said that there was no hurry, and there was.'), new Then('after', [12, 18])], ends: `He ate. He talked about the price of rope. When he'd had his coffee he put the chair on his shoulder, and looked at you from under it, in the door.\n\n"I'm two streets away," he said.\n\nOn the Thursday they voted, and nobody had told them anything, and they left her where she was.` },
      },
    },
    table: {
      stamp: 'SUNDAY, ONE O\'CLOCK', art: 'table', mood: 'tense', size: 0.7, with: ['old', 'contact'], broken: 'nine', brings: atTable,
      title: 'No harm in it',
      words: `{contact} has come with a box from a cake shop, tied with ribbon, and has been given the good chair. {old} has his own. He passes everything himself, the bread and the beans and the salt, and he watches how they're taken.\n\n"It's only one sentence," {contact} says. "There's no harm in it."\n\nThat's three times that you've heard {contact.him} use the word. The other two were about not doing him any.\n\n"Say it, then," says {old}. "What you'd like me to say. I'd like to hear how it goes."\n\n{contact} puts down {contact.his} fork. "I've looked in the boxes," {contact.he} says, to the beans, "and it's tractors."[young:yes?  {kid} asks what sort of tractors.]\n\n"And have you?" says {old}.`,
      answers: {
        finish: { say: `Say nothing. Let him go on.`, hint: `It's his dinner. He hasn't done with it.`, does: [way('his'), new Esteem('old', 'v2_told_let', 14), new Then('hall', [4, 4])], ends: `{contact} said no, {contact.he} hadn't. Nobody had asked {contact.him} to.\n\n"I shifted one on Tuesday," said {old}. "It slipped off the barrow, and I knew the noise. Handcuffs. I've worn four pair." He gave {contact.him} some more beans. "I'll say it for you. I'll say it word for word. Thursday."\n\nHe took his chair home. {contact} did the washing-up, and dropped a plate.` },
        favour: { say: `"Say it for me, {old}. As a favour."`, hint: `He has never owed anybody anything. He'd do it, if it was you.`, does: [way('pressed'), did, new Name('honour', -8), new Wound('old', 'v2_told_favour', 14), writes('Asked him as a favour. I looked at the beans.'), new Then('hall', [4, 4])], ends: `He picked up a piece of bread, and buttered it, all the way to the edges.\n\n"For you," he said. "All right."\n\nHe put the bread down again. He left what was on his plate. He has eaten at that table every Sunday for years, and nobody could remember him leaving anything.` },
        show: { say: `Put a pair of them on the tablecloth.`, hint: `There were four hundred to a box, and you kept one.`, if: 'knows:yes', does: [way('his'), new Esteem('old', 'v2_told_let', 16), new Bond('contact', 'v2_told_showed', 12), new Name('honour', 4), writes('Showed me what was in the boxes. I hadn\'t been told that it wasn\'t tractors.'), new Then('hall', [4, 4])], ends: `They lay between the beans and the salt. {contact} looked at them, and went on looking. "I was told tractors," {contact.he} said. {contact.He} said it again.\n\n{old} put one on, to see, and held it up to the window. It was the same make as the last pair. "I'll say your sentence for you," he told {contact.him}. "Word for word. You'll have done what you were sent for." He had to be sawn out of it in the yard.` },
        out: { say: `"I think you'd better go home, {contact}."`, hint: `Nobody has said no yet. This would be you, saying it for him.`, does: [way('out'), new Name('honour', 3), new Esteem('old', 'v2_told_let', 4), writes('Showed me the door, on a Sunday. Somebody wrapped up a slice for me.'), new Heat(3), new Then('after', [12, 18])], ends: `{contact} folded {contact.his} napkin, and thanked everybody. {old} wrapped up some of the cake in a piece of paper and made {contact.him} take it.\n\n"I was going to say no," he told you, when {contact.he}'d gone. "I had a better one than yours." On the Thursday they voted, and they left the ship where she was.` },
      },
    },
    hall: {
      stamp: 'THURSDAY NIGHT', art: 'stage', mood: 'tense', size: 0.8, with: ['old', 'contact'], broken: 'nine',
      title: [['way:his', 'Word for word'], ['way:pressed', 'With his cap in his hand'], ['way:tricked', 'At ten past eleven a sling parted'], ['!way:his,pressed,tricked', 'The hall, on a Thursday']],
      words: [
        ['!way:pressed,tricked', `The hall holds six hundred, and all nine hundred and four of them have come. {contact} is at the back, by the radiator, with a newspaper. {old} goes up to the microphone with his cap on. He gets the card out, and holds it as far away as his arm will go, because he's left his glasses on your windowsill.\n\n"I've been asked to tell you," he reads, "that I've looked in the boxes, and it's tractors."\n\nHe turns the card over, in case there's any more. There isn't.\n\nYou can hear the tap running in the kitchen. Then somebody by the door starts to laugh, and it comes forward through the hall, row by row, until it gets to {old}, who hasn't moved.`],
        ['way:pressed', `The hall holds six hundred, and all nine hundred and four of them have come. {contact} is at the back, by the radiator, with a newspaper. {old} goes up to the microphone with his cap in his hand. He's been going up there for forty years, and he has never taken it off before.\n\nHe doesn't need the card.\n\n"I've looked in the boxes," he says, "and it's tractors."\n\nNobody asks him anything. There's some coughing, and then the hands go up, all of them, and he watches them go up. He's gone from the platform before they've finished counting.`],
        ['way:tricked', `"It's been looked at," he told them on the Thursday, all nine hundred and four, "by somebody I'd trust with my own children. It's tractors." They had the ship half loaded by the next morning.\n\nAt ten past eleven a sling parted. One of the boxes came down on the pier in front of two hundred people and opened. It was handcuffs, still in their tissue paper.\n\nNow it's Sunday, and it's one o'clock. {old} is in your kitchen door, and he hasn't got his chair.\n\n"I saw it in the bread," he says. "I told myself that it was only the bread."`],
      ],
      answers: {
        stand: { say: `Go up, and stand next to him.`, hint: `Everybody would see where you were. So would {contact}.`, if: '!way:pressed,tricked', does: [new Bond('old', 'v2_told_stood', 26), new Block(6), new Name('honour', 6), new Talk(2, 5), did, writes('He said it. There were seven other words in front.'), new Then('after', [9, 16])], ends: `He moved up by about a foot to make room, and didn't look round.\n\nThey voted. The boxes are still at the end of the pier, with a tarpaulin on them, and the ship went out without them, very high in the water.` },
        by: { say: `Go and sit next to {contact}.`, hint: `Somebody has to tell {contact.his} chief.`, if: '!way:pressed,tricked', does: [new Bond('contact', 'v2_told_sat', 14), did, writes('He said it. There were seven other words in front.'), new Then('after', [9, 16])], ends: `"He did say it," said {contact}. {contact.He} was writing it down. "He said every word." {contact.He} asked how you'd put the laughing, and you said to leave it out.\n\nThey voted. The boxes are still at the end of the pier, with a tarpaulin on them. {contact} went out by the coal door, so that nobody would have to hold the front one for {contact.him}.` },
        after: { say: `Go out after him.`, hint: `He won't want you to.`, if: 'way:pressed', does: [writes('He said it. It was the right eight words. I didn\'t stay for the count.'), new Then('after', [9, 10])], ends: `He was on the steps, with his cap on his knee.\n\n"It's a short thing to say," {old} said. "It's eight words. It took me fifty years to get them so that they'd believe it."\n\nThey started loading at six in the morning. He wasn't there. You could hear the winches from your kitchen.` },
        owe: { say: `"I owe you one, {old}."`, hint: `It's what you'd say to anybody.`, if: 'way:pressed', does: [new Slight('old', 'v2_told_favour', 6), writes('He said it. It was the right eight words. I didn\'t stay for the count.'), new Then('after', [9, 10])], ends: `"No," he said. "You don't." He was looking for the sleeve of his coat. "I never let anybody, you know. Not once."\n\nThey started loading at six in the morning, and he wasn't there. You could hear the winches from your kitchen.` },
        me: { say: `"I'll go down there and tell them that it was me."`, hint: `It would clear him. The whole waterfront would know what you'd done.`, if: 'way:tricked', does: [new Name('honour', 6), new Standing(-4), new Block(-5), new Bond('old', 'v2_told_owned', 24), new Talk(0, -3), writes('Got up in front of nine hundred people and said that it was {his} own doing. Some of it was ours.'), new Then('chair', [9, 16])], ends: `You said it into the same microphone, with all nine hundred and four of them looking at you. It took about a minute. Nobody laughed, and nobody moved out of the way when you left.\n\n{old} was waiting on the steps. He walked with you as far as the corner. "Sunday," he said.` },
        asked: { say: `"I was asked to, {old}."`, hint: `It's true. He'd want to know who by, and you couldn't say.`, if: 'way:tricked', does: [new Wound('old', 'v2_told_lied', 22), new Name('honour', -6), writes('He has resigned from everything. He sent back his badge in an envelope, with a stamp on it.')], ends: `"So was I," he said.\n\nHe looked at the corner by the stove, where the chair goes. He'd handed in his badge at the hall that morning. Nobody had asked him to. He put six eggs on your table, because he'd said that he'd come, and went down the stairs one at a time.` },
      },
    },
    nine: {
      stamp: 'A WEDNESDAY', art: 'paper', mood: 'tense', size: 0.7, with: ['old'], meets: ['reporter', 'same'],
      title: 'He hasn\'t got the chair with him',
      words: `It's a Wednesday, and he has come without his chair, and he won't sit on one of yours. He has a bankbook. He's had it for thirty years, and it has a rubber band round it.\n\nThere's nine hundred dollars in it that wasn't there on Monday.\n\n[reporter? {reporter.name}, from one of the papers, rang him up at supper time, to ask where a union man gets nine hundred dollars.|A newspaper rang him up at supper time, to ask where a union man gets nine hundred dollars.] He said that he didn't know. It was true, he says, and he heard how it sounded.\n\n{old} has been hit with a pick handle, and he once spent a winter in jail over nine cents an hour. You've never seen him frightened before. He's holding the bankbook by the edges.\n\n"They'll only need it to be in the paper once," he says.`,
      answers: {
        ask: { say: `"What do you want to do with it?"`, hint: `It's his name. He's had it longer than you've known him.`, does: [new Marks('dollar', 'yes'), new Esteem('old', 'v2_told_let', 20), new Name('honour', 6), writes('He gave it all away at the door, a dollar each. Nobody here had thought of that.'), has('Nine hundred dollars, that got into an honest man\'s bankbook by itself.'), new Written('An old man stood at the door of the longshoremen\'s hall with a shoebox, and gave every member a dollar.', 'old', { weight: 2, public: true }), new Then('chair', [3, 5])], ends: `He sat down on one of your chairs, after all, and didn't say that it was soft.\n\nOn the Thursday he stood at the door of the hall with a shoebox. He gave everybody a dollar as they came in, and told them where he thought it had come from, and wrote down who'd had it. The newspaper sent a photographer, and he gave him one as well.\n\n"There are nine hundred and four of us," he told you. "I put in the four."` },
        mirror: { say: `Have the same paid in to {contact}, by post.`, hint: `{contact.His} chief will have a newspaper too.`, cost: 'same', booked: 'something for somebody\'s bankbook', if: 'contact', does: [new Marks('mirror', 'yes'), new Name('cunning', 8), new Slight('contact', 'v2_told_mirror', 6), has('Nine hundred dollars, that got into an honest man\'s bankbook by itself.'), writes('Somebody has paid something into my account. We\'ve agreed that it was a mistake, and so was his.'), new Then('chair', [3, 5])], ends: `{contact} rang you on the Friday. "There's something in my account," {contact.he} said. You said that it was a terrible thing, the way that money got about.\n\nThere was a long wait on the line. "It wasn't me," {contact.he} said. "I'd like you to know. I only hear about these things."\n\nOn the Monday both the bankbooks were right again. The bank wrote to {old} to apologise, and he framed it.` },
        mine: { say: `"Give it here. I'll say that I lent it to you."`, hint: `Everybody knows where you get yours. He'd have to say that he'd borrowed.`, does: [new Marks('lent', 'yes'), new Heat(5), new Standing(-1), new Bond('old', 'v2_told_stood', 14), writes('Told the newspapers that {he} had lent it to him. It was kindly meant, and nobody believed it.'), new Then('chair', [3, 5])], ends: `So it was in the paper that he'd had it from you. It was four lines, and they'd spelt you wrong.\n\n"I've never borrowed anything," {old} said. He'd come to give it back. He'd had it out of the bank in singles, and he counted it on to your table, twice, and he asked you for a receipt.` },
      },
    },
    empty: {
      stamp: 'SUNDAY, ONE O\'CLOCK', art: 'door', mood: 'dark', size: 0.6, with: ['old'], brings: atTable,
      title: 'Six eggs',
      words: `Nobody comes up the street at one. At ten past you put the beans back on the stove. There's a space in the corner where the chair goes, and everybody has laid the table round it.\n\n[young:yes? {kid} went down to look, and came back with a paper bag that had been on the step.|There was a paper bag on the step, when you went down to look.] It has six eggs in it. He always brings six. He must have come up the street with them, and put them down, and gone home again.\n\nThe ship went on Saturday. He told the hall that his back was bad.`,
      answers: {
        go: { say: `Carry one of your own chairs round to his.`, hint: `It's two streets. Everybody will see you do it.`, does: [new Bond('old', 'v2_told_round', 26), new Name('honour', 5), new Marks('mended', 'yes'), writes('Was seen in the street on a Sunday with a chair on {his} head. It was raining.'), new Then('chair', week)], ends: `It rained. You put it over your head, the way that he does.\n\nHe opened the door, and looked at you, and looked at the chair. You put it down in his kitchen, and sat on it.\n\n"Too soft," said {old}. After a time he got up and cut some bread, and held it out to you, and watched how you took it.` },
        eggs: { say: `Eat the eggs.`, hint: `He'll come when he's ready.`, does: [writes('He doesn\'t go there on Sundays now. I thought that somebody should write it down.'), new Name('honour', -2)], ends: `They were very good eggs. There were six the next Sunday, and six the Sunday after that. He's never been told that he can stop, and nobody has ever seen him on the stairs.` },
      },
    },
    chair: {
      stamp: 'SUNDAY, ONE O\'CLOCK', art: 'table', mood: 'warm', size: 0.6, with: ['old'],
      title: 'He hasn\'t brought any eggs',
      // how he comes to it goes by what was done about the bankbook
      words: [['dollar:yes', owing('"I got rid of nine hundred dollars so as not to owe anybody," he says. "I\'ll owe you."')], ['mirror:yes', owing('"I\'ve framed that letter from the bank," he says. "I\'d never have thought of it. I\'ll owe you."')], ['lent:yes', owing('"I\'ve had it shouted after me in the street that I borrow from you," he says. "It might as well be true. I\'ll owe you."')], owing('"I\'ll owe you," he says.')],
      answers: {
        time: { say: `"There's no hurry."`, hint: `He'll be back on Sunday to see that it's still there.`, does: [chair, new Marker('old', 'small', 'one dinner, on a Sunday, with beans'), new Bond('old', 'v2_told_owe', 24), writes('There\'s a dinner owing. I\'m told that the old man goes about telling people.')], ends: `He went home up the middle of the street with nothing on his shoulder. He didn't seem to know what to do with his arms.\n\nBy Tuesday everybody at the hall had heard that he owed you a dinner.` },
        eggs: { say: `"You owe me six eggs."`, hint: `Then he'd know what it came to.`, does: [chair, new Bond('old', 'v2_told_owe', 28), new Name('generosity', 2), writes('There are six eggs owing. It has been going on for some time, and I\'m told that it\'s up to thirty.')], ends: `He laughed so much that he had to sit down again.\n\nHe's never paid them. He reminds you about it every Sunday, in front of whoever's there. It's up to thirty.` },
        contact: { say: `Lay a place for {contact} as well.`, hint: `{contact.He} would be glad of it. {contact.His} chief would hear.`, if: 'contact', does: [chair, new Marker('old', 'small', 'one dinner, on a Sunday, with beans'), new Bond('contact', 'v2_told_beans', 24), new Bond('old', 'v2_told_owe', 18), sat('Somebody from an office that hasn\'t got a name has sat on it, and was told not to.'), writes('Had me to dinner. I passed the bread, and he said that I was getting better at it.')], ends: `{contact} sat on the wrong chair, and was told.\n\n{old} passed {contact.him} the bread, and watched. "You're all right," {old} said. "It's the ones that you work for." {contact.He} came again the week after that, on a tram, and brought a plate of {contact.his} own.` },
      },
    },
  },
  memories: {
    v2_told_asked: '{who} put a card by {your} plate in {yr}, and let {you} read it for {your} own part.',
    v2_told_warned: '{who} told {you} who was asking, one Sunday in {yr}, before the coffee.',
    v2_told_let: '{who} didn\'t say it for {you}, in {yr}, and let {you} finish.',
    v2_told_favour: '{who} asked {you} in {yr} for eight words, as a favour, and {you} said them.',
    v2_told_lied: '{who} told {you} in {yr} that it was tractors.',
    v2_told_owned: '{who} stood up in the hall in {yr}, in front of nine hundred people, and said whose lie it was.',
    v2_told_stood: '{who} came up in {yr} and stood next to {you}, where everybody could see.',
    v2_told_sat: '{who} came and sat by the radiator with {you}, in {yr}, when nobody else would.',
    v2_told_showed: '{who} showed {you} in {yr} what was in the boxes. {you} had been told tractors.',
    v2_told_mirror: 'In {yr} there was money in {your} account that {you} couldn\'t explain. It was {who}\'s idea of a joke.',
    v2_told_round: '{who} carried a chair two streets in the rain, in {yr}, and sat on it in {your} kitchen.',
    v2_told_owe: '{you} owes {who} a dinner, since {yr}.',
    v2_told_beans: '{who} laid a place for {you} on a Sunday in {yr}.',
  },
  after: (s, ending) => (s.holds('dollar:yes') ? '{you} had an old man to dinner on Sundays, who once gave nine hundred people a dollar each, and put in the four himself.' : s.holds('way:pressed') ? '{you} asked an honest man for eight words once, as a favour, and he said them.' : s.holds(said('hall:asked')) ? '{you} told an honest man a lie about some boxes, and he repeated it to nine hundred people.' : ending === 'contact' ? '{you} once had the government to dinner, and somebody showed it how to pass the bread.' : '{you} knew a man who brought his own chair on Sundays, and never owed anybody anything until he was old.'),
  fades: 'The ship went, or she didn\'t. Nobody has come back about the card.',
});
