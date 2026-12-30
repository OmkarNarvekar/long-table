// What the offices bring the word of a blow with (office/letters.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { mine } from '../../sim/force/kit';
import { holderOf, offices } from '../../sim/office/kit';
import type { Person } from '../../sim/types';
import type { Ctx } from '../../sim/world';

const KINDS = ['strike', 'inspect', 'sermon', 'series', 'hearing'];

export const BROUGHT = {
  of_blow: (c: Ctx, p: Person, n: number): Cast | undefined => {
    if (!mine(c.w)) return;
    const all = offices(c.w).filter((s) => { const h = holderOf(c.w, s); return h && h.id !== p.id; }); if (!all.length) return;
    const s = c.rng.pick(all), at = c.w.venues.filter((v) => v.hood === p.hood).slice(0, 2);
    const k = KINDS[n % KINDS.length], foe = Object.values(c.w.outfits).find((o) => !o.dissolved && o.id !== mine(c.w)!.o.id), marks = (c.w.player.marks ??= {});
    // some of them are paid to do it, some have done it to him before, and some have been paid to be ill
    if (n % 3 === 2) marks[`of:${s.id}:${k}`] = c.w.day - 200;
    if (n % 4 === 3) marks[`of:${s.id}:ill`] = c.w.day - 200;
    return { seat: s.id, who: holderOf(c.w, s)!.id, by: n % 2 && foe ? foe.id : -1, k, at: at.map((v) => v.id).join(',') };
  },
};
