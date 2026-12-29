// What happens to somebody who keeps other people's books. The first table is sent for by name, when its day has come. The second waits
// for a quiet month (`every`, `years`, `when`). Everybody in them is somebody real, and what they say about a firm is so.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight } from '../../../cards/results';
import type { CardDef } from '../../../cards/card';
import type { Stage } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { PersonPart, SumPart } from '../../../directors/parts';
import { jail } from '../../../prison';
import { boss, era, free, me, mine, orgs, orgOf, P, pay, tell, yearOf, type World } from '../../kit';
import { join } from '../../gangs';
import { begin, canLie } from '../forge';
import { sit } from '../evening';
import { clerkFor, prospect, take } from '../firms';
import { back, familyOf } from '../names';
import { by, byName, client, Doubt, FamilyTrust, Jots, Knows, Money, Talk, Trust } from '../results';
import { booksOf, held, jot, lies } from '../state';
import { CHAINS } from './chains';

export interface BookCard extends CardDef { years?: readonly [number, number]; when?: (w: World) => boolean }
const whoever = () => new PersonPart({ age: [16, 100], anywhere: true });
const sum = (n: number) => new SumPart(({ w }) => era(w, n));
const given = () => new SumPart(() => 0);
const owner = (o: { chain?: string[] } = {}) => new PersonPart({ life: false, age: [18, 95], also: (p, { w }) => !!booksOf(w)?.clients.some((k) => k.owner === p.id && k.id !== booksOf(w)!.family?.client && (!o.chain || o.chain.includes(k.chain))), better: () => 1 });
const local = (lo: number, hi: number, o: ConstructorParameters<typeof PersonPart>[0] = {}) => new PersonPart({ life: false, age: [lo, hi], ...o });
const crook = () => new PersonPart({ life: true, age: [22, 66], also: (p, { w }) => p.outfitId !== me(w).outfitId && boss(w, w.outfits[p.outfitId!])?.id !== p.id && p.houseId !== me(w).houseId });
const kin = () => new Close([RING.children, RING.nephews, RING.siblings, RING.siblingsMates, RING.cousins], { life: false, age: [17, 50] });
const of = (s: Stage) => booksOf(s.w)!.clients.find((k) => k.owner === s.n('who'));
const fam = (s: Stage) => familyOf(s.w);
const pot = (s: Stage) => fam(s)?.pots.find((x) => x.id === s.n('pot'));

/** The big outfit that might want somebody like him: the one his street belongs to, if it's big enough. */
export const wants = (w: World) => orgs(w, 1, 2).filter((o) => { const b = boss(w, o); return b && b.id !== w.player.charId && b.houseId !== w.player.houseId && free(w, b); }).sort((a, b) => (orgOf(w, b).hood === me(w).hood ? 1 : 0) - (orgOf(w, a).hood === me(w).hood ? 1 : 0) || orgOf(w, a).tier - orgOf(w, b).tier || a.id - b.id)[0];
/** He has taken them on: their front is one of his clients from now on, and nobody else's. */
export function takeOn(s: Stage, fee: number) {
  const { w, c } = s, b = booksOf(w)!, o = w.outfits[s.p('who')!.outfitId!], bo = s.p('who')!, v = w.venues.find((x) => x.owner === o.id && CHAINS.all.some((ch) => ch.def.kinds?.includes(x.kind) && ch.open(w))), ch = CHAINS.all.find((x) => v && x.def.kinds?.includes(v.kind)) ?? CHAINS.get('restaurant');
  const k = take(c, { owner: bo.id, chain: ch.key, venue: -1, name: v?.name ?? 'The Corner Table' }, era(w, fee)); k.trust = 45; b.family = { outfit: o.id, client: k.id, since: w.day, boss: bo.id, pots: [], trust: 34, kept: 0 }; b.had.drop = w.day - 170; jot(w, `Began to keep ${k.name}, for ${bo.first} ${bo.last}.`); return k;
}

