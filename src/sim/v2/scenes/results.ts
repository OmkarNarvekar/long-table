// Results that a set piece can have, besides the ones that every card has (cards/results.ts): what v2 counts and the base game doesn't.
import { Result } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import { known, lim, mine, noise, orgOf, pay, type Person } from '../kit';
import { gainTrait } from '../../world';

/** Money in, or out, with its line in the ledger. `times` of a sum that is in the scene. */
export class Earns extends Result {
  constructor(readonly sum: string, readonly times: number, readonly line: string) { super(); }
  run(s: Stage) { pay(s.w, s.n(this.sum) * this.times, this.line); }
}
/** How well known his outfit is, and how far its word is trusted. */
export class Talk extends Result {
  constructor(readonly presence: number, readonly word: number) { super(); }
  run(s: Stage) { known(s.w, mine(s.w), this.presence, this.word); }
}
/** What the police have heard of his outfit: more of it, or less. */
export class Noise extends Result {
  constructor(readonly of: 'jobs' | 'rackets', readonly by: number) { super(); }
  run(s: Stage) { noise(s.w, mine(s.w), this.of, this.by); }
}
/** Two drawers with less in them. `keeps` is the share that is left. */
export class Forgotten extends Result {
  constructor(readonly keeps: number) { super(); }
  run(s: Stage) { const o = mine(s.w); if (o) { const g = orgOf(s.w, o); g.noise.jobs = lim(g.noise.jobs * this.keeps); g.noise.rackets = lim(g.noise.rackets * this.keeps); } s.you.heat = (s.you.heat ?? 0) * this.keeps; }
}
export const marks = (s: Stage, p: Person | undefined, trait: string, why: string) => { if (p && p.died === undefined && !p.traits.includes(trait)) gainTrait(s.w, p, trait, why); };
