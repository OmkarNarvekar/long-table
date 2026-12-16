// Planning a job: what a man can do at the table to bring its heat down. Every precaution costs something (money, days, hours,
// a slice of the odds or of the take); three at most; and they have to work, or nobody would bother.
// Usage: npx tsx src/headless/cautions.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { finishJob, planJob, startOwnIdea } from '../sim/jobs';
import { jobPlanView, workView } from '../sim/view3';
import { wire } from '../sim/wire';
import type { Job, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const clone = (w: World): World => JSON.parse(JSON.stringify(w, (k, v) => (k === 'idx' ? undefined : v)));

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 45; i++) advanceDay(c);
w.player.auto = false;
w.pending = [];
const pl = w.people[w.player.charId];
pl.wealth = 8000;
pl.skills.cunning = 14;
w.player.ap = 6;

// a spread of jobs: whatever is on the board, and the player's own ideas
const jobs: Job[] = (w.jobs ?? []).filter((j) => j.leader === pl.id && !j.started && !j.done);
for (const x of workView(w)!.ideas) { const j = startOwnIdea(c, x.key, x.hoodId); if (j && !jobs.includes(j)) jobs.push(j); if (jobs.length >= 14) break; }
console.log(`${jobs.length} jobs to plan`);

type CV = { key: string; label: string; enabled: boolean; reason?: string; cost: number; days: number; hours: number; heat: number; odds: number; pay: number };
const optionsOf = (j: Job): CV[] => ((jobPlanView(w, j.id, undefined, [], 'even') as { cautions?: CV[] } | undefined)?.cautions) ?? [];
const heatOf = (j: Job, keys: string[]) => jobPlanView(w, j.id, undefined, [], 'even', keys)?.odds.heat ?? 0;

// ---- 1. every job offers ways to keep it quiet, and they do bring the heat down
let offered = 0, withHeat = 0, quieter = 0, free: string[] = [];
const spread: Record<string, number> = {};
for (const j of jobs) {
  const opts = optionsOf(j).filter((o) => o.enabled);
  if (opts.length >= 3) offered++;
  const base = heatOf(j, []);
  if (base < 4) continue;
  withHeat++;
  const best = [...opts].sort((a, b) => a.heat - b.heat).slice(0, 3).map((o) => o.key);
  const h = heatOf(j, best);
  if (best.length === 3 && h <= base * 0.7 && h >= Math.floor(base * 0.3)) quieter++;
  for (const o of opts) { spread[o.key] = (spread[o.key] ?? 0) + 1; if (!(o.cost > 0 || o.days > 0 || o.hours > 0 || o.odds < 0 || o.pay < 0)) free.push(o.key); }
}
say(offered >= Math.ceil(jobs.length * 0.8), 'nearly every job offers at least three ways to keep it quiet', `${offered} of ${jobs.length}`);
say(withHeat > 0 && quieter >= Math.ceil(withHeat * 0.8), 'three precautions take a third to three fifths off the heat, and never all of it', `${quieter} of ${withHeat} jobs with heat`);
say(free.length === 0, 'nothing is free: each costs money, days, hours, odds or take', free.length ? [...new Set(free)].join(', ') : '');
say(Object.keys(spread).length >= 8, 'there is variety: eight kinds or more come up', `${Object.keys(spread).length}: ${Object.keys(spread).sort().join(', ')}`);

// ---- 2. planning takes them up: the money goes, the days are added, the hours are spent, the heat is lower
const job = jobs.find((j) => heatOf(j, []) >= 6 && optionsOf(j).filter((o) => o.enabled && o.cost > 0).length >= 1 && optionsOf(j).filter((o) => o.enabled && o.days > 0).length >= 1)!;
if (!job) { say(false, 'a job with a precaution that costs money and one that costs days'); } else {
  const opts = optionsOf(job).filter((o) => o.enabled);
  const money = opts.find((o) => o.cost > 0)!;
  const wait = opts.find((o) => o.days > 0 && o.key !== money.key)!;
  const picks = [money, wait];
  const a = clone(w), b = clone(w);
  const ca = ctxOf(a), cb = ctxOf(b);
  const ja = a.jobs!.find((j) => j.id === job.id)!, jb = b.jobs!.find((j) => j.id === job.id)!;
  planJob(ca, job.id, '', [], 'even', []);
  const said = planJob(cb, job.id, '', [], 'even', picks.map((p) => p.key));
  say(!!jb.started, 'a job planned with precautions is under way', said.slice(0, 90));
  const cost = picks.reduce((n, p) => n + p.cost, 0), days = picks.reduce((n, p) => n + p.days, 0), hrs = picks.reduce((n, p) => n + p.hours, 0);
  const dMoney = a.people[a.player.charId].wealth - b.people[b.player.charId].wealth;
  const dHours = (a.player.ap ?? 0) - (b.player.ap ?? 0);
  const dDays = jb.due! - jb.started! - (ja.due! - ja.started!);
  say(dMoney === cost, 'the money for them is spent, and no more', `$${dMoney} of $${cost}`);
  say(dHours === hrs, 'the hours for them are spent', `${dHours} of ${hrs}`);
  say(dDays === days, 'the days are added to the wait', `+${dDays} of +${days}`);
  say(JSON.stringify(jb.cautions) === JSON.stringify(picks.map((p) => p.key)), 'the job remembers what was done', JSON.stringify(jb.cautions));
}

