// The head of the table: what he asks, what he gives, what is owed to him on his day, and his boy.
import { Close, RING } from '../../directors/close';
import { NotePart, ReasonPart, SumPart } from '../../directors/parts';
import { jail } from '../../prison';
import { bossOf, capoOf, crew, inLife, isAlive, made, price, year } from '../../scenekit';
import { age, feel, P, remember } from '../../world';
import { Spouse } from '../family/kin';
import { EVENT, Order } from '../formula';
import { Over } from '../people';
import type { Stage } from '../stage';
import { Bond, Esteem, Heat, Learns, Name, Owes, Slight, Standing, Wound, Written } from '../results';
import { askedAt, costs, scenes } from '../scene';
import { Mentored } from './kit';

const scene = scenes({ stamp: 'THE TABLE', art: 'table' });

// ---------------------------------------------------------------- the fall

const stoodUp = 'You stood up in court in your good suit and said yes to every question, and the watchman pointed at you and was sure, God bless his eyes. The judge gave you {years} years. {capo} was in the back row with a rosary {capo.he}\'d never owned before. {capo.He} didn\'t look away once, which is the most a {capo.man} in {capo.his} position can do.[wife? An envelope came to {wife} the first Friday, and the next.|]';
const fell = [
  new Owes('capo', 'took_the_fall', 30),
  new Owes((s) => { const b = bossOf(s.w, s.you); return b && b.id !== s.n('capo') ? [b] : []; }, 'took_the_fall', 16),
  new Standing(12), new Name('honour', 6),
];
const goAway = [
  (s: Stage) => jail(s.c, s.you, s.n('years'), 'a warehouse on the docks'),
  new Written('{you} stood up in court for a warehouse job {you.his} people needed somebody to stand up for, and took {years} years without a word.', 'capo', { weight: 2, public: true }),
];

const takeFall = scene('take_fall', {
  mood: 'tense', size: 0.8,
  formula: new Order('capo'),
  stamp: 'A REQUEST', art: 'court', every: 96, weight: (s) => ((inLife(s.you) && !made(s.you)) || s.you.rank === 'soldier' ? 1.2 : 0),
  cast: { capo: new Over('above'), years: new NotePart(({ rng }) => rng.int(2, 4)), wife: new Spouse({ optional: true, anywhere: true, age: [16, 120] }) },
  title: 'Somebody has to go',
  words: [
    `{capo.name} took you for a drive along the river and talked about {capo.his} tomatoes for twenty minutes. Then {capo.he} said it. There's a case: a truck, a warehouse, a watchman who saw a face. The face belongs to somebody too important to go away, and it so happens it looks enough like yours that you could stand up in court and say yes. {years} years, {capo} says, maybe less, with good behaviour. The family would be looked after. You'd come home to something. {capo.He} patted your knee at the word something.`,
    `The lawyer was already at the club when you got there, which is never good. Nobody offers a lawyer a sandwich unless it's bad. {capo.name} explained it while the lawyer nodded: the District Attorney needs somebody for the thing on the docks, and doesn't much care who, so long as it's somebody. If it isn't somebody, it'll be {capo}. {years} years. You'd be remembered. {capo} put a hand on your shoulder when {capo.he} said remembered, and left it there a little long.`,
  ],
  auto: 'no',
  gone: `By the time you had an answer, the man who asked wasn't in any position to need one.`,
  answers: {
    take: {
      is: 'do', say: `"All right. I'll go."`, hint: `{years} years inside. When you come out, you will have a name, and the family will owe you.`,
      does: [...fell, ...goAway], ends: stoodUp,
    },
    price: {
      is: 'more', say: `"I'll go. While I'm inside my family gets an envelope every week, and when I come out, I'm made. Say it back to me."`, hint: 'The same years, and a bargain, said out loud. Some men respect that. Some men remember it.',
      does: fell,
      goes: [
        { odds: 0.6, does: [new Esteem('capo', 'stood_up', 6), (s) => { s.you.noMakeUntil = undefined; }, ...goAway], ends: stoodUp },
        { does: [new Slight('capo', 'greedy', 8), ...goAway], ends: stoodUp },
      ],
    },
    no: {
      is: 'refuse', say: `"I can't. I got [a child?kids|too much out here]."`, hint: 'Everyone has children. You will be passed over for a long time.',
      does: [new Wound('capo', 'let_me_fall', 16), new Standing(-6)],
      ends: `{capo} nodded slow and said {capo.he} understood, which is the worst thing a {capo.man} like {capo} can say. Somebody else went: a quiet soldier named for his uncle, with four kids and a bad back. You'll see the kids at Mass for {years} years, in clothes that don't fit, and they'll look at you.`,
    },
  },
});

