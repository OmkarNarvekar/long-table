// What is said at the table: a capo's complaint and the player's own, a hand that is offered, the news of a friend, the hat that goes
// round, and the turnings that change a man.
import { askBoss, asker, askOdds, mine, mineText } from '../../gripeletters';
import { bossWould, doFix, drugSide, fixesFor, gripeLine, rateOf, type FixKey } from '../../gripes';
import { settleHat } from '../../coolheat';
import { members } from '../../outfits';
import { friendBar, makeFriends } from '../../ties';
import { leanWay, turn, TURNING, wayOpen } from '../../turnings';
import { dollars, Later, ReasonPart, SumPart } from '../../directors/parts';
import { has } from '../../scenekit';
import { first, nm, numberWord } from '../../text';
import { isAlive, loyalty, P, remember } from '../../world';
import type { Answer } from '../card';
import { EVENT, Order } from '../formula';
import { Esteem, Slight } from '../results';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import { closed, CrewCard, deadOrAlive, not, note, them } from './kit';

// ---------------------------------------------------------------- a capo has something to say

const SETTLED = 'It had settled itself before the letter was opened.';
const askerOf = (s: Stage) => asker(s.c, s.x);
const heard: When = (s) => !!askerOf(s);
const pct = (n: number) => `${Math.round(n * 100)}%`;
addWords({
  crewrate: (s) => { const a = askerOf(s)!; return pct(rateOf(a.o, a.k.id)); },
  crewgripe: (s) => { const a = askerOf(s)!; return gripeLine(s.w, a.o, a.k, a.key); },
});
const gripeOf = (s: Stage) => { const a = askerOf(s); return a ? a.k.gripes?.[a.key] ?? 0 : 0; };
const fond = (s: Stage) => loyalty(s.w, askerOf(s)!.k.id, s.you.id) >= 45;
const SAYS: readonly (readonly [When, string])[] = [
  ['key:cut', `“I send {crewrate} up those stairs every month,” {who.he} says. “I been trying to think what comes back down.”`],
  ['key:outgrown', `“My guys ask me things,” {who.he} says. “They used to ask you. I'm just telling you, so you hear it from me.”`],
  ['key:war', `“I go to the funerals,” {who.he} says. “I stand there. The mother looks at me. What do I tell her it was for? You tell me and I'll tell her.”`],
  [['key:drugs', (s) => !!drugSide(s.w, s.p('who')!).hates], `“My father shook your hand,” {who.he} says, which isn't true, but you know what {who.he} means. “We had one rule in this house. One.”`],
  [['key:drugs', (s) => !drugSide(s.w, s.p('who')!).hates], `“There's a kid on my corner, nineteen, he's got a car I can't afford,” {who.he} says. “I looked in the window of it. It's got a little bar in it.”`],
  ['key:inside', `“{crewshe} came to my house,” {who.he} says. “With the kids. I gave {crewher} what I had on me. I had eleven dollars on me.”`],
];
const TAILS: readonly (readonly [When, string])[] = [
  [(s) => gripeOf(s) >= 32, `It has been like this a long time, and {who.he} is past being polite about it.`],
  [[(s) => gripeOf(s) < 32, fond], `{who} is fond of you, and it took {who.him} a month to bring it up.`],
  [[(s) => gripeOf(s) < 32, not(fond)], `{who} has said it to other people first.`],
];
const gripeAsk = new CrewCard('gripe_ask', {
  formula: EVENT, stamp: 'YOUR TABLE', art: 'door', waits: null, domain: 'table', gone: SETTLED,
  cast: { who: them(), key: new ReasonPart(['cut', 'outgrown', 'war', 'drugs', 'inside']) },
  title: '{who} has something to say',
  words: [
    ...SAYS.flatMap(([key, said]) => TAILS.map(([tail, after]) => [[heard, key, tail], `{crewmonth}. {who.full} waits until the others have gone and then doesn't go. ${said} {crewgripe} ${after}`] as const)),
    [not((s) => !!askerOf(s)), SETTLED],
  ],
  answers: { no: { say: 'Leave it', ends: SETTLED } },
  auto: (s) => { const a = askerOf(s); return a ? bossWould(s.c, a.o, s.you, a.k, a.key) : 'no'; },
}, {
  answers: (s) => {
    const a = askerOf(s);
    if (!a) return gripeAsk.def.answers;
    return Object.fromEntries(fixesFor(s.w, a.o, a.k, a.key).map((f): [string, Answer] => [f.key, {
      say: f.label, hint: f.hint, if: () => !f.bar,
      does: [(t) => { const m = askerOf(t); t.x.out = m ? doFix(t.c, m.o, m.k, m.key, f.key as FixKey) : SETTLED; }], ends: '{crewout}',
    }]));
  },
});

