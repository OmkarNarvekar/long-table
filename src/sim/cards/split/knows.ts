// What men know and who is talking (knows.ts), the squad being got together downtown (brew.ts), and the boy from a street that thinks
// well of you (mood.ts).
import { answerBrew, hottest, stringsPrice, type BrewAnswer } from '../../brew';
import { politicalHold } from '../../crackdown';
import { bump, isOwn, leadOf, sawHim } from '../../crews';
import { NotePart, ReasonPart } from '../../directors/parts';
import { enlist } from '../../family';
import { infl } from '../../kit';
import { sentOnly } from '../../knowletters';
import { goesToThem, hush, hushPrice, pathOf, tongueOf, whatHeKnows, workList } from '../../knows';
import { counsel } from '../../somebody';
import { moveSentiment } from '../../street';
import { nm } from '../../text';
import { isAlive, isInside, P, remember, skill, type Ctx } from '../../world';
import type { Cast } from '../../director';
import { EVENT, Plea } from '../formula';
import { Office } from '../people';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { Found, Given, matter, not, out } from './kit';

const card = matter({ formula: EVENT, waits: null });
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const era = (c: Ctx, n: number) => Math.round((n * infl(c.w)) / 5) * 5;
const pay = (s: Stage, n: number, line: string) => { s.you.wealth -= n; (s.w.ledger ??= []).push({ day: s.w.day, line, amount: -n }); };
const short = (s: Stage, n: number) => s.you.wealth < n;
const have = (s: Stage, n: number) => (short(s, n) ? 'You do not have it.' : undefined);
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const him = (s: Stage) => s.p('who')!;
const known = (s: Stage) => whatHeKnows(s.w, him(s), s.you.id);
const lawyer = (s: Stage) => era(s.c, 250), family = (s: Stage) => era(s.c, 40), price = (s: Stage) => hushPrice(s.w, him(s));
const scareOdds = (s: Stage) => Math.max(0.15, Math.min(0.9, 0.35 + (skill(s.you, 'presence') - 9) * 0.04 + s.you.rep.menace / 200 - (skill(him(s), 'nerve') - 9) * 0.03));
const job = (s: Stage) => (s.w.work ?? []).find((y) => y.id === Number(s.x.work));
const there = (s: Stage) => job(s)!.men.filter((id) => id !== s.you.id && isAlive(P(s.w, id))).map((id) => s.w.people[id]);
const squad = (s: Stage) => (s.w.brew && s.w.outfits[s.w.brew.outfit] ? s.w.brew : undefined);
const federal = (s: Stage) => squad(s)?.level === 'federal';
const topMan = (s: Stage) => s.you.rank === 'boss' || s.you.rank === 'underboss';
const overHim = (s: Stage) => !topMan(s) && !!squad(s) && s.w.outfits[squad(s)!.outfit].boss !== s.you.id;

addWords({
  splworks: (s) => workList(known(s), 3) || 'one thing and another',
  splworks2: (s) => workList(known(s), 2),
  splc250: (s) => usd(lawyer(s)),
  splc40: (s) => usd(family(s)),
  splprice: (s) => `$${price(s).toLocaleString()}`,
  spljob: (s) => job(s)?.what ?? '',
  spljobhood: (s) => s.w.hoods[job(s)?.hood ?? -1]?.name ?? 'the city',
  splthere: (s) => { const t = job(s) ? there(s) : []; return t.length ? `, ${listed(t.map(nm))}` : ''; },
  splsquad: (s) => (squad(s) ? s.w.outfits[squad(s)!.outfit].name : ''),
  splbecause: (s) => squad(s)?.why ?? '',
  splstrings: (s) => `$${stringsPrice(s.w).toLocaleString()}`,
});

// ---------------------------------------------------------------- a man in a cell

const own = (s: Stage) => { if (isOwn(s.w, him(s))) sawHim(s.w, him(s)); };
const nobodyWent = (s: Stage) => { const m = him(s); remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'left_holding', w: 10 }); bump(s.w, leadOf(m), -3); };
const NOBODY = 'Nobody went. The detective came back at six with another sandwich.';
const lawyerOf = new Found((c) => { counsel(c.w); return P(c.w, c.w.player.counsel); }, true);

