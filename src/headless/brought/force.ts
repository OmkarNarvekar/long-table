// What the Department's two ordinary cards are brought with (force/talk.ts), for npm run check:cards. The rest of its letters are live.
import type { Cast } from '../../sim/director';
import { openCase } from '../../sim/law';
import { forceOf, groundOf, mine } from '../../sim/force/kit';
import { comeToTerms } from '../../sim/force/precinct';
import type { Person } from '../../sim/types';
import type { Ctx } from '../../sim/world';

export const BROUGHT = {
  // now and then he pays a captain, and now and then the talk has gone a long way
  fp_whisper: (c: Ctx, _p: Person, n: number): Cast | undefined => {
    const m = mine(c.w);
    if (!m) return;
    const s = groundOf(c.w, m)[0]?.s;
    if (s && n % 2) comeToTerms(c, s, m.o, 100, ['blood'], 60);
    forceOf(c.w).whisper = n % 3 ? 70 : 34;
    c.w.pending = [];
    return {};
  },
  // every other time the file is on the player himself, and not only on his outfit
  fp_smell: (c: Ctx, p: Person, n: number): Cast | undefined => {
    const m = mine(c.w), inv = m && openCase(c, n % 2 ? 'federal' : 'police', m.o, 'interstate cheese');
    if (!inv) return;
    inv.phase = 'surveillance';
    inv.targets = inv.targets.filter((id) => id !== p.id);
    if (n % 2) inv.targets.push(p.id);
    c.w.pending = [];
    return { inv: inv.id };
  },
};
