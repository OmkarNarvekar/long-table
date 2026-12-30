// The Sunday table: whatever people come to ask for, in one letter, and the place that a capo gives you to run. Each thing that can be asked is
// an entry in ASKS: what it is called, how it is told, the answers, and how each of them ends. Who asks, and what comes of it, is in family.ts.
// The last six are only brought to the player's own table, and a gang on a step has a table of its own size: a box, and nobody's kitchen.
import { yearOf } from '../../calendar';
import * as family from '../../family';
import type { Petition, PetitionKind } from '../../family';
import { RACKETS, VENUE_KINDS } from '../../data/rackets';
import { booksOpenFor } from '../../events';
import { dollars, NotePart, sayPerson, SumPart } from '../../directors/parts';
import { He, His, memoryLine, nm } from '../../text';
import type { Memory, Person } from '../../types';
import { age, getRel, isAlive, isInside, kinLabel, P } from '../../world';
import type { Answer } from '../card';
import { Esteem } from '../results';
import { addWords, linesOf, speak, type Line, type Say } from '../say';
import type { Stage, When } from '../stage';
import { Desk, held, here, inWords, letter, men, Named, NamedPlace, Somebody, span, usual, years } from './kit';

const outfit = (s: Stage) => s.w.outfits[s.n('outfit')];
const place = (s: Stage) => s.w.venues.find((v) => v.id === s.n('venue'));
const petition_ = (s: Stage): Petition => ({ kind: String(s.x.kind) as PetitionKind, a: s.n('a'), b: s.n('b') >= 0 ? s.n('b') : undefined, venue: s.n('venue') >= 0 ? s.n('venue') : undefined, amount: s.n('amount') || undefined });
const bar = (s: Stage) => { const o = outfit(s); return o ? family.petitionBar(s.w, o, petition_(s)) : undefined; };
const broke = (s: Stage) => s.you.wealth < s.n('amount');

// ---------------------------------------------------------------- what can be asked before a line is told

const small: When = (s) => !!outfit(s)?.small, big: When = (s) => !outfit(s)?.small;
const shut: When = (s) => !!bar(s), open: When = (s) => !bar(s);
const from = (...h: Person['heritage'][]): When => (s) => h.includes(s.p('a')!.heritage);
const catholic = from('italian', 'irish', 'puertorican', 'dominican', 'colombian');
const about = (s: Stage, p: Person | undefined): p is Person => isAlive(p) && !isInside(s.w, p) && p.id !== s.you.id;
const kids = (s: Stage, lo: number, hi = 200) => s.p('a')!.children.map((id) => s.w.people[id]).filter((k) => isAlive(k) && age(s.w, k) >= lo && age(s.w, k) < hi);
const hasKids: When = (s) => kids(s, 0).length > 0;
/** A child of the two of them, old enough to be brought and small enough to be looked at. */
const theirs = (s: Stage) => kids(s, 5, 15).find((k) => [k.father, k.mother].includes(s.n('b')));
const mother = (s: Stage, key: string) => { const m = P(s.w, s.p(key)?.mother); return about(s, m) && m.id !== s.n('a') ? m : undefined; };
const served = (s: Stage) => { const { joined } = s.p('a')!; return joined === undefined ? 5 : (s.w.day - joined) / 365; };
const sponsor = (s: Stage) => { const p = P(s.w, s.p('a')!.sponsor); return about(s, p) && p.outfitId === s.n('outfit') ? p : undefined; };
/** The same few turns of phrase, one for each man, so that two in a row don't use the same. */
const turn = (s: Stage, lines: readonly string[]) => speak(s, lines[(s.n('a') + yearOf(s.w.day)) % lines.length]);
/** The first thing that a memory says. Whoever did it goes by his first name, because the letter has just given the rest. */
const recalls = (s: Stage, holder: Person, m: Memory | undefined, you: boolean) => { if (!m) return ''; const q = s.w.people[m.subject]; return memoryLine(s.w, holder, m, you).replace(nm(q), q.first).replace(/(?<!\b(?:St|Mr|Mrs|Dr|No))([.!?]) .*$/, '$1'); };

const LAST: Record<string, [big: readonly string[], small: readonly string[]]> = {
  paid: [
    [`The last one came back in full, and {a.he} mentions that.`, `{a.He} paid back the last one. {a.He} remembers the date, in case you don't.`, `You've had one loan back from {a.him} already, and it's a short list.`],
    [`The last lot went back in, and {a.he} says so twice.`, `{a.He} was good for it the last time.`],
  ],
  owes: [
    [`{a.He} still owes {ofowed} from the last time, and gets to that before you do.`, `That's on top of the {ofowed} from before, which nobody has forgotten.`, `There's {ofowed} in the book from the last time, and {a.he} would like it left there for now.`],
    [`{a.He} already owes the box {ofowed}, and everybody is looking at the box.`, `There's the {ofowed} from before as well, says somebody, not very quietly.`],
  ],
  no: [
    [`You sent {a.him} away the last time, and it has taken {a.him} {ofago} to ask again.`, `The answer was no {ofago} ago. {a.He} hopes that it has worn off.`],
    [`You said no the last time. {a.He} has waited {ofago}, and says it all in one breath.`, `The last time that {a.he} asked, everybody laughed. {a.He} waits to see if anybody is going to.`],
  ],
};

addWords({
  /** What the player remembers most of one of them. */
  ofwhy: (s, form) => { const p = s.p(form); if (!p) return ''; const m = getRel(s.w, s.you.id, p.id)?.mems.slice().sort((m1, m2) => m2.w - m1.w)[0]; return m ? ` You remember: ${memoryLine(s.w, s.you, m, true)}` : ''; },
  /** What the one who asks has against the other, */
  ofwrong: (s) => recalls(s, s.p('a')!, family.worstOf(s.w, s.n('a'), s.n('b')), false),
  /** and what the player has against him. */
  ofsore: (s) => { const m = family.worstOf(s.w, s.you.id, s.n('a'), 5, family.WRONGS); return m ? ` You remember: ${recalls(s, s.you, m, true)}` : ''; },
  ofmademan: (s) => {
    const b = s.p('b'); if (!b?.traits.includes('made')) return '';
    return turn(s, [
      `{b} is a made {b.man}, and you do not touch a made {b.man} without a yes from the table. Do it without one and the whole table comes for you.`,
      `{b} has been made. Nobody lays a finger on {b.him} unless a table has said so, and this is the table.`,
      `Because {b} is made, it wants a yes. There are people under the new road who thought that it didn't.`,
    ]);
  },
  ofshut: (s) => (booksOpenFor(s.c) ? '' : turn(s, [
    `The books are closed. {a.He} knows it. {a.He} is asking anyway.`,
    `The Commission has the books shut, and {a.he} says that a door can't be shut for ever.`,
    `Nobody is being made this year, in any family. {a.He} would like to be the first of the next.`,
  ])),
  oflast: (s) => { const [b, l] = LAST[String(s.x.last ?? '')] ?? [[], []], lines = s.holds(small) ? l : b; return lines.length ? turn(s, lines) : ''; },
  ofago: (s) => { const n = family.lastTold(s.w, petition_(s)); return n > 9999 ? 'a year' : span(n); },
  ofgone: (s) => span(s.w.day - (s.p('b')?.died ?? s.w.day)),
  ofowed: (s) => dollars(family.owes(s.w, s.n('a'))),
  ofrent: (s) => span(family.monthsOfRent(s.n('amount'), yearOf(s.w.day)) * 30.4),
  ofkid: (s, form) => sayPerson(s.c, theirs(s)!, form),
  ofbrood: (s) => { const k = kids(s, 0, 15), a = s.p('a')!; return !k.length ? '' : ` ${His(a)} ${k.length > 1 ? 'children are' : `${sayPerson(s.c, k[0], 'boy')} is`} at home, counting.`; },
  ofgrown: (s) => { const k = kids(s, 10); return `${k.length > 1 ? 'children were' : `${sayPerson(s.c, k[0], 'son')} was`} old enough to understand that`; },
  ofsponsor: (s, form) => sayPerson(s.c, sponsor(s)!, form),
  /** What the one is to the other: nephew, sister. */
  oftie: (s) => (s.p('b') && kinLabel(s.w, s.p('a')!, s.p('b')!)) ?? 'friend',
  ofcapo: (s) => P(s.w, s.p('a')!.capo)?.first ?? 'somebody',
  ofother: (s) => family.elsewhere(s.w, outfit(s), s.p('a')!)?.first ?? 'somebody else',
  /** The street, unless the place is called after it already. */
  ofstreet: (s) => { const v = place(s); return !v ? ' on the avenue' : v.name.includes(v.street) ? '' : ` on ${v.street}`; },
  /** The place again, once it has been said. One without a name of its own ("a storefront on the Concourse") goes by what it is. */
  ofplace: (s) => { const v = place(s); return !v ? 'the place' : /^an? /.test(v.name) ? `the ${VENUE_KINDS[v.kind].label}` : v.name; },
});

