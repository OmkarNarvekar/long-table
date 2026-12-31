// What the letters about who lives where are brought with (sim/v2/homes/cards.ts).
import type { Person } from '../../sim/types';
import { type Ctx } from '../../sim/world';
import { mine } from '../../sim/v2/kit';
import { homeless } from '../../sim/v2/homes/cards';
import { homesOf, under } from '../../sim/v2/homes/where';
import { free } from '../../sim/v2/kit';

const WHY = ['to be near Mr Orlando', 'because that\'s where the crew\'s places are', 'to live on friendly ground', 'because the old street isn\'t safe any more'];
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => object | undefined> = {
  v2_hm_bed: (c) => { if (!mine(c.w)) return; for (const q of under(c.w).slice(0, 3)) q.wealth = 0; return homeless(c.w).length ? {} : undefined; },
  v2_hm_going: (c, _p, n) => { const l = mine(c.w) ? under(c.w).filter((q) => free(c.w, q)) : [], q = l[n % Math.max(1, l.length)]; if (!q) return; homesOf(c.w).going = { id: q.id, to: (q.hood + 3 + n) % c.w.hoods.length, why: WHY[n % WHY.length], d: c.w.day }; return {}; },
};
