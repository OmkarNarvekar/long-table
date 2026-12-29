// The letters of a man who is inside. They are all about his time there (`Pen`), and once he is out, or has stopped running it, there is
// nothing left to answer.
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import { penOf, youIn } from './kit';
import type { Pen } from './types';

export class Inside extends Live<Pen> {
  constructor(id: string, def: LiveDef<Pen>) { super(id, { stamp: 'THE YARD', art: 'bars', waits: null, ...def }); }
  protected matter(s: Stage) { return youIn(s.w) ? penOf(s.w) : undefined; }
  protected get over() { return { title: 'Inside', words: 'It\'s past now, whatever it was.', ok: 'Good' }; }
}
