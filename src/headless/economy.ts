// The economy: what the work pays, what a man can carry, what the rest of the city does, and where the money goes.
// Part A  the payoffs were cut: small jobs by half, middling ones by two thirds or more, the big scores by four fifths or more.
// Usage: npx tsx src/headless/economy.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, ensureIndex, isInside, nid, skill } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { JOB, JOBS } from '../sim/data/jobs';
import { jobCapacity, jobLoad, oddsOf, planJob } from '../sim/jobs';
import { livingCost } from '../sim/tick';
import { wire } from '../sim/wire';
import type { Job, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

// ---------------------------------------------------------------- A. the payoffs
// What every job paid in 1920 before the cut, measured on seed 4242: the player's own neighbourhood, an even split, the first approach.
const OLD: Record<string, [number, number]> = {
  payroll: [4000, 18000], bank: [6000, 35000], jeweller: [1300, 6240], loft: [1730, 7800], truck: [660, 3320], warehouse: [590, 3680], pilfer: [600, 2980],
  cards: [700, 3640], dice: [240, 1320], book: [480, 3360], fight: [1700, 12750], race: [1280, 10200], collect: [180, 840], lesson: [120, 480], strike: [1500, 5000],
  union_vote: [600, 2400], shapeup: [500, 1700], shotgun: [260, 1280], torch: [850, 5100], queer: [680, 4250], rumrun: [1500, 8000], still: [600, 2600],
  guns: [1280, 6800], ballots: [400, 1600], war_hit: [340, 1280], war_burn: [170, 600], war_snatch: [1500, 8000],
};

function payOf(w: World, key: string): [number, number] {
  const pl = w.people[w.player.charId];
  const d = JOBS.find((x) => x.key === key)!;
  const job = { id: 1, def: key, leader: pl.id, crew: [], outfit: pl.outfitId, hood: pl.hood, source: 'own', offered: w.day, expires: w.day + 40, player: true, approach: d.approaches[0].key } as unknown as Job;
  return oddsOf(w, job, d.approaches[0].key, [], 'even', []).pay;
}

console.log('A. the payoffs');
{
  const w = newWorld({ seed });
  ctxOf(w);
  let bad: string[] = [];
  let worst = '';
  for (const [key, old] of Object.entries(OLD)) {
    const d = JOBS.find((x) => x.key === key)!;
    const mid = (d.pay[0] + d.pay[1]) / 2;
    const now = payOf(w, key);
    const r = now[1] / old[1];
    // small work pays at most half of what it did, the middling at most a third, and the big scores a fifth
    const most = mid >= 10000 ? 0.2 : mid >= 3000 ? 0.35 : 0.5;
    if (r > most + 0.005) bad.push(`${key} pays ${Math.round(r * 100)}% of what it did (mid $${mid}, allowed ${Math.round(most * 100)}%)`);
    if (old[1] >= 500 && r < 0.09) bad.push(`${key} pays only ${Math.round(r * 100)}% of what it did, more than ninety percent gone`);
    if (r < 0.3 && mid < 3000) worst = `${key} ${Math.round(r * 100)}%`;
  }
  say(bad.length === 0, 'every job pays less, by the amount its size calls for', bad.slice(0, 4).join('; '));
  say(!worst, 'the small work is cut by about half, no more', worst);
  const bank = payOf(w, 'bank');
  say(bank[1] <= 7000 && bank[1] >= 3000, 'a bank job tops out around five thousand', `$${bank[0]}-$${bank[1]}`);
  const lesson = payOf(w, 'lesson');
  say(lesson[1] <= 250 && lesson[1] >= 100, 'teaching a man a lesson is worth a couple of hundred', `$${lesson[0]}-$${lesson[1]}`);
}

// ---------------------------------------------------------------- B. the cost of living
console.log('B. the cost of living');
{
  const w = newWorld({ seed });
  const pl = w.people[w.player.charId];
  pl.rank = 'associate'; pl.traits = pl.traits.filter((t) => t !== 'spendthrift' && t !== 'gambler');
  pl.wealth = 500;
  const poor = livingCost(w, pl);
  say(poor === 50, 'an associate with nothing pays the old fifty a month', `$${poor}`);
  pl.wealth = 50000;
  const rich = livingCost(w, pl);
  say(rich >= 300, 'the same man with fifty thousand pays a good deal more, because a man with money is expected to look it', `$${rich}`);
  pl.wealth = 500;
  w.day += 75 * 365;   // fifty-five years on
  const later = livingCost(w, pl);
  say(later / poor >= 1.7 && later / poor <= 1.95, 'and it inflates in step with the pay', `$${later} in the 1990s, ${(later / poor).toFixed(2)} times 1920`);
}

// ---------------------------------------------------------------- C. how much work a man can carry
console.log('C. how much work a man can carry');
{
  const mk = (w: World, key: string): number => {
    const pl = w.people[w.player.charId];
    const j = { id: nid(w), def: key, leader: pl.id, crew: [], outfit: pl.outfitId, hood: pl.hood, source: 'own', offered: w.day, expires: w.day + 40, player: true } as unknown as Job;
    (w.jobs ??= []).push(j);
    return j.id;
  };
  const approachOf = (key: string) => (JOB[key].approaches.find((a) => !a.need && !a.from && !a.cost) ?? JOB[key].approaches[0]).key;
  const plan = (w: World, key: string) => {
    w.player.ap = 12;
    return planJob(ctxOf(w), mk(w, key), approachOf(key), [], 'even', []);
  };
  const ok = (r: string) => /happens|It happens/.test(r);

  say(jobLoad(JOB.collect) < jobLoad(JOB.cars) && jobLoad(JOB.cars) < jobLoad(JOB.bank), 'an errand weighs less than a week of work, and that less than a month of it', `${jobLoad(JOB.collect)}, ${jobLoad(JOB.cars)}, ${jobLoad(JOB.bank)}`);

  const w = newWorld({ seed });
  const pl = w.people[w.player.charId];
  pl.rank = 'associate';
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) pl.skills[k] = 6;
  const base = jobCapacity(w, pl);
  say(base >= 3 && base <= 4, 'an ordinary associate can carry three or four jobs\' worth', `${base}`);
  pl.rank = 'soldier';
  say(jobCapacity(w, pl) > base, 'a made man can carry more than an associate with the same hands', `${jobCapacity(w, pl)} against ${base}`);
  pl.rank = 'associate';
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) pl.skills[k] = 13;
  say(jobCapacity(w, pl) >= base + 2, 'a man with better stats can carry two more or better', `${jobCapacity(w, pl)} against ${base}`);
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) pl.skills[k] = 6;
  void skill;

  // the first job, then more of them, until the plate is full
  const r1 = plan(w, 'collect');
  say(ok(r1), 'the first job is planned', r1.slice(0, 60));
  const r2 = plan(w, 'lesson');
  say(ok(r2), 'a second errand goes alongside the first (that is the old "you already have a job in hand")', r2.slice(0, 80));
  const r3 = plan(w, 'collect');
  const r4 = plan(w, 'lesson');
  const r5 = plan(w, 'collect');
  const refused = [r3, r4, r5].find((r) => !ok(r));
  say(!!refused, 'past what he can carry, the next job is refused', refused?.slice(0, 90));
  say(!!refused && /plate|carry/.test(refused) && !/already have a job in hand/.test(refused), 'and says why: how much is on his plate, not "a job in hand"', refused?.slice(0, 120));
  // a heist wants a man's whole month: it cannot be piled on top of other work, but it can be the only work
  const w2 = newWorld({ seed });
  const p2 = w2.people[w2.player.charId];
  p2.rank = 'associate';
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) p2.skills[k] = 6;
  const first = plan(w2, 'collect');
  const heist = plan(w2, 'bank');
  say(ok(first) && !ok(heist), 'a bank job cannot be piled on top of other work', heist.slice(0, 90));
  const w3 = newWorld({ seed });
  const p3 = w3.people[w3.player.charId];
  p3.rank = 'associate';
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) p3.skills[k] = 6;
  const alone = plan(w3, 'bank');
  say(ok(alone), 'but a man with nothing else on can always take one, however big', alone.slice(0, 80));
}

