// The Sunday table: seven kinds of petition, in one letter, and the place that a capo gives you to run.
import * as family from '../../family';
import type { PetitionKind } from '../../family';
import { RACKETS } from '../../data/rackets';
import { booksOpenFor } from '../../events';
import { NotePart, SumPart } from '../../directors/parts';
import { memoryLine, numberWord, He } from '../../text';
import { getRel } from '../../world';
import { Esteem } from '../results';
import { addWords, type Say } from '../say';
import type { Stage, When } from '../stage';
import { letter, Named, NamedPlace, Somebody } from './kit';

const KINDS: PetitionKind[] = ['dispute', 'sanction', 'marry_out', 'widow', 'made', 'loan', 'complaint'];
const other: When = (s) => !KINDS.includes(String(s.x.kind) as PetitionKind);
const outfit = (s: Stage) => s.w.outfits[s.n('outfit')];
const petition_ = (s: Stage) => ({ kind: String(s.x.kind) as PetitionKind, a: s.n('a'), b: s.n('b') >= 0 ? s.n('b') : undefined, venue: s.n('venue') >= 0 ? s.n('venue') : undefined, amount: s.n('amount') || undefined });
const bar = (s: Stage) => { const o = outfit(s); return o ? family.petitionBar(s.w, o, petition_(s)) : undefined; };
const shut: When = (s) => s.x.kind === 'made' && !!bar(s);
const notShut: When = (s) => s.x.kind === 'made' && !bar(s);
const broke = (s: Stage) => s.you.wealth < s.n('amount');

addWords({
  ofyears: (s) => { const v = s.w.venues.find((y) => y.id === s.n('venue')); if (!v) return 'some years'; const n = Math.round((s.w.day - v.since) / 365); return n <= 1 ? 'a year' : `${numberWord(n)} years`; },
  /** What he remembers most of one of them. */
  ofwhy: (s, form) => { const p = s.p(form); if (!p) return ''; const m = getRel(s.w, s.you.id, p.id)?.mems.slice().sort((m1, m2) => m2.w - m1.w)[0]; return m ? ` You remember: ${memoryLine(s.w, s.you, m, true)}` : ''; },
  ofmademan: (s) => { const b = s.p('b'); return b && b.traits.includes('made') ? `${b.first} is a made ${b.sex === 'm' ? 'man' : 'woman'}, and you do not touch a made ${b.sex === 'm' ? 'man' : 'woman'} without a yes from the table. Do it without one and the whole table comes for you.` : ''; },
  ofsweetheart: (s) => (s.p('a')!.sex === 'm' ? 'a girl' : 'a man'),
  ofhat: (s) => (s.p('a')!.sex === 'm' ? 'hat in hand' : 'hands folded'),
  ofshut: (s) => { const a = s.p('a')!; return booksOpenFor(s.c) ? '' : `The books are closed. ${He(a)} knows it. ${He(a)} is asking anyway.`; },
});

const each = (of: Partial<Record<PetitionKind, string>>, rest: string): Say => [...KINDS.filter((k) => of[k] !== undefined).map((k) => [`kind:${k}`, of[k]!] as const), [other, rest] as const];
const rule = (key: string) => (s: Stage) => {
  const o = outfit(s);
  s.x.out = o ? family.rulePetition(s.c, o, s.you, petition_(s), key !== 'no', key === 'mine' || key === 'less' || key === 'first' ? key : undefined) ?? '' : '';
};
const OUT = `[out? {out}]`;