const held = card('held_knows', {
  cast: {
    who: new Given(), counsel: lawyerOf,
    sent: new ReasonPart({ yes: (c, x) => sentOnly(c, c.w.people[Number(x.who)]) }, true),
    tongue: new ReasonPart(Object.fromEntries(['holds', 'might', 'talks'].map((t) => [t, (c: Ctx, x: Cast) => tongueOf(c, c.w.people[Number(x.who)]) === t]))),
  },
  title: `They've got {who}, and {who.he} [sent? did it on your word|was there]`,
  words: `{who.full} is in a cell with a detective who has brought {who.him} a sandwich. [sent? You gave {who.him} the word for {splworks}, and {who.he} is the one who can say so|{who} was with you on {splworks}]. [tongue:holds? {who.He} ate the sandwich and asked if there was another one. That's all they've had out of {who.him}, and people who know {who.him} say that's all they'll get.] [tongue:might? So far {who.he}'s talked about the ball scores. {who.He} keeps asking what day it is, though.] [!tongue:holds,might? {who.He} hasn't said anything yet. {who.He}'s been crying, the turnkey says, and asking what other men got.]`,
  answers: {
    lawyer: {
      say: `Send [counsel? {counsel.last}|the lawyer], tonight ({splc250})`, hint: `A lawyer in the room, and {who.he} is out sooner. The surest way to keep {who.him} quiet.`,
      does: [own],
      goes: [
        {
          when: (s) => !short(s, lawyer(s)),
          does: [(s) => {
            const m = him(s), w = s.w;
            pay(s, lawyer(s), `a lawyer for ${nm(m)}`);
            if (!m.inside && m.prisonUntil && m.prisonUntil > w.day) m.prisonUntil = w.day + Math.ceil((m.prisonUntil - w.day) * 0.5);
            remember(w, m.id, s.you.id, { kind: 'debt', act: 'looked_after_inside', w: 14 }); bump(w, leadOf(m), 2); hush(w, m, 14);
          }],
          ends: `[counsel? {counsel.last}|The lawyer] told the detective to finish his own sandwich. {who} has said nothing since but {who.his} name, and {who.he} spelled it for them.`,
        },
        { does: [nobodyWent], ends: NOBODY },
      ],
    },
    home: {
      say: `Look after {who.his} people ({splc40})`, hint: 'It helps, some. A ham is not a lawyer.',
      does: [own],
      goes: [
        {
          when: (s) => !short(s, family(s)),
          does: [(s) => { const m = him(s); pay(s, family(s), `something for ${nm(m)}'s people`); remember(s.w, m.id, s.you.id, { kind: 'debt', act: 'looked_after_inside', w: 5 }); hush(s.w, m, 6); }],
          ends: `A boy went up four flights with a ham and an envelope. By visiting day {who} had heard about the ham from three people.`,
        },
        { does: [nobodyWent], ends: NOBODY },
      ],
    },
    word: {
      say: `Have somebody say hello to {who.him} in there`, hint: `{who.He} will be frightened of you, and will keep quiet while {who.he} is. {who.He} will not forget it.`,
      does: [own, (s) => {
        const m = him(s);
        remember(s.w, m.id, s.you.id, { kind: 'dread', act: 'told_to_keep_quiet', w: 14 }); remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'told_to_keep_quiet', w: 7 });
        bump(s.w, leadOf(m), -2); hush(s.w, m, 12, 240);
      }],
      ends: `A man with no neck sat down across from {who} at breakfast and gave {who.him} your regards. Then he ate {who}'s eggs.`,
    },
    leave: { say: `“{who} knows what to do”`, hint: `Costs nothing. You find out what kind of {who.man} {who.he} is.`, does: [own, nobodyWent], ends: NOBODY },
  },
  shut: { lawyer: (s) => have(s, lawyer(s)), home: (s) => have(s, family(s)) },
  auto: (s) => (s.you.wealth > era(s.c, 700) ? 'lawyer' : 'home'),
});

// ---------------------------------------------------------------- a man with a good memory

/** He goes away sore, and may take it downtown. */
const sour = (scared: boolean) => (s: Stage) => {
  const m = him(s);
  remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'told_to_keep_quiet', w: 6 });
  s.x.out = scared || s.rng.chance(0.45) ? goesToThem(s.c, m) : '';
};
const FINE = `{who.He} said fine, fine, forget {who.he} mentioned it. {who.He}'s mentioned it to two other people since.`;
const after = [[(s: Stage) => !s.x.out, FINE], [(s: Stage) => !!s.x.out, '{splout}']] as const;

