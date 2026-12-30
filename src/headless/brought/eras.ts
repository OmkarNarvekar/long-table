import type { Cast } from '../../sim/director';
import { ensureEras } from '../../sim/eras';
import { BEATS, JOBS } from '../../sim/data/jobs';
import { makeJob } from '../../sim/jobs';
import { liveIn, yearOf } from '../../sim/calendar';
import type { Person } from '../../sim/types';
import { age, isAlive, isInside, type Ctx } from '../../sim/world';

const other = (c: Ctx, ok: (q: Person) => boolean = () => true) => { const all = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== c.w.player.charId && age(c.w, q) >= 18 && !isInside(c.w, q) && ok(q)); return c.rng.pick(all); };
const man = (c: Ctx) => other(c, (q) => q.sex === 'm');
const work = (c: Ctx, p: Person, n: number, beat: boolean): Cast => {
  const defs = JOBS.filter((d) => liveIn(d.to, yearOf(c.w.day)) && d.beats.length);
  const d = defs[n % defs.length] ?? JOBS[0], j = makeJob(c, d, p, p.hood, 'own');
  (c.w.jobs ??= []).includes(j) || c.w.jobs.push(j);
  j.player = true; j.leader = p.id; j.approach = d.approaches[0].key; j.started = c.w.day; j.due = c.w.day; j.crew = [other(c, (q) => q.outfitId !== null).id];
  if (beat) j.beat = d.beats.filter((b) => BEATS[b])[n % d.beats.length] ?? d.beats[0];
  else { j.done = true; j.result = (['clean', 'messy', 'busted', 'failed'] as const)[n % 4]; j.text = 'The thing was done, and nobody said much about it.'; }
  return { job: j.id, cat: d.cat };
};

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  era_turn: (c) => ({ era: ensureEras(c.w).key }),
  job_beat: (c, p, n) => work(c, p, n, true),
  job_done: (c, p, n) => work(c, p, n, false),
  navy_deal: (c, p, n) => (p.outfitId === null ? undefined : { o: p.outfitId, who: n % 4 ? man(c).id : '' }),
  draft_notice: (c, p) => (p.sex === 'm' && age(c.w, p) >= 18 && age(c.w, p) <= 37 ? {} : undefined),
  home_from_war: (_c, _p, n) => ({ where: ['the Pacific', 'Italy', 'the war', 'North Africa'][n % 4] }),
  summit_invite: () => ({}),
  subpoena: () => ({}),
  island_offer: (c, _p, n) => ({ who: n % 4 ? man(c).id : '' }),
  island_rumours: (c, p, n) => { p.island = 2500 * (1 + (n % 2)); ensureEras(c.w).islandMan = n % 3 ? man(c).id : undefined; return {}; },
  northmoor_offer: (c, _p, n) => ({ who: n % 4 ? man(c).id : '' }),
  northmoor_sale: (c, p, n) => { const st = ensureEras(c.w); st.deeds = Array.from({ length: 1 + (n % 2) }, () => ({ owner: p.id, day: c.w.day, price: 1200, hood: p.hood })); return { who: n % 4 ? man(c).id : '' }; },
  deniable_report: (c) => ({ man: other(c).id, text: 'The place burned in the small hours, and the smell of gasoline has not left the street.' }),
  deniable_caught: (c, p, n) => cut(c, p, n),
  deniable_cracking: (c, p, n) => cut(c, p, n),
  deniable_flipped: (c, p, n) => cut(c, p, n),
  moment: (c, _p, n) => ({ kind: ['brawl', 'dancer', 'dealer', 'cells'][n % 4], t: other(c).id, place: 'the Brass Rail', house: 'nobody you know', oid: -1 }),
  priest_visit: (c, _p, n) => {
    // whatever he could want, in turn, and every way that the last thing he wanted could have gone
    const wants = ['feast', 'bell', 'boiler', 'boys', 'organ', 'outing', 'soup', 'window', 'burial', 'coats', 'crib'], was = wants[Math.floor(n / 4) % wants.length], how = ['pay', 'pin', 'carry', 'no'][n % 4];
    if (n % 9) (c.w.player.marks ??= {})[`church:${was}:${how}`] = c.w.day - 200;
    return { kind: n % 6 === 5 ? 'confession' : 'feast', want: wants[n % wants.length], who: other(c, (q) => q.sex === 'm' && age(c.w, q) >= 30).id };
  },
};
function cut(c: Ctx, p: Person, _n: number): Cast {
  const m = other(c, (q) => q.outfitId === null);
  m.cutout = { by: p.id, outfit: p.outfitId, since: c.w.day, jobs: 1, nerves: 50, hold: 'debt' };
  return { man: m.id };
}
