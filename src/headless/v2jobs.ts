// The work in v2: is every part of it well made, and does the board repeat itself?
// Part A  the parts: everything they point at is there, and the prose of every one of them.
// Part B  how many kinds each trade has, in seven years.
// Part C  the board: ten years of offers in four eras to a man who lets them lapse. How soon does a kind, a title, a card come round?
// Part D  the endings of every new way in, won and lost.
// Usage: npx tsx src/headless/v2jobs.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { ctxOf } from '../sim/world';
import { BEATS, JOB, JOBS, ROLE_LABEL, type Role } from '../sim/data/jobs';
import { TRAITS } from '../sim/data/traits';
import { boardOf, finishJob, labelOf, makeJob, offerJobsMonthly, twistOf, usualPlan } from '../sim/jobs';
import { workView } from '../sim/view3';
import { dayOf, liveIn } from '../sim/calendar';
import { KINDS, QUIET_SKINS, RESKINS, TROUBLES, WAYS } from '../sim/v2/data/work';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
installV2();
let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

const bad: string[] = [];
for (const k of Object.keys(RESKINS)) if (!JOB[k]) bad.push(`no kind ${k}`);
for (const j of JOBS) { for (const b of j.beats) if (!BEATS[b]) bad.push(`${j.key}: no trouble ${b}`); if (new Set(j.approaches.map((a) => a.key)).size !== j.approaches.length) bad.push(`${j.key}: two ways with one key`); for (const t of Object.keys(j.fits)) if (!TRAITS[t]) bad.push(`${j.key}: no trait ${t}`); }
for (const a of WAYS) for (const k of a.not ?? []) if (!JOB[k]) bad.push(`${a.key}: no kind ${k}`);
say(!bad.length, 'everything the parts point at is there', bad.slice(0, 8).join('; '));
const plain = JOBS.filter((j) => !j.war && !RESKINS[j.key] && !QUIET_SKINS[j.key] && !KINDS.some((k) => k.key === j.key)).map((j) => j.key);
say(plain.length === 0, 'every kind has a reskin', plain.join(' '));

const ERAS = [1925, 1935, 1950, 1965, 1980, 1995, 2010];
console.log(`\n${JOBS.length} kinds. By trade, in ${ERAS.join(', ')}:`);
for (const r of Object.keys(ROLE_LABEL) as Role[]) { const n = ERAS.map((y) => JOBS.filter((j) => !j.war && y >= j.from && liveIn(j.to, y) && j.roles.includes(r)).length); console.log(`  ${r.padEnd(9)} ${n.join('  ')}`); if (Math.min(...n) < 12) say(false, `${r} is short of work`); }

const host = new SimHost();
host.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } as never });
const w = host.w!, c = ctxOf(w), me = w.people[w.player.charId], born = me.born ?? 0;
console.log('\nThe board, over ten years:');
for (const y of [1922, 1950, 1975, 2000]) {
  const all: { kind: string; title: string; text: string }[] = [];
  me.born = born + (y - 1922) * 365;
  for (let m = 0; m < 120; m++) {
    w.day = dayOf(y, 0, 1) + m * 30; me.health = 100;
    w.jobs = (w.jobs ?? []).filter((j) => !boardOf(w).includes(j));
    offerJobsMonthly(c);
    for (const card of workView(w)!.board) { all.push({ kind: card.def ? (w.jobs ?? []).find((j) => j.id === card.id)?.def ?? '' : '', title: card.label, text: card.blurb }); lint(slips, `card ${card.label}`, `${card.label}. ${card.blurb}`); for (const a of card.approaches) lint(slips, `way ${a.label}`, `${a.label}. ${a.hint}`); }
  }
  const twice = (k: 'title' | 'text') => all.length - new Set(all.map((x) => x[k])).size;
  console.log(`  ${y}: ${all.length} jobs, ${new Set(all.map((x) => x.kind)).size} kinds; titles seen before ${twice('title')}, cards ${twice('text')}`);
  if (y === 1950) for (const x of all.slice(0, 8)) console.log(`      ${x.title}: ${x.text}`);
  say(all.length > 80 && twice('text') === 0 && twice('title') < all.length * 0.12, `${y} doesn't repeat itself`);
}

w.day = dayOf(1984, 0, 1);
let told = 0;
for (const def of JOBS) {
  if (def.war || def.cat === 'heist') continue;
  for (let i = 0; i < 4; i++) {
    const job = makeJob(c, def, me, me.hood, 'own'), t = twistOf(job), tw = def.approaches.filter((a) => !a.twist || t?.ways?.includes(a.twist));
    me.wealth = 5000; me.health = 100;
    if (i === 0) usualPlan(w, job);
    job.approach = c.rng.pick(tw).key; job.crew = [];
    lint(slips, `${def.key} ${labelOf(job)}`, String(finishJob(c, job))); told++;
  }
}
for (const t of TROUBLES) for (const s of [t.title, t.text, ...t.opts.flatMap((o) => [o.label, o.hint, o.okText, o.badText ?? ''])]) lint(slips, t.key, s.replace(/\{\w+\}/g, 'Lou'));
say(told > 300, `${told} jobs were finished`);
failures += report(slips);
console.log(failures ? `\n${failures} to look at` : '\nall well');
process.exit(failures ? 1 : 0);
