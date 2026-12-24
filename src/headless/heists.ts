// The big scores, played from the first look to the last dollar.
// Part A  the drawings: every way in has a building, and every room, door, post and trouble it names is there.
// Part B  every way in, on a real world, taken on, cased, planned, gone in on, driven home and counted, by a careless player and
//         by one that never puts the phone down; saved and loaded in the middle; and looking changes nothing.
// Part C  every trouble that can stop the clock: every option, lucky and unlucky, reads properly and leaves the night able to go on.
// Part D  the letters: before, on the night, and in the weeks after.
// Part E  what a night is worth, and how it ends, over many of them.
// Usage: npx tsx src/headless/heists.ts [seed=4242] [nights=3] [one job or way, such as loft or bank.noon]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { newWorld } from '../sim/gen';
import { ctxOf, ensureIndex, isAlive, isInside, type Ctx } from '../sim/world';
import { dayOf, liveIn } from '../sim/calendar';
import { advanceDay } from '../sim/tick';
import { JOB, JOBS } from '../sim/data/jobs';
import { crewCandidates, makeJob } from '../sim/jobs';
import { resolveDecision } from '../sim/events';
import { wire } from '../sim/wire';
import { cmdScore, nightOf, scoreScreen, stageOf } from '../sim/heist';
import { WAYS } from '../sim/heist/ways';
import { PLANS } from '../sim/heist/plans';
import { T, cardOf, choose } from '../sim/heist/trouble';
import '../sim/heist/trouble2';
import '../sim/heist/trouble3';
import { answer, finishNight, play, type Style } from '../sim/heist/robot';
import { LEGS, legsFor, lookers } from '../sim/heist/prep';
import { moment } from '../sim/heist/kerb';
import { manOf, openScore, placeOf, wayOf } from '../sim/heist/build';
import { openNight, tick, verbsFor } from '../sim/heist/night';
import type { Env } from '../sim/heist/env';
import type { Post } from '../sim/heist/types';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';
import type { Job, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), N = Number(process.argv[3] ?? 3), only = process.argv[4];
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();
const dash = (where: string, s: string) => { lint(slips, where, s); if (/[\u2013\u2014]/.test(s)) { failures++; console.log(`  FAIL a dash in [${where}] ${s.slice(0, 120)}`); } };
const save = (w: World): string => { const idx = (w as { idx?: unknown }).idx; (w as { idx?: unknown }).idx = undefined; const s = JSON.stringify(w); (w as { idx?: unknown }).idx = idx; return s; };

// ---------------------------------------------------------------- A. the drawings
console.log('A. the drawings');
{
  const bad: string[] = [], heists = JOBS.filter((j) => j.cat === 'heist');
  for (const d of heists) for (const a of d.approaches) if (!WAYS[`${d.key}.${a.key}`]) bad.push(`${d.key}.${a.key} has no building`);
  for (const [key, way] of Object.entries(WAYS)) {
    const p = PLANS[way.t]?.();
    if (!p) { bad.push(`${key}: no plan ${way.t}`); continue; }
    p.fixes.push(...structuredClone(way.fixes ?? []));
    const rooms = new Set(p.rooms.map((r) => r.id)), doors = new Set(p.doors.map((q) => q.id)), fixes = new Set(p.fixes.map((f) => f.id));
    if (!rooms.has(way.enter) || !rooms.has(way.car)) bad.push(`${key}: comes in by, or parks in, a room that is not there`);
    for (const f of way.folk) { if (!rooms.has(f.r)) bad.push(`${key}: ${f.k} in ${f.r}`); for (const [r] of f.round ?? []) if (!rooms.has(r)) bad.push(`${key}: round by ${r}`); for (const [r] of f.go ?? []) if (!rooms.has(r)) bad.push(`${key}: goes by ${r}`); if (f.has && !fixes.has(f.has)) bad.push(`${key}: carries ${f.has}`); }
    for (const id of Object.keys(way.set ?? {})) if (!doors.has(id) && !fixes.has(id)) bad.push(`${key}: sets ${id}`);
    for (const id of way.want ?? []) if (!fixes.has(id)) bad.push(`${key}: wants ${id}`);
    for (const id of way.trouble ?? []) if (!T[id]) bad.push(`${key}: trouble ${id}`);
    for (const d of p.doors) if (!rooms.has(d.a) || !rooms.has(d.b)) bad.push(`${key}: door ${d.id}`);
    for (const f of p.fixes) if (!rooms.has(f.r)) bad.push(`${key}: ${f.id} stands nowhere`);
    for (const r of p.rooms) if (r.x < 0 || r.y < 0 || r.x + r.w > 100.5 || r.y + r.h > p.h + 0.5) bad.push(`${key}: ${r.id} is off the paper`);
  }
  say(!bad.length, `all ${Object.keys(WAYS).length} ways in have a building, and everything they name is in it`, [...new Set(bad)].slice(0, 5).join('; '));
}

