// What the cards about a place with a front and a back share. They ask a `Kept` (places/kept.ts) about it and never whose it is, so the same card
// is told to a soldier with a racket behind a bakery and to a baker with a card game behind his own.
import { those } from '../../data/rackets';
import type { Label } from '../../data/rackets/kit';
import { addFacts, Fact, Part, type Cast, type Ref } from '../../director';
import { PersonPart } from '../../directors/parts';
import { allKept, keptAt, type Kept } from '../../places/kept';
import type { Person } from '../../types';
import type { Ctx } from '../../world';
import { Result } from '../results';
import type { Stage } from '../stage';

addFacts(new Fact('a front and a back', ({ w }) => allKept(w).some((k) => k.open)));

/** A place of the player's that has both. {place} is what it is called. */
export class FrontPart extends Part {
  readonly of = 'front';
  constructor(private readonly also: (k: Kept) => boolean = () => true) { super(); }
  fits({ w }: Ctx): [Ref, number][] { return allKept(w).filter((k) => k.open && k.keeper && this.also(k)).map((k) => [k.ref, 1]); }
  holds({ w }: Ctx, who: Ref) { return !!keptAt(w, who); }
  there(c: Ctx, who: Ref | undefined) { return super.there(c, who) && !!keptAt(c.w, who); }
  say({ w }: Ctx, who: Ref, form = '') { const k = keptAt(w, who); if (!k) throw new Error('a front that is not there'); if (form === 'stuff') return k.shop.stuff; return k.place; }
}
/** Only with something like this behind it. */
export const backed = (...labels: Label[]) => { const ks = those(...labels); return (k: Kept) => !!k.racket && ks.includes(k.racket); };
/** Whoever stands behind the counter there. */
export class KeeperOf extends PersonPart {
  constructor(private readonly key = 'place') { super({ age: [14, 120], life: false }); }
  protected pool({ w }: Ctx, so: Cast): Iterable<Person> { const p = keptAt(w, so[this.key])?.keeper; return p ? [p] : []; }
}
const at = (s: Stage) => keptAt(s.w, s.x.place);

/** Fewer people buy there (a share of them), and they say less for it. Below nought, it is the other way about. */
export class Hurts extends Result { constructor(readonly custom: number, readonly name: number) { super(); } run(s: Stage) { at(s)?.hurt(this.custom, this.name); } }
/** Nothing goes on in the back for so many days. */
export class Rests extends Result { constructor(readonly days: number) { super(); } run(s: Stage) { at(s)?.rest(this.days); } }
/** City Hall loses the last page of the file. */
export class Forgets extends Result { run(s: Stage) { at(s)?.forget(); } }
/** It is written on the licence. */
export class Marks extends Result { run(s: Stage) { const k = at(s); if (k && k.left > 1) k.hits.push(s.w.day); } }
/** There is somebody new behind the counter. */
export class NewKeeper extends Result { run(s: Stage) { at(s)?.anew(s.c); } }
/** A line on the page of whoever lives honestly, that somebody could read out. For anybody else it is only Tuesday. */
export class Crossed extends Result { constructor(readonly t: string, readonly knows: string) { super(); } run(s: Stage) { at(s)?.crossed(this.t, s.p(this.knows)?.id); } }
/** One more would take the licence. */
export const lastOne = (s: Stage) => (at(s)?.left ?? 9) <= 1;
