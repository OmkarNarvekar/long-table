// Whose work it was: another crew has had a job off the player's table, a capo has come about the work the player keeps doing,
// and two capos want a ruling from the boss. poach.ts keeps the count and brings them.
import { bump, leadOf } from '../../crews';
import { jobNoun, meantJob } from '../../jobs';
import { pairOf, rulingOdds, settle, takenLately } from '../../poach';
import { bossOdds, judge, owed, sides, wordOdds } from '../../poachletters';
import { SumPart } from '../../directors/parts';
import type { Cast } from '../../director';
import { nm, numberWord } from '../../text';
import { remember, type Ctx } from '../../world';
import { Esteem, Slight } from '../results';
import { EVENT, Quarrel } from '../formula';
import type { Stage, When } from '../stage';
import { blank, flag, Found, me, named, note, pct, rivals } from './kit';

const gone = 'It had settled itself before the letter was opened.';
const times = (n: number) => (n === 1 ? 'one job' : `${numberWord(n)} jobs`);
const pair = (s: Stage) => sides(s.c, s.x)!;
const both = { ok: (c: Ctx, x: Cast) => !!sides(c, x) };
/** The capo who lost the work. When the caller doesn't say, it is the one whose crew the player is in, who may be the player. */
const loser = () => new Found((c, so) => Number(so.from ?? leadOf(me(c))), false, false);
const count = (c: Ctx, so: Cast) => { const q = sides(c, so); return q ? takenLately(c.w, q.x) : 1; };
const lead: When = (s) => Number(s.x.from) === s.you.id;
const notLead: When = (s) => Number(s.x.from) !== s.you.id;

// ---------------------------------------------------------------- another crew got there first

const TAKEN = [
  `You went to see about {J} in {area}, and it was done. It was {taker.full} who had it done, on Tuesday, and one of {taker.his} men was in the club by ten buying drinks.`,
  `You'd had a man looking at {J} in {area} for three weeks. He came in this morning and said that he'd been watching an empty room since Friday. {taker.full} had been and gone.`,
  `{taker.full}'s men were in {area} on Sunday night, and there's nothing left there to do. You'd bought the van.`,
  `Somebody congratulated you on {J} in {area}. You said thank you. Then you found out who had done it. It was {taker.full}.`,
  `There was a note where {J} in {area} should have been. It said that they were sorry to have missed you. It's {taker.full}'s idea of a joke, and people have been laughing.`,
  `{taker.full} asked after you in {area} on Thursday, very politely, on {taker.his} way out of what was going to be your job.`,
  `You read about {J} in {area} in the newspaper, on the tram. You'd been going to do it on Saturday. Everybody says {taker}, and {taker} isn't saying anything, and has a new coat.`,
];
const MANY = `[often?That makes {times} in two years, and the bartender keeps a better count than you do.|It's the first time. {taker.He} sent over a tray of cannoli, so it wasn't a mistake.]`;
const rest = (l: string) => [[lead, `${l} ${MANY} [men who answer to him?Your men are|Everybody is] waiting to see what you do.`], [notLead, `${l} ${MANY} {from.full} has heard, and wants to know what you were waiting for.`]] as const;

