// The memoir. An old captain is dying, slowly and with a good appetite, and he's writing a book with everybody in it. The player has it for
// one night, with a pencil (vigils/data/memoir.ts). What's in it is his own life: whatever he has been through in this city, told by somebody
// who has put himself in every room. He does that because there was one room that he wasn't in. He was across the road, waiting for the end of
// a story, and the only one who knows it is the one whom he has left out.
//
// Afterwards there's a book. People find themselves in it. It's in the player's house for good, and somebody younger will read it.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, type Does } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../directors/parts';
import { addHeat } from '../../../law';
import { die } from '../../../life';
import { memoryLine, nm } from '../../../text';
import { befell, makeThing, thing } from '../../../things';
import type { Memory, Person, World } from '../../../types';
import { age, closeKin, isAlive, kinWord, P, remember } from '../../../world';
import { written } from '../../annex/state';
import { free, me, yearOf, type Ctx } from '../../kit';
import { captain, carer, lost, MANUSCRIPT, notes, out } from '../../vigils/data/memoir';
import { Opens } from '../../vigils/kit';
import { by, Contact, DeadPart, sum } from '../cast';
import { Deed, Marks, Story, tellings, Then } from '../kit';
import { Earns, Talk } from '../results';
import { acquainted } from '../../annex/meet';

// ---------------------------------------------------------------- what he did, and for whom

