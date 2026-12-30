// Whose work it was: another crew has had a job off the player's table, a capo has come about the work the player keeps doing,
// and two capos want a ruling from the boss. poach.ts keeps the count and brings them.
import { bump, leadOf } from '../../crews';
import { jobNoun, meantJob } from '../../jobs';
import { pairOf, rulingOdds, settle, takenLately } from '../../poach';
import { bossOdds, judge, owed, sides, wordOdds } from '../../poachletters';
import { SumPart } from '../../directors/parts';
import type { Cast } from '../../director';
import { yearOf } from '../../calendar';
import { nm, numberWord } from '../../text';
import { remember, type Ctx } from '../../world';
import { Esteem, Slight } from '../results';
import { EVENT, Quarrel } from '../formula';
import type { Line } from '../say';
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

const before1950: When = (s) => yearOf(s.w.day) < 1950;
/** How he heard of it, how often it has been, and who else is waiting. */
const TAKEN: readonly Line[] = [
  `You went to see about {J} in {area}, and it was done. It was {taker.full} who had it done, on Tuesday, and one of {taker.his} men was in the club by ten buying drinks. [often?That makes {times} in two years, and the bartender keeps a better count than you do.|It's the first time. {taker.He} sent over a tray of cannoli, so it wasn't a mistake.] [lead?Everybody is waiting to see what you do.|{from.full} has heard, and wants to know what you were waiting for.]`,
  `You'd been looking at {J} in {area} for three weeks, from the lunch counter over the road, and since Friday you'd been looking at nothing. {taker.full} had been and gone. [often?You make it {times} in two years.|{taker.He} has never had anything of yours before, and must have liked it.] [lead?The woman at the lunch counter says that she'd wondered about you.|{from.full} asked who had been watching the place, and then remembered.]`,
  `{taker.full}'s men were in {area} on Sunday night for {J}, and there's nothing left there to do. You'd bought the van. [often?You have paid for a good deal that {taker} got the use of. It comes to {times}, in two years.|They'll take the van back, and they'll give you half.] [lead?Your crew have asked what the van is for.|{from.full} has asked what the van is for.]`,
  `Somebody congratulated you on {J} in {area}. You said thank you. Then you found out who had done it. It was {taker.full}. [often?People make that mistake less than they used to, after {times} in two years.|You had to go back and explain, and that took longer than the job would have.] [lead?{taker} has heard about it, and thinks it's the funniest part.|{from.full} was congratulated as well, and didn't say thank you.]`,
  `There was a note where {J} in {area} should have been. It said that they were sorry to have missed you. It's {taker.full}'s idea of a joke, and people have been laughing. [often?There have been {times} in two years, and the jokes aren't getting any better.|It was signed, too.] [lead?You have the note. So has everybody, by now.|{from.full} wants to see the note.]`,
  `{taker.full} asked after you in {area} on Thursday, very politely, on {taker.his} way out of what was going to be your job. That was {J}. [often?It's {times} in two years, and {taker.he} has been polite about every one of them.|{taker.He} said that if it had been yours {taker.he} was sorry, and that it hadn't had your name on.] [lead?Two of your crew were with you, and neither of them said anything all the way home.|{from.full} would like to know why you were there on Thursday, when it was down for Wednesday.]`,
  [before1950, `You read about {J} in {area} in the newspaper, on the tram. You'd been going to do it on Saturday. Everybody says {taker.full}, who isn't saying anything and has a new coat. [often?This is what you've read about instead of doing, in two years: {times}.|You read it twice, in case it was a different one.] [lead?Somebody has left the page on your chair, folded so that it shows.|{from.full} takes the same newspaper.]`],
  [(s) => yearOf(s.w.day) >= 1935, `You heard about {J} in {area} on the radio, with soap on your face. You'd been going to do it on Saturday. They didn't have a name, but you did: {taker.full} has been standing drinks since noon. [often?It's {times} now, in two years.|It's the first one {taker.he} has had off you, and {taker.he} is telling people it was easy.] [lead?Your crew heard it on the same radio.|{from.full} rang before you'd got the soap off.]`],
  `A patrolman in {area} stopped you on the corner to tell you that you were late. {J} had been done on Wednesday. He'd thought it was you, and he'd looked the other way as a courtesy, and he feels badly about it. It was {taker.full}. [often?{times}, in two years, that you've been on your way to.|{taker} says there wasn't a sign up.] [lead?Everybody has heard what the patrolman said.|{from.full} has heard all about it, from the patrolman.]`,
  `{taker.full} has paid off {taker.his} tab at the club, all of it, in cash, and everybody knows what with. It was {J} in {area}. You'd been telling people that you had something coming up. [often?That's {times} of yours in two years, and {taker.he} still doesn't tip.|{taker.He} bought you one as well, and you'd drunk half of it before anybody told you.] [lead?They've stopped asking you what was coming up.|{from.full} has asked you what it was that was coming up.]`,
  `You'd told two people about {J} in {area}, and one of them was your dentist. {taker.full} did it on Monday. You've been over it and over it, and you are changing your dentist. [often?It has been {times} in two years, so it can't all be teeth.|{taker} says {taker.he} just happened to be passing, with four men and a rope.] [lead?The other one was in your crew, and has been very quiet.|The other one was {from.full}, who doesn't care for the way that you asked.]`,
];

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
  words: TAKEN,
  answers: {
    word: {
      say: [[lead, `Go and see {taker}`], [notLead, `Ask {from} to have a word`]],
      hint: `{wodds} that {taker.he} keeps off your work for a year. If it fails, everybody knows you asked.`,
      goes: [
        { odds: (s) => wordOdds(s.c, pair(s).from, pair(s).taker), does: [(s) => { const q = pair(s); settle(s.w, q.x, 0.4, 365); bump(s.w, q.from.id, 2); }], ends: [
          `[lead?You|{from}] found {taker} at the barber's with a hot towel on {taker.his} face, and sat down in the next chair. {taker} said it was a misunderstanding. {taker.He} paid for both shaves, and {taker.his} crew will stay off your work for a year.`,
          `[lead?You|{from}] had the whole list ready and never got past the first line. “All right,” said {taker}, “all right.” Your work is yours for a year. {taker.He} wanted to know who had typed it.`,
          `{taker} said {taker.he} hadn't known it was anybody's. [lead?You|{from}] said that {taker.he} knew now. The whole thing took a minute and a half, standing up, and it's good for a year.`,
          `[lead?You|{from}] waited for {taker} on the church steps, where a person can't very well shout. {taker} will keep {taker.his} crew off your work for a year. {taker.He} shook hands on it with {taker.his} glove on, and then took the glove off and did it again.`,
        ] },
        { does: [(s) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + 8); }], ends: [
          `[lead?You|{from}] went to see {taker}, who listened to all of it and then asked whose name was on the job. Nobody's name was on the job. {taker}'s crew had the story by supper.`,
          `{taker} agreed with every word of it, and patted [lead?you|{from}] on the arm. The same night two of {taker.his} men were seen measuring a door on your side of the avenue.`,
          `[lead?You|{from}] asked {taker} to keep to {taker.his} own streets. {taker} asked which ones those were, and [lead?you|{from}] told {taker.him}, and {taker.he} said it back wrong, twice, for the benefit of the room.`,
          `{taker} was at dinner, and went on being at dinner. [lead?You|{from}] said it to the top of {taker.his} head. {taker.He} said, “Pass the bread.”`,
        ] },
      ],
    },
    back: {
      say: `Take one of {taker.his}`, hint: `One of {taker}'s jobs goes on your table. Do it, and {taker.he} will be the one who is sore.`,
      does: [(s) => { const j = meantJob(s.c, pair(s).taker); s.x.got = j ? jobNoun(j.def) : ''; }],
      goes: [
        { when: (s) => !!s.x.got, ends: [
          `You asked around about what {taker} had coming up, and somebody who doesn't like {taker.him} told you. It's on your table: {got}. {taker} thinks {taker.he} is doing it next week.`,
          `One of {taker}'s own men sold it to you, for the price of a pair of shoes. It's {got}, and it's on your table. It was his first time, he said, and had you got anything else in an eleven?`,
          `{taker} talks in {taker.his} car with the window down, so it cost you nothing. {got}. It's on your table now, and {taker} has a drawing of the back door that {taker.he} is very pleased with.`,
        ] },
        { ends: [`You asked around about what {taker} had coming up. Nothing worth stealing, this month.`, `You looked for something of {taker}'s to take, and {taker.he} hasn't got anything. That's why {taker.he} took yours.`] },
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
          ends: [
            `{b.full} had the two of you in and let {taker} talk first, and go on talking. Then {b.he} said the work was yours. [had?{taker} counted out {paid} on the tablecloth, in small bills, slowly.|{taker} had no money on {taker.him}, and turned out {taker.his} pockets to show it.] {taker.He} didn't stay for coffee.`,
            `“Whose was it?” said {b.full}, and {taker} said that it was a long story. {b.He} said that it wasn't. It was yours. [had?You were {paid} better off before {b.he} had finished {b.his} soup.|{taker} hasn't a dollar to give you, and had to say so in front of the waiter.] {taker} went out through the kitchen.`,
            `{b.full} ruled for you with {b.his} mouth full. [had?{paid}, {b.he} said, by tonight, and it was there by six, in an envelope with a stamp on it that nobody had needed.|There was nothing in {taker}'s pockets but a comb, and {b.he} made {taker.him} put the comb on the table.] {taker} doesn't say good evening to you now.`,
          ],
        },
        {
          does: [(s) => { const q = pair(s); q.x.sore = Math.min(100, q.x.sore + 10); remember(s.w, q.from.id, s.p('b')!.id, { kind: 'slight', act: 'let_it_ride', w: 7 }); }],
          ends: [
            `{b.full} heard you out with {b.his} eyes on the ball game. A job belongs to the man who does it, {b.he} said. {taker} laughed at that, and went on laughing after everybody had stopped.`,
            `{b.full} asked if you had been robbed. You said not exactly. “Then what are you doing here?” {b.he} said. {taker} held the door for you on the way out.`,
            `{b.full} said that {b.he} had two crews that wanted to work, and since when was that a complaint? {taker} said, “That's what I told them.” {taker.He} hadn't told anybody anything.`,
          ],
        },
      ],
    },
    let: {
      say: 'Let it go', hint: [[lead, 'It costs nothing today. Your crew thinks less of you for it.'], [notLead, 'It costs nothing today.']],
      does: [(s) => bump(s.w, pair(s).from.id, -3)], ends: [
        `You let it go. {taker} nodded to you at the club on Friday, very friendly, and the whole room saw {taker.him} do it.`,
        `You'd kept the night free for it, so you stayed in and mended a chair.`,
        `You said nothing to anybody, and by the end of the week four people had asked you about it. You said it was nothing to all four.`,
        `You let it go. One of {taker}'s crew has started holding doors for you, and there's a good deal of bowing in it.`,
      ],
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
  title: [`{from} wants to talk about {from.his} work`, `{from} has a list`],
  words: [
    `“I had a man sitting in a car for three nights,” {from.full} says. “Three nights. He goes in, and there's nothing there, because you were there Monday.” {from.He} has a list, on the back of a menu: {times} in two years that were {from.theirs} and went to your crew. {from.He} hasn't taken {from.his} coat off.`,
    `{from.full} came in with a menu in {from.his} hand, and it wasn't to order from. There's a list on the back of it. {times}, in two years, that {from.he} had lined up and your crew walked off with. “I'm not saying it was on purpose the first time,” {from.he} says, and {from.he} has kept {from.his} coat on to say it.`,
    `“How's business?” says {from.full}. “I'm asking because I know how it is. I know how it is to the dollar.” It was {from.his} business. {from.He} has it all written on the back of a menu, {times} of {from.theirs} in two years, with your name beside each one. {from.He} won't give you {from.his} coat.`,
  ],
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
  title: [`{from} and {taker} want a ruling`, `{from}, {taker} and {times}`, `Whose work it was, {from} says`],
  words: [`{from.full} is at your table, and {taker.full} is at the other end of it with {taker.his} hat on. {times} in two years, {from} says, that {from.his} crew had put aside and {taker}'s crew did. {taker} says a job isn't a parking space. They both look at you. Whatever you say, the other capos will know it by tonight.`,
    `{from.full} and {taker.full} came up in the same elevator and didn't speak in it, and now they're both speaking. {times}, in two years, went to {taker}'s crew when {from} had people on them already. {from.He} has brought one of the people. {taker} says that if {from} is so slow {from.he} should get a mule. The rest of the capos are downstairs, not playing cards. They would like to know what you think.`,
    `“Tell {taker.him} what you told me,” you say, and {from.full} does, louder. It's about work: {times} in two years that {from.he} had looked at, and measured, and gone home to think about, and that {taker.full} went out and did. {taker} is eating your grapes. “I didn't see {from.his} name on them,” {taker.he} says. Then it goes quiet, and it's you that they're quiet at.`,
  ],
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
          ends: [
            `You had a street map brought from the car and drew on it with {from}'s pencil. This side, that side. They argued about one laundry for forty minutes, and then they shook hands on it.`,
            `North of the avenue is {from}'s and south of it is {taker}'s, and you made them say it back. {taker} wanted to know who had the avenue. You have the avenue.`,
          ],
        },
        { does: [(s) => sore(s, 5)], ends: [
          `You drew them a line down the middle of a street map. By the end of the month {taker}'s crew had been seen on the wrong side of it twice, and the map was under a leg of the pool table.`,
          `They both agreed to it on the spot, and that should have told you something. It lasted until the Thursday. {taker} says it depends which way up you hold the map.`,
        ] },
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
