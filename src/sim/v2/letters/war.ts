// The letters of a war: who turns out, who is on the other side, who stands on your door, and what it leaves behind. What a war is stopped for
// is live, and is beside the board (warboard.ts).
import { murder } from '../../acts';
import { recordLoss } from '../../ops';
import { loyalty, remember } from '../../world';
import { TIERS } from '../data/tiers';
import { strike } from '../affiliates';
import { boss, era, known, leads, lim, me, members, mine, orgOf, raise, v2 } from '../kit';
import { crewLeads, push } from '../warboard';
import { SumPart } from '../../directors/parts';
import { asWritten, EVENT, Found, him, letters, Maybe, Money, note, Offer, Order, type Stage, sum, them } from './kit';

const usual = { stamp: 'THE WAR', art: 'car' };
const letter = letters(usual);
const warAt = (s: Stage) => s.w.wars.find((q) => q.id === s.n('war'));
const boardAt = (s: Stage) => v2(s.w).boards.find((q) => q.war === s.n('war'));
/** Your own boss. */
const don = () => new Found(({ w }) => boss(w, mine(w)), { stays: true });

// ---- called to another outfit's war
const deal = (s: Stage) => v2(s.w).deals.find((q) => q.gang === mine(s.w)!.id && q.to === s.n('to'));
const turnOut = (s: Stage) => {
  const { w, c } = s, o = mine(w)!, war = warAt(s)!, to = w.outfits[s.n('to')], ag = w.outfits[s.n('against')], d = deal(s);
  if (d) { d.leash = lim(d.leash + 15); d.war = true; }
  known(w, o, 6, 8); push(war, to, orgOf(w, o).hood, 6 * TIERS[orgOf(w, o).tier].weight); (ag.grudges ??= {})[o.id] = (ag.grudges[o.id] ?? 0) + 12;
  for (const p of members(w, o)) if (p.id !== w.player.charId && c.rng.chance(0.15)) p.health = Math.max(20, p.health - 25);
};
const change = (s: Stage) => {
  const { w, c } = s, o = mine(w)!, to = w.outfits[s.n('to')], ag = w.outfits[s.n('against')], d = deal(s);
  v2(w).deals = v2(w).deals.filter((q) => q !== d); strike(c, o, ag, { depth: 'record', leash: 55, war: true }); (to.grudges ??= {})[o.id] = (to.grudges[o.id] ?? 0) + 30;
  new Money('thanks', 1, '{against} said thank you').run(s); known(w, o, 5, -8);
};
const cold = (s: Stage) => { const d = deal(s); if (d) d.leash = lim(d.leash - 12); known(s.w, mine(s.w), 0, -6); };

// ---- somebody on the other side
const LEAD = '{who.full} is [how:an old friend?an old friend|your {how}], and is with the people you are fighting. ';
const top = (s: Stage) => leads(s.w, mine(s.w));
const family = (s: Stage) => !!s.n('blood') && String(s.x.code) !== 'any';

