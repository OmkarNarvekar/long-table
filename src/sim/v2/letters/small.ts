// The letters of the first years, when he has a few friends and a step to sit on. The four early choices are beside their mechanic (small.ts).
import { murder } from '../../acts';
import { Result } from '../../cards/results';
import { addWords } from '../../cards/say';
import { sayPerson } from '../../directors/parts';
import { remember } from '../../world';
import { addFriend, gameOf, scrap, storyLine, takeIn } from '../small';
import { join, setTier } from '../gangs';
import type { Collector } from '../types';
import { boss, cap, cred, era, heeds, isAlive, known, lean, lim, me, members, mine, orgOf, pay, raise, skill, type World } from '../kit';
import { asWritten, bossIn, Esteem, EVENT, him, Invited, letters, Maybe, Money, named, Nerve, Noise, NotePart, Owes, Reckoning, Shame, Slight, type Stage, Story, sum, Talk, them, Wound } from './kit';

const letter = letters({ stamp: 'THE STEP', art: 'street' });
/** Somebody who was set up by having a crate left where he sleeps. */
class Betrayed extends Result {
  constructor(private readonly who: number) { super(); }
  run(s: Stage) { remember(s.w, this.who, s.you.id, { kind: 'betrayal', act: 'set_up', w: 30 }); }
}
/** They will come and look for him, in so many days. */
const hunted = (days: number) => (s: Stage) => { const o = s.p('who')?.outfitId; if (o !== null && o !== undefined) gameOf(s.w).hunted = { by: o, due: s.w.day + days }; };
const asked = (stage: 1 | 2) => (s: Stage) => { const o = s.p('who')?.outfitId; if (o !== null && o !== undefined) gameOf(s.w).invited = { from: o, stage, since: s.w.day }; };
const settled = (s: Stage) => { const g = gameOf(s.w); if (g.crate) g.crate.stage = 3; };


// ---- the man who collects
/** What he was told, so that the step knows where it stands with him. */
const collect = (how: string) => (s: Stage) => { gameOf(s.w).collector = { who: s.n('who'), from: s.n('from'), sum: era(s.w, 15), day: s.w.day, months: 0, how } satisfies Collector; };
const finished = (s: Stage) => { gameOf(s.w).collector!.done = s.w.day; };
const hunt = (days: number) => (s: Stage) => { gameOf(s.w).hunted = { by: s.n('from'), due: s.w.day + days }; };
const ran = (stage: 0 | 1) => new Invited('from', stage);

// ---- whose crate was it
const kidsOf = (w: World) => w.outfits[gameOf(w).kids!];
const found = (done: string) => (s: Stage) => { gameOf(s.w).crate = { owner: s.n('who'), what: String(s.x.what), found: s.w.day, stage: 1, done }; };
const stage = (n: number) => (s: Stage) => { gameOf(s.w).crate!.stage = n; };
addWords({
  /** What happened to whoever leads the boys across the street. */
  v2bed: (s) => { const b = boss(s.w, kidsOf(s.w)); return b ? `${sayPerson(s.c, b, 'full')} was in bed for a fortnight.` : ''; },
  v2quiet: (s) => s.w.people[gameOf(s.w).friends[0]?.id]?.first ?? 'Somebody',
  /** How the fight went. */
  v2fought: (s) => String(s.x.fought ?? ''),
  v2more: (s) => String(s.x.more ?? 0),
});

// ---- both sides of the street
const kidsUp = (s: Stage) => { const k = kidsOf(s.w); return !!k && !k.dissolved; };
/** Whoever leads them, kept for the words before anything is done to him. */
const leader = (s: Stage) => { const b = boss(s.w, kidsOf(s.w)); if (b) s.x.head = b.id; };
const aGang = (s: Stage) => { const o = mine(s.w)!; setTier(s.c, o, 3); storyLine(s.w, `${cap(o.name)} is a street gang.`); raise(s.c, 'v2_habit', { q: 'money' }); };
const fight = (s: Stage) => { s.x.fought = scrap(s.c, gameOf(s.w).kids!); };
const corner = (s: Stage) => { known(s.w, mine(s.w), 0, -4); };
const LET_THEM = 'You let them have the corner for a night. It was cold out there, and by midnight they had gone home as well.';

