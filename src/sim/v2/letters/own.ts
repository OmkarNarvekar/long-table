// What the letters of the big chairs, the town and the handing on need besides kit.ts.
import type { Cast, Ref } from '../../director';
import { OutfitPart, PersonPart, SumPart } from '../../directors/parts';
import type { Formula } from '../../cards/formula';
import { addWords, type Say } from '../../cards/say';
import type { CardDef } from '../../cards/card';
import { SceneCard } from '../../cards/scene';
import type { Stage } from '../../cards/stage';
import type { DecisionOption } from '../../types';
import { isAlive, P, type Ctx } from '../../world';

/** Somebody whom the rest of what the letter was brought with picks out. Nobody else will do, and no dice are thrown for him. */
export class Of extends PersonPart {
  override readonly sole = false;
  constructor(private readonly find: (c: Ctx, so: Cast) => number | undefined, optional = false) { super({ age: [0, 130], anywhere: true, optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const p = P(c.w, this.find(c, so)); return p && isAlive(p) ? [[p.id, 1]] : []; }
  override given() {}
}
/** The same, of an outfit. */
export class OutfitOf extends OutfitPart {
  constructor(private readonly find: (c: Ctx, so: Cast) => number | undefined, optional = false) { super({ optional }); }
  override fits(c: Ctx, so: Cast): [Ref, number][] { const o = c.w.outfits[this.find(c, so) ?? -1]; return o && !o.dissolved ? [[o.id, 1]] : []; }
}
/** A sum that the caller, or what it brought, has already settled. */
export const sumOf = (find: (c: Ctx, so: Cast) => number) => new SumPart(find);

/** The kind of story that it is, without what that kind remembers: these letters say for themselves who remembers what. */
export function bare<F extends Formula>(f: F): F {
  return Object.assign(Object.create(Object.getPrototypeOf(f)) as F, f, { ways: Object.fromEntries(Object.keys(f.ways).map((k) => [k, []])) });
}

/** An ending that is worked out as the answer is given: `does: then((s) => '...'), ends: TOLD`. Nothing returned is nothing said. */
export const then = (how: (s: Stage) => string | void) => [(s: Stage) => { s.x.told = how(s) || ''; }];
export const TOLD: Say = [[(s) => !!s.x.told, '{told}']];
addWords({ told: (s) => String(s.x.told ?? '') });

/** A card with an answer that is shut for a reason of its own. */
export class Shut extends SceneCard {
  constructor(id: string, def: CardDef, private readonly key: string, private readonly why: string, private readonly when: (s: Stage) => boolean) { super(id, { waits: null, ...def }); }
  override options(c: Ctx, x: Cast): DecisionOption[] { const all = super.options(c, x); return this.when(this.stage(c, x)) ? all.map((o) => (o.key === this.key ? { ...o, req: this.why, off: true } : o)) : all; }
}
