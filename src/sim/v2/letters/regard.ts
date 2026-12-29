// Being known by the right people: one of them asks for you by name.
import { JOB } from '../../data/jobs';
import { labelOf } from '../../jobs';
import { He, he } from '../../text';
import { work } from '../heard';
import { haggles, rate, rates, take } from '../regard';
import { REFUSED } from '../data/regard';
import type { NightKind } from '../types';
import { asWritten, FoundOutfit, him, letters, note, Offer, Says, type Stage } from './kit';

const letter = letters({ stamp: 'THE WORK', art: 'table' });
const line = (s: Stage) => String(s.x.line) as NightKind;
const chance = (s: Stage) => haggles(s.w, rates(s.w).find((q) => q.who === s.n('by'))?.n ?? 0);
const accept = (mult: number) => (s: Stage) => { s.x.taken = labelOf(take(s.c, s.x, mult)); };
const think = (n: number, why = '') => (s: Stage) => rate(s.w, s.p('by'), n, line(s), why);

export const REGARD_LETTERS = [
  letter('v2_asked', {
    formula: asWritten(new Offer('by')),
    cast: {
      by: him(),
      their: new FoundOutfit(({ w }, so) => { const o = w.people[Number(so.by)]?.outfitId; return o === null || o === undefined ? undefined : w.outfits[o]; }, { optional: true, stays: true }),
      called: note(({ w }) => work(w).called ?? '', true),
      def: new Says((_c, v) => JOB[String(v)].label), hood: new Says((c, v) => c.w.hoods[Number(v)].name),
      // what the boy says of it is written for a man
      clue: new Says((c, v, so) => { const p = c.w.people[Number(so.by)]; return String(v).replace(/^He\b/, He(p)).replace(/\bhe\b/g, he(p)); }),
      taken: note(() => 'The job'),
    },
    gone: 'By the time that you had an answer there was nobody at the table.',
    title: '{by.last} asked for you',
    words: `{by.full}[their?, who's with {their},] doesn't come to your street. {by.He} sent a boy, with an address, and it was a table at the back.\n\n"I'm told that you're [called?the ones they call {called}|the ones for this]," {by.he} said. "{def}, in {hood}. I'll see that it's worth half as much again. I'd want it done so that nobody knows it was anybody."\n\n{clue}`,
    auto: 'yes',
    answers: {
      yes: { is: 'take', say: `"It'll be done."`, hint: 'It goes on your list, for two months.', does: [accept(1.5)], ends: `{by.full} nodded, and that was all of it. “{taken}” is on your list. {by.He} left first, and you sat there for ten minutes, as you'd been told.` },
      price: {
        is: 'take', say: `"It'll be done, for twice what it's worth."`,
        hint: [[(s) => chance(s) > 0.55, `You're worth it, and they know.`], [(s) => chance(s) <= 0.55, `It's a lot to ask, from a chair at the back.`]],
        goes: [
          { odds: chance, does: [accept(2)], ends: `{by.full} nodded, and that was all of it. “{taken}” is on your list. {by.He} didn't even blink at the price. You ought to have asked for more.` },
          { does: [think(-4)], ends: `{by.full} laughed, and got up, and paid for your coffee. "I'll tell them you asked," {by.he} said.` },
        ],
      },
      no: {
        is: 'refuse', say: '"Not this one."', hint: `Saying no to the wrong job is part of the work. Saying no to the right one isn't.`,
        goes: [
          { when: (s) => !!s.x.rotten, does: [think(9, REFUSED)], ends: '{by.full} was quiet, and let you go. The ones who took it were all in the paper by the end of the month, in a row, with numbers. {by.He} has told somebody that you saw it.' },
          { does: [think(-3)], ends: `"As you like," said {by.full}. {by.He} finished {by.his} soup. {by.He} won't ask twice about the same thing.` },
        ],
      },
    },
  }),
];
