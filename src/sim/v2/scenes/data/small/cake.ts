// Whose cake is this? It has come to the player's party from the baker's with somebody else's name on it, "at rest", and next Thursday's date.
// The name is a real person's, and alive. The boy has mixed up two boxes, so there's another table, somewhere in the city, that is looking at
// "Many happy returns". Either somebody means to have that funeral, and is tidy about it, or it was ordered by a sensible child, because the
// doctor said Wednesday and the baker wants a week for marzipan, and the old one has got out of bed and asked for an egg.
import { murder, reconcile, warn } from '../../../../acts';
import { dateOf } from '../../../../calendar';
import { Bond, Dread, Esteem, Health, Learns, Marker, Name, Shame, Slight, Standing } from '../../../../cards/results';
import '../../../../cards/family/card';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, ReasonPart } from '../../../../directors/parts';
import { numberWord } from '../../../../text';
import type { Person, World } from '../../../../types';
import { age, ensureIndex, hatredOf, P } from '../../../../world';
import { free, isAlive, me, mine, type Ctx } from '../../../kit';
import { by, kinFeel, stranger, sum } from '../../cast';
import { Marks, runOf, Story, Then } from '../../kit';

// ---------------------------------------------------------------- whose name could be on it

const HATES = 26;
/** Two people with one name in one story is one too many. */
const apart = (w: World, p: Person, so: Cast, ...keys: string[]) => [me(w), ...keys.map((k) => P(w, Number(so[k] ?? -1)))].every((q) => q?.first !== p.first);
const grown = (w: World, p: Person | undefined): p is Person => free(w, p) && age(w, p) >= 21 && p.id !== me(w).id && p.rank !== 'boss' && stranger(w, p) && p.first !== me(w).first;
/** Whoever this one would like to bury, and could be asked to a party. */
const wouldBury = (w: World, p: Person, q: Person | undefined): q is Person => grown(w, q) && age(w, q) < 62 && q.houseId !== p.houseId && q.first !== p.first && q.last !== p.last;
const hated = (w: World, p: Person) => [...ensureIndex(w).rm.get(p.id)?.values() ?? []].filter((r) => hatredOf(r) > HATES).map((r) => w.people[r.b]).filter((q) => wouldBury(w, p, q));
const hates = (w: World, p: Person, q: Person) => { const r = ensureIndex(w).rm.get(p.id)?.get(q.id); return !!r && hatredOf(r) > HATES && wouldBury(w, p, q); };
const everybody = (w: World) => [...ensureIndex(w).alive].map((id) => w.people[id]);
const buries = (w: World, p: Person) => grown(w, p) && p.outfitId !== null && hated(w, p).length > 0;
/** A grown child who sees to things, and the very old one that the things are for. */
const failing = (w: World, k: Person) => (free(w, k) && age(w, k) >= 28 && stranger(w, k) && k.first !== me(w).first ? [k.father, k.mother].map((id) => P(w, id)).find((p): p is Person => free(w, p) && age(w, p) >= 74 && stranger(w, p) && p.first !== me(w).first && p.first !== k.first) : undefined);
/** The Thursday that's on the cake: next week's, whatever today is. */
const thursday = (w: World) => { let d = w.day + 4; while (dateOf(d).wd !== 4) d++; return d; };

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const inWords = (n: number) => (n <= 20 ? numberWord(n) : n > 99 ? 'a hundred' : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${numberWord(n % 10)}` : ''}`);
const He = (p: Person) => (p.sex === 'm' ? 'He' : 'She'), him = (p: Person) => (p.sex === 'm' ? 'him' : 'her'), his = (p: Person) => (p.sex === 'm' ? 'his' : 'her');
addWords({
  /** What the party is for. It's a birthday if somebody has one about now. */
  ck_party: (s) => { const p = s.p('honour'); if (!p) return 'You\'re giving a party'; const gap = Math.abs(dateOf(p.born).m * 30 + dateOf(p.born).d - dateOf(s.w.day).m * 30 - dateOf(s.w.day).d); return Math.min(gap, 360 - gap) < 16 ? `It's ${p.first}'s birthday` : `You're giving a party for ${p.first}`; },
  /** Whose name it is, and how they were when anybody last looked. */
  ck_named: (s) => {
    const p = s.p('named')!, a = inWords(age(s.w, p)), at = s.w.hoods[p.hood]?.name ?? 'the next street';
    if (s.x.truth === 'early') return `${p.first} is ${a}, and lives in ${at}, and isn't dead. Somebody here saw ${him(p)} at the window this morning, shouting at a dog.`;
    const whose = p.id === s.you.capo ? `the one that you answer to` : p.outfitId === s.you.outfitId && p.outfitId !== null ? (p.rank === 'capo' ? 'one of your capos' : 'one of yours') : p.outfitId === null ? `lives in ${at}` : `with ${s.w.outfits[p.outfitId].name}`;
    return `${p.first} is ${a}, and ${whose}. ${He(p)} isn't dead. There's nothing the matter with ${him(p)} at all, that you've heard of.`;
  },
  /** Who the one with the grudge is to the player. */
  ck_who: (s) => { const p = s.p('buyer')!; return p.id === s.you.capo ? 'the one that you answer to' : p.outfitId === null ? 'a neighbour' : p.outfitId === s.you.outfitId ? (p.rank === 'capo' ? 'one of your capos' : 'one of yours') : `with ${s.w.outfits[p.outfitId].name}`; },
  /** The Tuesday before it, which on a Monday is eight days off. */
  ck_tue: (s) => (s.n('thu') - s.w.day > 9 ? 'Tuesday week' : 'Tuesday'),
  ck_age: (s) => { const p = s.p('named'); return p ? inWords(age(s.w, p)) : 'old'; },
  ck_own: (s) => (s.p('named') ? his(s.p('named')!) : 'their'),
});

