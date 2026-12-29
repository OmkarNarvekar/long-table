// The letters about the work (sim/cards/work). First each answer that puts a job on the board: is it the one that the letter said, in the same
// place, against the same person, can it be planned, and does the end of the job tell the end of the story? Then a player who takes what he
// is offered is played for some years, in both editions, to see how often anybody writes to him about it.
// Usage: npx tsx src/headless/work.ts [seed=4242] [years=8] [only the second part: play | v2]
import { WORK_CARDS } from '../sim/cards/work';
import { Tip } from '../sim/cards/work/kit';
import { RESULTS } from '../sim/jobresults';
import { SimHost } from '../sim/host';
import { boardOf, finishJob, labelOf, oddsOf, twistOf } from '../sim/jobs';
import { installV2 } from '../sim/v2';
import { workView } from '../sim/view3';
import { ears } from '../sim/ears';
import { BROUGHT } from './brought/work';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 8), only = process.argv[4];
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const start = (s: number, y: number) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s } } as never); h.w!.player.auto = true; for (const to = h.w!.day + y * 365; h.w!.day < to && !h.w!.ended;) { h.w!.pending = []; h.step(15); } h.w!.player.auto = false; h.w!.pending = []; return h; };

if (!only) {
  console.log('A. what a letter puts on the board');
  say(Object.values(RESULTS).every((r) => !/undefined/.test(r.words)), 'every result in the middle of a job has its words');
  const put: Record<string, number> = {}, bad: string[] = []; let ends = 0;
  for (const y of [3, 14]) {
    const h = start(seed + y, y), w = h.w!, c = h.c!, p = w.people[w.player.charId]; p.wealth = 1e6;
    for (const card of WORK_CARDS) for (let n = 0; n < 4; n++) for (const [key, a] of Object.entries(card.def.answers)) {
      if (!a.does?.some((d) => typeof d !== 'function' && 'told' in d)) continue;
      const x = BROUGHT[card.id](c, p, n); if (!x) continue;
      const before = new Set(boardOf(w).map((j) => j.id)), at = `${card.id}.${key}`, tip = x.what !== undefined ? Tip.of(x.what) : undefined, was = w.jobs!.find((j) => j.id === x.job);
      card.resolve(c, x, key);
      const job = boardOf(w).find((j) => !before.has(j.id)); if (!job) { bad.push(`${at} put nothing there`); continue; }
      put[at] = (put[at] ?? 0) + 1;
      if (job.def !== (tip?.def ?? was?.def) || (tip?.venue !== undefined && job.venue !== tip.venue) || (was && job.venue !== was.venue && key !== 'ask')) bad.push(`${at} put something else there`);
      if (card.id === 'st_work_ladder' && job.target !== x.kin) bad.push(`${at} is against somebody else`);
      const v = workView(w)?.board.find((b) => b.id === job.id); if (!v) { bad.push(`${at} can't be seen`); continue; }
      lint(slips, at, v.blurb); lint(slips, at, labelOf(job)); if (/[{}[\]]/.test(v.blurb + v.label)) bad.push(`${at}: ${v.blurb}`);
      if (!v.word?.heard) bad.push(`${at} doesn't say what was said`);
      const way = v.approaches.find((q) => q.enabled); if (!way) { bad.push(`${at} can't be done`); continue; }
      job.approach = way.key; job.started = w.day; job.due = w.day;
      const story = String(finishJob(c, job, true, { ...oddsOf(w, job), p: 1 })), after = twistOf(job)?.after; lint(slips, at, story);
      if (after && !story.includes(after)) bad.push(`${at} ends without its end: ${story}`); else if (after) ends++;
    }
  }
  say(!bad.length, 'each is the job that was talked about, and can be done', bad.slice(0, 8).join('; '));
  say(ends > 0, 'and the end of it is the end of the story', `${ends} of them`);
  console.log(`  ${Object.entries(put).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}

const live = (name: string, s: number) => {
  const h = start(s, 6), w = h.w!, told: Record<string, number> = {}, end = w.day + years * 365; let jobs = 0, all = 0;
  ears.letter = (_w, d) => { all++; const k = d.kind; if (k.startsWith('st_work')) told[k] = (told[k] ?? 0) + 1; };
  while (w.day < end && !w.ended) {
    for (let guard = 0; w.pending.length && guard < 40; guard++) {
      const d = w.pending[0], open = d.options.filter((o) => !(o as { off?: boolean }).off); if (d.kind.startsWith('st_work')) lint(slips, d.kind, `${d.title}. ${d.text}`);
      h.command({ c: 'decide', id: d.id, key: (open[(w.day + guard) % Math.max(1, open.length)] ?? d.options[0]).key } as never); if (w.pending[0] === d) w.pending.shift();
    }
    w.player.room = undefined; w.player.talk = undefined; const p = w.people[w.player.charId]; p.prisonUntil = undefined; p.inside = undefined; p.heat = 0;   // somebody who works like this would be inside for most of it
    if (w.day % 30 < 6) {
      const j = boardOf(w)[0], v = j && workView(w)?.board.find((b) => b.id === j.id), way = v?.approaches.find((a) => a.enabled);
      if (j && way) { p.wealth += 200; const crew = Object.values(w.people).filter((x) => x.outfitId !== null && x.outfitId === p.outfitId && x.id !== p.id && x.died === undefined && x.rank !== 'boss').slice(0, v!.crew[0]).map((x) => x.id); const r = h.command({ c: 'job_plan', job: j.id, approach: way.key, crew, cut: 'even' } as never); if (r || j.started !== undefined) jobs++; }
    }
    h.step(6);
  }
  const n = Object.values(told).reduce((a, b) => a + b, 0), y = Math.max(1, (w.day - end) / 365 + years);
  console.log(`  ${name} ${s}: ${jobs} jobs begun, ${all} letters in ${y.toFixed(0)} years, ${n} about the work: ${Object.entries(told).map(([k, x]) => `${k.slice(8)} ${x}`).join(', ')}`);
  return { n, jobs };
};
if (!only || only === 'play') { console.log('B. a player who works'); const r = [seed, seed + 1].map((s) => live('the first edition', s)); say(r.every((x) => x.n >= years / 3 && x.n <= years * 3), 'he hears about it, between once in three years and three times in one'); }
if (!only || only === 'v2') { installV2(); console.log('C. and in the second edition'); const r = live('the second edition', seed + 2); say(r.n >= years / 3 && r.n <= years * 3, 'he hears about it there too'); }

if (report(slips)) failures++;
console.log(failures ? `\n${failures} failures` : '\nall good');
process.exit(failures ? 1 : 0);
