// A turn of a story (threads/turn.ts), for npm run check:cards: one of the stories that is going, at the stage it has reached.
import type { Cast } from '../../sim/director';
import { ARCS, threadsOf } from '../../sim/threads/kit';
import { isAlive, type Ctx } from '../../sim/world';
import type { Person } from '../../sim/types';

export const BROUGHT = {
  thread_beat: (c: Ctx, p: Person, n: number): Cast | undefined => {
    // one with everybody in it still living: with a dead man in the letter it would not be kept for a quiet morning
    const live = threadsOf(c.w).filter((t) => !t.done && [t.a, t.b, t.c].every((k) => !c.w.people[k ?? -1] || isAlive(c.w.people[k!])) && (t.kind !== 'bond' || t.a === p.id) && ARCS[t.kind]?.beat(c, t)?.me);   // and one that he is asked about; one about his own family is only ever told to him
    const mine = live.filter((t) => [t.a, t.b, t.c].includes(p.id)), all = mine.length ? mine : live, t = all[n % all.length];
    return t && { th: t.id, st: t.stage, a: t.a, b: t.b ?? -1, who: t.c ?? -1, art: 'table', stamp: 'A MATTER' };
  },
};
