// What the cards about the people who pay share. A card asks for somebody on one of the player's own lists (sim/lists), and an answer changes
// how they stand on it. Which racket it is never comes into it: a card says `round` or `loans`, which is what the racket's sheet says too.
import { addFacts, Fact, type Cast, type Ref } from '../../director';
import { NotePart, PersonPart, SumPart, type AsksPerson } from '../../directors/parts';
import { FOR } from '../../lists/loans';
import { lim, myLists, now, payer, type ListKind, type People } from '../../lists';
import type { Payer } from '../../lists/types';
import type { Person, World } from '../../types';
import type { Ctx } from '../../world';
import { Result } from '../results';
import type { Stage } from '../stage';

addFacts(
  new Fact('shopkeepers who pay him', ({ w }) => myLists(w, 'round').some((l) => l.xs.length)),
  new Fact('people who owe him', ({ w }) => myLists(w, 'loans').some((l) => l.xs.length)),
);

type Test = (x: Payer, l: People) => boolean;
/** Somebody on a list of the player's. They have to be on it still when the letter is read. */
export class Pays extends PersonPart {
  constructor(private readonly kind: ListKind | undefined, private readonly also_: Test = () => true, want: AsksPerson = {}) { super({ age: [18, 120], life: false, ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { return myLists(w, this.kind).flatMap((l) => l.xs.filter((x) => this.also_(x, l)).flatMap((x) => l.person(x) ?? [])); }
  protected weigh() { return 1; }
  there(c: Ctx, who: Ref | undefined) { return super.there(c, who) && !!payer(c.w, who, this.kind); }
}
const the = (s: string) => s.replace(/^an? /, 'the ');
/** What their shop is called. */
export const shopOf = (w: World, id: Ref | undefined) => { const x = payer(w, id)?.x, v = x?.spot === undefined ? undefined : w.venues.find((q) => q.id === x.spot); return v ? the(v.name) : 'the shop'; };
export class ShopOf extends NotePart { constructor(key = 'who') { super(({ w }, so) => shopOf(w, so[key])); } }
/** What they borrowed it for, and what they owe today. */
export class ForWhat extends NotePart { constructor(key = 'who') { super(({ w }, so) => FOR[payer(w, so[key])?.x.why ?? 'rent'].line); } }
export class StillOwed extends SumPart { constructor(key = 'who', share = 1) { super(({ w }, so: Cast) => { const l = payer(w, so[key], 'loans'); return now(w, (l?.x.owed ?? 60) * share); }); } }

// ---- what an answer does to somebody on a list
abstract class ToPayer extends Result {
  constructor(readonly who: string = 'who') { super(); }
  protected abstract to(s: Stage, x: Payer, l: People): void;
  run(s: Stage) { const f = payer(s.w, s.x[this.who]); if (f) this.to(s, f.x, f.l); }
}
/** They like the player more, or less, and fear them more, or less. */
export class Warms extends ToPayer { constructor(readonly like: number, readonly fear = 0, who = 'who') { super(who); } protected to(_s: Stage, x: Payer) { x.like = lim(x.like + this.like); x.fear = lim(x.fear + this.fear); } }
/** And so does everybody else on the same list, because people talk. */
export class Talked extends ToPayer { constructor(readonly like: number, readonly fear = 0, who = 'who') { super(who); } protected to(_s: Stage, x: Payer, l: People) { for (const y of l.xs) if (y !== x) { y.like = lim(y.like + this.like); y.fear = lim(y.fear + this.fear); } } }
/** Nobody asks them for anything for two months. */
export class LetOff extends ToPayer { protected to(_s: Stage, x: Payer, l: People) { l.letOff(x); } }
/** They are asked for this from now on: 0 is a little, 2 all they can bear. */
export class AskedFor extends ToPayer { constructor(readonly n: 0 | 1 | 2, who = 'who') { super(who); } protected to(_s: Stage, x: Payer) { x.ask = this.n; } }
/** They are off the list for good. */
export class Off extends ToPayer { protected to(_s: Stage, x: Payer, l: People) { l.drop(x); } }
/** They have stopped having coffee with whoever it was. */
export class Hushed extends ToPayer { protected to(_s: Stage, x: Payer) { x.talks = undefined; } }
/** They find what they were behind with. */
export class CaughtUp extends ToPayer { protected to(_s: Stage, x: Payer) { x.late = 0; } }
/** What they owe is so many times what it was. */
export class Owed extends ToPayer { constructor(readonly by: number, who = 'who') { super(who); } protected to(_s: Stage, x: Payer) { if (x.owed !== undefined) x.owed = Math.min(260, x.owed * this.by); } }
/** It is the player's own money now, and comes back to him. */
export class Lent extends ToPayer { protected to(_s: Stage, x: Payer) { x.lent = 1; } }
/** The shop does better, or worse. */
export class Trade extends ToPayer { constructor(readonly by: number, who = 'who') { super(who); } protected to(_s: Stage, x: Payer) { x.can = Math.max(0.45, Math.min(1.9, x.can * this.by)); } }
/** The debt is somebody else's now. */
export class PassesTo extends ToPayer { constructor(readonly next: string, who = 'who') { super(who); } protected to(s: Stage, x: Payer, l: People) { const p = s.p(this.next); if (!p || p.died !== undefined || p.outfitId !== null || l.of(p.id)) { l.drop(x); return; } x.who = p.id; x.late = 0; x.since = s.w.day; x.talks = undefined; x.off = undefined; } }