// ---------------------------------------------------------------- everything that can be asked

/** One of the answers. `short`: how it ends when it could not be done after all. */
interface Way { if?: When; say: Say; hint: Say; ends: Say; short?: Say }
interface Ask { titles: Say; words: Say; yes: Way; no: Way; mine?: Way; less?: Way; first?: Way }

const ASKS: Record<PetitionKind, Ask> = {
  dispute: {
    titles: [[men('a', 'b'), `Two men, one racket`], `Who runs {ofplace}`, `The keys to {ofplace}`, `{a} wants {ofplace}`],
    words: [
      `The first Sunday. {a.full} wants {venue}{ofstreet}. {b.full} runs it, and sees no reason to stop. Both of them are looking at you. So is the rest of the table, and nobody is chewing.{ofwhy.a}`,
      `A napkin comes up the table from hand to hand, with sums on it in {a.full}'s writing. It says what {venue} takes under {b.full}, and what it would take under {a}. By the time it gets to you there's gravy on the second figure. {b} has read it too.`,
      `It starts over the fruit. {b.full} says that trade is slow at {venue}, the way anybody does. {a.full} says that it wouldn't be slow with {a.his} feet under the desk. {b} puts down a grape.`,
      `{a.full} and {b.full} have both come early, by the kitchen door, five minutes apart, and each is sorry to see the other. {a} wants {venue}{ofstreet}. {b} has it, and would like people to stop wanting it. They've brought you the same cake.`,
      `{a.full} isn't saying that {b.full} robs you at {venue}. {a.He} knows somebody who buys there, that's all, and what he paid, and what got written down. {a.He} could run it {a.self}, if you ever wanted it run. {b} is asked to pass the salt, and it takes {b.him} a while to find it.`,
      [(s) => age(s.w, s.p('b')!) >= 50 && age(s.w, s.p('b')!) > age(s.w, s.p('a')!) + 8, `{b.full} is {b.age}, and runs {venue}. {a.full} says, very kindly, that {b.he} has earned a rest. {b} says that {b.he}'ll rest when {b.he}'s dead. Then they both look at you, as if that was one of the choices.`],
      `Nobody asked {a.full} about {venue}. {a.He} tells you anyway, with {a.his} coat still on: the wrong crowd, a bad lock, Fridays that nobody counts. {b.full}, who runs it and sits across from {a.him}, says that the lock was fine until {a} leaned on the door.`,
    ],
    yes: {
      say: `"All right, {a.he} gets it."`, hint: `The {b.man} who runs it now will remember losing it in front of everyone.`,
      ends: [
        `{ofplace} goes to {a.full}. {b} kissed the ring and did not look at {a}.`,
        `{b} put the keys on the tablecloth one at a time, and told {a} which of them sticks. Then {b.he} remembered something that {b.he} had to do at home.`,
        `{a} was in there by Tuesday, and had moved the chairs. {b} walks home by the other street now.`,
        [here, `{b} said that it was your place, and your table, and said both of them to {b.his} plate.`],
        `The count was four dollars short on the day that {ofplace} changed hands. {b} says that it always is, and that {a} will find out.`,
      ],
    },
    no: {
      say: `"It stays right where it is. Pass the bread."`, hint: `The {a.man} who asked will remember being refused.`,
      ends: [
        `{ofplace} stays with {b.full}. {a} said that you knew best, in a voice that did not mean it.`,
        `{a} took it very well for as long as {b} was in the room.`,
        `By Monday there was a new lock at {ofplace}, and {b} had sent {a} a box of cigars, the cheap ones.`,
        `{a} nodded eleven times. Somebody counted.`,
        `{b} ate everything that was put in front of {b.him} after that. {a} asked who had made the sauce, and didn't listen to the answer.`,
      ],
    },
  },

  sanction: {
    titles: [`A request for permission`, `{a} wants a yes`, `Something to settle`, `About {b.name}`],
    words: [
      `{a.full} waits until the plates are cleared and the kitchen door is shut. {a.He} wants your permission to settle things with {b.full}. {ofwrong} {ofmademan}{ofwhy.b}`,
      `The wine is where it was. {a.full} hasn't touched it, and {a.he} is somebody who touches the wine. {a.He} wants to know that nobody would come asking, if something happened to {b.full}. {ofwrong} {ofmademan}`,
      [[men('a'), 'a man'], `At the barber's, and the barber has gone out for a smoke. {a.full} gets up from the next chair with the sheet still round {a.his} neck and says one name, {b.full}. {ofwrong} {a.He} wants a yes or a no, and would like it before the barber comes back. {ofmademan}`],
      `{a.full} carries your coat out to the car, which {a.he} has never done before. It's about {b.full}. {ofwrong} {a.He} isn't asking for men, or for money. {a.He} is asking you to be surprised when you hear. {ofmademan}`,
      ['last:no', `Not now, you told {a.full}, and that was {ofago} ago. {a.He} has come to ask whether it's now. The name is still {b.full}. {ofwrong} {ofmademan}`],
    ],
    yes: {
      say: `"Do what you have to do. I never heard it."`, hint: `A killing with your blessing. Its consequences are yours too.`,
      ends: [
        [here, `You said yes with your eyes and nothing else. {a} has been given {b.full}.`],
        `{a} buttoned {a.his} jacket and had a second helping. {b.full} knows nothing yet.`,
        `{a} gave the boy at the door ten dollars for {a.his} hat. It will be done in {a.his} own time, and you'll read about it.`,
        `{a} said thank you, as people do for a light. {a.He} didn't stay for the coffee.`,
      ],
    },
    no: {
      say: `"Not now. Not at my table."`, hint: `{a.He} may wait. {a.He} may not.`,
      ends: [
        `What {a} was told was “not now”. What {a.he} heard was “not ever”.`,
        `{a} said that {a.he} would wait, and asked how long. Nobody had a number for {a.him}.`,
        `{a} thanked everybody for their time. {a.He} has been very polite since, and it's making people nervous.`,
      ],
    },
  },

  marry_out: {
    titles: [[(s) => s.p('a')?.rank === 'soldier', `A soldier in love`], `A girl from somewhere else`, `{a} has met somebody`, `Not from the neighbourhood`],
    words: [
      [catholic, `{a.full} has met a girl from outside the neighbourhood, and outside the old country, and maybe outside the Church. {a.He} asks your blessing, hat in hand, because {a.he} knows the old men will talk. They are already talking. They have been talking since Tuesday.`],
      [from('italian', 'irish', 'jewish', 'puertorican', 'chinese', 'russian'), `A photograph comes up the table from {a.full}. It's of a girl on a beach, squinting. She plays the organ for the Methodists, and {a} would like your blessing before somebody else tells you about the Methodists. The photograph goes back with a thumbprint on it.`],
      [from('italian', 'irish'), `It came out because {a.full} has learned to eat herring. There's a girl on the other side of the city, and her father has a shop and views about Catholics. {a} wants to marry her, and wants you to say that {a.he} can.`],
      `Every Friday {a.full} buys flowers and carries them out of the neighbourhood. The barber had it from the florist, and you had it from the barber. Now {a} stands by your chair with {a.his} ears red and says that there's a girl, and she's not one of ours. The whole table pretends to be surprised.`,
      [[catholic, (s) => !!mother(s, 'a')], `{a.full}'s mother got to you first, before Mass, and held on to your sleeve. You're to say no. Now it's {a}, and you're to say yes. The girl goes to a different church, has an uncle in insurance, and has never cooked anything that {a.his} mother would call food.`],
      `“Is there a rule?” says {a.full}. {a.He} has asked three people and got three rules. There's a girl from the other end of the city, and so is everything about her. {a.He} wants to marry her, and would like to hear it from you before {a.he} hears it from the old men.`,
      [years(1965), `Nobody asks any more. {a.full} knows that, and has come all the same, in a tie. The girl went to college. Her people have a lawn, and have asked {a.him} twice what it is {a.he} does. {a.He} wants your blessing, and also a suggestion.`],
      `Would you come to a wedding where there's no wine? {a.full} wants to know. It's how her people do it. There's a girl, then, and {a.he} had meant to lead up to her. {a.He} asks for your blessing, and says that {a.he} could see about the wine.`,
    ],
    yes: {
      say: `"Marry, with my blessing."`, hint: `A happy {a.man} is a loyal one. The old men will talk.`,
      ends: [
        `A case of wine went to the girl's father, who doesn't drink. {a} says that it was the thought.`,
        [here, `{a} kissed your hand, and then the hand of the man in the next chair, by mistake.`],
        `The old men talked until about Wednesday. Then somebody's truck was robbed, and they had that.`,
        `{a} went straight from the table to tell the girl, and had to come back for {a.his} hat.`,
        `{a} has asked three people to be {a.his} best man, and can't remember which of them said yes.`,
      ],
    },
    no: {
      say: `"Find someone from the neighbourhood."`, hint: `It will be obeyed, or seem to be.`,
      ends: [
        `{a} was told to find a girl from the neighbourhood. {a.He} said yes, and went to see her anyway.`,
        `{a} said that {a.he} understood. {a.He} hasn't mentioned the girl since. {a.He} hasn't mentioned anything since.`,
        [catholic, `Two old women in the parish lit candles over it, for opposite reasons.`],
        `{a} asked what was wrong with the girl. Nobody had anything against the girl. The veal was getting cold.`,
      ],
    },
  },

  widow: {
    titles: [['!last', `A widow at the table`], ['!last', `{b}'s widow`], ['!last', `A black coat`], ['last', `{a} is back`], ['last', `About the envelope`]],
    words: [
      ['!last', `{a.full} sits at the end of the table in black. {a.His} {a.spouse} {b} died in the life, for this family. Nothing has come to {a.him} since the funeral but sympathy, which does not pay the rent.{ofbrood}`],
      ['!last', `The side door, on the Saturday night, so as not to spoil anybody's Sunday. It's {a.full}. {b} has been dead {ofgone}. {a.He} has the rent book with {a.him}. {a.He} opens it at the page, lays it on your table, does up the top button of {a.his} coat, and waits.`],
      ['!last', `There's an empty chair, and {a.full} is looking at it. They gave {a.him} {b}'s hat, {b.his} watch and forty dollars, and that was {ofgone} ago. {a.He} isn't crying. {a.He} asks what a widow gets from this family, as a figure.`],
      ['!last', `The flowers at {b}'s funeral came to more than a year's rent. {a.full} knows, because {a.he} went round and asked the florist. That was {ofgone} ago, and nobody has sent anything since. {a.He} says that {b} was never that fond of flowers.`],
      ['!last', `{a.full} has brought a cake, because you don't come to a table with nothing. It's {ofgone} since {b} was killed. {a.He} says that {b.he} always spoke well of you. {a.He} has been to the club twice to ask, and twice everybody was out. {a.He} could hear them being out.`],
      [['!last', (s) => !!theirs(s)], `The child is {ofkid}, who is {ofkid.age} and has been put in a clean collar. {a.full} says that {b} has been dead {ofgone}, and that there's nothing coming in. {ofkid} has {ofkid.his} father's ears, and looks at everybody round the table in turn. You can see {ofkid.him} learning the names.`],
      ['last:less', `{a.full} has kept the envelopes. {a.He} lays them along the edge of the tablecloth, a year of them, and thanks you for each. All together, {a.he} says, they'd make two good ones. Then {a.he} asks about the good ones.`],
      ['last:less', `“I didn't come to complain,” says {a.full}, and gets out three bills: the landlord's, the doctor's and the grocer's. What you send pays for one of the three. {a.He} would like you to say which.`],
      ['last:no', `Times were hard. That's what {a.full} was told when {a.he} sat here {ofago} ago, and {a.he} has come to ask if they're any better. {a.He} has seen the car outside, and the veal.`],
      ['last:no', `{a.full} scrubs floors at the courthouse now, at night. People there are very kind. One of them asked after {b}, and how it happened, and wrote it down. {a.He} thought you'd like to know, {a.he} says, and asks again about the envelope.`],
    ],
    yes: {
      say: `"{a.He} gets an envelope every month."`, hint: [[hasKids, `Costs $1,500 and more. {a.His} children will remember who fed them.`], `Costs $1,500 and more. {a.He} will remember it, and so will the street.`],
      ends: [
        `An envelope went to {a} that month, and every month after. The neighbourhood noticed.`,
        `The boy who takes it round says that {a.he} never counts it in front of him. {a.He} gives him an orange.`,
        `It goes on the first Friday, with no name on it. {a.His} landlord has started taking his hat off.`,
        `{a} took {b}'s photograph out of the drawer and put it back on the wall.`,
        `{a} sends back a plate every month, washed, with something on it. The kitchen is running out of places to put them.`,
      ],
    },
    less: {
      say: `"Something every month. What there is."`, hint: `$500 or so. {a.He} will know what a full one looks like.`,
      ends: [
        `An envelope went to {a} that month, and it was a thin one. {a.He} counted it in front of the boy who had brought it, and sent him home with a piece of cake.`,
        `{a} held it up to the window, the way you look at an egg.`,
        `{a} said that it was something. {a.He} said it again on the stairs, with nobody there.`,
        `It covers the rent or the butcher. {a} pays them turn about.`,
      ],
    },
    no: {
      say: `"Times are hard for everyone."`, hint: [[hasKids, `{a.His} children will remember that too.`], `{a.He} will remember it, and so will the street.`],
      ends: [
        [(s) => kids(s, 10).length > 0, `Nothing went to {a}. {a.His} {ofgrown}.`],
        `{a} stood up, said thank you for the chair, and pushed it back in. People found something to look at on their plates.`,
        `{a} asked if {a.he} could have {b}'s chair, then, since nobody was using it. Two men carried it down to the street for {a.him}.`,
        `By Wednesday two shops on {a}'s street had stopped saying good morning to the men from the club.`,
      ],
    },
  },

  made: {
    titles: [`A {a.man} who wants the oath`, `Whose turn it is`, `{a} has waited`, `The next name`],
    words: [
      [(s) => served(s) >= 3 && age(s.w, s.p('a')!) < 45, `{a.full} has been earning for years, and {a.he} is tired of being told {a.he} is a good kid. {a.He} asks to be made. {ofshut}`],
      [men('a'), `There's chalk on the sleeve of {a.full}'s new suit. It's dark blue, {a.he} has worn it to your table, and {a.he} isn't saying what it's for. After the soup {a.he} says what it's for. {ofshut}`],
      [(s) => !!sponsor(s), `{ofsponsor.full} does the asking, because that's how it's done. A good earner, never late, keeps {a.his} mouth shut. {a.full} is out in the hall, where {a.he} can hear. {ofsponsor} asks that {a.he} be made. Out in the hall there's a cough. {ofshut}`],
      `Three people went in ahead of {a.full}, and one of them can't park a car. {a.He} has been counting. {a.He} has carried their bags, and their mothers' bags. {a.He} asks you straight out when it's going to be {a.his} turn to be made. {ofshut}`,
      `“I was told to wait,” says {a.full}, “so I waited.” {a.He} has a list with {a.him}, in pencil: what {a.he} brought in, what {a.he} was asked to do, and what {a.he} didn't ask about afterwards. There's nothing under the third. {a.He} says that it's the longest. {ofshut}`,
      [(s) => s.p('a')!.kills >= 1, `{a.full} did something for this family once that isn't talked about, and {a.he} doesn't talk about it now. {a.He} says that {a.he} has been asked for everything you can ask of a person. {a.He} would like to be made, so that it was for something. {ofshut}`],
      [(s) => { const f = P(s.w, s.p('a')!.father); return !!f && f.outfitId === s.n('outfit') && f.id !== s.you.id; }, `The chair by the window was {a.full}'s father's. {a} has one by the kitchen door, and gets hit by it whenever somebody brings a dish. {a.He} asks to be made. {a.He} says that it isn't about the chair. {ofshut}`],
      ['last:no', `Not yet, you told {a.full}, and that was {ofago} ago. {a.He} would like to know if it's yet. {ofshut}`],
      ['last:no', `This is the second time, and {a.full} says so {a.self}, before anybody else can. After the first {a.he} took the long way home. Now {a.he} has {a.his} hat on {a.his} knee and isn't turning it round. {a.He} asks to be made. {ofshut}`],
    ],
    yes: {
      say: `"Next Thursday, then."`, hint: `The oath, the card, the pin.`,
      ends: [
        `{a.full} was made that Thursday, in the back room over the bakery. {a.His} hand shook, and {a.he} held it down with the other one.`,
        `On Thursday there were eleven people in a room with the blinds down, and {a}. {a.He} had the words right. {a.He} had been saying them in the bath.`,
        `{a} burnt {a.his} palm worse than {a.he} needed to, and has been showing it to nobody, all over the neighbourhood.`,
        [(s) => !!mother(s, 'a'), `{a}'s mother wasn't told. She has bought a candle the length of a chair leg.`],
      ],
      short: `It was Thursday before anybody remembered that the books were shut. {a} had bought the wine.`,
    },
    first: {
      if: (s) => !!bar(s) && !!family.tableHooks.mayPromise?.(s.w, s.you, s.p('a')!),
      say: `"When they open, yours is the first name I say."`, hint: `Your word, in front of the table, for three years. The Commission votes on the books every year, and you have a chair there.`,
      ends: [
        `{a} said that was all {a.he} had wanted to hear. {a.He} sat up straighter for the rest of the meal, and so did the man next to {a.him}.`,
        `{a} wrote the date down. {a.He} says that it was only to remember the lunch.`,
        `{a} nodded, and asked who was the second name. Then {a.he} said never mind.`,
      ],
    },
    no: {
      say: [[shut, `"Not while the books are shut."`], [open, `"Not yet."`]],
      hint: [[shut, `{a.He} knew that. {a.He} wanted to see your face when you said it.`], [open, `{a.He} will keep asking. Or {a.he} will stop asking you.`]],
      ends: [
        [open, `“Next year,” {a} was told, the way it is always said.`],
        [open, `{a} went home and hung up {a.his} good clothes, with a sheet over them.`],
        [open, `{a} asked whether it was something {a.he} had done. Nobody answered, so {a.he} has gone home to make a list.`],
        [open, `{a} carried the plates out, as {a.he} always does.`],
        [shut, `The books are closed. Everyone knows the books are closed. {a} asked anyway.`],
        [shut, `{a} said that {a.he} had only wanted {a.his} name said out loud in the room, and now it had been.`],
        [shut, `{a} will be back when they open. {a.He} has asked who decides, and when, and what they drink.`],
      ],
    },
  },

  loan: {
    titles: [[big, `A loan from the stash`], `{amount}, for {a}`, [big, `{a} is short`], [big, `What {a} needs`], [small, `Something out of the box`], [small, `{a} and the box`]],
    words: ([
      ['why:eyes', `{a.full}'s mother needs her eyes done, and there's a man at the good hospital who does eyes. She has been paying the grocer twice. It's {amount}, says {a}, and then she'll be able to see that {a.he} has lost weight.`],
      ['why:doctor', `It takes {a.full} until the coffee to say it. {a.He} needs {amount} for a doctor, and it's for {a.self}. {a.He} has been told to give up cigars, stairs and red wine. {a.He} tells you this with a glass in {a.his} hand.`],
      ['why:baby', `There's a new {b.boy} at {a.full}'s. {b.He} is called {b}, {b.he} has {a}'s chin, and {b.he} has already cost more than anybody said. {a} needs {amount}, for the doctor, and for two rooms that aren't over a bar.`],
      [['why:flat', years(0, 1955)], `{a.full} and {b} have one room and a curtain, and on the other side of the curtain there's a lodger who whistles. {a} needs {amount} for a flat with a door in it. {a.He} says that it's urgent, and nobody asks how.`],
      [['why:flat', years(1955)], `“Over a bowling alley,” says {a.full}. It's where {a.he} and {b} have been living since the wedding. They were told that it shut at ten. {a.He} needs {amount} for somewhere that's over nothing.`],
      ['why:undertaker', `The undertaker has been patient. {a.full} buried {a.his} {oftie} {b} {ofgone} ago, and now there's a boy who comes round with a band on his arm, to be patient in person. It comes to {amount}.`],
      ['why:lawyer', `{b} is inside. {b.He} is {a.full}'s {oftie}, and there's a lawyer who says that {b.he} needn't be. The lawyer wants {amount} before he'll say it to a judge.`],
      ['why:horse', `{a.full} had a horse. {a.He} didn't own it, {a.he} had it on good authority. It's still running. {a.He} owes {amount} to a man who sends people round on Tuesdays.`],
      ['why:game', `What time do you make it? {a.full} has asked you four times. {a.He} would like {amount}, and would like it tonight. {a.He} says that there isn't a game. Nobody had said that there was.`],
      ['why:curtains', `There's a flat on the other side of the city with somebody in it who wants curtains. {a.full} needs {amount}, and needs it not to be mentioned at home.`],
      ['why:tailor', `{a.full} stands up to ask, so that you can see the coat. The tailor has been to the club twice about it. It's {amount}, with the waistcoat. {a.He} shows you the lining.`],
      ['why:slate', `{amount} is what {a.full} has run up behind the bar of a place that {a.he} won't name. The owner keeps it on a slate, and has started reading the slate out at closing time.`],
      ['why:roof', `The roof has come in at {venue}, which {a.full} runs. There are two buckets on the floor, and the customers have started betting on them. {amount} would mend it. {a.He} says that it comes out of your end either way.`],
      ['why:padlock', `Somebody has put a padlock on {venue}, and {a.full}, who runs it, has met the man with the key. He's reasonable. He has a boat that he's paying for. It's {amount}, {a} says, and a box of something at Christmas.`],
      ['why:school', `{b} has got into the good school on the hill. {b.He} is {a.full}'s {b.son}, and nobody in the family has done that before, so nobody knew that you have to pay for it. It's {amount}. {a} passes the letter round the table, and checks it for thumbs when it comes back.`],
      ['why:communion', `A hall, a photographer, and a hundred and ten people who would be hurt not to be asked. {a.full}'s {b.son} {b} is making {b.his} first communion, and it comes to {amount}. The other way, {a} says, is to change parish.`],
      ['why:bell', `They want a bell. {a.full} once wrote home that {a.he} was doing well in America, and now the village has written back. It's {amount}, and {a.his} name goes round the rim.`],
      ['why:rent', `{a.full} is {ofrent} behind with the rent. {a.He} spends {a.his} Fridays calling on people who are {ofrent} behind. {a.He} sees the funny side, {a.he} says, and {a.he} needs {amount}.`],
      ['why:teeth', `A toothache, for a year now, and there's a man who'll take the lot out and put new ones in for {amount}. {a.full} shows you which tooth. Then {a.he} shows you the rest. People put down their forks.`],
      ['why:suit', `Somebody at the club asked {a.full} if {a.he} had come about the drains. {a.He} has thought about it all week, and wants {amount} for a suit and a pair of shoes. {a.He} asks who does yours.`],
      ['why:ice', `{a.full} has seen a machine that makes ice. {a.He} has never seen anything like it. Every bar on the avenue buys from a man with a horse, and with {amount} {a.he} could put the man out of business, and the horse. {a.He} has seen it once, through a window.`],
      ['why:truck', `{a.full} knows about a truck. It's nearly new, the man has to sell by Friday, and with {amount} {a.he} could have it, and by Christmas {a.he} could have two. Everybody at the table has known about a truck.`],
      ['why:phones', `Telephone cards. {a.full} has a line on four boxes of them, for {amount}. You scratch the back, you ring your mother in the old country, and {a.he} says that everybody has a mother. {a.He} puts one by your plate, and it has been scratched.`],
      ['why:website', `It has no shop, no stock and no telephone number, and {a.full} wants {amount} to put into it. It's on the internet. {a.He} explains it twice, and gets further the first time.`],
      ['why:boat', `{a.full} wants {amount} for a half share in a boat. {a.He} can't swim, and gets sick on the ferry. The other half belongs to a dentist, who has seen {a.him} at the rail of the ferry, and says that it'll be different.`],
      [[big, (s) => !s.x.why || s.x.why === 'nothing'], `{a.full} needs {amount}. {a.He} does not say what for, which tells you what for.`],
      ['why:nothing', `“It's for something,” says {a.full}, when you ask what the {amount} is for. {a.He} looks at the ceiling. You've had fuller answers from policemen.`],
      // out of the box, on the step
      ['why:shoes', `{a} wants {amount} out of the box. It's for shoes, and the shoes are for {b}, who is {a.his} {oftie} and has been going to school in {a}'s old ones with paper in the toes.`],
      ['why:mother', `{a}'s mother is short this month. {a} says it to the wall. {amount} would do it, and it would be back by the first.`],
      ['why:inside', `{b} wants cigarettes, and something to read with pictures in it. {b.He} is {a}'s {oftie}, and {b.he}'s inside. {a} wants {amount} for it. {a.He} says that {b} would do the same for any of you.`],
      ['why:picture', `Somebody has combed {a}'s hair. There's a girl, and there's a new picture showing, and she's under the impression that {a.he} has a car. It's {amount}. The car is {a.his} own problem.`],
      [['why:window', 'b'], `A ball went through a shop window, and it was {a}'s. The owner knows whose, and wants {amount} by Saturday, or he'll be round to see {a}'s {oftie}. {a} would sooner have the police.`],
      [['why:window', '!b'], `{amount} by Saturday, says the man whose window it was. It was {a}'s ball. {a} has offered to put one through the shop across the road as well, to make it fair.`],
      ['why:keys', `{a} has met a man who is selling a ring of forty keys for {amount}. He can't say what they open. {a} says that there are two hundred doors on this street, and that one of them is bound to be something.`],
      ['why:photograph', `{amount} is what they ask at the place by the bridge to take a photograph of all of you in a row. {a} wants it done, with hats. Somebody points out what the police do with photographs. {a} says that this would be a better one.`],
      ['why:pigeon', `{a} has a pigeon. It's racing on Sunday against eleven others, and {a} wants {amount} to put on it. Nobody has seen it fly. {a} says that it's saving itself.`],
      ['why:dice', `There's a boy on the school steps who brings his own dice, and {a} has lost {amount} to him. {a.He} wants it out of the box, so as to go and win it back.`],
      ['why:hat', `{a} wants {amount} for a hat. The others want to know what's wrong with {a.his} hat, and it takes up the rest of the evening.`],
      ['why:tooth', `{a} has a tooth. The man by the market takes them out for {amount}. There's another man who'd do it for nothing, but he mends cars.`],
      ['why:coat', `{a} has no coat. {a.He} says that {a.he} isn't cold, and says it through {a.his} teeth. For {amount} there's one to be had out of the pawnshop. {a.He} happens to know that it fits, because it's {a.his}.`],
      ['why:fine', `Ten days, or {amount}. {a} was taken up for shouting at a policeman's horse, and the judge gave {a.him} the choice. {a.He} has asked which of the two the rest of you would miss more.`],
      ['why:accordion', `There's an accordion in the pawnbroker's window for {amount}. {a} can't play it, but {a.he} says that you have to start somewhere. {a.He} would start here, on the step. Two people move up.`],
      ['why:bicycle', `{amount} buys a bicycle. {a} has thought it through: with a bicycle you'd hear of things sooner, and get there, and get back. Somebody asks where you'd keep it, on this street, so that it wasn't stolen.`],
      ['why:dog', `For {amount} there's a dog to be had, to guard the box, and {a} has met it. Somebody asks who's going to feed it. Somebody else asks who's going to guard the dog.`],
    ] as [When, string][]).map(([when, line]) => [when, `${line} {oflast}`] as const),
    yes: {
      say: [[big, `"Take it from the stash. Sign the book."`], [small, `"Take it out of the box."`]],
      hint: [[big, `The family is {a.his} bank. {a.He} owes it, and will pay it back when {a.he} has it.`], [small, `It's everybody's box. {a.He} will owe it, and they'll all know how much.`]],
      ends: [
        [big, `{amount} from the stash, and no talk of interest. Not yet.`],
        [big, `{a} signed the book. It was the first time that most of them had seen {a.his} handwriting.`],
        [big, `{a} counted it, squared the edges, and thanked everybody at the table, including two who had voted against it with their eyebrows.`],
        `{a} said that it would be back by the summer. {a.He} didn't say which.`,
        [big, `It was counted out in tens. {a} put half in one shoe and half in the other, and walked home.`],
        [small, `{a} took it out of the box {a.self}, and showed everybody what was left.`],
        [small, `There's a button in the box now, where the money was. {a} says that it's so that nobody forgets.`],
        [small, `It was counted out on the step. One coin rolled off, and all of you went after it.`],
        [small, `{a} asked if anybody wanted it written down. Nobody had a pencil.`],
      ],
      short: [[big, `They opened the stash, and there wasn't {amount} in it. {a} looked in as well, to be polite.`], [small, `They opened the box, and there wasn't {amount} in it. Everybody looked at everybody.`]],
    },
    // what the stash can't do, he can do himself, or do less of; and what nobody can do this year he can give his word on
    mine: {
      say: [[big, `"Not from the stash. From me."`], [small, `"Leave the box alone. Here."`]], hint: [[(s) => !broke(s), `{amount} out of your own pocket. {a.He} will owe you, and nobody else.`]],
      ends: [
        [[here, big], `You took it out of your own pocket at the table, and did not count it. {a} counted it on the stairs.`],
        [here, `It's between you and {a} now. {a.He} tried to say so, and was told not to.`],
        [big, `{a} brought back the clip that it came in the next day, so that everybody would know.`],
        [big, `It was handed to {a} folded in a napkin. {a.He} nearly wiped {a.his} mouth with it.`],
        [small, `{a} put it away without looking, and didn't come to stand so close after that.`],
        [[here, small], `You gave it to {a} round the corner, so that the others wouldn't start.`],
      ],
    },
    no: {
      say: [[big, `"Go to the shylock like everyone else."`], [small, `"It stays in the box."`]],
      hint: [[big, `The table will laugh. {a.He} will not.`], [small, `{a.He} put some of that in there {a.self}, and will say so.`]],
      ends: [
        [big, `“Go to the shylock like everyone else,” {a} was told, and the table laughed.`],
        [big, `{a} laughed as well, and was the last to stop.`],
        [big, `{a} said that it didn't matter. {a.He} left {a.his} dinner, and {a.he} is somebody who finishes other people's.`],
        [big, `The shylock was very pleased to see {a.him}. He's a man who likes company.`],
        [big, `Somebody passed {a} a dollar, down the table from hand to hand, for a joke. {a.He} put it in {a.his} pocket.`],
        [small, `{a} said that it was {a.his} box as well. Nobody said that it wasn't.`],
        [small, `{a} kicked the step, and then had to sit on it.`],
        [small, `{a} asked what the box was for, then. Somebody said that it was for later.`],
        [small, `{a} asked who had made it your box. It was a question, and people waited for the answer, and then it rained.`],
      ],
    },
  },

  complaint: {
    titles: [`A complaint about a capo`, `{a} has a grievance`, `What {b} takes`],
    words: [
      `{a.full} says {a.his} capo, {b.full}, takes more than {b.his} share and treats {b.his} men like dogs. {b.first} is sitting three chairs down, listening, with a mouthful of bread.`,
      `It's two pages, and {a.full} has written it down so as not to get angry. {b.full} is in every line of it: what {b.he} takes, what {b.he} says in front of people, and the thing about the car. {a} stops to look for {a.his} glasses, and {b}, who is at the same table, finds them for {a.him}.`,
      `{b.full} isn't here today. That's why {a.full} is. {a.He} has looked out of the window twice. {a.He} says that {b}'s crew pays in and gets shouted at, and that {a.he} isn't the only one who says so, only the only one who'll say it here.`,
      `The soup is finished before {a.full} gets to it. {a.His} capo is {b.full}. {a.He} has nothing against {b}. {a.He} would only like to know if it's usual to wash a capo's car, and on a Sunday, and with your own bucket.`,
      `{a.full} asks to be moved. {a.He} won't say why, and then {a.he} does, for ten minutes: {b.full} keeps the good work for {b.his} friends and gives {a} the docks in January.`,
      [(s) => !!family.worstOf(s.w, s.n('a'), s.n('b'), 5), `One thing, says {a.full}, and it's about {a.his} capo. {ofwrong} {a} has eaten at the same table as {b.him} ever since. {a.He} would like it looked at by somebody who isn't {b.full}.`],
    ],
    yes: {
      say: `"{b.first} will do better."`, hint: `The capo will be humiliated in front of {b.his} men.`,
      ends: [
        ['!went:moved', `{b.full} was told to treat {b.his} men better, in front of them. {b} won't forget who asked.`],
        ['!went:moved', `{b} went the colour of the wine, and said that it would be looked into. The bread that {b.he} had been holding was flat.`],
        ['!went:moved', `{b} shook {a}'s hand, since people were watching. {a} has counted {a.his} fingers.`],
        ['went:moved', `{a} is in another crew now. {b} says that {b.he}'s glad, and has said it to everybody {b.he} has met.`],
        ['went:moved', `{a} went to {ofcapo}'s crew on the Monday. {b} sent {a.his} things round in a box, with nothing missing except a lighter.`],
      ],
    },
    no: {
      say: `"A capo is a capo."`, hint: `{a} goes back to a crew that knows {a.he} complained.`,
      ends: [
        `{b.full} was backed, as a capo is. {a} went back to the crew, which is a different crew now.`,
        `{b} put an arm round {a}'s shoulders on the way out. {a} says that it weighed about the same as a side of beef.`,
        `{b} has found {a} something to do on Sundays from now on.`,
      ],
    },
  },

  // ---------------------------------------------------------------- the ones that only the player hears

  retire: {
    titles: [`Home, for good`, `{a} wants to stop`, `There's no rule for it`],
    words: [
      `{a.full} is {a.age} and has come to ask a question that has no rule. {a.He} would like to stop. {a.He} isn't going to talk, and {a.he} isn't leaving town. {a.He} has a bench in mind.`,
      `Last month {a.full} fell asleep at the table, and nobody woke {a.him}. That's what did it, {a.he} says. In the old days somebody would have put a match in {a.his} shoe. {a.He} is {a.age}, and wants to go home, with your leave, and be let alone there.`,
      ['venue', `The stairs at {venue} have got longer, says {a.full}, who runs it and is {a.age}. {a.He} has counted them, and there are the same number. {a.He} would like somebody else to have the stairs. {a.He} would like to stop, all of it, if that's a thing that can be done.`],
      [(s) => s.p('a')?.sex === 'm' && about(s, P(s.w, s.p('a')!.spouse)), `{a.His} wife has written it down for {a.him}, because {a.he} would get it wrong. {a.full} unfolds it. It says that {a.he} is {a.age}, that {a.he} has given enough, and that she'd like what's left. {a.He} doesn't read out the last line. You can see it from where you sit.`],
      `There's a joke about how people retire from this business, and {a.full} tells it {a.self}, to get it over with. Then {a.he} asks. {a.He} is {a.age}, {a.his} hands shake, and {a.he} wants to grow tomatoes against a wall.`,
      ['last:no', `You said that you needed {a.full}, and that was {ofago} ago. {a.He} is {a.age} now. {a.He} would like to know what for.`],
    ],
    yes: {
      say: `"Go home. You have done enough."`, hint: `You lose the {a.man} and whatever {a.he} brings in. {a.He} will speak well of you for as long as {a.he} lasts.`,
      ends: [
        `{a} went round the table and shook every hand. It took a while, because {a.he} knew something about each of them.`,
        `{a} handed over a key, a pistol in a tea towel, and a list of who still owed {a.him} for cards. Then {a.he} went home by the park.`,
        `Every morning at ten {a} is on the same bench. People stop to say hello, and {a.he} doesn't get up.`,
        `{a} asked if {a.he} could still come on Sundays. {a.He} comes, and leaves before the business.`,
      ],
    },
    less: {
      if: 'venue',
      say: `"Give up {ofplace}. Keep your chair."`, hint: `{a.He} stays, and does less. Somebody else gets the place.`,
      ends: [
        `{a} gave up the keys and kept {a.his} chair. {a.He} tells the young ones how it was, and some of it is how it was.`,
        `{a} has nothing to do now but sit there and be asked things. {a.He} says that it's harder than the docks.`,
        `Somebody younger does the stairs. {a} does the soup.`,
      ],
    },
    no: {
      say: `"Not yet. I need you."`, hint: `{a.He} stays, and will remember asking.`,
      ends: [
        `{a} put {a.his} hat back on. {a.He} said that it had only been {a.his} knees talking.`,
        `{a} is still at it. {a.He} has stopped buying calendars.`,
        `“Another year,” {a} told them at home. It was what {a.he} had told them last year.`,
        `{a} asked if {a.he} could at least have the chair with the arms.`,
      ],
    },
  },

  boy: {
    titles: [`{a}'s {oftie}`, `Something for {b}`, `A place for {b}`],
    words: [
      [big, `Out in the hall somebody has been asked to move twice. It's {b}, {a.full}'s {oftie}, and {b.he} is {b.age}. {a} says that {b.he}'s quick, and can drive, and doesn't talk. It's true that nobody can hear {b.him}.`],
      `{a.full} says that {a.his} {oftie} {b} is going to end up doing it for somebody. {b.He}'s {b.age}, and has been seen with a crowd from another street. {a} would sooner that it was you.`,
      [big, `{b} passed the bread. That's what {b.he} was brought to do. {b.He} is {a.full}'s {oftie}, {b.age}, with a clean collar and a new haircut. After the fruit {b.he} is sent out to look at the yard, and {a} asks if there's anything for {b.him}.`],
      [big, `{a.full} never asks for anything, and says so first. Then it's about {a.his} {oftie} {b}, who is {b.age} and has been put out of two jobs for answering back. {a} would like {b.him} to be somewhere that it would be seen to.`],
      `Somebody stole the priest's bicycle and brought it back with a new bell. It was {b}, who is {a.full}'s {oftie}, and {b.age}. {a} tells the story well. Then {a.he} asks if you could use anybody.`,
      [[big, (s) => { const m = mother(s, 'b'); return !!m && m.outfitId === null; }], `It could be a job in an office. That's what {b}'s mother thinks that it's about. {b} is {a.full}'s {oftie}, and is {b.age}. {a} would like you to find something for {b.him}. There's a desk at the club, says {a}, if anybody asks.`],
      [small, `For a week {b} has been standing across the street with {b.his} hands in {b.his} pockets, the way you all do it. {b.He} is {a}'s {oftie}, and {b.age}. {a} says that you may as well have {b.him} over here, where {a.he} can see {b.him}.`],
      [small, `{b} can whistle with four fingers and isn't afraid of dogs. {b.He}'s {b.age}, {b.he}'s {a}'s {oftie}, and {a} wants to bring {b.him}. {a.He} has thought about it, and can't come up with a third thing.`],
      ['last:no', `There was nothing going {ofago} ago, when {a.full} asked you for something for one of {a.his} own. {a.He} is asking again. This time it's {a.his} {oftie} {b}, who is {b.age}, and who has been told to stand up straight.`],
    ],
    yes: {
      say: [[big, `"Send {b.him} round on Monday."`], [small, `"All right. {b.He} can sit here."`]],
      hint: [[small, `One more on the step, beside {a}, who will owe you.`], [(s) => { const m = mother(s, 'b'); return !!m && m.outfitId === null; }, `{b.He} starts at the bottom, beside {a}, who will owe you. Nobody has asked {b.his} mother.`], `{b.He} starts at the bottom, beside {a}, who will owe you.`],
      ends: [
        [big, `{b} was given a list of coffees on {b.his} first day and got all but one of them right.`],
        [[big, (s) => { const m = mother(s, 'b'); return !!m && m.outfitId === null; }], `{b} was told to be at the club at eight. {b.He} was there at six, and so was {b.his} mother, across the street.`],
        [here, `{a} shook your hand with both of {a.his}. {b} shook it too, and squeezed, because somebody had told {b.him} to.`],
        [big, `Nobody has told {b} what {b.he}'s there for. {b.He} sweeps, and listens.`],
        [small, `{b} sat down on the step and was told that it was somebody's place. {b.He} tried four before {b.he} found one that wasn't.`],
        [small, `{b} was sent for cigarettes, and came back with the right ones and the change. {a} looked round at everybody.`],
      ],
    },
    mine: {
      if: [big, (s) => [s.p('b')?.father, s.p('b')?.mother].includes(s.n('a'))],
      say: `"Not this. A school. I'll pay."`, hint: [[(s) => !broke(s), `{amount} out of your own pocket. {b} is kept out of it for good, and may not thank you.`]],
      ends: [
        `{b} went off to learn book-keeping. {b.He} sends {b.his} marks, and there's one in there that wants asking about.`,
        `{a} said that it was very good of you, and looked at {b}, and {b} looked at the door.`,
        `There's a satchel, a list of things that need a name sewn in them, and a bill on the first of the month.`,
      ],
    },
    no: {
      say: `"There is nothing for {b.him} here."`, hint: `{a} will remember asking. {b} will remember the answer.`,
      ends: [
        `{a} said that {a.he} had only thought {a.he}'d ask. {b} was told on the way home, and didn't say anything until the bridge.`,
        `A week later {b} had found something else to do. {a} doesn't say what.`,
        `{b} still walks past most days. {b.He} has started doing it slowly.`,
        `{a} asked what {a.he} should tell {b.him}. Somebody said that there was always the army, and laughed, and {a} wrote it down.`,
      ],
    },
  },

  apart: {
    titles: [`Two ends of the table`, `{a} and {b}`, `Not in the same car`],
    words: [
      `{a.full} won't get in a car with {b.full}. {ofwrong} They're in the same crew, and the crew has one car. {a.He} would like to be put with somebody else, and has brought it to you because {a.his} capo laughed.`,
      `The two chairs that are furthest apart have {a.full} in one and {b.full} in the other. It's been like that for a month. {ofwrong} Now {a} wants it done properly: another crew, another corner, another day for the barber's.`,
      `“Ask the other one,” says {a.full}. “Ask the other one,” says {b.full}. It's the most they've said to each other in weeks. {ofwrong} {a} wants to be moved to another crew, and wants it to have been {a.his} idea.`,
      `A night's work last week, and neither {a.full} nor {b.full} said a word from beginning to end. The others thought that it was professional. {ofwrong} {a} asks if there's room for {a.him} in another crew.`,
      `You had {b.full}'s side of it on Friday, at the barber's. Today it's {a.full}'s, and there's a good deal more of it. {ofwrong} What it comes to is that they can't work together, and one of them wants to go.`,
    ],
    yes: {
      say: `"You go to {ofother} on Monday."`, hint: `{ofcapo} loses a {a.man}, and will remember who said so.`,
      ends: [
        `{a} goes to {ofcapo}'s crew. {b} has put {b.his} feet up on the empty chair.`,
        `{a} moved on the Monday. {a.His} old capo said good riddance, and then wanted to know who'd drive.`,
        `{ofcapo} has one more to feed now, and somebody else has one less, and they have both been round about it.`,
      ],
    },
    less: {
      say: `"Shake hands. Here, where I can see it."`, hint: `What is between them gets smaller. It does not go.`,
      ends: [
        [here, `They shook hands, because you were looking. It lasted about as long as a sneeze.`],
        `{b} put out a hand, and {a} turned it over, to see what was in it. Then they shook.`,
        `They had a glass together, and the table clapped. They sit next to each other now, like two people waiting for a dentist.`,
      ],
    },
    no: {
      say: `"Grow up, the pair of you."`, hint: `They stay where they are. {a} will take it badly.`,
      ends: [
        `They were told to grow up. {a} is {a.age}.`,
        `{a} and {b} are still in the same car. One of them sits in the back.`,
        `{a} said that it was understood. {b} said that it was {a} who didn't understand. It went on out to the street.`,
      ],
    },
  },

  ease: {
    titles: [`What {ofplace} pays`, `A word about Fridays`, `The {venue.kind} on {venue.street}`],
    words: [
      [big, `{a.full} keeps {venue}, and has shut it for an hour to come and see you. {a.He} has done that for two funerals. {a.He} has the book with {a.him}. Most months it comes out even, and then somebody comes round from the club, and it doesn't.`],
      [[big, (s) => place(s)?.kind === 'bakery'], `Flour up to the elbows, and {a.full} won't sit down, because of your chairs. {a.He} says that the loaf is as small as {a.he} dares to make it. {a.He} asks if the envelope from {venue} could get smaller as well.`],
      [big, `What good men they are who come round on Fridays, says {a.full}, who keeps {venue}, and how polite. One of them helped with the shutter. {a.He} asks whether they could be polite for a little less.`],
      [(s) => place(s)?.pace === 'squeeze', `Since the price went up at {venue}, {a.full} has let the boy go, and then the girl. Today {a.he} has come with the keys. {a.He} doesn't give them to you. {a.He} lets you see that they've come.`],
      [big, `First there's a cake. After the cake there's a letter. After the letter {a.full} comes in {a.self}. It's about {venue}{ofstreet} and what it pays, and {a.he} has practised it, and gets as far as “with respect”.`],
      `The price on the wall at {venue} has been crossed out and written in again, twice, going up. {a.full} stands under it and asks if what {a.he} gives you every week could go the other way.`,
      [small, `{a.full} comes out of {venue} wiping {a.his} hands, and stops at your step. {a.He} doesn't mind paying, {a.he} says. {a.He} pays the landlord, the city and the priest, and all of them are taller. {a.He} wonders if it could be less.`],
      ['last:no', `Everybody pays. {a.full} was told that {ofago} ago, when {a.he} came about {venue}. {a.He} has come to say that the shoe shop next door doesn't, because it has closed.`],
    ],
    yes: {
      say: `"They will go easy on you."`, hint: `{ofplace} pays about three quarters of what it did, and draws less heat. The street will hear about it.`,
      ends: [
        `Whoever goes round on Fridays gave {a} some of it back, and neither of them knew where to look.`,
        `{a} didn't believe it until the second Friday. After that there was something in a paper bag for whoever came.`,
        `{a} cried, in a businesslike way, and went back to open up.`,
        `By Monday the whole street knew. Four of them have bought new hats to come and ask in.`,
      ],
    },
    no: {
      say: `"Everybody on the street pays."`, hint: `The same money every month. The street will hear about that too.`,
      ends: [
        [big, `{a} said that {a.he} quite understood, and thanked everybody twice, and walked into the coat stand.`],
        `{a} paid on Friday, in small coins. It took the two of them twenty minutes.`,
        `Things at {ofplace} cost a little more now. If anybody asks why, {a} looks at the door.`,
        `{a} went home. The light over {ofplace} was on till three.`,
      ],
    },
  },

  sorry: {
    titles: [`An apology`, `{a} has something to say`, [big, `{a} stands up`]],
    words: [
      [big, `When everybody else is sitting down {a.full} stands up, and wants the table to hear it.{ofsore} {a.He} says that {a.he} was wrong. It's a short speech. {a.He} has left out the part where {a.he} explains.`],
      [big, `It was a ham on Thursday and a bottle on Saturday, and now it's {a.full} {a.self}.{ofsore} {a.He} is sorry. {a.He} would have come sooner, {a.he} says, only {a.he} wanted to see if the ham came back.`],
      [catholic, `You find {a.full} on the church steps, turning {a.his} hat round.{ofsore} The priest told {a.him} that it was you {a.he} ought to be telling. {a.He} says so, and says that {a.he} would sooner have had the rosary.`],
      `“I was drunk,” says {a.full}. Then {a.he} says that {a.he} wasn't.{ofsore} {a.He} has been meaning to come. Twice {a.he} has got as far as your door, and once as far as the bell.`,
      [[big, (s) => age(s.w, s.p('a')!) >= 45], `The talk stops, because {a.full} has come over to your end and gone down on one knee. It isn't done any more, and {a.he} will need help to get up.{ofsore} {a.He} asks you to forget it.`],
      [small, `Since Monday {a} has been sitting one step lower than usual.{ofsore} Today {a.he} says that {a.he}'s sorry. {a.He} says it to your shoes.`],
      [small, `{a} has brought you {a.his} knife, which is the best thing {a.he} owns.{ofsore} {a.He} says that {a.he} was wrong, and that you needn't keep it if you don't want to, and watches your hands.`],
    ],
    yes: {
      say: `"It's forgotten. Sit down."`, hint: `You will hold about half as much against {a.him}. {a.He} will remember that you let {a.him} say it.`,
      ends: [
        [big, `{a} sat down again, and somebody filled {a.his} glass. {a.He} drank it like medicine.`],
        [here, `It's forgotten, as far as the back of the drawer, where the others are.`],
        [here, `{a} went to kiss your cheek and got you on the ear.`],
        [big, `{a} asked if {a.he} should say it again, louder, for the ones at the end. {a.He} was told no.`],
        [small, `{a} moved up a step. Nobody said anything, and somebody passed {a.him} the cigarette.`],
      ],
    },
    no: {
      say: `"I'm not ready to hear it."`, hint: `{a.He} will have been refused in front of people, and won't forget the people.`,
      ends: [
        [big, `{a}'s hand stayed out over the tablecloth for a while with nothing in it.`],
        [big, `Nobody moved up to make room. {a} ate standing, by the door, and left by it.`],
        `{a} said that {a.he} would ask again. {a.He} was told that {a.he} could ask.`,
        [big, `{a} went back to {a.his} chair and found that somebody had turned it round.`],
        [small, `{a} went and stood across the street, and didn't go home until the rest of you did.`],
      ],
    },
  },

  out: {
    titles: [`{b}'s {a.father}`, `A {a.father} at the door`, `About {b}`],
    words: [
      `{a.full} has come without telling {b}. {b.He} is {a.his} {b.son}, {b.he}'s {b.age}, and {a.he} knows what {b.he} does for you. {a.He} found it in the flour tin, wrapped in a sock. {a.He} would like {b.him} back.`,
      [big, `The suit over {a.full}'s arm is the one that {b} was bought when {b.he} came to work for you. It's been pressed. {a} says that {b.he} can be buried in {b.his} old one, if it comes to that, and asks you to let {a.his} {b.son} go before it does.`],
      [big, `In the next room {b} is laughing with the others. You can both hear {b.him}. {a.full} says that {b.he} used to laugh like that about the pigeons. {a.He} asks you to send {a.his} {b.son} home, and to make {b.him} think that it was your idea.`],
      `First to the priest, who said to pray, and then to the police, who said to ask you. {a.full} has been to both. {b} is {a.his} {b.son}. {a.He} wants {b.him} out of it while {b.he} still has all {b.his} fingers.`,
      `“How much?” says {a.full}. {a.He} has put a bank book down in front of you, and thinks that {b} can be bought out, the way you buy a {b.boy} out of the army. {b.He} is {a.his} {b.son}, {b.he}'s {b.age}, and there are a hundred and eighty dollars.`,
      [small, `The rest of them see {a.full} coming, and go home. {a.He} has walked the length of the street in {a.his} slippers. {b} isn't to sit on this step any more, {a.he} says, or run about for you, or touch the box. Then {a.he} stops shouting, and asks.`],
      ['a mother living', `{a.full} knows your mother. That's how {a.he} starts. {a.He} won't say anything to her, if {b} is home by eight and out of all this for good. {b.He} is {a.his} {b.son}, and {b.he}'s {b.age}.`],
    ],
    yes: {
      say: `"Take {b.him} home."`, hint: `You lose {b}. {a} will never forget it. {b} may not thank you.`,
      ends: [
        `{b} was told on the Monday that there was nothing more for {b.him}. {b.He} took it for an insult, and it was meant to look like one.`,
        `{a} asked if there was something to sign.`,
        [big, `{b} has a job with a pencil behind the ear now, and looks the other way when the men from the club go by.`],
        [small, `{b} has a job with an apron now. {b.He} crosses over when {b.he} sees the step.`],
        [catholic, `{a} sent a Mass card with your name in it. It was kindly meant, as far as anybody can tell.`],
      ],
    },
    no: {
      say: `"{b.He} is old enough to choose."`, hint: `{b} stays. {a} will tell the street what you said.`,
      ends: [
        `{a} did up {a.his} coat. {a.He} said that {a.he} would know where to find you. It was about the funeral, {a.he} said.`,
        `{b} heard about it by supper, and has stopped going home for it.`,
        [catholic, `{a} lit a candle on the way home. The sexton says that it wasn't for {b}.`],
        `{a} asked to see {b}, then, for five minutes. {a.He} did up {b.his} top button in front of everybody, and left.`,
      ],
    },
  },
};

