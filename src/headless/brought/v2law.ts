// What the law of the second edition brings its letters with (sim/v2/law.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

type Sample = (c: Ctx, p: Person, n: number) => Cast | undefined;
const rest = (c: Ctx, p: Person) => Object.values(c.w.outfits).filter((e) => !e.dissolved && e.id !== p.outfitId && members(c.w, e).length > 2);
const mates = (c: Ctx, p: Person) => (p.outfitId === null ? [] : members(c.w, c.w.outfits[p.outfitId]).filter((q) => q.id !== p.id && isAlive(q) && !isInside(c.w, q)));
function bench(c: Ctx, p: Person) {
  const l = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && ['patrolman', 'detective', 'captain'].includes(q.role)); if (!l.length) return;
  const h = c.rng.pick(l); c.w.v2!.law.informant = { handler: h.id, since: c.w.day - 200, given: 1, trust: 40, signs: 30, lies: 0, names: [] };
  return h;
}
export const BROUGHT: Record<string, Sample> = {
  v2_sweep: (c, p, n) => {
    const e = rest(c, p); if (!e.length) return; const f = c.rng.pick(e), men = mates(c, p);
    if (n % 4 === 1) return { from: f.id };
    const x: Cast = { from: -1 };
    if (n % 4 === 2 && men.length) { x.who = men[0].id; x.says = 'A boy came to the door with a message about your aunt, and you have no aunt.'; }
    if (n % 4 === 3) x.rain = f.id;
    // somebody to telephone, for some of them
    if (n % 8 === 0 && p.outfitId !== null) c.w.v2!.deals.push({ gang: p.outfitId, to: f.id, depth: 'record', leash: 50, cut: 0.2, since: c.w.day } as never);
    return x;
  },
  v2_slip: (c, p, n) => {
    const men = mates(c, p), who = n % 4 === 3 || !men.length ? p : c.rng.pick(men);
    c.w.v2!.law.quiet = { what: 'silk', hood: p.hood, crew: [who.id], take: 900, stage: 'silence', since: c.w.day, next: c.w.day + 30, prep: 0, trouble: 0, log: [], step: 1 };
    return { who: who.id, step: 1 + (n % 2), line: 'Somebody has bought a fur hat in August.' };
  },
  v2_leak: (c, p, n) => { const e = rest(c, p); return { what: '', label: 'The silk job', take: 900, from: n % 2 && e.length ? c.rng.pick(e).id : -1 }; },
  v2_handler: (c, p, n) => (bench(c, p) ? { grade: n % 4, where: 'on the bench by the reservoir' } : undefined),
  v2_found_out: (c, p) => (p.outfitId !== null && bench(c, p) ? {} : undefined),
};
