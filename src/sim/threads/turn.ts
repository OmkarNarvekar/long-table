// The turn of a story: the letter that every turn of every thread arrives as. What it says and what can be answered are the arc's, and so are
// its stamp and its picture, which come in the letter's context from whoever raises it.
import type { Cast } from '../director';
import { Live } from '../cards/live';
import type { Stage } from '../cards/stage';
import { Named } from '../talk/card';
import type { Thread } from '../types';
import type { Ctx } from '../world';
import { ARCS, say, threadsOf, type Beat } from './kit';

export interface Story { t: Thread; b: Beat }

export class Turn extends Live<Story> {
  constructor(id: string) {
    super(id, {
      waits: 40,
      // the oath and the race for a chair are never held for a quiet morning
      urgent: (x) => !!x.rung,
      cast: { a: new Named(true), b: new Named(true), who: new Named(true) },
      gone: { title: 'An old matter', words: 'It had been settled before the letter was opened.', ok: 'Leave it' },
      title: (_s, f) => f.b.title,
      words: (_s, f) => f.b.text,
      choices: (_s, f) => f.b.opts.map((o) => ({ key: o.key, label: o.label, hint: o.hint, req: o.req, off: o.off, facts: o.facts })),
      auto: (_s, f) => {
        const open = f.b.opts.filter((o) => !o.off);
        return open.length ? open.reduce((m, o) => ((o.w ?? 1) > (m.w ?? 1) ? o : m)).key : 'ok';
      },
      chosen: (s, f, k) => {
        const o = f.b.opts.find((y) => y.key === k && !y.off);
        if (!o) return undefined;
        s.w.metrics.threadScenes = (s.w.metrics.threadScenes ?? 0) + 1;
        const out = o.run(s.c);
        if (typeof out === 'string' && out) say(s.c, f.t, out);
        return out;
      },
    });
  }
  protected matter(s: Stage): Story | undefined {
    const t = threadsOf(s.w).find((y) => y.id === Number(s.x.th) && !y.done);
    if (!t || t.stage !== s.x.st) return undefined;
    // a turn that he isn't asked about any more (he has changed his place, or the story has) has no words for him
    const b = ARCS[t.kind]?.beat(s.c, t);
    return b?.me ? { t, b } : undefined;
  }
  /** One that was held for a quiet morning is let go if the story has gone on without him. */
  still(c: Ctx, x: Cast) { return super.still(c, x) && this.matter(this.stage(c, x)) !== undefined; }
  /** A turn of a story is waited on: it is always delivered. */
  get gate() { return false; }
  /** A story is like nothing but itself: its stamp changes with the arc. */
  get like(): string[] { return []; }
  ready(_c: Ctx, x: Cast): Cast { return x; }
  /** One that has been kept for a quiet morning is told only if its story is still at that turn. */
  still(c: Ctx, x: Cast) { return super.still(c, x) && this.matter(this.stage(c, x)) !== undefined; }
  /** What he has read stays as he read it: until it is answered, the story knows that this turn is on the desk. */
  open(c: Ctx, x: Cast) {
    const up = super.open(c, x), t = threadsOf(c.w).find((y) => y.id === Number(x.th));
    if (up && t) t.vars.desk = t.stage;
    return up;
  }
  /** The date goes in front of all of it, and of what is said when it is over. */
  text(c: Ctx, x: Cast) { return `${this.date(c)}${super.text(c, x)}`; }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    const m = this.matter(this.stage(c, x));
    if (!m) return 'It got settled without you, and nobody thought to mention it.';
    const out = super.resolve(c, x, key);
    delete m.t.vars.desk;
    return out;
  }
}
