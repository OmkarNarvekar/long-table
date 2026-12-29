// How a case begins: somebody has been picked up, and there are a few weeks in which to find a lawyer. The hearing itself is on the docket.
import { evMonth, evOpt as opt, type EventCtx } from '../../events';
import { director } from '../../director';
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { PersonPart } from '../../directors/parts';
import { callCivicDebt, civicDebts } from '../../favours';
import { jail } from '../../prison';
import { jobNoun, labelOf } from '../../jobs';
import { bestLawyer } from '../../law';
import { lawyerKept, lawyerPrice } from '../../precautions';
import { counsel } from '../../somebody';
import { he, He, him, his, nm } from '../../text';
import type { DecisionOption } from '../../types';
import { kinLabel, remember } from '../../world';
import { $, era, isAlive, me, nid, P, pay, type Ctx, type Person } from '../kit';
import { casesNow, jobOf } from './state';
import { nearest } from './near';
import type { DocketV2, MatterV2 } from './types';

/** Puts it on the list, some weeks from now. */
export function list(c: Ctx, matter: MatterV2, o: { grade: number; self?: boolean; scene: string; days?: number; from?: number }): DocketV2 {
  const d: DocketV2 = { id: nid(c.w), day: c.w.day + (o.days ?? c.rng.int(18, 34)), matter, grade: o.grade, self: o.self, scene: o.scene, from: o.from }; casesNow(c.w).docket.push(d); return d;
}
const stretch = (n: number) => (n === 1 ? 'a year' : `${n} years`);
export const crimeOf = (c: Ctx, job: number | undefined) => { const j = jobOf(c.w, job); return j ? jobNoun(j.def) : 'something in a warehouse'; };

// ---------------------------------------------------------------- who will stand up for him

const isLawyer = (p: Person) => p.role === 'lawyer';
const PRICE = { local: 260, best: 1100 };
/** The lawyers that anybody can have. Every letter in which one is chosen offers the same ones. */
function lawyers(c: Ctx): DecisionOption[] {
  const { w } = c, p = me(w), name = P(w, w.player.counsel) && isAlive(P(w, w.player.counsel)) ? counsel(w) : undefined, kept = lawyerKept(w), local = era(w, PRICE.local), best = era(w, PRICE.best), short = (n: number) => (p.wealth < n ? $(n) : undefined);
  const own = kept ? 0 : local;
  return [
    ...(isLawyer(p) ? [opt('self', '"I\'ll do it myself."', 'You\'re a lawyer. It costs nothing, and there\'s nobody to blame.')] : []),
    { ...opt('local', name ? `"Call ${name}."` : '"Get the lawyer from the neighbourhood."', `${own ? $(own) : 'Already paid for'}. The judge will wait for a few more questions, and the clerk has sharp eyes.`, short(own)), off: !!short(own) },
    { ...opt('best', `"Get ${bestLawyer(w)}."`, `${$(best)}. Judges are patient with ${bestLawyer(w).split(' ').pop()}, and nothing gets past the clerk.`, short(best)), off: !!short(best) },
    opt('court', '"The court can find one."', 'Free. Very few questions, and he\'ll have read the papers on the stairs.'),
  ];
}
const GRADE: Record<string, number> = { court: 0, local: 1, best: 2, self: 0 };
/** Pays for the one that was chosen. */
function hire(c: Ctx, k: string, who: Person): { grade: number; self?: boolean } {
  const { w } = c; if (k === 'local') { counsel(w); const n = lawyerKept(w) ? 0 : lawyerPrice(w, era(w, PRICE.local)); if (n) pay(w, -n, `a lawyer for ${who.id === me(w).id ? 'yourself' : who.first}`); } if (k === 'best') pay(w, -era(w, PRICE.best), `${bestLawyer(w)}'s bill`);
  return { grade: GRADE[k] ?? 0, self: k === 'self' };
}
const COMING = 'It\'ll be heard in a few weeks. The date is on the page about the law.';

// ---------------------------------------------------------------- the letters

const who = (c: Ctx, x: EventCtx) => c.w.people[Number(x.who)];
const matterFor = (c: Ctx, x: EventCtx, key: 'pinch' | 'friend'): MatterV2 => { const j = jobOf(c.w, Number(x.job)); return { key, who: Number(x.who), job: j?.id, years: Math.max(1, Number(x.years) || 1), crime: crimeOf(c, j?.id), hood: j?.hood ?? who(c, x).hood }; };

/** Whoever comes to ask about somebody who has been picked up: his own nearest, and never one of the player's. */
const caller = (c: Ctx, p: Person): Person | undefined => { const q = nearest(c.w, p); return q && q.houseId !== c.w.player.houseId ? q : undefined; };
function round(c: Ctx, p: Person): string {
  const q = caller(c, p); if (!q) return `Nobody has been round to ask about ${him(p)}. There isn't anybody but you.`;
  return `${cap(his(p))} ${kinLabel(c.w, p, q) ?? 'cousin'} ${q.first} has been round. ${He(q)}'s brought a cake, and ${he(q)}'s sitting in your kitchen until you say something.`;
}