const paying = card('wants_paying', {
  cast: { who: new Given() },
  title: `{who} has a good memory`,
  words: `{who.full} caught you outside the barber's. {who.He} wanted to talk about old times, {splworks2} mostly, who stood where and what they had on. {who.He} doesn't feel {who.he} did well out of it. “I got a memory like a priest,” {who.he} said. “I'd love to lose it. I figure {splprice}.”`,
  answers: {
    pay: {
      say: `“Here. Buy yourself a hat” ({splprice})`, hint: `It squares {who.him} for a year or so. A greedy man may come back.`,
      goes: [
        {
          when: (s) => !short(s, price(s)),
          does: [(s) => {
            const m = him(s), n = price(s);
            pay(s, n, `a bad memory for ${nm(m)}`); m.wealth += n;
            remember(s.w, m.id, s.you.id, { kind: 'debt', act: 'made_it_right', w: 14 });
            hush(s.w, m, 18, m.traits.includes('greedy') ? 240 : 540);
          }],
          ends: `{who.He} counted it, and by the time {who.he} got to the end {who.he} couldn't have told you what year it was.`,
        },
        { does: [sour(false)], ends: after },
      ],
    },
    scare: {
      say: '(Presence) “Say that again, slower”', hint: `If {who.he} believes you, {who.he} forgets for nothing. If not, {who.he} goes straight to the precinct.`,
      goes: [
        {
          odds: scareOdds,
          does: [(s) => { const m = him(s); remember(s.w, m.id, s.you.id, { kind: 'dread', act: 'told_to_keep_quiet', w: 16 }); hush(s.w, m, 14, 300); }],
          ends: `{who.He} didn't say it again, at any speed. {who.He} said {who.he}'d been kidding, and that you looked well, and {who.he} walked off in the wrong direction for {who.his} house.`,
        },
        { does: [sour(true)], ends: after },
      ],
    },
    no: { say: '“You were paid”', hint: `{who.He} may be all talk. {who.He} may not.`, does: [sour(false)], ends: after },
  },
  shut: { pay: (s) => have(s, price(s)) },
  auto: 'no',
});

// ---------------------------------------------------------------- they know about it

const pathBefore = (c: Ctx, x: Cast) => { const it = (c.w.work ?? []).find((y) => y.id === Number(x.work)); if (!it) return undefined; const path = pathOf(it); return P(c.w, path[path.indexOf(c.w.player.charId) - 1]); };
const found = (c: Ctx, x: Cast) => { const it = (c.w.work ?? []).find((y) => y.id === Number(x.work)), me = c.w.player.charId; return it ? it.men.filter((id) => id !== me && isAlive(P(c.w, id))).map((id) => c.w.people[id]) : []; };
/** Which way he could have got it: you weren't there, one of them is talking, or it was somebody who was there. */
const way = (c: Ctx, x: Cast) => {
  const it = (c.w.work ?? []).find((y) => y.id === Number(x.work)); if (!it) return undefined;
  const rat = x.rat === undefined ? undefined : P(c.w, Number(x.rat));
  return !it.men.includes(c.w.player.charId) && !rat ? 'sent' : rat ? 'rat' : found(c, x).length === 1 ? 'two' : 'many';
};
const how = new ReasonPart(Object.fromEntries(['sent', 'rat', 'two', 'many'].map((k) => [k, (c: Ctx, x: Cast) => way(c, x) === k])), true);