export const SENT: Record<string, BookCard> = {
  begin: {
    waits: null, stamp: 'THE FIRST MORNING', art: 'papers', title: 'Nine pencils and a lamp',
    words: `It's one room, over a shop that sells hats. There's a desk in it that wouldn't go down the stairs again. You've had your name painted on the door by a man who was paid by the letter, so it only says what you do.\n\nYou don't belong to anybody. But everybody who's ever hidden anything has had to write it down somewhere, and sooner or later, somebody is going to bring it to you in a box.`,
    answers: {
      slow: { say: `Read everything twice.`, hint: `You'll be slow, and you'll be good. Your acumen goes up.`, does: [new Learns('you', 'acumen', 2)], ends: `The first box was a grocer's. You found eleven cents that he'd owed himself since the spring. He had it framed.` },
      quiet: { say: `Never ask a question that isn't about a number.`, hint: `People will tell you things. Your discretion goes up.`, does: [new Learns('you', 'discretion', 2)], ends: `By the end of the week you knew who was ill, who was leaving, and who was in love with the butcher. You hadn't said a word.` },
      known: { say: `Leave your card with every shop on the street.`, hint: `More people will know your name.`, does: [new Talk(8)], ends: `You had a hundred printed. There was a mistake in the address, and you corrected it by hand, a hundred times. People said afterwards that they'd liked that.` },
    },
  },
  heir: {
    waits: null, stamp: 'THE DOOR WITH THE NAME ON IT', art: 'papers', cast: { dead: new PersonPart({ age: [0, 130], anywhere: true, you: true }) }, title: 'Whose lamp is it now',
    words: `{dead.name}'s desk is just as {dead.he} left it. There's a pencil on it that has been bitten. The clients have come up the stairs one at a time, with their hats in their hands, and they've all looked at yours.\n\nThey'd like to know if you can add.`,
    answers: { yes: { say: `Sit down, and turn on the lamp.`, hint: `Some of them will stay. {dead.name} signed a good many pages, and they come with the desk.`, does: [(s) => { const b = booksOf(s.w)!; b.who = s.you.id; b.name *= 0.6; b.run = 0; for (const k of b.clients) k.trust *= 0.75; if (!['lawyer', 'accountant'].includes(s.you.role) && s.you.outfitId === null) s.you.role = 'accountant'; }], ends: `You got the first one wrong by a dollar. The old woman whose it was told you that {dead.name} had, too.` }, no: { say: `"I'm sorry. I was never any good at it."`, hint: `The boxes go back.`, does: [(s) => { s.w.v2!.books = undefined; }], ends: `They took their boxes away. One of them had been there for so long that it left a clean square on the floor.` } },
    auto: 'yes',
  },
  client: {
    waits: 40, stamp: 'ON THE STAIRS', art: 'papers', cast: { who: whoever(), fee: given() },
    title: ['Somebody has brought a box', 'There\'s a box outside the door', 'Somebody with a parcel'], words: [
      `{who.name} has {firmkind}, and has carried a year of it up the stairs in a hat box. {firm}, it says on the lid. {who.He} would pay you {fee} a month.\n\n{who.He} has asked twice if you read everything, or only the ends.`, `There's a shoe box on the desk, with a string around it, and {who.name} is standing behind it. It's {firm}. The last one who did it used to round things up, {who.he} says, to be kind. {who.He}'d sooner have somebody who wasn't.\n\nIt'd be {fee} a month.`,
      `"They tell me that you read the middle as well," {who.name} says. {who.He} has {firmkind}. It's {firm}, and it has never been read by anybody who wasn't related to it. There's {fee} a month in it for you.`,
    ],
    answers: {
      take: { say: `Clear a space on the shelf.`, does: [(s) => { take(s.c, { owner: s.n('who'), chain: String(s.x.chain), venue: s.n('venue'), name: String(s.x.name) }, s.n('fee')); }, new Esteem('who', 'v2_books_took', 6)], ends: `{who.He} wouldn't let you carry it. {who.He} put it on the shelf {who.self}, and patted it, and looked back at it from the door.` },
      more: { say: `"It'd be half as much again."`, hint: `It goes by what people say about you.`, goes: [{ odds: byName(0.25), does: [(s) => { take(s.c, { owner: s.n('who'), chain: String(s.x.chain), venue: s.n('venue'), name: String(s.x.name) }, Math.round(s.n('fee') * 1.5)); }], ends: `"They told me you'd say that," {who.he} said. {who.He} had it ready, in the other pocket.` }, { does: [new Talk(-1)], ends: `{who.He} picked up the box, and the string came undone, and you both got down on the floor and picked it all up. {who.He} took it to somebody on the next street.` }] },
      no: { say: `"I've got as many as I can do properly."`, does: [new Talk(1)], ends: `{who.He} seemed to think more of you for it. You could hear {who.him} telling somebody so, on the stairs.` },
    },
  },
  odd: {
    waits: 25, stamp: 'IT DOESN\'T ADD UP', art: 'papers', cast: { who: whoever() }, title: ['{firm}, in a box', '{firm} wants a word', 'Something about {firm}'],
    words: [`{who.name} brought it round {who.self}, after dark, and wouldn't sit down.\n\n{quote}`, `It came with a boy, who'd been told not to put it down in the street. There's a note from {who.name}, on the back of a bill.\n\n{quote}`, `{who.name} waited until the others had gone, and shut your door.\n\n{quote}`],
    answers: {
      sit: { say: `Light the lamp, and sit down with it.`, hint: `It'll take the evening. The clock waits for you.`, does: [(s) => { const k = client(s); if (k?.odd && !booksOf(s.w)!.open) sit(s.c, k); }], ends: `You sent out for a sandwich, and took off your watch.` },
      later: { say: `Put it on the shelf. You'll get to it.`, hint: `It'll be on your page. If you leave it for more than four months, {firm} will give up on you.`, ends: `It's on the shelf by the window. You can see one corner of it from everywhere in the room.` },
    },
  },
  false: {
    waits: 30, stamp: 'NOT FOR THE SHELF', art: 'papers', cast: { who: whoever(), more: given() }, title: ['A better month than it was', 'Somebody\'s good luck'],
    words: [`{who.name} has {more} that {firm} never made. {who.He} hasn't said where it came from, and has looked at you to see if you'd ask. {who.He} would like to have made it. {who.He} would like it to be in the book, all of it, by the time the man from the tax has his coat off.\n\n"You know how one ought to look," {who.he} says.`, `"Say that you'd sold a great deal more than you did," {who.name} says. "Not you. Say that somebody had." It's {more}. {who.He} is holding a pencil, and it's a new one, and {who.he} has brought it for you.`],
    answers: {
      write: { say: `Take the pencil.`, hint: `You write the books, and somebody who knows books reads them. Your name stays on them.`, does: [(s) => { const k = client(s); if (k && !booksOf(s.w)!.forge) begin(s.c, k, s.n('more')); }], ends: `You asked how many people worked there. "How many ought there to be?" {who.he} said.` },
      no: { say: `"I only write down what happened."`, hint: `{who.He} may take the box somewhere else. The street will hear of it.`, does: [new Talk(5), new Trust(-10)], ends: `{who.He} put the pencil back in {who.his} pocket. "It nearly happened," {who.he} said.` },
      hold: { say: `"No. And I'm going to forget that you asked. I'm not going to forget it well."`, hint: `It goes into the book that's only yours.`, does: [new Knows('who', 'Wanted money in the books that the shop had never made.'), new Dread('who', 'v2_books_kept', 12), new Trust(-14)], ends: `{who.He} laughed, and then waited for you to laugh, and went down the stairs rather carefully.` },
    },
  },
  family: {
    waits: 30, stamp: 'A TABLE AT THE BACK', art: 'table', cast: { who: whoever(), fee: sum(60) }, title: 'They\'ve sent a car for four streets', words: `It would have been quicker to walk. {who.name} was eating by {who.self}, at a table that you couldn't see from the door. {who.He} asked after two of your clients, and knew what they'd paid you.\n\n"I've got people who can count," {who.he} said, "and I've got people I can trust." {who.He} moved the salt a little to the left, and the pepper a little to the right. "It's {fee} a month. You'd never see anything. You'd only see numbers."`,
    answers: {
      yes: { say: `"I'd need to see all of it."`, hint: `Their books are yours from now on, and so is the reading of them. Leaving is harder than coming in.`, does: [(s) => { takeOn(s, 60); }, new Talk(4), new Esteem('who', 'v2_books_took', 14)], ends: `{who.He} looked at you for the first time. "{you.He}'d need to see all of it," {who.he} said, to somebody behind you. You hadn't known that there was anybody behind you.` },
      price: { say: `"It'd be twice that. I'd be taking the stairs for both of us."`, hint: `It goes by your nerve. {who.He} will remember either way.`, goes: [{ odds: by('nerve', 0.2), does: [(s) => { takeOn(s, 120); }, new Talk(4), new Esteem('who', 'stood_up', 8)], ends: `Nobody moved. Then {who.he} laughed, and everybody else in the room found out that they'd been allowed to breathe. "Twice," {who.he} said. "{you.He}'s an accountant."` }, { does: [(s) => { takeOn(s, 60); }, new Slight('who', 'greedy', 8)], ends: `"It's {fee}," {who.he} said. {who.He} said it kindly. The car had gone, and you walked home, and you'd been hired.` }] },
      no: { say: `"I'd be no good to you. I can't keep my face still."`, hint: `It's a true thing to say, and it's rude. You stay nobody's.`, goes: [{ odds: by('presence', 0.35), does: [new Talk(8), new Esteem('who', 'stood_up', 6), new Jots('Said no to a table at the back, and walked home.')], ends: `{who.He} thought about it. "No," {who.he} said. "You can't." {who.He} had them wrap up some of the veal for you.` }, { does: [new Talk(8), new Slight('who', 'refused_favour', 14), (s) => { const b = booksOf(s.w)!, k = b.clients.filter((x) => !x.odd).sort((a, z) => z.fee - a.fee)[0]; if (k && b.clients.length > 2) { b.clients.splice(b.clients.indexOf(k), 1); jot(s.w, `${k.name} took its box away, and wouldn't say why.`); } }], ends: `{who.He} went on eating. On the Monday your best client came for the box, and couldn't look at you, and said that it wasn't anything that you'd done.` }] },
    },
  },
  work: {
    waits: 20, stamp: 'NUMBERS ONLY', art: 'papers', needs: ['a family\'s money'], cast: { who: whoever(), more: given() }, title: ['It has been a very good month', 'More than anybody could eat'],
    words: [`{firm} has had a wonderful month, and doesn't know it yet. {more} has to have come from somewhere. A man will be round on the ninth to ask where.\n\n{who.name} sent the money and a pie. There wasn't any message.`, `"How many could you sell in a place like that?" {who.name} asks. {who.He} means {firm}. You tell {who.him}. "Sell some more," {who.he} says. It's {more} this time.`],
    answers: {
      write: { say: `Sharpen a pencil.`, hint: `You write the month, and the tax man reads it.`, does: [(s) => { const k = client(s); if (k && !booksOf(s.w)!.forge) begin(s.c, k, s.n('more'), true); }], ends: `You ate the pie first.` },
      no: { say: `"Not this month. They're looking for it."`, hint: `It may be so. They won't like it.`, goes: [{ when: (s) => booksOf(s.w)!.eye.doubt > 45, does: [new FamilyTrust(4), new Doubt(-14)], ends: `It was so. There'd been somebody sitting in a car across the street since Tuesday. {who.name} sent out a coffee, and sent you another pie.` }, { does: [new FamilyTrust(-13), new Doubt(-6)], ends: `"All right," {who.name} said. {who.He} didn't hang up. You could hear a clock, and it wasn't one of yours.` }] },
    },
  },
  offer: {
    waits: null, stamp: 'THE TAX MAN', art: 'badge', cast: { who: whoever(), owner: whoever(), fine: new SumPart((_c, so) => Math.round(Number(so.n ?? 300) * 1.4 / 5) * 5) }, title: '{who} has read all of it', words: `{who.name} has a small office, with a plant in it that somebody else must water. The books of {firm} are on the desk. {who.He} has put slips of paper in them, and there are more slips than you'd have liked.\n\n"I don't want you," {who.he} says. "I've read you for years. You're very good. I want {owner.name}. You'd only have to tell me which of these you were asked to write."`,
    answers: {
      fine: { say: `"I wrote it. I made a mistake."`, hint: `It costs you {fine}, and it's on paper that you did.`, cost: 'fine', does: [new Talk(-6), new Owes('owner', 'v2_books_stood', 20), new Trust(24), new FamilyTrust(20), new Doubt(-22)], ends: `"In four different colours of ink," {who.he} said. But {who.he} wrote it down. {owner.name} heard about it before you'd got home, and there was a car outside, and this time it had only come to see that you got there.` },
      give: { say: `Turn to the first of the slips.`, hint: `You walk out of there. {owner} doesn't, and will know who it was.`, does: [(s) => { const p = s.p('owner'), k = client(s), b = booksOf(s.w)!; if (p && free(s.w, p)) jail(s.c, p, s.rng.int(1, 3), 'cheating the tax'); if (k) b.clients = b.clients.filter((x) => x !== k); if (b.family && b.family.client === s.n('k')) b.family = undefined; }, new Slight('owner', 'v2_books_gave', 55), new Talk(-16), new Doubt(-50), new Jots('Turned to the first of the slips, and then to the second.')], ends: `It took all afternoon. {who.He} got you a glass of water, and then another. {owner.name} went in on the Thursday. Nobody on the street said a word to you, and that was how you knew.` },
      stand: { say: `"Prove it."`, hint: `It goes by your acumen. If it fails, it's you that goes in.`, goes: [{ odds: by('acumen', 0.12), does: [new Talk(10), new Trust(20), new FamilyTrust(22), new Doubt(-10)], ends: `{who.He} had eleven slips. You had an answer for each, and you gave them to {who.him} one at a time, quite slowly, until {who.he}'d begun to finish them for you. {who.He} took the plant along when {who.he} left the room.` }, { does: [(s) => { jail(s.c, s.you, 1, 'keeping two sets of books'); }, new Owes('owner', 'v2_books_stood', 34), new FamilyTrust(26), new Doubt(-60)], ends: `{who.He} could. It took the jury as long as a lunch. They gave you a year, and the other men in there found out what you did, and by the end of the week you were doing the warden's books.` }] },
    } as BookCard['answers'], auto: 'fine',
  },
  read: {
    waits: 20, stamp: 'YOUR NAME IS ON IT', art: 'badge', needs: ['lied on paper'], cast: { who: whoever(), fine: new SumPart((_c, so) => Math.max(20, Math.round(Number(so.n) * 1.2 / 5) * 5)) }, title: ['An old page', 'Somebody has been in the basement'],
    words: [`{who.name} has come up your stairs with one sheet of paper. It's from {pageyear}, and it's {firm}. The ink has gone brown. It says that they had a very good month, and it's got your name at the bottom, from when you still used to put a line under it.\n\n"I was looking for something else," {who.he} says. "Then I did the sum."`],
    answers: {
      own: { say: `"I was young. I'd like to pay it."`, hint: `It costs you {fine}.`, cost: 'fine', does: [new Doubt(-12), new Talk(-3)], ends: `{who.He} let you write the cheque. Then {who.he} asked if {who.he} could keep the page. It was the best one that {who.he}'d ever seen, {who.he} said.` },
      sum: { say: `Take the sheet, and show {who.him} what {who.he} got wrong.`, hint: `Nothing. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.2), does: [new Talk(3), new Doubt(4)], ends: `You talked for forty minutes about spoilage. {who.He} thanked you. {who.He} got as far as the street, and you saw {who.him} stop, and stand there, and look up at the window.` }, { does: [new Doubt(26), new Talk(-8), new Heat(16), new Money(-120, 'an old page, and a lawyer')], ends: `"No," {who.he} said, and did it again for you, on the back of one of your own envelopes. It cost you a good lawyer, and most of a winter.` }] },
      call: { say: `Ring somebody who'd sooner that you were left alone.`, if: 'something on somebody', hint: `There's a name in the other book. You can only use it once.`, does: [(s) => { const x = held(s.w)[0], k = booksOf(s.w)!.known.find((q) => q.id === x.id)!; k.used = s.w.day; tell(s.c, 'Paid', `${x.p.first} ${x.p.last} didn't ask how you were. You said that a page from ${s.x.year} had turned up, and that it would be a pity. "Then we're even," ${x.p.sex === 'm' ? 'he' : 'she'} said. You rubbed out a line in the other book.`); }, new Doubt(-14)], ends: `The page went back to the basement on the Friday. There was a flood down there, later on, in one drawer.` },
    } as BookCard['answers'],
  },
  holder: {
    waits: 20, stamp: 'A HOUSE IN MOURNING', art: 'door', needs: ['a family\'s money'], cast: { who: whoever(), dead: new PersonPart({ age: [0, 130], anywhere: true }), n: given() }, title: '{who} has found some papers', words: `They've buried {dead.name}. There were a good many people, and you stood at the back. Now {who.name} has been through the desk. It turns out that {dead} was worth {n}, and never said so, and had worn the same coat for eleven winters.\n\n{who} has been crying, and has begun to think about a house by the sea. You're the only one who knows whose it is.`,
    answers: {
      truth: { say: `Sit down, and tell {who.him} whose it is.`, hint: `It comes back. {who} will know what {dead} was.`, does: [(s) => { back(s.w, s.n('pot')); const f = fam(s); if (f) f.drop = (f.drop ?? 0) + Math.round(s.n('n') * 0.96); }, new FamilyTrust(10), new Slight('who', 'v2_books_sea', 12)], ends: `{who.He} signed. {who.He} asked if {dead} had known. You said yes. {who.He} said that it explained the coat.` },
      share: { say: `Let {who.him} keep a third, and tell the family that it was duty.`, hint: `They may look it up.`, does: [(s) => { back(s.w, s.n('pot')); const f = fam(s); if (f) f.drop = (f.drop ?? 0) + Math.round(s.n('n') * 0.66); }, new Bond('who', 'v2_books_house', 24)], goes: [{ odds: by('discretion', 0.35), does: [new FamilyTrust(3)], ends: `"The government," said the voice on the telephone, with real disgust. {who} sends you a card every August. It has a boat on it.` }, { does: [new FamilyTrust(-22)], ends: `"There isn't any duty on a house that isn't in this state," said the voice on the telephone. It was very patient. "Is there?"` }] },
      leave: { say: `Say how sorry you are, and leave it in {who.his} name.`, hint: `The same as before, with somebody new. {who} would have to be told a little.`, goes: [{ odds: by('presence', 0.3), does: [(s) => { const x = pot(s); if (x) { x.who = s.n('who'); x.asked = undefined; } }, new FamilyTrust(6)], ends: `You told {who.him} that it was a kind of trust. It is. {who.He} went on wearing black for a year, and never once mentioned the sea.` }, { does: [(s) => { back(s.w, s.n('pot')); }, new FamilyTrust(-30)], ends: `{who.He} sold it in nine days, for half of what it was worth, and went. There was a postcard. You had to tell them, and you had to do it in person.` }] },
    },
  },
  taken: {
    waits: 15, stamp: 'BEHIND A DOOR', art: 'badge', needs: ['a family\'s money'], cast: { who: whoever(), n: given() }, title: '{who} is inside, and rich', words: `They've locked up {who.name}. It had nothing to do with you. But when they lock somebody up, they look to see what they've got, and it turns out that {who} has got {n}.\n\nSomebody is going to ask {who.him} how. {who.He} has never been any good at stories.`,
    answers: {
      lawyer: { say: `Send {who.him} a lawyer, and a story to learn.`, hint: `It costs something. It ought to hold.`, does: [new Money(-90, 'a lawyer, and an uncle in Buffalo'), new Bond('who', 'v2_books_house', 10), new FamilyTrust(5)], ends: `There was an uncle in Buffalo. By the time that they asked, {who} had grown quite fond of him.` },
      move: { say: `Move it tonight, before anybody writes it down.`, hint: `It goes by your cunning.`, goes: [{ odds: by('cunning', 0.35), does: [(s) => { back(s.w, s.n('pot')); const f = fam(s); if (f) f.drop = (f.drop ?? 0) + s.n('n'); }, new FamilyTrust(9)], ends: `You had a man out of bed at the land office. When they looked, {who} had eleven dollars and a bicycle.` }, { does: [(s) => { back(s.w, s.n('pot')); }, new FamilyTrust(-18), new Doubt(18)], ends: `Somebody else had been to the land office first. There's a seal on it now, and it belongs to the state, which has let it to a dentist.` }] },
    },
  },
  count: {
    waits: 15, stamp: 'THE NEW MAN', art: 'table', needs: ['a family\'s money'], cast: { who: whoever(), was: new PersonPart({ age: [0, 130], anywhere: true }), n: given(), some: new SumPart((_c, so) => Math.round(Number(so.n) * 0.7)) }, title: '"How much is there?"', words: `{was.name} kept it all in {was.his} head, and in yours. Now there's only yours. {who.name} has {was.his} chair, and has had the cushion taken off it.\n\n"I know that there's money," {who.he} says. "I know that it's in names. {was.He} said that you'd tell me." {who.He} waits. "How much is there?"\n\nIt's {n}. {who.He} doesn't know that.`,
    answers: {
      all: { say: `"{n}. I'll write down the names."`, hint: `It's true. You're worth less to them once it's written down, and they'll never doubt you again.`, does: [new FamilyTrust(34), new Esteem('who', 'v2_books_count', 24)], ends: `{who.He} read the list, and burned it in the ashtray, and gave you back the pencil. "{was.He} said it'd be that," {who.he} said. "To the dollar. I wanted to see what you'd say."` },
      less: { say: `"{some}."`, hint: `The rest is yours, if {who.he} hasn't been told. You can't take it back.`, goes: [{ odds: by('nerve', 0.2), does: [(s) => { const f = fam(s)!, n = s.n('n') - s.n('some'); f.kept += n; for (const x of f.pots) x.n = Math.round(x.n * 0.7); pay(s.w, n, 'what nobody asked about'); }, new FamilyTrust(8)], ends: `{who.He} nodded. Nobody in the room looked at anybody. You've gone over it since, a good many times, and you still think that there was something about the way that {who.he} nodded.` }, { does: [(s) => { const b = booksOf(s.w)!; b.clients = b.clients.filter((k) => k.id !== b.family!.client); b.family = undefined; s.you.health = Math.max(12, s.you.health - 45); }, new Slight('who', 'v2_books_short', 40), new Talk(-12)], ends: `"{was.He} told me {n}," {who.he} said. {who.He} sounded sorry. They broke the hand that you write with, and then somebody drove you to the hospital, and waited, to make sure that they set it.` }] },
    } as BookCard['answers'], auto: 'all',
  },
  short: {
    waits: 15, stamp: 'A TABLE AT THE BACK', art: 'table', needs: ['a family\'s money'], cast: { who: whoever(), n: given() }, title: 'Repairs', words: `"Tell me about repairs," {who.name} says.\n\n{who.He} isn't angry. {who.He} has a plate in front of {who.him}, and a page of yours beside it, with a little sauce on one corner. There's {n} of repairs. {who.He} has been to look at the roof.`,
    answers: {
      back: { say: `Put it on the table. All of it, tonight.`, cost: 'n', hint: `You were waiting for the question. It's nearly the same as being honest.`, does: [(s) => { const f = fam(s); if (f) f.kept = 0; }, new FamilyTrust(-8)], ends: `{who.He} counted it, and pushed a little of it back across to you. "For the roof," {who.he} said.` },
      story: { say: `Tell {who.him} about the roof.`, hint: `It goes by your cunning. {who.He} has seen the roof.`, goes: [{ odds: by('cunning', 0.05), does: [(s) => { const f = fam(s); if (f) f.kept *= 0.3; }], ends: `You were very good about the slates. {who.He} listened with {who.his} head on one side. "I didn't look at that side," {who.he} said.` }, { does: [(s) => { const b = booksOf(s.w)!; b.clients = b.clients.filter((k) => k.id !== b.family?.client); b.family = undefined; s.you.health = Math.max(10, s.you.health - 50); }, new Slight('who', 'v2_books_short', 45), new Talk(-14)], ends: `{who.He} let you finish. Then two men took you to look at the roof.` }] },
    } as BookCard['answers'], auto: 'back',
  },
};

/** The ones that wait for a quiet month. */
export const DECK: Record<string, BookCard> = {
  shares: {
    years: [1928, 1929], every: 999, weight: 9, stamp: 'ELEVEN BOXES', art: 'papers', when: (w) => booksOf(w)!.clients.length > 2 && w.day < 3500, cast: { who: owner(), stake: sum(260) }, title: 'It\'s in all of them',
    words: `You've noticed it the way that you notice a smell. {who.name} owns a piece of a radio company. So does nearly everybody else on your shelf. {who} has borrowed against the shop to buy more, and the bank that lent it to {who.him} has bought some too. They're all in the same six names, and they've all paid for them with each other's money.\n\nNobody else has read all of these boxes. Nobody else could have.`,
    answers: {
      tell: { say: `Go round to every one of them, and tell them to sell.`, hint: `They'll think that you've gone mad. You'd be right, or you'd be finished.`, does: [(s) => { booksOf(s.w)!.had.told29 = s.w.day; }, new Talk(-6)], ends: `They were very nice about it. {who} asked if you were sleeping. Some of them sold, to make you go away.` },
      bet: { say: `Say nothing, and bet {stake} that it falls.`, cost: 'stake', hint: `It could be a year. It could be never.`, does: [(s) => { booksOf(s.w)!.had.bet29 = s.n('stake'); }], ends: `The man who took the bet called his partner over to look at you.` },
      nothing: { say: `Shut the last of the boxes. It isn't your money.`, ends: `You didn't sleep well. In the morning the paper said that everybody would be rich, and it gave the date.` },
    },
  },
  after: {
    years: [1929, 1931], every: 999, weight: 30, stamp: 'NOVEMBER', art: 'papers', when: (w) => yearOf(w.day) > 1929 || w.day > 3600, cast: { who: owner() }, title: 'You can hear people on the stairs',
    words: [[(s) => !!booksOf(s.w)!.had.told29, `Some of them had sold. They're standing in your room with their hats on, and they can't say anything. {who.name} hadn't. {who.He} has come up as well, to tell you that you'd said so.`], [(s) => !!booksOf(s.w)!.had.bet29, `It fell. A man came with your winnings in a small case, and asked you how you'd known. You said that you'd read it. {who.name} was coming up the stairs as he went down. {who.He} has lost the shop, or will by Friday.`], [(s) => !booksOf(s.w)!.had.told29 && !booksOf(s.w)!.had.bet29, `It has fallen, all of it, in six names. {who.name} is on your stairs, and there's a line behind {who.him}. "You read it," {who.he} says. "Every month. Did you see it?"`]],
    answers: {
      help: { say: `Keep all of their books for nothing, until it's over.`, hint: `It'll be a thin year. They'd never forget it.`, does: [new Talk(16), new Owes('who', 'v2_books_years', 26), (s) => { const b = booksOf(s.w)!; if (b.had.bet29) pay(s.w, b.had.bet29 * 9, 'a bet that it would fall'); if (b.had.told29) b.name = Math.min(100, b.name + 22); for (const k of b.clients) k.trust = Math.min(100, k.trust + 20); }, new Money(-160, 'a year of it for nothing')], ends: `Some of them paid you in bread. One of them paid you with a clock, and it's still right.` },
      work: { say: `Put the kettle on, and begin with the first one.`, does: [new Talk(7), (s) => { const b = booksOf(s.w)!; if (b.had.bet29) pay(s.w, b.had.bet29 * 9, 'a bet that it would fall'); if (b.had.told29) b.name = Math.min(100, b.name + 22); }], ends: `You worked until it was light. You saved three of the shops. You did the sums for the others twice.` },
      buy: { say: `Ask {who} what {who.he} wants for the shop.`, hint: `It's worth a quarter of what it was. Somebody is going to have it.`, does: [(s) => { const b = booksOf(s.w)!; if (b.had.bet29) pay(s.w, b.had.bet29 * 9, 'a bet that it would fall'); }, new Money(240, 'what you bought from people who had to sell'), new Talk(-10), new Slight('who', 'v2_books_bought', 24)], ends: `{who.He} signed it on your desk, with your pen. You sold it on in the spring. You've never been able to use the pen.` },
    },
  },
  two: {
    every: 60, weight: 1.4, stamp: 'TWO BOXES', art: 'papers', when: (w) => booksOf(w)!.clients.length > 3, cast: { who: owner(), other: new PersonPart({ life: false, age: [18, 95], also: (p, { w }, so) => p.id !== so.who && !!booksOf(w)?.clients.some((k) => k.owner === p.id && k.id !== booksOf(w)!.family?.client) }) }, title: ['One of them is about to go under', 'The same money, twice'],
    words: [`{who.name} is going to be broke by the summer. You know because you did the sum. {who.He} doesn't, because you haven't told {who.him} yet.\n\n{other.name} is going to lend {who.him} everything that {other.he}'s got. You know that because it's in the other box.`, `It took you a while to see it. {other.name} has written down a loan, and {who.name} has written down a gift. It's the same money, on the same day. It's all that {other} has, and by June there won't be any of it.`],
    answers: {
      other: { say: `Tell {other} not to lend it.`, hint: `You'd be telling one client what's in another one's box.`, does: [new Owes('other', 'v2_books_saved', 22), new Slight('who', 'v2_books_talked', 20), new Talk(-4)], ends: `{other} didn't ask how you knew. By the end of the week, {who} had asked everybody.` },
      who: { say: `Tell {who} the truth, and nobody else.`, hint: `It goes by your presence.`, goes: [{ odds: by('presence', 0.32), does: [new Bond('who', 'v2_books_plain', 16), new Talk(6)], ends: `{who.He} went and told {other} {who.self}. They're partners now. It was half of what either of them had wanted, and it's still open.` }, { does: [new Slight('other', 'v2_books_silent', 18), new Talk(-2)], ends: `{who.He} thanked you, and borrowed the money on the way home. {other} found out in June, and then found out that you'd known since March.` }] },
      quiet: { say: `Say nothing to either of them. It's what you're for.`, does: [new Slight('other', 'v2_books_silent', 14)], ends: `You wrote it down in both of the books, in the same ink. It balanced.` },
    },
  },
  machine: {
    every: 260, weight: 1, stamp: 'A MAN WITH A CASE', art: 'papers', cast: { man: local(22, 55, { sex: 'm' }), cost: sum(140) }, title: ['It never gets tired', 'It does it by itself'],
    words: [[(s) => yearOf(s.w.day) < 1955, `{man.name} has a machine in a case. It has ninety keys and a handle. You put in a column, and pull the handle, and it tells you, with a noise like a small tram. It would do in a morning what takes you a week.\n\n"It's never wrong," he says. You've been looking at the total. It's right.`], [(s) => yearOf(s.w.day) >= 1955 && yearOf(s.w.day) < 1980, `{man.name} would like you to put it all on cards. Not you: a girl would, with a machine, and then another machine would read them, in a building across town with no windows. He has a photograph of the building.\n\nHe has never once used the word "adding".`], [(s) => yearOf(s.w.day) >= 1980, `{man.name} changes one number, and all of the others change. He does it again, to watch your face. It's green, and it hums, and it would sit where the lamp is.`]],
    answers: {
      buy: { say: `Clear a space for it.`, cost: 'cost', hint: `You can do more books. You'll look at each of them a little less.`, does: [(s) => { const b = booksOf(s.w)!; b.small += 8; for (const x of b.clerks) x.craft = Math.min(100, x.craft + 15); }, new Talk(3)], ends: `It was never wrong. That was the trouble with it. You'd got used to stopping when something was.` },
      race: { say: `Race it.`, hint: `It goes by your acumen. People would come to watch.`, goes: [{ odds: by('acumen', 0.02), does: [new Talk(13), new Name('cunning', 3)], ends: `You beat it by four seconds. The shop downstairs had closed, so that they could all come up. He shook your hand, and there was a line of ink down the side of it, and he looked at that for some time.` }, { does: [new Talk(4)], ends: `It beat you by a page and a half. But it had put in a seven where there was a one, because he had, and you'd noticed. They clapped you all the same.` }] },
      no: { say: `"It doesn't know when somebody is lying."`, does: [new Talk(2)], ends: `He thought about that. "It isn't really what it's for," he said.` },
    },
  },
  who_has: {
    every: 66, weight: 1.2, stamp: 'A FRIENDLY VISIT', art: 'street', cast: { man: crook(), who: owner() }, title: ['He\'d only like a name', 'Which of them keeps it at home?'],
    words: [`{man.name} sits on the corner of your desk. {man.He} isn't after anything of yours. But you must know who keeps money in the shop overnight, {man.he} says. Somebody like you must know that without even thinking.\n\nYou were thinking of {who.name}. You hope that it didn't show.`, `"I wouldn't ask you to do anything," {man.name} says. {man.He} has brought you a cigar. "I'd say some names, and you'd go on with your work. If you stopped writing, I'd know."\n\n{man.He} has said two of them. {who.name} is going to be the next.`],
    answers: {
      write: { say: `Go on writing.`, hint: `It goes by your nerve.`, goes: [{ odds: by('nerve', 0.34), does: [new Talk(2)], ends: `You wrote the same word nineteen times. {man.He} got to the end of the street, and thanked you, and left the cigar.` }, { does: [new Slight('who', 'v2_books_talked', 18), new Talk(-5)], ends: `You didn't stop. But the pencil broke. They were in {who}'s by the Sunday, and they knew which floorboard.` }] },
      warn: { say: `Go round to {who}, as soon as he has gone.`, hint: `{man} may see you go.`, does: [new Owes('who', 'v2_books_saved', 18), new Talk(5), new Slight('man', 'refused_favour', 10)], ends: `{who.He} had it in a biscuit tin. You both looked at it. Then {who.he} went and sat on it, in {who.his} coat, until the bank opened.` },
      name: { say: `Stop writing.`, hint: `There'd be something in it for you, and you'd never have said a word.`, does: [new Money(130, 'a cigar, with something round it'), new Slight('who', 'v2_books_talked', 26), new Talk(-9), new Knows('man', 'Asked which of the shops kept its money at home, and went there.')], ends: `It was eleven seconds. {who} had been saving it for nine years. {who.He} brought you the box as usual that month, and there was much less in it, and {who.he} said that {who.he} was sorry about the writing.` },
    } as BookCard['answers'],
  },
  mercy: {
    every: 30, weight: 3, stamp: 'SOMEBODY ON THE STAIRS', art: 'door', when: (w) => spared(w).length > 0, cast: { who: new PersonPart({ life: false, age: [16, 100], also: (p, { w }) => spared(w).includes(p.id), better: () => 1 }) }, title: 'Somebody you let off',
    words: [`{who.name} has been standing outside for some time. You could see {who.his} shoes under the door. It has been a year, and more, since you told {who.him} to stop, and said that somebody had carried a seven.\n\n{who.He} has something in {who.his} hand.`],
    answers: { in: { say: `Open the door.`, does: [(s) => { delete booksOf(s.w)!.had[`mercy:${s.n('who')}`]; }], goes: [{ odds: 0.72, does: [new Bond('who', 'v2_books_first', 14), new Talk(5), new Knows('who', 'Would do a great deal for you, and has only been asked to stop.')], ends: `It was the last of it, eleven dollars. {who.He} had written down every payment, on the back of the first page that you'd ever caught {who.him} with. It added up. You showed {who.him} that it did.` }, { does: [new Talk(-4), (s) => { const k = booksOf(s.w)!.clients.find((x) => x.staff.some((y) => y.id === s.n('who'))); if (k) { k.trust -= 16; k.staff = k.staff.filter((x) => x.id !== s.n('who')); } }], ends: `It was a letter to the owner, and it was all in there. {who.He}'d done it again. {who.He} had wanted you to be the first to know, because you'd been kind about it. The owner was the second, and asked how long you'd known.` }] }, wait: { say: `Let {who.him} put it through the letter box.`, does: [(s) => { delete booksOf(s.w)!.had[`mercy:${s.n('who')}`]; }, new Slight('who', 'v2_books_wrong', 4)], ends: `It was the last of the money, and a receipt that {who.he}'d made out to {who.self}. You heard {who.him} go down the stairs, one at a time.` } },
  },
  wrong: {
    every: 24, weight: 4, stamp: 'IT WASN\'T THEM', art: 'papers', when: (w) => wrongs(w).length > 0, cast: { who: new PersonPart({ life: false, age: [16, 100], also: (p, { w }) => wrongs(w).includes(p.id), better: () => 1 }) }, title: 'You had the wrong name',
    words: `They've caught somebody with a hand in the drawer. It was {who.name}. It had been {who.name} all along, and you'd said another name, out loud, in front of people. Whoever it was has found other work since, across the river, for less.\n\nNobody has mentioned it to you. That's how you know that they all have.`,
    answers: {
      go: { say: `Cross the river, and say it to their face.`, does: [new Talk(7), new Name('honour', 4), (s) => { clearWrong(s); }], ends: `It was a kitchen with a baby in it. You'd got something ready, and you said the first half of it. "You came all this way," they said, and then nobody knew what to do, and there was soup.` },
      send: { say: `Send money, and don't sign the note.`, does: [new Money(-50, 'something that you owed'), new Talk(2), (s) => { clearWrong(s); }], ends: `It came back on the Thursday, in the same envelope. They'd known the handwriting.` },
      leave: { say: `Everybody's wrong sometimes.`, does: [new Talk(-5), (s) => { clearWrong(s); }], ends: `It's true. You wrote it at the top of a page, to see how it looked.` },
    },
  },
  known: {
    every: 44, weight: 1.6, needs: ['something on somebody'], stamp: 'THE OTHER BOOK', art: 'envelope', cast: { who: new PersonPart({ age: [16, 110], also: (p, { w }) => held(w).some((x) => x.who === p.id), better: () => 1 }), sum: sum(150) }, title: ['What would it take?', '{who} would like it back'],
    words: [`{who.name} has thought of nothing else, {who.he} says. {who.He} sees you in the street, and you nod, and {who.he} can't eat. {who.He} has {sum}. {who.He} would like you to tear out a page.`, `"I'm not well," {who.name} says. "I'd like to go without it being written down anywhere." There's {sum} on your desk. You hadn't seen {who.him} put it there.`],
    answers: {
      burn: { say: `Tear it out, and give {who.him} the money back.`, does: [drops, new Bond('who', 'v2_books_burned', 26), new Name('honour', 5)], ends: `{who.He} watched it burn, all the way to your fingers. Then {who.he} asked you why. You'd been wondering what you'd say, and you still are.` },
      take: { say: `Take the {sum}, and tear it out.`, does: [drops, new Money(150, 'a page from the other book')], ends: `{who.He} counted it out for you, and you counted it again, because you always do.` },
      keep: { say: `"I'd sooner have it than the money."`, hint: `It's worth more. So are you, to somebody who might want it to stop.`, does: [new Slight('who', 'v2_books_held', 24), new Dread('who', 'v2_books_kept', 8)], ends: `{who.He} nodded for rather a long time. On the way out {who.he} looked at your lamp, and your window, and how far it was to the ground.` },
    },
  },
  clerk: {
    every: 80, weight: 1.6, needs: ['a clerk'], stamp: 'THE OTHER DESK', art: 'papers', cast: { who: new PersonPart({ age: [16, 100], also: (p, { w }) => !!booksOf(w)?.clerks.some((x) => x.id === p.id), better: () => 1 }) }, title: ['{who} has found something', '{who} stayed late'],
    words: [`{who.name} has been standing by your desk. {who.He} has found something in one of the small ones, and it isn't small. {who.He} has checked it four times. {who.He} wants to know if {who.he} ought to have looked.`, `You came back for your umbrella, and the lamp was on. {who.name} had six of your old pages out, and was copying the way that you do it. {who.He} went red to the ears.`],
    answers: {
      teach: { say: `Pull up the other chair, and show {who.him} the rest of it.`, does: [(s) => { const x = booksOf(s.w)!.clerks.find((q) => q.id === s.n('who')); if (x) x.craft = Math.min(100, x.craft + 28); }, new Bond('who', 'v2_books_taught', 18)], ends: `You were there until two. {who.He} saw it before you did, once. You didn't say so until the next day.` },
      theirs: { say: `"It's yours. Put your own name on it."`, does: [(s) => { const b = booksOf(s.w)!, x = b.clerks.find((q) => q.id === s.n('who')); if (x) x.craft = Math.min(100, x.craft + 14); b.small += 3; }, new Bond('who', 'v2_books_taught', 26), new Talk(3)], ends: `{who.He} wrote it very small. Somebody came all the way from home to see it.` },
      no: { say: `"We don't look. We add."`, does: [new Slight('who', 'v2_books_wrong', 6)], ends: `{who.He} put it all back in the right order. It was the right order. You looked, afterwards.` },
    },
  },
  kid: {
    every: 70, weight: 1.1, stamp: 'YOUR OWN KITCHEN', art: 'table', cast: { kid: kin() }, title: '{kid} needs a favour from a pencil', words: `{kid.name} is your {kid.kin}, and has got into the habit of spending money before it's there. {kid.He} would like to borrow some from a bank. The bank would like to see what {kid.he} makes.\n\n"You'd only have to write it down," {kid} says. "They'd believe you. Everybody believes you."`,
    answers: {
      write: { say: `Write it down.`, hint: `It's for family. It's your name.`, does: [(s) => { booksOf(s.w)!.signed.push({ d: s.w.day, client: `${s.p('kid')!.first}'s letter to the bank`, owner: s.n('kid'), n: era(s.w, 200), false: true, how: ['signed'] }); }, new Bond('kid', 'v2_books_house', 14)], ends: `The bank said that it was the clearest letter they'd ever had. {kid} bought a car with it.` },
      lend: { say: `Lend it to {kid.him} yourself, and write that down.`, does: [new Money(-90, 'a loan, in the family'), new Owes('kid', 'v2_books_house', 14)], ends: `{kid} has paid back some of it. It's all in a small book with a red cover, and {kid.he} has asked you twice to stop leaving it on the table.` },
      show: { say: `Sit {kid.him} down, and show {kid.him} where it goes.`, does: [new Learns('kid', 'acumen', 1), new Slight('kid', 'v2_civil_no', 3)], ends: `It goes on hats. You were both surprised.` },
    },
  },
  bank: {
    every: 200, weight: 3, stamp: 'A HEAVY ENVELOPE', art: 'envelope', when: (w) => booksOf(w)!.name > 62 && !lies(w).length && !booksOf(w)!.family && !booksOf(w)!.had.board, cast: { who: local(45, 80), seat: sum(75) }, title: 'There\'s a chair with a brass plate on it', words: `{who.name} is on the board of a bank, and has a very soft voice. They've had somebody look into you. It took two months. There isn't a page anywhere with your name on it that isn't so, and {who.he} says that they looked again, because nobody could believe it.\n\nThere's an empty chair. It's {seat} a month, and you'd have to come in through the front.`,
    answers: {
      sit: { say: `Sit in it.`, hint: `They pay you every month. They'd like you to stay as you are.`, does: [(s) => { booksOf(s.w)!.had.board = s.w.day; }, new Talk(12), new Jots('Sat down in a chair with a brass plate on it.')], ends: `There was a pad in front of each chair, and a pencil, and nobody had ever used one. You used yours. By the end of the hour they'd all stopped talking, and were watching you write.` },
      no: { say: `"I'd miss the stairs."`, does: [new Talk(9)], ends: `"What stairs?" {who.he} said. It's told all over the city, that you turned down a bank because of some stairs.` },
    },
  },
  chair: {
    every: 90, weight: 4, needs: ['a family\'s money'], stamp: 'A TABLE AT THE BACK', art: 'table', when: (w) => { const f = familyOf(w)!; return !mine(w) && f.trust > 66 && w.day - f.since > 1000; }, cast: { who: new PersonPart({ life: true, age: [24, 100], also: (p, { w }) => p.id === familyOf(w)?.boss, better: () => 1 }) }, title: 'The chair on the left', words: `{who.name} has had them bring another chair. It's on {who.his} left, a little behind, where somebody could say something without {who.him} having to turn {who.his} head.\n\n"You've known what I've got for years," {who.he} says. "I'd like you to know what I'm going to do." Nobody has ever sat there who couldn't shoot. {who.He} says that {who.he} has thought about that, and has decided that it was a mistake.`,
    answers: {
      sit: { say: `Sit down in it.`, hint: `You'd belong to them, with a voice at the table. The books come with you. There's no going back to being nobody's.`, does: [(s) => { const o = s.w.outfits[s.p('who')!.outfitId!], full = Object.values(s.w.people).some((p) => p.outfitId === o.id && p.rank === 'consigliere' && p.died === undefined); join(s.c, o, s.you, full ? 'soldier' : 'consigliere'); s.you.standing = Math.max(s.you.standing, full ? 34 : 60); s.you.role = 'accountant'; }, new Bond('who', 'v2_books_chair', 26), new Jots('Sat down on the left.')], ends: `It was only a chair. But when you'd sat in it, everybody in the room moved a little, the way that people do in a boat.` },
      no: { say: `"I can see better from the stairs."`, hint: `You go on as you are. Not everybody gets to.`, does: [new FamilyTrust(-6), new Esteem('who', 'stood_up', 10)], ends: `{who.He} left it there. Nobody else has been asked to sit in it. People put their coats on it, and then see where it is, and take them off again.` },
    },
  },
};
/** Whoever he went to first, more than a year ago. */
function spared(w: World) { const b = booksOf(w)!; return Object.entries(b.had).filter(([k, d]) => k.startsWith('mercy:') && w.day - d > 380).map(([k]) => Number(k.slice(6))); }
/** Whoever it really was, where he said somebody else. */
function wrongs(w: World) { const b = booksOf(w)!; return Object.entries(b.had).filter(([k]) => k.startsWith('wrong:')).map(([, id]) => id); }
function clearWrong(s: Stage) { const b = booksOf(s.w)!; for (const [k, v] of Object.entries(b.had)) if (k.startsWith('wrong:') && v === s.n('who')) { delete b.had[k]; const c = b.clients.find((x) => `wrong:${x.id}` === k); if (c) c.staff = c.staff.filter((x) => x.id !== v); } }
function drops(s: Stage) { const b = booksOf(s.w)!; for (const x of b.known) if (x.who === s.n('who')) x.used = s.w.day; }
export { canLie, clerkFor, prospect, P, of };
