// The letters about the work, for the check of the cards (cards.ts): the player is given a past. Each time he has done a few jobs with his
// crew, one of them loud, one that went wrong, one with a victim and one that a letter had sent him on; and there is somebody he can't
// forgive, and somebody who can't forgive him.
import { director, type Cast } from '../../sim/director';
import { WORK_CARDS } from '../../sim/cards/work';
import { JOBS, type JobDef } from '../../sim/data/jobs';
import { boardOf, liveDef, makeJob } from '../../sim/jobs';
import type { Job, Person } from '../../sim/types';
import { isAlive, remember, type Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
export function past(c: Ctx, p: Person, n: number) {
  const { w, rng } = c, o = p.outfitId === null ? undefined : w.outfits[p.outfitId], mates = Object.values(w.people).filter((x) => isAlive(x) && x.id !== p.id && x.outfitId !== null && x.outfitId === p.outfitId);
  w.jobs = []; w.player.auto = false; p.prisonUntil = undefined; p.inside = undefined;
  const live = JOBS.filter((d) => !d.war && liveDef(w, d, o));
  const did = (like: (d: JobDef) => boolean, result: Job['result'], more: Partial<Job> = {}) => {
    const all = live.filter(like), d = all.length ? rng.pick(all) : undefined; if (!d) return undefined;
    const vs = w.venues.filter((v) => d.place.venues?.includes(v.kind) && (!o || v.owner !== o.id)), v = vs.length ? rng.pick(vs) : undefined, j = makeJob(c, d, p, v?.hood ?? p.hood, 'own');
    Object.assign(j, { done: true, result, due: w.day - 8 - ((n * 31) % 180), offered: w.day - 200, approach: (d.approaches.find((a) => a.harm) ?? d.approaches[0]).key, crew: mates.slice(n % 3, (n % 3) + 2).map((x) => x.id), take: 900, venue: v?.id ?? j.venue, ...more });
    return j;
  };
  const night = (d: JobDef) => (d.night === 'in' || d.night === 'road') && d.cat !== 'family' && d.cat !== 'paper', placed = (d: JobDef) => !!d.shut && d.cat !== 'heist' && !!d.place.venues;
  did(night, 'clean'); did(night, 'messy'); did((d) => !!d.cargo, 'clean'); did(placed, 'clean'); did(placed, 'failed'); did((d) => !!d.dark, 'clean', { hood: p.hood }); did((d) => d.cat === 'theft' && !!d.cargo, 'clean'); did((d) => d.victim === 'civilian', 'clean');
  const teller = Object.values(w.people).find((x) => isAlive(x) && x.outfitId === null && x.hood === p.hood && x.houseId !== p.houseId && (x.born ?? 0) < w.day - 40 * 365);
  did(placed, 'clean', { giver: teller?.id, spin: { key: 'w_clock', blurb: '' } });
  const them = Object.values(w.people).filter((x) => isAlive(x) && x.id !== p.id && x.outfitId !== null && x.outfitId !== p.outfitId && x.rank !== 'none').slice(n % 5, (n % 5) + 3);
  for (const x of them) remember(w, p.id, x.id, { kind: 'slight', act: 'insulted', w: 14 });
  const poor = Object.values(w.people).filter((x) => isAlive(x) && x.outfitId === null && x.houseId !== p.houseId && x.hood === p.hood).slice(n % 5, (n % 5) + 3);
  for (const x of poor) remember(w, x.id, p.id, { kind: 'slight', act: 'squeezed', w: 12 });
}
export const BROUGHT: Record<string, Bring> = Object.fromEntries(WORK_CARDS.map((card): [string, Bring] => [card.id, (c, p, n) => {
  past(c, p, n);
  if (card.id === 'st_work_dog') {
    const all = JOBS.filter((x) => x.shut && x.cat !== 'heist' && x.place.venues && liveDef(c.w, x)).flatMap((d) => c.w.venues.filter((v) => d.place.venues!.includes(v.kind)).map((v) => ({ d, v })));
    if (!all.length) return undefined; const { d, v } = c.rng.pick(all); makeJob(c, d, p, v.hood, 'own'); if (!boardOf(c.w).length) return undefined;
  }
  return director.office.fill(c, card, {});
}]));
