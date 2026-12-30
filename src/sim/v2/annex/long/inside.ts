// Somebody inside. He picks somebody young of his own blood, clean and clever, and sends them to a good university, and then he waits for twenty
// years. What he isn't told is that somebody had it written down before he thought of it: "Has a niece of sixteen with a good head." If that's
// the one he sends, whose idea was it? The line is on the page for anybody who reads the page.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Learns, Name, Owes, Slight } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import type { Ref } from '../../../director/casting';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart } from '../../../directors/parts';
import { addWords } from '../../../cards/say';
import { jail } from '../../../prison';
import { he, nm } from '../../../text';
import { age, skill } from '../../../world';
import { acts, era, free, isAlive, isInside, me, mine, P, yearOf, type Ctx, type Person, type World } from '../../kit';
import { begin, lived, Story, Then } from '../../scenes/kit';
import { sum } from '../../scenes/cast';
import { annexOf, longOf, written } from '../state';
import { acquainted } from '../meet';
import { has, Kept, long, owes, pitch, stands, terms, writes, type Idea } from './kit';

const YEAR = 365;
const kinRings = [RING.children, RING.nephews, RING.grandchildren, RING.siblings, RING.cousins, RING.matesNephews];
const wits = (w: World, p: Person) => skill(p, 'acumen') + skill(p, 'cunning') + skill(p, 'discretion') * 0.5;
/** Everybody young of his who has never been in trouble, the cleverest first. */
export function clever(w: World, from = 16, to = 24): Person[] {
  const p = me(w), all = new Set(kinRings.flatMap((r) => r(w, p)).filter((q): q is Person => isAlive(q)));
  return [...all].filter((q) => q.id !== p.id && age(w, q) >= from && age(w, q) < to + 1 && q.outfitId === null && !isInside(w, q) && !q.scores).sort((a, b) => wits(w, b) - wits(w, a) || a.id - b.id);
}
const inside = (w: World) => annexOf(w)?.long?.inside;
const so = (k: string, v: string) => (s: Stage) => { const x = inside(s.w); if (x) x.so[k] = v; };
/** The next of it, in so many years. */
const on = (step: number, years: number) => (s: Stage) => { const x = inside(s.w); if (x) { x.step = step; x.next = s.w.day + Math.round((years + s.rng.next()) * YEAR); } };
const was = (k: string, ...v: string[]) => (s: Stage) => v.includes(inside(s.w)?.so[k] ?? '');
/** They weren't sent by him, but by whoever had the house before. */
const heirs = (s: Stage) => inside(s.w)?.by !== s.you.id;
const first = (s: Stage) => { const l = longOf(s.w); return !!l.seen && l.seen.who === l.inside?.who; };
const over = long((l) => { l.inside = undefined; });
addWords({
  seen: (s, form) => { const x = longOf(s.w).seen; return !x ? 'Nothing' : form === 'year' ? String(yearOf(x.d)) : form === 'other' ? P(s.w, x.who)?.first ?? 'somebody else' : x.t; },
  sentyear: (s) => String(yearOf(inside(s.w)?.since ?? s.w.day)),
});

const kid = () => new Kept((w) => inside(w)?.who);
/** The kid's father or mother, if that isn't him. */
const parent = new Close([RING.parents], { to: 'kid', optional: true, age: [16, 110], never: [] });
/** For the Back Room and the checks: somebody has been sent, and has got as far as that. */
function sent(c: Ctx, step: number, older = 0) {
  acquainted(c); const { w } = c, l = longOf(w), p = l.inside ? P(w, l.inside.who) : clever(w, 14, 34)[0]; if (!p) return;
  if (older && age(w, p) < older) p.born -= Math.round((older - age(w, p)) * 365.25);
  p.legit = true; l.seen ??= { who: c.rng.chance(0.5) ? p.id : (clever(w, 10, 40).find((q) => q !== p) ?? p).id, d: w.day - 7600, t: `Has somebody of sixteen in the family with a good head. ${he(me(w)) === 'he' ? 'He' : 'She'}'ll think of it by ${he(me(w)) === 'he' ? 'himself' : 'herself'}.` };
  l.inside = { who: p.id, by: me(w).id, since: w.day - step * 4 * YEAR, step, next: w.day, so: { ...l.inside?.so } };
}

// ---------------------------------------------------------------- 1. the station