export const WAR_LETTERS = [
  letter('v2_morning', {
    formula: EVENT, domain: 'war',
    cast: { text: note() },
    title: ['The morning after', 'What came back', 'Coffee, and the news', 'Who is late for breakfast'],
    words: '{text}',
    answers: {
      ok: { say: 'Go and look at the board', ends: [] },
      less: { say: 'Only tell me the big things', does: [(s) => { for (const b of v2(s.w).boards) b.pace = 'big'; }], ends: [] },
    },
  }),
  letter('v2_called', {
    settled: (s) => (!mine(s.w) || !warAt(s) ? {} : undefined),
    formula: asWritten(new Order('to')),
    cast: { to: them(), against: them(), thanks: sum(250) },
    title: 'They are calling in what you owe',
    words: `{to} are at war with {against}, and a man has come to tell you what time to be ready. He has a list with your name on it, and there's a tick already beside it.`,
    auto: 'stall',
    answers: {
      go: { is: 'do', say: 'Turn out with everybody you have', hint: `They'll remember that you came. So will the other side.`, does: [turnOut], ends: 'You went in two cars and a bread van. It was mostly standing about in the cold next to people with guns. They fed you afterwards.' },
      stall: { is: 'dodge', say: 'Have a cold', hint: `You'll be a week late, and then another week.`, does: [cold], ends: `You had a cold. Your brother had one as well, and so did the man with the van. "There's a lot of it about," their man said, and wrote something down.` },
      switch: { is: 'refuse', say: 'Send the same list to the other side', hint: 'They would pay for that. You would have a new friend and an old one.', does: [change], ends: 'They gave you {thanks} and a very firm handshake, and somebody drove you home by a different road.' },
    },
  }),
  letter('v2_tie', {
    settled: (s) => (!mine(s.w) ? {} : undefined),
    formula: EVENT,
    cast: { who: him(), boss: don(), how: note() },
    title: '{who} is on the other side',
    words: [
      [top, `${LEAD}Everybody at the table knows it. They have stopped talking about {who.him} when you come in, which you had not asked them to do.`],
      [[(s) => !top(s), family], `${LEAD}Nobody has asked you to do anything about it, and nobody will. That isn't done here. They go quiet when you walk in instead, and somebody shuts a drawer.`],
      [[(s) => !top(s), (s) => !family(s) && !!s.n('blood')], `${LEAD}{boss.full} asked after {who.him} this morning. "You'll see {who.him} before we do," {boss.he} said. It wasn't quite a question.`],
      [[(s) => !top(s), (s) => !s.n('blood')], `${LEAD}{boss.full} says that you could get close to {who.him}. {boss.He} says that it is a pity, and {boss.he} says it very kindly.`],
    ],
    auto: 'aside',
    answers: {
      do: {
        if: (s) => !family(s), say: `"I'll see to it."`, hint: `You could reach where nobody else can. You'd have to live with it.`,
        goes: [
          { odds: 0.6, does: [(s) => { const p = s.p('who')!; murder(s.c, s.you, p, { reason: 'the war', war: s.n('war'), place: `in ${p.sex === 'f' ? 'her' : 'his'} own kitchen` }); recordLoss(s.w, s.n('war'), p); s.you.standing = Math.min(100, s.you.standing + 8); }], ends: '{who.He} put the coffee on when {who.he} saw who it was. You have not been able to drink coffee since.' },
          { does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'betrayal', act: 'tried_to_kill', w: 60 })], ends: `{who.He} looked at your hand in your coat, and then at you. "Go home," {who.he} said. "Go home, and I didn't see you."` },
        ],
      },
      warn: {
        say: 'Send word to stay indoors', hint: 'If it comes out, you warned the other side.',
        does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'debt', act: 'v2_warned_me', w: 35 })],
        goes: [
          { when: [(s) => !!boss(s.w, mine(s.w)) && !top(s)], odds: 0.3, does: [(s) => remember(s.w, boss(s.w, mine(s.w))!.id, s.you.id, { kind: 'betrayal', act: 'v2_warned_them', w: 18 })], ends: `The message got there. So did somebody else's nephew, who had been behind your boy in the queue.` },
          { ends: `{who.He} has stopped sitting by the window. That's all that you will ever hear about it.` },
        ],
      },
      bring: {
        say: 'Ask your friend to come over to you', hint: 'It might be yes. It might be a very bad evening.',
        does: [(s) => { s.x.came = loyalty(s.w, s.n('who'), s.you.id) + s.rng.int(-25, 25) > 32 ? 1 : 0; }],
        goes: [
          { when: (s) => !!s.x.came, does: [(s) => { const p = s.p('who')!, o = mine(s.w)!, bd = boardAt(s); p.outfitId = o.id; p.capo = s.you.rank === 'capo' ? s.you.id : o.boss; p.rank = p.rank === 'associate' ? 'associate' : 'soldier'; if (bd) bd.watched = lim(bd.watched + 4); }], ends: '{who.He} came over on the Sunday, with one suitcase. {who.He} knows where a good many people sleep.' },
          { does: [(s) => remember(s.w, s.n('who'), s.you.id, { kind: 'slight', act: 'tried_to_turn', w: 10 })], ends: `"You come over here," {who.he} said. You both laughed. Then you both stood there.` },
        ],
      },
      aside: { say: 'Say that you want no part of it', hint: [['people of his own', 'Your people will understand. Some of them will understand too well.'], ['!people of his own', 'Some of them will understand too well.']], does: [(s) => { const b = boss(s.w, mine(s.w)); if (b && !top(s)) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'v2_stood_out', w: 4 }); }], ends: `They've given you the books to look after until it is over. It's a warm room, and you hate it.` },
    },
  }),
  letter('v2_guards', {
    settled: (s) => (!boardAt(s) ? {} : undefined),
    formula: asWritten(new Offer('from')), domain: 'war',
    cast: { from: him(), doing: note(({ w }, so) => ((v2(w).boards.find((q) => q.war === Number(so.war))?.stake[Number(so.from)] ?? 0) > 20 ? 'well' : 'ill')) },
    title: '{from.full} is worried about you',
    words: `{from.He} wants to put four of {from.his} own men on your door, day and night. "If anything happened to you," {from.he} says, and doesn't finish it. [doing:well?{from.He} is doing well out of this war, and people have noticed that the ones who would end it are the ones without guards.|{from.He} looks as if {from.he} means it.] They would know when you sleep, and who comes.`,
    auto: 'mix',
    answers: {
      yes: {
        is: 'take', say: 'Have them in', hint: 'Much harder to reach. As long as that is what they want.',
        does: [(s) => { boardAt(s)!.guards.push({ of: s.you.id, from: s.n('from'), since: s.w.day }); remember(s.w, s.n('from'), s.you.id, { kind: 'esteem', act: 'trusted_me', w: 10 }); }],
        ends: 'There is one on the stairs who hums. By the end of the week you know all of the tunes.',
      },
      mix: {
        is: 'take', say: `Two of his, and two of somebody else's`, hint: `Safer, in one way. {from.He}'ll see what you mean by it.`,
        does: [(s) => { const { w } = s, b = boardAt(s)!, q = s.n('from'); b.guards.push({ of: s.you.id, from: q, since: w.day }); const y = crewLeads(w, mine(w)!).find((z) => z.id !== q && z.rank === 'capo'); if (y) b.guards.push({ of: s.you.id, from: y.id, since: w.day }); remember(w, q, s.you.id, { kind: 'slight', act: 'v2_doubted', w: 3 }); }],
        ends: 'The four of them sit in the hall and watch the door, and each other.',
      },
      no: { is: 'refuse', say: '"Look after your own door."', hint: 'It is an insult, if {from.he} meant it.', does: [(s) => remember(s.w, s.n('from'), s.you.id, { kind: 'slight', act: 'v2_no_guards', w: 9 })], ends: `{from.He} buttoned {from.his} coat all the way up. It's a short walk to the car.` },
    },
  }),
  letter('v2_won', {
    formula: EVENT,
    title: 'You have what you came for',
    words: `It's done. The thing this was about is yours, or gone, or in the ground. The men are still out tonight, because nobody has told them to stop. Stopping is harder than you'd think. Somebody always has one more name.`,
    auto: 'talk',
    answers: {
      talk: { say: 'Ask for a table, tonight', hint: `You are ahead. It's the best time, and it feels like the worst.`, does: [(s) => raise(s.c, 'v2_terms', { war: s.n('war') })], ends: 'You sent the old man. He took his good umbrella.' },
      on: { say: 'A little longer', hint: 'You might get more. You might get a different war.', ends: 'You told them a little longer. Two of them looked at the floor.' },
    },
  }),
  letter('v2_after', {
    settled: (s) => (!mine(s.w) ? {} : undefined),
    formula: EVENT,
    cast: {
      hero: new Maybe(), widows: note(), dead: note(),
      toll: note((_c, so) => (Number(so.widows) > 1 ? 'many' : Number(so.widows) ? 'one' : Number(so.dead) ? 'alone' : 'none')),
      fund: new SumPart(({ w }, so) => era(w, 200) * Math.max(1, Number(so.widows))),
    },
    title: 'What it left behind',
    words: `It's over, and you can hear the street again. [toll:one?There is one widow, and she has started counting who comes to the door.] [toll:many?There are {widows} widows, and they have started counting who comes to the door.] [toll:alone?The dead ones had nobody, and that is somebody's fault too.] [toll:none?You lost nobody. People find that suspicious.] [hero?{hero.full} has been sitting in the front of the club with {hero.his} coat open since Tuesday, waiting to be thanked.] And there are eleven boys on the corner who've learnt one trade.`,
    auto: (s) => (s.n('widows') > 0 ? 'widows' : 'boys'),
    answers: {
      widows: { if: (s) => s.n('widows') > 0, say: 'See to the widows: {fund}', hint: 'It is what a family that lasts does. The men will hear.', does: [(s) => { const { w, c } = s, o = mine(w)!; o.cash -= s.n('fund'); known(w, o, 1, 8); for (const p of members(w, o)) if (p.id !== s.you.id && c.rng.chance(0.5)) remember(w, p.id, s.you.id, { kind: 'esteem', act: 'v2_widows', w: 6 }); }], ends: `You went yourself, with your hat in your hand. One of them wouldn't let you in, so you left it with the neighbour.` },
      hero: { if: (s) => s.n('hero') >= 0, say: 'Give the hero what {hero.he} is waiting for', hint: `He'll want more next time. So will everybody watching.`, does: [(s) => { const { w } = s, h = w.people[s.n('hero')]; h.standing = Math.min(100, h.standing + 14); h.wealth += era(w, 400); mine(w)!.cash -= era(w, 400); remember(w, h.id, me(w).id, { kind: 'debt', act: 'v2_hero', w: 22 }); }], ends: '{hero.full} got an envelope and a table by the window. {hero.He} has told the story twice already, and there was one more man in it the second time.' },
      boys: { say: 'Find work for the boys', hint: 'Dull work. It keeps the next one from starting.', does: [(s) => { for (const h of mine(s.w)!.turf) v2(s.w).temp[h] = lim((v2(s.w).temp[h] ?? 0) - 18); }], ends: `They are loading fruit at five in the morning, all eleven, and they hate you. It's the best thing that you have done all year.` },
      no: { say: 'Go back to business', hint: 'Everybody notices that, too.', does: [(s) => known(s.w, mine(s.w), 0, -6)], ends: 'You were at your desk by nine. Somebody had left a pair of small shoes on it, and nobody would say who.' },
    },
  }),
];
