// The second set of books. Whoever does the outfit's real accounts has asked for one thing in all that time: ten minutes, on a Sunday, and to
// be called by a first name in front of somebody. A year later the tax men want those books, and so does another family, and what happens then
// goes by whether anybody came. The bookkeeper can't tell a lie without getting the hiccups, and can't leave a wrong total alone.
//
// Somebody who was sold, or who took the window at the tax office, doesn't ask him to supper again: {kin} brings the chair round (`step`).
//
// Until the player has sat on that chair, the page says "{called}" (Shea, Miss Shea) and not the first name, which was on a piece of paper.
import { kinWord } from '../../../world';
import { Bond, Dread, Esteem, Gain, Heat, Learns, Marker, Name, OutfitHeat, Pay, Slight, Standing, Works, Wound, Written, both, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, PlacePart, SumPart } from '../../../directors/parts';
import { jail, releaseFromPrison } from '../../../prison';
import { makeThing } from '../../../things';
import { releaseVenue, venuesOf } from '../../../street';
import { numberWord } from '../../../text';
import type { Person, Venue, World } from '../../../types';
import { age, has, isAlive, P, type Ctx } from '../../../world';
import { free, leads, me, mine } from '../../kit';
import { arrival, by, kinFeel, notIn, Only, single, stranger, sum } from '../cast';
import { Marks, Story, Then } from '../kit';
import { Earns, Forgotten, Jailed, marks, Noise } from '../results';

// ---------------------------------------------------------------- who they are

const quiet = (w: World, p: Person) => p.outfitId === null && stranger(w, p) && !kinWord(w, me(w), p);
const KIN = [RING.siblings, RING.parents, RING.children, RING.nephews];
const homely = (w: World, p: Person | undefined): p is Person => free(w, p) && quiet(w, p) && single(w, p) && age(w, p) >= 21 && age(w, p) < 82;
const calm = (p: Person) => ['patient', 'diligent', 'sharp', 'smooth', 'humble', 'just'].some((t) => has(p, t)) && !fiery(p);
const fiery = (p: Person) => ['hotblooded', 'cruel', 'arbitrary', 'vindictive'].some((t) => has(p, t));
/** The one that's in somebody else's hands, and that nobody has named yet. */
const place = (better: (v: Venue, w: World, m: Person) => number, ...not: [string, string][]) => new PlacePart({ optional: true,
  also: (v, { w }, so) => { const m = P(w, v.manager); return v.owner === mine(w)?.id && !!v.racket && free(w, m) && m.id !== me(w).id && !['loud', 'hot', 'cool', 'warden'].some((k) => Number(so[k] ?? -1) === m.id) && !not.some(([p, k]) => Number(so[p] ?? -1) === v.id || Number(so[k] ?? -1) === m.id); },
  better: (v, { w }) => better(v, w, P(w, v.manager)!) });
const minds = (key: string) => new PersonPart({ optional: true, anywhere: true, age: [14, 99], also: (p, { w }, so) => w.venues.find((v) => v.id === Number(so[key]))?.manager === p.id });
/** What there is to say of somebody who might be arrested tomorrow. It has to be true. */
const about = (key: string) => new NotePart(({ w }, so) => {
  const p = P(w, Number(so[key] ?? -1)); if (!p) return 'who isn\'t in'; const kin = kinWord(w, me(w), p), kids = p.children.map((k) => w.people[k]).filter((k) => isAlive(k) && age(w, k) < 16), last = kids.sort((a, b) => b.born - a.born)[0], y = me(w);
  return kin ? `who's your ${kin}` : y.capo === p.id ? 'who\'s the one that you answer to' : mine(w)?.boss === p.id ? 'who\'s the boss' : p.capo === y.id || p.sponsor === y.id ? 'who came in through you' : p.health < 45 ? 'who isn\'t well'
    : last ? `who has a ${last.sex === 'm' ? 'son' : 'daughter'} of ${numberWord(Math.max(1, Math.floor(age(w, last))))}` : has(p, 'didtime') ? 'who has been inside before' : age(w, p) >= 60 ? 'who\'s too old for it' : has(p, 'drinker') ? 'who drinks' : isAlive(P(w, p.spouse)) ? `who's married to ${P(w, p.spouse)!.first}` : 'who lives alone';
});
const took = (key: string) => new SumPart(({ w }, so) => { const v = w.venues.find((q) => q.id === Number(so[key])); return Math.max(40, Math.round(v?.earned ?? (v?.tier ?? 1) * 130)); });
/** Three letters of the alphabet. One of them is the right one. */
const LETTERS = 'ABCDEFGHJLMNPRSTV';
const letter = (n: number) => new NotePart(({ w }, so) => { const p = w.people[Number(so.clerk)], right = p.first[0].toUpperCase(); if (p.id % 3 === n) return right; const others = [...LETTERS].filter((l) => l !== right); return others[(p.id + n * 5) % others.length]; });
const supper: Record<string, string> = { italian: 'a chicken with peppers', irish: 'a leg of mutton', jewish: 'a brisket', black: 'a smothered chicken', chinese: 'a whole fish with ginger' };

// ---------------------------------------------------------------- what is done to them

/** A place that was given to the tax men is really gone, and whoever ran it goes with it. */
function given(s: Stage, key: string, boss: string | undefined) {
  const { w } = s, v = w.venues.find((q) => q.id === s.n(key)), m = boss === undefined ? undefined : s.p(boss);
  if (v) { releaseVenue(w, v); v.closedUntil = w.day + 240; }
  if (isAlive(m) && !m.inside) { new Wound(boss!, 'v2_books_gave', 20).run(s); kinFeel(w, m, s.you, 'slight', 'v2_books_gave', 8); jail(s.c, m, 1.5, 'money that nobody had declared'); }
}
const gave = (key: string, boss?: string): Does[] => [(s) => given(s, key, boss), new Marks('went', 'gave'), new OutfitHeat(-10), new Heat(-8), new Noise('rackets', -10), new Bond('clerk', 'v2_books_openly', 14), new Then('after', [150, 240])];
/** Away, with the books, to where nobody knows. */
const gone: Does[] = [(s) => { const p = s.p('clerk'), o = mine(s.w); if (isAlive(p)) { p.away = { since: s.w.day, until: s.w.day + 1500, why: 'a change of air', where: 'a town with a lake in it' }; } if (o) o.cash = Math.round(o.cash * 0.8); }, new Marks('went', 'lake'), new Bond('clerk', 'v2_books_train', 24), new Noise('rackets', -8), new Slight('loud', 'v2_books_lost', 7), new Then('postcard', [200, 330])];
const taxed = (c: Ctx, x: Cast): Cast => (x.taxman !== undefined ? {} : { taxman: arrival(c, { role: 'official', ages: [33, 50] }) });
const sat: Does[] = [new Marks('sat', 'yes')];
const came = (weight: number): Does[] => [new Marks('sunday', 'came'), ...sat, new Bond('clerk', 'v2_books_sunday', weight), new Bond('kin', 'v2_books_sunday', 12), new Then('year', [330, 390])];
const missed = (how: string): Does[] => [(s) => { if (s.x.promise === 'yes') { new Slight(both('clerk', 'kin'), 'v2_books_broke', 7).run(s); new Name('honour', -2).run(s); } }, new Marks('sunday', how), new Earns('cut', 1, 'two hatters from Philadelphia'), new Then('year', [330, 390])];
const inside: Does[] = [new Jailed('clerk', 5, 'keeping two sets of books'), new Marks('went', 'prison'), new Then('visit', [380, 480])];

const within = (s: Stage) => !!s.p('clerk')?.inside;
/** Somebody else has the clerk now. */
const lost = (s: Stage) => ['sold', 'theirs'].includes(String(s.x.went));
/** Nobody from the other side is sitting in the hall. */
const empty = (s: Stage) => ['alone', 'cool'].includes(String(s.x.edge)) || !s.there('other');
const out: Does = (s) => { const p = s.p('clerk'); if (isAlive(p) && p.inside) releaseFromPrison(s.c, p, 'parole'); };
const back: Does = (s) => { const p = s.p('clerk'); if (isAlive(p)) p.away = undefined; };
/** The first letter of a name that was on a piece of paper a year ago. */
const letters = (n: number) => [
  { when: (s: Stage) => s.x[`l${n + 1}`] === s.p('clerk')?.first[0].toUpperCase(), does: [new Marks('edge', 'kin'), new Bond('kin', 'v2_books_honest', 8), new Then('stairs', [0, 0])], ends: `There's a noise as if somebody had stood up in a cupboard. "{clerk.He} heard that," says {kin}. "Come round. There's somebody sitting in the hall, and I'm running out of biscuits."` },
  { does: [new Marks('edge', 'late'), new Then('stairs', [0, 0])], ends: `"There's nobody here of that name," says {kin}, and that seems to be so. {kin.He} puts the telephone down so gently that you go on holding yours. When it's quite quiet you think that you can hear a stair creak, and then the one below it.` },
];

