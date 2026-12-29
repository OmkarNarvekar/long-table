// A live card: a letter whose answers are whatever its mechanic has going on when it is read. The yard at ten in the morning, a chair with
// three men who want it, a captain and what he'd take. Nobody can write those answers beforehand, so the mechanic gives them (`choices`),
// and says what comes of the one that was chosen (`chosen`). The cast, what has to be true, how long it waits, who answers when it is
// handed over, and what is said when it is all over by the time that it is read are a card's, the same as any other.
//
// Letters of one kind share a class: it finds the business that the letter is about (`matter`), and has the looks and the answers that they
// all have. A letter says only where it differs.
import type { DecisionOption } from '../types';
import type { Cast } from '../director';
import type { Ctx } from '../world';
import type { CardDef } from './card';
import { SceneCard } from './scene';
import type { Stage } from './stage';

export interface LiveDef<M> extends Omit<CardDef, 'title' | 'words' | 'answers' | 'formula' | 'auto' | 'gone'> {
  title: string | ((s: Stage, m: M) => string);
  words: (s: Stage, m: M) => string;
  choices: (s: Stage, m: M) => DecisionOption[];
  chosen: (s: Stage, m: M, key: string) => string | void;
  /** What the autopilot answers. Without it, the last answer that is open. */
  auto?: string | ((s: Stage, m: M) => string);
  /** It was settled before it was read: the title, what is said, and the only answer that is left. */
  gone?: { title?: string; words: string; ok?: string };
}

export abstract class Live<M> extends SceneCard {
  constructor(id: string, readonly live: LiveDef<M>) { super(id, { ...live, title: '', words: '', answers: {}, auto: undefined, gone: live.gone?.words }); }
  /** What it is about. Undefined: it is over. */
  protected abstract matter(s: Stage): M | undefined;
  /** What letters of this kind say when it is over, if they don't say it themselves. */
  protected get over(): { title?: string; words: string; ok?: string } { return { words: 'It had been settled before you came to it.' }; }
  private get done() { return this.live.gone ?? this.over; }

  title(c: Ctx, x: Cast) { const s = this.stage(c, x), m = this.matter(s), { title } = this.live; return m === undefined ? this.done.title ?? 'An old matter' : typeof title === 'string' ? title : title(s, m); }
  text(c: Ctx, x: Cast) { const s = this.stage(c, x), m = this.matter(s); return m === undefined ? this.done.words : this.live.words(s, m); }
  options(c: Ctx, x: Cast): DecisionOption[] { const s = this.stage(c, x), m = this.matter(s); return m === undefined ? [{ key: 'ok', label: this.done.ok ?? 'Good' }] : this.live.choices(s, m); }
  auto(c: Ctx, x: Cast) {
    const s = this.stage(c, x), m = this.matter(s), { auto } = this.live;
    if (m === undefined) return 'ok';
    return typeof auto === 'function' ? auto(s, m) : auto ?? this.options(c, x).filter((o) => !o.off).at(-1)?.key;
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if (x.me !== undefined && Number(x.me) !== c.w.player.charId) return 'It was a matter for the one who had the house before you, and it went with them.';
    const s = this.stage(c, x), m = this.matter(s);
    return m === undefined ? this.done.words : this.live.chosen(s, m, key);
  }
  everything(c: Ctx, x: Cast) {
    return [{ at: 'title', text: this.title(c, x) }, { at: 'words', text: this.text(c, x) }, ...this.options(c, x).flatMap((o) => [{ at: `${o.key} answer`, text: o.label }, ...(o.hint ? [{ at: `${o.key} hint`, text: o.hint }] : [])])].map((l) => ({ ...l, line: l.text }));
  }
  written() { return []; }
}

/** News: there is something to read, and nothing to decide. */
export class Notice extends Live<true> {
  constructor(id: string, def: Omit<LiveDef<true>, 'choices' | 'chosen'> & { ok?: string; chosen?: LiveDef<true>['chosen'] }) {
    super(id, { waits: null, chosen: () => undefined, ...def, choices: () => [{ key: 'ok', label: def.ok ?? 'Good' }] });
  }
  protected matter(): true { return true; }
}
