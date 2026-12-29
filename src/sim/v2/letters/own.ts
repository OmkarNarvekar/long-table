// What these letters need that neither a card nor kit.ts has yet.
import { OutfitPart } from '../../directors/parts';
import type { Cast, Ref } from '../../director';
import type { CardDef } from '../../cards/card';
import { SceneCard } from '../../cards/scene';
import { addWords, speak } from '../../cards/say';
import { sayPerson } from '../../directors/parts';
import { Result } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import type { Ctx } from '../../world';

/** An outfit that the caller names. The letter still stands if it has broken up since. */
class Named extends OutfitPart {
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.outfits[Number(who)]; }
}
export const named = () => new Named();

/** The ledger's line for money that the answer's `cost` has already taken. */
export class Booked extends Result {
  constructor(private readonly of: string, private readonly line: string) { super(); }
  run(s: Stage) { (s.w.ledger ??= []).push({ day: s.w.day, line: speak(s, this.line), amount: -Math.round(s.n(this.of)) }); }
}

/** It may be settled before any answer counts. `first` says so, and what is said then. */
type First = (s: Stage) => { said?: string } | undefined;
class Guarded extends SceneCard {
  constructor(id: string, def: CardDef, private readonly first: First) { super(id, def); }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    const his = x.me === undefined || Number(x.me) === c.w.player.charId;
    const settled = his ? this.first(this.stage(c, x)) : undefined;
    return settled ? settled.said : super.resolve(c, x, key);
  }
}
export const guarded = (usual: Partial<CardDef>) => (name: string, first: First, def: CardDef) => new Guarded(name, { waits: null, ...usual, ...def }, first);

addWords({
  /** Whoever leads the other side, if there is anybody in the part `head`: {v2lead} is his name, {v2lead.his} is his or hers. */
  v2lead: (s, form) => { const p = s.p('head'); return p ? sayPerson(s.c, p, form || 'full') : form || 'he'; },
});