// ---------------------------------------------------------------- D. the rest of the city works too
console.log('D. the rest of the city works too');
{
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.player.auto = true;
  const years = 5;
  const end = w.day + years * 365;
  let worstRed = 0, worstInside = 0;
  let next = w.day + 365;
  while (w.day < end) {
    advanceDay(c);
    if (w.day >= next) {
      next += 365;
      const live = Object.values(w.outfits).filter((o) => !o.dissolved);
      const men = live.flatMap((o) => members(w, o));
      worstRed = Math.max(worstRed, live.filter((o) => o.cash < 0).length / Math.max(1, live.length));
      worstInside = Math.max(worstInside, men.filter((m) => isInside(w, m)).length / Math.max(1, men.length));
    }
  }
  const perYear = w.metrics.aiScores / years;
  say(perYear >= 120 && perYear <= 700, 'the other crews pull a couple of hundred jobs a year between them, not a handful', `${perYear.toFixed(0)} a year`);
  const alive = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.id !== w.player.charId);
  const byScores = alive.slice().sort((a, b) => (b.scores ?? 0) - (a.scores ?? 0));
  say((byScores[0]?.scores ?? 0) >= 25, 'the busiest rival man has pulled five jobs a year or more, a peer who keeps up', `${byScores[0]?.first} ${byScores[0]?.last}, ${byScores[0]?.scores ?? 0} in ${years} years`);
  const bench = alive.filter((p) => (p.scores ?? 0) >= 8).length;
  say(bench >= 12, 'there is a bench of them: a dozen men with eight or more scores', `${bench} men`);
  const men = Object.values(w.outfits).filter((o) => !o.dissolved).flatMap((o) => members(w, o));
  const high = men.filter((m) => m.rank !== 'boss' && m.rank !== 'underboss' && m.standing >= 80).length;
  say(high <= 5, 'standing does not run away with all the jobs: almost nobody below the chair is past eighty', `${high} men`);
  const med = (r: string) => { const xs = men.filter((m) => m.rank === r).map((m) => m.standing).sort((a, b) => a - b); return xs[Math.floor(xs.length / 2)] ?? 0; };
  say(med('associate') <= 16 && med('soldier') <= 36, 'and the typical associate and soldier are about where they were', `associate ${med('associate')}, soldier ${med('soldier')}`);
  say(worstInside <= 0.08, 'the prisons do not fill up with them: at most one man in twelve inside', `${(worstInside * 100).toFixed(1)}%`);
  const heat = w.hoodState.reduce((n, h) => n + h.heat, 0) / w.hoodState.length;
  say(heat <= 30, 'and the city is not on fire: neighbourhood heat stays where the old city kept it', `mean ${heat.toFixed(1)}`);
  say(worstRed <= 0.15, 'no more than one outfit in seven is ever in the red', `${(worstRed * 100).toFixed(0)}% at worst`);
}

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
