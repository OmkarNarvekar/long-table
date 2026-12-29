// The cell, the work, the guard and the yard.
import { NotePart, PersonPart, ReasonPart } from '../../directors/parts';
import { ensureIndex, age, isJailed, type Ctx } from '../../world';
import type { Person } from '../../types';
import { numberWord } from '../../text';
import { yearOf } from '../../calendar';
import { EVENT, Offer } from '../formula';
import { Close, RING } from '../../directors/close';
import { Sibling } from '../family/kin';
import { Cellmate } from '../people';
import { Bond, Dread, Gain, Heat, Learns, Name, Owes, Standing } from '../results';
import { askedAt, costs, scenes } from '../scene';
import { inPrison } from './kit';

const scene = scenes({ stamp: 'INSIDE', art: 'bars' });
const me = (c: Ctx) => c.w.people[c.w.player.charId];

// ---------------------------------------------------------------- the cellmate
/** Who he would have to be, for each of the three that he could turn out to be. */
const AGES: Record<string, readonly [number, number]> = { kid: [16, 25], talker: [20, 59], old: [55, 120] };
/** Somebody of the player's own sex, who is inside and not of his outfit. */
const sharing = (c: Ctx, q: Person, kind: string) => {
  const p = me(c), a = age(c.w, q), [lo, hi] = AGES[kind];
  return q.id !== p.id && q.sex === p.sex && isJailed(c.w, q) && (p.outfitId === null || q.outfitId !== p.outfitId) && a >= lo && a < hi + 1;
};
const anyFor = (kind: string) => (c: Ctx) => ([...ensureIndex(c.w).alive].some((id) => sharing(c, c.w.people[id], kind)) ? 1 : 0);