export const CASE = new Story('v2_al_case', {
  name: 'The Annex: a suitcase', about: 'Somebody young of yours goes to a good university, and asks you why.',
  rests: 12, first: 'platform', cast: { kid: kid() }, later: { parent },
  arranges: (c) => { sent(c, 1); },
  chapters: {
    platform: {
      stamp: 'THE STATION', art: 'street', mood: 'warm', size: 0.5, with: ['kid'], meets: ['parent'],
      title: 'Eleven hard-boiled eggs',
      words: `{kid} has the suitcase out of your cellar, which has never been further than this platform, and a hat that {kid.he} doesn't like. {kid.He}'s {kid.age}, and your {kid.kin}. [parent? {parent} has packed {kid.him} eleven hard-boiled eggs, and is explaining them to the guard.|There are eleven hard-boiled eggs in a paper bag, and the guard has asked about them.] The university is four hours away and has a wall round it.\n\n"Why me?" {kid.he} says. It isn't a complaint. {kid.He} hasn't asked anybody for anything, and {kid.he} can add up. The train goes at ten past.`,
      answers: {
        truth: { say: `"There's an office over a shop that sells umbrellas. One day I'd like you to work there."`, hint: `{kid.He}'d go knowing what it was for.`, does: [so('case', 'truth'), new Esteem('kid', 'v2_al_said_why', 12), on(1, 4)], ends: `{kid.He} thought about it for as long as it takes a porter to go past. "Is it a good shop?" {kid.he} said.` },
        clever: { say: `"Because you're the only one of us who reads the small print."`, hint: `It's true. It isn't all of it.`, does: [so('case', 'clever'), new Bond('kid', 'v2_al_sent', 14), on(1, 4)], ends: `{kid.He} looked at you, and then {kid.he} turned the ticket over and read the back of it. "It says here that they can put me off at any stop," {kid.he} said.` },
        owe: { say: `"You'll owe me one."`, hint: `It's how everybody else pays.`, does: [so('case', 'owe'), new Owes('kid', 'v2_al_sent', 16), on(1, 4)], ends: `"One what?" {kid.he} said, and then the train went. {kid.He} had the window down, and was still waiting for you to say it when the last carriage had gone round the bend.` },
      },
    },
  },
  memories: { v2_al_sent: '{who} sent {you} to a good university in {yr}, and wouldn\'t quite say why.', v2_al_said_why: '{who} put {you} on a train in {yr}, and said what it was for.' },
});

// ---------------------------------------------------------------- 2. page nine

export const FORM = new Story('v2_al_form', {
  name: 'The Annex: page nine', about: 'They\'re interviewed for the job, and there\'s a question about you.',
  rests: 12, first: 'nine', cast: { kid: kid() }, later: { parent, contact: new Kept((w) => annexOf(w)?.contact, true) },
  arranges: (c) => { sent(c, 1, 23); annexOf(c.w)!.owed++; },
  chapters: {
    nine: {
      stamp: 'YOUR KITCHEN', art: 'paper', mood: 'tense', size: 0.6, with: ['kid'], meets: ['parent', 'contact'],
      title: 'Page nine',
      words: `{kid} has come home with a form. It's eleven pages long, from an office that says that it does statistics, and {kid.he} has filled in all of it except page nine. Page nine is relatives, living, and what they do.\n\n{kid.He} sits down at your table with a pencil. {kid.He}'s {kid.age}. In all these years nobody in the family has asked you this, and {kid.he} asks it like a person doing a crossword.\n\n"What do I say you do?"`,
      answers: {
        none: { say: `"Say that you haven't got {anelder.kid}."`, hint: `It would work. {kid.He}'d have to go on not having one.`, does: [so('form', 'none'), new Slight('parent', 'v2_al_none', 9), new Slight('kid', 'v2_al_none', 5), on(2, 1)], ends: `{kid.He} wrote it down. It took {kid.him} one word. On the Sunday somebody laid a place for {kid.him}, out of habit, and somebody else took it away again.` },
        truth: { say: `"Write down what you know."`, hint: `You've never told {kid.him} anything. It ought to be quick.`, does: [so('form', 'truth'), new Esteem('kid', 'v2_al_nine', 10), on(2, 1)], ends: `"That won't take long," {kid.he} said. {kid.He} wrote: "{you.He} pays for things." {kid.He} looked at it for a while, and then {kid.he} went back and put in a full stop.` },
        lose: {
          say: `Have {contact} lose page nine.`, hint: `It would cost you a door.`, if: 'contact', shut: (s) => (annexOf(s.w)!.owed < 1 ? 'They don\'t owe you anything.' : undefined),
          does: [so('form', 'lose'), owes(-1), writes('Asked me to lose a page. I\'d read it by then.'), on(2, 1)],
          ends: `"Page nine," {contact.he} said, and wrote it on {contact.his} cuff. "Of course. {kid.He} has lovely handwriting." You were nearly home before you wondered how {contact.he} knew.`,
        },
        home: { say: `"Don't send it. Come home."`, hint: `{kid.He}'d be a lawyer, and come to dinner. You'd have nobody inside.`, does: [new Bond('kid', 'v2_al_home', 24), new Learns('kid', 'acumen', 2), (s) => { const p = s.p('kid')!; p.role = 'lawyer'; written(s.w, `Has called ${nm(p)} home. In {his} place I'd have done the same.`); }, over], ends: `{kid.He} tore it across, and across again, and put the pieces in the stove one at a time. "I'd have been good at it," {kid.he} said. {kid.He} has an office on the second floor now, with {kid.his} own name on the glass, and comes on Sundays, and has never lost anything for you by accident.` },
      },
    },
  },
  memories: { v2_al_none: '{who} said in {yr} that there was no such relation, and it was written on a form.', v2_al_nine: '{who} was asked by {you} in {yr} what to put on page nine, and said to put what was so.', v2_al_home: '{who} had {you} tear up a form in {yr}, and come home.' },
});

