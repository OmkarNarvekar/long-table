// A man who said yes to the player, and the one who had him until then: somebody has to tell him, or he counts his men.
import type { Cast } from '../../director';
import { above, hadMen, least, likely } from '../../crewletters';
import { bump, evenWith, joinYou, leadOf, ruling, sendTo, squarePrice, tookHim, withYou, wontDeal } from '../../crews';
import { grantFavour, owedBy } from '../../favours';
import { dollars, Later, SumPart } from '../../directors/parts';
import { YEAR } from '../../calendar';
import { has } from '../../stories/kit';
import { him, nm, numberWord } from '../../text';
import { loyalty, remember, type Ctx } from '../../world';
import { EVENT } from '../formula';
import { Bond, Slight, type Does } from '../results';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import type { Outcome } from '../card';
import { closed, CrewCard, note, spot, them } from './kit';

const CREW = 'THE CREW';
const m = (s: Stage) => s.p('who')!, h = (s: Stage) => s.p('from')!;
const pay = (s: Stage, n: number, line: string) => { s.you.wealth -= n; (s.w.ledger ??= []).push({ day: s.w.day, line, amount: -n }); };
const price = (s: Stage) => squarePrice(s.w, m(s), h(s));
/** What it takes once he has counted. */
const counted = (s: Stage) => Math.round(price(s) * 0.15) * 10;
const judge = (c: Ctx, x: Cast) => above(c, c.w.people[Number(x.who)], c.w.people[Number(x.from)])?.id ?? '';
addWords({
  crewsquare: (s) => dollars(price(s)),
  crewcounted: (s) => dollars(counted(s)),
  crewlikely: (s) => likely(s.c, m(s), h(s)),
  crewyears: (s) => { const q = m(s); return numberWord(q.joined === undefined ? 4 : Math.floor((s.w.day - q.joined) / YEAR)); },
  crewhad: (s) => numberWord(hadMen(s.c, h(s))),
  crewless: (s) => numberWord(hadMen(s.c, h(s)) - 1),
  crewhis1: (s) => (h(s).rank === 'boss' ? 'boss' : 'capo'),
});
/** He comes. */
const come: Does[] = [(s) => joinYou(s.w, m(s)), new Bond('who', 'took_him_on', 9)];
const sore: When = (s) => wontDeal(s.w, h(s));

// ---------------------------------------------------------------- somebody has to tell him

const stale: Outcome = { when: (s) => m(s).outfitId !== s.you.outfitId, ends: [] };
const already: Outcome = { when: (s) => withYou(s.w, m(s)), ends: '{who} is with you already.' };
const tell = (...ways: Outcome[]) => [stale, already, ...ways];
const mineToo = (s: Stage) => h(s).rank === 'boss' || h(s).id === s.you.capo;
const owing = (s: Stage) => owedBy(s.w, h(s).houseId, s.you.houseId).some((f) => f.creditor === h(s).id);
const handOver: Does = (s) => { const n = price(s); pay(s, n, `${nm(h(s))}, for the loss of ${nm(m(s))}`); h(s).wealth += n; };
const paid = (ends: string, when?: When): Outcome => ({ when, does: [handOver, ...come], ends });
/** The one above them both says whose man he is. */
const judged: Does = (s) => {
  const r = ruling(s.c, m(s), h(s)), j = r.judge ?? h(s);
  s.x.how = r.how; s.x.ruler = j.id; s.x.price = r.price;
};
const slightHim = (s: Stage, act: string, w: number) => remember(s.w, h(s).id, s.you.id, { kind: 'slight', act, w });

