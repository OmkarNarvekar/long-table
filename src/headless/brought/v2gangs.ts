// Who stands behind whom (sim/v2/affiliates.ts), for npm run check:cards.
import { fact, type Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Outfit, Person } from '../../sim/types';
import { v2 } from '../../sim/v2/kit';
import { isAlive, nid, type Ctx } from '../../sim/world';

const others = (c: Ctx, p: Person) => c.rng.shuffle(Object.values(c.w.outfits).filter((o) => !o.dissolved && o.id !== p.outfitId && members(c.w, o).length > 2));
const boss = (c: Ctx, o: Outfit) => { const b = o.boss === undefined ? undefined : c.w.people[o.boss]; return isAlive(b) ? b : undefined; };
const head = (c: Ctx, o: Outfit, n: number): Cast => { const b = boss(c, o); return b && n % 3 ? { head: b.id } : ({} as Cast); };
/** Every one of these is only raised for one who has men. */
const leading = (c: Ctx, p: Person) => p.outfitId !== null && c.w.outfits[p.outfitId].boss === p.id && fact('men who answer to him').holds(c.w);
/** A deal between two of them, so that there is something to answer about. */
const deal = (c: Ctx, gang: number, to: number) => { v2(c.w).deals = v2(c.w).deals.filter((d) => d.gang !== gang); v2(c.w).deals.push({ id: nid(c.w), gang, to, depth: 'record', cut: 0.17, war: false, since: c.w.day, leash: 30 }); };

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_lunch: (c, p, n) => { if (!leading(c, p)) return; const [o] = others(c, p), b = o && boss(c, o); return b && { who: b.id, from: o.id, kind: ['offer', 'price', 'warning'][n % 3] }; },
  v2_poach: (c, p, n) => { const [from, now] = others(c, p); if (!now || !leading(c, p)) return; deal(c, p.outfitId!, now.id); return { from: from.id, now: now.id, ...head(c, from, n) }; },
  v2_poached: (c, p, n) => { const [gang, to] = others(c, p); if (!to || !leading(c, p)) return; if (n % 4 !== 3) deal(c, gang.id, p.outfitId!); return { gang: gang.id, to: to.id, ...head(c, gang, n) }; },
  v2_together: (c, p) => { const [o, q] = others(c, p), b = o && boss(c, o); if (!b || !leading(c, p)) return; deal(c, o.id, p.outfitId!); if (q) deal(c, q.id, p.outfitId!); return { who: b.id, n: 3 }; },
};