// ---------------------------------------------------------------- 3. a dry Sunday

export const DRY = new Story('v2_al_dry', {
  name: 'The Annex: a dry Sunday', about: 'They\'ve got the job. Nobody says so. It hasn\'t rained, and there\'s an umbrella.',
  rests: 12, first: 'lunch', cast: { kid: kid() },
  later: { parent, burned: new NotePart(({ w }) => (me(w).rank !== 'associate' && me(w).outfitId !== null && mine(w)?.heritage === 'italian' ? 'yes' : 'no')) },
  arranges: (c) => { sent(c, 2, 25); },
  chapters: {
    lunch: {
      stamp: 'SUNDAY', art: 'table', mood: 'warm', size: 0.5, with: ['kid'], meets: ['parent'],
      title: 'It hasn\'t rained since Monday',
      words: `It hasn't rained since Monday, and {kid} has come to lunch with an umbrella. It's a good one, with a cane handle. {kid.He} stood it behind the door and moved the coats, so that nothing would lean on it. The suitcase is in the hall, the one out of your cellar, and there's a label on it now from a hotel in Lisbon.\n\n[parent? {parent} asks|Somebody asks] what {kid.he} does all day. "I file," {kid.he} says. "File what?" "Things that have been filed." There were some words to say, on the first morning, with a hand on a book. [burned:yes? You ask if they burned anything, and {kid.he} looks at your hand.|You ask if there was a cake.] "No," {kid.he} says. "They had a pen on a string."`,
      answers: {
        ask: { say: `"Who's got my drawer?"`, hint: `It's the first thing that you've ever asked {kid.him} for.`, does: [so('dry', 'ask'), new Slight('kid', 'v2_al_asked', 6), on(3, 3)], ends: `"I can't," {kid.he} said, and passed you the bread. It was the end of the loaf. {kid.He}'s always known which bit you like.` },
        label: { say: `"That's a nice label."`, hint: `You both know that the case has never been to Lisbon.`, does: [so('dry', 'label'), new Bond('kid', 'v2_al_label', 14), on(3, 3)], ends: `"It was on there already," {kid.he} said. It was a bad lie, and {kid.he} watched you while {kid.he} told it, to see what you'd do with it. You said that you'd forgotten. After that {kid.he} ate everything.` },
        cover: { say: `"{kid.He}'s in umbrellas."`, hint: `Somebody has to say something. They'd believe it.`, does: [so('dry', 'cover'), new Esteem('kid', 'v2_al_label', 10), long((l) => { l.umbrellas = true; }), on(3, 3)], ends: `Everybody was very pleased. Within a year there were eleven good umbrellas in the family, all the same, with cane handles, and an aunt was selling them on. Nobody ever saw {kid.him} pay for one.` },
      },
    },
  },
  memories: { v2_al_asked: '{who} asked {you} at a Sunday table in {yr} for the one thing that {you} couldn\'t say.', v2_al_label: '{who} said nothing about a label from a hotel in Lisbon, in {yr}.' },
});