const crewSquare = new CrewCard('crew_square', {
  formula: EVENT, stamp: CREW, art: 'envelope', waits: null,
  cast: { who: them(), from: them(), judge: new Later(), shop: spot(true), earns: note(0), earned: new SumPart(() => 0), mood: note('counts'), long: note(0), ruler: new Later(), how: note(), price: new SumPart(() => 0) },
  title: 'Somebody has to tell {from}',
  words: `{who.full} has said yes to you, and has gone very quiet about who is going to say so to {from.full}. [long:1? {from} has had {who.him} {crewyears} years|{from} has hardly had {who.him} long enough to get {who.his} name right], and [mood:sore? {from.he} has been waiting for you to give {from.him} a reason][mood:likes? {from.he} likes you, which makes it a worse conversation][mood:counts? {from.he} counts {from.his} men the way other people count spoons]. [shop? {shop} goes with {who.him}][earns:1? , and {from} is used to seeing {earned} a month out of it][shop? .] There's a right way to do this, and it's usually in an envelope.`,
  answers: {
    pay: {
      say: 'See {from} first, with {crewsquare} in an envelope', hint: '{from.He} takes it, and that\'s the end of it.',
      goes: tell(
        { when: (s) => s.you.wealth < price(s), ends: `You looked in your own envelope first, and there wasn't {crewsquare} in it. {who} stays where {who.he} is.` },
        paid(`{from} left the envelope lying there until you had your coat on. When you looked back from the door it was gone. {who} is with you.`, (s) => has(h(s), 'proud')),
        paid(`{from} counted it in front of you, wet {from.his} thumb, and counted it again. {who} was at your table by four o'clock.`, (s) => has(h(s), 'greedy')),
        paid(`{from} said {who} was like a son to {from.him}. Then {from.he} looked in the envelope and said boys grow up. {who} is with you.`, (s) => m(s).id % 2 === 1),
        paid(`You had coffee with {from} and heard about {from.his} knees. The envelope went across with the sugar. {who} is with you from Monday.`),
      ),
    },
    owe: {
      say: 'Tell {from} you owe {from.him} one', hint: 'No money today. {from.He}\'ll call it in when it suits {from.him}.',
      goes: tell({
        does: [...come, (s) => grantFavour(s.c, h(s), s.you, m(s).rank === 'soldier' ? 'large' : 'small', `let ${nm(m(s))} go to ${him(s.you)}, and took nothing for it`)],
        ends: `{from} said {from.he} wouldn't hear of money between friends. {from.He} said it twice, and wrote something down after you'd gone. {who} is with you.`,
      }),
    },
    boss: {
      if: 'judge', say: 'Let {judge.full} say whose man {who.he} is', hint: '{crewlikely}',
      goes: tell({
        does: [judged, (s) => {
          if (s.x.how === 'back') { slightHim(s, 'after_his_man', 5); return; }
          if (s.x.how === 'pay') { pay(s, s.n('price'), `${nm(h(s))}, for a man`); h(s).wealth += s.n('price'); }
          for (const d of come) if (typeof d === 'function') d(s); else d.run(s);
          slightHim(s, 'took_his_man', s.x.how === 'pay' ? 3 : 4);
        }],
        ends: [
          ['how:back', `{ruler.full} heard the two of you out, and said {from} had been feeding {who.him} for years and you had bought {who.him} one coffee. {who} went home with {from}.`],
          ['how:pay', `{ruler.full} heard both sides over a bowl of tripe and said {who} was worth {price} to {from}. You paid it at the table. {who} is with you.`],
          ['how:keep', `{ruler.full} let you both talk until the soup was cold, and then asked {who} where {who.he} wanted to sit. {who.He} sat down next to you. {from} finished {from.his} soup.`],
        ],
      }),
    },
    take: {
      say: 'Say nothing, and let {from} count {from.his} men', hint: 'Free, today. {from.He}\'ll call it stealing, and {from.he}\'ll be round about it.',
      goes: tell({
        does: [...come, (s) => { tookHim(s.w, m(s), h(s)); slightHim(s, 'took_his_man', m(s).rank === 'soldier' ? 10 : 7); }],
        ends: `{who} was at your table on Monday with {who.his} own deck of cards. {from} has said nothing about it. {from.He} is telling everybody {from.he} has said nothing about it.`,
      }),
    },
    leave: {
      say: 'Tell {who} to stay where {who.he} is', hint: '{who.He} said yes to you, and {who.he}\'ll remember you didn\'t mean it.',
      goes: tell({ does: [new Slight('who', 'left_standing', 5)], ends: `You told {who} it wasn't the time. {who.He} said sure, no, sure, and put {who.his} hat on the wrong way round going out.` }),
    },
  },
  auto: (s) => (s.you.wealth > price(s) * 3 && !wontDeal(s.w, h(s)) ? 'pay' : 'leave'),
}, {
  derive: (c, x) => {
    const q = c.w.people[Number(x.who)], old = c.w.people[Number(x.from)], me = c.w.people[c.w.player.charId], v = c.w.venues.find((y) => y.manager === q.id);
    return {
      judge: judge(c, x), shop: v?.id ?? '', earns: v?.earned ? 1 : 0, earned: v?.earned ?? 0,
      mood: wontDeal(c.w, old) ? 'sore' : loyalty(c.w, old.id, me.id) >= 20 ? 'likes' : 'counts',
      long: (q.joined === undefined ? 4 : Math.floor((c.w.day - q.joined) / YEAR)) >= 2 ? 1 : 0,
    };
  },
  shut: (s, key) => {
    if (key === 'pay') return closed(wontDeal(s.w, h(s)) ? `${h(s).sex === 'm' ? 'He' : 'She'} would sooner burn it.` : s.you.wealth < price(s) ? 'You do not have it.' : undefined);
    if (key === 'owe') { const no = s.holds(sore) ? `${h(s).sex === 'm' ? 'He' : 'She'} would not take your word for the time.` : owing(s) ? `You owe ${him(h(s))} one already.` : undefined; return { req: no, off: !!no }; }
    if (key === 'take') return { req: mineToo(s) ? `You don't take men off your own ${h(s).rank === 'boss' ? 'boss' : 'capo'}.` : undefined, off: mineToo(s) };
    return undefined;
  },
});

// ---------------------------------------------------------------- he has been counting