const jobKnown = card('job_known', {
  cast: {
    work: new NotePart(() => 0), rat: new Given(true), how,
    cop: new Office(['detective'], { sex: 'm', optional: true }),
    teller: new Found((c, x) => (way(c, x) === 'sent' ? pathBefore(c, x) : undefined), true), other: new Found((c, x) => found(c, x)[0], true),
    sentNobody: new ReasonPart({ yes: (c, x) => way(c, x) === 'sent' && !pathBefore(c, x) }, true),
  },
  gone: 'A detective asked about something he had no business knowing.',
  live: (s) => !!job(s),
  can: () => true,
  title: 'They know about it',
  over: { answers: { ok: 'Think about who' } },
  words: `[cop? A detective named {cop.last}|A detective] has been asking about {spljob} in {spljobhood}. Good questions, too. He knows which door, and he knows who was cold. [how:sent? He also knows you weren't there, and wants to hear why you sent somebody.] [teller? {teller.full} is the one you told.] [sentNobody? Someone is the one you told.] [how:rat? A friend at the precinct let you read a page of it upside down on his desk, and it's {rat.full} talking.] [how:two? Two people were there. You're one of them, and the other is {other.full}.] [how:many? He could only have got that from somebody who was there. That's you{splthere}.]`,
  answers: { ok: { say: 'Think about who' } },
  auto: 'ok',
});

// ---------------------------------------------------------------- somebody is ordering telephones

const brewingCard = card('brewing', {
  cast: {
    federal: new ReasonPart({ yes: (c) => c.w.brew?.level === 'federal' }, true),
    hot: new Found((c) => hottest(c.w), true),
    boss: new Found((c) => (c.w.brew ? P(c.w, c.w.outfits[c.w.brew.outfit]?.boss) : undefined), true),
    plural: new ReasonPart({ yes: (c) => /s$/.test(c.w.brew ? c.w.outfits[c.w.brew.outfit]?.name ?? '' : '') }, true),
  },
  gone: 'There was talk of a squad, and then there was no more talk.',
  live: (s) => !!squad(s),
  can: () => true,
  title: 'Somebody is ordering telephones',
  over: { answers: { ride: `“There's always a squad”` } },
  words: `A typist [federal? at the federal building|at City Hall] has a brother who owes money to a man you eat lunch with. She's typed a letter asking for [federal? eleven desks and a wire room|nine desks and two cars], and the name on it is {splsquad}. The reason they give is {splbecause}. Nobody's signed it yet. They'll look at it again in a couple of months, and if {splsquad} [plural? are|is] still in the papers, they'll sign.`,
  answers: {
    quiet: {
      say: [[topMan, '“Everybody goes quiet”'], [not(topMan), 'Go quiet yourself']],
      hint: [[topMan, 'Every place runs quiet: a quarter less money, much less heat. The best chance of it passing.'], [not(topMan), 'Your own places run quiet, and you stay home nights. It helps, as much as one man can.']],
      does: [out((s) => answerBrew(s.c, 'quiet' as BrewAnswer))], ends: '{splout}',
    },
    away: { say: `Get {hot.full} out of town`, hint: `{hot.He} is the one whose picture they have. You do without {hot.him} for three months or so.`, if: 'hot', does: [out((s) => answerBrew(s.c, 'away' as BrewAnswer))], ends: '{splout}' },
    strings: {
      say: `Spend a favour downtown ({splstrings})`,
      hint: [
        [(s) => (squad(s) ? politicalHold(s.w, squad(s)!.outfit, squad(s)!.level) : 0) > 0.3, 'You have friends there. It counts for something.'],
        [(s) => !((squad(s) ? politicalHold(s.w, squad(s)!.outfit, squad(s)!.level) : 0) > 0.3), 'You have few friends there. It may count for nothing.'],
      ],
      if: topMan, does: [out((s) => answerBrew(s.c, 'strings' as BrewAnswer))], ends: '{splout}',
    },
    tell: {
      say: 'Take it to the boss',
      hint: [['boss', '{boss.He} may close the whole outfit down for a season, or {boss.he} may offer you lunch.'], ['!boss', 'The boss may close the whole outfit down for a season, or offer you lunch.']],
      if: overHim, does: [out((s) => answerBrew(s.c, 'tell' as BrewAnswer))], ends: '{splout}',
    },
    ride: { say: `“There's always a squad”`, hint: `Nobody loses a night's money. If they sign it, they sign it.`, does: [out((s) => answerBrew(s.c, 'ride' as BrewAnswer))], ends: '{splout}' },
  },
  shut: { strings: (s) => have(s, stringsPrice(s.w)) },
  auto: 'quiet',
});

// ---------------------------------------------------------------- a boy on the corner