// ---------------------------------------------------------------- 4. four people know. It's the oldest trick there is: each of the four was told another day

const whom = new Close([RING.men, RING.nephews, RING.siblings, RING.mates, RING.friends], { sex: 'm', life: true, age: [19, 75] });
const smart = (s: Stage) => s.holds(lived('v2_al_inch', 'inch:lie')) || skill(s.you, 'cunning') >= 10;
export const HAM = new Story('v2_al_ham', {
  name: 'The Annex: four people know', about: 'For the first time they tell you something. Only four people could have.',
  rests: 12, first: 'night', cast: { kid: kid(), man: whom }, later: { small: sum(140) },
  arranges: (c) => { sent(c, 3, 29); },
  chapters: {
    night: {
      stamp: 'THE BACK DOOR', art: 'door', mood: 'dark', size: 0.8, with: ['kid', 'man'],
      title: 'It\'s raining, and there\'s no umbrella',
      words: `{kid} is at your back door at midnight, wet through. {kid.He} hasn't brought the umbrella, and {kid.he} won't sit down. "I was never here," {kid.he} says. "{man} shouldn't be at home on Thursday."\n\nIt would be nine years. {man} is your {man.kin}, and has no idea. Four people have been told about it. Whoever told them was very careful, and told them one at a time, in the corridor, and {kid.he} was the third.\n\n{kid.He} has never done this before. There's a pool on the floor round {kid.his} shoes, and {kid.he} keeps apologising for it.`,
      answers: {
        warn: { say: `Tell {man} to go tonight.`, hint: `He'd be safe. There are only four people whom it could have come from.`, does: [so('ham', 'warn'), new Owes('man', 'v2_al_warned', 14), new Then('brush', [4, 6]), (s) => { const p = s.p('man'); if (p) p.away = { since: s.w.day, until: s.w.day + 4, why: 'the country', where: 'a chicken farm upstate' }; }], ends: `He was on a chicken farm by the morning, in his good shoes. {kid} had gone by then. {kid.He}'d wiped the floor with {kid.his} scarf, and left it over the back of a chair.` },
        let: { say: `Tell nobody, and let Thursday come.`, hint: `He'd get nine years. He'd never know that you could have told him.`, does: [so('ham', 'let'), new Then('quiet', [6, 9])], ends: `You gave {kid.him} a towel, and told {kid.him} that {kid.he}'d never been there. On the Wednesday {man} asked if you were feeling all right. He said that you'd shaken hands with him twice.` },
        ham: { say: `Have {man} arrested on Wednesday, for something small.`, hint: `Nobody can come for a man who's been taken already. He'd be furious.`, cost: 'small', booked: 'a policeman, and a ham', does: [so('ham', 'ham'), new Slight('man', 'v2_al_ham', 14), (s) => { const p = s.p('man'); if (p && !isInside(s.w, p)) jail(s.c, p, 0.09, 'the theft of a ham'); }, new Then('ham', [6, 9])], ends: `It took one policeman, and one ham. {man} had never seen it before in his life. You could hear him from the corner, telling the whole street what a ham costs, and that he could've bought the shop.` },
        day: { say: `"What day did they tell the others?"`, hint: `You'd do it like that yourself.`, if: smart, does: [so('ham', 'day'), new Esteem('kid', 'v2_al_day', 22), new Learns('kid', 'cunning', 3), new Name('cunning', 3), (s) => written(s.w, `Four people were told four days. Nobody went anywhere on any of them. ${nm(s.p('kid')!)} came to work with a cold.`), on(4, 5)], ends: `{kid.He} sat down. You watched {kid.him} work it out. "I've got Thursday," {kid.he} said, slowly. "The one with the cough said Tuesday, on the stairs." Nobody was coming for {man}, on any day. Four people had been told four days, to see which of them got wet. You found {kid.him} a towel. "You've done this to somebody," {kid.he} said, and you said that it was only arithmetic.` },
      },
    },
    brush: {
      stamp: 'TEN IN THE MORNING', art: 'table', mood: 'dark', size: 0.7, with: ['kid'],
      title: 'They asked for the umbrella back',
      words: `Nobody came on Thursday. There was only a man selling brushes, who went up one side of {man}'s street and down the other, and sold none. On Friday {kid} was at your table at ten in the morning, which isn't an hour when {kid.he}'s ever anywhere but there.\n\n"They told each of us a different day," {kid.he} says. "Mine was Thursday." They'd never been going to come for {man}. Nobody shouted. Nobody even said it. Somebody asked {kid.him} for the umbrella back, very nicely, and held the door.`,
      answers: {
        sorry: { say: `"I should have asked you what day the others had."`, hint: `It's true, and it's late.`, does: [new Bond('kid', 'v2_al_burnt', 8), over, (s) => { s.p('kid')!.role = 'teacher'; }, writes('There were four of us, and now there are three. {He} warned him. I\'d wondered if {he} would.')], ends: `"I should have told you," {kid.he} said. {kid.He} teaches arithmetic now, on the other side of the park, and gives everybody in the class a different answer to look for. They think the world of {kid.him}.` },
        again: { say: `"I'd do it again."`, hint: `{man}'s your {man.kin}. {kid.He}'d know where {kid.he} stands.`, does: [new Slight('kid', 'v2_al_burnt', 18), new Name('honour', 4), over, (s) => { s.p('kid')!.role = 'clerk'; }, writes('There were four of us, and now there are three. {He}\'d do it again, I\'m told.')], ends: `"I know," {kid.he} said. "That's what it says in your file." {kid.He} finished the coffee, because {kid.he} was brought up to, and washed the cup, and hung it on the wrong hook.` },
      },
    },
    quiet: {
      stamp: 'SUNDAY', art: 'table', mood: 'dark', size: 0.7, with: ['kid'],
      title: 'Nothing happened on Thursday',
      words: `On Thursday you sat by the window with your shoes on. {man} went out at nine for cigarettes, and came back with them. He had his hair cut. At six he was on your step with half a ham, because there'd been an offer, and asked why you were looking at him.\n\n{kid} has come on the Sunday. They've given {kid.him} a room with a window. "Four of us were told four days," {kid.he} says. "It was to see who'd talk." {kid.He} turns {kid.his} cup round on its saucer. "You thought that it was real. And you didn't tell him."`,
      answers: {
        you: { say: `"I was looking after you."`, hint: `{kid.He}'d know what that had been going to cost, and who'd have paid it.`, does: [new Dread('kid', 'v2_al_let', 14), new Bond('kid', 'v2_al_let', 12), writes('Knew for six days, and told nobody. We\'d put it at one in five.'), on(4, 5)], ends: `"I know who you were looking after," {kid.he} said. {kid.He} took {kid.his} coat. On the step {kid.he} met {man}, who had the other half of the ham for {kid.him}, wrapped up in a newspaper, and {kid.he} stood there holding it.` },
        night: { say: `"I thought about it all of Wednesday."`, hint: `You shook his hand twice.`, does: [new Esteem('kid', 'v2_al_let', 14), writes('Knew for six days, and told nobody. We\'d put it at one in five.'), on(4, 5)], ends: `"So did I," {kid.he} said. Neither of you wanted any of the ham. {kid.He} went at four, and you heard {kid.him} stop on the stairs, and start again.` },
      },
    },
    ham: {
      stamp: 'VISITING DAY', art: 'bars', mood: 'light', size: 0.5, with: ['kid'],
      title: 'The People against one ham',
      words: `{man} got thirty days for the ham, and has a new name in there, and isn't speaking to anybody. On Thursday nobody came to his street except a man selling brushes.\n\n"They told each of us a different day," {kid} says. {kid.He} has brought {kid.his} umbrella, and it's a dry night. "It was to see who'd talk. Nobody ran, so nobody talked. They've got a page about the ham, though." {kid.He} looks at you over the cup. "My chief thinks that it's code."`,
      answers: {
        code: { say: `"Tell him that he's getting warm."`, hint: `It would keep them busy for years.`, does: [writes('On the Wednesday a man stole a ham. We are told that this is getting warm.'), has('Eleven pages on the meaning of a ham.'), new Esteem('kid', 'v2_al_hams', 16), on(4, 4)], ends: `There are eleven pages by now, {kid.he} says, and a map. Somebody has been sent to talk to the butcher. {man} came home on the Friday, thinner, and still wants to know who put it under his coat.` },
        thanks: { say: `"And what do you think it is?"`, hint: `{kid.He}'s cleverer than {kid.his} chief is.`, does: [new Bond('kid', 'v2_al_hams', 18), writes('On the Wednesday a man stole a ham. We have no explanation for it.'), on(4, 4)], ends: `"I think that it was a ham," {kid.he} said, and for the first time since {kid.he}'d gone to work there {kid.he} laughed until {kid.he} had to put the cup down. {man} came home on the Friday. Nobody's told him. Somebody will have to, before he dies.` },
      },
    },
  },
  memories: {
    v2_al_warned: '{who} sent {you} to a chicken farm one night in {yr}, in {your} good shoes, and nobody ever came.', v2_al_ham: '{who} knows more than anybody will say about a ham, in {yr}. It was thirty days.', v2_al_day: '{who} asked {you} one question on a wet night in {yr}, and it was the right one.',
    v2_al_burnt: '{who} used what {you} had said, in {yr}, and they asked for the umbrella back.', v2_al_let: '{who} knew for six days in {yr} what was going to happen on the Thursday, and told nobody.', v2_al_hams: '{who} had a man arrested in {yr} for stealing a ham, and {you} kept {your} job.',
  },
});

