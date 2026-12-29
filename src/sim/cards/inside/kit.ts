// What the cards of prison have of their own: the words that only make sense inside, one fact, and two ways of costing the sentence.
import { yearOf } from '../../calendar';
import { addFacts, Fact } from '../../director';
import { PRISONS } from '../../data/seats';
import { isJailed, type Ctx } from '../../world';
import { Over } from '../people';
import { addWords } from '../say';
import type { Stage } from '../stage';

const until = (s: Stage) => s.you.inside?.until ?? s.you.prisonUntil;

addWords({
  /** The prison that he is in, */
  penname: (s) => PRISONS.find((q) => q.key === s.you.inside?.prison)?.name ?? 'the prison',
  /** the days that are left, */
  pendays: (s) => String(Math.max(30, (until(s) ?? s.w.day + 400) - s.w.day)),
  /** the year that he gets out, */
  penout: (s) => { const u = until(s); return u ? String(yearOf(u)) : 'a long way off'; },
  /** and the last night that he and the house could talk. A man held for trial hasn't had one. */
  pennight: (s) => (s.you.inside?.pretrial ? 'the night they took you' : 'the night before the trial'),
  presence: (s) => String(s.you.skills.presence),
});
addFacts(new Fact('serving a sentence', ({ p }) => !p.inside?.pretrial));

/** His boss, who may be in the letter already as the man above him, or as the one who came. */
export class Boss extends Over {
  readonly sole = false;
  constructor() { super('boss', { optional: true }); }
}

export const inPrison = (c: Ctx) => (id: number) => isJailed(c.w, c.w.people[id]);
/** So many days off. */
export const sooner = (days: number) => (s: Stage) => {
  const p = s.you, low = s.w.day + 14;
  if (p.inside?.until) p.inside.until = Math.max(low, p.inside.until - days);
  if (p.prisonUntil) p.prisonUntil = Math.max(low, p.prisonUntil - days);
};
