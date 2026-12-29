// The men under and beside him: who wants to be spoken for, who is watching, who is fighting, and the old one with a story.
import { addSecret, reconcile } from '../../acts';
import { NotePart, ReasonPart } from '../../directors/parts';
import { drink } from '../../flavor';
import { inLife, made } from '../../scenekit';
import { age } from '../../world';
import { EVENT, Plea, Quarrel } from '../formula';
import { Mates } from '../people';
import { Bond, Dread, Esteem, Heat, Owes, Slight, Standing, Wound } from '../results';
import { scenes } from '../scene';
import { Mentored } from './kit';

const scene = scenes({ stamp: 'THE TABLE', art: 'table' });

// ---------------------------------------------------------------- vouching

const vouch = scene('vouch', {
  mood: 'tense', size: 0.5,
  formula: new Plea('boy'),
  stamp: 'A REQUEST', art: 'table', every: 36, weight: (s) => (made(s.you) ? 1.8 : 0),
  cast: {
    boy: new Mates({ age: [19, 35], also: (q) => q.rank === 'associate' }),
    bad: new NotePart(({ rng }) => (rng.chance(0.25) ? 1 : 0)),
    around: new NotePart(({ w }, x) => Math.max(2, Math.floor((w.day - (w.people[Number(x.boy)].born + 18 * 365)) / 365 / 3))),
  },
  title: `{boy} wants you to vouch`,
  words: `{boy.name} has been around {around} years: reliable, quiet, never asks questions, shows up early and eats whatever's put in front of {boy.him}. When the books open, a {boy.man} needs somebody made to stand up and say: I know {boy.him}, I answer for {boy.him}. {boy} has asked you. It's an honour. It's also a debt. If {boy.he} ever goes bad, it goes on your account, and your account is you.`,
  answers: {
    yes: {
      is: 'help', say: `"I'll stand up for you. Don't make me sorry."`, hint: '{boy.He} will be yours, in a way. So will {boy.his} mistakes.',
      does: [new Bond('boy', 'vouched', 20), new Owes('boy', 'vouched', 12), new Standing(1)],
      goes: [
        { when: 'bad:1', does: [(s) => { addSecret(s.w, s.p('boy')!, { kind: 'informant', severity: 3 }); }, new Heat(4)], ends: `You told the capo you'd answer for {boy}. {boy} shook your hand in both of {boy.his}, grinning like a puppy. What you don't know, and won't for some time, is that {boy.he}'s been meeting a man in a parked car on the far side of the river every second Thursday since the spring, and the man brings doughnuts.` },
        { ends: `You told the capo you'd answer for {boy}. When the books open, {boy.his} name will be on the list with yours beside it. {boy.He} shook your hand in both of {boy.his}, and {boy.he} hasn't stopped trying to deserve it. {boy.He} shines your car. You never asked {boy.him} to shine your car.` },
      ],
    },
    look: {
      is: 'half', say: `"Let me watch you a while longer, kid."`, hint: 'Prudent. {boy.He} will hear it as a no.',
      does: [new Slight('boy', 'kept_waiting', 8)],
      ends: `{boy} said {boy.he} understood, and went back to work, and worked harder, and that's what a {boy.man} does when {boy.he}'s been told no and means to make it expensive. In a year you'll know more about {boy.him}. So will {boy.he} about you.`,
    },
    no: {
      is: 'refuse', say: `"Ask somebody else. I got my own troubles."`, hint: '{boy.He} will.',
      does: [new Slight('boy', 'kept_waiting', 14)],
      ends: `{boy} asked somebody else, from the other side of the outfit, who said yes before the question was done. {boy} will be grateful for that the rest of {boy.his} life. {boy.He} remembers who said no, too, and what you were wearing.`,
    },
  },
});

// ---------------------------------------------------------------- the apprentice

