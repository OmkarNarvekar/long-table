// A told card: an ordinary card, with its answers and endings written on it, whose title and words are put together as it is read, because
// they go by more than a line can ask about. (If the answers have to be worked out as well, it is a live card: live.ts.)
import type { Cast } from '../director';
import type { DecisionOption } from '../types';
import type { Ctx } from '../world';
import type { CardDef } from './card';
import { SceneCard } from './scene';
import type { Stage } from './stage';

export interface ToldDef extends Omit<CardDef, 'title' | 'words'> {
  title: string | ((s: Stage) => string);
  /** Without the date, which goes in front. */
  words: (s: Stage) => string;
  /** What an answer says when that has to be worked out: a sum in the label, or why it is shut. */
  faces?: (s: Stage) => Record<string, Partial<DecisionOption>>;
}
/** An ordinary card whose title and words are worked out as it is read. */
export class Told extends SceneCard {
  constructor(id: string, readonly told: ToldDef) { super(id, { ...told, title: '', words: '' }); }
  title(c: Ctx, x: Cast) { const { title } = this.told; return typeof title === 'string' ? title : title(this.stage(c, x)); }
  text(c: Ctx, x: Cast) { return `${this.date(c)}${this.told.words(this.stage(c, x))}`; }
  options(c: Ctx, x: Cast): DecisionOption[] { const faces = this.told.faces?.(this.stage(c, x)); return super.options(c, x).map((o) => ({ ...o, ...faces?.[o.key] })); }
  everything(c: Ctx, x: Cast) {
    const now: Record<string, string> = { title: this.title(c, x), words: this.text(c, x) };
    const faces = this.told.faces?.(this.stage(c, x)) ?? {};
    for (const [key, f] of Object.entries(faces)) { if (f.label) now[`${key} answer`] = f.label; if (f.hint) now[`${key} hint`] = f.hint; }
    return super.everything(c, x).map((l) => (now[l.at] === undefined ? l : { ...l, text: now[l.at] }));
  }
}