const petition = letter('petition', 'A PETITION', 'table', {
  waits: 21, domain: 'table',
  cast: {
    outfit: new NotePart(() => -1), kind: new NotePart(() => 'other'), a: new Somebody(), b: new Named(true), venue: new NamedPlace(),
    amount: new SumPart(() => 0), out: new NotePart(() => '', true),
  },
  gone: `The man who asked is not here to hear it.`,
  title: each({ dispute: 'Two men, one racket', sanction: 'A request for permission', marry_out: 'A soldier in love', widow: 'A widow at the table', made: 'A man who wants the oath', loan: 'A loan from the stash', complaint: 'A complaint about a capo' }, 'The Sunday table'),
  words: each({
    dispute: `The first Sunday. {a.full} wants [venue? {venue}|a venue] on [venue? {venue.street}|the avenue]. [b? {b.full}|Another man] runs it now, and has for {ofyears}. Both of them are looking at you. So is the rest of the table, and nobody is chewing.{ofwhy.a}`,
    sanction: `{a.full} waits until the plates are cleared and the women have gone to the kitchen. {a.He} wants your permission to settle things with [b? {b.full}|a man outside the family]. {ofmademan}{ofwhy.b}`,
    marry_out: `{a.full} has met {ofsweetheart} from outside the neighbourhood, and outside the old country, and maybe outside the Church. {a.He} asks your blessing, {ofhat}, because {a.he} knows the old men will talk. They are already talking. They have been talking since Tuesday.`,
    widow: `{a.full} sits at the end of the table in black. {a.His} {a.spouse} [b? {b}] died in the life, for this family. Nothing has come to {a.him} since the funeral but sympathy, which does not pay the rent. {a.His} children are at home, counting.`,
    made: `{a.full} has been earning for years, and {a.he} is tired of being told {a.he} is a good kid. {a.He} asks to be made. {ofshut}`,
    loan: `{a.full} needs {amount}. {a.He} does not say what for, which tells you what for.`,
    complaint: `{a.full} says {a.his} capo[b?, {b.full},] takes more than [b? {b.his}|a fair] share and treats [b? {b.his}|the] men like dogs. [b? {b.first}|The capo] is sitting three chairs down, listening, with a mouthful of bread.`,
  }, ''),
  answers: {
    yes: {
      say: each({ dispute: '"All right, {a.he} gets it."', sanction: '"Do what you have to do. I never heard it."', marry_out: '"Marry, with my blessing."', widow: '"{a.He} gets an envelope every month."', made: '"Next Thursday, then."', loan: '"Take it from the stash. Sign the book."', complaint: '[b? "{b.first} will do better."|"The capo will do better."]' }, '"Yes."'),
      hint: each({ dispute: 'The [b? {b.man}|man] who runs it now will remember losing it in front of everyone.', sanction: 'A killing with your blessing. Its consequences are yours too.', marry_out: 'A happy {a.man} is a loyal one. The old men will talk.', widow: 'Costs $1,500 and more. {a.His} children will remember who fed them.', made: 'The oath, the card, the pin.', loan: 'The family is {a.his} bank. {a.He} owes the family.', complaint: 'The capo will be humiliated in front of [b? {b.his}|the] men.' }, ''),
      does: [rule('yes')], ends: OUT,
    },
    // what the stash can't do, he can do himself, or do less of; and what nobody can do this year he can give his word on
    mine: {
      say: `"Not from the stash. From me."`, hint: [[(s) => !broke(s), `{amount} out of your own pocket. {a.He} will owe you, and nobody else.`]],
      if: 'kind:loan', does: [rule('mine')], ends: OUT,
    },
    less: { say: `"Something every month. What there is."`, hint: `$500 or so. {a.He} will know what a full one looks like.`, if: 'kind:widow', does: [rule('less')], ends: OUT },
    first: {
      say: `"When they open, yours is the first name I say."`, hint: `Your word, in front of the table, for three years. The Commission votes on the books every year, and you have a chair there.`,
      if: (s) => s.x.kind === 'made' && !!bar(s) && !!family.tableHooks.mayPromise?.(s.w, s.you, s.p('a')!), does: [rule('first')], ends: OUT,
    },
    no: {
      say: [[shut, '"Not while the books are shut."'], [notShut, '"Not yet."'], ...(each({ dispute: '"It stays right where it is. Pass the bread."', sanction: '"Not now. Not at my table."', marry_out: '"Find someone from the neighbourhood."', widow: '"Times are hard for everyone."', loan: '"Go to the shylock like everyone else."', complaint: '"A capo is a capo."' }, '"No."') as [When, string][])],
      hint: [[shut, '{a.He} knew that. {a.He} wanted to see your face when you said it.'], [notShut, '{a.He} will keep asking. Or {a.he} will stop asking you.'], ...(each({ dispute: 'The {a.man} who asked will remember being refused.', sanction: '{a.He} may wait. {a.He} may not.', marry_out: 'It will be obeyed, or seem to be.', widow: '{a.His} children will remember that too.', loan: 'The table will laugh. {a.He} will not.', complaint: 'The soldier goes back to a crew that knows {a.he} complained.' }, '') as [When, string][])],
      does: [rule('no')], ends: OUT,
    },
  },
  auto: 'yes',
  choice: (s) => { const o = outfit(s); return o && family.aiRuling(s.w, o, s.you, petition_(s)) ? 'yes' : 'no'; },
}, {
  yes: (s) => { const why = bar(s); return why ? { req: why, off: true } : undefined; },
  mine: (s) => (broke(s) ? { req: 'You have not got it either.', off: true } : undefined),
});

// ---------------------------------------------------------------- something to run

addWords({
  /** The street, unless the place is called after it already. */
  ofstreet: (s) => { const v = s.w.venues.find((y) => y.id === s.n('venue')); return !v ? ' on the avenue' : v.name.includes(v.street) ? '' : ` on ${v.street}`; },
});
addWords({ ofracket: (s) => { const v = s.w.venues.find((y) => y.id === s.n('venue')); return v?.racket ? `, where ${RACKETS[v.racket].label} runs` : ''; } });
const racketGiven = letter('racket_given', 'THE STREET', 'street', {
  domain: 'notices',
  cast: { venue: new NamedPlace(), capo: new Somebody(true) },
  title: `Something to run`,
  words: `[capo? {capo.full}|Somebody upstairs] gives you [venue? {venue}|a place]{ofstreet}{ofracket}. Ten cents of every dollar is yours. The rest goes up the stairs, and everybody upstairs will be counting.`,
  answers: {
    thank: { say: `[capo? "Thank {capo.him}, and mean it."|"Thank them, and mean it."]`, hint: [['a capo over him', `A bond with your capo.`], ['!a capo over him', `A bond with the one who gave it.`]], does: [new Esteem('capo', 'kicked_up', 5)], ends: `` },
    count: { say: `"What did it take last year? Exactly?"`, hint: `Cunning. You will know if the last man skimmed.`, ends: `The numbers did not add up. Someone has been eating before the family.` },
  },
  auto: 'thank',
}, { count: () => ({ req: 'Cunning 8' }) });

export const PETITION_CARDS = [petition, racketGiven];