// ---------------------------------------------------------------- his own complaint

const mineOf = (s: Stage) => mine(s.c, s.x);
const aggrieved: When = (s) => !!mineOf(s);
addWords({
  crewmine: (s) => {
    const m = mineOf(s)!, said = mineText(s.w, m.o, m.k, m.b, m.key);
    return s.holds('a nephew') ? said : said.replace('what your nephew was carrying', 'what one of your own was carrying');
  },
  crewaskodds: (s) => { const m = mineOf(s)!; return pct(askOdds(s.w, m.b, m.k)); },
});
const talk = (s: Stage) => {
  const m = mineOf(s)!;
  s.x.out = talkItOver(s, m);
};
/** Said to the other capos, over cards. */
function talkItOver(s: Stage, m: NonNullable<ReturnType<typeof mine>>): string {
  const { w } = s;
  const same = members(w, m.o).filter((y) => y.rank === 'capo' && y.id !== m.k.id && (y.gripes?.[m.key] ?? 0) >= 4);
  for (const y of same) { y.gripes![m.key] = Math.min(60, y.gripes![m.key]! + 9); remember(w, y.id, m.k.id, { kind: 'esteem', act: 'listened', w: 6 }); }
  const back = s.rng.chance(0.3);
  if (back) remember(w, m.b.id, m.k.id, { kind: 'slight', act: 'made_demands', w: 9 });
  return `${same.length ? `You said it over cards, as a joke. ${same.length === 1 ? `${nm(same[0])} didn't laugh, and stayed behind to help you put the chairs up.` : `${numberWord(same.length).replace(/^./, (q) => q.toUpperCase())} of the others didn't laugh.`}` : 'You said it over cards, as a joke. They laughed. It turned out they thought it was a joke.'}${back ? ` ${first(m.b)} has heard about it. ${first(m.b)} told you the joke back.` : ''}`;
}
const gripeMine = new CrewCard('gripe_mine', {
  formula: EVENT, stamp: 'YOUR CREW', art: 'table', waits: null, gone: SETTLED,
  cast: { key: new ReasonPart(['cut', 'outgrown', 'war', 'drugs', 'inside']), boss: new Later() },
  title: [['key:cut', 'What goes up the stairs'], ['key:outgrown', 'The front room'], ['key:war', 'Somebody else\'s war'], ['key:drugs', 'The one rule'], ['key:inside', 'The envelopes']],
  words: [
    [aggrieved, `{crewmonth}. {crewmine} Your men have started bringing it up. They bring it up when they think you're not listening, a little louder than they need to.`],
    [not((s) => !!mineOf(s)), SETTLED],
  ],
  answers: {
    ask: {
      if: aggrieved, say: 'Take it to {boss}', hint: 'About {crewaskodds} that {boss.he} listens. What {boss.he} does about it is up to {boss.him}.',
      goes: [{ when: aggrieved, does: [(s) => { s.x.out = askBoss(s.c, mineOf(s)!); }], ends: '{crewout}' }, { ends: SETTLED }],
    },
    talk: {
      if: [aggrieved, 'capos in his outfit'], say: 'Say it to the other capos', hint: 'The ones who feel the same will feel it more. It may get back to {boss}.',
      goes: [{ when: aggrieved, does: [talk], ends: '{crewout}' }, { ends: SETTLED }],
    },
    quiet: {
      say: [[aggrieved, 'Say nothing'], [not((s) => !!mineOf(s)), 'Leave it']], hint: [[aggrieved, 'It costs nothing, and it doesn\'t go away.']],
      goes: [{ when: aggrieved, ends: 'You said nothing. You paid for the coffee, and left too big a tip.' }, { ends: SETTLED }],
    },
  },
  auto: 'ask',
}, {
  derive: (c) => { const p = c.w.people[c.w.player.charId], o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; return { boss: o?.boss ?? '' }; },
});

// ---------------------------------------------------------------- a hand is offered