const workTaken = rivals('work_taken', {
  formula: EVENT, stamp: 'WHOSE WORK IT WAS', art: 'car', waits: null, gone,
  cast: {
    taker: named(), job: note(() => '-'), hood: note(() => 0), from: loser(), lead: flag((c, so) => Number(so.from) === c.w.player.charId),
    J: note((_c, so) => jobNoun(String(so.job))), area: note((c, so) => c.w.hoods[Number(so.hood)]?.name ?? 'the neighbourhood'),
    often: flag((c, so) => count(c, so) > 1), times: note((c, so) => times(count(c, so))),
    b: new Found((c, so) => { const q = sides(c, so); return q ? judge(c, q)?.id : undefined; }),
    wodds: note((c, so) => { const q = sides(c, so); return q ? pct(wordOdds(c, q.from, q.taker)) : '-'; }),
    bodds: note((c, so) => { const q = sides(c, so), b = q && judge(c, q); return q && b ? pct(bossOdds(c, b, q)) : '-'; }),
    paid: new SumPart(() => 0), had: blank(), got: note(() => '-'),
  },
  title: [`{taker} did your job`, `{taker} got there first`, 'It had been done', `Somebody else's Tuesday`, `A drink on {taker}`, `You'd bought the van`],
  words: TAKEN.flatMap(rest),
  answers: {
    word: {
      say: [[lead, `Go and see {taker}`], [notLead, `Ask {from} to have a word`]],
      hint: `{wodds} that {taker.he} keeps off your work for a year. If it fails, everybody knows you asked.`,
      goes: [
        { odds: (s) => wordOdds(s.c, pair(s).from, pair(s).taker), does: [(s) => { const q = pair(s); settle(s.w, q.x, 0.4, 365); bump(s.w, q.from.id, 2); }], ends: `[lead?You|{from}] found {taker} at the barber's with a hot towel on {taker.his} face, and sat down in the next chair. {taker} said it was a misunderstanding. {taker.He} paid for both shaves, and {taker.his} crew will stay off your work for a year.` },
        { does: [(s) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + 8); }], ends: `[lead?You|{from}] went to see {taker}, who listened to all of it and then asked whose name was on the job. Nobody's name was on the job. {taker}'s crew had the story by supper.` },
      ],
    },
    back: {
      say: `Take one of {taker.his}`, hint: `One of {taker}'s jobs goes on your table. Do it, and {taker.he} will be the one who is sore.`,
      does: [(s) => { const j = meantJob(s.c, pair(s).taker); s.x.got = j ? jobNoun(j.def) : ''; }],
      goes: [
        { when: (s) => !!s.x.got, ends: `You asked around about what {taker} had coming up, and somebody who doesn't like {taker.him} told you. It's on your table: {got}. {taker} thinks {taker.he} is doing it next week.` },
        { ends: `You asked around about what {taker} had coming up. Nothing worth stealing, this month.` },
      ],
    },
    up: {
      say: `Take it to {b.full}`, hint: `{bodds} that {b.he} rules for you and makes {taker} pay. {taker} will hold it against you either way.`, if: 'b',
      does: [(s) => { const q = pair(s), b = judge(s.c, q); s.x.b = b?.id ?? ''; if (b) remember(s.w, q.taker.id, s.you.id, { kind: 'slight', act: 'went_over_head', w: 8 }); }],
      goes: [
        { when: (s) => !s.x.b, ends: gone },
        {
          odds: (s) => bossOdds(s.c, s.p('b')!, pair(s)),
          does: [(s) => {
            const q = pair(s), n = Math.min(owed(s.c, takenLately(s.w, q.x)), Math.max(0, Math.round(q.taker.wealth)));
            s.x.paid = n; s.x.had = n ? 'yes' : '';
            q.taker.wealth -= n; if (n) { s.you.wealth += n; (s.w.ledger ??= []).push({ day: s.w.day, line: `what ${nm(q.taker)} paid for your work`, amount: n }); }
            settle(s.w, q.x, 0.15, 540); bump(s.w, q.from.id, 4);
          }],
          ends: `{b.full} had the two of you in and let {taker} talk first, and go on talking. Then {b.he} said the work was yours. [had?{taker} counted out {paid} on the tablecloth, in small bills, slowly.|{taker} had no money on {taker.him}, and turned out {taker.his} pockets to show it.] {taker.He} didn't stay for coffee.`,
        },
        {
          does: [(s) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + 10); remember(s.w, q.from.id, s.p('b')!.id, { kind: 'slight', act: 'let_it_ride', w: 7 }); }],
          ends: `{b.full} heard you out with {b.his} eyes on the ball game. A job belongs to the man who does it, {b.he} said. {taker} laughed at that, and went on laughing after everybody had stopped.`,
        },
      ],
    },
    let: {
      say: 'Let it go', hint: [[lead, 'It costs nothing today. Your crew thinks less of you for it.'], [notLead, 'It costs nothing today.']],
      does: [(s) => bump(s.w, pair(s).from.id, -3)], ends: `You let it go. {taker} nodded to you at the club on Friday, very friendly, and the whole room saw {taker.him} do it.`,
    },
  },
  auto: 'word',
}, { ...both, undated: true });

// ---------------------------------------------------------------- a capo wants to talk about his work

