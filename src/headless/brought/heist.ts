// What a score brings its letters with (heist/index.ts, heist/after.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { JOB } from '../../sim/data/jobs';
import { makeJob } from '../../sim/jobs';
import { cmdScore, goIn } from '../../sim/heist/index';
import { openScore } from '../../sim/heist/build';
import { hears } from '../../sim/heist/after';
import { members } from '../../sim/outfits';
import type { Job, Person } from '../../sim/types';
import { age, isAlive, isInside, type Ctx } from '../../sim/world';

const DEFS = ['jeweller', 'loft', 'bonds', 'payroll', 'gallery', 'gems'];
/** A score on his board, with the file open. */
function jobFor(c: Ctx, p: Person, n: number, def = DEFS[n % DEFS.length]): Job {
  const job = makeJob(c, JOB[def], p, p.hood, 'capo', p.capo);
  openScore(c.w, job);
  return job;
}
/** One that he has said he will do. */
function taken(c: Ctx, p: Person, n: number): Job | undefined {
  if (age(c.w, p) < 16) return;
  c.w.jobs = []; c.w.player.ap = 12; p.wealth = Math.max(p.wealth, 4000);
  const job = makeJob(c, JOB[DEFS[n % DEFS.length]], p, p.hood, 'capo', p.capo);
  cmdScore(c, job.id, { do: 'take' });
  c.w.pending = [];
  return job.started !== undefined ? job : undefined;
}
const someone = (c: Ctx, p: Person, all: Person[]) => { const ok = all.filter((q) => isAlive(q) && q.id !== p.id && age(c.w, q) >= 18 && !isInside(c.w, q)); return ok.length ? c.rng.pick(ok) : undefined; };
const crewman = (c: Ctx, p: Person) => someone(c, p, p.outfitId === null ? Object.values(c.w.people) : members(c.w, c.w.outfits[p.outfitId]));

export const BROUGHT = {
  score_word: (c: Ctx, p: Person, n: number): Cast | undefined => { const j = taken(c, p, n); if (!j) return; j.score!.fresh = ['The watchman goes home at one.']; return { job: j.id, n: 0 }; },
  score_tonight: (c: Ctx, p: Person, n: number): Cast | undefined => { const j = taken(c, p, n); return j && { job: j.id }; },
  score_night: (c: Ctx, p: Person, n: number): Cast | undefined => { const j = taken(c, p, n); if (!j) return; goIn(c, j); c.w.pending = []; return j.score!.night ? { job: j.id } : undefined; },
  score_short: (c: Ctx, p: Person, n: number): Cast | undefined => { const j = jobFor(c, p, n); if (!hears(c.w, j)) return; const q = n % 2 ? crewman(c, p) : undefined; return { job: j.id, n: 4000 + n * 900, ...(q ? { who: q.id } : {}) }; },
  score_face: (c: Ctx, p: Person, n: number): Cast | undefined => { const q = someone(c, p, Object.values(c.w.people).filter((r) => r.outfitId === null)); return q && { job: jobFor(c, p, n).id, who: q.id }; },
  score_letters: (c: Ctx, p: Person, n: number): Cast => ({ job: jobFor(c, p, n, 'bank').id }),
  score_loud: (c: Ctx, p: Person, n: number): Cast | undefined => { const q = crewman(c, p); return q && { job: jobFor(c, p, n).id, who: q.id, n: 900 }; },
  score_back: (c: Ctx, p: Person, n: number): Cast => ({ job: jobFor(c, p, n, ['jeweller', 'loft', 'bonds', 'gallery', 'gems'][n % 5]).id, n: 600 + n * 50 }),
};