// ---- being asked to step aside
const pull = (s: Stage) => { const p = s.p('who')!, o = mine(s.w)!; return members(s.w, o).filter((q) => q.id !== p.id && q.id !== s.w.player.charId).reduce((n, q) => n + heeds(s.w, q, me(s.w)) - heeds(s.w, q, p), 0); };
const asked2 = (s: Stage) => { gameOf(s.w).asked = s.w.day; };
const stood = [new Shame('who', 'stood_up', 8), new Talk(1, 4)];
const stepDown = [(s: Stage) => {
  const { w } = s, o = mine(w)!, p = s.p('who')!;
  o.boss = p.id; p.rank = 'boss'; p.capo = undefined; me(w).rank = 'associate'; me(w).capo = p.id; gameOf(w).leader = p.id; for (const q of members(w, o)) if (q.id !== p.id) q.capo = p.id;
}, new Owes('who', 'stood_aside', 12)];
const CHAIR = `{who.full} has the chair. {who.He} sat in it for a minute, moved it a foot to the left, and asked you what you usually did on a Monday.`;

// ---- somebody who asks to join
const STRANGER = `{who.He} has been across the street for two days, looking at your step. Today {who.he} came over. {who.He}'s called {who.full}, {who.he}'s {who.age}, and {who.he} has {who.his} other shirt in a paper bag. {who.He}'d heard there was somebody here. {why} None of you has ever seen {who.him} before.`;
const GONE = '{who.He} had gone by the time you looked up.';
const RUNS = `{who.He} can run. {who.He} sat at the end of the step, then in the middle of it, and by the end of the week somebody had given {who.him} a name you can't print.`;
const offStep = (s: Stage) => { const p = s.p('who'); return !mine(s.w) || !isAlive(p) || p!.outfitId !== null; };
const came = (s: Stage) => { (gameOf(s.w).gang ??= {}).stranger = true; };
const enlist = [came, (s: Stage) => {
  const { w } = s, p = s.p('who')!;
  join(s.c, mine(w)!, p); addFriend(s.c, p); if (s.x.kind === 'sent') p.turned = { by: gameOf(w).cop ?? p.id, outfit: null, since: w.day };
}, new Owes('who', 'took_me_in', 14), new Story('{who.full} came and asked to join.')];
const atNine = (s: Stage) => { (gameOf(s.w).gang ??= {}).night = true; };
const needOutfit = (s: Stage) => (mine(s.w) ? undefined : {});