// ---------------------------------------------------------------- the letter

const KINDS = Object.keys(ASKS) as PetitionKind[];
type Key = 'yes' | 'mine' | 'less' | 'first' | 'no';
const asked = (s: Stage): Ask | undefined => ASKS[String(s.x.kind) as PetitionKind];
/** What each of them says there, each line held to its own kind (and to whatever it asks for itself). */
const every = (of: (ask: Ask) => Say | undefined, ...also: When[]): Line[] => KINDS.flatMap((k) => { const say = of(ASKS[k]); return say === undefined ? [] : linesOf(say).map((l): Line => (typeof l === 'string' ? [[`kind:${k}`, ...also], l] : [[`kind:${k}`, ...also, l[0]], l[1]])); });
const rule = (key: Key) => (s: Stage) => { const o = outfit(s); s.x.went = o ? family.ruleYours(s.c, o, s.you, petition_(s), key) : ''; };
const answer = (key: Key): Answer => ({
  say: every((a) => a[key]?.say), hint: every((a) => a[key]?.hint), ...(key === 'yes' || key === 'no' ? {} : { if: (s: Stage) => { const way = asked(s)?.[key]; return !!way && s.holds(way.if); } }),
  does: [rule(key)], ends: [...every((a) => a[key]?.ends, '!went:short'), ...every((a) => a[key]?.short, 'went:short')],
});

