// The letters that come of having been looked for: they have settled on you, or, years later, somebody who was there remembers.
import { remember } from '../../world';
import { dealOf, strike } from '../affiliates';
import { asks, face, firm, hard, out, standing, grudge, truthAt } from '../hunt';
import { gameOf } from '../small';
import { has, isAlive, known, me, mine, P } from '../kit';
import { Later, SumPart } from '../../directors/parts';
import type { CardDef } from '../../cards/card';
import type { Cast } from '../../director';
import type { Ctx } from '../../world';
import { asWritten, FoundOutfit, him, letters, note, Plea, Reckoning, Says, type Stage, them } from './kit';

const usual = { stamp: 'THE STREET', art: 'door' };
const letter = letters(usual);

// ---- they know
const of = (s: Stage) => s.w.outfits[s.n('of')];
const angry = (s: Stage) => { const o = mine(s.w)!, d = dealOf(s.w, o.id); if (d && d.to === of(s).id) d.leash = Math.max(0, Math.min(100, d.leash - 15)); };
const hunted = (s: Stage) => { if (v2small(s)) gameOf(s.w).hunted = { by: of(s).id, due: s.w.day + 25 }; };
const v2small = (s: Stage) => s.w.v2!.small;

// ---- somebody remembers
const truth = (c: Ctx, so: Cast) => truthAt(c.w, so.id);
const forget = (s: Stage) => { const t = truthAt(s.w, s.x.id)!; t.who = t.who.filter((id) => id !== s.n('who')); };
/** It gets out, this much of it, and whoever was hurt for it may hear too. */
const spill = (n = 1) => (s: Stage) => { const t = truthAt(s.w, s.x.id)!; if (out(s.c, t, n)) s.x.too = t.blamed!; };
const HAND = `Three weeks later somebody from {them} didn't shake your hand.[too? {too} have heard too. They had a man in bed for a month over it.]`;

const TRUTH: CardDef = {
  formula: asWritten(new Plea('who')),
  cast: {
    who: him(),
    them: new FoundOutfit((c, so) => { const t = truth(c, so); return t && c.w.outfits[t.of]; }, { optional: true, stays: true }),
    blamed: new FoundOutfit((c, so) => { const b = c.w.outfits[truth(c, so)?.blamed ?? -1]; return standing(b) ? b : undefined; }, { optional: true, stays: true }),
    too: new FoundOutfit(() => undefined, { optional: true, stays: true }),
    job: note((c, so) => truth(c, so)?.label ?? 'the job'),
    ago: new Says((_c, y) => (Number(y) === 1 ? 'a year' : `${y} years`), (c, so) => { const t = truth(c, so); return t ? Math.max(1, Math.round((c.w.day - t.day) / 365)) : 1; }),
    rent: new SumPart((c, so) => { const t = truth(c, so); return t ? asks(c.w, t) : 0; }),
  },
  title: ['{who} remembers', '{who} has been thinking', 'Something from a while ago'],
  words: [
    ['them', `"Do you ever think about “{job}”?" asked {who.full}. You said that you didn't. It's {ago} since then. {who.He} does, {who.he} said, mostly at the end of the month. {them} still ask about it now and then, and {who.he} always says that {who.he} was at the pictures. Then {who.he} told you what the pictures cost these days, and it was the rent.`],
    ['them', `{who.full} came to give you back an umbrella that isn't yours. {who.He} stayed. It was {ago} ago, {who.he} said, “{job}”, and look at the two of you now. One of you, anyway. {who.He} had passed somebody from {them} on the way, and nearly said something. The rent has gone up.`],
    ['them', `{who.full} has been thinking about “{job}”. It was {ago} ago. {who.He} laughed about it, and wiped {who.his} eyes. "{them} never did find out, did they?" {who.he} said. [blamed?"They still think it was {blamed}. That poor bastard with the bad leg." ]Then {who.he} looked into {who.his} glass, and told you what the rent was.`],
    ['!them', `{who.full} wanted to talk about old times, and then couldn't think of any.`],
  ],
  auto: 'word',
  answers: {
    drop: { is: 'help', if: '!them', say: 'Buy a round', ends: 'It was a good evening. Nobody said anything.' },
    pay: {
      is: 'help', if: 'them', say: 'See to the rent: {rent}', hint: `{who.He}'ll be happy for years, or for a while.`, cost: 'rent', booked: '{who.full}, who has a good memory',
      does: [(s) => { const p = s.p('who')!; p.wealth += s.n('rent'); remember(s.w, p.id, s.you.id, { kind: 'debt', act: 'v2_paid_quiet', w: 9 }); if (!has(p, 'greedy')) forget(s); }],
      goes: [
        { when: (s) => has(s.p('who')!, 'greedy'), ends: '{who.full} was so grateful that it was hard to watch. {who.He} has bought a new glass to look into.' },
        { ends: ['{who.full} was so grateful that it was hard to watch. {who.He} has gone back to telling people about the fire.', '{who.full} counted it, and said that it was funny, {who.he} couldn\'t remember now what you\'d been talking about.'] },
      ],
    },
    word: {
      is: 'refuse', if: 'them', say: '"You were there too, remember."', hint: [[(s) => firm(s.w, s.p('who')!) > 0.6, 'That ought to be enough.'], [(s) => firm(s.w, s.p('who')!) <= 0.6, 'It may not be enough.']],
      goes: [
        { odds: (s) => firm(s.w, s.p('who')!), does: [forget], ends: ['{who.full} thought about where {who.he} had been standing that night. {who.He} asked if you wanted another.', '"So I was," said {who.full}, after a time. {who.He} buttoned up {who.his} coat, and got one of the buttons wrong.'] },
        { does: [spill()], ends: `"I was only holding the door," {who.he} said. ${HAND}` },
      ],
    },
    scare: {
      is: 'squeeze', if: 'them', say: 'Walk home with {who.him}', hint: 'And talk about stairs, and how steep they are.',
      goes: [
        { odds: (s) => hard(s.w), does: [forget, (s) => remember(s.w, s.n('who'), s.you.id, { kind: 'dread', act: 'threatened', w: 18 })], ends: 'You saw {who.him} right to the door. {who.He} went up holding the rail with both hands.' },
        { does: [(s) => remember(s.w, s.n('who'), s.you.id, { kind: 'slight', act: 'v2_leant', w: 12 }), spill()], ends: `{who.He} said good night very politely, and went straight out again by the back. ${HAND}` },
      ],
    },
    first: { is: 'refuse', if: 'them', say: 'Go and tell them yourself, before anybody else does', hint: `They'll mind less, if it comes from you.`, does: [spill(0.35)], ends: `You told it well, against yourself, and left in the part about the dog. {them} were quiet for a while. Then the old man said that he'd paid for a new lock.[too? {too} have heard too. They had a man in bed for a month over it.]` },
  },
};