export const SMALL_LETTERS = [
  letter('v2_collector', {
    formula: EVENT,
    cast: { who: him(), from: named(), truth: new NotePart(() => 'bluff'), take: sum(180) },
    title: ['The man in the good coat', 'Two dollars from everybody', '{who.He} does the whole street on a Friday'],
    words: `{who.full} comes round on Fridays in a coat with a velvet collar, and every shop on the street gives {who.him} something out of the till. The baker gives {who.him} a cake as well. {who.He} says {who.he}'s with {from}, and {who.he} says it often. This Friday {who.he} put {who.his} hand on your shoulder. "You boys have been busy," {who.he} said. "Fifteen a month. It's insurance." {who.His} nails were very clean. {who.He}'d like to hear by the end of the week.`,
    auto: 'pay',
    answers: {
      pay: { say: '"Fifteen. Sure."', hint: '{who.He} goes away happy. You see where {who.he} goes next, and how {who.he} does it.', does: [collect('pay'), new Story('You started paying {who.full}.')], ends: `{who.He} counted it with one thumb. You walked behind {who.him} for the rest of the afternoon, forty yards back. Twenty-six shops, and {who.he} writes it all down in a school exercise book.` },
      above: {
        say: 'Find out who is above {who.him}, and go there', hint: `If {who.he} is what {who.he} says, somebody will be glad of your manners. You'll owe them.`, does: [collect('above'), finished, new Story(`You went over {who.full}'s head.`)],
        goes: [
          { when: 'truth:real', does: [new Esteem(bossIn('from'), 'honoured_me', 10), ran(1)], ends: `{who.He} was theirs. A man with a toothpick heard you out in the back of a shop, and said that you had been well brought up. {who.full} takes ten from you now. The man with the toothpick has written your name down.` },
          { does: [new Talk(4, 4), new Owes(bossIn('from'), 'friends', 14), ran(1)], ends: [['truth:bluff', `They had never heard of {who.him}. There was a silence, then somebody laughed so much that he had to be given water. {who.full} has moved to another city. They'd like to see you again.`], ['!truth:bluff', `{who.He} used to be theirs. {who.He}'d been told to stop in the spring. "You did right to come," the man said, and asked how old you were.`]] },
        ],
      },
      rob: {
        say: 'Take the bag off {who.him}, in daylight', hint: 'The whole street will see it. So will whoever {who.he} is with.',
        does: [collect('rob'), finished, new Noise('jobs', 12), new Story('You robbed {who.full} on a Friday afternoon.'), (s) => { const g = gameOf(s.w); g.hunted = s.x.truth === 'real' ? { by: s.n('from'), due: s.w.day + 25 } : undefined; }, new Shame('who', 'robbed_him', 20)],
        goes: [
          { odds: (s) => 0.55 + (skill(s.you, 'nerve') - 8) * 0.03, does: [new Talk(12, 6), new Money('take', 1, `a collector's bag`)], ends: `It took nine seconds. {take}, a clean handkerchief and the exercise book. The baker had come out to look. He went in again, and put a cake in the window with nobody's name on it.[truth:real? By dark there was a car at the end of the street with its lamps off.|]` },
          { does: [new Talk(12, -4), (s) => { s.you.health = Math.max(35, s.you.health - 15); }], ends: `{who.He} was quicker than the coat. {who.He} broke your nose with the bag, in front of the whole street, then {who.he} fixed {who.his} cuffs. People will be talking about it anyway: nobody had ever tried.` },
        ],
      },
      outlast: {
        say: '"I run a shop now. Talk to my mother."', hint: 'Honest and slow, and {who.he} may break a window.',
        does: [collect('outlast'), finished, (s) => { lean(s.w, mine(s.w), 8); }, new Talk(1, 5), new Story('You told the collector to talk to your mother.')],
        goes: [
          { when: 'truth:real', does: [(s) => { pay(s.w, -Math.min(me(s.w).wealth, era(s.w, 20)), 'a new window'); }], ends: '{who.He} talked to your mother. She gave {who.him} coffee and her opinion. There was a brick on Monday, and a new window on Tuesday, and {who.he} has started to walk past on the other side.' },
          { ends: '{who.He} talked to your mother. {who.He} was in there an hour. {who.He} came out with a jar of peppers and has not been back.' },
        ],
      },
      vanish: {
        if: (s) => skill(s.you, 'nerve') >= 7,
        say: '{who.He} could stop coming', hint: 'You would never be able to say so to anybody.', does: [collect('vanish'), finished, new Nerve(-12)],
        goes: [
          { odds: (s) => 0.62 + (skill(s.you, 'nerve') - 8) * 0.03, does: [(s) => { murder(s.c, me(s.w), s.p('who')!, { reason: 'he collected on your street', place: 'on a stair, during the feast' }); }, new Talk(3, 8), ran(0), new Story('The man in the good coat stopped coming.')], ends: `On Friday nobody came. The Friday after, nobody came. The baker sent up a cake that you hadn't asked for, and would not take money for it, and would not look at you.` },
          { does: [(s) => { s.you.health = Math.max(30, s.you.health - 22); }, new Wound('who', 'tried_to_kill', 40), hunt(20)], ends: '{who.He} turned round. It was a stair, and it was dark, and you had thought about it so many times that you had left out the part where {who.he} turns round. You got away over a roof.' },
        ],
      },
    },
  }),
  // ---- whose crate was it
  letter('v2_crate', {
    formula: new Reckoning('who', 12),
    cast: { who: him(), from: named(), what: new NotePart(() => 'something'), kids: them(true), take: sum(420) },
    title: 'Whose crate was it?',
    words: `The third crate from the other night had something else in it. Under the straw there's {what}. Since Tuesday there have been two men going from door to door, asking very politely. They bought the barber a new chair. It belongs to {who.full}, of {from}. Your friends are all looking at it, and then at you.`,
    auto: 'back',
    answers: {
      back: { is: 'own', say: 'Take it back to {who.him} yourself', hint: 'With clean hands and your cap off. {who.He} will have a good look at you.', does: [found('back'), new Esteem('who', 'told_the_truth', 22), new Talk(5, 9), ran(1), new Story('You took it back to {who.full}.')], ends: `{who.He} looked at it, and {who.he} looked at you. {who.He} asked who had told you to come. "Nobody," you said. {who.He} gave you a cigar and lit it for you, and watched you try not to be sick. "Nobody," {who.he} said to the other man in the room. "You hear that?"` },
      sell: { is: 'run', say: 'Sell it tonight, for whatever it brings', hint: 'Real money, and a man who will never stop asking.', does: [found('sell'), new Money('take', 1, 'something out of a crate'), new Noise('jobs', 8), stage(2), new Story('You sold what was in the crate.')], ends: `{take}, from a man with one lamp who did not ask and would rather that you didn't say. It is more money than any of you has ever seen. The two men are still going from door to door.` },
      blame: {
        is: 'run', if: 'kids', say: 'Leave the crate where {kids} sleep', hint: 'They will be asked about it. It is a dirty thing to do, and it might hold.',
        does: [found('blame'), (s) => {
          const { w } = s, them = kidsOf(w), tb = boss(w, them);
          known(w, them, 0, -14);
          if (tb) { tb.health = Math.max(20, tb.health - 25); if (s.rng.chance(0.4)) { new Betrayed(tb.id).run(s); gameOf(w).crate!.stage = 2; } }
        }, new Story('You left the crate where somebody else would be blamed.')],
        ends: 'They found it on Thursday. {v2bed} You told each other that it was them or you. {v2quiet} did not say anything, and has gone home early three nights running.',
      },
      keep: { is: 'run', say: 'Put it back under the straw and say nothing', hint: 'Nobody knows. Four of you know.', does: [found('keep'), stage(2)], ends: 'You put the straw back, neatly. Everybody swore on something. One of them swore on his mother, who is a great talker.' },
    },
  }),
  // ---- whose crate was it
  letter('v2_crate2', {
    formula: asWritten(new Reckoning('who')),
    cast: { who: him(), cost: sum(300) },
    title: 'About that crate',
    words: `{who.name} has worked it out. {who.He} didn't send anybody: {who.he} came {who.self}, on foot, with a paper bag of figs, and sat down on your step in a two hundred dollar suit. "I'm not angry," {who.he} said. {who.He} ate a fig. "I was angry in the spring."`,
    auto: 'own',
    answers: {
      own: { is: 'own', say: '"It was us. What do we owe you?"', hint: '{who.He} came alone. That means something.', does: [settled, new Esteem('who', 'told_the_truth', 12), new Talk(5, 6), asked(1)], ends: `{who.He} said that you owed {who.him} one evening, some day. {who.He} didn't say which. {who.He} left the figs.` },
      pay: { is: 'own', say: `Put {cost} in {who.his} hand`, hint: 'It is less than it was worth, and {who.he} knows that you know.', cost: 'cost', booked: 'for a crate', does: [settled, new Esteem('who', 'told_the_truth', 12), new Talk(5, 6), asked(1)], ends: `{who.He} counted it, took half, and gave you back the other half with a fig on top.` },
      deny: { is: 'deny', say: '"What crate?"', hint: '{who.He} will look at you for a long time.', does: [settled, new Slight('who', 'lied_to', 14), new Talk(4, -6), hunted(40)], ends: `{who.He} folded up the bag and put it in {who.his} pocket, and thanked you for the seat.` },
    },
  }),
  // ---- somebody the outfit has robbed comes to collect
  letter('v2_hunted', {
    formula: asWritten(new Reckoning('head')),
    cast: { by: them(), head: new Maybe(), cost: sum(120) },
    title: [`You have been traced`, `They know where you live`, `Somebody has been asking for you by name`],
    words: [
      `The baker came out from behind the counter to tell you, and he never does that. There are men in his shop. They are {by}, and they've bought one roll between three of them, and they have been there since he opened. [head? {head.name} would like a word about something that used to be {head.his}.] Your friends have all gone quiet. Somebody will have to go in there.`,
      `Three men from {by} have been going up the street ringing every bell. They're polite, and they wipe their feet. They've described you quite well, except for the ears. [head? It's {head.name} who wants to know.] They are four doors away now, and somebody will have to go down to them.`,
      `It has been there since Sunday, and the men in it eat their lunch off the dashboard. They are {by}. [head? {head.name} is said to have asked how old you are, and to have laughed.] Your friends are taking turns at the window. Somebody will have to go out there.`,
    ],
    auto: 'sorry',
    answers: {
      sorry: { is: 'pay', say: 'Go out to them, with {cost} and an apology', hint: 'It costs you money and a red face.', cost: 'cost', booked: 'an apology', does: [new Talk(2, 1)], ends: [`The oldest of them counted it, and told you that you should have come on the first day, and that your collar was crooked. Then they went home.`, `You'd got as far as the second sentence when he held out his hand for the money. "That'll do," he said. "I've heard worse from bishops."`, `The man took off his gloves first. He said that you had a nerve, and that he'd had one too at your age, and to look after your knees.`] },
      hide: { is: 'run', say: 'Over the roofs, and stay with an aunt', hint: `Six weeks of somebody else's soup. They get bored.`, does: [(s) => { const g = gameOf(s.w); g.next = Math.max(g.next, s.w.day + 45); }, new Nerve(-8), new Noise('jobs', -8)], ends: ['It was cabbage, mostly. When you came back they had gone. So had some of the looks you used to get.', 'You slept on two chairs, with a clock over your head. They came every day for a month, your friends say, and then every Sunday, and then there was a day when nobody did.'] },
      stand: {
        is: 'stand', say: 'Sit on the step and look at them', hint: `If they come over it will hurt. If they don't, everybody will know.`,
        goes: [
          { odds: (s) => 0.45 + (skill(s.you, 'nerve') - 8) * 0.03, does: [new Talk(9, 9)], ends: ['You sat there from four until it was dark. Your friends came down one at a time and sat behind you. At nine they gave it up. As they went by, one of them touched his hat.', 'They came and stood in front of you, and you moved up to make room on the step. One of them laughed, and that was the end of it. The whole street had been at its windows.'] },
          { does: [new Talk(9, 3), (s) => { const g = gameOf(s.w); s.you.health = Math.max(g.chances > 0 ? 35 : 12, s.you.health - 30); if (g.chances) g.chances--; }], ends: `They came over to you. It wasn't personal, and they told you so while they did it. {Oldfriend} pulled you in by the collar afterwards.` },
        ],
      },
      join: { is: 'own', say: '"Who do I talk to about working for you?"', hint: 'They may even be pleased.', does: [new Invited('by', 2)], ends: `They looked at each other. One of the men moved a sandwich off a seat. "Come on, then," he said. "They'll want to see this."` },
    },
  }),
  // ---- the three things that make a gang
  letter('v2_stranger', {
    formula: EVENT,
    cast: { who: him(), why: new NotePart(() => 'He has eaten once since Sunday, and says so before you ask.'), kind: new NotePart(() => 'hungry') },
    title: [`Somebody you don't know`, `{who.He}'s been standing there since noon`, 'Is this the place?'],
    words: [
      [(s) => !gameOf(s.w).gang?.stranger, `${STRANGER} It is the first time that anybody has come to you who didn't grow up on the block.`],
      [(s) => !!gameOf(s.w).gang?.stranger, STRANGER],
    ],
    auto: 'yes',
    answers: {
      yes: { say: '"Can you run?"', hint: 'One more. {who.He} will cost you a share, and {who.he} comes with {who.his} own reasons.', goes: [{ when: offStep, ends: GONE }, { does: enlist, ends: RUNS }] },
      try: {
        say: `"Come back Thursday. We'll see."`, hint: 'You find out a bit about {who.him} first.',
        goes: [
          { when: offStep, ends: GONE },
          { when: 'kind:sent', odds: 0.7, does: [came, new Talk(0, 3)], ends: 'You had somebody walk behind {who.him} on Wednesday. {who.He} went in by the back door of the police station and came out eating a doughnut. On Thursday there was nobody on the step at all.' },
          { does: enlist, ends: RUNS },
        ],
      },
      no: { say: `"You've got the wrong street."`, hint: 'Fewer mouths.', goes: [{ when: offStep, ends: GONE }, { does: [came, new Talk(1, 0)], ends: '{who.He} said sorry and picked up the bag. {who.He} looked back twice.' }] },
    },
  }),
  letter('v2_gangnight', {
    settled: needOutfit,
    formula: EVENT,
    cast: { kids: them(true), head: him(true) },
    title: 'Both sides of the street',
    words: `You have a door, there are strangers who want to come in by it, and the greengrocer has begun saying {outfit} to people who ask. All of that has been noticed from across the street. [head? {head.full} has sent a boy over with a message, and the boy has learnt it by heart: there's one corner, and it's theirs, and {head.he}'ll be standing on it at nine.|Somebody has painted over your name in the night, and they will be on the corner at nine.]`,
    auto: 'all',
    answers: {
      all: { say: 'Everybody, at nine, down the middle of the road', hint: 'Fists, and whatever comes off a fence.', does: [atNine], goes: [{ when: kidsUp, does: [fight, aGang], ends: '{v2fought}' }, { does: [corner, aGang], ends: LET_THEM }] },
      two: {
        say: 'Two of you, with your hands empty', hint: 'Talk first. It takes more nerve than the other thing.', does: [atNine, leader],
        goes: [
          {
            odds: (s) => 0.4 + skill(s.you, 'presence') * 0.03,
            does: [(s) => { (gameOf(s.w).block ??= {}).line = s.w.day + 700; }, new Talk(4, 7), new Esteem((s) => [boss(s.w, kidsOf(s.w))], 'was_tested', 14), aGang],
            ends: 'You talked until the lamps went out, mostly about a girl that both of you had known. {v2lead.He} took the far corner and you took the near one, and you shook on it with the whole street hanging out of its windows.',
          },
          { does: [(s) => { s.you.health = Math.max(35, s.you.health - 14); }, aGang], ends: 'It takes more nerve, and it hurts more too. But you had walked over there with empty hands, and people saw that.' },
        ],
      },
      in: {
        say: [['kids', 'Ask them to come in with you'], ['!kids', 'Leave them the corner for tonight']],
        hint: [['kids', `They're your age and they fight well. Somebody would have to be second.`], ['!kids', 'You will want it back.']], does: [atNine, leader],
        goes: [
          {
            when: kidsUp, odds: (s) => lim(0.2 + cred(orgOf(s.w, mine(s.w)!)) / 90 + skill(s.you, 'presence') * 0.015, 0.1, 0.8),
            does: [(s) => { const them = kidsOf(s.w); s.x.more = members(s.w, them).length; takeIn(s.c, them, mine(s.w)!); }, aGang],
            ends: '{v2lead} laughed, and then saw that you meant it. "Who\'s in charge?" {v2lead.he} said. You looked at {v2lead.him}. "All right," {v2lead.he} said. That is {v2more} more of you.',
          },
          { when: kidsUp, does: [fight, aGang], ends: 'They thought about it. They thought that it was the funniest thing they had ever heard. {v2fought}' },
          { does: [corner, aGang], ends: LET_THEM },
        ],
      },
    },
  }),
  // ---- being asked to step aside
  letter('v2_aside', {
    settled: needOutfit,
    formula: EVENT,
    cast: { who: him() },
    title: 'They have been talking',
    words: `They were all there when you came in, and nobody was sitting down. {who.full} had been chosen to say it, and {who.he} said it to the stove. {who.He} thinks that somebody else should have a turn at the head of things. {who.He} thinks that it should be {who.him}.`,
    auto: 'talk',
    answers: {
      give: { say: 'Give {who.him} the chair', hint: 'You stay, and you keep your friends. It is {who.his} to get wrong.', does: [asked2, ...stepDown], ends: CHAIR },
      talk: { say: '"Which of you wants to say it to my face?"', hint: 'If they still respect you, that ends it.', does: [asked2], goes: [{ when: (s) => pull(s) > -10, odds: 0.75, does: stood, ends: 'Nobody did. One by one they sat down. Somebody put the coffee on.' }, { does: stepDown, ends: CHAIR }] },
      fight: {
        say: 'Take your coat off', hint: `You and {who.him}, in the yard. It's an old way of voting.`, does: [asked2],
        goes: [
          { odds: (s) => lim(0.5 + (skill(s.you, 'nerve') - skill(s.p('who')!, 'nerve')) * 0.05, 0.1, 0.9), does: stood, ends: 'It went on longer than either of you had meant it to. At the end you helped {who.him} up. {who.He} said that {who.he} had only been asking.' },
          { does: stepDown, ends: CHAIR },
        ],
      },
    },
  }),
];
