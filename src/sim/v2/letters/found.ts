// What these letters need that the kit hasn't got: parts that are worked out from the city when the letter is cast (so that a letter which was
// on the desk before it was a card can still be answered), a note with its own way of being said, a formula that adds no memories, and a card
// for a business that may be over by the time that it is answered. All of it could move to kit.ts.
import type { Cast, Ref } from '../../director';
import type { Formula } from '../../cards/formula';
import { Result } from '../../cards/results';
import { speak } from '../../cards/say';
import { SceneCard } from '../../cards/scene';
import type { CardDef } from '../../cards/card';
import type { Stage } from '../../cards/stage';
import { Later, NotePart, OutfitPart, PersonPart } from '../../directors/parts';
import type { Outfit, Person } from '../../types';
import type { Ctx } from '../../world';

/** Somebody whom the world can point to: the boss, the consigliere, the man on the other side of it. */
export class Found extends PersonPart {
  override readonly sole = false;
  constructor(private readonly find: (c: Ctx, so: Cast) => Person | undefined, optional = false) { super({ age: [0, 130], anywhere: true, optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const p = this.find(c, so); return p ? [[p.id, 1]] : []; }
  override holds() { return true; }
  override there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
/** An outfit, found the same way. With nothing to find, it is only there when the caller names it (and -1 is nobody). */
export class Theirs extends OutfitPart {
  constructor(private readonly find: (c: Ctx, so: Cast) => Outfit | undefined = () => undefined, optional = false) { super({ optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const o = this.find(c, so); return o ? [[o.id, 1]] : []; }
  override holds() { return true; }
}
/** Somebody whom the caller names, or -1 for nobody. */
export class MaybeHim extends Later {
  override holds(c: Ctx, who: Ref, so: Cast) { return Number(who) < 0 || super.holds(c, who, so); }
}
/** Something the caller says, or that is worked out, and is told as it is. */
export const note = (how: (c: Ctx, so: Cast) => Ref = () => '', optional = false) => new NotePart(how, optional);
/** A note that is kept as one thing and said as another: a key, and its label. */
export class Says extends NotePart {
  constructor(private readonly words: (c: Ctx, v: Ref, so: Cast, form: string) => string, how: (c: Ctx, so: Cast) => Ref = () => '', optional = false) { super(how, optional); }
  override say(c: Ctx, v: Ref, form = '', so: Cast = {}) { return this.words(c, v, so, form); }
}
/** The same kind of story, with nothing remembered but what the card says for itself. These letters remember what they did before they were
 *  cards: take `bare` off a card for it to remember what its formula does. */
export const bare = <F extends Formula>(f: F): F => Object.assign(f, { ways: Object.fromEntries(Object.keys(f.ways).map((k) => [k, []])) });
/** The line in the ledger for money that an answer's `cost` has taken. */
export class Ledger extends Result {
  constructor(private readonly of: string, private readonly line: string) { super(); }
  run(s: Stage) { (s.w.ledger ??= []).push({ day: s.w.day, line: speak(s, this.line), amount: -Math.round(s.n(this.of)) }); }
}
/** A card about something that may be over before it is answered: then nothing is done, and nothing is paid. */
export class Unless extends SceneCard {
  constructor(id: string, def: CardDef, private readonly over: (s: Stage) => boolean, private readonly said?: string) { super(id, def); }
  override resolve(c: Ctx, x: Cast, key: string): string | void {
    const his = x.me === undefined || Number(x.me) === c.w.player.charId;
    return his && this.over(this.stage(c, x)) ? this.said : super.resolve(c, x, key);
  }
}
export const unless = (usual: Partial<CardDef>) => (over: (s: Stage) => boolean, said?: string) => (name: string, def: CardDef) => new Unless(name, { waits: null, ...usual, ...def }, over, said);
