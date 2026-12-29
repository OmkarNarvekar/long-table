// The table's own parts and results: the man who is being waked, and a pupil taken on.
import { mentor } from '../../acts';
import type { Cast, Ref } from '../../director';
import { PersonPart } from '../../directors/parts';
import { mark, marked, me } from '../../stories/kit';
import type { Person } from '../../types';
import type { Ctx } from '../../world';
import { Bond } from '../results';

/** One of the outfit who died this month, and hasn't been waked in a letter yet. */
export class Departed extends PersonPart {
  protected pool({ w }: Ctx): Iterable<Person> { return Object.values(w.people); }
  protected suits({ w }: Ctx, p: Person) { const you = w.people[w.player.charId]; return p.died !== undefined && p.outfitId === you.outfitId && p.id !== you.id; }
  fits(c: Ctx, _so: Cast): [Ref, number][] {
    const out: [Ref, number][] = [];
    for (const p of this.pool(c)) if (this.suits(c, p) && c.w.day - p.died! < 30 && p.tier === 'full' && p.cause !== 'witsec' && p.id !== me(c).id && !marked(c.w, `wake:${p.id}`)) out.push([p.id, 1]);
    return out;
  }
  holds(c: Ctx, who: Ref) { return c.w.people[Number(who)]?.died !== undefined; }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
  given(c: Ctx, who: Ref) { mark(c.w, `wake:${who}`); }
}

/** The player takes him on. What he remembers of it is what a pupil remembers, so it stands for what the formula would have said. */
export class Mentored extends Bond {
  run(s: Parameters<Bond['run']>[0]) { const q = s.p(String(this.who)); if (q && q.died === undefined) mentor(s.c, s.you, q); }
}
