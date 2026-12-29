// Being near one of the men people are afraid of, on a day when you have done nothing at all.
import { ReasonPart, SumPart } from '../../directors/parts';
import { holdsPlace } from '../../feared';
import { inLife, price } from '../../scenekit';
import { skill, type Ctx } from '../../world';
import type { Stage } from '../stage';
import type { Person } from '../../types';
import { EVENT, Order } from '../formula';
import { Mates, Over } from '../people';
import { Dread, Esteem, Slight, Standing } from '../results';
import { scenes } from '../scene';
import { believed } from './kit';

const scene = scenes({ stamp: 'THE TABLE', art: 'table' });
const you = (c: Ctx) => c.w.people[c.w.player.charId];
/** Somebody in his outfit who holds such a place, and is not thought easy. */
const holder = (rank: string, not?: string) => new Mates({ also: (q: Person, c) => { const p = you(c); return inLife(p) && p.rank !== 'boss' && p.rank !== not && q.rank === rank && holdsPlace(q) && q.houseId !== p.houseId && !!q.seat && believed(q.seat.word) !== 'easy'; } });

const sentFor = scene('sent_for', {
  mood: 'tense', size: 0.65,
  formula: EVENT,
  stamp: 'SENT FOR', art: 'car', every: 30, weight: 2.2,
  cast: { by: holder('underboss', 'consigliere') },
  title: `{by} wants to see you`,
  words: [
    `"{by.name} wants to see you." The kid says it from the doorway and won't come in. He doesn't know what about. You go back over the month, then over the year. You kissed everybody at home twice. The car takes the long way, or it feels like it. In the kitchen they give you a chair facing the wall clock. At ten to eleven {by} comes in with {by.his} sleeves rolled and asks if you know anything about boilers.`,
    `They sent for you at dinner, and your wine is still on the table at home with a saucer over it. Nobody on the stairs would say what it was. {by.name} is behind a desk with one lamp on, and there's a sheet of oilcloth on the floor that you try hard not to look at. "They're painting," {by.he} says, after a while. {by.He} lets you have a while before {by.he} says it.`,
  ],
  auto: 'steady',
  answers: {
    steady: {
      say: `"Whatever you need. What is it?"`, hint: `Nerve {stnerve}. Don't let {by.him} see your hands.`,
      does: [new Dread('you', 'summoned', 8, 'by')],
      goes: [
        { odds: (s) => 0.4 + skill(s.you, 'nerve') * 0.035, does: [new Esteem('by', 'spoke_for', 8), new Standing(2)], ends: `It was about {by.his} nephew's car. It took five minutes. "Most of them sweat," {by} said at the door, and looked at your forehead with real interest.` },
        { ends: `It was nothing. It was a question about a cousin's licence. You answered it in a voice you hadn't heard since you were twelve. All the way home you told yourself what you should have said.` },
      ],
    },
    tell: {
      say: `"Before you say anything, there's something you should know."`, hint: `Give {by.him} something you had no need to. {by.He} likes that in a man, and {by.he} will use it.`,
      does: [new Dread('you', 'summoned', 8, 'by'), new Esteem('by', 'spoke_for', 6), new Standing(-2)],
      ends: `You told {by.him} about the forty dollars in April. {by} hadn't known about the forty dollars in April. {by.He} thanked you, and wrote it on the blotter, and then {by.he} told you it was about a wedding present.`,
    },
  },
});