const price = (s: Stage) => { const q = sides(s.c, s.x); return q ? owed(s.c, takenLately(s.w, q.x)) : 0; };
const short: When = (s) => s.you.wealth < price(s);
const workMine = rivals('work_mine', {
  needs: ['people of his own'],
  formula: EVENT, stamp: 'WHOSE WORK IT WAS', art: 'door', waits: null, gone,
  cast: { from: named(), taker: named({ you: true }), times: note((c, so) => times(count(c, so))), end: new SumPart((c, so) => owed(c, count(c, so))) },
  title: `{from} wants to talk about {from.his} work`,
  words: `“I had a man sitting in a car for three nights,” {from.full} says. “Three nights. He goes in, and there's nothing there, because you were there Monday.” {from.He} has a list, on the back of a menu: {times} in two years that were {from.theirs} and went to your crew. {from.He} hasn't taken {from.his} coat off.`,
  answers: {
    pay: {
      say: `Give {from.him} an end of it ({end})`, hint: 'It closes the matter.',
      goes: [
        { when: short, ends: 'You went through your pockets, and it was not there.' },
        {
          does: [(s) => {
            const q = pair(s), n = price(s);
            s.x.end = n;
            s.you.wealth -= n; (s.w.ledger ??= []).push({ day: s.w.day, line: `an end for ${nm(q.from)}, for ${q.from.sex === 'm' ? 'his' : 'her'} work`, amount: -n }); q.from.wealth += n;
            settle(s.w, q.x, 0.1, 180);
            remember(s.w, q.from.id, s.you.id, { kind: 'esteem', act: 'fair_end', w: 8 });
          }],
          ends: `You counted out {end}. {from} counted it again, folded the menu, and took {from.his} coat off after all. {from.He} had the veal.`,
        },
      ],
    },
    sorry: {
      say: `“It won't happen again”`, hint: `Most of it blows over. If it does happen again, {from.he} will remember you said that.`,
      does: [(s) => { const q = pair(s); q.x.sore *= 0.6; q.x.mine = undefined; }],
      ends: `{from} looked at you for a while and then shook your hand. {from.He} left the menu on the table, with the list facing up.`,
    },
    brush: {
      say: `“Then be quicker”`, hint: `Your crew will love it. {from} won't, and {from.he} may start on yours.`,
      does: [(s) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + 15); remember(s.w, q.from.id, s.you.id, { kind: 'slight', act: 'took_our_work', w: 9 }); bump(s.w, q.taker.id, 3); }],
      ends: `Somebody at the bar laughed. {from} buttoned {from.his} coat, all the way up, and asked the bartender what your crew was drinking. Then {from.he} walked out without paying for it.`,
    },
  },
  auto: 'sorry',
}, { ...both, undated: true, shut: { pay: (s) => (short(s) ? 'You do not have it.' : undefined) } });

// ---------------------------------------------------------------- two capos want a ruling

const sore = (s: Stage, n: number) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + n); };
const workRule = rivals('work_rule', {
  needs: ['capos in his outfit'],
  formula: new Quarrel('from', 'taker'), stamp: 'YOUR TABLE', art: 'table', waits: null, gone,
  cast: {
    from: named(), taker: named(), times: note((c, so) => times(count(c, so))),
    rodds: note((c, so) => { const q = sides(c, so); return q ? pct(rulingOdds(c.w, me(c), q.x)) : '-'; }),
  },
  title: `{from} and {taker} want a ruling`,
  words: `{from.full} is at your table, and {taker.full} is at the other end of it with {taker.his} hat on. {times} in two years, {from} says, that {from.his} crew had put aside and {taker}'s crew did. {taker} says a job isn't a parking space. They both look at you. Whatever you say, the other capos will know it by tonight.`,
  answers: {
    line: {
      say: 'Draw a line between them', hint: `{rodds} that they both keep to it. Nobody is offended.`,
      goes: [
        {
          odds: (s) => rulingOdds(s.w, s.you, pair(s).x), is: 'settle',
          does: [(s) => {
            const q = pair(s);
            settle(s.w, q.x, 0.25, 540);
            const back = pairOf(s.w, q.from.id, q.taker.id); if (back) settle(s.w, back, 0.25, 540);
            s.w.metrics.workRuled = (s.w.metrics.workRuled ?? 0) + 1;
          }],
          ends: `You had a street map brought from the car and drew on it with {from}'s pencil. This side, that side. They argued about one laundromat for forty minutes, and then they shook hands on it.`,
        },
        { does: [(s) => sore(s, 5)], ends: `You drew them a line down the middle of a street map. By the end of the month {taker}'s crew had been seen on the wrong side of it twice, and the map was under a leg of the pool table.` },
      ],
    },
    from: {
      say: `Rule for {from}`, hint: `It stops. {taker} will hold it against you.`, is: 'for_a',
      does: [(s) => settle(s.w, pair(s).x, 0.1, 730), new Esteem('from', 'listened', 8), new Slight('taker', 'ruled_against', 14)],
      ends: `You said the work was {from}'s. {taker} put {taker.his} hands up, very reasonable, and then sat there for an hour peeling the label off a bottle.`,
    },
    taker: {
      say: `Rule for {taker}`, hint: `{taker} is pleased. {from} loses the work and the argument, and may start thinking about a house of {from.his} own.`, is: 'for_b',
      does: [(s) => sore(s, 12), new Esteem('taker', 'listened', 8), new Slight('from', 'ruled_against', 18)],
      ends: `You said a job belongs to whoever gets there. {taker} had the decency not to smile until {taker.he} was outside. {from} thanked you for your time.`,
    },
    leave: {
      say: 'Tell them to sort it out', hint: `They won't.`, is: 'leave',
      does: [(s) => sore(s, 8), new Slight('from', 'let_it_ride', 9)],
      ends: `You told them they were grown men. {from} looked at the tablecloth. They went out by different doors, and there is only one door, so {taker} waited in the kitchen.`,
    },
  },
  auto: 'line',
}, both);

export const POACH_CARDS = [workTaken, workMine, workRule];
