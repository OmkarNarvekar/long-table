// The economy: what the work pays, what a man can carry, what the rest of the city does, and where the money goes.
// Part A  the payoffs were cut: small jobs by half, middling ones by two thirds or more, the big scores by four fifths or more.
// Usage: npx tsx src/headless/economy.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, ensureIndex, isAlive, isInside, nid, rel, remember, skill } from '../sim/world';
import { advanceDay, livingCost } from '../sim/tick';
import { buy, dayHours, letGo, owns, putOnWeekly, spendMonthly, spendView, weeklyMen } from '../sim/spend';
import { isCrewOf, kitAfterJob } from '../sim/kit';
import { pinch } from '../sim/jobs';
import { releaseVenue, sentiment, streetMonthly, venuesOf } from '../sim/street';
import { aiRuling, type Petition } from '../sim/family';
import { members } from '../sim/outfits';
import { JOB, JOBS } from '../sim/data/jobs';
import { boardOf, jobCapacity, jobLoad, oddsOf, offerJobsMonthly, planJob, willCome } from '../sim/jobs';
import { memoryLine } from '../sim/text';
import { workView } from '../sim/view3';
import { wire } from '../sim/wire';
import type { Job, Person, World } from '../sim/types';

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
  // The single busiest man is a throw of the dice (38 to 61 over eight worlds), so the check looks at the fifth busiest:
  // a bench of peers, not one superman. The old city's busiest man managed five a year; its fifth would be well under that.
  const fifth = byScores[4]?.scores ?? 0;
  say(fifth >= 25, 'a handful of rival men keep a pace you can feel: the fifth busiest has pulled five jobs a year or more', `${byScores[0]?.first} ${byScores[0]?.last} leads with ${byScores[0]?.scores ?? 0}, the fifth has ${fifth}, in ${years} years`);
  const bench = alive.filter((p) => (p.scores ?? 0) >= 8).length;
  say(bench >= 40, 'there is a bench of them: forty men with eight or more scores', `${bench} men`);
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