// ---------------------------------------------------------------- 5. the drawer is on their desk

export const DRAWER = new Story('v2_al_drawer', {
  name: 'The Annex: the drawer', about: 'Whoever had your drawer has retired. The new one is your own.',
  rests: 12, first: 'bench', cast: { kid: kid() },
  arranges: (c) => { sent(c, 4, 38); const { w } = c, x = longOf(w).inside; if (x) { for (const [k, all] of [['case', ['truth', 'clever', 'owe']], ['form', ['truth', 'none', 'lose']], ['ham', ['let', 'day', 'ham']]] as const) x.so[k] ??= c.rng.pick([...all]); if (c.rng.chance(0.2)) x.by = -1; } },
  chapters: {
    bench: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'warm', size: 0.9, with: ['kid'],
      opens: [(s) => { const a = annexOf(s.w)!, x = inside(s.w); if (x) { if (a.contact !== x.who) { longOf(s.w).old.push(a.contact); a.contact = x.who; a.since = s.w.day; } x.step = 5; s.p('kid')!.role = 'official'; } }],
      title: 'Somebody else has the paper bag',
      words: [
        [heirs, `There's somebody new on the bench by the ferry, with the paper bag, and it's {kid}, your {kid.kin}, who files things. {kid.He} has a folder in {kid.his} shopping, under the leeks, with string round it. It has {sender}'s name on it, and under that, in ink, yours.\n\n"{sender} sent me to university," {kid.he} says. "I've had this on my desk since Monday. I've read it, and I still couldn't tell you which of us was meant to be working for the other." {kid.He} throws something to a gull with one foot. "What would you like me to do with it?"`],
        [[(s) => !heirs(s), first], `There's somebody new on the bench by the ferry, with the paper bag, and it's {kid}. {kid.He}'s {kid.age}. {kid.He} has your file in {kid.his} shopping, under the leeks, and {kid.he}'s read all of it. It took {kid.him} a weekend.\n\n"There's a line about me," {kid.he} says. "It's from {seen.year}. '{seen}' You put me on the train in {sentyear}." {kid.He} throws something to the gull with one foot. {kid.He} lets you do the sum for yourself. "They gave me this because they think that you'd never say no to me," {kid.he} says. "My chief calls it elegant."`],
        [(s) => !heirs(s), `There's somebody new on the bench by the ferry, with the paper bag, and it's {kid}. {kid.He}'s {kid.age}. {kid.He} has your file in {kid.his} shopping, under the leeks, and {kid.he}'s read all of it. It took {kid.him} a weekend.\n\n"They'd written down {seen.other}," {kid.he} says. "'Has a good head. {you.He}'ll think of it by {you.self}.' There's a line through it, and then it says, 'No. The other one,' with a question mark." {kid.He} throws something to the gull with one foot. "They never did find out what you were doing. They think that they gave me this because it's elegant."`],
      ],
      answers: {
        burn: { say: `"Burn it."`, hint: `{kid.He} could do that once.`, does: [so('end', 'burn'), (s) => { const a = annexOf(s.w)!; a.file = [{ d: s.w.day, t: 'New folder. The old one can\'t be found.' }]; a.owed = 0; }, stands('even'), new Owes('kid', 'v2_al_drawer', 10)], ends: `{kid.He} had matches with {kid.him}. {kid.He}'d brought them. It was good paper, and the gulls stood well back. "That was the one," {kid.he} said, when there was only the string. "I can't ever do another." {kid.He} folded up the paper bag, and looked at {kid.his} watch, and caught the ferry.` },
        back: { say: `"Put it back, and do your job."`, hint: `You'd have a file, like everybody else. {kid.He}'d have a career.`, does: [so('end', 'back'), new Esteem('kid', 'v2_al_drawer', 26), new Bond('kid', 'v2_al_drawer', 14), stands('even'), writes('Asked me to put it back.')], ends: `{kid.He} looked at you for some time. Then {kid.he} got out a pencil, and wrote something on the last page, and turned it round so that you could read it. "Asked me to put it back," it says. {kid.He}'d spelt everything right. {kid.He} gave the rest of the bread to the one with one foot.` },
        whose: {
          say: `"Whose are you?"`, hint: `You've known {kid.him} all {kid.his} life. It goes by what you've done with it.`,
          goes: [
            { when: [heirs], does: [so('end', 'heir'), stands('working'), new Bond('kid', 'v2_al_drawer', 8)], ends: `"{sender} never asked me that," {kid.he} said. "I used to wonder if I ought to bring it up." {kid.He} thought about it until the ferry had come in and gone out again. "You could come on Sundays," {kid.he} said. "We could both have a look at it."` },
            { when: was('form', 'none'), does: [so('end', 'none'), stands('cool'), new Slight('kid', 'v2_al_drawer', 10), writes('Asked me whose I was. I said that I had no family.')], ends: `"I haven't got {anelder.kid}," {kid.he} said. "It's on page nine." {kid.He} said it quite kindly. {kid.He} brushed the crumbs off {kid.his} coat, and stood up, and told you that if anything came up, somebody would be in touch. It'd be somebody else. {kid.He} put the umbrella up to walk to the tram, and it wasn't raining.` },
            { when: was('ham', 'let'), does: [so('end', 'let'), stands('working'), new Dread('kid', 'v2_al_drawer', 12)], ends: `"You'd have let them have {man_}," {kid.he} said. "For me. I think about that. I think about who it'd be for, if it was me." {kid.He} gave you half of what was in the bag. "I'll tell you when they're coming," {kid.he} said. "I'll tell you the right day. I don't know what you'll do, and I'd put it at one in five."` },
            { when: [was('case', 'truth'), (s) => !first(s)], does: [so('end', 'yours'), stands('even'), owes(3), new Bond('kid', 'v2_al_drawer', 26), has('Somebody with a key to the building.')], ends: `"Yours," {kid.he} said. "You told me on the platform. I've been waiting for you to ask me for something ever since, and you never did, and I've had a very good career." {kid.He} put a key down on the bench between you. It's quite a small one. "It sticks," {kid.he} said. "You have to lift it."` },
            { when: first, does: [so('end', 'theirs'), stands('even'), owes(1), new Bond('kid', 'v2_al_drawer', 10)], ends: `"Theirs," {kid.he} said. "I was theirs before you'd thought of it. There's a date on it. There was somebody at the university with a grey hat who used to give me tea." {kid.He} broke the last roll in two, and it wasn't quite even, and {kid.he} gave you the bigger one. "But I'm the one with the pencil," {kid.he} said. "What would you like it to say?"` },
            { does: [so('end', 'own'), stands('even'), owes(1), new Esteem('kid', 'v2_al_drawer', 14)], ends: `"You've been trying to work that out as well," {kid.he} said. "I thought that it was only me." {kid.He} let you hold the folder. It's heavier than you'd think, and somebody has mended the corner with tape. Then {kid.he} asked for it back, and you gave it to {kid.him}, and {kid.he} wrote that down.` },
          ],
        },
      },
    },
  },
  memories: { v2_al_drawer: '{who} sat on a bench by the ferry with {you} in {yr}, and there was a file under the leeks.' },
});
// the one who'd have gone to prison that Thursday, whoever he was
addWords({ man_: (s) => { const past = (s.w.v2?.scenes?.past ?? []).filter((x) => x.story === 'v2_al_ham').pop(), p = past && P(s.w, Number(past.cast.man)); return p ? p.first : 'him'; } });

