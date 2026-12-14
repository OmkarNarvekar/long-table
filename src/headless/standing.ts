// Standing and the oath. Standing is slow to earn once a man has a name, and being made is something a man earns.
// Part 1 holds the standing governor to its contract on its own. Part 2 plays a busy robot associate for years and
// checks he is not made too soon, that his standing does not run away, and that he can still be made in the end.
// Part 3 reads the oaths the outfits swear over a long history: grown men, who proved themselves, who had served.
// Usage: npx tsx src/headless/standing.ts [seeds=3] [years=5]
import { SimHost } from '../sim/host';
import { newWorld } from '../sim/gen';
import { age, ctxOf, ensureIndex, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { yearOf } from '../sim/calendar';
import { wire } from '../sim/wire';
import type { Dossier } from '../sim/viewtypes';
import type { WorkView, JobPlanView } from '../sim/view3';
import type { Outfit, Person, World } from '../sim/types';

const seeds = Number(process.argv[2] ?? 4);
const years = Number(process.argv[3] ?? 5);
wire();

let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

let rs = 7771;
const rand = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
const rnd = (n: number) => Math.floor(rand() * n);
function pick<T>(xs: T[]): T | undefined { return xs.length ? xs[rnd(xs.length)] : undefined; }

// ---------------------------------------------------------------- part 1: the governor on its own

type Governor = { governStanding?: (w: World) => void };

async function governor() {
  console.log('Part 1: the standing governor');
  const mod = (await import('../sim/standing').catch(() => undefined)) as Governor | undefined;
  const gov = mod?.governStanding;
  const windfall = (mod as unknown as { windfall?: (w: World, p: Person, n: number) => void } | undefined)?.windfall;
  say(typeof gov === 'function', 'the standing governor exists');
  if (typeof gov !== 'function') return;

  /** A man at `level` is handed `perDay` standing every day for `days` days, by whatever deed; what does he end up with? */
  const run = (level: number, perDay: number, days: number): number => {
    const w = newWorld({ seed: 4242 });
    const p = w.people[w.player.charId];
    p.standing = level; w.player.stand = undefined;
    gov(w);                                  // the first look: he is where he is
    for (let d = 0; d < days; d++) { w.day += 1; p.standing += perDay; gov(w); }
    return p.standing - level;
  };

  // The pace is the design: a man with no name earns about four points a month, whatever he does, and has a name (18)
  // in a few months; once he has one the street has seen it before, and a month of deeds is worth a point or two.
  const opening = run(8, 3, 30);
  say(opening >= 3 && opening <= 8, 'the opening is brisk: a man with no name gains 3 to 8 in his first month of deeds', `gained ${opening.toFixed(1)}`);
  const steady = run(8, 1, 150);
  say(steady >= 10, 'a steady man with no name has made one within five months', `gained ${steady.toFixed(1)}`);
  const cheese = run(24, 3, 30);
  say(cheese > 0 && cheese <= 8, 'once he has a name, a month of back-to-back deeds is worth no more than 8', `gained ${cheese.toFixed(1)}`);
  const slow = run(24, 1, 90);
  say(slow > 0 && slow <= 14, 'a steady man gains a few points a month, not a dozen', `gained ${slow.toFixed(1)} in three months`);
  const year = run(24, 3, 360);
  say(year > 0 && year <= 30, 'a whole year of deeds every single day still cannot lift a man 30 points', `gained ${year.toFixed(1)}`);
  {
    const w = newWorld({ seed: 4242 });
    const p = w.people[w.player.charId];
    p.standing = 24; w.player.stand = undefined; gov(w);
    w.day += 1; windfall?.(w, p, 10); gov(w);
    say(p.standing === 34, 'the oath lands whole: +10 stays +10', `standing ${p.standing}`);
    w.day += 1; p.standing += 20; gov(w);
    say(p.standing === 54, 'a position lands whole: a chair is +20 in a day', `standing ${p.standing}`);
    p.standing = 34; w.player.stand = undefined; gov(w);
    w.day += 1; p.standing -= 6; gov(w);
    say(p.standing === 28, 'a loss lands whole: -6 stays -6', `standing ${p.standing}`);
    for (let d = 0; d < 20; d++) { w.day += 1; p.standing += 1; gov(w); }
    say(p.standing >= 30, 'and what was lost can be earned back at the going rate', `standing ${p.standing}`);
    w.player.stand = undefined; p.standing = 80; w.day += 1; gov(w);
    say(Math.abs(p.standing - 80) < 0.01, 'a cheat that sets standing is left alone', `standing ${p.standing.toFixed(1)}`);
  }
}

async function oathAsked() {
  console.log('Part 1b: what the oath asks of the player');
  const mod = (await import('../sim/oath').catch(() => undefined)) as { madeChecks?: (w: World, o: Outfit, p: Person) => { key: string; ok: boolean }[] } | undefined;
  say(typeof mod?.madeChecks === 'function', 'the oath has its conditions');
  if (typeof mod?.madeChecks !== 'function') return;
  const w = newWorld({ seed: 4242 });
  const c = ctxOf(w);
  w.player.auto = true;
  for (let i = 0; i < 45; i++) advanceDay(c);          // let the crews settle: sponsors, capos
  w.player.auto = false;
  const p = w.people[w.player.charId];
  const o = w.outfits[p.outfitId!];
  const ok = (k: string) => !!mod.madeChecks!(w, o, p).find((x) => x.key === k)?.ok;
  const all = () => mod.madeChecks!(w, o, p).every((x) => x.ok);
  p.kills = 0; p.scores = 0; p.standing = 8; o.booksShut = undefined;
  say(!ok('deed'), 'a new associate has nothing to point to');
  say(!ok('years'), 'a new associate has not served his years');
  say(!ok('name'), 'a new associate has not got a name');
  say(!all(), 'so he is not ready');
  p.scores = 3; p.standing = 20;
  say(ok('deed') && ok('name'), 'three jobs pulled and a standing of 20 give him a name and something to point to');
  say(!all(), 'but time is still owed');
  w.day += 3 * 365 + 5;
  say(ok('years'), 'three years on, the time is served');
  say(ok('sponsor'), 'his father is there to put his name up', `${mod.madeChecks!(w, o, p).find((x) => x.key === 'sponsor')?.ok}`);
  say(all(), 'with all five in hand he is ready');
  o.booksShut = w.day + 100;
  say(!ok('books') && !all(), 'with the books shut he is not');
  o.booksShut = undefined;
  p.kills = 1; p.scores = 0; p.standing = 20;
  say(ok('deed'), 'one man killed is something to point to as well');
}

// ---------------------------------------------------------------- part 2: a busy associate, for years

function grinder(seed: number): { madeAt?: number; s12?: number; s24?: number; ended?: string; scores: number; traj: string } {
  rs = seed * 7919 + 13;                                  // every life is played the same way whatever was played before it
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!;
  const start = w.day;
  const out: { madeAt?: number; s12?: number; s24?: number; ended?: string; scores: number; traj: string } = { scores: 0, traj: '' };
  const marks: number[] = [];
  const end = start + Math.round(years * 365.25);
  const who = w.player.charId;
  while (w.day < end) {
    let guard = 0;
    while (w.pending.length && guard++ < 20) {
      const d = w.pending[0];
      const opts = d.options.filter((o) => !o.off);
      const o = (opts.length ? opts : d.options).slice().sort((a, b) => (b.facts?.odds ?? 0) - (a.facts?.odds ?? 0))[0];
      host.command({ c: 'decide', id: d.id, key: o.key });
    }
    const pl = w.people[who];
    if (!pl || !isAlive(pl)) { out.ended = 'dead'; break; }
    if (w.player.charId !== who) { out.ended = 'succession'; break; }
    const t = w.day - start;
    if (out.madeAt === undefined && pl.rank !== 'associate') out.madeAt = t;
    if (t === 30 || t === 91 || t === 182 || t === 365 || t === 730 || t === 1095 || t === 1460) marks.push(Math.round(pl.standing));
    if (t === 365) out.s12 = pl.standing;
    if (t === 730) out.s24 = pl.standing;
    if (w.day % 2 === 0) {
      const idx = ensureIndex(w);
      const rels = [...(idx.relsBy.get(pl.id) ?? [])];
      const other = pick(rels.length ? rels : [...idx.full].slice(0, 50));
      if (other !== undefined && other !== pl.id) {
        const d = host.query({ q: 'dossier', id: other }) as Dossier | undefined;
        const a = pick((d?.actions ?? []).filter((x) => x.enabled && (x.group === 'kind' || x.group === 'family')));
        if (a) host.command({ c: 'act', key: a.key, target: other, opt: a.opts ? pick(a.opts.filter((o) => o.enabled))?.key : undefined });
      }
    }
    if (w.day % 7 === 0) {
      const wv = host.query({ q: 'work' }) as WorkView | undefined;
      if (wv?.you.canLead && wv.board.length) {
        let best: { job: (typeof wv.board)[number]; ap: string; crew: number[]; p: number } | undefined;
        for (const job of wv.board.slice(0, 5)) {
          const ap = job.approaches.find((x) => x.key === job.def) ?? job.approaches[0];
          const plan = host.query({ q: 'job', id: job.id, approach: ap.key }) as JobPlanView;
          const crew = plan.candidates.filter((c) => c.word !== 'no').slice(0, job.crew[1]).map((c) => c.ref.id);
          if (!best || plan.odds.p > best.p) best = { job, ap: ap.key, crew, p: plan.odds.p };
        }
        if (best) host.command({ c: 'job_plan', job: best.job.id, approach: best.ap, crew: best.crew, cut: 'even' });
      }
    }
    const before = pl.standing;
    host.step(1);
    // a jump is a position, not a deed: say so, with what the chronicle and the letters said that day
    if (process.env.JUMPS && Math.abs((w.people[who]?.standing ?? before) - before) >= 8) {
      console.log(`    jump on day ${w.day - start}: ${before} -> ${w.people[who]?.standing}; rank ${w.people[who]?.rank}; ${w.chronicle.slice(-2).map((e) => e.text.slice(0, 90)).join(' | ')}`);
    }
  }
  out.scores = w.people[who]?.scores ?? 0;
  out.traj = marks.join(' > ');
  return out;
}

function busy() {
  console.log(`Part 2: a busy associate, ${years} years, ${seeds} lives`);
  let made = 0, lived = 0;
  for (let i = 0; i < seeds; i++) {
    const seed = 9100 + i * 31;
    const t0 = Date.now();
    const r = grinder(seed);
    const mo = (d?: number) => (d === undefined ? 'never' : `month ${Math.round(d / 30.4)}`);
    console.log(`  seed ${seed}: made ${mo(r.madeAt)}; standing at 1, 3, 6, 12, 24, 36, 48 months: ${r.traj || '-'}; ${r.scores} scores; ${r.ended ?? 'alive'} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    if (r.ended === undefined) lived++;
    if (r.madeAt !== undefined) made++;
    say(r.madeAt === undefined || r.madeAt >= 730, `seed ${seed}: not made in the first two years`, mo(r.madeAt));
    say(r.s12 === undefined || r.s12 <= 30, `seed ${seed}: standing after a year is a name, not a seat`, `${r.s12?.toFixed(0)}`);
    say(r.s24 === undefined || r.s24 <= 42, `seed ${seed}: standing after two years is still short of a capo's`, `${r.s24?.toFixed(0)}`);
  }
  if (years >= 5 && lived > 0) say(made > 0, 'a man who stays alive and keeps working is made in the end', `${made} of ${lived} survivors`);
}

// ---------------------------------------------------------------- part 3: the oaths the outfits swear

function oaths() {
  const span = 25;
  console.log(`Part 3: the oaths of ${span} years of history`);
  const w = newWorld({ seed: 4242 });
  const c = ctxOf(w);
  w.player.auto = true;
  const first = new Map<number, number>();      // the day a man was first seen an associate, having been outside before
  const seen = new Map<number, string>();       // his last rank, as of the last look
  const out = new Set<number>();                // men seen outside an outfit (so their joining can be timed)
  let oathsSeen = 0, young = 0, timed = 0, short = 0;
  const end = w.day + span * 365;
  let nextLook = w.day;
  while (w.day < end) {
    advanceDay(c);
    if (w.day < nextLook) continue;
    nextLook = w.day + 30;
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id];
      const was = seen.get(id);
      if (p.outfitId === null) { out.add(id); seen.set(id, 'none'); first.delete(id); continue; }
      if (p.rank === 'associate' && was !== 'associate' && out.has(id)) first.set(id, w.day);
      if (p.rank === 'soldier' && was === 'associate' && w.outfits[p.outfitId]?.kind === 'family') {
        oathsSeen++;
        if (age(w, p) < 21) young++;
        const f = first.get(id);
        if (f !== undefined) { timed++; if (w.day - f < 700) short++; }
      }
      seen.set(id, p.rank);
    }
  }
  const family = Object.values(w.outfits).filter((o) => o.kind === 'family').length;
  const perYear = oathsSeen / span / Math.max(1, family);
  console.log(`  ${oathsSeen} oaths seen across ${family} family outfits (${perYear.toFixed(2)} an outfit a year); ${timed} of them timed from the day he joined`);
  say(oathsSeen >= 10, 'the outfits go on making men', `${oathsSeen} oaths`);
  say(perYear >= 0.4 && perYear <= 4, 'about one to three men a year to an outfit, not a flood and not a drought', `${perYear.toFixed(2)}`);
  say(young === 0, 'no man is made before he is twenty-one', `${young} of ${oathsSeen} were younger`);
  say(short === 0, 'every man who joined in the window served two years first', `${short} of ${timed} did not`);
  void yearOf;
}

(async () => {
  await governor();
  await oathAsked();
  busy();
  oaths();
  console.log(failures ? `FAILURES: ${failures}` : 'standing and the oath: all well');
  process.exit(failures ? 1 : 0);
})();
