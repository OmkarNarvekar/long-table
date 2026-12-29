// What the letters of a score are built from: the job that they are about, the people who are found when they are cast, the card whose
// answers show their odds, and the live card for the ones that are a window on the plan.
import { type Answer, type CardDef } from '../cards/card';
import type { Formula } from '../cards/formula';
import { Live, type LiveDef } from '../cards/live';
import { SceneCard } from '../cards/scene';
import type { Stage } from '../cards/stage';
import { Part, type Cast, type Ref } from '../director';
import { dollars, PersonPart } from '../directors/parts';
import type { DecisionOption, Job, Person, World } from '../types';
import { isAlive, P, type Ctx } from '../world';
import { hears } from './after';
import { isScore } from './build';

export const jobOf = (w: World, x: Cast): Job | undefined => { const j = (w.jobs ?? []).find((q) => q.id === Number(x.job)); return isScore(j) ? j : undefined; };
/** A judge with something to lose, if there is one sitting. */
export function judge(w: World): Person | undefined { for (const s of w.seats ?? []) if (s.kind === 'judge') { const h = P(w, s.holder); if (h && isAlive(h)) return h; } return undefined; }

// ---------------------------------------------------------------- the cast

/** The job that the letter is about. Whoever brings the letter names it; it is never made up. */
export class TheJob extends Part {
  readonly of = 'job';
  readonly sole = false;
  fits(): [Ref, number][] { return []; }
  holds(c: Ctx, who: Ref) { return !!jobOf(c.w, { job: who }); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && !!jobOf(c.w, { job: who }); }
}
/** Whoever hears the figure. If there is nobody over the player, it is the player. */
export class Heard extends PersonPart {
  readonly sole = false;
  constructor() { super({ you: true, anywhere: true, age: [0, 130] }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { const j = jobOf(c.w, so); return [[((j && hears(c.w, j)) || c.w.people[c.w.player.charId]).id, 1]]; }
  holds() { return true; }
  there() { return true; }
  given() {}
}
/** Whoever it was taken from, if he is alive and it can go back to him: paper with numbers on it can't. */
export class Owner extends PersonPart {
  readonly sole = false;
  constructor() { super({ anywhere: true, age: [0, 130], optional: true }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { const j = jobOf(c.w, so), b = j && j.def !== 'bonds' ? P(c.w, j.score?.real.boss) : undefined; return b && isAlive(b) ? [[b.id, 1]] : []; }
  given() {}
}

// ---------------------------------------------------------------- the formula

/** A story of a formula's kind that leaves behind only what its own answers say: these letters had their memories before they had a formula. */
export class Kept implements Formula {
  readonly name: string;
  readonly must: Formula['must'];
  readonly ways: Formula['ways'];
  readonly parts = {};
  constructor(as: Formula) { this.name = as.name; this.must = as.must; this.ways = Object.fromEntries(Object.keys(as.ways).map((k) => [k, []])); }
  still() { return true; }
  after() { return []; }
}

// ---------------------------------------------------------------- the answers that show their odds

export interface ScoredAnswer extends Answer {
  /** What is shown beside it. `odds` is the same function that the dice are thrown against. */
  shown?: { odds: (s: Stage) => number; basis: (s: Stage) => string; good: (s: Stage) => string; bad: (s: Stage) => string };
  /** A sum that it takes (the answer pays it itself, with its line in the ledger): closed to a player who hasn't got it. */
  due?: (s: Stage) => number;
}
export interface ScoredDef extends CardDef {
  answers: Record<string, ScoredAnswer>;
  /** Asked before an answer is taken: false, and there is nobody left for it to mean anything to. */
  first?: (s: Stage) => boolean;
}
const pct = (p: number) => Math.round(Math.max(0.06, Math.min(0.95, p)) * 100);
export class Scored extends SceneCard {
  constructor(id: string, readonly scored: ScoredDef) { super(id, scored); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => {
      const { shown, due } = this.scored.answers[o.key], n = due?.(s);
      return { ...o, ...(shown ? { facts: { odds: pct(shown.odds(s)), basis: shown.basis(s), good: shown.good(s), bad: shown.bad(s) } } : {}), ...(n !== undefined && s.you.wealth < n ? { off: true, req: dollars(n) } : {}) };
    });
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    // one for the head of the house before this one, or one that was on the desk before it was a card, is the card's to see to
    if (this.scored.first && !(x.me !== undefined && Number(x.me) !== c.w.player.charId)) {
      if (Object.entries(this.parts).some(([k, p]) => !p.optional && x[k] === undefined)) x = { ...this.ready(c, x), ...x };
      if (!this.scored.first(this.stage(c, x))) return undefined;
    }
    return super.resolve(c, x, key);
  }
}

// ---------------------------------------------------------------- the window on the plan

/** A letter about a score that is still to be done. */
export class OfTheScore extends Live<Job> {
  constructor(id: string, def: LiveDef<Job>) { super(id, { waits: null, mood: 'plain', ...def }); }
  protected matter(s: Stage) { return jobOf(s.w, s.x); }
}