// ---------------------------------------------------------------- E. where the money goes
console.log('E. where the money goes');
{
  /** A fresh city, the player set up to spend: some years in if the thing is not on sale in 1920, flush, with hours to spare. */
  const fresh = (rank: 'associate' | 'soldier' = 'associate', years = 0, s = seed) => {
    const w = newWorld({ seed: s });
    const c = ctxOf(w);
    const pl = w.people[w.player.charId];
    pl.rank = rank; pl.wealth = 100000;
    w.day += years * 365;
    w.player.ap = 12;
    return { w, c, pl };
  };
  const jobOf = (w: World, key: string): Job => {
    const pl = w.people[w.player.charId];
    return { id: nid(w), def: key, leader: pl.id, crew: [], outfit: pl.outfitId, hood: pl.hood, source: 'own', offered: w.day, expires: w.day + 40, player: true, approach: JOB[key].approaches[0].key } as unknown as Job;
  };
  const oddsP = (w: World, key: string) => oddsOf(w, jobOf(w, key), JOB[key].approaches[0].key, [], 'even', []).p;
  const price = (w: World, key: string) => spendView(w).groups.flatMap((g) => g.cards).find((x) => x.key === key)?.price ?? NaN;
  const mateOf = (w: World, pl: Person) => Object.values(w.people).find((x) => x.outfitId === pl.outfitId && x.id !== pl.id && x.rank === 'associate' && isAlive(x) && !isInside(w, x) && !isCrewOf(w, pl, x))
    ?? Object.values(w.people).find((x) => x.outfitId === pl.outfitId && x.id !== pl.id && x.rank !== 'boss' && isAlive(x) && !isInside(w, x))!;

  // the catalogue
  {
    const { w } = fresh();
    const v = spendView(w);
    say(['party', 'men', 'kit', 'home'].every((k) => v.groups.some((g) => g.key === k && g.cards.length > 0)), 'there is somewhere to spend it on parties, on men, on kit and on the house', v.groups.map((g) => `${g.key} ${g.cards.length}`).join(', '));
    const cards = v.groups.flatMap((g) => g.cards);
    say(cards.length >= 22, 'and a good deal of it', `${cards.length} things`);
    const p20 = price(w, 'shotgun');
    w.day += 70 * 365;
    say(price(w, 'shotgun') / p20 >= 1.7, 'prices move with the money', `$${p20} then, $${price(w, 'shotgun')} in the 1990s`);
  }
  // buying kit
  {
    const { w, c, pl } = fresh();
    const before = pl.wealth;
    const p = price(w, 'shotgun');
    const r = buy(c, 'shotgun');
    say(r.ok && owns(w, 'shotgun') && before - pl.wealth === p, 'a gun is bought, paid for and written in the book', `${r.text.slice(0, 50)} / paid ${before - pl.wealth} of ${p}`);
    say((w.ledger ?? []).some((l) => l.amount === -p), 'the ledger shows what it cost');
    const again = buy(c, 'shotgun');
    say(!again.ok, 'and the same gun is not bought twice', again.text.slice(0, 60));
    pl.wealth = 10;
    const poor = buy(c, 'automatic');
    say(!poor.ok && pl.wealth === 10 && !owns(w, 'automatic') && /do not have it/.test(poor.text), 'a man without the money does not get the Colt', poor.text.slice(0, 70));
    pl.wealth = 100000;
    const early = buy(c, 'tommy');
    say(!early.ok && !owns(w, 'tommy') && /selling/.test(early.text), 'and nobody is selling a Thompson in 1920', early.text.slice(0, 60));
    const w1 = pl.wealth;
    buy(c, 'automatic');
    say(w1 - pl.wealth === price(w, 'automatic') - Math.round(0.4 * p) && !owns(w, 'shotgun') && owns(w, 'automatic'), 'a better gun takes the old one in part payment, four-tenths of what it cost', `${w1 - pl.wealth}`);
    const w2 = pl.wealth;
    const sold = letGo(c, 'automatic');
    say(sold.ok && !owns(w, 'automatic') && pl.wealth - w2 === Math.round(0.4 * price(w, 'automatic')), 'a gun can be sold again, for four-tenths', `+${pl.wealth - w2}`);
  }
  // what kit does to the odds
  {
    const { w, c } = fresh('associate', 5);
    const hit0 = oddsP(w, 'war_hit'), coll0 = oddsP(w, 'collect'), jew0 = oddsP(w, 'jeweller'), cars0 = oddsP(w, 'cars');
    const t = buy(c, 'tommy');
    say(t.ok && oddsP(w, 'war_hit') - hit0 >= 0.07 && oddsP(w, 'collect') - coll0 >= 0.07, 'a Thompson helps with work that wants a gun or muscle', `+${(oddsP(w, 'war_hit') - hit0).toFixed(2)}, +${(oddsP(w, 'collect') - coll0).toFixed(2)}`);
    say(Math.abs(oddsP(w, 'jeweller') - jew0) < 0.001 && Math.abs(oddsP(w, 'cars') - cars0) < 0.001, 'and does nothing for a jeweller or a stolen car');
    const f = buy(c, 'fast');
    say(f.ok && oddsP(w, 'cars') - cars0 >= 0.06 && Math.abs(oddsP(w, 'jeweller') - jew0) < 0.001, 'a fast car helps the wheelman\'s work, and only that', `+${(oddsP(w, 'cars') - cars0).toFixed(2)}`);
    const o = oddsOf(w, jobOf(w, 'cars'), JOB.cars.approaches[0].key, [], 'even', []);
    say(o.notes.some((n) => /fast car/.test(n)), 'and the job card says so', o.notes.join('; '));
  }
  // kit is lost
  {
    let seized = 0, wrecked = 0;
    const N = 300;
    const { w, c, pl } = fresh('associate', 5);
    const stock = () => { pl.wealth = 100000; w.player.spend = {}; buy(c, 'tommy'); buy(c, 'fast'); };
    for (let i = 0; i < N; i++) {
      stock();
      kitAfterJob(c, pl, JOB.bank, 'busted');
      seized += 2 - Number(owns(w, 'tommy')) - Number(owns(w, 'fast'));
      stock();
      kitAfterJob(c, pl, JOB.bank, 'messy');
      if (!owns(w, 'tommy') || !owns(w, 'fast')) wrecked++;
    }
    say(seized / (2 * N) >= 0.35 && seized / (2 * N) <= 0.65, 'when the police are waiting, about half of a man\'s kit goes to the evidence room', `${Math.round((100 * seized) / (2 * N))}%`);
    say(wrecked > 0 && wrecked / N <= 0.35, 'a messy night sometimes costs a car or a gun, not often', `${Math.round((100 * wrecked) / N)}% of nights`);
  }
  // the house
  {
    const { w, c, pl } = fresh('soldier');
    const nerve = skill(pl, 'nerve');
    const r = buy(c, 'gym');
    say(r.ok && skill(pl, 'nerve') === nerve + 1, 'a gym in the cellar is one point of nerve, as long as you have it', `${nerve} to ${skill(pl, 'nerve')}`);
    buy(c, 'driver');
    say(dayHours(w) === 7, 'a man to drive you gives back an hour a day', `${dayHours(w)} hours`);
    advanceDay(c);
    say(w.player.ap === 7, 'and the day really has seven in it', `${w.player.ap}`);
    pl.wealth = 2000;
    const lc0 = livingCost(w, pl);
    pl.wealth = 100000;
    buy(c, 'address1');
    pl.wealth = 2000;
    const lc1 = livingCost(w, pl);
    say(lc1 / lc0 >= 1.25 && lc1 / lc0 <= 1.4, 'a better address costs a third more to live at', `$${lc0} to $${lc1} a month`);
    pl.wealth = 100000;
    const monthly = spendView(w).monthly;
    const w0 = pl.wealth;
    spendMonthly(c);
    say(monthly > 0 && Math.abs(w0 - pl.wealth - monthly) <= 1, 'the upkeep of all of it is charged each month, as the book says it will be', `$${monthly} against $${Math.round(w0 - pl.wealth)}`);
    pl.wealth = 0;
    spendMonthly(c);
    say(!owns(w, 'driver') && skill(pl, 'nerve') === nerve, 'a man who cannot pay loses the driver and the gym, and the stat goes with them', `driver ${owns(w, 'driver')}, nerve ${skill(pl, 'nerve')}`);
    say(w.chronicle.some((e) => /could not pay this month/.test(e.text ?? '')), 'and the book says why');
  }
  // a telephone
  {
    const board = (phone: boolean) => {
      let n = 0;
      const T = 80;
      const { w, c, pl } = fresh('soldier');
      if (phone) buy(c, 'telephone');
      for (let i = 0; i < T; i++) { w.jobs = []; w.day += 30; w.player.ap = 12; offerJobsMonthly(c); n += boardOf(w).length; }
      return n / T;
    };
    const without = board(false), withPhone = board(true);
    say(withPhone - without >= 0.3, 'a telephone in the hall brings more offers', `${without.toFixed(2)} a month without, ${withPhone.toFixed(2)} with`);
  }
  // parties
  {
    const { w, c, pl } = fresh('soldier');
    const o = pl.outfitId!;
    const s0 = sentiment(w, pl.hood, o).respect;
    const w0 = pl.wealth;
    const r = buy(c, 'feast', 'proper');
    say(r.ok && sentiment(w, pl.hood, o).respect - s0 >= 4 && w0 > pl.wealth, 'a feast day for the block is paid for, and the block thinks well of you for it', `${r.text.slice(0, 50)} / respect +${(sentiment(w, pl.hood, o).respect - s0).toFixed(1)}`);
    const again = buy(c, 'feast', 'proper');
    say(!again.ok && /only just|weeks ago/.test(again.text), 'but not twice in the same month', again.text.slice(0, 70));
    w.day += 70;
    say(buy(c, 'feast', 'modest').ok, 'and it can be done again in a couple of months');
    const grand = buy(c, 'party', 'grand');
    say(!grand.ok, 'the grandest party is not for a soldier in a flat', grand.text.slice(0, 60));
    const t0 = price(w, 'table');
    buy(c, 'kitchen');
    say(Math.abs(price(w, 'table') - 0.75 * t0) <= 2, 'a proper kitchen takes a quarter off every table', `$${t0} to $${price(w, 'table')}`);
  }
  // men on a weekly
  {
    const { w, c, pl } = fresh('soldier');
    const mate = mateOf(w, pl);
    const x = JOB.cars;
    const will0 = willCome(w, pl, mate, x).will;
    const nothing = putOnWeekly(c, mate.id, true);
    say(!nothing.ok && /not one of yours/.test(nothing.text), 'a stranger cannot be put on the weekly', nothing.text.slice(0, 50));
    mate.capo = pl.id;
    const m0 = spendView(w).monthly;
    const r = putOnWeekly(c, mate.id, true);
    say(r.ok && weeklyMen(w).includes(mate.id) && spendView(w).monthly > m0, 'a man put on a weekly is on the book, and it costs by the month', r.text.slice(0, 60));
    say(willCome(w, pl, mate, x).will - will0 >= 10, 'he comes quicker when he is called', `${will0} to ${willCome(w, pl, mate, x).will}`);
    say(rel(w, mate.id, pl.id).mems.some((m) => m.act === 'on_the_weekly') && memoryLine(w, mate, rel(w, mate.id, pl.id).mems.find((m) => m.act === 'on_the_weekly')!, false).includes('weekly'), 'and he remembers it, in words');
    const w0 = pl.wealth;
    spendMonthly(c);
    say(w0 > pl.wealth, 'the weekly is paid');
    let brought = 0;
    for (let i = 0; i < 120; i++) { w.jobs = []; spendMonthly(c); if (boardOf(w).some((j) => j.giver === mate.id)) brought++; }
    say(brought >= 8 && brought <= 50, 'now and then he brings a piece of work to the table', `${brought} months in 120`);
    putOnWeekly(c, mate.id, false);
    say(!weeklyMen(w).includes(mate.id), 'and he can be taken off it');
  }
  // looking after the men
  {
    const { w, c, pl } = fresh('soldier');
    const man = mateOf(w, pl);
    man.capo = pl.id;
    buy(c, 'families');
    man.prisonUntil = w.day + 400;
    spendMonthly(c);
    const m = rel(w, man.id, pl.id).mems.find((x) => x.act === 'looked_after');
    say(!!m && memoryLine(w, man, m, false).includes('inside'), 'the families of men inside are fed, and the man inside is told', m ? memoryLine(w, man, m, false) : 'no memory');
    const m2 = remember(w, man.id, pl.id, { kind: 'debt', act: 'bailed_out', w: 12 });
    say(!!m2 && /lawyer/.test(memoryLine(w, man, m2, false)), 'and a lawyer at the station is remembered too');
    const m3 = remember(w, man.id, pl.id, { kind: 'esteem', act: 'hosted', w: 5 });
    say(!!m3 && /table/.test(memoryLine(w, man, m3, false)), 'and so is a dinner');
  }
  // a bail fund
  {
    const worlds = 14;
    const count = (fund: boolean) => {
      let inside = 0, n = 0;
      for (let k = 0; k < worlds; k++) {
        const { w, c, pl } = fresh('soldier', 0, seed + k);
        const o = w.outfits[pl.outfitId!];
        o.cash = 0;
        if (fund) buy(c, 'bail');
        const men = Object.values(w.people).filter((x) => x.outfitId === pl.outfitId && x.id !== pl.id && x.rank !== 'boss' && isAlive(x) && !isInside(w, x)).slice(0, 30);
        for (const man of men) {
          man.capo = pl.id;
          pinch(c, man, JOB.cars, jobOf(w, 'cars'));
          n++;
          if (isInside(w, man)) inside++;
        }
      }
      return inside / n;
    };
    const without = count(false), withFund = count(true);
    say(withFund < without * 0.55, 'a bail fund keeps the men out of Halloran: a man you look after gets a lawyer before he gets a cell', `${Math.round(without * 100)}% inside without, ${Math.round(withFund * 100)}% with`);
  }
}

