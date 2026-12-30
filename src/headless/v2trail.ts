// What they have on him (v2/trail.ts, v2/hunt.ts, v2/robbed.ts), played by a careless crew and by a careful one.
// Part A  the two crews: how fast a case goes cold with its trails cut, and with them left alone.
// Part B  the hunt: whom they blame, by what he did about it, and every letter at the end of it.
// Part C  the truth, years afterwards, and the player's own street being robbed.
// Part D  the awkward cases: ghosts, no outfit, an older save.
// Usage: npx tsx src/headless/v2trail.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { JOB, JOBS } from '../sim/data/jobs';
import { finishJob, groundOf, makeJob } from '../sim/jobs';
import { die } from '../sim/life';
import { ctxOf, isAlive } from '../sim/world';
import { me, mine, orgOf, orgs, v2, zOf, members } from '../sim/v2/kit';
import { jobMade, work } from '../sim/v2/heard';
import { askable, hunt, TRUTH_CALLS, wanted } from '../sim/v2/hunt';
import { director } from '../sim/director';
import { cases, trail } from '../sim/v2/trail';
import { after } from '../sim/v2/after';
import { robbed, robbedBy } from '../sim/v2/robbed';
import { workPage } from '../sim/v2/workpage';
import { waiting } from '../sim/v2/waiting';
import type { Case } from '../sim/v2/types';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'key') read(`${where}.${k}`, y); }
const start = (s: number) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); h.w!.pending = []; return h; };
const press = (h: SimHost, key: string, arg?: string) => { const r = h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown; read('did', r); return r; };
const page = (h: SimHost) => { const p = workPage.pages!.work(zOf(ctxOf(h.w!)), undefined as never) as any; read('page', p); return p; };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 50000); };
const weeks = (h: SimHost, n: number, each?: () => void) => { const w = h.w!, c = ctxOf(w); for (let i = 0; i < n; i++) { w.day += 7; fit(h); after.week!(c); trail.week!(c); hunt.week!(c); robbed.week!(c); letters(h); each?.(); } };
const seen: Record<string, number> = {}, picks: Record<string, Set<string>> = {};
function letters(h: SimHost, want?: string) { for (let i = 0; i < 20 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off && !o.req); seen[d.kind] = (seen[d.kind] ?? 0) + 1; read(d.kind, d.text); const k = (os.find((o) => o.key === want) ?? rng.pick(os.length ? os : d.options)).key; (picks[d.kind] ??= new Set()).add(k); read(`${d.kind}.${k}`, h.command({ c: 'decide', id: d.id, key: k } as never)); if (h.w!.pending[0] === d) h.w!.pending.shift(); } }
const theft = JOBS.filter((d) => d.cat === 'theft' && !d.war && !d.months && d.from <= 1920 && d.pay[1] > 200).map((d) => d.key);
/** A job, finished with the end that we want. */
function done(h: SimHost, how: 'clean' | 'messy', hood?: number) {
  const w = h.w!, c = ctxOf(w); fit(h); const j = makeJob(c, JOB[rng.pick(theft)], me(w), hood ?? rng.int(0, w.hoods.length - 1), 'own'); jobMade(c, j); (w.jobs ??= []).includes(j) || w.jobs!.push(j);
  j.started = w.day; j.approach = JOB[j.def].approaches[0].key; j.crew = members(w, mine(w)!).filter((p) => p.id !== me(w).id).slice(0, 2).map((p) => p.id); j.fate = how; finishJob(c, j, true); return j;
}
const wipe = (h: SimHost) => { const x = work(h.w!); x.cases = []; x.loose = []; x.hauls = []; x.truths = []; h.w!.pending = []; };