// ---- 3. limits: three at most, only what exists, and the ones that need a skill need it
{
  // (a job whose first way in he can take: nobody can plan what he has no tip for, and then the number of precautions is never reached)
  const canPlan = (q: Job) => { const t = clone(w); planJob(ctxOf(t), q.id, '', [], 'even', []); return !!t.jobs!.find((z) => z.id === q.id)?.started; };
  const j = jobs.find((x) => optionsOf(x).filter((o) => o.enabled).length >= 4 && canPlan(x));
  if (!j) say(false, 'a job with four precautions to choose from');
  else {
    const keys = optionsOf(j).filter((o) => o.enabled).map((o) => o.key);
    const x = clone(w); const cx = ctxOf(x);
    const jx = x.jobs!.find((q) => q.id === j.id)!;
    const r4 = planJob(cx, j.id, '', [], 'even', keys.slice(0, 4));
    say(!jx.started && /three/i.test(r4), 'four precautions are refused, in words', r4.slice(0, 80));
    const r0 = planJob(cx, j.id, '', [], 'even', ['not_a_thing']);
    say(!jx.started && r0.length > 0, 'a precaution that does not exist is refused', r0.slice(0, 80));
  }
}
{
  const lowCun = clone(w);
  lowCun.people[lowCun.player.charId].skills.cunning = 3;
  const dec = (jobPlanView(lowCun, jobs[0].id, undefined, [], 'even') as { cautions?: CV[] } | undefined)?.cautions?.find((o) => o.key === 'decoy');
  const hi = optionsOf(jobs[0]).find((o) => o.key === 'decoy');
  say(!!dec && !dec.enabled && !!dec.reason, 'a man with no cunning cannot leave the police a better story', dec?.reason ?? 'not offered');
  say(!!hi && hi.enabled, 'a cunning one can', hi ? `${hi.enabled}` : 'not offered');
}

// ---- 4. it works: the same job, done many times, leaves less heat on the street and on the men
const hot = jobs.find((x) => heatOf(x, []) >= 8 && optionsOf(x).filter((o) => o.enabled).length >= 3);
if (!hot) say(false, 'a hot job with three precautions to choose from');
else {
  const j = hot;
  const best = [...optionsOf(j).filter((o) => o.enabled)].sort((a, b) => a.heat - b.heat).slice(0, 3).map((o) => o.key);
  const runOnce = (keys: string[], n: number) => {
    const x = clone(w); const cx = ctxOf(x);
    for (let i = 0; i < n; i++) cx.rng.next();
    const jx = x.jobs!.find((q) => q.id === j.id)!;
    x.player.ap = 6;
    const why = planJob(cx, j.id, '', [], 'even', keys);
    if (!jx.started) return { err: why };
    const h0 = x.hoodState[jx.hood]?.heat ?? 0, p0 = x.people[x.player.charId].heat ?? 0;
    finishJob(cx, jx, true);
    return { hood: (x.hoodState[jx.hood]?.heat ?? 0) - h0, man: (x.people[x.player.charId].heat ?? 0) - p0, result: jx.result };
  };
  let plain = 0, quiet = 0, plainMan = 0, quietMan = 0, errs = 0, okP = 0, okQ = 0;
  const N = 60;
  for (let i = 0; i < N; i++) {
    const a = runOnce([], i), b = runOnce(best, i);
    if ('err' in a || 'err' in b) { errs++; continue; }
    plain += a.hood!; quiet += b.hood!; plainMan += a.man!; quietMan += b.man!;
    if (a.result === 'clean') okP++; if (b.result === 'clean') okQ++;
  }
  say(errs === 0, 'the trials planned and ran', `${errs} errors`);
  say(quiet <= plain * 0.75, 'on the street, a quiet job leaves a quarter less heat or better', `${(quiet / N).toFixed(1)} against ${(plain / N).toFixed(1)} a job`);
  say(quietMan <= plainMan * 0.8, 'on the men, too', `${(quietMan / N).toFixed(1)} against ${(plainMan / N).toFixed(1)}`);
  console.log(`  (clean runs: ${okQ} quiet, ${okP} plain, of ${N - errs})`);
}
void isAlive;

if (failures) { console.log(`\ncautions: ${failures} FAILED`); process.exit(1); }
console.log('\ncautions: all well');
