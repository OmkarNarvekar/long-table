// What the letters of the umbrella, the bonds and the court have that the other cards don't. (What any of v2 could use is in kit.ts.)
import { anew } from '../../again';
import type { Cast } from '../../director';
import { Plea } from '../../cards/formula';
import { Result, type Does } from '../../cards/results';
import { openLines, speak } from '../../cards/say';
import { SceneCard } from '../../cards/scene';
import type { Stage } from '../../cards/stage';
import type { CardDef } from '../../cards/card';
import { NotePart } from '../../directors/parts';
import type { Ctx } from '../../world';

/** A plea that leaves nothing of its own behind: what is remembered, and how much, is all said on the card. */
export class Silent extends Plea {
  protected leaves(): Record<string, readonly Does[]> { return { help: [], half: [], refuse: [], squeeze: [] }; }
}
/** The line in the ledger for a sum that the answer's `cost` has taken. */
export class Ledger extends Result {
  constructor(private readonly of: string, private readonly line: string) { super(); }
  run(s: Stage) { const n = s.n(this.of); if (n) (s.w.ledger ??= []).push({ day: s.w.day, line: speak(s, this.line), amount: -n }); }
}
/** What is only found out by doing it: an answer puts it in the cast (`s.x.told`), and its ending says it, as `[told? {told}|]`. */
export class Found extends NotePart {
  constructor() { super(() => '', true); }
  fits() { return []; }
}
interface Odd {
  /** It was over before it was answered: what is said, and nothing else happens. */
  settled?: (s: Stage) => string | undefined;
  /** What its titles take their turns by, when that isn't the card's own name. */
  turns?: (x: Cast) => string;
}
export class Matter extends SceneCard {
  constructor(id: string, def: CardDef, private readonly odd: Odd) { super(id, def); }
  title(c: Ctx, x: Cast) { if (!this.odd.turns) return super.title(c, x); const s = this.stage(c, x); return speak(s, anew(c, this.odd.turns(x), openLines(s, this.def.title))); }
  resolve(c: Ctx, x: Cast, key: string) {
    const heir = x.me !== undefined && Number(x.me) !== c.w.player.charId, over = heir ? undefined : this.odd.settled?.(this.stage(c, x));
    return over ?? super.resolve(c, x, key);
  }
}