const takes = (s: Stage) => { const m = s.p('who'), p = s.you, o = p.outfitId !== null ? s.w.outfits[p.outfitId] : undefined; return !!m && isAlive(m) && m.outfitId === null && !!o && !isInside(s.w, p); };
const kid = card('corner_kid', {
  formula: new Plea('who'), waits: 40,
  cast: { who: new Given() },
  can: takes,
  title: ['A boy on the corner', '{who} wants to work', 'Somebody to see you', '{who} could start today'],
  words: [
    `{who.full} has been standing outside your door since seven with {who.his} hair wet down. {who.He}'s from {who.hood}, where your name is good, and {who.his} grandmother told {who.him} if {who.he} was going to ruin {who.his} life {who.he} should do it with decent people. {who.He} can carry things, {who.he} says. {who.He} showed you {who.his} arms.`,
    `Somebody has swept your front steps three mornings running. Today you got up early and caught {who.him} at it. It's {who.full}, {who.age}, from {who.hood}, and {who.he} had brought {who.his} own broom. {who.He} doesn't want money for the steps. {who.He} wants to know who {who.he} would have to talk to about the rest of it.`,
    `“I can drive,” said {who.full}, before you'd got your hat on. {who.He}'s {who.age}. {who.He} walked here from the far end of {who.hood}, because {who.he} hasn't got a car. {who.He} can also keep quiet, {who.he} says, and went on saying it for some time.`,
    `{who.full} carried your bag up from the street last night, and wouldn't take a dollar for it. {who.He}'s {who.age}, and {who.he}'s from {who.hood}. This morning {who.he} was back to tell you what {who.he}'d sooner have than a dollar. {who.He} had written it all on a card, so as not to forget any of it, and {who.he} forgot to look at the card.`,
    `{who.full} has a clean collar, a black eye, and a letter from the barber in {who.hood} which says that {who.he}'s honest. You asked about the eye. Somebody had said something about your people, {who.he} told you, and there'd been three of them. {who.He}'d like to do it for a living.`,
    `They've been sending {who.full} for the coffee, down at the place on the corner, for a year now. {who.He} has never got an order wrong. Today {who.he} brought you yours without being asked, and stood there with the empty tray in both hands. “I'm {who.age},” {who.he} said. “I can't carry coffee all my life.”`,
  ],
  answers: {
    yes: {
      is: 'help', say: '“Come in. Wipe your feet”', hint: `{who.He} joins the outfit with your name behind {who.him}.`,
      does: [(s) => enlist(s.c, s.w.outfits[s.you.outfitId!], him(s), s.you)],
      ends: [`{who} wiped {who.his} feet for about a minute. {who.He}'s with {splmine} now, and {who.he} tells people it was you.`, `You told {who.him} what it was, and what it wasn't, and {who.he} nodded all the way through the second part without hearing it. {who.He}'s with {splmine}. {who.He} has bought a hat.`, `{who} started that same afternoon, on an errand that took an hour. {who.He} did it in twenty minutes, and ran back to say so. Somebody at {splmine} is going to have to teach {who.him} to walk.`, `{splmine} took {who.him} on your word. {who.He} asked what {who.he} should call you, and tried it out twice on the way down the stairs.`],
    },
    no: {
      is: 'refuse', say: '“Go back to school”', hint: `{who.hood} will hear that you sent {who.him} home, and like you for it.`,
      does: [(s) => moveSentiment(s.w, him(s).hood, s.you.outfitId!, 3, 0)],
      ends: [`You gave {who.him} a dollar and pointed. {who.He} went the way you pointed. Somebody's grandmother sent a jar of peppers.`, `{who} said that {who.he}'d finished with school two years ago. You told {who.him} to go and see if they'd noticed. Somebody in {who.hood} sent you a cake with no name on it.`, `{who.He} asked if it was {who.his} shoes. You told {who.him} that the shoes were fine. {who.He} drives for the laundry now, and people in {who.hood} say good morning to you from across the street.`, `You talked to {who.him} for ten minutes about night school, and you were surprised at how much you had to say. {who.He} went. {who.He} hasn't forgiven you, but {who.hood} has heard about it.`],
    },
  },
  auto: 'yes',
});
addWords({ splmine: (s) => (s.you.outfitId === null ? '' : s.w.outfits[s.you.outfitId].name) });

export const KNOW_CARDS = [held, paying, jobKnown, brewingCard, kid];