/** It may have been settled while it waited, or while he thought about it. Then there's nothing to rule on. */
function moot(s: Stage): string | undefined {
  const { w } = s, o = outfit(s), a = s.p('a'), b = s.p('b'), v = place(s), kind = String(s.x.kind) as PetitionKind, ours = (p: Person | undefined) => isAlive(p) && p.outfitId === o?.id;
  if (!o || !isAlive(a)) return undefined;
  if (!['widow', 'ease', 'out'].includes(kind) && !ours(a)) return `{a} isn't one of yours any more, and has taken the question away with {a.him}.`;
  if (b && !isAlive(b) && kind !== 'widow' && kind !== 'loan') return kind === 'sanction' ? `{b.full} is dead. {a} says that {a.he} was at the pictures.` : `{b.full} is dead, and nobody has asked about it since.`;
  switch (kind) {
    case 'dispute': return v?.owner !== o.id ? `There's nothing left to rule on. {venue} isn't yours any more.` : v.manager === a.id || !ours(b) ? `It has been settled without you. {a} has the place already.` : undefined;
    case 'marry_out': return isAlive(P(w, a.spouse)) ? `{a} is married. {a.He} didn't wait to be told.` : undefined;
    case 'made': return a.traits.includes('made') || a.rank !== 'associate' ? `{a} has been made already, and is being polite about it.` : undefined;
    case 'complaint': return a.capo !== b?.id ? `{b} isn't {a}'s capo any more. {a} has nothing further to say, and says it for ten minutes.` : undefined;
    case 'boy': return b!.outfitId !== null || b!.legit ? `{b} has found something else in the meantime.` : undefined;
    case 'apart': return !ours(b) || a.capo !== b!.capo ? `They're in different crews already. Each of them says that {a.he} asked for it.` : !family.elsewhere(w, o, a) ? `There's only the one crew left, so it will have to be that one.` : undefined;
    case 'ease': return v?.owner !== o.id || v.proprietor !== a.id ? `{venue} isn't yours to go easy on any more.` : undefined;
    case 'out': return !ours(b) ? `{b} isn't with you any more. {a} has been told.` : undefined;
    default: return undefined;
  }
}
/** Thirteen letters under one name: each kind keeps its own memory of what it has said, and one that has been settled isn't told. */
class Petitions extends Desk {
  protected known(s: Stage) { return `${this.id}:${s.x.kind}`; }
  still(...[c, x]: Parameters<Desk['still']>) { return super.still(c, x) && !moot(this.stage(c, x)); }
}
const HEARD_EVERYWHERE: PetitionKind[] = ['dispute', 'sanction', 'marry_out', 'widow', 'made', 'loan', 'complaint'];
const ruling = (s: Stage) => { const o = outfit(s); return o && family.aiRuling(s.w, o, s.you, petition_(s)) ? 'yes' : 'no'; };
const petition = new Petitions('petition', usual('A PETITION', 'table', {
  waits: 21, domain: 'table',
  cast: {
    outfit: new NotePart(() => -1), kind: new NotePart(() => 'other'), a: new Somebody(), b: new Named(true), venue: new NamedPlace(), amount: new SumPart(() => 0),
    /** What a loan is for, how it went the last time that he asked, and what came of the ruling when it wasn't what was said. */
    why: new NotePart(() => '', true), last: new NotePart(() => '', true), went: new NotePart(() => '', true),
  },
  gone: `Whoever asked is not here to be answered.`,
  settled: (s) => { const said = moot(s); return said === undefined ? undefined : { said: speak(s, said) }; },
  title: every((a) => a.titles), words: every((a) => a.words),
  answers: { yes: answer('yes'), mine: answer('mine'), less: answer('less'), first: answer('first'), no: answer('no') },
  auto: (s) => (HEARD_EVERYWHERE.includes(String(s.x.kind) as PetitionKind) ? 'yes' : ruling(s)), choice: ruling,
}), {
  yes: (s) => { const why = bar(s); return why ? { req: s.holds(small) ? why.replace('the stash', 'the box') : why, off: true } : undefined; },
  mine: (s) => (broke(s) ? { req: 'You have not got it either.', off: true } : undefined),
});