// ---------------------------------------------------------------- the button, and the years

acts('an', {
  send: {
    label: 'Send somebody to a good university', hint: 'Somebody clever, with nothing against their name. Then you wait for twenty years.', hours: 2, price: (z) => era(z.w, 700),
    tip: 'One of your own blood, 16 to 24, who has never been in trouble. In five years they\'ll be asked about you on a form. In twenty, the drawer with your name on it could be on their desk. It isn\'t certain whose they\'ll be by then.',
    can: (z) => { const l = annexOf(z.w)?.long; return !terms(z.w) || l?.inside ? '' : !clever(z.w).length ? 'There\'s nobody young enough in the family, and clean enough, who could stand it.' : undefined; },
    subs: (z) => clever(z.w).slice(0, 4).map((p) => ({ key: String(p.id), label: `${nm(p)}, ${Math.floor(age(z.w, p))}`, hint: `Your ${kinOf(z.w, p)}. ${skill(p, 'acumen') >= 8 ? 'Does sums for fun.' : skill(p, 'cunning') >= 6 ? 'Has never once been caught at anything.' : skill(p, 'discretion') >= 8 ? 'Never says where they\'ve been.' : 'Reads on the tram.'}` })),
    run: (z, _t, a) => {
      const { c, w } = z, p = P(w, Number(a)); if (!p) return ''; const l = longOf(w); p.legit = true; p.role = 'student';
      l.inside = { who: p.id, by: z.me.id, since: w.day, step: 1, next: w.day + 5 * YEAR, so: {} };
      if (l.seen && l.seen.who !== p.id) l.seen = { ...l.seen };
      return begin(c, CASE, { kid: p.id }) ? '' : `${nm(p)} went on the ten past, with a suitcase.`;
    },
  },
});
const kinOf = (w: World, p: Person) => new Kept(() => p.id).say({ w } as Ctx, p.id as Ref, 'kin');
/** Is it time for the next of it? Each has its own step. */
const NEXT: Record<number, Story> = { 1: FORM, 2: DRY, 3: HAM };
export const insideIdea: Idea = {
  key: 'inside', stories: [CASE, FORM, DRY, HAM, DRAWER], shows: ['an.send'],
  pitches: ({ w }, _a, l) => { const x = l.inside, s = x && NEXT[x.step]; return x && s && w.day >= x.next && x.by === me(w).id && free(w, P(w, x.who)) ? [pitch(s, 6, { kid: x.who } as Cast)] : []; },
  month: (c, _a, l) => {
    const { w, rng } = c, x = l.inside, p = x && P(w, x.who), you = me(w);
    if (!x) {
      // somebody reads the family over, now and then, and writes down the clever one. He'll think of it himself
      if (terms(w) && !l.seen && rng.chance(0.09)) { const q = clever(w, 14, 22)[0]; if (q) { l.seen = { who: q.id, d: w.day, t: `Has a ${kinOf(w, q)} of ${Math.floor(age(w, q))} with a good head. {He}'ll think of it by {him}self.`.replace(/\{He\}/, he(you) === 'he' ? 'He' : 'She').replace(/\{him\}/, he(you) === 'he' ? 'him' : 'her') }; written(w, l.seen.t); } }
      return;
    }
    if (!p || !isAlive(p)) { written(w, `We were sorry about ${p ? nm(p) : 'the young one'}. We'd have kept the desk.`); l.inside = undefined; return; }
    if (p.id === you.id) { written(w, `${nm(p)} has gone home to run the family. We took the umbrella back.`); l.inside = undefined; return; }
    if (p.outfitId !== null) { written(w, `${nm(p)} has gone into the family's business. It was the sensible thing. We'd bought a chair.`); l.inside = undefined; return; }
    // whoever sent them has gone, or was too busy to ask: it goes on without him
    if (x.step < 4 && w.day > x.next + (x.by === you.id ? 5 : 1) * YEAR) { x.step++; x.next = w.day + 3 * YEAR; if (x.step === 2) { x.so.form ??= 'truth'; p.role = 'clerk'; } }
    if (x.step >= 2 && p.role === 'student') p.role = 'clerk';
  },
  keep: (l) => [l.inside?.who, l.inside?.by, l.seen?.who],
};
/** Whoever is ready to have the drawer, if it's empty. */
export const ready = (w: World): Person | undefined => { const x = inside(w), p = x && P(w, x.who); return x?.step === 4 && free(w, p) && age(w, p) >= 27 ? p : undefined; };