const CHURCHGOERS = ['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'albanian', 'black', 'anglo'];
const faithOf = ({ w }: Ctx, id: unknown) => w.people[Number(id)].heritage;
/** He knows one more thing about you now, whatever you say. */
const learnsIt = (s: Stage) => { const k = s.p('by')!; for (const q of s.you.secrets) if (q.kind !== 'informant' && !q.knownBy.includes(k.id)) { q.knownBy.push(k.id); break; } };
const counselKnows = scene('counsel_knows', {
  mood: 'tense', size: 0.65,
  formula: EVENT,
  stamp: 'A QUIET WORD', art: 'table', every: 36, weight: 2,
  cast: {
    by: holder('consigliere'), amount: new SumPart((c) => price(c.w, 60 + you(c).standing * 3)),
    /** Where the window is to go. */
    faith: new ReasonPart({ catholic: (c, x) => ['italian', 'irish', 'puertorican', 'dominican', 'colombian'].includes(faithOf(c, x.by)), church: (c, x) => ['albanian', 'black', 'anglo'].includes(faithOf(c, x.by)), other: (c, x) => !CHURCHGOERS.includes(faithOf(c, x.by)) }),
  },
  title: `{by} knows something`,
  words: [
    ['a secret that could be found out', `{by.name} moves over on the bench to make room for you. {by.He} feeds a pigeon. "It's a hard thing to keep to yourself," {by.he} says, and then {by.he} says it, all of it, in one plain sentence: {stsecret}. The pigeon gets another crumb. "I'm only sorry you have to carry it alone."`],
    ['!a secret that could be found out', `{by.name} moves over on the bench to make room for you. "I looked into you," {by.he} says, feeding a pigeon. "Don't be offended. I look into everybody." {by.He} tells you your rent, what you tip, and the name of a [a man? girl|boy] you took to a dance when you were fifteen. {by.He} asks how [a man? she|he] is. You realise {by.he} isn't asking.`],
  ],
  auto: 'listen',
  answers: {
    gift: {
      say: `"Let me do something for your [faith:other? people|church]."`, cost: 'amount', hint: `{amount}. {by.He} won't mention it again for a long time.`,
      does: [learnsIt, new Dread('you', 'summoned', 10, 'by'), new Esteem('by', 'spoke_for', 9)],
      ends: [['faith:catholic', `There's a new window in the side chapel. St Anthony, with a very small plaque. {by} showed you where to stand to read it.`], ['!faith:catholic', `There's a new window where {by}'s people pray, with a very small plaque. {by} showed you where to stand to read it.`]],
    },
    listen: {
      say: `"What would you like me to do?"`, hint: `You're {by.theirs} now, a little. {by.He} will remember you were easy.`,
      does: [learnsIt, new Dread('you', 'summoned', 10, 'by'), new Esteem('by', 'spoke_for', 6), new Standing(-1)],
      ends: `"Nothing," {by} said. "What would I want?" {by.He} folded the empty bag into four and put it in {by.his} pocket. You've been waiting for the telephone since.`,
    },
    cold: {
      say: `"Look all you want."`, hint: `{by.He} will. You'll have kept your back straight.`,
      does: [learnsIt, new Dread('you', 'summoned', 5, 'by'), new Slight('by', 'refused_favour', 4), new Standing(2)],
      ends: `{by} smiled like you'd given {by.him} a present. The pigeon followed you to the gate.`,
    },
  },
});

const holdTheDoor = scene('hold_the_door', {
  mood: 'dark', size: 0.5,
  formula: new Order('by'),
  stamp: 'FROM ABOVE', art: 'alley', every: 30, weight: 2.2,
  cast: { by: new Over('capo', { also: (k, c) => { const p = you(c); return (p.rank === 'associate' || p.rank === 'soldier') && k.houseId !== p.houseId && holdsPlace(k) && !!k.seat && believed(k.seat.word) === 'terror'; } }) },
  title: `Hold the door`,
  words: [
    `{by.name} asks you to come along and hold a door. It's a tailor's. The tailor has a tape measure round his neck and he starts apologising while the bell's still ringing. {by} takes off {by.his} watch and gives it to you to mind. "He's eleven days late," {by.he} says to you, over {by.his} shoulder, the way you'd explain a thing to a child. The tailor looks at you. You're the one by the door.`,
    `You hold the door of the poolroom and {by.name} goes in ahead of you, and nine men put their cues down. {by.He} only wants one. It's a kid of twenty in a yellow shirt who said something funny about {by} on Saturday. "Tell it again," {by.he} says. "I like a joke. Tell it again, and {you.he}'ll hold the door." The kid's mouth is open and nothing's coming out of it.`,
  ],
  auto: 'hold',
  answers: {
    hold: {
      is: 'do', say: `Hold the door`, hint: `You do as you're told. {by} notices who looks away.`,
      does: [new Dread('you', 'saw_example', 9, 'by'), new Esteem('by', 'spoke_for', 5)],
      ends: `It took about as long as a song. {by} asked for the watch back and held it to {by.his} ear to see if it was still going. {by.He} bought you a lemon ice on the way home. You ate it.`,
    },
    word: {
      say: `"{by}. {sthe} gets it. Look at {sthim}, {sthelow} gets it."`, hint: `Presence {stpresence}. It might save the man something. {by} may not like being helped.`,
      does: [new Dread('you', 'saw_example', 9, 'by')],
      goes: [
        { odds: (s) => 0.25 + skill(s.you, 'presence') * 0.035, is: 'do', does: [new Standing(3)], ends: `{by} looked at you for a while. Then {by.he} laughed, and nobody else did until {by.he} looked round. "He gets it," {by.he} said. The man will be telling people your name for years.` },
        { is: 'refuse', does: [new Slight('by', 'refused_favour', 8)], ends: `{by} did it anyway and made you hold the watch closer, so you could see the hand go round. In the car {by.he} asked if you had any other advice.` },
      ],
    },
  },
});

export const FEARED_CARDS = [sentFor, counselKnows, holdTheDoor];
