// What the cards about the player's people inside the system share. A card asks for somebody on one of his ladders (sim/placed), and an answer
// changes the figures kept on them. What the ladder is called never comes into it, only which one it is.
import { addFacts, Fact, type Ref } from '../../director';
import { PersonPart, type AsksPerson } from '../../directors/parts';
import { enter, out } from '../../placed/climb';
import { man, move, note, placed, placedAs, rest, rungOf, yours } from '../../placed/kit';
import type { Ladder, Person, Placed, World } from '../../types';
import type { Ctx } from '../../world';
import { Result } from '../results';
import type { Stage } from '../stage';

addFacts(new Fact('somebody of his inside the system', ({ w }) => placed(w).length > 0));

interface AsksPlaced extends AsksPerson { on?: readonly Ladder[]; rung?: number; so?: (w: World, m: Placed) => boolean }
/** Somebody on a ladder, who has to be on it still when the letter is read. */
export class Inside extends PersonPart {
  constructor(private readonly asks: AsksPlaced = {}) { super({ age: [17, 120], ...asks }); }
  private ok(w: World, m: Placed) { const { on, rung = 1, so } = this.asks; return (!on || on.includes(m.path)) && m.rung >= rung && (!so || so(w, m)); }
  protected pool({ w }: Ctx): Iterable<Person> { return placed(w).filter((m) => this.ok(w, m)).map((m) => man(w, m)); }
  protected weigh({ w }: Ctx, p: Person) { return 1 + (placedAs(w, p.id)?.rung ?? 0) * 0.3; }
  there(c: Ctx, who: Ref | undefined) { return super.there(c, who) && !!placedAs(c.w, who); }
}
export const placedIn = (s: Stage, who = 'who') => placedAs(s.w, s.x[who]);
/** What they are: "a police sergeant". */
export const isNow = (s: Stage, who = 'who') => { const m = placedIn(s, who); return m ? rungOf(m).is : 'somebody'; };
export const isYours = (s: Stage, who = 'who') => { const m = placedIn(s, who); return m ? yours(s.w, m) : 0; };

/** The figures move, and what happened goes down in what is kept on them. */
export class Moves extends Result {
  constructor(readonly by: Parameters<typeof move>[1], readonly line?: string, readonly who = 'who') { super(); }
  run(s: Stage) { const m = placedIn(s, this.who); if (!m) return; move(m, this.by); if (this.line) note(s.w, m, this.line); }
}
/** The player doesn't know them for a while. */
export class Strangers extends Result { constructor(readonly days = 200) { super(); } run(s: Stage) { const m = placedIn(s); if (m) { rest(s.w, m, 'away', this.days); rest(s.w, m, 'dinner', this.days / 2); } } }
/** They are off the ladder. */
export class Leaves extends Result { constructor(readonly how: string) { super(); } run(s: Stage) { const m = placedIn(s); if (m) out(s.c, m, this.how); } }
/** Somebody goes in behind them, on the same ladder. */
export class Follows extends Result {
  constructor(readonly kid: string, readonly behind = 'who') { super(); }
  run(s: Stage) { const m = placedIn(s, this.behind), p = s.p(this.kid); if (m && p) enter(s.c, p, m.path, 'word', m.who); }
}
