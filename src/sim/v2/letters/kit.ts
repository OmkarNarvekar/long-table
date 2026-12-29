// What the letters of the second edition share, on top of what every card has (cards/): the parts, words and results that only v2 has. A mechanic's
// letters are in a file of their own here, as a list of cards, and index.ts has a line for each list.
import type { Cast } from '../../director';
import { OutfitPart, PersonPart, SumPart } from '../../directors/parts';
import { Result, type Who } from '../../cards/results';
import { brought } from '../../cards/scene';
import type { Stage, When } from '../../cards/stage';
import type { CardDef } from '../../cards/card';
import { boss, era, lim, pay } from '../kit';
import { gameOf, storyLine } from '../small';
import { addWords, speak } from '../../cards/say';
import { isAlive, type Ctx } from '../../world';
import type { Outfit } from '../../types';

export { Talk, Noise } from '../scenes/results';
export { Bond, Dread, Esteem, Owes, Shame, Slight, Wound, Health, Heat } from '../../cards/results';
export { Offer, Order, Plea, Quarrel, Caught, Reckoning, Summons, Against, Loan, Kindness, EVENT } from '../../cards/formula';
export { ReasonPart, NotePart, OutfitPart } from '../../directors/parts';
export type { Stage } from '../../cards/stage';

/** The usual v2 letter: it is told at once, and never held for a quiet morning. */
export const letters = (usual: Partial<CardDef>) => brought({ waits: null, ...usual });

/** Whoever the caller says, whatever he is. The least that can be asked of anybody. */
export const him = (optional = false) => new PersonPart({ age: [0, 130], anywhere: true, optional });
/** A family or a gang that the caller names. */
export const them = (optional = false) => new OutfitPart({ optional });
/** Money of 1945, in this year's. */
export const sum = (n: number) => new SumPart(({ w }) => era(w, n));
/** Whoever runs the outfit that has this part, if there is anybody. */
export const bossIn = (key: string) => (s: Stage) => { const o = s.w.outfits[Number(s.x[key])]; return [o && boss(s.w, o)]; };
export const hasBoss = (key: string): When => (s) => isAlive(bossIn(key)(s)[0]);

/** Money in or out, with its line in the ledger. */
export class Money extends Result {
  constructor(private readonly of: string, private readonly times: number, private readonly line: string) { super(); }
  run(s: Stage) { pay(s.w, s.n(this.of) * this.times, speak(s, this.line)); }
}
/** Somebody's outfit would like to see more of him. `stage` is how far it has got. */
export class Invited extends Result {
  constructor(private readonly from: string, private readonly stage: 0 | 1 | 2) { super(); }
  run(s: Stage) { gameOf(s.w).invited = { from: s.n(this.from), stage: this.stage, since: s.w.day }; }
}
/** A line in the story of the first years. */
export class Story extends Result {
  constructor(private readonly line: string) { super(); }
  run(s: Stage) { storyLine(s.w, speak(s, this.line)); }
}
/** How steady his friends are. */
export class Nerve extends Result {
  constructor(private readonly by: number) { super(); }
  run(s: Stage) { const g = gameOf(s.w); g.nerve = lim(g.nerve + this.by); }
}
addWords({
  /** One of the few that he came up with, or failing them the baker. */
  oldfriend: (s) => s.w.people[gameOf(s.w).friends[0]?.id]?.first ?? 'the baker',
});
export type { Cast, Ctx, Outfit, Who };
