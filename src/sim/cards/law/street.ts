// What the law does on the street: bail, the woman who saw, the boy from the block who went federal, and the lineup.
import type { Cast, Ref } from '../../director';
import { newcomer } from '../../somebody';
import { inLife, outfitOf, year } from '../../scenekit';
import { Close, RING } from '../../directors/close';
import { PersonPart, SumPart } from '../../directors/parts';
import type { Person } from '../../types';
import { age, isAlive, P, type Ctx } from '../../world';
import { costs, SceneCard } from '../scene';
import type { CardDef } from '../card';
import { EVENT, Kindness, Offer } from '../formula';
import { Mates, Neighbour } from '../people';
import { Bond, Dread, Esteem, Heat, Name, Owes, Slight, Standing, Wound } from '../results';
import type { Stage } from '../stage';
import { outfitHeat, scene, spend, young } from './kit';

// ---------------------------------------------------------------- bail

/** Who in the man's own life would telephone at two in the morning: a mother, a wife, or nobody. */
const kinOf = (s: Stage): 'mother' | 'wife' | 'nobody' => {
  const q = s.p('man'); if (!q) return 'nobody';
  return isAlive(P(s.w, q.mother)) ? 'mother' : isAlive(P(s.w, q.spouse)) ? 'wife' : 'nobody';
};
const mum = (s: Stage) => kinOf(s) === 'mother';
const wed = (s: Stage) => kinOf(s) === 'wife';
const alone = (s: Stage) => kinOf(s) === 'nobody';
/** What a bondsman wants for putting up somebody's bail: a tenth. */
const tenth = (n: number) => Math.max(10, Math.round(n / 100) * 10);
const TAKEN = `They took him out of the bar on {street} in handcuffs, for an assault that happened more or less the way they say it did. Bail is {cost}. Until somebody pays it he sits in a cell with a detective who brings him coffee and wants to talk about his future. {man} is {man.age}, and he has never once thought about his future.`;