// ---------------------------------------------------------------- the worlds
const YEARS = [1953];
const bases: Record<number, string> = {};
if (process.env.BASE && existsSync(process.env.BASE)) bases[1953] = readFileSync(process.env.BASE, 'utf8'); else {
  const w = newWorld({ seed }), c = ctxOf(w);
  w.player.auto = true;
  for (const y of YEARS) { while (w.day < dayOf(y) + 90) advanceDay(c); w.pending = []; bases[y] = save(w); }
  if (process.env.BASE) writeFileSync(process.env.BASE, bases[1953]);
}
/** A made man with a crew, some money and an hour or two, in one of those years. */
function open(year: number, salt = 0): Ctx {
  const w = JSON.parse(bases[year]) as World;
  w.rng = seedRng(seed + salt * 101 + year);
  const c = ctxOf(w);
  const o = Object.values(w.outfits).filter((x) => !x.dissolved && x.kind === 'family').sort((a, b) => b.cash - a.cash)[salt % 3] ?? Object.values(w.outfits)[0];
  const age = (b: number) => (w.day - b) / 365.25;
  const men = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId === o.id && !isInside(w, p) && (p.rank === 'soldier' || p.rank === 'capo') && age(p.born) > 24 && age(p.born) < 52);
  const pl = men[(salt * 7) % men.length];
  w.player.charId = pl.id; w.player.houseId = pl.houseId; w.player.auto = false; w.player.ap = 12; pl.wealth = 4000; pl.health = 90;
  (w.player as { fog?: boolean }).fog = true;
  return c;
}
/** The job on his board, with whatever that way in needs. */
function put(c: Ctx, def: string, approach: string): Job {
  const { w } = c, pl = w.people[w.player.charId], a = JOB[def].approaches.find((x) => x.key === approach)!;
  const job = makeJob(c, JOB[def], pl, pl.hood, a.need === 'tip' ? 'tip' : 'capo', pl.capo);
  if (a.twist) job.twist = a.twist; else if (job.twist && JOB[def].approaches.some((x) => x.twist === job.twist)) job.twist = undefined;
  if (a.need === 'debt') w.favours.push({ ...(w.favours[0] ?? {}), id: 999001, creditor: pl.id, debtor: pl.capo ?? pl.id, creditorHouse: pl.houseId, status: 'open', size: 'favour', reason: 'a loan', day: w.day } as never);
  return job;
}
const eraFor = (def: string, a: { from?: number }) => YEARS.filter((y) => y >= JOB[def].from && liveIn(JOB[def].to, y) && (!a.from || y >= a.from));
/** Everything there is to read on the screens, looked over. */
function readScreen(where: string, v: unknown) {
  const walk = (x: unknown, k: string) => { if (typeof x === 'string') { if (/^(s|text|title|label|hint|what|blurb|line|gauge|doing|law|msg|night|waryWord|ground)$/.test(k)) dash(`${where}.${k}`, x); } else if (Array.isArray(x)) x.forEach((y) => walk(y, k)); else if (x && typeof x === 'object') for (const [q, y] of Object.entries(x)) { if (q === 'map' || q === 'ref' || q === 'lanes' || q === 'corners') continue; walk(y, q); } };
  walk(v, '');
}

