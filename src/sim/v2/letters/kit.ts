// What the letters of the second edition share, on top of what every card has (cards/): the parts, words and results that only v2 has. A mechanic's
// letters are in a file of their own here, as a list of cards, and index.ts has a line for each list.
import type { Cast, Ref } from '../../director';
import { Later, NotePart, OutfitPart, PersonPart, sayPerson, SumPart } from '../../directors/parts';
import { Result, type Who } from '../../cards/results';
import { brought } from '../../cards/scene';
import type { Stage, When } from '../../cards/stage';
import type { CardDef } from '../../cards/card';
import { boss, era, lim, pay } from '../kit';
import { gameOf, storyLine } from '../small';
import { addWords, speak } from '../../cards/say';
import { isAlive, type Ctx } from '../../world';
import type { Outfit, Person } from '../../types';

export { Talk, Noise } from '../scenes/results';
export { Bond, Dread, Esteem, Owes, Shame, Slight, Wound, Health, Heat } from '../../cards/results';
export { Offer, Order, Plea, Quarrel, Caught, Reckoning, Summons, Against, Loan, Kindness, EVENT, asWritten } from '../../cards/formula';
export { ReasonPart, NotePart, OutfitPart } from '../../directors/parts';
export type { Stage } from '../../cards/stage';

/** The usual v2 letter: it is told at once, and never held for a quiet morning. */
export const letters = (usual: Partial<CardDef>) => brought({ waits: null, ...usual });

/** Whoever the caller says, whatever he is. The least that can be asked of anybody. */
export const him = (optional = false) => new PersonPart({ age: [0, 130], anywhere: true, optional });
/** A family or a gang that the caller names. */
export const them = (optional = false) => new OutfitPart({ optional });

type Finds<T> = (c: Ctx, so: Cast) => T | number | undefined;
/** `stays`: the letter is still about them if it has waited, whatever has become of them. */
interface FoundAs { optional?: boolean; stays?: boolean }
/** Somebody whom the city can point to: the boss, whoever holds a promise, the man on the other side of it. Nobody else will do, and no dice are thrown for him. */
export class Found extends PersonPart {
  override readonly sole = false;
  constructor(private readonly find: Finds<Person>, private readonly as: FoundAs = {}) { super({ age: [0, 130], anywhere: true, optional: as.optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const q = this.find(c, so), p = typeof q === 'number' ? c.w.people[q] : q; return p && (this.as.stays || isAlive(p)) ? [[p.id, 1]] : []; }
  override given() {}
  override holds(c: Ctx, who: Ref, so: Cast) { return this.as.stays || super.holds(c, who, so); }
  override there(c: Ctx, who: Ref | undefined) { return this.as.stays ? who !== undefined && who !== '' && !!c.w.people[Number(who)] : super.there(c, who); }
}
/** A family or a gang, found the same way. */
export class FoundOutfit extends OutfitPart {
  constructor(private readonly find: Finds<Outfit>, private readonly as: FoundAs = {}) { super({ optional: as.optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const q = this.find(c, so), o = typeof q === 'number' ? c.w.outfits[q] : q; return o && (this.as.stays || !o.dissolved) ? [[o.id, 1]] : []; }
  override holds(c: Ctx, who: Ref, so: Cast) { return this.as.stays || super.holds(c, who, so); }
}
/** One that the caller names, and that the letter is still about if it has broken up since. */
class Named extends OutfitPart {
  override there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.outfits[Number(who)]; }
}
export const named = () => new Named();
/** Somebody whom the caller names, if there is anybody. -1 is nobody, and so is leaving him out: nobody is found for him. */
export class Maybe extends Later {
  override holds(c: Ctx, who: Ref, so: Cast) { return Number(who) < 0 || super.holds(c, who, so); }
}
/** Something that the caller says, or that is worked out, and is told as it is. */
export const note = (how: (c: Ctx, so: Cast) => Ref = () => '', optional = false) => new NotePart(how, optional);
/** A note that is kept as one thing and said as another: a key, and its label. */
export class Says extends NotePart {
  constructor(private readonly words: (c: Ctx, v: Ref, so: Cast, form: string) => string, how: (c: Ctx, so: Cast) => Ref = () => '', optional = false) { super(how, optional); }
  override say(c: Ctx, v: Ref, form = '', so: Cast = {}) { return this.words(c, v, so, form); }
}
/** What is only found out by doing it. An answer puts it in the cast (`s.x.told = ...`), and its ending has it in the middle of something: [told? {told}|]. */
export class LaterNote extends NotePart {
  constructor() { super(() => '', true); }
  override fits(): [Ref, number][] { return []; }
}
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
  /** What an answer found out as it was done (`s.x.told`). */
  told: (s) => String(s.x.told ?? ''),
  /** Whoever leads the other side, if there is anybody in the part `head`: {v2lead} is his name, {v2lead.his} is his or hers. */
  v2lead: (s, form) => { const p = s.p('head'); return p ? sayPerson(s.c, p, form || 'full') : form || 'he'; },
  /** One of the few that he came up with, or failing them the baker. */
  oldfriend: (s) => s.w.people[gameOf(s.w).friends[0]?.id]?.first ?? 'the baker',
});
export type { Cast, Ctx, Outfit, Who };