class Bail extends SceneCard {
  /** A letter that was waiting before it was a card has no fee on it. */
  stage(c: Ctx, x: Cast): Stage { if (x.fee === undefined && x.cost !== undefined) x.fee = tenth(Number(x.cost)); return super.stage(c, x); }
}
const bail = new Bail('st_bail', {
  mood: 'tense', size: 0.5,
  formula: new Kindness('man'),
  stamp: 'A TELEPHONE CALL', art: 'telephone', every: 30, weight: (s) => (inLife(s.you) ? 1.4 : 0),
  cast: {
    man: new Mates({ sex: 'm', also: (q) => q.rank === 'associate' || q.rank === 'soldier' }),
    kin: new Close([(w, of) => [P(w, of.mother)], RING.mate], { to: 'man', never: [], optional: true, anywhere: true, age: [0, 120] }),
    cost: costs(1000), fee: new SumPart((_c, x) => tenth(Number(x.cost))),
  },
  title: `{man} was picked up`,
  words: [
    [['kin', mum], `{man.name}'s {kin.kin} {kin} telephoned the club at two in the morning, crying in two languages. ${TAKEN}`],
    [['kin', wed], `{man.name}'s {kin.kin} {kin} telephoned the club at two in the morning, very quietly, which was worse. ${TAKEN}`],
    ['!kin', `The night sergeant telephoned the club at two in the morning. {man.name} has nobody of his own to ring, and he gave your number. ${TAKEN}`],
  ],
  answers: {
    bail: {
      is: 'give', say: `"Pay it. Tonight. Send the lawyer with the money, and tell him to wear a tie."`, cost: 'cost', hint: `{cost}. Out by breakfast. He will remember who came.`,
      does: [new Owes('man', 'was_there', 16), new Bond('man', 'stood_up', 8)],
      ends: [
        [mum, `{man} walked out at six in the morning with his tie in his pocket and the lawyer's hand on his shoulder, and saw your car across the street with the engine running. He did not wave. He didn't have to. His mother lit a candle for you at the early Mass, a big one, forty cents.`],
        [wed, `{man} walked out at six in the morning with his tie in his pocket and the lawyer's hand on his shoulder, and saw your car across the street with the engine running. He did not wave. He didn't have to. His wife lit a candle for you at the early Mass, a big one, forty cents.`],
        [alone, `{man} walked out at six in the morning with his tie in his pocket and the lawyer's hand on his shoulder, and saw your car across the street with the engine running. He did not wave. He didn't have to. He has nobody to light a candle, so he says he will do it himself, and he has never done it.`],
      ],
    },
    sign: {
      is: 'give', say: `"Get the bondsman out of bed. I will sign for him."`, cost: 'fee', hint: `{fee} to the bondsman, and your name on the paper. If {man} isn't in court on the day, you owe him the rest.`,
      does: [new Owes('man', 'was_there', 13), new Bond('man', 'stood_up', 6)],
      goes: [
        { when: mum, odds: 0.88, ends: `The bondsman came out in his slippers, and you signed where he put his thumb. {man} was home by three. On the day, {man.he} was in court twenty minutes early in a borrowed suit, because his mother had told him whose name was on the paper.` },
        { when: wed, odds: 0.88, ends: `The bondsman came out in his slippers, and you signed where he put his thumb. {man} was home by three. On the day, {man.he} was in court twenty minutes early in a borrowed suit, because his wife had told him whose name was on the paper.` },
        { when: alone, odds: 0.88, ends: `The bondsman came out in his slippers, and you signed where he put his thumb. {man} was home by three. On the day, {man.he} was in court twenty minutes early in a borrowed suit, because he knew whose name was on the paper.` },
        { does: [(s) => { s.you.wealth = Math.max(0, s.you.wealth - Math.min(s.you.wealth * 0.6, s.n('cost') - s.n('fee'))); }], ends: `The bondsman came out in his slippers, and you signed where he put his thumb. {man} was home by three. On the day, he slept through it, and the judge did not. The bondsman came round to your door for the rest of it, very politely, with his brother. {man} has offered to pay you back at five dollars a week. He is good for about three weeks.` },
      ],
    },
    wait: {
      is: 'pass', say: `"A night in a cell never killed anybody. In the morning."`, hint: `Free. A long night, and a detective with coffee.`,
      goes: [
        { odds: 0.15, does: [new Heat(6)], ends: `{man} drank the coffee. He swears he never said a word that mattered. He said a few things that did not matter, who drinks where, who drives what, who is sweet on whose sister. A detective can build a house out of what doesn't matter.` },
        { ends: `{man} sat through the night with the detective and the coffee and said nothing, the way his father taught him. You had him out by ten. He has told the story of the coffee every night this week at the bar, and the detective is now six foot four and cried.` },
      ],
    },
    leave: {
      is: 'hurt', say: `"He did it. He can sit. Let him think about it."`, hint: `The rule is the rule. Some rules have consequences.`,
      does: [new Wound('man', 'not_there', 18)],
      goes: [
        { odds: 0.25, does: [new Heat(10), outfitHeat(4)], ends: `{man} sat for three weeks. Around the second week he stopped waiting for you. The detective with the coffee came to the club in the spring with two other detectives and a warrant, and went straight to the one floorboard, and did not even look around first.` },
        { when: mum, ends: `{man} sat for three weeks, until his mother sold her rings. He never said a word to the cops. He hasn't said a word to you since, either, and he looks through you at the bar like you were a window.` },
        { when: wed, ends: `{man} sat for three weeks, until his wife sold her rings. He never said a word to the cops. He hasn't said a word to you since, either, and he looks through you at the bar like you were a window.` },
        { ends: `{man} sat for three weeks, until the court gave up on him. He never said a word to the cops. He hasn't said a word to you since, either, and he looks through you at the bar like you were a window.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the woman who saw

const witness = scene('witness_neighbour', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  stamp: 'A WITNESS', art: 'door', every: 48, weight: (s) => (inLife(s.you) && ((s.you.heat ?? 0) > 10 || s.you.kills > 0) ? 1.4 : 0),
  cast: {
    // she has to have what the letter says she has: a husband at home, and children
    woman: new Neighbour({ sex: 'f', age: [30, 120], also: (q, { w }) => { const h = P(w, q.spouse); return isAlive(h) && h.sex === 'm' && h.id !== w.player.charId && young(w, q) >= 2; } }),
    husband: new Close([RING.mate], { to: 'woman', sex: 'm', never: [], optional: true, anywhere: true }),
    cost: costs(1000),
  },
  title: `{woman.name} saw something`,
  words: `{woman.name} lives on the second floor across from the alley behind the club, and {woman.he} was at the window the night of the thing in the alley, with the curtain pulled back the width of an eye. The detectives have been to {woman.his} door twice. {woman.He} has told them nothing yet. {woman.He} has told you nothing either. {woman.He} looks at the pavement when you pass and crosses {woman.self}. {woman.He} has {lawbrood} children and a husband[husband?, {husband},] who drinks.`,
  answers: {
    help: {
      say: `"A new apartment in another borough, and money for the move. A fresh start. Nice place. Elevator."`, cost: 'cost', hint: `{cost}. {woman.He} will be grateful and far away.`,
      does: [new Owes('woman', 'favour_large', 16), new Heat(-4)],
      ends: `{woman} and the children moved to a building near the park in Northmoor, with an elevator, which the little one rode up and down for a week. The husband followed, eventually, with a suitcase and a hangover. When the detectives came back to the second floor across from the alley, a new family was living there who had never seen anything in their lives.`,
    },
    visit: {
      say: `"I'll pay a call. Bring a cake. Ask after the children, by name."`, hint: `No threat is spoken. None needs to be.`,
      does: [new Dread('woman', 'threatened', 16), new Name('menace', 2)],
      goes: [
        { odds: 0.85, ends: `You sat in {woman.his} kitchen for half an hour and ate the cake you brought, and asked about the children by name, all of them, and about the school, which you named, and the street they take to get there. {woman.He} told the detectives on their third visit that {woman.he} had been asleep. Out cold. Slept like the dead.` },
        { does: [new Heat(12)], ends: `You sat in {woman.his} kitchen and asked about the children. The next morning {woman.he} put on {woman.his} good coat, took the children downtown, and told the detectives about the alley, and about the cake. There is a policeman on {woman.his} door now, eating {woman.his} bread.` },
      ],
    },
    trust: {
      say: `"Leave her alone. She knows how it is around here."`, hint: `Most people do.`,
      goes: [
        { odds: 0.75, ends: `{woman} told the detectives {woman.he} had been asleep, that {woman.he} sleeps very soundly, and shut the door in their faces. You sent nothing. A person like that you remember at Christmas.` },
        { does: [new Heat(10)], ends: `{woman} told the detectives nothing for a month. Then {woman.his} husband, drunk, told them for {woman.him}, for the reward, and said it twice so they could write it down. There is a statement now, with a signature on it, in a file. His signature, which wobbles.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the boy from the block who went federal

/** A federal man of about his own age. If the city has none who will do, one has just been posted home: until the letter is brought, he is NEW. */
const NEW = -1;
class Fed extends PersonPart {
  constructor() { super({ sex: 'm', roles: ['agent'], life: false, age: [0, 120] }); }
  protected suits(c: Ctx, p: Person, so: Cast) { return super.suits(c, p, so) && Math.abs(age(c.w, p) - age(c.w, c.w.people[c.w.player.charId])) <= 3; }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const you = c.w.people[c.w.player.charId], mine = age(c.w, you);
    if (you.sex !== 'm' || mine < 25 || mine > 60) return [];
    const there = super.fits(c, so);
    return there.length ? there : [[NEW, 1]];
  }
  holds(c: Ctx, who: Ref, so: Cast) { return who === NEW || super.holds(c, who, so); }
  given(c: Ctx, who: Ref) { if (who !== NEW) super.given(c, who); }
}
class Posted extends SceneCard {
  ready(c: Ctx, given: Cast): Cast {
    const x = super.ready(c, given);
    if (x.who === NEW) { const p = c.w.people[c.w.player.charId]; x.who = newcomer(c, { role: 'agent', heritage: p.heritage, years: Math.floor(age(c.w, p)), hood: p.hood }).id; }
    return x;
  }
}
const fedDef: CardDef = {
  mood: 'tense', size: 0.55,
  formula: new Offer('who'),
  stamp: 'A QUIET WORD', art: 'bar', every: 120, weight: (s) => (inLife(s.you) && year(s.w) >= 1935 ? 0.9 : 0),
  cast: { who: new Fed() },
  title: `{who.full}`,
  words: `{who.full} grew up on your block. You played stickball in the same street until he was sent to the Jesuits and you were sent to work. He came back last year as a federal agent, and this week he slid onto the stool next to you at the lunch counter on {street} like it was {lawtenth} and you were both ten and the ball had gone down the sewer. He asked about your mother. He asked about nothing else. He said he'd be there again Thursday, same stool, and he paid for your coffee.`,
  answers: {
    cut: {
      is: 'refuse', say: `(Get up and walk out. Never sit at that counter again.)`, hint: `The block will see you walk out on him. So will he.`,
      does: [new Slight('who', 'cut_dead', 5), new Name('honour', 1)],
      ends: `You put down a dime for the coffee and left. {who} watched you go and finished his sandwich. It was the right thing to do. It still felt like leaving your own hat on the counter, with the old street under it.`,
    },
    thursday: {
      is: 'take', say: `(Go on Thursday.)`, hint: `He wants something, or he is giving something. You will find out which, and somebody will see you finding out.`,
      does: [new Esteem('who', 'gave_lunch', 4)],
      goes: [
        { odds: 0.5, when: (s) => fedWed(s), does: [new Heat(6)], ends: `On Thursday he talked about stickball, and the Jesuits, and his wife's cooking, and on the way out he said that when it comes, and it is coming, a man who already talked to somebody he trusts has choices, and a man who didn't has none. He left his card under your saucer. You burned it in the ashtray. You remember the number. Of course you do. You never forget a number.` },
        { odds: 0.5, when: (s) => !fedWed(s), does: [new Heat(6)], ends: `On Thursday he talked about stickball, and the Jesuits, and his landlady's cooking, and on the way out he said that when it comes, and it is coming, a man who already talked to somebody he trusts has choices, and a man who didn't has none. He left his card under your saucer. You burned it in the ashtray. You remember the number. Of course you do. You never forget a number.` },
        { does: [new Heat(10), new Standing(-3)], ends: `On Thursday you had lunch with {who} and talked about stickball. Somebody from the outfit was at the end of the counter, behind a newspaper, with a sandwich he never touched. By Friday, people at the club were breaking off in the middle of their sentences when you came in. A man asked about the weather. In March.` },
      ],
    },
    tell: {
      // a boss has nobody to tell
      is: 'refuse', if: 'a boss over him', say: `"Tell the boss there's a fed eating lunch next to me."`, hint: `Correct. Also an admission that a fed thinks you are worth sitting with.`,
      does: [new Standing(2), new Esteem((s) => { const b = outfitOf(s.w, s.you)?.boss; return b === undefined ? [] : [s.w.people[b]]; }, 'warned_boss', 6)],
      ends: `The boss heard you out and nodded and said it was good of you to come to him. Then he asked you twice if there was anything else. Anything at all. A man from the crew drives you everywhere now, a big quiet fellow who eats a lot of nuts. You have not decided whether he is there to protect you.`,
    },
  },
};
function fedWed(s: Stage) { const q = s.p('who'); return !!q && isAlive(P(s.w, q.spouse)); }
const oldFriendFed = new Posted('st_old_friend_fed', fedDef);

// ---------------------------------------------------------------- the lineup

const lineup = scene('lineup', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  stamp: 'PICKED UP', art: 'court', every: 60, weight: (s) => (inLife(s.you) && (s.you.heat ?? 0) > 20 ? 1.5 : 0),
  title: `The lineup`,
  words: `They picked you up outside the barber's with a hot towel still on your neck, drove you downtown, and stood you in a row of six men under a white light, holding a card with a number on it. Behind the glass somebody is looking at you. A shopkeeper, the detectives say, who saw a face. You can feel him looking. You know which shop. You still owe him for the cigars.`,
  answers: {
    stare: {
      say: `(Look straight at the glass. Give the man the whole face, nice and slow.)`, hint: `Menace {lawmenace}. A man behind glass is still a man.`,
      goes: [
        { odds: (s) => 0.5 + s.you.rep.menace / 200, does: [new Name('menace', 2)], ends: `The shopkeeper looked a long time, the detective said afterwards, and then said he wasn't sure. He said it twice. Then he said he would like to go home, please, to his wife. They let you go at midnight and you gave the desk sergeant your regards.` },
        { does: [new Heat(10)], ends: `The shopkeeper looked at you a long time, and then said, in a very small voice, "Number four." You were number four. The man also told them you stared at him, and they wrote that down too, in ink.` },
      ],
    },
    down: {
      say: `(Look at the floor, like the other five.)`, hint: `Nothing to remember.`,
      goes: [
        { odds: 0.65, ends: `You looked at the floor like the others. The shopkeeper said it could have been number four, or number two, the man couldn't say, he was very sorry, the light was very bright. You were home for dinner. Your wife had made the baked ziti and said nothing, loudly.` },
        { does: [new Heat(8)], ends: `You looked at the floor. The shopkeeper said "Number four" without even breathing in first. Your lawyer says it means nothing in court. Your lawyer gets paid to say that, and he said it twice.` },
      ],
    },
    lawyer: {
      say: `"I want my lawyer. I want him before anybody looks at anything, including me."`, hint: `Slow and legal. The lawyer will have things to say about the other five men.`,
      does: [spend(300), new Heat(2)],
      ends: `The lawyer arrived in forty minutes and spent ten of them pointing out that the other five men in the lineup were policemen, two of them still in the police shoes. There was no lineup. There was a joke, and the joke was on the department. They let you go at nine.`,
    },
  },
});

export const STREET_LAW_CARDS = [bail, witness, oldFriendFed, lineup];
