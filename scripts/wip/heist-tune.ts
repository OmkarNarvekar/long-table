// pure engine, no world: how a night goes for a careful player, blind and cased, by crew size and level
import { PLANS, mirror } from '/home/user/long-table/src/sim/heist/plans';
import { WAYS } from '/home/user/long-table/src/sim/heist/ways';
import { openNight } from '/home/user/long-table/src/sim/heist/night';
import { play } from '/home/user/long-table/src/sim/heist/robot';
import '/home/user/long-table/src/sim/heist/trouble2';
import '/home/user/long-table/src/sim/heist/trouble3';
import { boxOf } from '/home/user/long-table/src/sim/heist/prep';
import { JOB } from '/home/user/long-table/src/sim/data/jobs';
import { seedRng, Rng } from '/home/user/long-table/src/sim/rng';
import type { Man, Score } from '/home/user/long-table/src/sim/heist/types';
const NAMES = ['Lou', 'Vince', 'Sal', 'Tommy', 'Ray', 'Gus'];
const KN = { who: 1, rounds: 1, alarm: 1, box: 1, doors: 1, beat: 1, goods: 1, back: 1 } as any;
export function mk(key: string, seed: number, nMen: number, lvl: number, cased: number) {
  const way = WAYS[key]; const r = new Rng(seedRng(seed));
  const raw = PLANS[way.t](); raw.fixes.push(...structuredClone(way.fixes ?? []));
  const goes = raw.fixes.filter((f) => f.goods && (way.want ? way.want.includes(f.id) : !f.extra)); const sum = goes.reduce((n, f) => n + f.goods!.each, 0) || 1;
  for (const f of raw.fixes) if (f.goods) f.goods.each = Math.max(1, Math.round((10000 * f.goods.each) / sum / f.goods.u));
  const place = way.t !== 'street' && r.chance(0.5) ? mirror(raw) : raw;
  const s: Score = { v: 1, seed, title: key, street: 'Water Street', maker: 'Colby', real: {}, place, known: cased ? { ...KN } : {}, have: { masks: 1, ...(boxOf(place, way) ? { drill: 1 } : {}), ...(cased ? { route: 1, car: 1, beat: 1 } : {}) }, wary: cased ? 18 : 0, legs: [], notes: [], worth: 10000 };
  const men: Man[] = Array.from({ length: nMen }, (_, i) => { const post = way.posts[i] ?? 'bags'; const role = { lead: 'talker', locks: 'mechanic', bags: 'muscle', watch: 'eyes', wheel: 'wheelman', mind: 'gun' }[post]; return { id: i + 1, n: i ? NAMES[i - 1] : 'You', ...(i ? {} : { you: 1 as const }), sex: 'm', post, lv: { [role]: lvl, ...(r.chance(0.4) ? { muscle: 1 } : {}) } as any, sk: Object.fromEntries(['nerve', 'cunning', 'acumen', 'presence', 'discretion'].map((k) => [k, (lvl >= 2 ? 8 : lvl === 1 ? 6 : 4) + r.int(-3, 3)])) as any, tr: r.chance(0.2) ? ['greedy'] : [], x: 0, y: 0, r: '', st: 'in', load: 0, v: 0, hurt: 0, calm: 66, did: {} } as Man; });
  return openNight(s, { way, year: 1950, seed: seedRng(seed + 1000), men, law: { mins: 7, men: 4, shoot: 0.35 }, car: { cap: cased ? 48 : 42, fast: 0 }, name: () => ({ n: '' }) });
}
const N = +(process.argv[2] ?? 40), only = process.argv[3], style = (process.argv[4] ?? 'careful') as any;
const pad = (s: any, n: number) => String(s).padStart(n);
const run = (key: string, cased: number, lvl: number, nm: number) => {
  let ticks = 0, stops = 0, t = 0, take = 0, zero = 0, foot = 0, caught = 0, dead = 0, law = 0, stuck = 0, hurt = 0, tail = 0; const ks: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    const e = mk(key, i * 7 + 3, nm, lvl, cased);
    let g = 0;
    while (!e.n.over && g++ < 6000) { if (e.n.stop) { stops++; ks[e.n.stop.k] = (ks[e.n.stop.k] ?? 0) + 1; } else ticks++; play(e, style); }
    if (!e.n.over) stuck++;
    t += e.n.t; const v = (e.n.men.some((m) => m.end === 'home') ? e.n.car.v : 0) + e.n.men.filter((m) => m.end === 'foot').reduce((q, m) => q + m.v, 0); take += v; if (!v) zero++; if (e.n.law.called !== undefined) law++; if (e.n.tail) tail++;
    for (const m of e.n.men) { if (m.hurt) hurt++; if (m.end === 'foot') foot++; else if (m.end === 'caught') caught++; else if (m.end === 'dead') dead++; }
  }
  return `${pad((take / N / 100).toFixed(0), 4)}% 0:${pad((100 * zero / N).toFixed(0), 3)} law ${pad((100 * law / N).toFixed(0), 3)} tail ${pad((100 * tail / N).toFixed(0), 3)} f${pad((foot / N).toFixed(1), 4)} c${pad((caught / N).toFixed(1), 4)} d${pad((dead / N).toFixed(2), 5)} h${pad((hurt / N).toFixed(1), 4)} tk${pad((ticks / N).toFixed(0), 4)} min${pad((t / N / 60).toFixed(0), 3)} st${pad((stops / N).toFixed(1), 5)}${stuck ? ` STUCK ${stuck}` : ''}` + (only ? '\n     ' + Object.entries(ks).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}:${(v / N).toFixed(1)}`).join(' ') : '');
};
if (process.argv[1].endsWith("heist-tune.ts")) for (const key of Object.keys(WAYS)) {
  if (only && !key.startsWith(only)) continue;
  const crew = JOB[key.split('.')[0]].crew; const nm = 1 + Math.round((crew[0] + crew[1]) / 2);
  console.log(`${key.padEnd(19)} n${nm} ordinary: blind ${run(key, 0, 0, nm)}\n${' '.repeat(23)} ordinary: cased ${run(key, 1, 0, nm)}\n${' '.repeat(23)} good men: cased ${run(key, 1, 2, nm)}`);
}