// ---------------------------------------------------------------- B. every way in
console.log('B. every way in, from the first look to the last dollar');
const ends: Record<string, { n: number; take: number; worth: number; clean: number; messy: number; none: number; dead: number; caught: number; road: number; law: number }> = {};
{
  const bad: string[] = [], refused: string[] = [];
  let played = 0, letters = 0, legs = 0, changed = 0, roads = 0, counts = 0, resumed = 0;
  const kinds: Record<string, number> = {};
  for (const d of JOBS.filter((j) => j.cat === 'heist')) for (const a of d.approaches) {
    const key = `${d.key}.${a.key}`;
    if (only && !key.startsWith(only)) continue;
    for (const [i, year] of eraFor(d.key, a).entries()) for (const style of (process.argv[5] ? [process.argv[5]] : ['careful', 'random']) as ('careful' | 'random')[]) {
      const c = open(year, i * 3 + (style === 'random' ? 1 : 0)), { w } = c;
      const job = put(c, d.key, a.key), at = `${key} ${year} ${style}`;
      try {
        const mark = () => `${JSON.stringify(job)}|${w.rng.join()}|${w.nextId}|${w.pending.length}|${w.chronicle.length}|${w.people[w.player.charId].wealth}`;
        const peep = () => { const b = mark(); const v = scoreScreen(w, job, { map: true }); if (mark() !== b) { changed++; if (changed < 4) bad.push(`${at}: looking at the ${stageOf(job.score)} changed something`); } return v; };
        readScreen(`${key}/board`, peep());
        const r = cmdScore(c, job.id, { do: 'take', way: a.key })!;
        if (r.msg) { refused.push(`${at}: ${r.msg}`); continue; }
        if (job.approach !== a.key) refused.push(`${at}: went in by ${job.approach}`);
        // send men to look, every day while there are men and hours
        for (let g = 0; g < 160 && !job.done && !w.pending.some((q) => q.kind === 'score_tonight'); g++) {
          w.player.ap = 12;
          w.people[w.player.charId].wealth = Math.max(4000, w.people[w.player.charId].wealth);
          if (style !== 'random' && job.due! - w.day > 2) {
            const l = legsFor(w, job, job.score!, job.approach!).find((x) => !job.score!.legs.some((y) => y.k === x.k) && !(x.have ? job.score!.have[x.have] : x.gives.every((k) => job.score!.known[k])));
            const m = lookers(w, job)[job.score!.legs.length ? lookers(w, job).length - 1 : 0];
            if (l && m) { const v = cmdScore(c, job.id, { do: 'leg', k: l.k, by: m.id })!; if (!v.msg) legs++; else dash(`${key}/leg`, v.msg); }
          }
          readScreen(`${key}/file`, g % 5 ? undefined : peep());
          advanceDay(c);
          for (let q = 0; w.pending.length && q < 20 && w.pending[0].kind !== 'score_tonight'; q++) {
            const e = w.pending[0];
            if (/^score/.test(e.kind)) { letters++; kinds[e.kind] = (kinds[e.kind] ?? 0) + 1; dash(`letter:${e.kind}`, e.text); dash(`letter:${e.kind}/title`, e.title); }
            const o = e.options.find((x) => !x.off) ?? e.options[0];
            resolveDecision(c, e.id, o.key);
          }
          if (!isAlive(w.people[w.player.charId]) || w.people[w.player.charId].inside) break;
        }
        const t = w.pending.find((q) => q.kind === 'score_tonight');
        if (!t) { if (!job.done && isAlive(w.people[w.player.charId]) && !w.people[w.player.charId].inside) bad.push(`${at}: the night never came (due ${job.due}, day ${w.day})`); continue; }
        kinds.score_tonight = (kinds.score_tonight ?? 0) + 1;
        dash('letter:score_tonight', t.text); t.options.forEach((o) => { dash('letter:score_tonight/option', o.label); if (o.hint) dash('letter:score_tonight/hint', o.hint); });
        let v = peep();
        // men who were busy when it was taken on may be free by now, and a player would see that he is short
        if (style !== 'random' && v.file && v.file.plan.crew.length < v.file.crew[0]) { const more = v.file.cands.filter((x) => x.word === 'yes' && !v.file!.plan.crew.includes(x.id)).map((x) => x.id); cmdScore(c, job.id, { do: 'plan', plan: { ...v.file.plan, crew: [...v.file.plan.crew, ...more].slice(0, v.file.crew[1]) } }); v = peep(); }
        if (!v.file?.tonight) bad.push(`${at}: the file does not say it is tonight`);
        if (style !== 'random' && !v.file?.plan.crew.length && v.file!.cands.some((x) => x.word === 'yes') && v.file!.crew[1] > 0) bad.push(`${at}: nobody is coming, and men would`);
        const g = style === 'random' ? (resolveDecision(c, t.id, 'go'), scoreScreen(w, job, { map: true })) : cmdScore(c, job.id, { do: 'go' })!;
        if (g.msg) dash(`${key}/go`, g.msg);
        if (stageOf(job.score) !== 'night') { bad.push(`${at}: said go, and nobody went (${stageOf(job.score)} ${g.msg ?? ''})`); continue; }
        if (!w.pending.some((q) => q.kind === 'score_night')) bad.push(`${at}: the city's clock is not stopped`);
        // the night: by the button, by the robot through the same commands the screen sends, or with every man told what to do
        const e = () => nightOf(w, job)!;
        let k = 0, last = '';
        const dice = new Rng(seedRng(seed + played));
        while (stageOf(job.score) === 'night' && k++ < 5000) {
          const x = e();
          if (k === 40) { const b = JSON.parse(save(w)) as World; const c2 = ctxOf(b); const j2 = b.jobs!.find((q) => q.id === job.id)!; for (let z = 0; z < 25; z++) { if (stageOf(j2.score) !== 'night') break; const s2 = nightOf(b, j2)!; if (s2.n.stop) cmdScore(c2, j2.id, { do: 'choose', key: answer(s2) ?? '' }); else cmdScore(c2, j2.id, { do: 'tick', n: 1 }); } resumed++; }
          if (k % 25 === 0) readScreen(`${key}/night`, peep());
          if (x.n.stop) {
            const v2 = scoreScreen(w, job); if (!v2.night?.stop) { bad.push(`${at}: stopped on ${x.n.stop.k} with nothing to say`); break; }
            readScreen(`${key}/stop:${x.n.stop.k}`, v2.night.stop);
            const o = v2.night.stop.opts.filter((q) => !q.off); if (!o.length) { bad.push(`${at}: ${x.n.stop.k} has no way out of it`); break; }
            cmdScore(c, job.id, { do: 'choose', key: style === 'random' ? dice.pick(o).key : answer(x) ?? o[0].key });
          } else if (x.n.signal) { const m = moment(x); cmdScore(c, job.id, m && (m.p >= 0.7 || (m.p >= 0.45 && (x.n.folk.find((f) => f.has)?.x ?? 0) > 50)) ? { do: 'now' } : { do: 'tick', n: 1 }); }
          else if (dice.chance(style === 'random' ? 0.06 : 0.004)) {
            const m = dice.pick(x.n.men), on = dice.pick([...x.p.rooms.map((q) => q.id), ...x.p.fixes.map((q) => q.id), ...x.p.doors.map((q) => q.id), ...x.n.folk.map((q) => q.id), 'car']);
            const vs = verbsFor(x, m, on); vs.forEach((q) => { dash(`${key}/verb`, q.label); if (q.hint) dash(`${key}/verb`, q.hint[0].toUpperCase() + q.hint.slice(1)); });
            if (vs.length) cmdScore(c, job.id, { do: 'order', man: m.id, on, verb: dice.pick(vs).key }); else cmdScore(c, job.id, { do: 'tick', n: 2 });
          } else if (x.n.law.known && !x.n.out && (style === 'random' || (x.n.law.due ?? 0) - x.n.t < 110)) cmdScore(c, job.id, { do: 'out' });
          else if (style === 'random' && dice.chance(0.004)) cmdScore(c, job.id, { do: 'out' });
          else if (style === 'random' && dice.chance(0.01)) cmdScore(c, job.id, { do: 'hush' });
          else cmdScore(c, job.id, { do: 'tick', n: x.n.hush ? 1 : 3 });
          if (x.n.t > x.n.end + 7200 && !x.n.out) { cmdScore(c, job.id, { do: 'out' }); }
          last = `${x.n.t}s ${x.n.stop?.k ?? ''} ${x.n.men.map((m) => `${m.post}:${m.st}:${m.r}:${m.doing?.k ?? '-'}:${m.path?.length ?? 0}:${m.hurt}`).join(' ')}`;
        }
        if (stageOf(job.score) === 'night') { bad.push(`${at}: the night does not end: ${last}`); continue; }
        if (stageOf(job.score) === 'road') { roads++; readScreen(`${key}/road`, peep()); let q = 0; while (stageOf(job.score) === 'road' && q++ < 80) { const r2 = scoreScreen(w, job).road!; if (r2.stop) { readScreen(`${key}/road/stop`, r2.stop); cmdScore(c, job.id, { do: 'stand', key: dice.pick(r2.stop.opts.filter((z) => !z.off)).key }); } else { const o = r2.go.filter((z) => !z.shut); cmdScore(c, job.id, o.length && !dice.chance(0.1) ? { do: 'turn', to: dice.pick(o).at } : { do: 'wait' }); } } if (stageOf(job.score) === 'road') cmdScore(c, job.id, { do: 'lose' }); }
        if (stageOf(job.score) !== 'count') { bad.push(`${at}: ended at ${stageOf(job.score)}`); continue; }
        counts++;
        const cv = peep(); readScreen(`${key}/count`, cv);
        const tail = !!job.score!.road, sent = job.score!.night!.law.called !== undefined;
        if (cv.count!.can) cmdScore(c, job.id, { do: 'weigh', env: Object.fromEntries(cv.count!.rows.map((x, q) => [x.id, ((q + played) % 4) - 2])) as never, up: played % 2 ? 'short' : 'true' });
        const cash = w.people[w.player.charId].wealth;
        cmdScore(c, job.id, { do: 'count' });
        if (!job.done || !job.score?.end || !job.result) { bad.push(`${at}: counted, and not settled`); continue; }
        if (job.score.night || job.score.place || job.score.road) bad.push(`${at}: the building is still in the save`);
        if (w.pending.some((q) => q.kind === 'score_night' || q.kind === 'score_tonight')) bad.push(`${at}: the letter is still on the desk`);
        void cash;
        dash(`${key}/story`, job.text ?? ''); readScreen(`${key}/end`, peep());
        for (const m of job.score.end.men) dash(`${key}/man`, m.line);
        for (const q of w.chronicle.slice(-8)) if (q.kind === 'score') dash(`${key}/paper`, q.text);
        const x = (ends[key] ??= { n: 0, take: 0, worth: 0, clean: 0, messy: 0, none: 0, dead: 0, caught: 0, road: 0, law: 0 });
        x.n++; x.take += job.score.end.take; x.worth += job.score.end.worth; if (tail) x.road++; if (sent) x.law++;
        if (job.result === 'clean') x.clean++; else if (job.result === 'messy') x.messy++; else x.none++;
        x.dead += job.score.end.men.filter((m) => m.end === 'dead').length; x.caught += job.score.end.men.filter((m) => m.end === 'caught').length;
        // and what comes of it
        for (let z = 0; z < 45; z++) { advanceDay(c); for (let q = 0; w.pending.length && q < 20; q++) { const l = w.pending[0]; if (/^score/.test(l.kind)) { letters++; kinds[l.kind] = (kinds[l.kind] ?? 0) + 1; dash(`letter:${l.kind}`, l.text); dash(`letter:${l.kind}/title`, l.title); } const o = l.options.filter((z2) => !z2.off); resolveDecision(c, l.id, (o.length ? dice.pick(o) : l.options[0]).key); } }
        played++;
      } catch (err) { bad.push(`${at}: ${(err as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); }
    }
  }
  say(!bad.length, `${played} scores played out by commands, the way the screen does it`, `${legs} errands, ${roads} chases, ${counts} counts, ${resumed} picked up again after a save`);
  for (const b of bad.slice(0, 14)) console.log(`       ${b}`);
  say(!refused.length, 'and every one of them could be taken on', refused.slice(0, 4).join('; '));
  say(changed === 0, 'looking at a screen changes nothing', `${changed}`);
  console.log(`       letters: ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}

// ---------------------------------------------------------------- C. the trouble
console.log('C. everything that can stop the clock');
{
  const bad: string[] = [], never: string[] = [], c = open(1953, 5), { w } = c, pl = w.people[w.player.charId];
  const crew = crewCandidates(w, put(c, 'payroll', 'office')).slice(0, 3).map((x) => w.people[x.id]);
  let opts = 0, runs = 0;
  /** A night of this kind, some way into it. */
  const night = (key: string, salt: number): Env => {
    const [d, a] = key.split('.');
    const job: Job = { id: 5000 + salt, def: d, leader: pl.id, crew: crew.map((x) => x.id), outfit: pl.outfitId, hood: pl.hood, source: 'tip', offered: w.day, expires: w.day + 60, player: true, approach: a };
    const s = openScore(w, job); const way = wayOf(job, a), { place, worth } = placeOf(w, job, s, a);
    s.place = place; s.worth = worth;
    if (salt % 2) for (const l of LEGS) for (const k of l.gives) s.known[k] = 1;
    if (salt % 3 === 0) Object.assign(s.have, { masks: 1, drill: 1, meat: 1, radio: 1, uniforms: 1 });
    const people = [pl, ...crew];
    return openNight(s, { way, year: 1953, seed: seedRng(seed + salt * 31), men: people.map((x, i) => manOf(w, x, (way.posts[i] ?? 'bags') as Post, people)), law: { mins: 6, men: 4, shoot: 0.4 }, car: { cap: 50, fast: 0 }, name: () => ({ n: undefined as never }) });
  };
  const seen: Record<string, number> = {}, forced = new Map<Env, string>();
  const ways = Object.keys(WAYS), both: Record<string, Set<string>> = {};
  // whatever turns up by itself on a few nights of each kind, and then each trouble that belongs to a way in, put to it on purpose
  const plan: [string, string?][] = [...Array.from({ length: N * ways.length }, (_, i): [string] => [ways[i % ways.length]]), ...ways.flatMap((k) => (WAYS[k].trouble ?? []).filter((t) => !['chain', 'tug', 'ball_game', 'wrong_turn'].includes(t)).map((t): [string, string] => [k, t]))];
  for (const [salt, [key, wanted]] of plan.entries()) {
    if (only && !key.startsWith(only)) continue;
    let e: Env;
    try { e = night(key, salt); } catch (err) { bad.push(`${key}: ${(err as Error).stack?.split('\n').slice(0, 3).join(' | ')}`); continue; }
    const dice = new Rng(seedRng(salt + 77));
    if (wanted) { e.n.due = [{ k: wanted, at: e.way.signal ? 1e9 : dice.int(40, 160) }]; if (e.way.signal) forced.set(e, wanted); }
    for (let i = 0; i < (wanted ? 500 : 1600) && !e.n.over; i++) {
      if (wanted && forced.has(e) && !e.n.signal) { forced.delete(e); e.n.due.push({ k: wanted, at: e.n.t + 4 }); }
      if (!e.n.stop) { if (e.n.signal) { const m = moment(e); if (m && (m.p > 0.6 || dice.chance(0.02))) { play(e, 'bold'); if (!e.n.stop && e.n.signal) tick(e); continue; } } if (dice.chance(0.0008) && !e.n.signal) play(e); else tick(e); if (e.n.law.known && !e.n.out && !e.n.stop && dice.chance(0.02)) play(e); continue; }
      const st = e.n.stop, k = st.k; seen[k] = (seen[k] ?? 0) + 1;
      const card = cardOf(e);
      if (!card) { bad.push(`${key}: ${k} has no card`); break; }
      dash(`${k}/title`, card.title); dash(k, card.text);
      const live = card.opts.filter((o) => !o.off);
      if (!live.length) { bad.push(`${k}: no way out of it`); break; }
      if (new Set(card.opts.map((o) => o.key)).size !== card.opts.length) bad.push(`${k}: two answers with one key: ${card.opts.map((o) => o.key).join(',')}`);
      for (const o of card.opts) { dash(`${k}:${o.key}`, o.label); if (o.hint) dash(`${k}:${o.key}`, o.hint); if (o.off) dash(`${k}:${o.key}`, o.off); if (o.p !== undefined && !(o.p >= 0.04 && o.p <= 0.97)) bad.push(`${k}:${o.key} odds ${o.p}`); }
      // every answer, on copies of the night, lucky and not
      if ((seen[k] ?? 0) <= 3) for (const o of live) for (let z = 0; z < 4; z++) {
        const s2 = structuredClone(e.s); const e2: Env = { ...e, s: s2, n: s2.night!, p: s2.place!, rng: new Rng(seedRng(salt * 97 + z * 13 + i)) }; s2.night!.rng = e2.rng.s;
        const before = e2.n.log.length;
        try {
          if (!choose(e2, o.key)) { bad.push(`${k}:${o.key} did nothing`); break; }
          runs++; if (e2.n.word) (both[`${k}:${o.key}`] ??= new Set()).add(e2.n.word.ok === undefined ? 'said' : e2.n.word.ok ? 'good' : 'bad');
          for (const l of e2.n.log.slice(Math.min(before, e2.n.log.length))) dash(`${k}:${o.key}→`, l.s);
          if (!z) { finishNight(e2, 'careful', 2500); for (const l of e2.n.log) dash(`${k}:${o.key}…`, l.s); if (!e2.n.men.every((m) => m.end)) bad.push(`${k}:${o.key} leaves a man nowhere`); }
        } catch (err) { bad.push(`${k}:${o.key} ${(err as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); break; }
      }
      opts += live.length;
      choose(e, dice.chance(0.5) ? dice.pick(live).key : answer(e) ?? live[0].key);
    }
  }
  for (const k of Object.keys(T)) if (!seen[k]) never.push(k);
  // the few that want a year, a bought man or a scene the dice did not give: read out as they stand, and every answer tried
  const HOME: Record<string, string> = { seen: 'loft.watchman', jam: 'loft.watchman', reach: 'payroll.sidewalk', cars: 'bank.noon', storm: 'bank.noon', fare: 'gems.cab', chain: 'payroll.sidewalk' };
  if (!only) for (const [ix, k] of never.entries()) {
    const key = HOME[k] ?? ways.find((x) => WAYS[x].trouble?.includes(k)) ?? 'bank.noon';
    const e = night(key, 9000 + ix);
    for (let i = 0; i < 9 && !e.n.stop && !e.n.over; i++) tick(e);
    e.n.signal = undefined;
    const f = e.n.folk.find((x) => x.has) ?? e.n.folk.find((x) => x.from === undefined) ?? e.n.folk[0], m = e.n.men[0];
    if (m.st === 'car') m.st = 'in';
    e.n.stop = { k, f: f?.id, m: m.id, r: f?.r ?? m.r, on: f?.has ?? e.p.fixes.find((x) => x.goods)?.id };
    try {
      const card = cardOf(e)!;
      dash(`${k}/title`, card.title); dash(k, card.text);
      for (const o of card.opts) {
        dash(`${k}:${o.key}`, `${o.label} ${o.hint ?? ''}`);
        const s2 = structuredClone(e.s), e2: Env = { ...e, s: s2, n: s2.night!, p: s2.place!, rng: new Rng(seedRng(ix * 7 + 1)) };
        const before = e2.n.log.length;
        if (!o.off && choose(e2, o.key)) { runs++; finishNight(e2, 'careful', 2500); for (const l of e2.n.log.slice(Math.min(before, e2.n.log.length))) dash(`${k}:${o.key}→`, l.s); }
      }
    } catch (err) { bad.push(`${k} ${(err as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); }
  }
  say(!bad.length, `${Object.keys(seen).length} of ${Object.keys(T).length} kinds of trouble came up; ${opts} answers offered, ${runs} played to see what they do`, [...new Set(bad)].slice(0, 6).join('; '));
  say(only !== undefined || never.length <= 30, 'most of them turn up by themselves, and the rest read well when they are put on the table', `by hand: ${never.join(', ')}`);
  const oneSided = Object.entries(both).filter(([, s]) => s.has('good') !== s.has('bad')).length;
  console.log(`       answers that only ever went one way in the sample: ${oneSided}`);
}


// ---------------------------------------------------------------- E. what it is worth
console.log('E. what a night comes to');
{
  const all = Object.values(ends).reduce((a, x) => ({ n: a.n + x.n, take: a.take + x.take / Math.max(1, x.worth / x.n), clean: a.clean + x.clean, messy: a.messy + x.messy, none: a.none + x.none, dead: a.dead + x.dead, caught: a.caught + x.caught, road: a.road + x.road, law: a.law + x.law }), { n: 0, take: 0, clean: 0, messy: 0, none: 0, dead: 0, caught: 0, road: 0, law: 0 });
  for (const [k, x] of Object.entries(ends)) console.log(`       ${k.padEnd(20)} n ${String(x.n).padStart(2)}  took ${String(Math.round((100 * x.take) / Math.max(1, x.worth))).padStart(3)}%  clean ${x.clean} messy ${x.messy} nothing ${x.none}  dead ${x.dead} caught ${x.caught}  police ${x.law} chase ${x.road}`);
  console.log(`       all: ${all.n} nights, ${Math.round((100 * all.clean) / all.n)}% clean, ${Math.round((100 * all.messy) / all.n)}% messy, ${Math.round((100 * all.none) / all.n)}% for nothing; dead ${(all.dead / all.n).toFixed(2)} and caught ${(all.caught / all.n).toFixed(2)} a night`);
}
const bad = report(slips);
say(bad === 0, 'and nothing written in any of it has a slip in it', bad ? `${bad} kinds` : '');
console.log(failures ? `\n${failures} FAILED` : '\nall good');
process.exit(failures ? 1 : 0);