// ---------------------------------------------------------------- F. the outfits' books
console.log('F. the outfits\' books');
{
  const pick = (w: World) => Object.values(w.outfits).filter((x) => !x.dissolved && x.boss !== w.player.charId).sort((a, b) => members(w, a).length - members(w, b).length)[0]!;
  // a boss with a soft heart pays a widow what is in the stash, and not a dollar more
  {
    const w = newWorld({ seed });
    const o = pick(w);
    const boss = w.people[o.boss as number];
    const widow = members(w, o).find((m) => m.id !== boss.id)!;
    if (!boss.traits.includes('generous')) boss.traits.push('generous');
    const pet = { kind: 'widow', a: widow.id } as Petition;
    o.cash = 0;
    say(!aiRuling(w, o, boss, pet), 'a generous boss does not promise a widow money that is not in the stash');
    o.cash = 6000;
    say(aiRuling(w, o, boss, pet), 'and does when there is some');
  }
  // an outfit with nothing on its books does not feed its men like one with rackets
  {
    const w = newWorld({ seed });
    const c = ctxOf(w);
    const o = pick(w);
    for (const v of venuesOf(w, o)) releaseVenue(w, v);
    o.cash = 5000; o.clean = 0; o.mattresses = undefined;
    const m = members(w, o).length;
    const before = o.cash + o.clean;
    for (let i = 0; i < 12; i++) streetMonthly(c);
    const cost = before - (o.cash + o.clean);
    say(cost <= m * 9 * 12 + 1, 'a gang with no rackets does not keep a payroll fit for a family', `${m} men, $${Math.round(cost)} a year`);
    const w2 = newWorld({ seed });
    const c2 = ctxOf(w2);
    const o2 = w2.outfits[o.id];
    for (const v of venuesOf(w2, o2).slice(2)) releaseVenue(w2, v);
    const kept = venuesOf(w2, o2).length;
    o2.cash = 5000; o2.clean = 0; o2.mattresses = undefined;
    const b2 = o2.cash + o2.clean;
    const income = () => (o2.income ?? []).reduce((n, x) => n + x, 0);
    const i0 = income();
    for (let i = 0; i < 12; i++) streetMonthly(c2);
    const net = (o2.cash + o2.clean) - b2;
    say(kept < 2 || net > -(members(w2, o2).length * 18 * 12), 'and one with rackets still keeps its men', `${members(w2, o2).length} men, ${kept} rackets, net $${Math.round(net)}, took in $${Math.round(income() - i0)}`);
  }
}

// ---------------------------------------------------------------- G. the others are on the board too
console.log('G. the others');
{
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.player.auto = true;
  for (let i = 0; i < 365 * 3; i++) advanceDay(c);
  w.player.auto = false;
  w.pending = [];
  const pl = w.people[w.player.charId];
  const v = workView(w);
  const peers = v?.peers ?? [];
  say(peers.length >= 3 && peers.length <= 8, 'the Work screen shows the men of your own outfit who are at it too', `${peers.length} men`);
  say(peers.every((x) => x.ref.id !== pl.id), 'not counting you');
  say(peers.every((x, i) => i === 0 || peers[i - 1].scores >= x.scores), 'busiest first', peers.map((x) => x.scores).join(', '));
  say(peers.length > 0 && peers[0].scores >= 3, 'and the busiest of them has real scores behind him', `${peers[0]?.scores ?? 0} scores`);
}

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