export const LEDGERS = new Story('v2_ledgers', {
  name: 'The second set of books', about: 'Whoever keeps your secrets would like ten minutes of your time, on Sunday. A year later everybody wants the books.',
  years: [1933, 1941], rests: 60, first: 'asks', needs: ['in the life', 'an outfit'],
  cast: {
    books: new Only(({ w }) => { const o = mine(w); return !!o && venuesOf(w, o).length >= 3; }),
    clerk: new PersonPart({ life: false, age: [30, 64], roles: ['clerk', 'accountant', 'teacher', 'idle'], also: (p, { w }) => quiet(w, p) && single(w, p) && KIN.some((ring) => ring(w, p).some((q) => homely(w, q))), better: (p, { w }) => (p.role === 'teacher' ? 1 : 6) * (p.sex === 'm' ? 8 : 1) * (p.children.some((k) => isAlive(w.people[k])) ? 1 : 4) }),
    kin: new Close(KIN, { to: 'clerk', never: [], life: false, age: [21, 82], also: (p, { w }) => homely(w, p) }),
    called: new NotePart(({ w }, so) => { const p = w.people[Number(so.clerk)]; return p.sex === 'm' ? p.last : `Miss ${p.last}`; }),
  },
  later: {
    loud: new PersonPart({ life: true, age: [20, 90], optional: true, also: (p, { w }) => p.outfitId === me(w).outfitId && !kinWord(w, me(w), p), better: (p, { w }) => (me(w).capo === p.id ? 30 : p.rank === 'capo' ? 8 : p.rank === 'soldier' ? 3 : 1) }),
    den: new PlacePart({ also: (v, { w }) => v.owner === mine(w)?.id && ['bar', 'restaurant', 'social_club', 'nightclub', 'candy_store', 'storefront', 'garage'].includes(v.kind), better: (v) => (v.racket === 'gambling' ? 9 : 1) }),
    taxman: new PersonPart({ optional: true, roles: ['official'], age: [30, 60] }),
    other: new PersonPart({ optional: true, life: true, age: [24, 66], also: (p, { w }) => p.outfitId !== me(w).outfitId && stranger(w, p) && !w.outfits[p.outfitId!]?.small, better: (p) => (has(p, 'smooth') || has(p, 'humble') ? 6 : 1) * (p.rank === 'soldier' ? 3 : 1) }),
    hot: new Close([RING.men, RING.mates], { optional: true, life: true, age: [18, 70], also: (p, c, so) => fiery(p) && notIn('loud')(p, c, so) }),
    cool: new Close([RING.men, RING.mates], { optional: true, life: true, age: [20, 74], also: (p, c, so) => calm(p) && notIn('loud', 'hot')(p, c, so) }),
    warden: new PersonPart({ optional: true, roles: ['warden'] }),
    p1: place((v) => (v.earned ?? v.tier * 130) ** 2), m1: minds('p1'), n1: took('p1'), f1: about('m1'),
    p2: place((_v, w, m) => (kinWord(w, me(w), m) || m.capo === me(w).id || me(w).capo === m.id ? 40 : m.children.length ? 6 : 1), ['p1', 'm1']), m2: minds('p2'), n2: took('p2'), f2: about('m2'),
    p3: place((v) => 1 / ((v.earned ?? v.tier * 130) + 10), ['p1', 'm1'], ['p2', 'm2']), m3: minds('p3'), n3: took('p3'), f3: about('m3'),
    own: new PlacePart({ optional: true, also: (v, { w }) => v.manager === me(w).id && v.owner === mine(w)?.id && !!v.racket }),
    cut: sum(190), ham: sum(9), fare: sum(150), small: sum(60), price: sum(900),
    l1: letter(0), l2: letter(1), l3: letter(2),
    dish: new NotePart(({ w }, so) => (w.people[Number(so.clerk)]?.heritage === 'jewish' ? 'goose' : 'ham')),
    roast: new NotePart(({ w }, so) => supper[w.people[Number(so.kin)]?.heritage ?? ''] ?? 'a pot roast'),
    left: new NotePart((_c, so) => (so.sunday === 'ham' ? `In the drawer there's the card that came with your ${so.dish}.` : so.sunday === 'ill' ? 'There\'s a soup jar next to them, washed, with your name on a label.' : 'In the drawer there\'s a receipt for a chair.')),
    mins: new NotePart((_c, so) => (so.sunday !== 'came' ? 'two hours' : so.long === 'yes' ? 'an hour and ten' : so.late === 'yes' ? 'twenty-five' : 'forty')),
    won: new NotePart(({ w }, so) => {
      const p = w.people[Number(so.taxman)], x = String(so.went ?? '');
      return ['gave', 'fined', 'you', 'theirs', 'prison'].includes(x) || (x === 'home' && so.asked) ? 'Everybody at the tax office thinks that they\'ve won, and there was a cake.' : x === 'free' ? `The jury told the tax office that a seven was a one, and ${p?.first ?? 'Somebody'} ${p?.last ?? 'upstairs'} got the blame.` : 'At the tax office they\'ve closed the file on you, because there was nothing in it.';
    }),
    lead: new NotePart(({ w }) => (leads(w, mine(w)) ? 'yes' : 'no')),
  },
  doors: {
    year: (s) => (s.x.sunday === 'came' ? 'kitchen' : 'desk'),
    visit: (s) => { const p = s.p('clerk'); return isAlive(p) && p.inside ? 'coldwater' : 'after'; },
    // a second supper, if the clerk's still here to give one; a chair on the step, if he isn't; and nothing, if nobody's sitting down with the tax office
    last: (s) => (lost(s) ? (free(s.w, s.p('kin')) ? 'step' : '') : s.x.lunch !== 'no' && free(s.w, s.p('clerk')) && free(s.w, s.p('kin')) && free(s.w, s.p('taxman')) ? 'chairs' : ''),
  },
  chapters: {
    // -------------------------------------------------------------- it looks like nothing
    asks: {
      stamp: 'FRIDAY', art: 'paper', mood: 'light', size: 0.3, with: ['clerk', 'kin'],
      opens: [new Works('clerk', 'accountant')],
      title: 'In case you don\'t know it',
      words: `{called} does the second set of books, which is the one with the right numbers in it, and has done for as long as there's been a second set. On Fridays there's a paper bag, and {clerk.he} counts what's in it and says thank you to whoever brought it. Today {clerk.he} has stood up, and has shut the door. {clerk.He}'s had the hiccups since lunch.\n\n{clerk.His} {kin.kin} {kin} is giving a supper on Sunday, at six. {kin} has got the idea that the two of you are friends. {called} can't think where it came from. Would you come? It'd only have to be ten minutes, and there'll be a chair. {clerk.He} has seen to that. {clerk.He}'s written it down for you. It's number seventeen, but {clerk.his} sevens look like ones, and people go to eleven. Underneath, in capitals, there's {clerk.his} first name, in case you don't know it. It's {clerk.first}.`,
      answers: {
        yes: { say: `"Sunday, at six. I'll be there."`, hint: `You'd be giving your word to somebody who writes things down.`, does: [new Marks('promise', 'yes'), new Bond('clerk', 'v2_books_promise', 8), new Then('sunday', [2, 2])], ends: `{called} writes it down. "I'll tell {kin} that you've got to be somewhere at ten past," {clerk.he} says. You're on the stairs when {clerk.he} comes out after you, to say that it's a new chair.` },
        what: { say: `"What have you told {kin.him}?"`, hint: `You might need to know it. {clerk.He}'d have to say it out loud.`, does: [new Marks('promise', 'yes'), new Marks('knew', 'yes'), new Then('sunday', [2, 2])], ends: `It takes some time. You ask after {clerk.his} back. You sent {clerk.him} home once, with a cold. You've said that you don't know what you'd do without {clerk.him}. "You needn't do all of it," says {called}, to the inkwell. "If you could just ask about the back."` },
        maybe: { say: `"I'll see. Sundays are difficult."`, hint: `It's true. You wouldn't have promised anything.`, does: [new Marks('promise', 'no'), new Then('sunday', [2, 2])], ends: `"No, of course," says {called}. "Of course they are." {clerk.He} folds the paper up very small. Then {clerk.he} unfolds it, and flattens it, and goes and puts it in the band of your hat, where you'd see it.` },
      },
    },
    sunday: {
      stamp: 'SUNDAY, HALF PAST FIVE', art: 'car', mood: 'light', size: 0.4, with: ['clerk', 'kin'], meets: ['loud', 'den'],
      title: 'Two hatters from Philadelphia',
      words: `[loud? {loud.name} is leaning on the horn.|There's a car outside, and somebody's leaning on the horn.] There's a game at six in the back of {den}. Two hatters from Philadelphia are in town for a convention, with the convention's money, and they learned to play on the train from somebody who couldn't. There's one seat left, and it's been kept for you. You've been told how much trouble that was. It ought to be worth {cut}.\n\nYou go through your pockets for a light, and find a piece of paper. Number seventeen, or eleven. Six o'clock. [promise:yes? You did say Sunday.|You only said that you'd see.]`,
      answers: {
        go: { say: `Go to number seventeen.`, hint: `[loud? {loud} would mention it for years.|You'd hear about it for years.] It's a lot of money for ten minutes.`, does: [new Marks('sunday', 'came'), new Slight('loud', 'v2_books_seat', 5), new Then('supper', [0, 0])], ends: `You can hear the horn as far as the corner. At number eleven there's a man in his vest who says "Seventeen", and points, before you've opened your mouth.` },
        late: { say: `Play for an hour, and then go.`, hint: `You'd have to get up from the table while you were winning. It goes by your discretion.`, goes: [
          { odds: by('discretion', 0.3), does: [new Marks('sunday', 'came'), new Marks('late', 'yes'), new Earns('cut', 0.5, 'half of two hatters'), new Then('supper', [0, 0])], ends: `You stand up at seven with {cut/2} of the convention's money, and three aces that you'll never see again. The hatters shake your hand. They say that it's been an education.` },
          { does: missed('forgot'), ends: `At seven you had one hand to finish. The next time that you looked up, somebody was putting the chairs on the tables. You were {cut} ahead, and they'd been keeping the score on the back of number seventeen.` },
        ] },
        ham: { say: `Send a {dish} round, with a card, and get in the car.`, cost: 'ham', booked: 'a present, for a supper', hint: `A good one. They'd be eating it until Thursday.`, does: missed('ham'), ends: `The hatters lose everything but the hats. On Monday {called} comes up specially to thank you for the {dish}. "{kin} wasn't disappointed at all," {clerk.he} says, and has the hiccups until lunch.` },
        ill: { say: `Send word that you're ill, and get in the car.`, hint: `You'd be believed.`, does: missed('ill'), ends: `You're {cut} up by ten o'clock, and in very good health. On Monday there's a jar of soup waiting for you, still warm, with the address of a doctor on the lid. You eat the soup. You've gone on thinking about it since.` },
        forgot: { say: `Get in the car.`, hint: `It's only a supper.`, does: missed('forgot'), ends: `The hatters lose everything but the hats. You find the piece of paper on Wednesday. {called} has never mentioned it. On Friday {clerk.he} counted what was in the bag, and said thank you to the bag.` },
      },
    },
    supper: {
      stamp: 'NUMBER SEVENTEEN', art: 'table', mood: 'warm', size: 0.5, with: ['clerk', 'kin'], broken: 'hatbox',
      title: 'The fourth chair',
      words: [
        ['late:yes', `There's one place laid. {kin} has kept yours warm under another plate, and {clerk} says that it's {clerk.his} own fault, because {clerk.he}'d told {kin.him} half past seven, and gets the hiccups. There are four chairs. Three of them have been in the family since somebody's wedding. The fourth's at the head of the table, where the light is. It still has the label on it, and {clerk} has seen you see it.\n\nIt's {roast}. {kin} waits until your mouth's full. "So what's {clerk.he} like?" {kin.he} says. "At work. I never get told anything." {clerk} has begun to line up the forks.`],
        `{kin} opens the door, and looks past you to see if there's anybody else. "Good evening, {clerk.first}," you say, over {kin.his} shoulder, and in the kitchen somebody drops a spoon. There are four chairs. Three of them have been in the family since somebody's wedding. The fourth's at the head of the table, where the light is. It still has the label on it, and {clerk} has seen you see it.\n\nIt's {roast}, and there's enough for eleven. {kin} waits until your mouth's full. "So what's {clerk.he} like?" {kin.he} says. "At work. I never get told anything." {clerk} has begun to line up the forks.`,
      ],
      answers: {
        true: { say: `"Nobody checks {clerk.his} figures. There's never been any need to."`, hint: `It's true. {clerk.He}'d have to sit there while you said it.`, does: [new Esteem('clerk', 'v2_books_said', 14), new Learns('you', 'presence', 0.4), ...came(20)], ends: `"What, never?" says {kin}. "Never," you say. {kin} thinks about it, and then takes the best piece back off your plate, and gives it to {clerk}. At the door {kin.he} does your top button up for you, as if you were going a long way.` },
        fire: { say: `"I'm only alive because of {clerk.him}. Didn't {clerk.he} say?"`, hint: `{kin.He}'d have it for the rest of {kin.his} life. You'd have to think of something quickly.`, does: [new Marks('fire', 'yes'), new Bond('kin', 'v2_books_fire', 14), ...came(16)], ends: `There's a fire in it, and a ladder. {clerk} has the hiccups by the second floor, and can't get out a word against it. When you leave, {kin} has {clerk.his} coat across {kin.his} knees, and is looking for where it was singed.` },
        stay: { say: `"You tell it, {clerk.first}." And hold out your plate.`, hint: `The ten minutes would be up.`, does: [new Marks('long', 'yes'), new Learns('you', 'acumen', 0.8), ...came(24)], ends: `It's about eleven cents that wouldn't come out, for three nights, one winter. {clerk.He} does the voices. You've been told about murders that weren't as good. When you find out where the eleven cents was, you shout, and somebody upstairs bangs on the floor. It's an hour and ten minutes before you look at the clock.` },
        talks: { say: `"{clerk.He} talks about you all day."`, hint: `{kin.He}'d ask what {clerk.he} says.`, does: [new Esteem('kin', 'v2_books_sunday', 8), new Learns('you', 'cunning', 0.4), ...came(18)], ends: `"What does {clerk.he} say?" says {kin}. Behind {kin.him} {clerk} is doing something with a spoon, and blowing on it. "The soup," you say. {kin} goes out to the kitchen for some time, and you're given a jar of it to take home. "I was told once that my dumplings were good," {kin} says to you at the door. "It was Thursday before {clerk.he} could get a word out."` },
      },
    },

    // -------------------------------------------------------------- a year later, if anybody came
    kitchen: {
      stamp: 'THE KITCHEN DOOR', art: 'door', mood: 'dark', size: 0.6, with: ['clerk', 'kin'], broken: 'hatbox', brings: taxed,
      title: 'It was a good offer',
      words: `It's a year since that supper, and it's gone eleven at night, and {clerk} is at your back door with both sets of books in a shopping bag, under some leeks. {taxman.name} has come to {clerk.his} desk. {taxman.He}'s new to the city, and the government has sent {taxman.him} to find out how [lead:yes? you pay|the outfit pays] for things. {taxman.He} went to see {kin} first, and heard all about [fire:yes? the ladder|{clerk}'s great friend]. So it's your name on the front of the file.\n\nThey'd give {clerk} a post in the tax office, with a pension and a window. "It was a good offer," {clerk.he} says. "I'd have told anybody to take it." What {clerk.he} said was that {clerk.he}'d never heard of you. {clerk.He} was still hiccupping at a quarter past five, and {taxman} fetched {clerk.him} a glass of water. They'd like to see {clerk.him} again on Monday. "I could go to prison," says {clerk}. "I've looked it up. I wouldn't mind."`,
      answers: {
        train: { say: `"There's a train at six. Take the books with you."`, cost: 'fare', booked: 'a ticket, one way', hint: `Nobody would ever know again who owes [lead:yes? you|the outfit] what. {clerk.He}'d be somewhere where nobody knows that {clerk.he} can add.`, does: gone, ends: `{clerk.He} asks if you'd like a receipt. At the station {clerk.he} shakes your hand, and gives you the leeks for {kin}. It takes a month to go round everybody and ask what they owe. It turns out that hardly anybody owes anything.` },
        give: { say: `"Then we'd better give them something."`, hint: `One place, out of the real books, and whoever runs it. You'd choose which.`, does: [new Then('three', [0, 0])], ends: `"It'd have to be a real one," says {clerk}. "I'd only get them again." {clerk.He} takes the leeks out, one at a time, and asks if {clerk.he} might borrow a pencil.` },
        prison: { say: `"Would you?"`, hint: `{clerk.He}'d say that they were {clerk.his} own books, and go away for years.`, does: [new Wound('kin', 'v2_books_would_you', 12), new Heat(-12), new OutfitHeat(-8), new Marks('asked', 'yes'), ...inside], ends: `"Yes," says {clerk}, before you've got to the end of it, and you have to sit down. {clerk.He} wants to know if they let you bring your own pencils. {clerk.He} pleads guilty in the morning, corrects the date on the charge, and gets five years.` },
        truth: { say: `"Go back on Monday, and answer whatever they ask you."`, hint: `It'd come to a court, with your name on it. {clerk.He}'s no good at anything else.`, does: [new Bond('clerk', 'v2_books_truth', 10), new Heat(6), new Then('stand', [60, 100])], ends: `"All of it?" says {clerk}. "All of it," you say. {clerk.He} breathes out. {clerk.He} leaves you the leeks. {clerk.He}'d only bought them to go on top.` },
      },
    },
    three: {
      stamp: 'YOUR KITCHEN TABLE', art: 'table', mood: 'tense', size: 0.6, with: ['clerk'], broken: 'hatbox', meets: ['p1', 'm1', 'p2', 'm2', 'p3', 'm3', 'own'],
      title: '{clerk} is looking at the wall',
      words: `{clerk.He} can't tell them what {clerk.he} hasn't got. So you're to choose a page, and tear it out, and put the rest in the oven, and {clerk.he}'ll look at the wall while you do it. It's nice paper, {clerk.he} says. Is it ivy?\n\n[m1? {p1.name}. It took {n1} last month. {m1.name} runs it, {f1}.]\n[m2? {p2.name}, {n2}. That's {m2.name}, {f2}.]\n[m3? {p3.name}, {n3}. {m3.name}, {f3}.]\n\nThey'd shut the place, and arrest whoever was in charge of it. "They'll ask me who picked," says {clerk}, to the ivy.`,
      answers: {
        one: { say: `Tear out {p1}.`, if: ['p1', 'm1'], hint: `It's the most money, so they'd believe it soonest.`, does: gave('p1', 'm1'), ends: `They take the door off {p1}, though it was open. {m1} wants to know whose idea this was. "Mine," says {clerk}, and nobody hears the rest of it for hiccups. {m1} looks at {clerk.him} for some time, and then at you. {taxman} is delighted. {clerk} is back at {clerk.his} desk by two.` },
        two: { say: `Tear out {p2}.`, if: ['p2', 'm2'], hint: `{m2.name} would go to prison for it, {f2}.`, does: gave('p2', 'm2'), ends: `{m2} is having lunch when they come, and asks if {m2.he} can finish it. {taxman} lets {m2.him}. It's the whole of an hour, with cheese, and {m2.he} spends it going through the people who could have known. {m2.He} doesn't leave anybody out.` },
        three: { say: `Tear out {p3}.`, if: ['p3', 'm3'], hint: `It isn't much. They might not think that it was all.`, goes: [
          { odds: by('presence', 0.35), does: gave('p3', 'm3'), ends: `{taxman} adds it up in the doorway, twice. "Is this all of it?" {taxman.he} says. "It's all that I've got," says {clerk}, and {taxman} waits, with {taxman.his} head on one side, and doesn't hear a thing. The rest of it's in your oven. {m3} goes off in the car with {m3.his} hat over {m3.his} face.` },
          { does: [(s) => given(s, 'p3', 'm3'), new Bond('clerk', 'v2_books_truth', 6), new Heat(8), new Then('stand', [50, 90])], ends: `They shut {p3}, and take {m3} away. Then {taxman} turns the page over. "It's numbered," {taxman.he} says. "Eighty-eight. Where are the others?" {clerk} says that {clerk.he} couldn't say, which is so, and then that there aren't any.` },
        ] },
        own: { say: `Tear out your own. It's {own}.`, if: 'own', hint: `Nobody else would go to prison. You'd have to find the fine, and it's your living.`, does: [new Name('honour', 6), new Bond('clerk', 'v2_books_own', 14), (s) => { s.you.wealth = Math.max(0, Math.round(s.you.wealth * 0.75)); }, ...gave('own')], ends: `You're there when they come. You've swept. {taxman} writes you out a fine at your own counter, and has to borrow your ink. "That's a funny one to pick," says {clerk}, when they've gone. {clerk.He} has turned round from the wall.` },
        none: { say: `Put them all back in the bag.`, hint: `It'd go to a court, then, and {clerk.he}'d have to stand up in it.`, does: [new Then('stand', [60, 100])], ends: `{clerk} hears the bag, and turns round. "It's page sixty-one that I'd worry about," {clerk.he} says. "It's very badly written." You ask what's on it. "A seven," says {clerk}.` },
      },
    },

    // -------------------------------------------------------------- a year later, if nobody did
    desk: {
      stamp: 'THE BACK OFFICE', art: 'vault', mood: 'tense', size: 0.6, with: ['clerk', 'kin'], broken: 'hatbox', brings: taxed, meets: ['other', 'hot', 'cool', 'loud'],
      title: 'The pencils have been sharpened',
      words: `It's a year since that Sunday, and {called} hasn't come in since Wednesday. {clerk.His} desk has been tidied, which nobody knew could be done, and there are three pencils in a row on it with new points. The second set of books has gone. {left}\n\n{taxman.name} was at that desk on Wednesday, from the tax office. {taxman.He}'s new here. {kin} had already told {taxman.him} who {called}'s great friend was, and {taxman.he} had written it down and underlined it. [other? {other.outfit} have heard about it too, and have sent {other.name}, who has nice manners, to offer a better wage.|Somebody else has been asking as well, and offering a better wage.] {called} is at {kin}'s, in {kin.hood}, on the top stair, and won't come down. The whole building knows. The tax office will by tonight.`,
      answers: {
        self: { say: `Go there yourself.`, hint: `You've got the address somewhere. You've had it for a year.`, does: [new Marks('edge', 'none'), new Then('stairs', [0, 0])], ends: `The man at number eleven looks you up and down. "Seventeen," he says. "I thought you were coming last year."` },
        hot: { say: `Send {hot}, who'll have {clerk.him} back in an hour.`, if: 'hot', hint: `{hot.He} has a temper. {clerk.He}'d hear {hot.him} on the stairs.`, goes: [
          { odds: 0.4, does: [new Marks('edge', 'alone'), new Slight('other', 'v2_books_hall', 12), new Dread('kin', 'v2_books_hall', 14), new Then('stairs', [0, 0])], ends: `{hot} telephones from the corner. There was somebody in the hall with a plate of biscuits, {hot.he} says, and now there isn't, and they'll want a new umbrella stand. But {clerk.he} won't come down for {hot.him}. "{clerk.He} says {clerk.he}'s very comfortable," says {hot}. "Do I hit {clerk.him}?"` },
          { does: [new Marks('cold', 'yes'), new Dread('kin', 'v2_books_hall', 16), new Slight('other', 'v2_books_hall', 10), new Then('stand', [50, 90])], ends: `{hot} kicks the door in. It was open. {kin} hits {hot.him} with a pan. By the time that they've all said they're sorry there's nobody on the stairs, and a window's up at the back, and there are three ledgers going down {kin.hood} under somebody's arm, towards the tax office.` },
        ] },
        cool: { say: `Send {cool}, who's never raised {cool.his} voice.`, if: 'cool', hint: `It'd be done nicely, and take all day, and the tax office would have the day as well. It still wouldn't be you.`, does: [new Marks('edge', 'cool'), new Bond('cool', 'trusted_me', 4), new Heat(4), new Then('stairs', [1, 1])], ends: `{cool} takes a cake. {cool.He}'s there until it's dark. Whoever was in the hall from the other side is given a slice, and gets to talking about home, and goes there. Then {cool} telephones you. "I've got {clerk.him} down as far as the fourth stair," {cool.he} says. "{clerk.He} won't come any further. {clerk.He} keeps asking me if it was your idea."` },
        phone: { say: `Telephone the house.`, hint: `{kin} would answer. You could be the first to speak to {kin.him}.`, does: [new Then('phone', [0, 0])], ends: `It rings eleven times. You've got a pencil in your hand. It really is very sharp.` },
      },
    },
    phone: {
      stamp: 'ELEVEN RINGS', art: 'telephone', mood: 'tense', size: 0.5, with: ['kin', 'clerk'], broken: 'hatbox', meets: ['other'],
      title: 'Who shall I say you want?',
      words: `You say who you are. Nobody speaks for a bit, and you can hear somebody eating a biscuit. "{clerk.He} says I'm to tell you that {clerk.he} isn't here," says {kin}, and from the top of the stairs somebody says "Thank you."\n\n"I did {roast}," {kin} says. "That Sunday, last year. {clerk.He} went out and got a chair." {kin} isn't angry about it, and might be telling you the time. "Who shall I say it is that you want? I don't mean the surname. {clerk.He} wrote it down for you."`,
      answers: {
        a: { say: `"It begins with {l1}."`, goes: letters(0) },
        b: { say: `"It begins with {l2}."`, goes: letters(1) },
        c: { say: `"It begins with {l3}."`, goes: letters(2) },
        none: { say: `"I don't know. I had it on a piece of paper."`, hint: `{kin.He}'d hear that it was true.`, does: [new Marks('edge', 'plain'), new Esteem('kin', 'v2_books_honest', 6), new Name('honour', 2), new Then('stairs', [0, 0])], ends: `"No," says {kin}. "{clerk.He} said that you mightn't." {kin.He} tells you what it is. It's {clerk.first}. "I should come now," {kin.he} says, "and I should say that before you say anything else."` },
      },
    },
    stairs: {
      stamp: 'NUMBER SEVENTEEN', art: 'door', mood: 'warm', size: 0.6, with: ['clerk', 'kin'], broken: 'hatbox',
      title: 'The top stair',
      words: [
        ['edge:cool', `{kin} lets you in. {cool} has gone home, and left half a cake. There's a chair in the hall with nobody on it. It's quite new, and still has the label on, from the shop. "That was yours," says {kin}.\n\n{called} is on the fourth stair in {clerk.his} hat and coat, with the ledgers in {clerk.his} lap. {clerk.He} came down that far for {cool}, who asked very nicely. {clerk.He} couldn't go to the tax office, {clerk.he} says, because of you. And {clerk.he} couldn't come back for {cool}, because it wasn't {cool} whom {clerk.he}'d told {kin} about.`],
        [empty, `{kin} lets you in, and goes on shelling peas. There's a chair in the hall with nobody on it. It's quite new, and still has the label on, from the shop. "That was yours," says {kin}.\n\n{called} is at the top of the stairs in {clerk.his} hat and coat, with the ledgers in {clerk.his} lap. {clerk.He}'s been there since Wednesday. {clerk.He} couldn't go to the tax office, {clerk.he} says, because of you, and {clerk.he} couldn't come back, because nobody had asked {clerk.him} to. {clerk.He} says that {clerk.he}'s really very comfortable where {clerk.he} is.`],
        `{other.name} is in the hall, with a plate of biscuits on {other.his} knee. {other.He}'s with {other.outfit}, and is very civil about it. "They were just telling me which Sunday it was," {other.he} says. {other.He}'s sitting on a chair that's quite new, and still has the label on. {kin} looks at the chair, and looks at you.\n\n[edge:late? {called} has come down to the fourth stair, towards {other}.|{called} is on the top stair.] {clerk.He}'s in {clerk.his} hat and coat, with the ledgers in {clerk.his} lap, and has been since Wednesday. {clerk.He} couldn't go to the tax office because of you, and {clerk.he} couldn't come back, because nobody had asked {clerk.him} to.`,
      ],
      answers: {
        chair: { say: [[empty, `Sit down on the chair.`], `"I think that's my chair."`], hint: [[empty, `You'd be a year late for it.`], ['edge:kin', `{kin} is on your side. {kin.He} hasn't offered {other} the last biscuit.`], `You'd have to get {other} up from it. It goes by your presence.`], goes: [
          { when: (s) => s.x.edge === 'kin' || empty(s), does: [...sat, new Bond('clerk', 'v2_books_late', 18), new Bond('kin', 'v2_books_late', 10), new Then('stand', [60, 100])], ends: `It creaks. Nobody's broken it in. "Hello, {clerk.first}," you say, and then you can't think of anything else, so you sit there. Somebody's clock goes round. [edge:cool? It's only four stairs, and {clerk.he} takes an hour over it.|After ten minutes {clerk.he} comes down one stair. It's two hours before {clerk.he} gets to the bottom.] {kin} has had time to do {roast}. On Monday there are three pencils on the desk, and somebody's behind them.` },
          { odds: by('presence', 0.25), does: [...sat, new Bond('clerk', 'v2_books_late', 18), new Bond('kin', 'v2_books_late', 10), new Slight('other', 'v2_books_chair', 5), new Then('stand', [60, 100])], ends: `{other} looks at the label, and at {kin}, and gets up, and dusts it for you with {other.his} handkerchief. "I'd hang on to that one," {other.he} says to you quietly, and doesn't mean the chair. It's two hours before {clerk} is at the bottom of the stairs. You've called {clerk.him} by {clerk.his} name eleven times. You counted.` },
          { does: [new Marks('cold', 'yes'), new Slight('clerk', 'v2_books_stairs', 8), new Then('stand', [50, 90])], ends: `"Is it?" says {other}, and has another biscuit, and stays where {other.he} is. There's nowhere else to sit. When the two of you have finished being polite about it, there's nobody on the stairs. The back window's open, and it's a quarter of an hour's walk from there to the tax office.` },
        ] },
        train: { say: `"There's a train at six. Take them with you."`, cost: 'fare', booked: 'a ticket, one way', hint: `Nobody would ever know again who owes what. {clerk.He}'d be somewhere where nobody knows that {clerk.he} can add.`, does: gone, ends: `{clerk.He} comes down for that. {clerk.He} asks if you'd like a receipt. {kin} makes {clerk.him} sandwiches for the journey, and then makes one for you. It's got nothing in it.` },
        sell: { say: `"What would {other.outfit} give me for {clerk.him}?"`, if: (s) => !empty(s), hint: `They'd have somebody who never makes a mistake, and who knows to the cent what you're worth.`, does: [new Gain('price'), new Marks('went', 'sold'), new Esteem('other', 'v2_books_sold', 8), new Wound('clerk', 'v2_books_sold', 14), new Slight('kin', 'v2_books_sold', 14), new OutfitHeat(4), new Slight('loud', 'v2_books_lost', 9), new Name('honour', -5), new Then('after', [180, 260])], ends: `{other} thinks that {price} would be about right, and counts it out on the arm of the chair. {called} says that it's ten short. {clerk.He} isn't trying to be difficult. {other} counts it again, and it was.` },
        books: { say: `Go up, and take the books.`, hint: `They're what everybody has come for. {clerk.He} wouldn't stop you.`, does: [new Marks('cold', 'yes'), new Slight('clerk', 'v2_books_stairs', 12), new Slight('kin', 'v2_books_stairs', 10), new Then('stand', [50, 90])], ends: `They're warm. {called} tells you that there's a loose page in the third one, and to mind it. You're in the street before you've thought about it. You've got the books, and you've left somebody on those stairs who knows them by heart.` },
      },
    },

    // -------------------------------------------------------------- four dollars out
    stand: {
      stamp: 'THE COURTHOUSE', art: 'court', mood: 'light', size: 0.8, with: ['clerk', 'taxman'], broken: 'after',
      title: 'It\'s four dollars out',
      words: [
        ['sat:yes', `They asked {clerk.name} at ten o'clock if {clerk.he} was comfortable. {clerk.He} said yes, and they had to send out for water. Since then nobody in the room has taken their eyes off {clerk.him}.\n\n{taxman} has done the sum {taxman.self}. It's on a board behind the judge, as big as a door. [lead:yes? It's what you owe the government.|It's what the outfit owes the government, and they've settled on you to owe it.] Is it right? You watch {clerk} try to say so. "It's four dollars too much," {clerk.he} says. "I bought a chair. It wasn't business, so I paid it back on the Monday, and you've put that down as income." Your lawyer has begun to smile. "And on page sixty-one that isn't a one," says {clerk}. "It's a seven. So it's six thousand short as well."\n\nWho wrote the books? "I did," says {clerk}. "Both." Is {clerk.he} a friend of the accused? "Yes," {clerk.he} says. They all wait, with their mouths open. You can hear the clock.`],
        `They asked {clerk.name} at ten o'clock if {clerk.he} was comfortable. {clerk.He} said yes, and they had to send out for water. Since then nobody in the room has taken their eyes off {clerk.him}.\n\n{taxman} has done the sum {taxman.self}. It's on a board behind the judge, as big as a door. [lead:yes? It's what you owe the government.|It's what the outfit owes the government, and they've settled on you to owe it.] Is it right? You watch {called} try to say so. "It's four dollars too much," {clerk.he} says. "I bought a chair. It wasn't business, so I paid it back on the Monday, and you've put that down as income." Your lawyer has begun to smile. "And on page sixty-one that isn't a one," says {called}. "It's a seven. So it's six thousand short as well."\n\nWho wrote the books? "I did," {clerk.he} says. "Both." Is {clerk.he} a friend of the accused? "No," {clerk.he} says. They all wait, with their mouths open. You can hear the clock.`,
      ],
      answers: {
        whose: { say: `Have your lawyer ask whose idea it was.`, hint: [['sat:yes', `{clerk.He}'d say. You'd go home, and {clerk.he} wouldn't.`], `{clerk.He}'d say. You'd go home, and {clerk.he} wouldn't. Everybody would hear how {clerk.he} said it.`], goes: [
          { when: 'sat:yes', does: [new Heat(-10), new OutfitHeat(-8), new Slight('kin', 'v2_books_let', 14), ...inside], ends: `"Mine," says {clerk}. "Somebody said that there ought to be two, and I thought that I might as well do both, as I'd be there." Nothing comes. You're sent home. The judge gives {clerk.him} five years, from the first of the month, and {clerk.he} says that it's the second.` },
          { does: [new Heat(-10), new OutfitHeat(-8), new Standing(-4), new Name('honour', -6), new Wound('kin', 'v2_books_let', 14), ...inside], ends: `"I couldn't say," says {called}. "We've never really spoken. I don't think that {you.he} knows my name." Nothing comes. Eleven of the jury turn round to look at you, and then the last one does. You're home for lunch. {clerk.He} has got five years, and has thanked everybody.` },
        ] },
        mine: { say: `Stand up. "{clerk.He} wrote down what I told {clerk.him} to."`, hint: `They only want somebody. It'd be you, for the best part of a year.`, does: [new Marks('went', 'you'), new Bond('clerk', 'v2_books_stood', 34), new Bond('kin', 'v2_books_stood', 22), new Name('honour', 10), new Written(`{you.name} went to prison over two sets of books, and needn't have.`, both('clerk', 'taxman'), { weight: 2, public: true }), new Works('clerk', 'accountant'), (s) => jail(s.c, s.you, 0.7, 'keeping two sets of books'), new Then('after', [270, 330])], ends: `"That isn't so," says {clerk.name}. "Sit down," says the judge. "It isn't, though," says {clerk.name}, and has to be taken out, still correcting you. You get eight months. The first parcel comes on the Thursday. It's soup, and it's got through four gates without anybody spilling it.` },
        chair: { say: `Have your lawyer ask what became of the chair.`, hint: [['sat:yes', `It's a risk. The jury would have to like the two of you more than they like sums.`], `You know what became of it.`], goes: [
          { when: 'sat:yes', odds: by('presence', 0.4, 0.8), does: [new Marks('went', 'free'), new Heat(-14), new OutfitHeat(-8), new Bond('clerk', 'v2_books_free', 16), new Bond('kin', 'v2_books_free', 12), new Written(`A jury found that a seven was a one, and {you.name} went home.`, both('clerk', 'taxman'), { weight: 2, public: true }), new Then('after', [120, 200])], ends: `"It's at home," says {kin}, from the back of the room. "Nobody else is let sit on it." The judge asks who that was. {clerk} tells {kin.him} to sit down, and {kin.he} says, "What on?" The jury's out for nine minutes. They've looked at page sixty-one very carefully, they say, all twelve of them, and it's a one.` },
          { when: 'sat:yes', does: [new Heat(-4), new Slight('kin', 'v2_books_let', 8), ...inside], ends: `"It's at home," says {kin}, from the back of the room. "Nobody else is let sit on it." Four of the jury laugh, and eight of them write it down. They find that you've got a very good friend, and that you ought to have paid your taxes. {clerk} gets the five years. {clerk.He}'d signed every page.` },
          { does: [new Marks('went', 'fined'), new Pay('price'), new Heat(8), new Standing(-5), new Name('honour', -4), new Then('after', [150, 220])], ends: [
            ['sunday:ill', `"It's got the label on," says {called}. "It was for {you.first}, but {you.he} was ill." And {clerk.he} turns round, in front of all of them, and asks you if you got the soup. The jury needs four minutes. They take {price} off you to be going on with, and they'll want the rest by the month. {clerk.He}'s thanked by the judge, and goes home on the tram.`],
            `"It's got the label on," says {called}. "It was for a supper. Somebody couldn't come." {clerk.He} doesn't look at you. {clerk.He}'s the only one who doesn't. The jury needs four minutes. They take {price} off you to be going on with, and they'll want the rest by the month. {clerk.He}'s thanked by the judge, and goes home on the tram.`] },
        ] },
        dull: { say: `Have your lawyer say that {clerk.he} can't add.`, hint: `It's the one thing that {clerk.he}'d mind.`, does: [new Marks('went', 'theirs'), new Pay('price'), new Heat(-4), new Wound('clerk', 'v2_books_add', 14), new Works('clerk', 'official'), new Then('after', [150, 220])], ends: `Your lawyer reads out eleven numbers, to show them. {clerk.name} has given the total before the last of them is finished, and then works out what your lawyer is costing you by the minute. The jury believes every word that {clerk.he}'s said since ten o'clock. They take {price} off you, to be going on with. {taxman} offers {clerk.him} the window again, and this time {clerk.he} takes it.` },
      },
    },

    // -------------------------------------------------------------- where people go
    coldwater: {
      stamp: 'COLDWATER', art: 'bars', mood: 'plain', size: 0.5, meets: ['warden', 'cut', 'den'],
      title: 'There\'s more meat on Fridays',
      words: [
        ['sat:yes', `{clerk} writes on the first of the month, on both sides. {clerk.He} does the prison's books now. There were forty hams coming in at the gate, and nine getting as far as the kitchen, and {clerk} asked [warden? {warden.name}|the warden] where the others lived. There's more meat on Fridays. {clerk.He} has a stool, and a lamp, and somebody who killed two people makes the tea.\n\n"There's a figure that I'd like to get right," it says over the page. "I've always told people that it was ten minutes, that time, and {kin} says that it was {mins}. What would you say?" Visitors are allowed on Sundays. They get ten minutes.`],
        `There's a letter from {clerk.name}, on both sides. {clerk.He} does the prison's books now. There were forty hams coming in at the gate, and nine getting as far as the kitchen, and {clerk.he} asked [warden? {warden.name}|the warden] where the others lived. There's more meat on Fridays. {clerk.He} has a stool, and a lamp, and somebody who killed two people makes the tea.\n\n"There's a figure that I never liked to ask about," it says over the page. "It was that Sunday. You came in on the Monday with {cut}, from {den}. I put it down as it was. I've wondered since if that was all of it." Visitors are allowed on Sundays. They get ten minutes.`,
      ],
      answers: {
        go: { say: `Go up on Sunday, and tell {clerk.him}.`, hint: `It's four hours each way on the train, for ten minutes.`, goes: [
          { when: 'sat:yes', does: [new Bond('clerk', 'v2_books_visit', 18), new Bond('kin', 'v2_books_visit', 10), new Then('after', [60, 120])], ends: `"{mins}," you say, through the wire. {clerk.He} takes the pencil from behind {clerk.his} ear, and a piece of paper out of {clerk.his} shoe, and alters something. Then {clerk.he} tells you about the hams. A bell rings, and the guard looks at the two of you, and looks at the clock, and goes to see about something down the corridor.` },
          { does: [...sat, new Bond('clerk', 'v2_books_visit', 16), new Esteem('kin', 'v2_books_visit', 8), new Name('honour', 3), new Then('after', [60, 120])], ends: `"{cut}," you say, through the wire. "It was two hatters." {clerk.He} thinks about it. "That's very good," {clerk.he} says, "for one evening." {clerk.He} isn't saying it to be unkind. {clerk.He} asks if you'll sit down, there's a chair. When the bell rings you've been there for ten minutes, and you hadn't known how long it was.` },
        ] },
        write: { say: [['sat:yes', `Write back: "I never looked at the clock."`], `Write back: "I lost, that night."`], hint: [['sat:yes', `It'd annoy {clerk.him}. {clerk.He}'d keep it, all the same.`], `{clerk.He} counted it. You'd both know.`], goes: [
          { when: 'sat:yes', does: [new Bond('clerk', 'v2_books_wrote', 10), new Then('after', [60, 120])], ends: `"That isn't a figure," says the next one. It's got a drawing on it of how the shelves ought to go in the laundry. At the bottom {clerk.he} has put that [warden? {warden}|the warden] asked {clerk.him} if {clerk.he} had any friends outside, and that {clerk.he}'d said yes, and that was all that had happened.` },
          { does: [new Slight('clerk', 'v2_books_lied', 10), new Then('after', [60, 120])], ends: `"Thank you," says the next one. "I've altered it." It goes on to the price of soap. It's as long as they always are, and it's very kind, and at the end of it there's a new line, ruled in red, with {cut} on one side of it and nothing on the other.` },
        ] },
        kin: { say: `Give {kin} the {cut}.`, if: ['kin', '!sat:yes'], cost: 'cut', booked: 'a Sunday, some time ago', hint: `It'd be a strange thing to have to explain at a front door.`, does: [new Esteem('kin', 'v2_books_paid', 12), new Bond('clerk', 'v2_books_paid', 8), new Then('after', [60, 120])], ends: `{kin} counts it, and asks what it's for. You say that it's a mistake in the books. "{clerk.He} doesn't make them," says {kin}. "No," you say. {kin.He} looks at you for a while with the door half shut, and then {kin.he} says that there's soup, and that you can have it standing up.` },
        warden: { say: `Go and see {warden.name} about letting {clerk.him} out.`, if: 'warden', cost: 'price', booked: 'a roof for a prison chapel', hint: `The chapel wants a roof. But {warden}'d be losing the best clerk that the place has ever had.`, goes: [
          { odds: by('cunning', 0.2), does: [out, new Marks('went', 'home'), new Bond('clerk', 'v2_books_out', 22), new Bond('kin', 'v2_books_out', 18), new Then('after', [60, 120])], ends: `"I'd be sorry to lose {clerk.him}," says {warden}. You say that {clerk.he}'s started asking who sells you the coal. {warden.He} gets up and shuts the window. {clerk} is home in nine days, for good behaviour, with the ledger that {clerk.he} was in the middle of, and a note to say when they'd like it back.` },
          { does: [new Slight('kin', 'v2_books_let', 4), new Then('after', [60, 120])], ends: `{warden} takes the money, and shows you where the roof will go. Then {warden.he} shows you the kitchen, and the shelves in the laundry, and a cupboard with labels. {warden.He} has tears in {warden.his} eyes. "Three more years," {warden.he} says. "It isn't long. I don't know what I'll do."` },
        ] },
      },
    },
    postcard: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'warm', size: 0.4, with: ['kin'], broken: 'after',
      title: 'You can\'t tell, on a postcard',
      words: `{kin} has had a card, with a lake on it. {kin.He}'s brought it round in an envelope, and wiped {kin.his} feet twice. {clerk} has a room over a shop that sells bait. They've asked {clerk.him} to keep the score at the bowling, and {clerk.he} gets it wrong once a week, so that nobody will wonder. It's very quiet. {clerk.He}'s very happy there, it says, and it's got a line under it.\n\n"You can't tell, on a postcard," says {kin}. {kin.He} turns it over, and holds it up to {kin.his} ear, and then sees you looking.\n\nAlong the edge {clerk.he} has written that {clerk.he} never added up the last week. {clerk.He} doesn't like to ask what it came to.`,
      answers: {
        go: { say: `Take {kin} there, and hear {clerk.him} say it.`, cost: 'small', booked: 'two tickets to a lake', hint: `It's a day on the train. The tax office might wonder where you'd gone.`, does: [new Bond('clerk', 'v2_books_lake', 16), new Bond('kin', 'v2_books_lake', 14), new Heat(3), new Then('after', [50, 90])], ends: `{clerk} is on the step of the bait shop, in a cardigan. "I'm very happy here," {clerk.he} says. The three of you stand and wait. A boat goes by, and comes back. "Well," says {kin}, and blows {kin.his} nose, and goes in to look at the state of the curtains.` },
        week: { say: `Sit down, and work out what the week came to.`, hint: `You'd have to go round and ask everybody. It'd take you days.`, does: [new Learns('you', 'acumen', 1), new Bond('clerk', 'v2_books_week', 14), new Bond('kin', 'v2_books_week', 5), new Then('after', [50, 90])], ends: `It takes four evenings, and eleven people, and a new pencil. You send it off with {kin}. It comes back on the Friday with a tick beside every line but one. "Eleven cents," it says in the margin, "and I think I know where." You haven't been so pleased since you were at school.` },
        home: { say: `"Tell {clerk.him} to come home."`, hint: `The tax office doesn't throw anything away. {clerk.He} might be asked again.`, does: [back, new Marks('went', 'home'), new Bond('kin', 'v2_books_home', 16), new Bond('clerk', 'v2_books_home', 10), new Heat(6), new OutfitHeat(4), new Then('after', [50, 90])], ends: `{clerk.He}'s back by Thursday, brown, with a jar of worms that somebody gave {clerk.him} as a leaving present. {clerk.He} doesn't know who to give it to. {clerk.He} walks in at nine o'clock and sharpens three pencils. By eleven {clerk.he} has found out who's been saying that they didn't owe you anything.` },
        stove: { say: `Cut the corner off it, where the postmark is.`, hint: `Anybody could read it. {kin} would mind, and wouldn't say so.`, does: [new Learns('you', 'discretion', 0.8), new Heat(-3), new Slight('kin', 'v2_books_stove', 5), new Then('after', [50, 90])], ends: `You do it with the kitchen scissors, and the corner had most of the ducks on it. "You're quite right," {kin.he} says. {kin.He} puts the rest back in its envelope, and does up {kin.his} coat. At the door {kin.he} says it all over to you, from the name of the town down to the line underneath.` },
      },
    },

    // -------------------------------------------------------------- somebody else who can't leave a wrong total alone
    after: {
      stamp: 'LUNCH', art: 'table', mood: 'plain', size: 0.5, with: ['taxman'],
      title: 'It doesn\'t come out',
      words: `{won} [went:free? {taxman.He}|{taxman.name}] isn't stupid, and hasn't enjoyed it. Now {taxman.he}'s standing beside your table, where you have your lunch, and asking if anybody's using the chair.\n\n{taxman.He} has a cardboard folder. When the tax office takes away somebody's money it's counted at the door, and then it's counted again upstairs, and for two years there's been less of it upstairs. [went:theirs? {clerk.name} found it, on {clerk.his} second day there, and hasn't slept.|{taxman.He}'s added it up at home, both ways.] {taxman.He} can't show it to anybody in that building, because one of them's doing it. {taxman.He} doesn't know anybody else. "I only want somebody else to look at it," {taxman.he} says.`,
      answers: {
        look: { say: `"Sit down. Have you eaten?"`, hint: `You've seen it done. It goes by your acumen.`, does: [new Learns('you', 'acumen', 0.5)], goes: [
          { odds: by('acumen', 0.35), does: [new Marker('taxman', 'large', 'finding out who upstairs couldn\'t count'), new Esteem('taxman', 'v2_books_lunch', 16), new Noise('rackets', -14), new OutfitHeat(-10), new Name('cunning', 4), new Then('last', [30, 50])], ends: `You're through it before the coffee. "It's nice work," you say. "Look at the sevens." {taxman} looks at them. They're {taxman.his} chief's. {taxman.He} says nothing until {taxman.he}'s finished {taxman.his} pie. There's a new chief by the end of the month, and it's {taxman.him}, and {taxman.he} thinks of you whenever {taxman.he} sees a seven.` },
          { does: [new Esteem('taxman', 'v2_books_lunch', 12), new OutfitHeat(-4), new Then('last', [30, 50])], ends: `You go through it twice, and there's gravy on it by the end, and you can't see it either. {taxman} says that it doesn't matter. {taxman.He} stays until they've put the lights out over the counter. It's the first time that {taxman.he}'s had lunch with anybody since {taxman.he} came here.` },
        ] },
        clerk: { say: [['went:lake', `"I know somebody. It'd have to go by post."`], `"I know somebody. You've met."`], if: (s) => isAlive(s.p('clerk')) && !lost(s), hint: [['went:lake', `{taxman} would see the postmark.`], [within, `{clerk.He}'d want something to do, and a parole board would write back to the tax office. It'd want to know who was going to answer for {clerk.him}.`], `{clerk.He}'d do it for nothing. {clerk.He}'d pay to. It'd be at your desk, with the other book in the drawer.`], goes: [
          { when: 'went:lake', does: [new Bond('clerk', 'v2_books_asked', 12), new Esteem('taxman', 'v2_books_lunch', 14), new Marks('lunch', 'no'), new OutfitHeat(-6), new Heat(3)], ends: `It goes to the bait shop with the tape tied, and it's back on the Friday. There's a red line under one name, and it's the chief's. {taxman} looks at it for a long time. Then {taxman.he} looks at the stamp. "I've never been to that lake," {taxman.he} says. "I shan't ask you who has."\n\nBy the end of the month there's a new chief, and it's {taxman.him}. {taxman.He} has a picture of some ducks in {taxman.his} office. They say that {taxman.he} asked for it.` },
          { when: within, does: [out, new Marks('went', 'home'), new Bond('clerk', 'v2_books_out', 20), new Bond('kin', 'v2_books_out', 16), new Bond('taxman', 'v2_books_lunch', 12), new Heat(8), new Then('last', [30, 50])], ends: `{taxman} goes up on the Sunday. {clerk.name} finds it in ten minutes, through the wire, upside down. It's the chief. {taxman} writes to the parole board that night, and [warden? {warden.name}|the warden] writes too, to say that they mustn't think of it. {clerk.He}'s home in a fortnight, with {clerk.his} own stool. There's a form, and it says who'll answer for {clerk.him} from now on, and you've signed it.` },
          { does: [new Marks('read', 'yes'), new Bond('clerk', 'v2_books_asked', 14), new Bond('taxman', 'v2_books_lunch', 14), new OutfitHeat(5), new Then('last', [30, 50])], ends: `You leave the two of them with one lamp. At midnight they've both got their coats off, and neither of them has noticed you come back in. "There," says {clerk.name}. It's the chief. {taxman} isn't listening. {taxman.He} has the other book open, the one with the right numbers in it, and {taxman.he}'s asking how {clerk.he} gets {clerk.his} columns to stay so straight.` },
        ] },
        price: { say: `"What's it worth to you?"`, hint: `There's a file on you in that building, and {taxman.he} knows which drawer.`, does: [new Forgotten(0.45), new Heat(-14), new Slight('taxman', 'v2_books_price', 6), new Name('cunning', 3), new Marks('filed', 'yes'), new Marks('lunch', 'no'), new Then('last', [30, 50])], ends: `{taxman} thinks about it for the whole of a cup of coffee. Then {taxman.he} goes out to make a telephone call, and leaves {taxman.his} briefcase under the chair. It's got your file in it, and nothing else except an apple. You look through the cardboard folder for as long as it takes to eat a boiled egg, and write a name on it, and leave {taxman.him} the apple.` },
        sign: { say: `"I'd sign for what's upstairs, and go home."`, hint: `They'd all be very relieved. They'd find {taxman.him} a share of it, in time.`, does: [(s) => marks(s, s.p('taxman'), 'crooked', 'signed for a total that was wrong'), new Marker('taxman', 'small', 'telling him to sign it'), new Learns('you', 'cunning', 0.6), new Dread('taxman', 'v2_books_sign', 6), new Marks('lunch', 'no'), new Then('last', [30, 50])], ends: `{taxman} shuts the folder, and ties the tape in a bow, and does it again because it isn't straight. {taxman.He} thanks you. By Christmas {taxman.he} has a carpet, and a car with somebody to drive it, and the figures have stopped coming to anybody's lunch. {taxman.He} sends you a {dish}. There isn't a card.` },
      },
    },
    chairs: {
      stamp: 'SUNDAY, HALF PAST FIVE', art: 'street', mood: 'warm', size: 0.4, with: ['clerk', 'kin', 'taxman'], meets: ['den'],
      title: 'Nowhere to go on a Sunday',
      words: `{kin} is giving another supper, and {taxman.name} is coming to this one. {taxman.He} hasn't got anywhere to go on a Sunday. {clerk.name} stood up on Friday to tell you about it, and shut the door. The tax office will sit in the corner all evening with its hat on, {clerk.he} says, unless somebody calls it {taxman.first}. {clerk.He} can't very well do it. It'd have to be somebody who's good at that sort of thing, and {clerk.he} thought of you.\n\nNow it's half past five, and it's Sunday. [loud? {loud.name} is leaning on the horn. There's a game.|Somebody's leaning on a horn outside. There's a game.]`,
      answers: {
        go: { say: `Go.`, hint: `You know the way. [read:yes? {taxman} has read all of your books, and hasn't said so.|{taxman.He}'s still the tax office.]`, does: [new Bond('clerk', 'v2_books_sunday', 12), new Bond('kin', 'v2_books_sunday', 10), new Bond('taxman', 'v2_books_table', 14)], ends: `"Good evening, {taxman.first}," you say, before you've got your coat off, and somebody in the corner stands up so fast that the lamp goes over. [sat:yes? The label's still on the chair. {kin} won't have it off.|There's a chair with the label still on it, and everybody goes on standing until you've sat down.]\n\nThere's {roast}. [read:yes? {taxman} asks you how things are at {den}, and then goes red, because nobody has told {taxman.him} about {den}. |]"Are you two old friends?" {taxman.he} asks {clerk}. "Yes," says {clerk}, with {clerk.his} mouth full, and you all put down your forks and wait. "What?" says {clerk}.` },
        both: { say: `Go, and bring {loud}.`, if: 'loud', hint: `{loud.He}'d eat for four, and call everybody by the wrong name.`, does: [new Bond('clerk', 'v2_books_sunday', 8), new Bond('taxman', 'v2_books_table', 8), new Bond('loud', 'v2_books_table', 8), new Esteem('kin', 'v2_books_sunday', 6), new Heat(4)], ends: `{loud} has three helpings, and tells the tax office how you hide a truck. At nine {loud.he} leans back to laugh, and [sat:yes? the fourth chair|the new chair] goes, with the label on it. Nobody speaks. {loud} gets {loud.his} wallet out, on the floor, and asks what it was worth. "Four dollars," says {clerk}, "but I'd have to put it through the books."` },
        ham: { say: `Send a {dish}.`, cost: 'ham', booked: 'a present, for a supper', hint: `There's always another Sunday. There's {cut} on the table at the other place.`, does: [new Earns('cut', 1, 'a game on a Sunday'), new Slight('clerk', 'v2_books_again', 6), new Slight('taxman', 'v2_books_again', 4)], ends: `You're {cut} up by ten o'clock. On Monday {clerk} comes up specially, to thank you for the {dish}. {taxman} kept {taxman.his} hat on, {clerk.he} says. "It was a very nice evening." You wait for the hiccups, and they come.` },
      },
    },
    // somebody who was sold, or who took the window, doesn't write it down on a piece of paper
    step: {
      stamp: 'YOUR FRONT STEP', art: 'door', mood: 'plain', size: 0.5, with: ['kin'], meets: ['other'],
      title: 'It was four dollars',
      words: [
        ['went:sold', `There's a chair on your front step. [sat:yes? You've sat on it.|It's quite new.] It has the label on it from the shop, and there's another one underneath, tied on with string, with your first name in capitals.\n\n{kin} is on the other side of the street with {kin.his} coat done up, to see it taken in. "There wasn't room for it," {kin.he} says. "{clerk.He}'s got a window now. They call {clerk.him} {clerk.first}." {clerk.He} does the books for {other.outfit}, both sets. On the first day they asked {clerk.him} what you had, and where you kept it, and {clerk.he} told them, because it was so.\n\n"{clerk.He} got you a receipt," says {kin}.`],
        `There's a chair on your front step. [sat:yes? You've sat on it.|It's quite new.] It has the label on it from the shop, and there's another one underneath, tied on with string, with your first name in capitals.\n\n{kin} is on the other side of the street with {kin.his} coat done up, to see it taken in. "There wasn't room for it," {kin.he} says. "{clerk.He}'s got a window now. They call {clerk.him} {clerk.first}." It's a nice office, and they're all very civil. [filed:yes? There's a file that nobody can find, so {clerk.he}'s writing it out again, from memory.|They asked {clerk.him} whose file {clerk.he}'d like to begin with.]\n\n"{clerk.He}'s been up every night with it," says {kin}. {kin.He} doesn't tell you whose it is.`,
      ],
      answers: {
        take: { say: `Take it in.`, hint: `You'd have it in the house.`, does: [(s) => { makeThing(s.w, 'chair', 'A chair with the label on it', { owner: s.you, text: 'Four dollars, it says, and underneath that there\'s a name in capitals.' }); }, new Bond('kin', 'v2_books_took_in', 6)], ends: `It goes at the head of the table, where the light is. Nobody who comes will sit on it, and nobody can tell you why. It's a perfectly good chair.` },
        buy: { say: `"What would {clerk.he} want, to come back?"`, if: 'went:sold', cost: 'price', booked: 'somebody who can add, the second time', hint: `{clerk.He}'d have worked it out already. {other.outfit} would have paid for nothing.`, does: [new Marks('went', 'home'), new Bond('clerk', 'v2_books_bought', 16), new Bond('kin', 'v2_books_bought', 12), new Slight('other', 'v2_books_outbid', 14), new Works('clerk', 'accountant')], ends: `{kin} has it on a piece of paper. It's what you were given for {clerk.him}, to the cent. "I said that you'd ask," says {kin}. "{clerk.He} said that you couldn't afford it."\n\nOn the Monday there are three pencils on the desk in the back office, and somebody's behind them. {clerk.He} counts what's in the bag, and says thank you to whoever brought it. {clerk.He} doesn't say anything to you until the Thursday, and then it's good morning.` },
        leave: { say: `Leave it there.`, hint: `{kin.He} can't stand there for ever.`, does: [new Slight('kin', 'v2_books_left_out', 8), new Slight('clerk', 'v2_books_left_out', 5)], ends: `{kin.He} goes home at six. It's there all week, and people walk round it. On the Friday there's an old man on it with a parcel, and he looks very comfortable. "Is it anybody's?" he says.` },
      },
    },
    hatbox: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'dark', size: 0.4, with: ['kin'],
      title: 'One of them is for you',
      words: `[clerk? {clerk.name} has been taken off, and nobody will say to where, or for how long.|{clerk.name} is dead. You'd heard. You hadn't known where to send anything.] {kin}, who's {clerk.his} {kin.kin}, is at the door with a hatbox, and it's heavy. It has both sets of books in it. "One's for you, and one's for the tax office," says {kin}. "I was told which was which, and I've gone and forgotten." [sat:yes? {kin} asks if you've eaten.|{kin} looks at you with some interest, and says that you were supposed to be taller.]`,
      answers: {
        guess: { say: `Give {kin.him} the top one back, for the tax office.`, hint: `It'd be one or the other. They'd stop looking for it, or they'd start. It goes by your acumen.`, goes: [
          { odds: by('acumen', 0.35, 0.85), does: [new Heat(-16), new OutfitHeat(-10), new Bond('kin', 'v2_books_hatbox', 6), new Learns('you', 'acumen', 0.6)], ends: `The tax office writes to {kin}, on thick paper. In thirty years they've never been sent anything that was so well kept. They've closed the file. You sit up all night with the other one, to be sure, and on page sixty-one it says "This is a seven".` },
          { does: [new Heat(14), new OutfitHeat(12), new Noise('rackets', 8), new Bond('kin', 'v2_books_hatbox', 6)], ends: `The tax office writes to {kin}, on thick paper, to say how grateful they are. On the Thursday there are two of them at your door. They've got a page number, and they'd like to see the place.` },
        ] },
        river: { say: `Drop it off the bridge, box and all.`, hint: `Nobody would ever find out who owes what. That's you, as well.`, does: [new Heat(-8), new Noise('rackets', -8), new Slight('kin', 'v2_books_river', 6), (s) => { const o = mine(s.w); if (o) o.cash = Math.round(o.cash * 0.85); }], ends: `It floats. It goes out past the light with its lid on, very upright, and you walk along beside it for as long as there's a path.` },
        look: { say: `Sit down, and work out which is true.`, hint: `You could go on from where {clerk.he} stopped, if you could follow it.`, does: [new Learns('you', 'acumen', 1.2), new Bond('kin', 'v2_books_hatbox', 6)], ends: `It's easy. One of them comes out to the cent on every page, and that's the one that was for the tax office. The other's four dollars out, for one week, a year ago last autumn. There's a note beside it. It says "chair".` },
        need: { say: `"Is there anything that you need?"`, cost: 'small', booked: 'something for a hatbox', hint: `{kin.He}'d say no. You'd have to leave it somewhere.`, does: [new Bond('kin', 'v2_books_need', 14), new Name('generosity', 3)], ends: `"No," says {kin}. You put it in the hatbox when {kin.he} isn't looking. It's back on Friday, in an envelope, with a list of what it had been spent on, and the change.` },
      },
    },
  },
  memories: {
    v2_books_promise: '{who} was asked for ten minutes in {yr}, and said yes.',
    v2_books_sunday: '{who} came to supper in {yr}, and sat on the fourth chair.',
    v2_books_broke: '{who} said yes to a supper in {yr}, and wasn\'t there.',
    v2_books_said: '{who} said in {yr} that nobody had ever needed to check {your} figures.',
    v2_books_fire: '{who} was carried out of a fire once. {You} heard all about it in {yr}, with the ladder.',
    v2_books_seat: '{who} was kept a seat at a game in {yr}, and went out to supper.',
    v2_books_gave: '{who} tore a page out of a book in {yr}, and it was {your} page.',
    v2_books_openly: '{who} chose a page in {yr}, while {you} looked at the wall.',
    v2_books_own: '{who} could have torn out anybody\'s page in {yr}, and tore out the one with that name on.',
    v2_books_train: '{who} saw {you} on to the six o\'clock train in {yr}.',
    v2_books_lost: '{who} let the books go in {yr}, and nobody has owed anybody anything since.',
    v2_books_would_you: '{who} said "Would you?" in {yr}, and it was five years.',
    v2_books_truth: '{who} told {you} in {yr} to answer whatever was asked.',
    v2_books_hall: '{who} sent somebody round in {yr}, and it was the end of an umbrella stand.',
    v2_books_honest: '{who} telephoned in {yr}, and was asked for a name.',
    v2_books_late: '{who} was a year late for supper in {yr}, and sat in the hall for two hours.',
    v2_books_chair: '{who} told {you} in {yr} that it was the wrong chair to be sitting on.',
    v2_books_stairs: '{who} came up the stairs in {yr}, for the books.',
    v2_books_sold: '{who} asked in {yr} what somebody who can add would fetch, and got it.',
    v2_books_let: '{who} went home from a courthouse in {yr}, and somebody else didn\'t.',
    v2_books_stood: '{who} stood up in {yr} and told a judge something that wasn\'t so.',
    v2_books_free: '{who} was in court in {yr}, on the day that a seven was a one.',
    v2_books_add: '{who} had a lawyer say in {yr} that {you} couldn\'t add.',
    v2_books_visit: '{who} came four hours on a train in {yr}, for ten minutes.',
    v2_books_wrote: '{who} wrote in {yr} that nobody had looked at the clock.',
    v2_books_lied: '{who} wrote to {you} in {yr} about a game. The figure was wrong.',
    v2_books_paid: '{who} came to the door in {yr}, and paid for a Sunday.',
    v2_books_out: '{who} got somebody to open a gate at Coldwater in {yr}.',
    v2_books_lake: '{who} came to a lake in {yr}, to hear somebody say something.',
    v2_books_week: '{who} added up a week by hand in {yr}, and left eleven cents out.',
    v2_books_home: '{who} said in {yr} that it was time to come home from the lake.',
    v2_books_stove: '{who} cut the corner off a postcard in {yr}. It had ducks on it.',
    v2_books_lunch: '{who} was having lunch in {yr}, and let {you} sit down.',
    v2_books_price: '{who} was asked to look at something in {yr}, and asked what it was worth.',
    v2_books_sign: '{who} said in {yr} to sign it, and go home.',
    v2_books_asked: '{who} told somebody in {yr} that {you} would know.',
    v2_books_table: '{who} was at a supper in {yr}, on a Sunday when {you} had nowhere to go.',
    v2_books_again: '{who} sent something to a supper in {yr}, on a plate.',
    v2_books_hatbox: '{who} was brought a hatbox in {yr}, with two sets of books in it.',
    v2_books_river: '{who} walked to the bridge in {yr}, with a hatbox.',
    v2_books_took_in: '{who} took in a chair in {yr}, and has it still.',
    v2_books_left_out: '{who} left a chair out on the step in {yr}, for a week.',
    v2_books_bought: '{who} got a bookkeeper back in {yr}, for the same price.',
    v2_books_outbid: '{who} sold {you} a bookkeeper, and by {yr} the desk was empty again.',
    v2_books_need: '{who} left something in a hatbox in {yr}. It has all been accounted for.',
  },
  after: (s, ending) => {
    const is = (k: string, v: string) => s.x[k] === v;
    return is('went', 'you') ? '{you} stood up in a courtroom and went to prison for a bookkeeper, who said that it wasn\'t so.' : is('went', 'free') ? 'A jury looked at a seven, and found that it was a one, and {you} went home.'
      : ending === 'go' ? '{you} went to supper on a Sunday with the tax office and a bookkeeper, and called them both by their first names.' : is('went', 'fined') ? 'In a courtroom they asked what had become of a chair, and it cost {you} more than the chair had.'
        : is('went', 'prison') ? 'Somebody did five years for {you}, or some of it, and there was more meat on Fridays.' : is('went', 'theirs') ? '{you} had a lawyer say that a bookkeeper couldn\'t add, and it was the bookkeeper who sent in the bill.'
          : is('went', 'sold') ? '{you} sold somebody who could add, and somebody else has known what {you} is worth ever since.' : undefined;
  },
});