const apprentice = scene('apprentice', {
  mood: 'warm', size: 0.25,
  formula: new Plea('boy'),
  stamp: 'THE YOUNG ONES', art: 'street', every: 48, weight: (s) => (made(s.you) && age(s.w, s.you) >= 35 ? 1.4 : 0),
  cast: { boy: new Mates({ age: [16, 24], also: (q) => q.rank === 'associate' && q.mentor === undefined }) },
  title: `{boy} watches you`,
  words: `{boy.name} is {boy.age} and has started turning up wherever you are: the club, the barber's, the corner where you buy the paper. {boy.He} doesn't say much. {boy.He} watches how you talk to people, and how you don't talk to people, and copies it, badly. {boy.He}'s started parting {boy.his} hair like yours. Yesterday {boy.he} asked if {boy.he} could carry your coat. {boy.He} meant something else.`,
  answers: {
    take: {
      is: 'help', say: `"All right, kid. Stay close, keep quiet, keep your eyes open."`, hint: 'You take {boy.him} under your wing. You will be responsible for what {boy.he} becomes.',
      does: [new Mentored('boy', 'mentored', 22)],
      ends: `{boy} goes where you go now. {boy.He}'s stopped copying the way you talk and started copying the way you think, which is harder to see and more useful. The other men call {boy.him} your shadow. {boy.He} takes it as a compliment. {boy.He}'s wearing your hat, or one just like it.`,
    },
    no: {
      is: 'refuse', say: `"Go find your own way. That's how I learned, and look at me."`, hint: 'True, and lonely.',
      does: [new Slight('boy', 'turned_away', 6)],
      ends: `{boy} found somebody else to follow, a soldier with a loud laugh and no patience and a cousin in the Teamsters. You see {boy.him} sometimes, laughing the same laugh, a half-beat late.`,
    },
  },
});

// ---------------------------------------------------------------- a quarrel in the crew

const junior = (q: { rank: string }) => q.rank === 'soldier' || q.rank === 'associate';
const fight = (what: string) => `{a.name} and {b.name} came to blows at the club on Saturday and had to be pulled apart by four men and a waiter. ${what} Each of them has come to you separately to explain why the other one is a liar and a pig. Each of them is waiting, hat on.`;