const cellmate = scene('cellmate', {
  mood: 'warm', size: 0.3,
  formula: EVENT,
  every: 12, weight: 2,
  cast: {
    kind: new ReasonPart({ kid: anyFor('kid'), talker: anyFor('talker'), old: anyFor('old') }),
    mate: new Cellmate({ also: (q, c, x) => sharing(c, q, String(x.kind)) }),
    sis: new Sibling({ sex: 'f', optional: true }),
    bil: new Close([RING.siblingsMates, RING.matesSiblings], { optional: true, sex: 'm', never: [] }),
    since: new NotePart((c) => (yearOf(c.w.day) < 1935 ? 'the Spanish war' : yearOf(c.w.day) < 1975 ? 'the Depression' : 'the oil crisis')),
  },
  title: `A new {mate.man} in the cell`,
  words: [
    ['kind:kid', `They put a {mate.boy} in with you. {mate.name}, {mate.age}, in for a car that was not {mate.his} and a cousin who was not talking, and {mate.he} shook so hard the first night that the bunk rattled like a streetcar. The [a man?men|women] in the yard look at {mate.him} the way they look at a new pair of shoes. {mate.He} has no people inside. {mate.He} has worked out who you are, and sits near you at meals. Not too near. {mate.He} has manners, the poor kid.`],
    ['kind:talker', `Your new cellmate, {mate.name}, talks. About {mate.his} case, {mate.his} lawyer, {mate.his} {mate.spouse}'s cooking, {mate.his} {mate.spouse}'s sister, the [a man?men|women] {mate.he} knows outside. Then, on the third night, in the dark, about your case and the [a man?men|women] you know outside. {mate.He} asks very good questions for a {mate.man} who says {mate.he} is in for forgery. {mate.He} asks them kind of sleepy, too, like a {mate.man} who got paid by the question.`],
    ['kind:old', `Your new cellmate is {mate.name}, {mate.age} years old, four prisons in three states, and calm as a stone in a river. {mate.He} stopped counting years around {since}. {mate.He} reads the Bible and the racing form, in that order, and {mate.he} watches the door. On the second day {mate.he} told you, without being asked, which guards can be talked to and which ones only say they can. "The ones who say it," {mate.he} told you, "are lying."`],
  ],
  answers: {
    protect: {
      if: 'kind:kid', say: `"{mate.He}'s with me. Tell the yard. Tell it loud."`, hint: `The {mate.boy} is safe. You have a debtor, and a responsibility.`,
      does: [new Owes('mate', 'saved_life', 20), new Name('honour', 2)],
      ends: `You said it once in the yard, to the right [a man?man|woman], loud enough for the whole wall to hear. Nobody has touched the {mate.boy} since. {mate.He} does your laundry without being asked and calls you [a man?"sir"|"ma'am"] until you tell {mate.him} to quit, and then {mate.he} calls you by a name from your own neighbourhood that {mate.he} must have heard somebody use. {mate.He} irons your collars, for God's sake. When {mate.he} gets out, {mate.he} will come and find you, and {mate.he} will be wearing {mate.his} one good [a man?tie|dress].`,
    },
    no: {
      if: 'kind:kid', say: `(Let {mate.him} find {mate.his} own way.)`, hint: `This is how everybody learns. Some learn it worse.`,
      ends: `The {mate.boy} found {mate.his} own way, which in that yard was the hard way. You heard it from the next tier, a sound like a sack of flour. {mate.He} doesn't sit near you at meals anymore. {mate.He} doesn't look up at all.`,
    },
    feed: {
      if: 'kind:talker', say: `(Tell {mate.him} a story. A beauty, with names, every one of them wrong.)`, hint: `If {mate.he} is what you think {mate.he} is, somebody downtown will waste a month.`,
      goes: [
        { odds: 0.6, does: [new Heat(-6)], ends: `You told {mate.him} about a warehouse, a payroll, a man in Ashgrove with a scar and a limp. All of it invented, down to the limp. Three weeks later {mate.he} was moved to another block, and a month after that, according to the newspapers [sis?your sister sends|that reach you], forty detectives kicked in the door of an empty warehouse in Ashgrove and found a lot of pigeons.` },
        { does: [new Heat(4)], ends: `You told {mate.him} a beautiful invented story about a warehouse, and {mate.he} listened with {mate.his} mouth a little open, and then {mate.he} asked one question about the one detail you hadn't invented. You stopped talking. {mate.He} didn't. {mate.He} sat there in the dark, waiting, like a {mate.man} at a bus stop.` },
      ],
    },
    quiet: {
      if: 'kind:talker', say: `(Say nothing to {mate.him}. Not one word, not even good morning.)`, hint: `Safe. Long nights.`,
      ends: `You said nothing. You said nothing for four months, at night, in the dark, while {mate.he} asked about your mother, your racetrack, [bil?your brother-in-law|your friends]. Then {mate.he} was moved, and the new {mate.man} snores like a sawmill, and you have never loved a sound so much.`,
    },
    yard: {
      if: 'kind:talker', say: `(Let the yard know what {mate.he} is.)`, hint: `The yard has its own law. It is quick, and it does not take statements.`,
      does: [new Heat(3), new Name('menace', 2)],
      ends: `You mentioned it to one [a man?man|woman], at the weights. Two days later the talker went to the infirmary, and from the infirmary to another prison, and the guards have been looking at you for a week with their hands on their belts. Nobody has asked you a question since. Nobody has said good morning, either.`,
    },
    learn: {
      if: 'kind:old', say: `"Teach me everything. I got the time."`, hint: `Long evenings with a {mate.man} who knows every trick in the place. Time served well.`,
      does: [new Learns('you', 'cunning', 2), new Learns('you', 'discretion', 1), new Bond('you', 'mentored', 10, 'mate')],
      ends: `{mate.He} taught you how to wait, how to read a guard, how to read a lawyer, how to read a contract, and once, for no reason except that it passed a winter, how to read Latin. {mate.He} also taught you to make coffee on a lightbulb. You will be a different [a man?man|woman] when you get out. A more dangerous one, maybe. A better dresser, certainly, {mate.he} gave you tips.`,
    },
    cards: {
      if: 'kind:old', say: `(Play cards with {mate.him}. Say nothing that matters.)`, hint: `Company. Nothing more, and {mate.he} cheats.`,
      ends: `You played cards with {mate.him} every night for months and learned nothing at all, except that {mate.he} cheats the way other [a man?men|women] sing. You never caught {mate.him}. You lost four hundred cigarettes and half a pair of socks.`,
    },
  },
});