// ---------------------------------------------------------------- the boss's day

const theParty = `Everybody from {outfit} will be there with an envelope. Nobody opens an envelope in front of anybody. Somebody opens them afterwards, in a back room, and writes the amounts in a book, and the book is read very carefully.`;
const gifts = [
  `You gave {boss} a bottle from the year {boss.he} was born. {boss.He} looked at it a long time, and then at you, and then {boss.he} blew {boss.his} nose. It's on the shelf in {boss.his} office now, where every man who comes to see {boss.him} can see it.`,
  `You gave {boss} a framed photograph of the street {boss.he} grew up on, before it was torn down. {boss.He} looked at it a long time, and then at you, and then {boss.he} blew {boss.his} nose. It's on the shelf in {boss.his} office now, where every man who comes to see {boss.him} can see it.`,
  `You gave {boss} a box of cigars from a shop in Havana that does not sell to anybody. {boss.He} looked at it a long time, and then at you, and then {boss.he} blew {boss.his} nose. It's on the shelf in {boss.his} office now, where every man who comes to see {boss.him} can see it.`,
];
const poorGift = ['silver cigarette case', 'painting of the harbour', 'set of crystal glasses'].map((thing) => `You gave {boss} a ${thing}. {boss.He} thanked you warmly, with both hands. You heard later, from a man who was there when the gifts were opened, what {boss.he} said about it. It wasn't warm. It involved a pawnshop.`);