const crewQuarrel = scene('crew_quarrel', {
  mood: 'light', size: 0.25,
  formula: new Quarrel('a', 'b'),
  stamp: 'A JUDGMENT', art: 'bar', every: 30, weight: (s) => (['capo', 'underboss', 'boss'].includes(s.you.rank) ? 2 : made(s.you) ? 0.8 : 0),
  cast: { a: new Mates({ also: junior }), b: new Mates({ also: (q, _c, x) => junior(q) && q.id !== Number(x.a) }), over: new ReasonPart(['money', 'woman', 'insult', 'corner']) },
  title: `{a} and {b}`,
  words: [
    ['over:money', fight(`{a} says {b} owes {a.him} for a load of cigarettes from the spring. {b} says the load was short, three cartons short, and {b.he} paid for what came, and {b.he}'s got the receipt, and the receipt's in {b.his} mother's house.`)],
    ['over:woman', fight(`It's about a woman. It's always about a woman, except when it's about money, and this time it's both, and she's married to neither of them.`)],
    ['over:insult', fight(`{b} said something about {a}'s mother at a card game, as a joke. {a} didn't take it as a joke. There were chairs. A chair is in the street.`)],
    ['over:corner', fight(`They both want the same corner for the same game on the same nights, and neither will move a table, and neither will deal to the other.`)],
  ],
  answers: {
    a: {
      is: 'for_a', say: `"{a} is right. End of story."`, hint: 'One of them satisfied, one not.',
      does: [new Owes('a', 'ruled_for', 10), new Slight('b', 'ruled_against', 10)],
      ends: `{a} thanked you, and bought a round. {b} said, "If that's how it is," and went home, and for a month did exactly what {b.he} was told and not one thing more. You can feel it from across a room.`,
    },
    b: {
      is: 'for_b', say: `"{b} is right. End of story."`, hint: 'One of them satisfied, one not.',
      does: [new Owes('b', 'ruled_for', 10), new Slight('a', 'ruled_against', 10)],
      ends: `{b} thanked you, and bought a round. {a} said, "If that's how it is," and went home, and for a month did exactly what {a.he} was told and not one thing more. You can feel it from across a room.`,
    },
    both: {
      say: `"You two shake hands at the bar tonight, in front of everybody. Or you both answer to me, and I'm not in a good mood."`, hint: 'Neither satisfied. Both obedient, probably.',
      goes: [
        { is: 'settle', odds: (s) => 0.65 + s.you.standing / 200, does: [(s) => reconcile(s.c, s.p('a')!, s.p('b')!, 'at the bar, in front of everybody'), new Esteem('a', 'listened', 4), new Esteem('b', 'listened', 4)], ends: `They shook hands at the bar in front of everybody, both looking at you. Then, because they're both idiots, they got drunk together and sang "Danny Boy," badly, with their arms around each other. It's finished.` },
        { is: 'leave', does: [new Wound('a', 'insulted', 10, 'b'), new Wound('b', 'insulted', 10, 'a')], ends: `They shook hands at the bar, because you were watching. On the way out {a} said something under {a.his} breath, and {b} heard it. It's not finished. It's just gone somewhere you can't see it, like a rat under a floor.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the old soldier

const death = `The old {old.man} died in the spring. At the funeral you were the only one who knew all of it, and then you decided you didn't, and you watched them lower the box, and ate two plates of the baked ziti after, and felt lighter than you had in years.`;
const visit = `{old.name} is {old.age} and dying, slowly and with a lot of complaint, in a room above a bakery that makes the stairs smell of anisette. You've been visiting Thursdays with {tipple} and the racing pages. This Thursday {old.he} grabbed your wrist and told you a story from before you were born, about a night on the river`;
const promise = `{old.He} made you promise not to tell anybody till {old.he} was dead. {old.He} didn't say a word about after.`;
const kept = new Bond('old', 'kept_in_touch', 12);

const oldSoldier = scene('old_soldier', {
  mood: 'tense', size: 0.55,
  formula: EVENT,
  stamp: 'THE OLD DAYS', art: 'table', every: 60, weight: (s) => (inLife(s.you) ? 1.2 : 0),
  cast: {
    old: new Mates({ age: [68, 120] }),
    /** Somebody over him who was grown before the player was born. */
    capo: new Mates({ optional: true, also: (q, { w }, x) => ['capo', 'underboss', 'consigliere'].includes(q.rank) && q.id !== Number(x.old) && q.born <= w.people[w.player.charId].born - 16 * 365 }),
    tipple: new NotePart(({ w }, x) => drink(w.people[Number(x.old)].heritage)),
  },
  title: `{old} remembers`,
  words: [
    ['capo', `${visit} and what {capo.name} did on it, and to whom, and why nobody ever said. ${promise}`],
    ['!capo', `${visit} and the men who were there, and what they did. ${promise}`],
  ],
  answers: {
    keep: {
      say: `"I'll keep it. It dies with me."`, hint: 'A secret is money in the mattress. You need not spend it.',
      does: [kept],
      goes: [
        { when: 'capo', does: [new Dread('you', 'his_past', 6, 'capo')], ends: `You kept it. It sits in you like a stone in a shoe. Every time you see {capo} at the table you think about the river and the boat, and you smile, and {capo.he} smiles back, and you both pass the bread.` },
        { ends: death },
      ],
    },
    use: {
      if: 'capo', say: `"Let {capo} know, nice and quiet, that I know."`, hint: 'Leverage over somebody above you. Dangerous to have. More dangerous to use.',
      does: [kept],
      goes: [
        { when: 'capo', does: [new Dread('capo', 'knows_past', 14), new Standing(3)], ends: `You said three words to {capo} at the bar, the name of the boat and the date. {capo.He} didn't look at you. {capo.He} finished {capo.his} drink and ordered another and paid for yours. Since then {capo.he}'s been very generous to you at the table, and very careful, and you've taken to sitting with your back to the wall.` },
        { ends: death },
      ],
    },
    forget: {
      say: `"Let it die with the old {old.man}. Let them all rest."`, hint: 'You let it go. The old {old.man} will be pleased.',
      does: [kept],
      ends: death,
    },
  },
});

export const CREW_CARDS = [vouch, apprentice, crewQuarrel, oldSoldier];
