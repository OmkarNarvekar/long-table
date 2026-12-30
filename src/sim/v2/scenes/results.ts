// Results that a set piece can have, besides the ones that every card has (cards/results.ts): what v2 counts and the base game doesn't.
import { Result, type Who } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import { enlist } from '../../family';
import { die } from '../../life';
import { jail } from '../../prison';
import { isAlive, isInside, known, lim, mine, noise, orgOf, pay, type Person } from '../kit';
import { gainTrait } from '../../world';

const people = (s: Stage, who: Who): Person[] => (typeof who === 'function' ? who(s) : [s.p(who)]).filter((p): p is Person => isAlive(p));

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
/** Somebody dies: of something, or by somebody's hand. `how` is what the notices say: 'a bad heart', 'shot', 'murder'. */
export class Dies extends Result {
  constructor(readonly who: Who, readonly how: string, readonly by?: string, readonly at?: { place?: string; scene?: string; reason?: string }) { super(); }
  run(s: Stage) { for (const p of people(s, this.who)) die(s.c, p, this.how, this.by === undefined ? undefined : s.p(this.by)?.id, this.at); }
}
/** Somebody goes away for so many years. */
export class Jailed extends Result {
  constructor(readonly who: Who, readonly years: number, readonly crime: string) { super(); }
  run(s: Stage) { for (const p of people(s, this.who)) if (!isInside(s.w, p)) jail(s.c, p, this.years, this.crime); }
}
/** Somebody works for his outfit from now on, on his word. Nothing happens if he hasn't got one, or if they're in one already. */
export class Joins extends Result {
  constructor(readonly who: Who) { super(); }
  run(s: Stage) { const o = mine(s.w); if (o) for (const p of people(s, this.who)) if (p.outfitId === null) enlist(s.c, o, p, s.you); }
}
export const marks = (s: Stage, p: Person | undefined, trait: string, why: string) => { if (p && p.died === undefined && !p.traits.includes(trait)) gainTrait(s.w, p, trait, why); };
