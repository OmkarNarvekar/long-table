// What brings the letters of the handing on (sim/v2/inherit.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { OLD_MAN, PASS, STAGES } from '../../sim/v2/data/heirs';
import { v2 } from '../../sim/v2/kit';
import { type Ctx } from '../../sim/world';
import { somebody } from './v2kit';

/** Somebody has gone, or stepped down, and he has what was left. */
function after(c: Ctx, p: Person, down = false) {
  const dead = Object.values(c.w.people).filter((q) => q.died !== undefined && q.id !== p.id), dad = down || !dead.length ? somebody(c, p) : c.rng.pick(dead);
  return (v2(c.w).days = { since: c.w.day, until: c.w.day + 100, dad: dad.id, who: p.id, signs: 0, seen: [somebody(c, p).id, somebody(c, p).id, somebody(c, p, (q) => q.sex === 'm').id], lost: 40, how: down ? 'down' : 'dead', stage: 1, next: c.w.day + 9, weight: 20, dadTier: 2, friend: false });
}
const hasMen = (c: Ctx, p: Person) => Object.values(c.w.outfits).some((o) => !o.dissolved && o.boss === p.id && members(c.w, o).length > 1);
const KINDS = (Object.keys(PASS) as (keyof typeof PASS)[]).filter((k) => PASS[k]);
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_who: (c, p) => ({ dad: after(c, p).dad }),
  v2_pass: (c, p, n) => { after(c, p); return { kind: KINDS[n % KINDS.length] }; },
  v2_days: (c, p, n) => { after(c, p); const st = n % STAGES.length; return { st, n: n % STAGES[st].scenes.length }; },
  v2_clean: (c, p) => { after(c, p); return {}; },
  // whoever has had the chair handed to him has men
  v2_oldman: (c, p, n) => { if (!hasMen(c, p)) return; after(c, p, true); return { n: n % OLD_MAN.length }; },
};