const tribute = scene('tribute', {
  mood: 'plain', size: 0.35,
  formula: EVENT,
  art: 'envelope', every: 24, weight: (s) => (bossOf(s.w, s.you) ? 2 : 0),
  cast: {
    boss: new Over('boss'),
    /** A daughter to be married. */
    girl: new Close([RING.children], { to: 'boss', sex: 'f', age: [18, 40], never: [], optional: true, also: (q, { w }) => !isAlive(P(w, q.spouse)) }),
    mate: new Close([RING.mate], { to: 'boss', never: [], optional: true }),
    occ: new ReasonPart({
      birthday: () => 1,
      daughter: (_c, x) => x.girl !== undefined,
      anniversary: ({ w }, x) => { const b = w.people[Number(x.boss)]; return isAlive(P(w, b.spouse)) && age(w, b) >= 50; },
    }),
    /** Old enough for sixty to be believed. */
    sixty: new ReasonPart({ yes: ({ w }, x) => { const a = age(w, w.people[Number(x.boss)]); return a >= 57 && a < 66; } }, true),
    cost: askedAt(250),
    big: new SumPart((_c, x) => Number(x.cost) * 4),
  },
  title: [['occ:daughter', `{boss.name}'s daughter is married`], ['occ:birthday', `{boss.name}'s birthday`], ['occ:anniversary', `{boss.name}'s anniversary`]],
  words: [
    ['occ:daughter', `{boss.name}'s daughter {girl} is being married on Saturday at the cathedral, and the reception is at a hotel on Fifth Parade with an orchestra and an ice swan that cost more than your car. ${theParty}`],
    ['occ:birthday', `[sixty?{boss.name} is sixty, or says {boss.he} is,|{boss.name} has a birthday,] and the party is in the back room of a restaurant that closes to the public for the night. There will be veal. There will be a speech. There will be a second speech by a man who wasn't asked. ${theParty}`],
    ['occ:anniversary', `{boss.name} has been married thirty years, which in this life is a miracle on the order of the loaves and fishes, and the party is at {boss.his} house, with the whole outfit and their wives, and a cake the size of a hubcap. ${theParty}`],
  ],
  auto: (s) => (s.you.wealth > s.n('cost') * 10 ? 'big' : 'right'),
  answers: {
    big: {
      say: '"Something people will talk about. Something with ribbon."', hint: '{big}. More than men of your rank give.', cost: ['cost', 0.25],
      does: [new Standing(3), new Esteem('boss', 'generous', 6), new Slight((s) => crew(s.w, s.you, (q) => q.rank === s.you.rank).slice(0, 3), 'jumped_the_line', 3)],
      ends: `On Monday {boss} stopped beside your chair at the club and put a hand on the back of it, and walked on, whistling. That was the whole thank-you. A few men of your rank noticed the hand. One of them has been eating his cigar since.`,
    },
    right: {
      say: '"The right amount. Not a dollar more, not a dollar less."', hint: '{cost}. Correct.', cost: 'cost',
      ends: `You gave the right amount, in a plain envelope, and danced with [mate?{boss}'s {mate.kin} {mate}, who dances well and talks the whole time about {mate.his} grandchildren and {mate.his} feet|an aunt of somebody's, who dances well and talks the whole time about her grandchildren and her feet]. Nobody noticed you at all, which is the purpose of the right amount.`,
    },
    gift: {
      say: '"Not money. Something personal, from the heart."', hint: 'A risk: a gift is remembered either far better or far worse than money.',
      goes: [
        { odds: (s) => 0.5 + s.you.skills.cunning / 60, does: [new Esteem('boss', 'generous', 10), new Standing(2)], ends: gifts },
        { does: [new Slight('boss', 'cheap', 6), new Standing(-2)], ends: poorGift },
      ],
    },
  },
});

// ---------------------------------------------------------------- the gold watch