// ---------------------------------------------------------------- the days

const Thursday = (chapter: string) => (s: Stage) => { const r = runOf(s.w, s.x.run); if (r) { r.next = chapter; r.day = Math.max(s.w.day + 1, s.n('thu')); } };
/** It's going to go as somebody planned it, on the Tuesday. */
const Tuesday = (s: Stage) => { runOf(s.w, s.x.run)?.due.push({ deed: 'tuesday', day: Math.max(s.w.day + 1, s.n('thu') - 2) }); Thursday('wake')(s); };
const settled = (how: string) => (s: Stage) => { const p = s.p('buyer'), q = s.p('named'); if (isAlive(p) && isAlive(q)) reconcile(s.c, p, q, how); };
/** What the city calls somebody who has seen a cake like that with their own name on it. */
const late = (s: Stage) => { const p = s.p('named'); if (isAlive(p) && !p.nick) { p.nick = 'the Late'; p.nickWhy = `${dateOf(s.w.day).y}: the cake was ordered too early`; } };
const did = (as: string) => new Marks('did', as), ended = (as: string) => new Marks('ended', as);

export const CAKE = new Story('v2_s_cake', {
  name: 'Whose cake is this?', about: 'It has come to your party with the wrong name on it, and a date.', small: true,
  years: [1920, 2019], rests: 50, first: 'box',
  cast: {
    truth: new ReasonPart({ murder: ({ w }: Ctx) => (everybody(w).some((p) => buries(w, p)) ? 1.2 : 0), early: ({ w }: Ctx) => (everybody(w).some((p) => !!failing(w, p)) ? 1 : 0) }),
    // the one who ordered it comes first, and then whoever it was for: the other way round everybody would have to be asked about everybody
    buyer: new PersonPart({ age: [21, 90], also: (p, { w }, so) => (so.truth === 'early' ? !!failing(w, p) : buries(w, p)), better: (p, { w }, so) => (so.truth === 'early' || p.outfitId !== mine(w)?.id ? 1 : hated(w, p).some((q) => q.outfitId === p.outfitId) ? 60 : 4) }),
    named: new PersonPart({ age: [21, 110], also: (p, { w }, so) => { const b = P(w, Number(so.buyer)); return !!b && (so.truth === 'early' ? failing(w, b)?.id === p.id : hates(w, b, p)); }, better: (p, { w }, so) => (so.truth !== 'early' && p.outfitId !== null && p.outfitId === mine(w)?.id ? 40 : 1) * (p.id === me(w).capo ? 3 : 1) }),
    baker: new PersonPart({ life: false, roles: ['baker'], age: [24, 80], also: (p, { w }, so) => stranger(w, p) && apart(w, p, so, 'named', 'buyer') }),
    honour: new Close([RING.mate, RING.children, RING.parents, RING.siblings, RING.grandparents, RING.nephews, RING.cousins, RING.mates], { age: [2, 120], optional: true, also: (p, { w }, so) => p.rank !== 'boss' && apart(w, p, so, 'named', 'buyer', 'baker') }),
    thu: new NotePart(({ w }) => thursday(w)),
  },
  later: { small: sum(30) },
  doors: {
    back: (s) => (s.x.truth === 'early' ? 'kin' : 'door'), guest: (s) => (s.x.truth === 'early' ? 'old' : 'guest'),
    wake: (s) => (isAlive(s.p('named')) ? '' : 'wake'),
  },
  deeds: { tuesday: (s) => { const a = s.p('buyer'), b = s.p('named'); if (free(s.w, a) && free(s.w, b)) murder(s.c, a, b, { reason: 'an old quarrel' }); } },
  chapters: {
    box: {
      stamp: 'YOUR PARTY', art: 'table', mood: 'light', size: 0.4, with: ['named', 'buyer', 'baker'], broken: 'nobody', title: ['It has a date on it', 'There were two boxes'],
      words: [
        `{ck_party}, and the house is full. The cake has come from {baker.name}'s, in a white box. Somebody has cut the string and lifted the lid, and has come to find you, and won't say why.\n\nIt's a beautiful cake. It has white sugar lilies all round the edge. It says "{named.name}, at rest", and under that there's a date, and it's next Thursday's.\n\n{ck_named} {baker} must have sent out two cakes this morning, and the boy has mixed them up. So somewhere in the city there's a table of people who have opened the other box, and are looking at yours.`,
        `"Don't let the children see it," somebody says in your ear. {ck_party}, and they're standing three deep in the front room, and the cake is on the sideboard with the lid off.\n\nIt came from {baker.name}'s this morning, in a white box. It's got sugar lilies on it. "{named.name}, at rest", it says, and then there's a date, which is next Thursday's.\n\n{ck_named} The boy from the baker's must have had two of them, and mixed them up. So yours has gone to the other table, wherever that is, and they've lifted the lid by now as well.`,
      ],
      answers: {
        cut: { say: `Cut it up, before anybody else can read it.`, hint: `Nobody here would ever know. Whoever ordered it will come and ask for it.`, does: [did('cut'), new Then('back', [0, 0])], ends: `You begin with the name, and have that piece yourself. It's marzipan underneath. Everybody says how good it is, and somebody asks why it had lilies.` },
        lid: { say: `Put the lid back on, and wait.`, hint: `Somebody has your cake. They'd want to change it, and they'd want to know if you had looked.`, does: [new Then('back', [0, 0])], ends: `You tell everybody that the cake isn't ready. They sing without it, and go home asking one another what was wrong with it.` },
        book: { say: `Go round to {baker}'s, and look in the order book.`, hint: `It'd say who had ordered it. You could be at their door before they were at yours.`, does: [new Marks('came', 'book'), new Then('back', [0, 0])], ends: [
          ['truth:murder', `It's in the book, in pencil: {buyer.name}, forty people, paid in advance. {baker} remembers it. "I said that I was sorry for the loss," {baker.he} says. "{buyer.He} said, thank you, but it wouldn't be until {ck_tue}."`],
          `It's in the book, in pencil: {buyer.name}, forty people, paid in advance. That's {named}'s own {buyer.son}. {baker} remembers it. "{buyer.He} asked if there was anything off," {baker.he} says, "for ordering early."`,
        ] },
        send: { say: `Send somebody to bring {named.name}. There's cake.`, hint: `{named.He} ought to see it. {named.He} might have some idea of who had ordered it.`, does: [new Then('guest', [0, 0])], ends: `You tell them not to say what's written on it.` },
      },
    },

    // -------------------------------------------------------------- somebody means to have that funeral
    door: {
      stamp: 'LATER THAT NIGHT', art: 'door', mood: 'tense', size: 0.6, with: ['named', 'buyer'], broken: 'nobody', title: ['A mix-up at the baker\'s', 'The other box'],
      words: [
        ['came:book', `{buyer.name} is {ck_who}. {buyer.He} opens the door {buyer.self}, and sees you, and then sees the box. There are four people behind {buyer.him}, round a table, with your cake in the middle of it. It says "Many happy returns". Nobody has touched it. They think that {named} sent it. They've been sitting there since six o'clock, trying to work out how {named.he} knew.\n\nEverybody has heard about {buyer} and {named}. They haven't said good morning to one another for years, and people leave a chair between them. {buyer.He} comes out on to the step, and pulls the door shut.\n\n"There's been a mix-up at the baker's," {buyer.he} says. "I'd take it kindly if you hadn't read that."`],
        `It's past eleven, and they've gone home. {buyer.name} is at the back door with a white box. {buyer.He}'s {ck_who}. "There's been a mix-up at the baker's," {buyer.he} says.\n\nIt's your cake. It says "Many happy returns", and nobody has touched it. They'd opened it in front of the others, and thought that it came from {named}, and that {named.he} knew. "We had a bad half hour with that," says {buyer}.\n\nEverybody has heard about {buyer} and {named}. They haven't said good morning to one another for years, and people leave a chair between them. [did:cut? {buyer.He} looks past you at a dirty plate, with one of the sugar lilies still on it.|"So I'd like the other one back," {buyer.he} says. "I'd take it kindly if you hadn't read it."]`,
      ],
      answers: {
        swap: { say: `Change boxes, and say good night.`, if: '!did:cut', hint: `You never saw it. {buyer} would be obliged to you, and {named} would have until {ck_tue}.`, does: [new Marker('buyer', 'small', 'gave back a cake'), did('swap'), Tuesday], ends: [['came:book', `{buyer.He} takes it from you, and goes in, and comes out again with yours. "I'm obliged to you," {buyer.he} says. When you get to the corner {buyer.he}'s still on the step.`], `{buyer.He} carries it off down the street with both hands, very level. "I'm obliged to you," {buyer.he} says, without turning round.`] },
        ate: { say: `"We ate it. Was there something wrong with it?"`, if: 'did:cut', hint: `{buyer.He}'d have to decide if you can read. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.35), does: [new Name('cunning', 4), new Learns('you', 'cunning', 0.6), ended('unsure')], ends: `You can see {buyer.him} wondering. {buyer.He} asks what it was like, and you say that it was a bit heavy. {buyer.He} would have to be sure of you, to go on with it, and {buyer.he} never is. On Thursday {named} is alive, and complaining about {named.his} feet.` },
          { does: [Tuesday], ends: `"No," says {buyer}. "It was only a cake." {buyer.He} leaves you yours. {buyer.He}'ll have to see {baker} about another one.` },
        ] },
        ask: { say: `"What has {named} done?"`, hint: `{buyer.He}'d have to say it out loud, to somebody who isn't in it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.28), does: [settled('over a cake, at two in the morning'), new Name('honour', 5), ended('peace')], ends: `It takes until two in the morning, and most of a cake. {buyer.He} tells it from the beginning, and by the time that {buyer.he} has got to the end {buyer.he} isn't so sure about the beginning. "I've paid for the hall," {buyer.he} says. You say that {named} likes a party as well as anybody. So that's what it was, on the Thursday. They still leave a chair between them.` },
          { does: [Tuesday], ends: `"You'd have to ask {named.him}," says {buyer}. "I'd do it before {ck_tue}."` },
        ] },
        no: { say: `"I read it. I'd leave {named} alone."`, hint: `{buyer.He}'d have to think again, with you knowing, and {buyer.he}'d hold it against you. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.32), does: [new Dread('buyer', 'v2_cake_read', 16), new Slight('buyer', 'v2_cake_read', 9), new Name('honour', 4), ended('stopped')], ends: `{buyer.He} looks at you for a long time. "It was only an idea," {buyer.he} says. On Thursday you have {named} round to dinner. You don't tell {named.him} what it's in aid of, and {named.he} thinks that you must want something.` },
          { does: [new Slight('buyer', 'v2_cake_read', 9), Tuesday], ends: `"Then I'd eat up," says {buyer}, and gives you your box. "They don't keep."` },
        ] },
        warn: { say: `Say good night. Then go and wake {named}.`, hint: `{named.He}'d live, and {named.he}'d owe you for it. After that {named.he}'d be ordering a cake of {ck_own} own.`, does: [(s) => { const a = s.p('named'), b = s.p('buyer'); if (isAlive(a) && isAlive(b)) warn(s.c, s.you, a, b); }, new Marker('named', 'large', 'came round in the night, about a cake'), ended('warned')], ends: `{named.He} comes down with a coat over everything. You tell {named.him} the day, and what it says on it, and how many it's for. "Forty?" says {named}. "Is that all {buyer.he} thought would come?"` },
      },
    },
    guest: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'tense', size: 0.6, with: ['named', 'buyer'], broken: 'nobody', title: 'It\'s spelt right',
      words: `{named.name} comes in rubbing {named.his} hands, pleased to have been asked. You take {named.him} into the kitchen, and shut the door, and lift the lid.\n\n{named.He} reads it twice. "It's spelt right," {named.he} says. Then {named.he} sits down. {named.He} knows of four people who'd order that, and {named.he} counts them for you on {named.his} fingers.\n\nThe baker's boy is at the back door by now. There has been a complaint about the other one. He won't say who from, and then he does. It's {buyer.name}, who's {ck_who}, and hasn't said good morning to {named} for years. That was the second finger. In the next room they've begun to sing.`,
      answers: {
        slice: { say: `Send it back to {buyer}, with a slice gone.`, hint: `{buyer.He}'d know who had been eating it. It goes by your nerve, and by how that looks on {buyer.his} table.`, goes: [
          { odds: by('nerve', 0.32), does: [new Dread('buyer', 'v2_cake_slice', 14), new Bond('named', 'v2_cake_told', 18), new Name('cunning', 4), ended('slice')], ends: `{named.first} has the lilies, and all of "at rest". They tell you that {buyer} opened the box in front of four people, and that nobody could think of anything to say. The hall has been let to somebody else. It's a christening.` },
          { does: [new Bond('named', 'v2_cake_told', 12), did('cut'), Tuesday], ends: `{named.first} has the lilies, and says that it's dry, and goes home feeling a good deal better. {buyer} looked at what had come back, and only asked the boy if {named.he} had walked or taken a cab.` },
        ] },
        keep: { say: `Keep {named.him} here until Friday.`, cost: 'small', booked: 'board and lodging, for a dead person', hint: `{named.He}'d eat a good deal. On Thursday there'd be forty people in a hall, and nobody for them to be sorry about.`, does: [new Bond('named', 'v2_cake_kept', 24), new Shame('buyer', 'v2_cake_fool', 6), late, ended('kept')], ends: `{named.first} has your back room, and wins at cards every night, and won't see that it isn't the moment. On the Thursday forty people go to a hall in black, and stand about, and go home again. {buyer} has had to tell every one of them that it was a mistake at the baker's. They call {named.him} the Late {named.first} now.` },
        both: { say: `Have the boy bring {buyer} as well.`, hint: `The two of them in one kitchen, with a cake knife, and your family singing next door. It goes by your presence.`, goes: [
          { odds: by('presence', 0.28), does: [settled('in a kitchen, over a cake'), new Name('honour', 6), ended('peace')], ends: `{buyer.He} comes, because {buyer.he} would sooner know. Nobody speaks. Then {named.first} cuts it, and gives {buyer} the piece with the date on, and stands there until {buyer.he}'s eaten it. It's four in the morning when they go, and they go together.` },
          { does: [new Slight('buyer', 'v2_cake_read', 10), did('cut'), Tuesday], ends: `{buyer.He} comes. {buyer.He} says that it's a nice cake, and that there must be two people of that name in the city. {buyer.He} wishes {named.first} a long life. {buyer.He} says it again on {buyer.his} way out, for luck.` },
        ] },
      },
    },
    wake: {
      stamp: 'THURSDAY', art: 'church', mood: 'dark', size: 0.6, with: ['buyer'], broken: '', title: 'You\'ll have some',
      words: `Somebody killed {named.name} on Tuesday night, so there's a wake after all, and you've gone to it. {buyer.name} has seen to everything. There are forty chairs, and a ham, and in the middle of the table there's a white cake with lilies on it. [did:cut? It's a new one, just like the other.|It's the same one. You'd know it anywhere.]\n\nPeople are saying how quickly it has all been arranged, and how good {buyer} has been. They'd had their differences, those two, and look at this. Now {buyer.he} is coming across the room to you with a plate, and there's a slice on it with most of the name.\n\n"You'll have some," says {buyer}.`,
      answers: {
        eat: { say: `Eat it.`, hint: `{buyer.He}'d know by that that you're never going to say anything. It'd be worth something to {buyer.him}.`, does: [new Marker('buyer', 'large', 'ate the cake, and said nothing'), new Name('honour', -6), new Learns('you', 'discretion', 0.8), ended('eaten')], ends: `{buyer.He} stands there until you've finished, and takes the plate.` },
        had: { say: `"No, thank you. I've had some."`, hint: `You'd say it loudly enough for the next table. {buyer.He}'d be careful of you after that.`, does: [new Dread('buyer', 'v2_cake_had', 20), new Name('cunning', 4), ended('had')], ends: `Two or three people turn round and look at the cake. {buyer} has only just this minute cut it. {buyer.He} puts the plate down, and it takes {buyer.him} two tries to find the table.` },
        tell: { say: `Find somebody of {named}'s, and tell them when it was ordered.`, hint: `They'd want to know. There'd be another wake after this one.`, does: [(s) => { const b = s.p('buyer'); if (isAlive(b)) kinFeel(s.w, s.p('named'), b, 'wound', 'v2_cake_date', 34, true); }, new Slight('buyer', 'v2_cake_told_them', 14), new Name('honour', 3), ended('told')], ends: `You only have to tell one of them. A baker wants a week for marzipan, and most of them have had a wedding in the family. They come in by twos and threes, and stand round the table, and count back. Nobody has any more of it. {buyer} is still going round with the plate.` },
      },
    },

    // -------------------------------------------------------------- somebody was only being sensible
    kin: {
      stamp: 'LATER THAT NIGHT', art: 'door', mood: 'warm', size: 0.4, with: ['named', 'buyer'], broken: 'nobody', title: ['"I think you\'ve got my {named.father}"', 'Somebody has to see to things'],
      words: [
        ['came:book', `You take it round yourself. {buyer.name} opens the door, and sees the box, and comes out on to the landing. "Keep your voice down," {buyer.he} says. "{named.He}'s up."\n\nThe doctor had given {named.first} until Wednesday, at the outside. The baker wants a week for marzipan, and the hall was only free on the Thursday, and somebody has to see to things. So {buyer} saw to them. And then this morning {named.first} got out of bed, and asked for an egg.\n\nYou can see {named.him} through the door, in {ck_own} dressing gown, with your cake in front of {named.him}. It says "Many happy returns". {named.He}'s reading it again. {named.He} says that it's the nicest thing that anybody has done for {named.him} in years.`],
        `{buyer.name} is at the back door, out of breath. "I think that you've got my {named.father}," {buyer.he} says.\n\nThe doctor had given {named.first} until Wednesday, at the outside. The baker wants a week for marzipan, and the hall was only free on the Thursday, and somebody has to see to things. So {buyer} saw to them. And then this morning {named.first} got out of bed, and asked for an egg.\n\n"{named.He} opened yours before I could stop {named.him}," says {buyer}. "It says 'Many happy returns'. {named.He} thinks that it's the nicest thing anybody has done for {named.him} in years. I couldn't get it away from {named.him}." [did:cut? {buyer.He} has seen the plates. "Oh," {buyer.he} says.|]`,
      ],
      answers: {
        swap: { say: `Give {buyer.him} the lilies, and let {named.first} keep yours.`, if: '!did:cut', hint: `Nobody else would have to know. There'd be a cake in that house with a date on it, and an old {named.man} who's up and about.`, does: [did('swap'), Thursday('own')], ends: [['came:book', `{buyer.He} takes it in past {named.him}, under a tablecloth, and puts it at the back of the larder. You can hear {named.first} asking who it was, and if they've come for their plate.`], `{buyer.He} takes it home under {buyer.his} coat. You go back in, and tell everybody that there's been a death at the baker's.`] },
        gone: { say: `"We've eaten it. It was very good."`, if: 'did:cut', hint: `{buyer.He}'d have nothing to hide any more, except a hall for forty people.`, does: [did('cut'), Thursday('own')], ends: `{buyer.He} sits down on your step, and starts to laugh. {buyer.He} says that it's the first thing that has gone right since Monday.` },
        hall: { say: `"Have your Thursday. Have {named.him} there for it."`, cost: 'small', booked: 'a band, for a funeral', hint: `The hall's paid for. {named.first} might like to hear what they'd have said. You'd be paying for some music.`, does: [did('hall'), Thursday('own')], ends: `{buyer} looks back at the kitchen. "What would I tell {clergy.named}?" {buyer.he} says.` },
        spoons: { say: `Eat it between you, now, standing up.`, if: '!did:cut', hint: `There'd be nothing for {named.him} to find. You'd be the only two who knew.`, does: [new Bond('buyer', 'v2_cake_spoons', 18), ended('spoons')], ends: `You do it with spoons. {buyer} has "at rest", and you have the name. After a time {buyer.he} starts to laugh, and has to hold on to the wall, and goes on holding on to it. The doctor had been very sure, {buyer.he} says.` },
      },
    },
    old: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'warm', size: 0.4, with: ['named', 'buyer'], broken: 'nobody', title: 'It\'s spelt right',
      words: `{named.name} takes the steps one at a time, in {ck_own} good coat. It's a long time since anybody sent for {named.him}. You take {named.him} into the kitchen, and lift the lid. {named.He} has to look for {ck_own} glasses.\n\n"They've spelt it right," {named.he} says. "That'll be {buyer}. That's my {buyer.son} all over." The doctor had told {buyer} Wednesday, at the outside. {named.first} heard it through the wall. The baker wants a week for marzipan, and the hall was only free on the Thursday. And then this morning {named.first} woke up feeling better, and had an egg.\n\n"I haven't liked to say anything," says {named.first}. "{buyer.He}'s gone to such a lot of trouble."`,
      answers: {
        slice: { say: `Give {named.him} the first slice.`, hint: `Somebody ought to have it while it's fresh. {buyer} would have to be told something in the morning.`, does: [new Health('named', 8), new Bond('named', 'v2_cake_first', 20), new Slight('buyer', 'v2_cake_first', 3), ended('first')], ends: `{named.He} has the piece that says "at rest", and then {named.he} has another. Somebody finds {named.him} a chair by the music. At two in the morning {named.he}'s still in it, and it's {named.he} who sees the last of them home.` },
        hall: { say: `"It's all paid for. You ought to go."`, cost: 'small', booked: 'a band, for a funeral', hint: `A hall, and forty people, all with something kind to say. You'd be paying for some music. {buyer} would have to be told.`, does: [new Bond('named', 'v2_cake_hall', 20), new Slight('buyer', 'v2_cake_hall_b', 3), late, ended('hall')], ends: `"Could I?" says {named.first}. So on the Thursday there are forty people in black, and a band, and {named.he}'s at the top table in {named.his} best. Eleven of them tell {named.him} that {named.he} was a good {named.father}. {named.He} owes money to three of those. {buyer} goes round with the ham, and can't look at anybody.` },
        both: { say: `Send for {buyer}, and leave them alone with it.`, hint: `They've each got something that they haven't liked to say.`, does: [new Bond('named', 'v2_cake_both', 12, 'buyer'), new Bond('buyer', 'v2_cake_both', 12, 'named'), new Bond('buyer', 'v2_cake_spoons', 10), ended('both')], ends: `There's nothing to be heard through the door for some time. Then you can hear {named.first}, and {named.he}'s laughing, and then {buyer} puts {buyer.his} head out. {buyer.He} has been crying, or laughing. {buyer.He} wants to know if there are any more forks.` },
      },
    },
    own: {
      stamp: 'THURSDAY', art: 'table', mood: 'warm', size: 0.5, with: ['named', 'buyer'], broken: '', title: ['The day on the cake', 'Who couldn\'t wait'],
      words: [
        ['did:hall', `It's Thursday, and the hall's full. There are forty people in black, and a band, and {clergy.named}, and {named.name} is at the top table in {named.his} best, beside the cake. Nobody ever told {named.him} before that {named.he} was a good {named.father}. Eleven people have, so far today, and {named.he} owes money to three of them.\n\n{named.He} waves you over. {named.He} has been looking at the icing. "This was ordered last week," {named.he} says. "I was ill last week." {buyer} is across the room, with a tray, going red. "So who was it," says {named.first}, "that couldn't wait?"`],
        ['did:cut', `It's Thursday. {named.name} has walked all the way to your door with a bill in {ck_own} hand. "One cake, with lilies," it says. "One hall, forty persons." It has {ck_own} name on it, and today's date.\n\n{named.He} sits down at your table, and puts it in front of you, and smooths it out. "Forty people had been told," {named.he} says. "I've had to tell every one of them that I was sorry."\n\nThere was a mix-up at the baker's, they've told {named.him}, and you'd know about it. "I'm not cross," says {named.first}. "I'd only like to know who it was that couldn't wait."`],
        `It's Thursday, which is the day on the cake. {named.name} has walked all the way to your door with a white box under {ck_own} arm. "I was looking for the jam," {named.he} says.\n\n{named.He} puts it on your table and takes the lid off, and you both look at it. "Forty people had been told," says {named.first}. "I've had to tell every one of them that I was sorry."\n\nThere was a mix-up at the baker's, they've told {named.him}, and you'd know about it. "I'm not cross," says {named.first}. "It's spelt right. I'd only like to know who it was that couldn't wait."`,
      ],
      answers: {
        truth: { say: `"It was {buyer}."`, hint: `{named.He}'d find out. {named.He} has a will, and a good memory, and not so long to use them in.`, does: [new Slight('named', 'v2_cake_ordered', 9, 'buyer'), new Slight('buyer', 'v2_cake_said', 9), new Esteem('named', 'v2_cake_said', 10), new Name('honour', 3), late, ended('truth')], ends: [['did:cut', `"{buyer.He} never could wait," says {named.first}. "{buyer.He} was born in a cab." {named.He} folds up the bill, and puts it away in {named.his} inside pocket. {named.He} doesn't say anything about the will.`], `"{buyer.He} never could wait," says {named.first}. "{buyer.He} was born in a cab." {named.He} asks if you've got a knife. {named.He} doesn't say anything about the will.`] },
        baker: { say: `"It was a mistake at the baker's."`, hint: `{named.He}'d know that it wasn't. {named.He} might be glad that you'd said it.`, does: [new Marker('buyer', 'small', 'said that it was the baker'), new Bond('named', 'v2_cake_baker', 12), new Learns('you', 'discretion', 0.5), ended('baker')], ends: `"With my name on it," says {named.first}. {named.He} thinks about that. Then {named.he} pats your hand. "You keep to that," {named.he} says. "If {buyer} asks you what I said, I believed you."` },
        me: { say: `"It was me. I'd heard that you were dead."`, cost: 'small', booked: 'a hall, that nobody was dead in', hint: `{named.He}'d tell everybody. They'd laugh at you, and not at {buyer}, and it'd be you that owed for the hall.`, does: [new Standing(-2), new Bond('buyer', 'v2_cake_me', 20), new Esteem('named', 'v2_cake_me', 10), new Name('generosity', 3), late, ended('me')], ends: `{named.He}'s delighted. "Then you owe {buyer} for a hall," says {named.first}, and {named.he} stands there while you pay it. {named.He} tells everybody that {named.he} can find. For a month, whenever you come into a room, somebody wants to know if you've come to measure them. {buyer} is the only one who doesn't laugh.` },
      },
    },
    nobody: {
      stamp: 'THE BAKER\'S', art: 'street', mood: 'plain', size: 0.2, title: 'Nobody has asked for it',
      words: `It's Friday, and nobody has ever come about that cake. So you've gone round to the baker's, and yours is there. Somebody had left it on the counter, they say, with the string back on, and hadn't given a name.\n\nIt says "Many happy returns". It has gone hard.`,
      answers: {
        eat: { say: `Take it home, and have it on Sunday.`, does: [ended('sunday')], ends: `Everybody has some. It's gone by the evening.` },
        leave: { say: `Let them sell it.`, does: [ended('window')], ends: `It's in the window for the whole of the next week, at half price. Then it isn't, and nobody at the baker's can say who had it.` },
      },
    },
  },
  memories: {
    v2_cake_read: '{who} read a cake in {yr} that was meant for somebody else.',
    v2_cake_slice: '{who} sent back a cake in {yr} with a slice gone.',
    v2_cake_told: '{who} sent for {you} in {yr}, and took the lid off a cake, and stood there while it was read.',
    v2_cake_kept: '{who} gave {you} the back room for the most of a week in {yr}, and lost at cards every night.',
    v2_cake_fool: '{who} had the dead one in the back room all that week in {yr}, winning at cards.',
    v2_cake_had: '{who} wouldn\'t have any cake at a wake in {yr}, and said why, so that people could hear.',
    v2_cake_date: '{who} had ordered the cake in {yr} a week before there was anybody to bury.',
    v2_cake_told_them: '{who} told a family in {yr} when it was that the cake had been ordered.',
    v2_cake_spoons: '{who} helped {you} with a cake in {yr}, late one night, and never spoke of it again.',
    v2_cake_first: '{who} cut the first slice in {yr} of a cake that had been meant for a funeral.',
    v2_cake_both: '{who} sat in a strange kitchen with {you} in {yr}, over a cake, with two forks.',
    v2_cake_hall: '{who} said in {yr} that it was all paid for, and hired the band.',
    v2_cake_hall_b: '{who} hired a band in {yr} for a funeral that there wasn\'t anybody dead for.',
    v2_cake_ordered: '{who} had {your} wake paid for in {yr}, and the hall booked.',
    v2_cake_said: '{who} was asked in {yr} who it was that couldn\'t wait, and said.',
    v2_cake_baker: '{who} told {you} in {yr} that it had been a mistake at the baker\'s.',
    v2_cake_me: '{who} owned up in {yr} to somebody else\'s funeral cake, and was laughed at for a month.',
  },
  after: (s) => ({
    unsure: 'A cake once came to {you}\'s party with the wrong name on it, and a date, and {you.he} cut it up and said nothing.', peace: 'A cake once came to {you}\'s party with the wrong name on it, and a date, and in the end the two of them shared it.', stopped: 'A cake once came to {you}\'s party with the wrong name on it, and a date, and {you.he} saw to it that the day went by.', warned: 'A cake once came to {you}\'s party with the wrong name on it, and a date, and {you.he} went round in the night to say so.',
    slice: 'Somebody once ordered a funeral cake for a person who was alive, and {you} sent it back with a slice gone.', kept: 'For four days {you} kept somebody in the back room who was supposed to be dead by the Tuesday.', had: 'At a wake {you} was once offered some cake, and said that {you.he} had had some already.',
    hall: 'Forty people once went to a funeral with a band, and the one that it was for went home last. {you} had paid for the music.',
    first: 'A funeral cake once came to {you}\'s party by mistake, and the one whose name was on it came and had the first slice.', truth: 'Somebody once came to ask {you} who had ordered the cake for the funeral. It was the one whose funeral it was.', baker: 'Somebody once came to ask {you} who had ordered the cake for the funeral. It was the one whose funeral it was.', me: '{you} once told an old friend that {you.he} had heard about the funeral, and was sorry to have missed it.',
  } as Record<string, string>)[String(s.x.ended)],
});