/** The best thing that he ever did for anybody, by how they remember it. */
const best = (w: World, so: Cast): { who: Person; m: Memory } | undefined => {
  const y = me(w), not = [so.captain, so.out].map(Number), all = Object.values(w.rels).filter((r) => r.b === y.id && !not.includes(r.a)).flatMap((r) => (r.mems ?? []).filter((m) => ['bond', 'debt', 'esteem'].includes(m.kind) && !m.inherited && !/^(friends|reputation|married_in|took_his_side|v2_mm_)/.test(m.act)).map((m) => ({ who: w.people[r.a], m }))).filter((q) => q.who && q.who.id !== y.id && isAlive(q.who));
  return all.sort((a, b) => b.m.w0 - a.m.w0)[0];
};
/** A few lines of the pages about him: what really happened, with what the captain can't help putting after it. */
const UNDER = ['I\'ve checked the year.', 'I don\'t suppose that anybody asked how you slept.', 'I\'d have made more of it.'];
const sheet = (w: World): string => {
  const past = tellings(w, 'v2_memoir').filter((t) => t.line.length < 200).slice(-3);
  if (!past.length) return `The first page goes, "I asked about you all over ${w.hoods[me(w).hood].name}. People think for a long time, and then they ask if I mean the one with the coat. Not one of them had a story. It takes great care, to manage that. I never could."`;
  return `The first page goes like this.\n\n${past.map((t, i) => `"${yearOf(t.day)}. ${t.line.replace(/"/g, '\'')} ${UNDER[i]}"`).join('\n\n')}`;
};
class Whom extends PersonPart {
  constructor() { super({ optional: true, anywhere: true }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { const b = best(c.w, so); return b ? [[b.who.id, 1]] : []; }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
const words: Record<string, (s: Stage) => string> = { mm_t_credit: (s) => String(s.x.t_credit ?? ''), mm_title: (s) => String(s.x.title ?? 'Present Company'), mm_n: (s) => String(s.x.n_named ?? s.x.n_money ?? s.x.n_hadit ?? 61), mm_n_credit: (s) => String(s.x.n_credit ?? 61), mm_n_hadit: (s) => String(s.x.n_hadit ?? 97), mm_subject: (s) => { const v = s.p('visitor'), p = s.p('subject'); return (v && p && kinWord(s.w, v, p)) ?? 'own blood'; }, mm_quip: (s) => String(s.x.quip ?? 'I only came for my hat.'), mm_n_line: (s) => String(s.x.n_line ?? 77),
  // he's a captain as well, sometimes, and there's one too many of those here already
  mm_da: (s) => { const r = String(s.p('da')?.role ?? 'detective'); return `a ${['captain', 'sergeant'].includes(r) ? 'police ' : ''}${r}`; } };
addWords(words);

// ---------------------------------------------------------------- what the book does by itself

const ended = (...ks: string[]) => (s: Stage) => ks.includes(String(s.x.memoir));
const as = (k: string, ...how: string[]) => (s: Stage) => how.includes(String(s.x[`as_${k}`]));
/** The captain is dead, and it's in the shops. Whoever was left in it finds out. */
const buried: Does = (s) => {
  const { w, c, x } = s, cap = s.p('captain'); if (isAlive(cap)) die(c, cap, 'a bad chest');
  if (x.book === undefined) new Marks('book', () => makeThing(w, 'v2_memoir_book', `A book called "${words.mm_title(s)}"`, { owner: s.you, text: `${nm(cap)} wrote it, and it has a soup ring on the cover.` }).id).run(s);
  const named = w.people[Number(x.who_named ?? -1)]; if (named && isAlive(named) && x.memoir && as('named', 'left')(s)) { addHeat(named, 14); remember(w, named.id, s.you.id, x.knew_named ? { kind: 'esteem', act: 'v2_mm_famous', w: 10 } : { kind: 'slight', act: 'v2_mm_bell', w: 12 }); }
  if (x.jury_ === 'red') addHeat(s.you, 10); if (as('saint', 'left')(s)) s.you.rep.honour = Math.min(100, s.you.rep.honour + 6); if (as('line', 'left')(s)) s.you.standing = Math.min(100, s.you.standing + 3);
};
/** Somebody who might come up to him with the book open, about that page. */
const about = (s: Stage, id: unknown, kids = false): Person | undefined => { const p = s.w.people[Number(id ?? -1)]; return p && (kids ? p.children.map((k) => P(s.w, k)) : closeKin(s.w, p)).find((q): q is Person => free(s.w, q) && age(s.w, q) > 17 && q.first !== p.first && q.houseId !== s.you.houseId && !['captain', 'out'].some((k) => s.p(k)?.id === q.id)); };
const star = (s: Stage) => { const p = s.w.people[Number(s.x.who_credit ?? -1)]; return free(s.w, p) ? p : about(s, s.x.who_credit, true); };
const grave = (s: Stage): string => {
  const o = String(s.x.out_ ?? ''), can: [string, number][] = [];
  if (as('credit', 'left')(s) && star(s)) can.push(['given', 5]); if (s.x.as_hadit && about(s, s.x.who_hadit)) can.push(['coming', 4]); if (free(s.w, s.p('out'))) can.push(['driver', o === 'read' || o === 'drove' || s.x.his_ === 'put' ? 4 : 2]); can.push(['strangers', as('line', 'left')(s) || s.x.unread === 'yes' ? 4 : 1]);
  return s.rng.weighted(can, ([, n]) => n)![0];
};
const LATER = [1900, 2900] as const, FUNERAL = `There are two hundred people at {captain}'s funeral, and about eleven of them ever met {captain.him}. The others have all got the book. They're finding each other by page number. "Are you ninety?" somebody says. "I'm the brother-in-law on ninety." There's a man at the back who has come about the dog.`;

export const MEMOIR = new Story('v2_memoir', {
  name: 'The memoir', about: 'An old captain is dying, and is writing a book. Everybody\'s terrified of being in it. Then they hear who isn\'t.',
  years: [1996, 2012], rests: 60, weight: 1.4, first: 'start',
  cast: { captain, lost, out, carer },
  later: {
    ...notes, price: sum(180), offer: sum(2600), whom: new Whom(), sheet: new NotePart(({ w }) => sheet(w)), deed: new NotePart(({ w }, so) => { const b = best(w, so); return b && b.who.id === Number(so.whom) ? memoryLine(w, b.who, b.m, false) : ''; }),
    victim: new DeadPart((p, { w }) => p.killer === w.player.charId, { optional: true, better: (p) => p.died! }), contact: new Contact(), friend_: new NotePart((c, so) => (near(c.w, Number(so.captain)) ? 'yes' : 'no')),
    da: new PersonPart({ optional: true, life: false, age: [28, 70], roles: ['prosecutor', 'detective', 'sergeant', 'captain'], also: (p, { w }) => p.houseId !== me(w).houseId }),
    subject: new Later(), visitor: new Later(),
    young: new Close([RING.children, RING.grandchildren, RING.nephews, RING.childrensMates, RING.siblings], { optional: true, never: [], age: [13, 22], also: (p, { w }) => p.id !== w.player.charId }),
    reader: new PersonPart({ optional: true, age: [18, 23], also: (p, { w }) => !kinWord(w, me(w), p) }),
  },
  doors: {
    start: (s) => (near(s.w, s.n('captain')) ? 'friend' : 'street'),
    after: (s) => ((s.x.his_ === 'put' || s.x.wrote === 'there') && free(s.w, s.p('out')) ? 'shaved' : s.x.jury_ === 'red' && s.there('da') ? 'lawyer' : 'thanks'),
    // the nine pages are for somebody whom he has told, or for whoever left him most of his book. If there's hardly any of him left in it, they're for nobody
    nine: (s) => (isAlive(s.p('captain')) && (['put', 'kept'].includes(String(s.x.his_)) || s.x.left_ === 'most' || (s.x.left_ !== 'little' && near(s.w, s.n('captain')))) ? 'last' : grave(s)),
    grave, years: (s) => (s.x.book === undefined ? '' : 'young'),
  },
  deeds: { dies: (s) => { const p = s.p('captain'); if (isAlive(p)) die(s.c, p, 'a bad chest'); } },
  chapters: {
    // -------------------------------------------------------------- everybody's terrified
    friend: {
      stamp: 'THE FRONT ROOM', art: 'table', mood: 'warm', size: 0.6, with: ['captain'], meets: ['friend_'], title: 'Fourteen soups',
      words: [
        `{captain.name} is dying, and there's no hurry about it. They've put {captain.his} bed in the front room. There are fourteen pans of soup on the sideboard, from people who haven't spoken to {captain.him} since the war, whichever war you like. Nobody has had a parking ticket in this street for a month.\n\nIt's because of the typewriter. {captain.He} has told everybody that {captain.he}'s writing it all down, with the names. {captain.He}'s having a wonderful time. {captain.He} has soup on {captain.his} chin, and {captain.he} has cut {captain.his} own hair again, as {captain.he} has since {lost_year}, and it shows.`,
        `Somebody has cleaned {captain.name}'s windows. Somebody else has mended the step. {captain.He}'s {captain.age}, and {captain.he}'s dying, a bit at a time, and until last month nobody came. Then it got about that {captain.he} was writing a book.\n\nNow there are fourteen pans of soup on the sideboard, and a judge has rung up to ask if {captain.he}'s warm enough. {captain.He} types with two fingers, in {captain.his} coat. {captain.He} still cuts {captain.his} own hair, as {captain.he} has since {lost_year}, and it still shows.`,
      ],
      answers: {
        me: { say: `"Am I in it?"`, hint: `It's what they all say. Most of them say it to the soup.`, does: [new Then('out', [9, 20])], ends: `"Are you in it," says {captain.first}, and {captain.he} looks at you with great affection. "You've got more pages than the police." {captain.He} won't say which. {captain.He} asks you to pass {captain.him} the one with barley.` },
        why: { say: `"What do you want to do it for?"`, hint: `{captain.He}'d have been left alone. {captain.He} was always good at that.`, does: [new Learns('you', 'cunning', 0.4), new Marks('date', 'yes'), new Then('out', [9, 20])], ends: `{captain.He} thinks about it, with a spoon in {captain.his} hand. "People get it wrong," {captain.he} says. "I've got every date right, bar one." Then {captain.he} wants to know if you're going to stand there or sit down.` },
        stay: { say: `Stay until {captain.he}'s asleep.`, hint: `You'd get home late, and you'd have had soup.`, does: [new Bond('captain', 'v2_mm_stayed', 12), new Then('out', [9, 20])], ends: `{captain.He} goes off in the middle of a sentence about somebody's boat. {captain.He} talks in {captain.his} sleep, one side of a conversation. "I'll only be a minute," {captain.he} tells somebody. "I'll only be a minute." You take the spoon out of {captain.his} hand.` },
        stop: { say: `"There are people in it who are still alive."`, hint: `One of them's you.`, does: [new Marks('asked', 'yes'), new Learns('you', 'discretion', 0.3), new Then('out', [9, 20])], ends: `"That's what I thought," says {captain.first}. "I thought, they'll like that." {captain.He} winds the paper on two lines and looks at the keys for the one that {captain.he} wants.` },
      },
    },
    street: {
      stamp: 'THE STREET', art: 'street', mood: 'light', size: 0.6, with: ['captain'], meets: ['friend_', 'price'], title: 'Somebody has carried {captain.his} shopping',
      words: `Nobody liked {captain.name}. Now {captain.he} can't get to the end of the road without somebody taking {captain.his} bag. A bank manager has washed {captain.his} step. {captain.He}'s {captain.age}, and {captain.he}'s dying, quite slowly, and {captain.he}'s writing a book.\n\nEverybody's in it, they say. Three people have stopped you this week to ask if you've heard what page they're on. {captain.He} never thought much of you, or you of {captain.him}. {captain.He} has cut {captain.his} own hair since {lost_year}, sooner than give anybody the money, and now there are people who tell {captain.him} that it suits {captain.him}.`,
      answers: {
        soup: { say: `Take {captain.him} some soup.`, hint: `You'd be the fifteenth. You'd have to say something about the hair.`, does: [new Esteem('captain', 'v2_mm_fifteenth', 10), new Then('out', [9, 20])], ends: `{captain.He} lifts the lid, and then {captain.he} looks at you. "Barley," {captain.he} says. "Sit down. You're the only one of them who's brought a clean spoon." The typewriter's under a tea towel, and {captain.he} sees you see it.` },
        buy: { say: `Find out who has the carbon copy.`, hint: `There's always a carbon. It'd cost you something, and {captain.he}'d never know.`, does: [new Marks('sold', 'yes'), new Learns('you', 'cunning', 0.4), new Then('out', [9, 20])], ends: `There's a drawer in the sideboard, behind the soup, and it doesn't lock. [carer? {carer.name} does for {captain.him}, and hasn't had a day off since the spring.|The nurse who comes in the mornings hasn't had a day off since the spring.] You say how sorry you are about that.` },
        leave: { say: `"I expect we'll all find out."`, hint: `They'd be sure then that you were in it.`, does: [new Marks('sold', 'yes'), new Talk(1, 1), new Then('out', [9, 20])], ends: `By the evening it's all over {captain.hood} that you've read it, and that it's worse than anybody thought.` },
      },
    },

    // -------------------------------------------------------------- and then they hear who isn't
    out: {
      stamp: 'THE CORNER TABLE', art: 'bar', mood: 'tense', size: 0.5, with: ['captain', 'out'], broken: 'pages', title: 'A hundred and ninety names, and a dog',
      words: `Somebody has seen the index. There are a hundred and ninety names in it, and a dog, and {out.name} isn't there.\n\n{out.He}'s {out.age}. {out.He} has been sitting at the corner table since it opened, and has let {out.his} coffee go cold on purpose. People who were sick with fright on Monday are coming over to shake {out.his} hand, and saying that {out.he}'s well out of it, and {out.he} would like to hit them. "I drove that {captain.man} for eleven years," {out.he} says. "The dog bit people."`,
      answers: {
        word: { say: `"I'll say something to {captain.him}."`, hint: `{out.He}'d never ask. {out.He}'d think about it every day until you had.`, does: [new Marks('promised', 'yes'), new Owes('out', 'v2_mm_word', 6), new Then('pages', [8, 17])], ends: `"I don't want a favour," says {out.first}. {out.He} drinks the coffee, cold, straight down, and then {out.he} tells you how {out.his} name's spelt.` },
        fell: { say: `"Did you two fall out?"`, hint: `There might be a reason. {out.He}'d have had time to think of it.`, does: [new Marks('fell', 'yes'), new Learns('you', 'cunning', 0.3), new Then('pages', [8, 17])], ends: `"Never," says {out.first}. "Not once in eleven years." {out.He} turns the cup round by its handle. "There was a week when {captain.he} didn't open {captain.his} mouth in the car. But that was {lost.name}. That was the week of {lost}'s funeral."` },
        lucky: { say: `"You're the only one who'll sleep tonight."`, hint: `It's true, and it's what everybody else has said.`, does: [new Slight('out', 'v2_mm_lucky', 5), new Then('pages', [8, 17])], ends: `"I don't want to sleep," says {out.first}, so loudly that they turn the racing down.` },
        dog: { say: `"What did the dog do?"`, hint: `It has got a page and a half.`, does: [new Esteem('out', 'v2_mm_dog', 6), new Then('pages', [8, 17])], ends: `{out.He} has to think, and it gets the better of {out.him}. The dog once ate a bearer bond. They followed it round the park for two days, the pair of them, with a newspaper. "I was there for that," says {out.first}. "I held the lead."` },
      },
    },
    pages: {
      stamp: 'NINE O\'CLOCK', art: 'paper', mood: 'dark', size: 0.8, meets: ['price', 'da'],
      title: [[(s) => s.x.sold === 'yes', 'The carbon'], 'A pencil, on a string'],
      words: [
        [(s) => s.x.sold === 'yes', `[carer? It's {carer.first} who's at your door, with a shopping bag. {carer.He} doesn't come in. {carer.He} wants {price} for it, and {carer.he} wants it back in the sideboard by eight in the morning, behind the barley.|Somebody has left a shopping bag inside your door. It's {price} until eight in the morning, says the piece of paper on it, and to put it back behind the barley.] Under a cabbage there's a book.\n\n{captain} doesn't check the copy, you're told. {captain.He} just types it out again, whatever it says.`],
        `[carer? {carer.first} has brought it round, in a shopping bag, with a cabbage on top.|It has come round in a shopping bag, with a cabbage on top.] {captain.name} has sent it to you, and only to you, and there's a pencil tied to it with string. You can have it until the morning.\n\nHalf of the city would like to be where you are now. The other half would like it to be on fire.`,
      ],
      answers: {
        sit: { say: `Clear the table, and put the lamp on.`, if: '!sold:yes', hint: `It'll take all night. You'd better have something to eat.`, does: [new Opens(MANUSCRIPT), new Then('after', [5, 12])] },
        pays: { say: `Pay, and put the lamp on.`, if: 'sold:yes', cost: 'price', booked: 'the loan of a book', hint: `It'll take all night. You'd better have something to eat.`, does: [new Opens(MANUSCRIPT), new Then('after', [5, 12])] },
        back: { say: `Send it back, with the string still on.`, if: '!sold:yes', hint: `You'd never know what was in it, until everybody did.`, does: [new Marks('unread', 'yes'), new Name('honour', 6), new Esteem('captain', 'v2_mm_string', 14), new Then('nine', [25, 50])], ends: `You put the cabbage back on top. In the morning there's a telephone call, and nobody speaks for a while. "You didn't even undo the knot," says {captain.first}. You can't tell if {captain.he}'s pleased. {captain.He} doesn't hang up for some time.` },
        carbon: { say: `Send it back, unread.`, if: 'sold:yes', hint: `You'd never know what was in it, until everybody did.`, does: [new Marks('unread', 'yes'), new Name('honour', 6), new Then('nine', [25, 50])], ends: `You put the cabbage back on top. [carer? {carer.first} looks at the bag, and at you, and takes it home.|In the morning it's gone from inside your door.] {captain.first} never hears of it.` },
      },
    },

    // -------------------------------------------------------------- what came of the pencil
    shaved: {
      stamp: 'TEN TO SIX', art: 'door', mood: 'warm', size: 0.7, with: ['captain', 'out'], broken: 'thanks', title: '{out.first} has kept the engine running',
      words: `There's a car double-parked outside the {mm_chair}, and {out.name} is in it, with both hands on the wheel. Eleven people have come out of the shops to look. Inside, in the end chair, with a sheet up to the chin, there's {captain.name}.\n\nNobody under sixty has ever seen it done by somebody else. They're going round {captain.his} ears as if they were eggs. {captain.He} can see the door from there, in the mirror, and {captain.he} sees you come in by it. {captain.He} asks you what time it is.`,
      answers: {
        time: { say: `"There's plenty of time."`, hint: `It's ten to six.`, does: [new Bond('captain', 'v2_mm_time', 20), new Then('nine', [18, 36])], ends: `{captain.He} shuts {captain.his} eyes. When it's done {captain.he} looks at it from both sides in the little mirror, and tips far too much. Out in the car {out.first} has already got the door open. {captain.He} gets in the front.` },
        story: { say: `Tell {captain.him} the one about the goose.`, if: 'heard:yes', hint: `You'd have to do the voices.`, does: [new Bond('captain', 'v2_mm_goose', 26), new Name('generosity', 3), new Then('nine', [18, 36])], ends: `You do all the voices. The whole shop has stopped, with the scissors in the air. You get to the end of it, and it still isn't a good story, and {captain.first} laughs until they have to take the sheet off {captain.him}. Then {captain.he} says, "Come on, we'll be late."` },
        pay: { say: `Pay for it, and go out and sit with {out.first}.`, hint: `{captain.He}'d want to do this one by {captain.self}.`, does: [new Bond('out', 'v2_mm_sat_in_car', 16), new Bond('captain', 'v2_mm_time', 8), new Then('nine', [18, 36])], ends: `{out.first} has the radio on low. "You got me in," {out.he} says. {out.He} doesn't look round. "Page and a half, and I'm on it twice." At two minutes to six {out.he} leans across you and opens the other door.` },
      },
    },
    lawyer: {
      stamp: 'SOMEBODY WHO READS', art: 'paper', mood: 'tense', size: 0.6, with: ['da'], broken: 'thanks', title: 'There\'s a slip of paper at page {mm_n}',
      words: `{da.name} has read it. It isn't in the shops yet, but {captain.first} has been giving {captain.his} carbons away like Christmas cards. {da.He}'s {mm_da}, and {da.he} has put slips of paper in it, yellow ones, and there are a good many.\n\n{da.He} opens it at page {mm_n}, and turns it round on your table so that you can see. [as_named:left? "It says here to go and ring a doorbell," {da.he} says. "So I went and rang it."|"I've read a lot of confessions," {da.he} says. "I've never had one with an index."] {da.He} has a photocopy of the margins, too, [memoir:hand? and they're nearly all yours|in case there's anybody's writing that {da.he} might get to know].`,
      answers: {
        novel: { say: `"It's a novel. Look at the dialogue."`, hint: `{da.He}'d have to stand up and read it to twelve people. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Heat(-12), new Name('cunning', 4), new Then('nine', [18, 36])], ends: `{da.He} reads a bit of it aloud, to show you, and hears it. {da.He} tries it again, with less in it. "It does sound like a novel," {da.he} says, and {da.he} takes a slip out. Before {da.he} goes {da.he} asks how it ends.` },
          { does: [new Heat(16), new Then('nine', [18, 36])], ends: `"So was Tuesday's," says {da.first}. {da.He} asks you to write something down for {da.him}, anything you like, and gives you a pencil. It has a bit of string on it.` },
        ] },
        dying: { say: `"Go and ask {captain.him}. Take soup."`, hint: `{captain.He}'d tell {da.him} everything, for as long as {da.he} could stand it.`, does: [new Heat(-4), new Esteem('captain', 'v2_mm_audience', 10), new Then('nine', [18, 36])], ends: `{da.He} goes on the Thursday, for an hour, and comes out on the Saturday. "I was there for all of it," {captain.first} told {da.him}. {da.He} has got nine tapes, and on every one of them {captain.first}'s standing next to somebody who's dead.` },
        lawyer: { say: `Send for somebody who charges by the letter.`, cost: 'price', booked: 'a lawyer, to read a book', hint: `It'd be expensive, and dull, and it'd work.`, does: [new Heat(-8), new Then('nine', [18, 36])], ends: `It comes back with eleven pages of advice, and a note to say that he'd stayed up with it, and could he keep it over the weekend for his wife.` },
        mine: { say: `"That's my writing. It's all so."`, hint: `Nobody has ever said that to {da.him} before. {da.He}'d have to do something about it.`, if: (s) => ['credit', 'hadit', 'saint'].some((k) => as(k, 'mine')(s)), does: [new Heat(24), new Name('honour', 12), new Esteem('da', 'v2_mm_so', 12), new Then('nine', [18, 36])], ends: `{da.He} looks at the pencil, and at you. {da.He} doesn't write it down. "I'm going to go and sit in the car for a minute," {da.he} says, "and then I'm going to come back in, and you're going to think about what you just said."` },
      },
    },
    thanks: {
      stamp: 'THE FRONT ROOM', art: 'table', mood: 'light', size: 0.5, with: ['captain'], broken: 'strangers', title: [['memoir:black', 'What goes in the holes'], ['memoir:burnt', 'The other copy'], 'It hasn\'t got a name'],
      words: [
        ['memoir:black', `{captain.first} has sent for you. {captain.He} has got the book on {captain.his} knees, with your black lines in it. {captain.He} has been filling them in, on strips of paper, with whatever fits. There's a page now where a man walks into a room, and takes out his soup, and soups somebody twice.\n\n"It's better," {captain.he} says. {captain.He} isn't smiling much. "You've done most of it. You'd better say what it's called."`],
        ['memoir:burnt', `{captain.first} has sent for you. The other copy's on {captain.his} knees, without a mark on it. {captain.He} would like you to know that {captain.he} has had books burnt by better people. There was a cardinal.\n\n{captain.He} has forgiven you, or {captain.he}'s going to when {captain.he}'s made you wait. {captain.He} has got to the end of {captain.his} breath. What {captain.he} hasn't got is a title.`],
        ['memoir:truth', `{captain.first} has sent for you. What's left of the book is on {captain.his} knees. The people who are going to print it have been on the telephone. They'd been hoping for something that would stand up on a shelf.\n\n"They want to know what it's called," {captain.he} says. "I said, I'm not the author, I only lived it. You'd better think of something."`],
        `{captain.first} has sent for you. The pans have all been washed and taken home, and there's one new one. Somebody's going to print it. {captain.He} has got it on {captain.his} knees, with the string round it, and there's only one thing that {captain.he} hasn't been able to think of.\n\n"They want to know what it's called," says {captain.he}. {captain.He} has asked everybody. A judge said "Fiction".`,
      ],
      answers: {
        there: { say: `"I Was There."`, hint: `{captain.He}'d like that. [date:yes? There's one date that {captain.he} never got right.|{captain.He}'d look at you, to see how you meant it.]`, does: [new Marks('title', 'I Was There'), new Bond('captain', 'v2_mm_title', 12), new Then('nine', [18, 36])], ends: `{captain.He} looks at you for a good while. Then {captain.he} types it on a clean sheet, in the middle, one finger and then the other, and {captain.he} doesn't put {captain.his} name under it until you've gone.` },
        nobody: { say: `"Nobody Was Hurt."`, hint: `A lawyer would like it. So would nearly everybody who's in it.`, does: [new Marks('title', 'Nobody Was Hurt'), new Heat(-6), new Name('cunning', 2), new Then('nine', [18, 36])], ends: `It takes {captain.him} a moment, and then {captain.he} has to be hit on the back. [carer? {carer.first} comes in to see who's killing whom.|You give {captain.him} some water.] {captain.He} makes you write it down for {captain.him}, because {captain.he} can't see for laughing.` },
        soup: { say: `"Soup."`, hint: `It's what the last chapters are mostly about.`, does: [new Marks('title', 'Soup'), new Esteem('captain', 'v2_mm_title', 8), new Name('generosity', 2), new Then('nine', [18, 36])], ends: `"Soup," says {captain.first}. {captain.He} tries it in a deep voice, and in a high one. It'll be put with the cookery books, in every shop in the city, and a great many people are going to find out something that they hadn't expected to about veal.` },
      },
    },

    // -------------------------------------------------------------- the only one where he isn't in the room
    last: {
      stamp: 'NINE PAGES', art: 'envelope', mood: 'dark', size: 0.9, with: ['captain'], broken: 'strangers', meets: ['whom', 'victim', 'contact', 'offer', 'deed', 'sheet'], title: '{captain.He} hasn\'t made a copy of this one',
      words: [
        ['whom', `It came by itself, in an envelope with nothing on it. It's nine pages, and it isn't in the book. "I wasn't there for this," it begins. "I had to ask."\n\n{sheet}\n\nThe rest is you and {whom.name}. {deed} That's how other people have it. This has what it cost you, and what you told everybody instead. [victim? On the last page there's {victim.name}, and where, and what time it was, and that it was you.|On the last page it says what you're like when you think that nobody's looking.] There isn't a word in it that's wrong. You don't sit down until the end.\n\n"You can burn it," {captain.he} has put at the bottom. "I'd like it if you didn't."[his_:put,kept?|\n\nThere's one more line under that. "I've had to ask about everything but the one. I'd told {lost.name} six o'clock, and I was {mm_shave}."]`],
        `It came by itself, in an envelope with nothing on it. It's nine pages, and it isn't in the book. "I wasn't there for this," it begins. "I had to ask."\n\n{sheet}\n\nThe rest is the same all the way through. It has what things cost you, and what you told everybody instead. [victim? On the last page there's {victim.name}, and where, and what time it was, and that it was you.|On the last page it says what you're like when you think that nobody's looking.] There isn't a word in it that's wrong. You don't sit down until the end.\n\n"You can burn it," {captain.he} has put at the bottom. "I'd like it if you didn't."[his_:put,kept?|\n\nThere's one more line under that. "I've had to ask about everything but the one. I'd told {lost.name} six o'clock, and I was {mm_shave}."]`,
      ],
      answers: {
        burn: { say: `Burn it.`, hint: `{captain.He} said that you could. Nobody would ever have it right again.`, does: [new Marks('nine', 'burnt'), new Esteem('captain', 'v2_mm_nine', 4), new Then('grave', [12, 28])], ends: `It's a good deal thinner than the book, and takes longer. You find that you know the first page by heart. By the winter you've got a word or two of it wrong.` },
        keep: { say: `Put it at the back of a drawer.`, hint: `[victim? There'd be nine pages in your house that could put you away, and somebody always tidies.|Somebody always tidies a drawer, in the end.]`, does: [new Marks('nine', 'kept'), new Bond('captain', 'v2_mm_nine', 14), (s) => { makeThing(s.w, 'v2_memoir_nine', 'Nine typed pages in an envelope', { owner: s.you, text: `${nm(s.p('captain'))} wrote it about ${nm(s.you)}. It's all so.` }); }, new Then('grave', [12, 28])], ends: `It goes under the good tablecloth, where there's already a watch, and somebody's teeth. You ring {captain.him} up and say that it came. "Any mistakes?" {captain.he} says. You say no.` },
        give: { say: `Send it to {whom}.`, if: 'whom', hint: `{whom.He} has never known what it cost.`, does: [new Marks('nine', 'given'), new Bond('whom', 'v2_mm_nine_whom', 24), new Bond('captain', 'v2_mm_nine', 10), new Then('grave', [12, 28])], ends: `You don't put a note in. For a week you hear nothing, and then {whom.name} is at your door, without a coat on, holding all nine pages. {whom.He} hasn't thought of what to say. {whom.He} stays to supper, and still hasn't.` },
        print: { say: `"Print these too, at the back of your book."`, hint: `[victim? There'd be people outside your house by the end of the week.|Everybody would know. You'd have to go on living here.]`, does: [new Marks('nine', 'printed'), new Name('honour', 14), new Bond('captain', 'v2_mm_printed', 26), (s) => { addHeat(s.you, s.there('victim') ? 30 : 4); }, new Then('grave', [12, 28])], ends: [[(s) => Boolean(s.x.wrote) || s.x.his_ === 'put', `{captain.He} doesn't say anything clever. "After what's at the end, then," {captain.he} says. "I thought that I'd had the last of it."`], `{captain.He} doesn't say anything clever. "It'll have to go at the end, then," {captain.he} says. "I've been wondering what went at the end."`] },
        annex: { say: `Let {contact.name} read it. All of it, and the book.`, if: 'contact', hint: `They'd pay anything. By the morning there'd be nothing left of {captain.him}, down to the typewriter ribbon.`, does: [new Marks('nine', 'annex'), new Earns('offer', 3, 'an old book'), (s) => { const a = s.w.v2?.annex; if (a) a.owed = (a.owed ?? 0) + 1; written(s.w, `Brought in the whole of ${nm(s.p('captain'))}'s book, before it was one.`); }, new Heat(-20), new Then('cleared', [2, 4])], ends: `{contact.first} comes for it {contact.self}, and doesn't sit down. {contact.He} reads the first line, and the last. "Is there a copy?" {contact.he} says. You say where the copy is. You say about the sideboard, and the barley.` },
      },
    },
    cleared: {
      stamp: 'THE FRONT ROOM', art: 'door', mood: 'dark', size: 0.7, with: ['captain'], title: 'They\'ve taken the ribbon',
      words: `They came at four in the morning, with a van, and they were very polite. They've had the pages, and the carbons. They've had the typewriter, and the ribbon out of it, and the wastepaper basket. They've wiped the desk. Somebody has washed up the soup.\n\n{captain.name} is sitting up in bed in the middle of it. {captain.He} looks smaller without a book on {captain.him}. {captain.He} doesn't ask who told them. "You read it," {captain.he} says to you. "You had it for a whole night. How did it go?"`,
      answers: {
        tell: { say: `Sit down, and tell it to {captain.him}.`, hint: `All of it, from the shoes. You'd be here for some time.`, does: [new Bond('captain', 'v2_mm_told_back', 20), new Name('honour', 2), new Deed('dies', 24)], ends: `You do the shoes, and the dog. You put {captain.him} in every room. Whenever you get to somewhere that {captain.he} wasn't, {captain.he} looks at you, and you put {captain.him} there as well. It takes three nights. {captain.He} corrects you twice, and both times {captain.he}'s wrong.` },
        me: { say: `"It was me. I gave it to them."`, hint: `{captain.He}'s {captain.age}. There isn't much that {captain.he} could do about it.`, does: [new Name('honour', 8), new Slight('captain', 'v2_mm_gave', 20), new Deed('dies', 12)], ends: `"I know," says {captain.first}. "You're the only one I sent the nine pages to." {captain.He} moves {captain.his} feet over, so that you can sit on the end of the bed, and you do, and neither of you puts the light on.` },
        forgot: { say: `"I don't remember much of it."`, hint: `It'd be the end of it. That's what was paid for.`, does: [new Name('honour', -10), new Dread('captain', 'v2_mm_gave', 8), new Deed('dies', 6)], ends: `"No," says {captain.first}. {captain.He} looks at where the typewriter was. There's a clean square on the wood. "Well, I was there," {captain.he} says, but {captain.he} says it to the square.` },
      },
    },

    // -------------------------------------------------------------- the funeral, and who comes up to him
    given: {
      stamp: 'THE FUNERAL', art: 'church', mood: 'warm', size: 0.7, opens: [buried], broken: 'strangers',
      brings: (c, x) => { const s = stage(c, x), p = star(s); return who(p, x.who_credit); }, with: ['visitor'], title: [[self_, 'People keep shaking {visitor.his} hand'], '{visitor} has never been told'],
      words: [
        [self_, `${FUNERAL}\n\nSomebody has got you by the sleeve. It's {visitor.name}, and {visitor.he} has it open at page {mm_n_credit}. "{mm_t_credit}" {visitor.He} has been bought eleven drinks since Monday, and a woman whom {visitor.he} has never met has cried on {visitor.him}. {visitor.He}'s {visitor.age}. {visitor.He} wants to know, quietly, if {visitor.he} did that.`],
        `${FUNERAL}\n\nSomebody has got you by the sleeve. It's {visitor.name}, and {visitor.he} has it open at page {mm_n_credit}. "{mm_t_credit}" {visitor.He} has read it so often that it falls open there. That was {visitor.his} {subject.father}, {visitor.he} says. Nobody at home had ever said a word about it. {visitor.He} wants to know if you were there.`,
      ],
      answers: {
        yes: { say: [[self_, `"You did. I was there. You were very good."`], `"I was there. That's just how it was."`], hint: `You'd never be able to tell that one again.`, does: [new Bond('visitor', 'v2_mm_yours', 20), new Name('generosity', 6), new Then('years', LATER)], ends: [[self_, `{visitor.He} stands up straighter. You can see {visitor.him} starting to remember it. "It was raining," {visitor.he} says. It wasn't, but you say yes, it was.`], `{visitor.He} asks what {subject} was wearing. You tell {visitor.him}. You give {subject.him} your own good coat, and you do up the buttons. {visitor.He} writes it in the margin, all down the side.`] },
        no: { say: `[own_credit:yes? "It was me. {captain.first} gave it away."|"That was one of ours. {captain.first} gave it away."]`, hint: `It's the truth, and {visitor.he} has {visitor.his} best coat on.`, does: [new Name('honour', 5), new Slight('visitor', 'v2_mm_took_back', 9), new Then('years', LATER)], ends: `{visitor.He} looks at the page, and at you. "Oh," {visitor.he} says. "No, I thought that it didn't sound like us." {visitor.He} shuts it on {visitor.his} finger, and leaves the finger there.` },
        ask: { say: `"What do people say about it?"`, hint: `You'd like to know how it's going, without you.`, does: [new Esteem('visitor', 'v2_mm_yours', 8), new Learns('you', 'cunning', 0.4), new Then('years', LATER)], ends: `They say that it was longer ago, and that it was in the snow. There's a horse in it now. {visitor.He} tells it very well. You stand there and listen to the whole of it, and at the good part you find that you're nodding.` },
      },
    },
    coming: {
      stamp: 'THE FUNERAL', art: 'church', mood: 'tense', size: 0.7, opens: [buried], broken: 'strangers',
      brings: (c, x) => { const s = stage(c, x), p = about(s, x.who_hadit); return who(p, x.who_hadit); }, with: ['visitor'],
      title: [[as('hadit', 'struck'), 'What\'s under it?'], [as('hadit', 'mine'), 'They\'ve printed the margins'], '{visitor} has come with one question'],
      words: [
        [as('hadit', 'struck'), `${FUNERAL}\n\n{visitor.name} isn't looking for anybody. {visitor.He} has come straight to you, with it open at page {mm_n_hadit}, and most of page {mm_n_hadit} is a black line. {subject.name} is in the index, and the index says to look there. {subject} was {visitor.his} {mm_subject}. {visitor.He} has held it up to the light, {visitor.he} says, and to the window, and to a torch.`],
        [as('hadit', 'mine'), `${FUNERAL}\n\n{visitor.name} has come straight to you, with it open at page {mm_n_hadit}. It says that {subject.name} had it coming. {subject} was {visitor.his} {mm_subject}. But they've printed it with the margins and all, and next to that there's some handwriting, and it says "{subject.He} did not." {visitor.He} has been round the whole church with it, asking people to write something down.`],
        `${FUNERAL}\n\n{visitor.name} has come straight to you, with it open at page {mm_n_hadit}. It says that {subject.name} had it coming. {subject} was {visitor.his} {mm_subject}. {visitor.He} isn't shouting. {visitor.He} only wants to know if you saw it before it went to be printed, because somebody said that you had it for a night.`,
      ],
      answers: {
        true: { say: `"{subject.He} had nothing coming. It was for nothing."`, hint: `{visitor.He}'d have to take that home, in place of the other one.`, does: [new Esteem('visitor', 'v2_mm_nothing', 16), new Name('honour', 7), new Then('years', LATER)], ends: `{visitor.He} nods for some time. "That's what we always thought," {visitor.he} says. "We just wanted somebody to have wondered." {visitor.He} tears the page out, very neatly, along a ruler that {visitor.he} has brought with {visitor.him}, and gives you the rest.` },
        mine: { say: `"That's my writing."`, if: as('hadit', 'mine'), hint: `{visitor.He}'d want to know how you knew.`, does: [new Bond('visitor', 'v2_mm_margin', 22), new Heat(5), new Then('years', LATER)], ends: `{visitor.He} doesn't ask how you knew. You can see {visitor.him} decide not to. {visitor.He} puts {visitor.his} thumb on the words, and it comes away with nothing on it, because it's only printed, and then {visitor.he} does up your top button for you, as if you were going out in the cold.` },
        saw: { say: `"I saw it. I left it in."`, if: (s) => as('hadit', 'left', 'dated')(s) && s.x.memoir !== undefined, hint: `It'd be honest. {visitor.He} mightn't be able to use it.`, does: [new Slight('visitor', 'v2_mm_left_in', 12), new Name('honour', 3), new Then('years', LATER)], ends: `"You had a pencil?" says {visitor.first}. You say that you'd had a pencil. {visitor.He} looks at your hands for a bit, and then {visitor.he} goes and stands with the people who've come about the dog.` },
        say: { say: `"{captain.He} never could remember that one."`, hint: `{captain.He}'s dead. It can't hurt {captain.him}.`, does: [new Learns('you', 'discretion', 0.4), new Then('years', LATER)], ends: `You both look down the church at the box. "{captain.He} put what {captain.he} had for lunch that day," says {visitor.first}. "{captain.He} remembered that."` },
      },
    },
    driver: {
      stamp: 'THE FUNERAL', art: 'church', mood: 'warm', size: 0.7, opens: [buried], with: ['out'], broken: 'strangers', title: [[(s) => s.x.out_ === 'read', '{out} can\'t find the page'], [inBook, '{out.first} is driving'], 'There\'s a car across the road'],
      words: [
        [(s) => s.x.out_ === 'read', `${FUNERAL}\n\n{out.name} has been through it four times, with {out.his} glasses on. {out.He} has come up to you very quietly, so as not to embarrass anybody. It'll be the printers, {out.he} says. It was a wet night, and there was a locked gate, and four men. {out.He} wonders if you'd remember what page.`],
        [inBook, `${FUNERAL}\n\n{out.name} isn't inside. {out.He}'s at the front of the line, in the big car, in {out.his} good gloves, with the engine running. The undertaker's man had wanted to do it, and {out.first} had shown him the page. {out.He} leans over and opens the other door. {out.He} has never lost {captain.him} yet, {out.he} says, and somebody ought to go along in the front.`],
        `${FUNERAL}\n\nAcross the road, under a no-parking sign, there's an old car with its engine running, and it has been there since before anybody came. {out.name} is in it. {out.He} hasn't got the book. {out.He}'s wearing a black tie, and {out.he}'s looking straight in front of {out.him}, as people do who've been told to wait.`,
      ],
      answers: {
        write: { say: `Take {out.his} copy, and write it in.`, if: (s) => s.x.out_ === 'read', hint: `There's half a page empty at the back.`, does: [new Bond('out', 'v2_mm_in', 18), new Name('generosity', 3), new Then('years', LATER)], ends: `You do the wet night, and the gate, leaning on a pew. "Four men," says {out.first}. You put four. {out.He} asks you to number it. Then {out.he} asks you to put it down in the index, under the proper letter, and holds the page flat for you with {out.his} thumb.` },
        sorry: { say: `"There isn't one. I made it up."`, if: (s) => s.x.out_ === 'read', hint: `{out.He} has told that story to a great many people.`, does: [new Slight('out', 'v2_mm_caught', 8), new Name('honour', 5), new Then('years', LATER)], ends: `{out.He} takes {out.his} glasses off, and folds them. "I did wonder," {out.he} says. "I'd have remembered the gate." {out.He} stays for the whole of the {service}, on the end of a row, and sings louder than anybody.` },
        in: { say: `Get in.`, if: (s) => s.x.out_ !== 'read', hint: `You'd be the only two in it. There'd be a long way to go, slowly.`, does: [new Bond('out', 'v2_mm_sat_in_car', 14), new Then('years', LATER)], ends: [[(s) => s.x.his_ === 'kept', `Neither of you says much. {out.He} drives as if there were an egg on the roof. Outside the {mm_chair} {out.he} slows right down, and you think that it's the lights, but the lights are green. "You know, don't you?" says {out.first}. You say that it's a nice car.`], [(s) => s.x.his_ === 'put', `Neither of you says much. {out.He} drives as if there were an egg on the roof. Outside the {mm_chair} {out.he} slows right down, and you think that it's the lights, but the lights are green. Then {out.he} looks at {out.his} watch, and puts {out.his} foot down.`], `Neither of you says much. {out.He} drives as if there were an egg on the roof. Outside the {mm_chair} {out.he} slows right down, and you think that it's the lights, but the lights are green. "{captain.He} told {lost.name} six o'clock," says {out.first}. "I had the engine going. {captain.He} was in there under the sheet, and the {mm_barber} hadn't finished a story." {out.He} looks at {out.his} watch, and puts {out.his} foot down.`] },
        book: { say: `Give {out.him} your own copy, open at the last page.`, if: (s) => s.x.out_ !== 'read', hint: `[his_:left,kept? It says that {captain} held somebody's hand.|{out.He}'d see how it comes out.]`, does: [new Esteem('out', 'v2_mm_dog', 10), new Then('years', LATER)], ends: `{out.He} reads it with the engine running, and {out.his} lips moving. [his_:put? "Double-parked," {out.he} says. "I was, too." {out.He} reads that bit again.|"{captain.He} never," says {out.first}. And then, after a time, {out.he} says, "No. You leave it like that."]` },
      },
    },
    strangers: {
      stamp: 'THE FUNERAL', art: 'church', mood: 'light', size: 0.6, opens: [buried], title: 'Are you ninety?',
      words: [
        [as('line', 'left'), `${FUNERAL}\n\nThey know who you are. They've been nudging each other since you came in. A young man with a camera asks if you'd mind saying it. "Page {mm_n_line}," he says. "'{mm_quip}'" It goes along the pews in a whisper, with laughing in it. You never said it in your life. Everybody's waiting.`],
        ['unread:yes', `${FUNERAL}\n\nThey keep looking at you, and then at page a hundred and four, and then at you. You're the only person here who hasn't read it. "You must have been so cold," says a woman in a green hat, and she squeezes your arm. She doesn't tell you when.`],
        `${FUNERAL}\n\nThey keep looking at you, and then down at something, and then at you. A woman in a green hat wants you to sign it. "I feel that I know you," she says. She's got the price still on it. She'd like you to put your name on the page where you're mentioned, and she has brought a pencil.`,
      ],
      answers: {
        say: { say: `Say it.`, if: as('line', 'left'), hint: `You'd have said it, then. In front of two hundred people, in a church.`, does: [new Talk(5, 0), new Marks('saidit', 'yes'), new Then('years', LATER)], ends: `You say it. It's in a church, and it's {captain}'s line, and it gets the biggest laugh that there's ever been in there. [carer? {carer.name}, in the front row, turns right round. {carer.He} has heard {captain.him} say it to the bathroom mirror.|You look at the box, in case.] You said it better than you'd ever have thought.` },
        his: { say: `"That was {captain.his}. I never said it."`, if: as('line', 'left'), hint: `{captain.He}'d have been funny once, in front of everybody.`, does: [new Name('honour', 5), new Name('generosity', 3), new Then('years', LATER)], ends: `It's very quiet, and then somebody starts to clap, over by the radiator. It goes all the way round. It's the only clapping that {captain.first} ever had, and there's nobody in the front who doesn't look at the box, to see how {captain.he}'s taking it.` },
        sign: { say: `Sign it.`, if: (s) => !as('line', 'left')(s), hint: `You'd be agreeing with it, whatever it says.`, does: [new Talk(3, 1), new Then('years', LATER)], ends: `There's a line of them after that. You sign for a man who turns out to be a policeman, and he asks you to put "with love". One of them shows you a page that you'd never seen, and you come out of it rather well.` },
        dog: { say: `Go and talk to the man about the dog.`, hint: `He's by himself. He's got a lead in his hand.`, does: [new Esteem('out', 'v2_mm_dog', 4), new Name('generosity', 2), new Then('years', LATER)], ends: `He's the grandson of whoever had it next. It had lived to be sixteen, and it never bit anybody again. He'd just thought that somebody would like to know. He has brought a photograph, and you put it in at page three.` },
      },
    },

    // -------------------------------------------------------------- years later
    young: {
      stamp: 'YEARS LATER', art: 'door', mood: 'warm', size: 0.6, meets: ['young', 'reader'], title: [['nine:kept', 'Somebody has tidied the drawer'], [as('line', 'left'), 'A good line'], 'Is this you?'],
      words: [
        [(s) => s.x.nine === 'kept' && s.there('young'), `{young.name} was looking for the good tablecloth. {young.He} has been up there for an hour and a half, and when you go to see, {young.he}'s sitting on the floor in front of the drawer with nine typed pages in {young.his} lap, and "{mm_title}" open next to them, the soup side up.\n\n{young.He}'s your {young.kin}. {young.He}'s {young.age}. {young.He} grew up with that book on the shelf, and has always laughed at it. {young.He} isn't laughing. "This is the real one," {young.he} says. "Isn't it?"`],
        [(s) => as('line', 'left')(s) && s.there('young'), `"{mm_quip}" That was {young.name}, at supper, coming in late, and everybody laughed. You hadn't heard it for years. {young.He}'s your {young.kin}, and {young.he}'s {young.age}, and {young.he} has got "{mm_title}" upstairs, with the soup ring on it. {young.He} has turned down the corners of all the pages that have you in them.\n\n"Is it true?" {young.he} says, when the plates have gone. "Were you like that?"`],
        ['young', `{young.name} has had the book in {young.his} room. You'd wondered where it was. {young.He}'s your {young.kin}, and {young.he}'s {young.age}, and {young.he} has turned down the corners of all the pages that have you in them, and the soup ring has got a ring from something else next to it.\n\nIt's late. {young.He} puts it down on the table in front of you, under the lamp. "Which of this is true?" {young.he} says.`],
        `There's a second-hand shop in your street that puts a box out when it's dry. Somebody's standing over it, reading, and has been for so long that the bus has gone twice. It's "{mm_title}", with a soup ring on it, though it isn't the same ring as yours. [reader? {reader.name}, that is, who had it by heart at school. {reader.He} looks up, and down at the page, and up. "Is this you?" {reader.he} says.|"Is this you?" they say.]`,
      ],
      answers: {
        all: { say: `"Every word."`, hint: `It'd save time. You've known it for so long that you're nearly sure.`, does: [new Name('cunning', 2), passes('was told that it was all so')], ends: `[young? {young.He} looks at you, and at it. "Even the part where {captain.he}'s holding the coats?" "That most of all," you say. {young.He} writes something on the inside of the cover, and shuts it before you can see.|You sign it for nothing. It goes back in the box, and somebody pays a dollar for it, and by the weekend it's in Ohio.]` },
        pencil: { say: `"Get a pencil."`, hint: `It'd take all night. It did the last time.`, does: [new Bond('young', 'v2_mm_pencil', 20), new Learns('young', 'cunning', 0.5), passes('went through it with a pencil, and somebody of the house')], ends: `[young? You do it together, one page each. {young.He} asks who everybody was. At three in the morning you get to one where you can't remember any more which way it went, and {young.he} looks at you, and holds out the rubber end.|You do three pages of it, leaning on the box. You're not as sure as you were. The next bus goes by.]` },
        best: { say: `Tell the one that isn't in it.`, hint: `[his_:put,kept? You know one. It has a goose in it, if you do the voices.|There's always one. You've never told it to anybody.]`, does: [new Bond('young', 'v2_mm_best', 14), new Name('honour', 2), passes('was put away, and another one was told instead')], ends: [['young', `{young.He} listens to all of it with {young.his} chin on {young.his} hands. "And were you there?" says {young.first}, at the end. You look at the clock. It's ten to six.`], ['reader', `You tell it from the kerb, with your hands. "And were you there?" says {reader.first}, at the end. You look at the clock. It's ten to six.`], `You tell it from the kerb, with your hands. "And you were there?" they say, at the end. You look at the clock. It's ten to six.`] },
      },
    },
  },
  memories: {
    v2_mm_stayed: '{who} stayed with {you} in {yr} until {you} were asleep, and took the spoon.', v2_mm_fifteenth: '{who} brought {you} the fifteenth soup, in {yr}, and a clean spoon.', v2_mm_word: '{who} said in {yr} that somebody would have a word, about a book.', v2_mm_lucky: '{who} told {you} in {yr} how lucky it was not to be in it.',
    v2_mm_dog: '{who} asked {you} about a dog, in {yr}.', v2_mm_string: '{who} sent {your} whole life back in {yr}, and hadn\'t undone the string.', v2_mm_time: '{who} told {you} what time it was, in {yr}.', v2_mm_goose: '{who} told {you} the one about the goose, in {yr}, with the voices.', v2_mm_sat_in_car: '{who} got in and sat with {you}, in {yr}, with the engine running.',
    v2_mm_audience: '{who} sent somebody to listen to {you} in {yr}, for three days.', v2_mm_so: '{who} told {you} in {yr} that it was all so, and signed it.', v2_mm_title: '{who} gave {your} book its name, in {yr}.', v2_mm_nine: '{who} was sent nine pages by {you} in {yr}, and they were all so.', v2_mm_nine_whom: '{who} sent {you} nine pages in {yr}, without a note.',
    v2_mm_printed: '{who} let {you} print it in {yr}, with everything in it.', v2_mm_told_back: '{who} told {you} {your} own life in {yr}, for three nights, and put {you} in every room.', v2_mm_gave: '{who} gave them the book in {yr}, and they took the ribbon as well.', v2_mm_yours: '{who} was there, in {yr}, and says that it was just like that.', v2_mm_took_back: '{who} told {you} in {yr} whose story it was.',
    v2_mm_nothing: '{who} told {you} in {yr} that it had been for nothing.', v2_mm_margin: 'It was {who}\'s writing in the margin, in {yr}.', v2_mm_left_in: '{who} had a pencil in {yr}, and left it in.', v2_mm_famous: '{who} left {you} in a book in {yr}, with {your} name on the bell.', v2_mm_bell: '{who} had a pencil in {yr}, and left {your} name in, and the bell.',
    v2_mm_pencil: '{who} and {you} went through it with a pencil in {yr}, all night.', v2_mm_best: '{who} told {you} the one that isn\'t in the book, in {yr}.',
  },
  after: (s) => (s.x.nine === 'annex' ? undefined : ({
    novel: 'There was a book with {you} in it, and {you.he} had it for a night with a pencil, and gave it back without a mark on it that mattered.', guest: '{you} had a book for a night with a pencil, and put somebody in it who\'d been left out.', shave: '{you} had a book for a night with a pencil, and in the morning an old {captain.man} went and had a haircut.', black: 'There was a book with {you} in it, and when {you.he} had finished it was mostly black.',
    hand: 'There was a book with {you} in it, and half of it was in {you.his} own writing.', truth: '{you} went through somebody\'s whole life with a pencil in one night, and it came out a great deal thinner.', wrote: 'There was a book that hadn\'t got an ending, and it was {you} who wrote the last page.', burnt: '{you} put {captain.name}\'s book in the stove, and there was a copy.', slept: '{you} had {captain.name}\'s book for one night, and fell asleep on it.',
  } as Record<string, string>)[String(s.x.memoir)] ?? (s.x.unread !== 'yes' ? undefined : s.x.sold === 'yes' ? '{you} could have read what an old {captain.man} had written about {you.him}, for money, and sent it back under its cabbage.' : '{you} was sent a book with {you.him} in it, and sent it back with the string still on.')),
  // and half of the time the Annex has already been to his kitchen, so that they can be shown the last chapter
  arranges: (c) => { MANUSCRIPT.def.arranges?.(c); if (c.rng.chance(0.5)) acquainted(c); },
});

/** Were they ever friends? */
function near(w: World, id: number): boolean { const cap = w.people[id], y = me(w); return !!cap && (w.rels[`${id}>${y.id}`]?.f?.affection ?? 0) > 6 || !!cap && cap.outfitId !== null && cap.outfitId === y.outfitId; }
/** The same person, and not a child of theirs. */
function self_(s: Stage) { return s.x.visitor !== undefined && Number(s.x.visitor) === Number(s.x.subject); }
/** Whoever has come up to him, and whom the page is about. */
function who(p: Person | undefined, subject: unknown): Cast { return p ? { visitor: p.id, subject: Number(subject) } : {}; }
function inBook(s: Stage) { return s.x.his_ === 'put' || s.x.out_ === 'drove' || s.x.out_ === 'in'; }
function stage(c: Ctx, x: Cast): Stage { return MEMOIR.stage(c, { id: Number(x.run), story: 'v2_memoir', you: c.w.player.charId, cast: x, day: 0, said: [], due: [] }); }
/** It belongs to the house now, and it has somebody else's thumbs on it. */
function passes(how: string): Does { return (s) => { const t = thing(s.w, s.n('book')), y = s.p('young'); if (t) befell(s.w, t, `${y ? nm(y) : 'It'} ${y ? `read it, and ${how}` : how}.`, y); }; }