const barOf = (s: Stage) => friendBar(s.w, s.you, s.p('who')!, true);
const shy: When = (s) => !!barOf(s);
const tieOffer = new CrewCard('tie_offer', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 60,
  cast: { who: them() },
  title: '{who} offers you {who.his} hand',
  words: `{crewmonth}. {who.full} found you after the others had gone and said it plainly. Over the months you have been through enough together that {who.he} does not think of you as one of the crowd. {who.He} wants it understood, by the two of you and by anyone who asks, that {who.he} is your friend. A {you.man} can keep only a few. {who.He} is asking to be one of yours, and offering you a place among {who.theirs}.`,
  answers: {
    yes: {
      say: 'Take {who.his} hand', hint: 'A friend will not plot against you, will tell you what {who.he} hears, and works better at your side. {who.He} will also be told, when you fall out.',
      goes: [
        { when: shy, ends: 'It was not to be, after all.' },
        { does: [(s) => { makeFriends(s.c, s.you, s.p('who')!); }], ends: `You shook {who}'s hand, and then you did not let go of it at once. That is how it was done.` },
      ],
    },
    later: {
      if: shy, say: 'Shake {who.his} hand, and say there is time', hint: 'Nothing is agreed, and nobody is offended.',
      does: [(s) => { (s.w.player.cool ??= {})[`tie:${s.p('who')!.id}`] = s.w.day + 150; }],
      ends: `You shook it, and {who} said there was no hurry. Then nobody could think of anything to say, and {who.he} asked you who had won the fight.`,
    },
    no: {
      say: 'Thank {who.him}, and say you do not make friends in this business', hint: '{who.He} will understand. {who.He} will also remember that {who.he} asked.',
      does: [new Slight('who', 'turned_down', 3)], ends: `{who} nodded, and finished {who.his} drink. It was not mentioned again.`,
    },
  },
  auto: (s) => (!barOf(s) ? 'yes' : 'no'),
}, { shut: (s, key) => (key === 'yes' ? closed(barOf(s)) : undefined) });

// ---------------------------------------------------------------- news of a friend

addWords({ crewwhy: (s) => String(s.x.why ?? '') });
const tieNews = new CrewCard('tie_news', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 30,
  cast: { who: deadOrAlive(), what: note('rival') },
  title: [['what:broken', '{who} is no friend of yours now'], ['what:died', '{who} is dead'], ['!what:broken,died', '{who} and you are rivals']],
  words: [
    ['what:broken', `{crewmonth}. {crewwhy} {who.full} used to be one of the three or four people you could say anything to. You will pass each other at the club, and it will be civil. It will be nothing else.`],
    ['what:died', `{crewmonth}. {who.full} is dead. {who.He} was a friend, which is a thing a {you.man} has few of in this business, and now you have one fewer.`],
    ['!what:broken,died', `{crewmonth}. It has come to this: everybody who sits at the table knows that {who.full} and you are rivals. Nobody says it. They look at the two of you, and at the door, and at the money. {who.He} will not work beside you, and {who.he} will watch what you do. You will do the same.`],
  ],
  answers: { ok: { say: 'Go on' } },
});

// ---------------------------------------------------------------- the hat