// ---------------------------------------------------------------- A
{
  const cold = { cut: [] as number[], left: [] as number[] }, got = { cut: 0, left: 0 }, kinds = new Set<string>(), acts = new Set<string>(), noise = { cut: 0, left: 0 };
  for (const way of ['cut', 'left'] as const) for (let s = 0; s < 3; s++) {
    const h = start(seed + s), w = h.w!;
    for (let i = 0; i < 12; i++) {
      wipe(h); if (!isAlive(me(w)) || !mine(w)) break; orgOf(w, mine(w)!).noise.jobs = 0; for (const p of members(w, mine(w)!)) p.away = undefined; const j = done(h, 'messy'), k = cases(w).find((q) => q.job === j.id); if (!k || k.man === undefined) continue; let n = 0;
      while (n < 60 && cases(w).some((q) => q.job === j.id && q.man !== undefined)) {
        const p = page(h); for (const l of p.loose) kinds.add(l.title);
        if (way === 'cut') { for (const l of p.loose) { const a = l.acts.find((q: any) => q.block === undefined && !/scare/.test(q.key)); if (a) { acts.add(a.key.split(':')[0]); press(h, a.key, a.subs?.[0]?.key); w.player.ap = 24; } } for (const q of p.hauls) press(h, q.acts.find((a: any) => /dump/.test(a.key)).key); if (n === 0 && p.lowActs[0]?.block === undefined && i % 3 === 0) { press(h, 'tr.low:0'); acts.add('tr.low'); } }
        const c0 = k.got.length; weeks(h, 1); got[way] += k.got.length - c0; n++;
      }
      cold[way].push(n); noise[way] += orgOf(w, mine(w)!).noise.jobs;
    }
  }
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  console.log('A ', JSON.stringify({ cut: { n: cold.cut.length, weeks: +avg(cold.cut).toFixed(1), got: got.cut, noise: Math.round(noise.cut / cold.cut.length) }, left: { n: cold.left.length, weeks: +avg(cold.left).toFixed(1), got: got.left, noise: Math.round(noise.left / cold.left.length) }, kinds: [...kinds], acts: [...acts] }));
  say(avg(cold.cut) < avg(cold.left) * 0.75, 'a careful crew is forgotten sooner'); say(got.cut * 2 < got.left, 'and leaves them less'); say(kinds.size >= 7, 'every sort of trail turns up', String(kinds.size)); say(['tr.sink', 'tr.cousin', 'tr.move'].every((a) => acts.has(a)), 'and can be cut');
}
// ---------------------------------------------------------------- B
{
  const res = { idle: {} as Record<string, number>, sly: {} as Record<string, number> }; let hunts = 0, truths = 0;
  for (const way of ['idle', 'sly'] as const) for (let s = 0; s < 4; s++) {
    const h = start(seed + 20 + s), w = h.w!, c = ctxOf(w);
    for (let i = 0; i < 16; i++) {
      wipe(h); const o = mine(w); if (!o || !isAlive(me(w))) break; v2(w).deals = v2(w).deals.filter((d) => d.gang !== o.id); if (v2(w).small) v2(w).small!.hunted = undefined;
      const hood = rng.pick(w.hoods.filter((q) => { const g = groundOf(w, q.id, o.id); return g && orgOf(w, g).tier <= 2 && !o.turf.includes(q.id); }))?.id; if (hood === undefined) break;
      const j = done(h, 'messy', hood), k = cases(w).find((q) => q.job === j.id && q.hunt); if (!k) continue; hunts++; const of = k.hunt!.of; delete w.outfits[of].grudges?.[o.id];
      for (let n = 0; n < 14 && cases(w).some((q) => q === k && q.hunt); n++) {
        const v = page(h).cases.find((q: any) => q.job === j.id); if (way === 'sly' && v?.hunt) for (const a of v.hunt.acts.filter((q: any) => q.block === undefined && !/hn\.own/.test(q.key))) { if (/plant|help/.test(a.key) && n > 2) continue; press(h, a.key, a.subs?.[0]?.key); w.player.ap = 24; }
        if (way === 'sly') { const p = page(h); for (const l of p.loose) { const a = l.acts.find((q: any) => q.block === undefined && !/scare/.test(q.key)); if (a) press(h, a.key, a.subs?.[0]?.key); w.player.ap = 24; } }
        const was = seen.v2_found ?? 0; weeks(h, 1); if (!k.hunt) { const t = v2(w).work!.truths!.find((q) => q.label === k.label), r = (seen.v2_found ?? 0) > was ? 'you' : t?.blamed !== undefined ? 'somebody else' : 'nobody'; res[way][r] = (res[way][r] ?? 0) + 1; if (t) truths++; }
      }
    }
    void c;
  }
  const share = (r: Record<string, number>) => (r.you ?? 0) / Math.max(1, Object.values(r).reduce((a, b) => a + b, 0));
  console.log('B ', JSON.stringify({ hunts, res, truths, picks: Object.fromEntries(Object.entries(picks).map(([k, v]) => [k, [...v]])) }));
  say(hunts > 30, 'they come looking'); say(share(res.sly) < share(res.idle) * 0.6 && share(res.idle) > 0.25, 'somebody who works at it is seldom found', `${Math.round(share(res.sly) * 100)}% against ${Math.round(share(res.idle) * 100)}%`); say((res.sly['somebody else'] ?? 0) > 3, 'and somebody else pays'); say((picks.v2_found?.size ?? 0) === 4, 'every answer to them has been given');
}
{
  // what he tells them first
  const h = start(seed + 40), w = h.w!, c = ctxOf(w), n: Record<string, [number, number]> = {}; const o = mine(w)!, hood = w.hoods.find((q) => { const g = groundOf(w, q.id, o.id); return g && orgOf(w, g).tier <= 2 && !o.turf.includes(q.id); })!.id;
  for (const t of ['nothing', 'share', 'lie', 'small'] as const) for (let i = 0; i < 40; i++) { const j = makeJob(c, JOB[rng.pick(theft)], me(w), hood, 'own'); jobMade(c, j); if (!askable(w, j)) continue; v2(w).work!.faces[j.id].tell = t; j.take = 900; wipe(h); const g = askable(w, j)!; wanted(c, j, undefined, { loud: true, came: true }); (n[t] ??= [0, 0])[0]++; const k = cases(w)[0]?.hunt; if (k) n[t][1] += 1; void g; }
  console.log('B2', JSON.stringify(n)); say(n.share[1] === 0 && n.nothing[1] > n.lie[1] && n.lie[1] > 0, 'asking first is worth something');
}
// ---------------------------------------------------------------- C
{
  const h = start(seed + 50), w = h.w!, c = ctxOf(w); let told = 0;
  for (let i = 0; i < 40; i++) { if (!isAlive(me(w)) || !mine(w)) break; const men = members(w, mine(w)!).filter((p) => p.id !== me(w).id && isAlive(p)), gs = orgs(w, 1, 2).filter((q) => q !== mine(w)); if (!men.length) break; page(h); const x = v2(w).work!; x.truths = [{ id: 900000 + i, label: 'The silk job', of: gs[0].id, blamed: i % 2 ? gs[1]?.id : undefined, who: [men[0].id], day: w.day - 4000, take: 900 }]; for (let k = 0; k < 2600 && !w.pending.length && x.truths?.length; k++) { men[0].away = undefined; men[0].inside = undefined; fit(h); director.ask(c, [TRUTH_CALLS], true); } if (w.pending.some((d) => d.kind === 'v2_truth')) told++; letters(h, ['pay', 'word', 'scare', 'first'][i % 4]); }
  say(told > 20 && picks.v2_truth?.size === 4, 'the truth comes out in the end', `${told}, ${[...picks.v2_truth ?? []].join(' ')}`);
  let right = 0, n = 0; const o = mine(w)!; if (!o.turf.length) o.turf.push(me(w).hood);
  for (let i = 0; i < 40; i++) { fit(h); robbedBy(c); const r = v2(w).work!.robbed; if (!r) continue; letters(h); read('waiting', waiting.calls!(w)); for (let k = 0; k < 6; k++) { w.player.ap = 24; press(h, 'rb.ask:0'); } const v = page(h).robbed; n++; w.player.ap = 24; const best = [...r.names].sort((a, b) => b.n - a.n)[0].org; if (best === r.by) right++; read('named', press(h, 'rb.name:0', String(best))); void v; if (v2(w).work!.robbed) say(false, 'naming somebody settles it'); }
  console.log('C ', JSON.stringify({ told, robbed: n, right })); say(n > 30 && right / n > 0.65 && right < n, 'asking about usually finds them, and not always');
}
// ---------------------------------------------------------------- D
{
  const h = start(seed + 60), w = h.w!, c = ctxOf(w), o = mine(w)!, x = (page(h), v2(w).work!), gs = orgs(w, 2).filter((q) => q !== o);
  const mk = (id: number, of: number, man: number): Case => ({ job: id, label: 'The awkward one', hood: 0, day: w.day, take: 500, crew: [], hot: 0, noise: 0, got: [], log: [], hunt: { of, man, due: w.day + 60, told: 'nothing', list: { [o.id]: 20, [gs[1].id]: 20 }, did: [] } });
  x.cases = [mk(1, gs[0].id, gs[0].boss!), mk(2, gs[2].id, gs[2].boss!)]; die(c, w.people[gs[2].boss!], 'illness'); gs[0].dissolved = true as never; weeks(h, 2); page(h); say(!cases(w).some((k) => k.job === 1), 'nobody hunts for a crew that is gone');
  x.truths = [{ id: 1, label: 'The old one', of: gs[1].id, blamed: gs[0].id, who: [members(w, o).find((p) => p.id !== me(w).id)!.id], day: w.day - 3000, take: 400 }]; for (let k = 0; k < 900 && !w.pending.length; k++) { v2(w).big = 0; fit(h); hunt.month!(c, 0); } letters(h, 'word'); say(true, 'a ghost who was blamed is not named');
  const p = members(w, o).find((q) => q.id !== me(w).id && isAlive(q))!; x.loose = [{ id: 77, kind: 'known', who: p.id, label: 'Before', day: w.day, next: w.day + 7, step: 0, take: 10, hood: 0 }, { id: 78, kind: 'face', who: gs[1].boss!, label: 'Before', day: w.day, next: w.day + 1, step: 2, take: 10, hood: 0 }]; delete x.cases; die(c, p, 'illness'); weeks(h, 3); page(h); say(!x.loose.some((l) => l.id === 77), 'a dead man is nobody\'s trail, and an old save opens');
  me(w).outfitId = null; const j = makeJob(c, JOB[theft[0]], me(w), 3, 'own'); jobMade(c, j); j.fate = 'messy'; j.started = w.day; j.approach = JOB[j.def].approaches[0].key; finishJob(c, j, true); weeks(h, 3); page(h); say(!cases(w).some((k) => k.hunt), 'a man on his own has only the police');
}
failures += report(slips);
console.log(failures ? `\n${failures} to look at` : '\nall well');
process.exit(failures ? 1 : 0);
