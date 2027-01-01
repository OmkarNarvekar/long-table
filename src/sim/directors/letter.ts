// A letter: the kind of scene that goes on the desk, has answers, and is written up in the paper when it has been answered. What it says
// and what its answers do is up to `Card` (cards/card.ts), which every letter is. Nothing else extends this: `npm run check:letters` fails.
import { Scene, type Cast } from '../director';
import { ears } from '../ears';
import { ext } from '../ext';
import { fits, wants } from '../fits';
import { tidy } from '../prose';
import { realKin } from '../realkin';
import { ownWords } from '../text';
import type { Decision, DecisionOption, Delegation, World } from '../types';
import { nid, type Ctx } from '../world';

export abstract class Letter extends Scene {
  abstract title(c: Ctx, x: Cast): string;
  abstract text(c: Ctx, x: Cast): string;
  abstract options(c: Ctx, x: Cast): DecisionOption[];
  /** What the autopilot answers. Undefined: the first answer there is. */
  abstract auto(c: Ctx, x: Cast): string | undefined;
  /** It has been answered. What came of it, in words. */
  abstract resolve(c: Ctx, x: Cast, key: string): string | void;

  /** Which part of the business it belongs to, for when that has been handed over. */
  get domain(): keyof Delegation | undefined { return undefined; }
  /** It is for whoever is left when there is no player. */
  get anybody(): boolean { return false; }
  /** It finds him overseas. The rest are answered by the family. */
  get overseas(): boolean { return false; }
  /** An evening: if he has said how he likes them, he isn't asked. */
  get evening(): boolean { return false; }
  /** It writes itself up, so the paper doesn't. */
  get ownPaper(): boolean { return false; }
  /** Whether it may be turned away because the words don't suit the player. A crisis never is: somebody is dead whether the wording is right or not. */
  get gate(): boolean { return this.waits !== undefined; }

  reaches(c: Ctx) { return this.anybody || super.reaches(c); }
  alone(c: Ctx, x: Cast) { const opts = this.options(c, x), key = this.auto(c, x) ?? opts[0]?.key; if (key) this.resolve(c, x, key); }
  /** What somebody who has been left in charge would say. */
  choice(c: Ctx, x: Cast): string | undefined { return this.auto(c, x) ?? this.options(c, x)[0]?.key; }

  open(c: Ctx, x: Cast): boolean {
    const { w } = c, say = (s: string) => ownWords(w, realKin(w, s));   // nobody in a letter is a relative the player hasn't got
    const d: Decision = { id: nid(w), day: w.day, kind: this.id, title: tidy(say(this.title(c, x))), text: tidy(say(this.text(c, x))), options: this.options(c, x).map((o) => ({ ...o, label: say(o.label), ...(o.hint ? { hint: say(o.hint) } : {}) })), ctx: x };
    if (!this.passes(w, d)) return false;
    ext.lettered(c, d);
    w.pending.push(d);
    ears.letter?.(w, d);
    return true;
  }
  /** Whatever else has to be so before it is told. The names of what is missing. */
  protected missing(_w: World, _x: Cast): string[] { return []; }
  private passes(w: World, d: Decision): boolean {
    if (this.gate) {
      const no = [...wants(w, `${d.title}. ${d.text}`), ...this.missing(w, d.ctx)];
      if (no.length) { ears.refused?.(w, d.kind, no); return false; }
    }
    // an answer that leans on something he hasn't got is taken off, as long as two that he can give are left
    const good = d.options.filter((o) => fits(w, `${o.label}. ${o.hint ?? ''}`));
    if (good.length < d.options.length && good.filter((o) => !o.off).length >= 2) d.options = good;
    return true;
  }
}