export const HUNT_LETTERS = [
  letter('v2_found', {
    settled: (s) => (!standing(of(s)) || !mine(s.w) ? { said: 'By the time that you had an answer there was nobody to give it to.' } : undefined),
    formula: asWritten(new Reckoning('man')),
    cast: { of: them(), man: new Later(), label: note(), lied: note(), back: new SumPart((_c, so) => Math.round((Number(so.take) * 1.25) / 5) * 5) },
    gone: 'By the time that you had an answer there was nobody to give it to.',
    title: '{of} know',
    words: `{man.full} sat down across from you and took {man.his} hat off, and put it on {man.his} knee. {man.He} told you about “{label}”. {man.He} told you all of it, in order, including what the weather was like. {man.He} had one or two of the names wrong and {man.he} had yours right.\n\n[lied:1?"You came to us," {man.he} said. "You sat there. You said it would be a small thing." {man.He} seemed more hurt than angry. ]"{of} would like to know what you think should happen," {man.he} said.`,
    auto: (s) => (me(s.w).wealth >= s.n('back') ? 'pay' : 'work'),
    answers: {
      pay: {
        is: 'pay', say: 'Give it all back, and a quarter on top: {back}', hint: `It's over, and they'll say that you behaved well.`, cost: 'back', booked: '{of}, who had found out',
        does: [angry, (s) => { const g = of(s), o = mine(s.w)!; g.cash += s.n('back'); grudge(g, o, -10); known(s.w, o, 4, 5); }],
        ends: `{man.full} counted it, and gave you back a ten that you'd put in twice. {of} have told people that you made a mistake and paid for it. In some streets that's a compliment.`,
      },
      work: {
        is: 'own', say: '"You need somebody who can do that."',
        hint: [[(s) => !!mine(s.w) && !dealOf(s.w, mine(s.w)!.id), `You'd be theirs, for a cut of what you make.`], [(s) => !mine(s.w) || !!dealOf(s.w, mine(s.w)!.id), 'You owe them one job, and a good one.']],
        does: [angry, (s) => known(s.w, mine(s.w), 5, 1)],
        goes: [
          { when: (s) => !dealOf(s.w, mine(s.w)!.id), does: [(s) => strike(s.c, mine(s.w)!, of(s), { depth: 'record', leash: 46, cut: 0.2 })], ends: `{man.He} thought about that for as long as it takes to smoke one. "You'd ask first," {man.he} said. You said that you would. You're with {of} now, and a fifth of everything goes up the hill.` },
          { does: [(s) => { const g = of(s), b = P(s.w, g.boss); grudge(g, mine(s.w)!, 6); if (b && isAlive(b)) remember(s.w, b.id, s.you.id, { kind: 'debt', act: 'v2_owes_job', w: 6 }); }], ends: `"One," {man.he} said, "and it had better be beautiful." {of} haven't said when.` },
        ],
      },
      deny: {
        is: 'deny', say: '"Who told you that?"',
        hint: [[(s) => face(s.w) > 0.55, `{man.He} might believe you. You're good at this.`], [(s) => face(s.w) <= 0.55, '{man.He} has come a long way to hear it.']],
        does: [angry],
        goes: [
          { odds: (s) => face(s.w), does: [(s) => grudge(of(s), mine(s.w)!, 5)], ends: `{man.full} looked at you, and then at {man.his} notes. There was a gap in them and you'd found it. "I'll have to go back," {man.he} said. {man.He} won't. {man.He}'s sixty pages in and {man.he} hates it.` },
          { does: [(s) => { grudge(of(s), mine(s.w)!, 32); known(s.w, mine(s.w), 3, -8); const p = s.p('man'); if (p && isAlive(p)) remember(s.w, p.id, s.you.id, { kind: 'slight', act: 'lied_to', w: 14 }); }, hunted], ends: `{man.He} wrote that down too. "I said that you'd say that," said {man.full}, and put {man.his} hat back on. "I was hoping you'd be better at it."` },
        ],
      },
      no: {
        is: 'stand', say: 'Ask {man.him} what they mean to do about it', hint: 'Everybody will hear that you said it.',
        does: [angry, (s) => { grudge(of(s), mine(s.w)!, 42); known(s.w, mine(s.w), 9, 1); }, hunted],
        ends: `{man.full} smiled for the first time. "I'll tell them you asked," {man.he} said. {man.He} finished {man.his} coffee and {man.he} paid for it, and {man.he} paid for yours.`,
      },
    },
  }),
  letter('v2_truth', { settled: (s) => (!truthAt(s.w, s.x.id) || !s.p('who') ? { said: 'It was a good evening. Nobody said anything.' } : undefined), ...TRUTH }),
];
