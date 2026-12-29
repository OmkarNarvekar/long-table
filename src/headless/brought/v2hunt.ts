// What being looked for, and being asked for, bring their letters with (sim/v2/hunt.ts and regard.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { JOBS } from '../../sim/data/jobs';
import { members } from '../../sim/outfits';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';
import { ROTTEN, SOUND } from '../../sim/v2/data/regard';

type Sample = (c: Ctx, p: Person, n: number) => Cast | undefined;
const rest = (c: Ctx, p: Person) => Object.values(c.w.outfits).filter((e) => !e.dissolved && e.id !== p.outfitId && members(c.w, e).length > 2);
const theirs = (c: Ctx, p: Person, id: number) => members(c.w, c.w.outfits[id]).filter((q) => q.id !== p.id && isAlive(q) && !isInside(c.w, q));
export const BROUGHT: Record<string, Sample> = {
  v2_found: (c, p, n) => { const e = rest(c, p); if (p.outfitId === null || !e.length) return; const g = c.rng.pick(e), man = theirs(c, p, g.id)[0]; return man && { of: g.id, man: man.id, label: 'The silk job', take: 900, lied: n % 2 }; },
  v2_truth: (c, p, n) => {
    const e = rest(c, p), men = p.outfitId === null ? [] : theirs(c, p, p.outfitId); if (!men.length || e.length < 2) return;
    const who = c.rng.pick(men), id = 600000 + n + c.w.day;
    (c.w.v2!.work!.truths ??= []).push({ id, label: 'The silk job', of: e[0].id, blamed: n % 2 ? e[1].id : undefined, who: [who.id], day: c.w.day - 800, take: 900 });
    return { id: n % 5 === 4 ? -1 : id, who: who.id };
  },
  v2_asked: (c, p, n) => { const e = rest(c, p); if (!e.length) return; const by = theirs(c, p, c.rng.pick(e).id)[0]; return by && { by: by.id, def: JOBS.find((d) => !d.war && !d.months)!.key, hood: p.hood, line: 'in', rotten: n % 2, clue: (n % 2 ? ROTTEN : SOUND)[n % 3], pay: 1.5 }; },
};