const goldWatch = scene('gold_watch', {
  mood: 'light', size: 0.45,
  needs: ['a capo over him'],
  formula: EVENT,
  art: 'table', every: 60, weight: (s) => (bossOf(s.w, s.you) && capoOf(s.w, s.you) && s.you.standing >= 20 ? 1.4 : 0),
  cast: {
    boss: new Over('boss'), capo: new Over('capo', { also: (q, _c, x) => q.id !== Number(x.boss) }),
    father: new Close([RING.parents], { sex: 'm', optional: true, anywhere: true, never: [], age: [16, 120] }),
    son: new Close([RING.children], { sex: 'm', optional: true, anywhere: true, never: [], age: [0, 120] }),
  },
  title: 'A gift from the head of the table',
  words: `At the Sunday table, in front of everybody, with the gravy still going round, {boss.name} took a gold watch out of {boss.his} waistcoat and handed it to you, for the thing last month, the one that went well. The whole table applauded. {capo.name}, your capo, who planned the thing last month, applauded too. {capo.He} applauded the longest. {capo.His} smile had a lot of teeth in it.`,
  answers: {
    share: {
      say: `"It was {capo}'s plan. I just carried the bag."`, hint: 'Humble. Your capo will love you. The boss may wonder why you contradicted him.',
      does: [new Bond('capo', 'spoke_for', 14), (s) => { const b = s.p('boss')!; if (isAlive(b) && feel(s.w, b.id, s.you.id).respect < 20) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'overruled', w: 4 }); }],
      ends: `{capo} looked at you across the table the way a {capo.man} looks at somebody who's done {capo.him} a favour {capo.he} didn't expect and can't repay. {boss} smiled and said a {you.man} who knows who to thank will go far. You still have the watch. It loses a minute a day. You've decided that's a joke.`,
    },
    take: {
      say: `"Thank you. I won't forget this."`, hint: 'You keep the watch and the credit. Your capo keeps {capo.his} thoughts.',
      does: [new Standing(3), new Slight('capo', 'jumped_the_line', 12)],
      ends: `You wear it on Sundays. {capo} has started giving you the jobs nobody wants, on the nights nobody wants them, and every time {capo.he} sees you {capo.he} says what a beautiful watch it is. {capo.He} says it like a man pricing a coffin.`,
    },
    father: {
      say: `"I'll give it to my father. It was his kind of work before it was mine."`, hint: 'A graceful answer. Old men at the table will like it.',
      does: [new Esteem('boss', 'humble', 6), new Bond('capo', 'humble', 6), new Name('honour', 2)],
      goes: [
        { when: 'father', ends: `Your father wore the watch [catholic?to Mass|everywhere] for the rest of his life, and showed it to anybody who stood still long enough, and never once said what it was for. When he died it came back to you in a handkerchief, still ticking, and [son?you'll give it to your boy|you'll hang on to it].` },
        { ends: `Your father's dead. You put the watch on his stone and left it there, and by morning it was gone, the way things go in a cemetery. The old men at the table loved that story. They've told it so often there's a priest in it now.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- an errand out of town

const outOfTown = scene('out_of_town', {
  mood: 'plain', size: 0.5,
  needs: ['a boss over him'],
  formula: new Order('boss'),
  stamp: 'AN ERRAND', art: 'car', every: 60, weight: (s) => (bossOf(s.w, s.you) && s.you.standing >= 15 ? 1.3 : 0),
  cast: {
    boss: new Over('boss'),
    place: new NotePart(({ w, rng }) => { const y = year(w); return y < 1959 && y >= 1946 ? 'Havana' : y < 1945 ? rng.pick(['Chicago', 'Hot Springs', 'Saratoga']) : y < 1980 ? rng.pick(['Las Vegas', 'Miami', 'Chicago']) : rng.pick(['Atlantic City', 'Miami', 'Montreal']); }),
    cost: costs(1500),
  },
  title: 'To {place}',
  words: `{boss.name} wants somebody to go to {place} and sit at a table with some people from other cities, and listen, and say very little, and come back and tell {boss.him} everything. Somebody whose face nobody down there knows. Somebody who can sit at a table and not fidget with the sugar. {boss.He}'s asked you. The hotel room is paid for. Everything else is up to you, including the tie.`,
  answers: {
    listen: {
      is: 'do', say: `"I'll go, keep my mouth shut, and come back."`, hint: 'Exactly what you were asked. Your boss will learn what you learn.',
      does: [new Standing(3), new Esteem('boss', 'trusted_with', 6)],
      ends: `You sat at a table in {place} for three days with men from five cities and said nearly nothing. On the train home you wrote it all down from memory on hotel paper and gave it to {boss}, who read it twice, burned it in the ashtray, and looked at you like {boss.he} was seeing you for the first time.`,
    },
    impress: {
      is: 'more', say: `"I'll go. And I'll make friends. Everybody likes me."`, hint: '{cost} spent where it shows. Men from other cities will know your name.', cost: 'cost',
      does: [new Standing(5)],
      goes: [
        { odds: 0.7, does: [new Esteem('boss', 'trusted_with', 10), new Name('cunning', 2)], ends: `You picked up every check in {place} for three days. By the second night the man from Chicago was calling you by your first name, and on the last day he said if you ever needed anything in his city, you only had to ask. {boss} said, when you told {boss.him}, "Good." From {boss}, that's a speech.` },
        { does: [new Slight('boss', 'careless', 6), new Heat(4)], ends: `You spent like a capo in {place} and somebody noticed, and the somebody was a man from the Justice Department with a camera, in the lobby, behind a newspaper with two holes in it. There's a photograph of you now, in a file, with men from five cities. {boss} has seen it. {boss.He} didn't say a word. {boss.He} just asked if you liked the weather down there.` },
      ],
    },
    send: {
      is: 'dodge', say: `"Send somebody else. I'm needed here."`, hint: 'You stay home. Somebody else sits at the table, and is remembered.',
      does: [new Slight('boss', 'waited', 6)],
      ends: `{boss} sent a man from the other side of the outfit, who came back from {place} with a tan and a story about a man from Detroit that he tells at the club every Friday. Your boss laughs every time, and looks at you while {boss.he} does.`,
    },
  },
});

// ---------------------------------------------------------------- the boss's boy

const bossSon = scene('boss_son', {
  mood: 'plain', size: 0.4,
  formula: EVENT,
  stamp: 'A REQUEST', art: 'car', every: 72,
  weight: (s) => { const b = bossOf(s.w, s.you); return b && b.children.some((id) => { const q = s.w.people[id]; return isAlive(q) && q.sex === 'm' && age(s.w, q) >= 18 && age(s.w, q) <= 30; }) ? 1.4 : 0; },
  cast: { boss: new Over('boss'), son: new Close([RING.children], { to: 'boss', sex: 'm', age: [18, 30], never: [] }) },
  title: `{boss}'s boy`,
  words: `{boss.name} wants {boss.his} son {son} to learn the business properly, from the street up, and {boss.he}'s decided the street {son} should learn it on is yours. {son} is {son.age}, drives a car you couldn't afford at his age, wears a camel coat indoors, and has opinions. {boss} said, "Treat him like anybody else." Nobody in history has ever meant that sentence.`,
  answers: {
    hard: {
      say: `"Like anybody else, then. He starts at the bottom, with a mop."`, hint: 'He learns. He may resent it. His {boss.father} may not like the way he learns.',
      goes: [
        { odds: 0.6, does: [new Esteem('son', 'stood_up', 12), new Esteem('boss', 'stood_up', 8), new Learns('son', 'nerve', 2)], ends: `You had {son} collecting on the worst street you've got, in the rain, for three months. He complained the first month, stopped in the second, and in the third he came back with a cut on his cheek and the whole envelope, and a story about a dog. His {boss.father} hasn't stopped talking about it. {boss.He} tells it at dinner.` },
        { does: [new Wound('son', 'shamed', 12), new Slight('boss', 'shamed', 8)], ends: `{son} lasted two weeks on the street before he told his {boss.father} what you had him doing, crying, in the camel coat. His {boss.father} said nothing to you about it. {boss.He} said nothing to you about anything for a month, and when {boss.he} did speak {boss.he} asked how [a mother living?your mother was|the family was].` },
      ],
    },
    soft: {
      say: `"{son} rides with me. Nothing dangerous. He can hold the coats."`, hint: 'Safe for everybody. He learns nothing, and knows it.',
      does: [new Bond('son', 'was_there', 4)],
      ends: `{son} rode with you for a year, and you taught him which restaurants not to eat in and which judges like the opera. He calls you "[a man?Uncle|Auntie]" now. When he's boss, and he will be, he'll remember you as the {you.man} who drove him around and let him pick the radio.`,
    },
    teach: {
      say: `"I'll teach him myself. Everything I know."`, hint: 'You take him under your wing. If he rises, he rises remembering you.',
      does: [new Mentored('son', 'mentored', 16), new Bond('son', 'mentored', 16), new Standing(2)],
      ends: `You taught him everything: how to count, how to listen, how to sit in a room so people tell you things, how to take a compliment without checking his pockets. He's quick. He's quicker than his {boss.father}, and his {boss.father} knows it, and doesn't love it. Some night, years from now, he'll sit at the head of the table, and the first thing he'll think, when there's trouble, is what you would have done.`,
    },
  },
});

export const BOSS_CARDS = [takeFall, tribute, goldWatch, outOfTown, bossSon];