/** A letter that ends in choosing a lawyer. What it is about is whoever will need him: the player, a man of his, or whoever is asking. */
class ForTheDefence extends Live<Person> {
  constructor(id: string, private readonly about: string, def: LiveDef<Person>) { super(id, { stamp: 'THE LAW', art: 'court', waits: null, ...def }); }
  protected matter(s: Stage) { const p = s.p(this.about); return this.about === 'who' && !isAlive(p) ? undefined : p; }
}
const anybody = (you = false) => new PersonPart({ you, age: [0, 130], anywhere: true });

const LETTERS = [
  new ForTheDefence('v2_picked_up', 'you', {
    cast: { who: anybody(true) },
    title: 'They\'ve come for you',
    words: ({ c, x }) => { const j = jobOf(c.w, Number(x.job)), n = Math.max(1, Number(x.years) || 1); return `${evMonth(c)}. There were two of them, and they waited while you found your other shoe. It's about ${j ? `“${labelOf(j)}”` : 'a piece of work'}, on ${c.w.hoods[j?.hood ?? me(c.w).hood].name}. You were out again by supper, and you have to come back for the trial. If it goes badly it's ${stretch(n)}.\n\nThey've got one witness. Everybody only ever needs one.`; },
    choices: ({ c, x }) => { const p = me(c.w), j = jobOf(c.w, Number(x.job)), owed = p.outfitId !== null && j ? civicDebts(c.w, p.outfitId, j.hood).length : 0; return [...lawyers(c), ...(owed ? [opt('alibi', '"Somebody over there saw me at home."', 'A family that owes yours will swear to it. The neighbourhood lawyer comes with it.')] : []), opt('plea', '"Tell them I did it."', `Half the time, for certain, and no trial: ${stretch(Math.max(1, Math.round(Number(x.years) / 2)))}.`)]; },
    auto: ({ w }) => (me(w).wealth > era(w, PRICE.best) * 2 ? 'best' : me(w).wealth > era(w, PRICE.local) ? 'local' : 'court'),
    chosen: ({ c, x }, _p, k) => {
      const p = me(c.w), m = matterFor(c, x, 'pinch') as Extract<MatterV2, { key: 'pinch' }>;
      if (k === 'plea') { const n = Math.max(1, Math.round(m.years / 2)); jail(c, p, n, m.crime.replace(/^the /, '')); return `You said it to a judge who was eating a sandwich. It took four minutes, and it was ${stretch(n)}.`; }
      let said = ''; if (k === 'alibi' && p.outfitId !== null) { const a = callCivicDebt(c, p.outfitId, m.hood, 'gave_alibi'); if (a) { m.alibi = a.id; said = `${nm(a)} has sworn that you were at ${his(a)} kitchen table all night, and has told them what you ate. `; } }
      list(c, m, { ...hire(c, k === 'alibi' ? 'court' : k, p), ...(k === 'alibi' ? { grade: 1 } : {}), scene: 'v2_trial' }); return `${said}${COMING}`;
    },
  }),

  new ForTheDefence('v2_friend_up', 'who', {
    cast: { who: anybody() },
    title: (s) => `They've got ${s.p('who')!.first}`,
    words: ({ c, x }) => { const p = who(c, x), j = jobOf(c.w, Number(x.job)); return `${evMonth(c)}. ${nm(p)} was picked up on ${c.w.hoods[j?.hood ?? p.hood].name}, about ${j ? `“${labelOf(j)}”` : 'some work of yours'}. ${He(p)} hasn't said who else was there, and ${he(p)} has been asked eleven times. They've found somebody who says that ${he(p)} was seen.\n\n${round(c, p)}`; },
    choices: ({ c, x }) => [...lawyers(c), opt('alone', `"${who(c, x).first} will have to manage."`, 'It costs nothing today.')], auto: 'court',
    chosen: ({ c, x }, p, k) => {
      const m = matterFor(c, x, 'friend') as Extract<MatterV2, { key: 'friend' }>;
      if (k === 'alone') { remember(c.w, p.id, me(c.w).id, { kind: 'betrayal', act: 'left_me_inside', w: 14 }); if (c.rng.chance(0.6)) { jail(c, p, m.years, m.crime.replace(/^the /, '')); return `${p.first} got ${stretch(m.years)}. ${caller(c, p) ? 'The cake was still on your table.' : 'It was in the paper, on page nine.'}`; } return `The jury let ${him(p)} go. ${He(p)} walked past your door on the way home, and didn't stop.`; }
      list(c, m, { ...hire(c, k, p), scene: 'v2_trial' }); return `You'll be sitting next to ${him(p)}. ${COMING}`;
    },
  }),

  new ForTheDefence('v2_accused', 'da', {
    cast: { da: anybody() },
    title: 'They say that you bought a juror',
    words: ({ c }, da) => `${evMonth(c)}. ${nm(da)} came to your house, which prosecutors don't do, and stood in the hall looking at your coats. There's a new charge. They say that somebody on one of your juries was paid, and that you did the paying. There's only one witness. “It's me,” said ${da.last}, and went home on foot.\n\nYou opened a drawer that you hadn't opened for a long time. The note was still there. So was the receipt.`,
    choices: ({ c }) => lawyers(c), auto: 'court',
    chosen: ({ c }, _da, k) => { const p = me(c.w); list(c, { key: 'bought', who: p.id, years: 3, crime: 'a juror who was paid', hood: p.hood }, { ...hire(c, k, p), scene: 'v2_reckoning' }); return `You put both of them in your inside pocket. ${COMING}`; },
  }),
];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const wireLetters = () => director.add(...LETTERS);