// ---------------------------------------------------------------- something to run

addWords({
  ofracket: (s) => { const v = place(s); return v?.racket ? `, where ${RACKETS[v.racket].label} runs` : ''; },
  /** What whoever minds a place keeps of it: ten cents, and more for the men at the top of the table. */
  ofshare: (s) => `${inWords(Math.round(family.shareOf(s.w, s.you) * 100))} cents of every dollar`,
});
const racketGiven = letter('racket_given', 'THE STREET', 'street', {
  domain: 'notices',
  cast: { venue: new NamedPlace(), capo: new Somebody(true) },
  title: [`Something to run`, ['venue', `The keys to {venue}`], ['capo', `{capo} has something for you`]],
  words: held('venue',
    `[capo? {capo.full}|Somebody upstairs] gives you {venue}{ofstreet}{ofracket}. {Ofshare} is yours. The rest goes up the stairs, and everybody upstairs will be counting.`,
    ['capo', `There's a ring with three keys on it next to your coffee, and {capo.full} already has {capo.his} coat on. It's {venue}{ofstreet}{ofracket}. {Ofshare} is yours, {capo.he} says. {capo.He} doesn't say what the third key is for.`],
    ['capo', `“Can you count?” says {capo.full}. You say that you can. “With somebody watching?” It's {venue}{ofstreet}{ofracket}, and from today it's yours to look after. You keep {ofshare}.`],
    ['capo', `This is the back door, says {capo.full}, and this is the man who mends the back door. You're being shown round {venue}{ofstreet}{ofracket}, and it's yours to run. You keep {ofshare}. {capo.He} would like the rest on Fridays, before {capo.he} eats.`],
    `Whoever had {venue} before you has left half a sandwich, and a calendar with the Fridays ringed. It's yours to run now{ofracket}. You keep {ofshare}. The sandwich is cheese.`,
  ),
  answers: {
    thank: {
      say: `[capo? "Thank {capo.him}, and mean it."|"Thank them, and mean it."]`, hint: [['a capo over him', `A bond with your capo.`], ['!a capo over him', `A bond with the one who gave it.`]], does: [new Esteem('capo', 'kicked_up', 5)],
      ends: [
        ['capo', `{capo} waved it away, and by supper had told two people what you'd said.`],
        ['capo', `{capo} said that you could thank {capo.him} on the first Friday.`],
        ['capo', `{capo} shook your hand and held on to it. “Every Friday,” {capo.he} said.`],
        ['!capo', `Word came down the stairs that you were welcome.`],
      ],
    },
    count: {
      say: `"What did it take last year? Exactly?"`, hint: `Cunning. You will know if the last man skimmed.`,
      ends: [
        `The numbers did not add up. Someone has been eating before the family.`,
        `Nobody had ever asked. Somebody went to find the book, and was gone for some time.`,
        `You were given a figure. Then you wrote it down, and were given another one.`,
        `It took as much in the week that it was shut for a funeral as it did in the week before Christmas. Somebody ought to have looked at that.`,
      ],
    },
  },
  auto: 'thank',
}, { count: () => ({ req: 'Cunning 8' }) });

export const PETITION_CARDS = [petition, racketGiven];