const HAT_GONE = 'It was settled before the letter was opened.';
const stale = (s: Stage) => { const o = s.w.outfits[Number(s.x.o)], b = P(s.w, Number(s.x.boss)); return !o || !!o.dissolved || !b || !isAlive(b); };
const going: When = (s) => !stale(s);
const half = (s: Stage) => Math.round(s.n('share') / 2);
addWords({
  crewhalf: (s) => dollars(Math.min(half(s), Math.max(0, s.you.wealth))),
  crewput: (s) => dollars(s.n('put')),
});
const WHY: Record<string, string> = {
  law: 'The task force has been through the neighbourhood twice, and a third of the outfit has been to the same barber, so as not to be alone.',
  heat: 'The papers have found the outfit, and the precincts have started to remember faces.',
  wanted: 'There is a man downtown with a photograph of the boss on his desk, and he has stopped being polite about it.',
};
const NATURE: Record<string, string> = {
  greedy: ' {boss} counts a hat the way {boss} counts everything.',
  coward: ' {boss} wants it done this week, and does not say why.',
  proud: ' {boss} has not enjoyed asking, and has made that clear.',
  none: '',
};
const RESULT = '[ok:1? The Department took it, and the heat on the outfit has gone down.|The Department took it, and nothing came of it.]';
/** What goes in, what is remembered of it, and what the Department does with the lot. */
function give(sum: (s: Stage) => number, feels: Esteem | Slight, ends: string): Answer['goes'] {
  return [
    {
      when: going, is: feels instanceof Esteem ? 'do' : 'dodge',
      does: [(s) => {
        const put = sum(s);
        s.you.wealth -= put;
        if (put > 0) (s.w.ledger ??= []).push({ day: s.w.day, line: 'put into the hat for the Department', amount: -put });
        s.x.put = put;
      }, feels, (s) => { s.x.ok = settleHat(s.c, s.w.outfits[Number(s.x.o)], s.p('boss')!, s.n('pot') + s.n('put'), s.n('skim')).ok ? 1 : 0; }],
      ends: `${ends} ${RESULT}`,
    },
    { ends: HAT_GONE },
  ];
}
const nothing = give(() => 0, new Slight('boss', 'refused_the_hat', 7), 'You put nothing in. {boss} said nothing either, which was louder.')!;
const hatPass = new CrewCard('hat_pass', {
  formula: new Order('boss'), stamp: 'A MATTER', art: 'paper', waits: null, gone: HAT_GONE,
  cast: { boss: them(), why: new ReasonPart(['law', 'heat', 'wanted']), share: new SumPart(() => 0), put: new SumPart(() => 0), ok: note(0), nature: note('none') },
  title: 'The hat is going round',
  words: [
    ...Object.entries(WHY).flatMap(([why, said]) => Object.entries(NATURE).map(([nature, tail]) =>
      [[going, `why:${why}`, `nature:${nature}`], `{crewmonth}. ${said} {boss.full} has asked every made man to put something in a hat, for envelopes through the Department. Your share, by your place, is {share}.${tail} Somebody will remember who put in what.`] as const)),
    [stale, HAT_GONE],
  ],
  answers: {
    full: {
      if: going, say: 'Put in your share', hint: '{share}. {boss} will think well of it.',
      goes: give((s) => Math.min(s.n('share'), s.you.wealth), new Esteem('boss', 'paid_the_hat', 5), 'You put in {crewput}. {boss} nodded, and did not write it down.'),
    },
    short: {
      if: going, say: [[(s) => s.you.wealth < half(s), 'Put in what you have'], [(s) => s.you.wealth >= half(s), 'Put in half']], hint: '{crewhalf}. It will be noticed, and so will the rest.',
      goes: give((s) => Math.min(half(s), Math.max(0, s.you.wealth)), new Slight('boss', 'refused_the_hat', 2), 'You put in {crewput}, which is not nothing, and which is not what was asked. {boss} looked at it for a while.'),
    },
    refuse: {
      say: [[going, 'Keep your hands in your pockets'], [stale, 'Leave it']], hint: [[going, 'Nothing out of your pocket. {boss.He} will remember it, and so will the men who did pay.']],
      goes: [{ ...nothing[0], is: 'refuse' }, nothing[1]],
    },
  },
  auto: (s) => (s.you.wealth >= s.n('share') ? 'full' : 'short'),
}, {
  derive: (c, x) => {
    const b = c.w.people[Number(x.boss)];
    return { nature: has(b, 'greedy') ? 'greedy' : has(b, 'coward') ? 'coward' : has(b, 'proud') ? 'proud' : 'none' };
  },
  shut: (s, key) => (key === 'full' && s.you.wealth < s.n('share') ? { req: dollars(s.n('share')) } : undefined),
});

// ---------------------------------------------------------------- how a man changes

const turning = (s: Stage) => TURNING[String(s.x.turn)];
addWords({ crewturntitle: (s) => turning(s).title, crewturn: (s) => turning(s).text(s.w, s.you) });
const turningCard = new CrewCard('turning', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 60,
  title: '{crewturntitle}',
  words: '{crewmonth}. {crewturn}',
  answers: {},
  auto: (s) => leanWay(s.c, s.you, turning(s)).key,
}, {
  answers: (s) => Object.fromEntries(turning(s).ways.map((way): [string, Answer] => [way.key, {
    say: way.label, hint: way.hint, if: (t) => wayOpen(t.you, way),
    does: [(t) => { turn(t.c, t.you, turning(t), way.key); }], ends: way.said,
  }])),
});

export const TABLE_LETTER_CARDS = [gripeAsk, gripeMine, tieOffer, tieNews, hatPass, turningCard];