const gone: Outcome = { when: (s) => !withYou(s.w, m(s)), ends: [] };
/** A man goes where he likes: what comes of saying so. */
const argued: readonly Outcome[] = [
  {
    when: '!judge', does: [(s) => slightHim(s, 'took_his_man', 6)],
    ends: `{from} took {from.his} hat off your newspaper and said {from.he} would remember this. {from.He} forgot {from.his} gloves, and had to come back for them.`,
  },
  {
    does: [(s) => slightHim(s, 'took_his_man', 6), judged, (s) => {
      if (s.x.how === 'back') { sendTo(s.w, m(s), h(s)); evenWith(s.w, h(s)); remember(s.w, s.n('ruler'), s.you.id, { kind: 'slight', act: 'took_his_man', w: 4 }); }
      else if (s.x.how === 'pay') { pay(s, s.n('price'), `${nm(h(s))}, for a man`); h(s).wealth += s.n('price'); evenWith(s.w, h(s)); }
    }],
    ends: [
      ['how:back', `{ruler.full} had the three of you in, sent {who} back to {from}, and asked you if you wanted a coat to go with {who.him}.`],
      ['how:pay', `{ruler.full} said it was worth {price} to {from}, and that {ruler.he} didn't want to hear about it again. You paid it there and then. {who} stays with you.`],
      ['how:keep', `{ruler.full} told {from} to look after {from.his} men and they wouldn't wander off. {who} stays with you. {from} is telling it differently at the barber's.`],
    ],
  },
];
const arithmetic = `{from.full} takes the chair across from you without being asked and puts {from.his} hat on your newspaper.`;
const kitchen = `{who} has remembered something {who.he} has to do in the kitchen.`;

const crewEven = new CrewCard('crew_even', {
  formula: EVENT, stamp: CREW, art: 'table', waits: 30,
  cast: { who: them(), from: them(), judge: new Later(), other: new Later(), had: note('many'), ruler: new Later(), how: note(), price: new SumPart(() => 0) },
  title: '{from} has been counting',
  words: [
    ['had:one', `${arithmetic} “I had one man,” {from.he} says. “One. You couldn't find somebody who had two?” ${kitchen} {from} isn't leaving until {from.he} has been offered something.`],
    ['had:many', `${arithmetic} “I had {crewhad},” {from.he} says. “I count them Sunday, I get {crewless}. I count them Monday, I get {crewless}.” ${kitchen} {from} would like some help with {from.his} arithmetic.`],
  ],
  answers: {
    pay: {
      say: '“What do I owe you?” ({crewcounted})', hint: 'Half as much again as it would have cost to ask {from.him}. It ends there.',
      goes: [gone, {
        does: [(s) => { const n = counted(s); pay(s, Math.min(n, Math.max(0, s.you.wealth)), `${nm(h(s))}, for a man you had already`); h(s).wealth += n; evenWith(s.w, h(s)); }],
        ends: `{from} put it in {from.his} inside pocket and patted the pocket. “Next time you ask,” {from.he} said. {from.He} had your pastry on the way out, too.`,
      }],
    },
    swap: {
      if: 'other', say: 'Give {from.him} {other.full} instead', hint: '{other} is the one you\'d miss least. {other.He}\'ll hear how it was decided.',
      goes: [gone, {
        when: 'other',
        does: [(s) => { const y = s.p('other')!; sendTo(s.w, y, h(s)); evenWith(s.w, h(s)); }, new Slight('other', 'given_away', 9), (s) => bump(s.w, leadOf(s.you), -3)],
        ends: `{from} looked {other.full} over like a melon and said {other.he}'d do. {other} asked you what {other.he} did wrong. You said nothing. {other.He} said that was what {other.he} thought.`,
      }, ...argued],
    },
    back: {
      say: 'Send {who} home with {from.him}', hint: '{who.He} came because you asked {who.him}. {who.He} won\'t come twice.',
      goes: [gone, {
        does: [(s) => { sendTo(s.w, m(s), h(s)); evenWith(s.w, h(s)); }, new Slight('who', 'sent_home_again', 11)],
        ends: `{who} got {who.his} coat. {who.He} didn't look at you, and {who.he} didn't look at {from}, and the two of them went out to the car with a yard of air between them.`,
      }],
    },
    no: {
      say: '“A man goes where he likes”',
      hint: [['judge', '{from.He}\'ll take it to {judge.full}. {crewlikely}'], ['!judge', 'There\'s nobody for {from.him} to take it to. {from.He}\'ll just have to hate you.']],
      goes: [gone, ...argued],
    },
  },
  auto: (s) => (s.you.wealth > price(s) * 4 ? 'pay' : 'no'),
}, {
  derive: (c, x) => {
    const q = c.w.people[Number(x.who)], old = c.w.people[Number(x.from)];
    return { judge: judge(c, x), other: least(c, q)?.id ?? '', had: hadMen(c, old) <= 1 ? 'one' : 'many' };
  },
  shut: (s, key) => (key === 'pay' ? closed(s.you.wealth < counted(s) ? 'You do not have it.' : undefined) : undefined),
});

export const TAKEN_CARDS = [crewSquare, crewEven];