// ---------------------------------------------------------------- the work assignment
const work = (job: string) => (s: { you: Person }) => { if (s.you.inside) s.you.inside.job = job; };
const prisonJob = scene('prison_job', {
  mood: 'plain', size: 0.2,
  formula: EVENT,
  every: 36, weight: 1.5,
  cast: {
    take: costs(200),
    rat: new Cellmate({ optional: true, life: true, also: (q, c) => inPrison(c)(q.id) && q.outfitId !== me(c).outfitId }),
  },
  title: `A job in the place`,
  words: `Every [a man?man|woman] in {penname} works. The deputy warden's clerk, who can be talked to, says there are three places open. The laundry, where you hear everything. The library, where nobody goes. And the kitchen, where the sugar and the yeast and the cigarettes are, and where a [a man?man|woman] with friends can run a small business of [a man?his|her] own. The clerk wants a cigarette for the information. He wants it now.`,
  answers: {
    library: {
      say: `"The library. I like a quiet room."`, hint: `Books, quiet, and time to think. Acumen, cunning, some discretion.`,
      does: [work('library'), new Learns('you', 'acumen', 2), new Learns('you', 'cunning', 1)],
      ends: `You read everything in the library in eighteen months. The history, the law, the poetry, a book about the Roman emperors that you read three times and took personally. [a man?Men|Women] inside began bringing you their legal papers, and you began to bill them in cigarettes. You will come out talking different. People are going to notice.`,
    },
    kitchen: {
      say: `"The kitchen. I know a man with yeast."`, hint: `Money, made inside. Risk, made inside.`,
      does: [work('kitchen')],
      goes: [
        { odds: 0.75, does: [new Gain('take'), new Standing(2)], ends: `Inside three months you ran the cigarettes on two tiers and the raisin wine on one, through a guard whose wife likes good shoes. By outside standards it isn't much money. Inside, it makes you [a man?king|queen] of a small, ugly, very loyal country that smells of yeast.` },
        { does: [new Heat(6), (s) => { const i = s.you.inside; if (i) i.until = (i.until ?? s.w.day) + 180; }], ends: `The guard whose wife likes good shoes turned out to like a promotion more. Six months were added for the raisin wine. The [a man?men|women] on the tier say it was the best raisin wine anybody ever made in that place, and they say it at your door, like a eulogy.` },
      ],
    },
    laundry: {
      say: `"The laundry. Put me where the talking is."`, hint: `Every secret in the place goes through the laundry, sooner or later.`,
      does: [work('laundry')],
      goes: [
        { when: 'rat', does: [new Dread('you', 'his_past', 6, 'rat')], ends: `You folded sheets and listened. In a month you knew which guards were sleeping with whose wives, who was getting out early and why, and that {rat.full} of another outfit has been telling people things about {rat.his} own people. Things they would give a great deal to hear {rat.he} has been telling. You folded that one very carefully, and put it away on a high shelf.` },
        { ends: `You folded sheets and listened. You know which guards are honest, which are for sale, and the exact price of every one of them, down to the nickel. In a place like this that is worth more than money. You also know how to fold a fitted sheet, which nobody should have to know.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- a guard who can be talked to
/** A man with a uniform already, and if there is none, a patrolman who changes it. */
class Guard extends PersonPart {
  constructor() { super({ sex: 'm', age: [21, 68], roles: ['guard', 'patrolman'], also: (q) => q.outfitId === null && q.rank === 'none' }); }
  protected pool(c: Ctx): Iterable<Person> {
    const all = [...ensureIndex(c.w).alive].map((id) => c.w.people[id]).filter((q) => q.outfitId === null && q.rank === 'none');
    const guards = all.filter((q) => q.role === 'guard' && this.suits(c, q, {}));
    return guards.length ? guards : all.filter((q) => q.role === 'patrolman' && age(c.w, q) >= 24 && age(c.w, q) <= 60);
  }
  protected weigh(c: Ctx, p: Person) { return (p.hood === me(c).hood ? 60 : 1) * (c.w.rels[`${p.id}>${c.w.player.charId}`]?.mems?.length ? 8 : 1); }
  given(c: Ctx, who: number | string) { super.given(c, who); c.w.people[Number(who)].role = 'guard'; }
}

const guardDeal = scene('guard_deal', {
  mood: 'plain', size: 0.3,
  formula: new Offer('who'),
  stamp: 'THE YARD', every: 24, weight: 1.6,
  cast: {
    who: new Guard(), cost: askedAt(300),
    /** What he has at home, as it really is. */
    has: new NotePart((c, x) => {
      const q = c.w.people[Number(x.who)], alive = (id?: number) => id !== undefined && c.w.people[id]?.died === undefined, n = q.children.filter(alive).length;
      return `${n === 0 ? 'nothing in the bank' : n === 1 ? 'a child' : `${numberWord(n)} children`}, a mortgage, and ${alive(q.spouse) ? `a ${q.sex === 'm' && c.w.people[q.spouse!].sex === 'f' ? 'wife' : 'husband'} who wants a car` : 'his eye on a car'}`;
    }),
  },
  title: `Officer {who.last}`,
  words: `Officer {who.last} has {has}. He has let it be known, the way they do, by standing next to you in the yard and talking to nobody about his mortgage, that a [a man?man|woman] with friends outside could have things. Letters nobody reads. A radio. Steaks. The newspaper the day it comes out, not the week after. For {cost} a month. He picks lint off his sleeve while he says it, so it is not really a conversation.`,
  answers: {
    yes: {
      is: 'take', cost: 'cost', say: `"Have my [in the life?people|family] take care of the officer's mortgage. Tell him it's a gift."`, hint: `{cost}. A guard of your own. Letters out that nobody reads.`,
      does: [new Owes('who', 'offered_bribe', 8)],
      goes: [
        { odds: 0.8, does: [new Standing(2), new Heat(-2)], ends: `Things began to arrive. A radio. A carton of good cigarettes. The racing pages the same day, so you can lose the same day. Better than all of it, letters going out that nobody reads. You run more of your business from that cell than some [a man?men|women] run from an office, and the cell has a better view of the wall.` },
        { does: [new Heat(6)], ends: `Officer {who.last} took the first payment and was moved the next week to the front gate, for something else entirely. Your name was in the file that they kept on him. In the margin, somebody drew a little pig.` },
      ],
    },
    no: {
      is: 'refuse', say: `(Look at the sky until he goes away.)`, hint: `You do your time the way it comes, with no steaks.`,
      ends: `Officer {who.last} found somebody else with friends outside. That [a man?man|woman] has a radio now, and steaks on Sundays, and a belly like a drum. [a man?He also has|She also has] twice the trouble. [a man?He sings|She sings] in the shower. They can hear it on three tiers.`,
    },
  },
});

// ---------------------------------------------------------------- the riot
const riot = scene('riot', {
  mood: 'tense', size: 0.85,
  formula: EVENT,
  stamp: 'THE YARD', art: 'fire', every: 120, weight: (s) => (yearOf(s.w.day) >= 1968 && yearOf(s.w.day) < 1985 ? 2 : 0.3),
  title: `The yard is burning`,
  words: `It started in the mess hall over the food, the way it always does. Somebody lifted a lid and looked at the stew, and then it was about everything. By noon the inmates had D block and eleven guards, the state troopers were on the walls with rifles, and mattresses were burning in the yard. The leaders of the uprising want the [a man?men|women] with names to stand with them. The warden wants the same [a man?men|women] to keep the old cons out of it. Both of them have asked very nicely. Both of them are sweating.`,
  answers: {
    stand: {
      say: `(Stand with the [a man?men|women] in the yard.)`, hint: `The young ones will remember who stood with them. So will the state.`,
      does: [new Standing(3), new Name('honour', 3), new Heat(6)],
      goes: [
        { odds: 0.3, does: [(s) => { s.you.health = Math.max(5, s.you.health - 25); }], ends: `On the fourth morning the troopers came over the walls with the gas. You were in the yard. You took a club across the back and a rifle butt across the face, and spent a month in the infirmary with a nurse who hummed hymns. A hundred [a man?men|women] in that prison will say your name with respect for the rest of their lives.` },
        { ends: `On the fourth morning the troopers came over the walls with the gas. You were in the yard, on your knees, hands on your head, when they got to you, and they stepped around you like a puddle. A hundred [a man?men|women] saw you stand. They will tell it outside, and by the time it gets outside you will have stood on a table.` },
      ],
    },
    guards: {
      say: `(Get the guards you know out of D block. Quietly.)`, hint: `Lives saved, and favours owed by the state, and a name with the inmates you may not want.`,
      does: [(s) => { const i = s.you.inside; if (i?.until) i.until = Math.max(s.w.day + 14, i.until - 365); }, new Name('honour', -2)],
      ends: `You walked three guards out through the kitchen on the second night, in inmates' shirts, with flour on their faces. The warden thanked you personally and your release date moved up a year. Some of the [a man?men|women] in the yard know who walked the guards out. In a place like this, they will remember it, and not kindly.`,
    },
    cell: {
      say: `(Stay in your cell. Door shut. Pillow over your head.)`, hint: `It will end. It always ends. The question is how.`,
      ends: `You stayed in your cell. On the fourth morning came the gas, and the shooting, and the quiet, and then the counting. You were counted. A good many [a man?men|women] were not, and you will not ask which.`,
    },
  },
});

export const CELL_CARDS = [cellmate, prisonJob, guardDeal, riot];
