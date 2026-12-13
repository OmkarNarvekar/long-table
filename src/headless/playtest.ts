// A robot player: makes a new game in manual mode and plays it badly but busily for years, using every screen's
// commands at random, answering every letter. Catches errors in the paths only a person takes.
// Usage: npx tsx src/headless/playtest.ts [seeds=3] [years=25]
import { SimHost } from '../sim/host';
import { ensureIndex, isAlive } from '../sim/world';
import { yearOf } from '../sim/calendar';
import type { Dossier } from '../sim/viewtypes';
import type { WorkView, JobPlanView, SeatsView, YardView } from '../sim/view3';
import type { WarAct, WarResult, WarRoomView } from '../sim/warroom';

const seeds = Number(process.argv[2] ?? 3);
const years = Number(process.argv[3] ?? 25);

function rnd(n: number) { return Math.floor(Math.random() * n); }
function pick<T>(xs: T[]): T | undefined { return xs.length ? xs[rnd(xs.length)] : undefined; }

let errors = 0;
const counts: Record<string, number> = {};
const bump = (k: string) => { counts[k] = (counts[k] ?? 0) + 1; };

for (let s = 0; s < seeds; s++) {
  const seed = 9000 + s * 17;
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!;
  const end = w.day + Math.round(years * 365.25);
  const t0 = Date.now();
  const start = w.day;
  let forced = false;
  try {
    while (w.day < end) {
      // a year in, bring the war and the state to the player's door, so the War Room is exercised every run; the last
      // seed plays it from the boss's chair
      if (!forced && w.day - start > 365) {
        forced = true;
        const pl0 = w.people[w.player.charId];
        if (pl0 && isAlive(pl0) && pl0.outfitId !== null) {
          if (s === seeds - 1) host.command({ c: 'cheat', cmd: { op: 'rank', rank: 'boss' } });
          host.command({ c: 'cheat', cmd: { op: 'war' } });
          host.command({ c: 'cheat', cmd: { op: 'crackdown', level: s % 2 ? 'federal' : 'city' } });
          bump('forced_war_and_crackdown');
        }
      }
      // answer every letter
      let guard = 0;
      while (w.pending.length && guard++ < 20) {
        const d = w.pending[0];
        const opts = d.options.filter((o) => !o.off);
        const o = pick(opts.length ? opts : d.options)!;
        bump(`letter:${d.kind}`);
        host.command({ c: 'decide', id: d.id, key: o.key });
      }
      const pl = w.people[w.player.charId];
      if (!pl || !isAlive(pl)) { bump('player_dead'); break; }
      // every few days, do something with somebody
      if (w.day % 3 === 0) {
        const idx = ensureIndex(w);
        const rels = [...(idx.relsBy.get(pl.id) ?? [])];
        const t = pick(rels.length ? rels : [...idx.full].slice(0, 50));
        if (t !== undefined && t !== pl.id) {
          const d = host.query({ q: 'dossier', id: t }) as Dossier | undefined;
          const acts = (d?.actions ?? []).filter((a) => a.enabled);
          const a = pick(acts);
          if (a) {
            const opt = a.opts ? pick(a.opts.filter((o) => o.enabled))?.key : undefined;
            host.command({ c: 'act', key: a.key, target: t, opt });
            bump(`act:${a.key}${opt ? ':' + opt : ''}`);
          }
        }
      }
      // the work, weekly
      if (w.day % 7 === 0) {
        const wv = host.query({ q: 'work' }) as WorkView | undefined;
        if (wv?.you.canLead && wv.board.length && Math.random() < 0.6) {
          const job = pick(wv.board)!;
          const ap = job.approaches.find((x) => x.key === job.def) ?? job.approaches[0];
          const plan = host.query({ q: 'job', id: job.id, approach: ap.key }) as JobPlanView;
          const crew = plan.candidates.filter((c) => c.word !== 'no').slice(0, job.crew[1]).map((c) => c.ref.id);
          const r = host.command({ c: 'job_plan', job: job.id, approach: ap.key, crew, cut: pick(['even', 'big', 'small'] as const) });
          bump(typeof r === 'string' && r.includes('happens') ? 'job_planned' : 'job_plan_refused');
        } else if (wv?.you.canLead && wv.ideas.length && Math.random() < 0.2) {
          const idea = pick(wv.ideas)!;
          host.command({ c: 'job_own', key: idea.key, hood: idea.hoodId });
          bump('job_own');
        }
        for (const d of wv?.deniables ?? []) {
          const a = pick(d.actions.filter((x) => x.enabled));
          if (a && Math.random() < 0.15) { host.command({ c: 'cutout', key: a.key, target: d.ref.id }); bump(`cutout:${a.key}`); }
        }
      }
      // the War Room, twice a week
      if (w.day % 4 === 0) {
        const v = host.query({ q: 'war' }) as WarRoomView | undefined;
        if (v) {
          const all: WarAct[] = [
            ...v.you.actions,
            ...v.wars.flatMap((x) => [...x.postures, ...x.actions, ...x.fronts.flatMap((f) => f.actions), ...x.hunted.flatMap((h) => h.actions)]),
            ...v.crackdowns.flatMap((x) => [...x.stances, ...x.actions, ...x.force.flatMap((f) => f.actions), ...x.witnesses.flatMap((y) => y.actions), ...x.rivals.flatMap((y) => y.actions)]),
          ].filter((a) => a.enabled);
          const a = pick(all);
          if (a && Math.random() < 0.6) {
            const r = host.command({ c: 'war', key: a.key, target: a.target, arg: a.arg }) as WarResult;
            bump(`war:${a.key}${r?.ok ? '' : ':refused'}`);
            if (r && !r.ok && r.text !== 'Not enough hours left today.') bump(`war_refused_why:${r.text.slice(0, 40)}`);
          }
        }
      }
      // seats and the yard, monthly
      if (w.day % 30 === 0) {
        const sv = host.query({ q: 'seats' }) as SeatsView;
        const acts = sv.insts.flatMap((i) => i.seats.flatMap((r) => r.actions.filter((a) => a.enabled)));
        const a = pick(acts);
        if (a && Math.random() < 0.4) { host.command({ c: 'seat', key: a.key, target: a.target }); bump(`seat:${a.key}`); }
        host.query({ q: 'law' });
        const yv = host.query({ q: 'yard' }) as YardView;
        const ya = pick(yv.you?.actions.filter((x) => x.enabled) ?? []);
        if (ya) { host.command({ c: 'inside', key: ya.key, target: ya.target }); bump(`inside:${ya.key}`); }
        host.query({ q: 'family' }); host.query({ q: 'ledger' }); host.query({ q: 'map' });
      }
      host.step(1);
    }
  } catch (e) {
    errors++;
    console.error(`seed ${seed} year ${yearOf(w.day)}:`, e);
  }
  const m = w.metrics;
  console.log(`  wars ${m.wars} skirmishes ${m.skirmishes} fronts won ${m.frontsWon} hidden ${m.hidden} found ${m.found}; crackdowns ${m.crackdownsStarted} raids ${m.crackdownRaids} shootouts ${m.lawShootouts} inside ${m.insideMen} fed ${m.rivalsFed} bottlenecks ${m.bottlenecks}; war letters ${m.warLetters} war jobs ${m.warJobs}`);
  console.log(`seed ${seed}: ${yearOf(w.day)} in ${((Date.now() - t0) / 1000).toFixed(1)}s; jobs ${m.jobs} clean ${m.jobsClean} failed ${m.jobsFailed} busted ${m.jobsBusted}; ai scores ${m.aiScores}; cutouts ${m.cutouts} jobs ${m.cutoutJobs} caught ${m.cutoutsCaught} flipped ${m.cutoutsFlipped}; turned ${m.turned}/${m.turnedBurned}; framed ${m.framed} rigged ${m.rigged}; evenings ${m.evenings}`);
}
const top = Object.entries(counts).sort((a, b) => b[1] - a[1]);
console.log(top.map(([k, v]) => `${k} ${v}`).join('\n'));
console.log(errors ? `ERRORS: ${errors}` : 'no errors');
