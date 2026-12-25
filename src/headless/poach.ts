// Whose work it was: crews of one outfit doing each other's jobs. Part A sets a family of several crews up by hand: another crew
// takes a job off the player's board, the player takes theirs, every letter is answered every way, and a capo who loses enough
// work is restless. Part B plays years and counts how often it happens in small and big outfits.
// Usage: npx tsx src/headless/poach.ts [seed=4242] [years=20]
import { SimHost } from '../sim/host';
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive, isInside } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews, enlist } from '../sim/family';
import { advanceDay } from '../sim/tick';
import { resolveDecision } from '../sim/events';
import { boardOf, jobsDaily, meantJob, offerJobsMonthly, planJob } from '../sim/jobs';
import { leadOf } from '../sim/crews';
import { eyeJob, otherCrews, pairOf, poachMonthly, soreAt, took, worstFor } from '../sim/poach';
import { restlessOf, strainOf } from '../sim/schism';
import { workView } from '../sim/view3';
import { lint, report, type Slips } from './slips';
import type { Person } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 20);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

/** A family with four crews, and the player a capo, a soldier in one of them, or the boss. */
function game(rank: 'soldier' | 'capo' | 'boss') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!;
  w.player.auto = true;
  for (let i = 0; i < 6; i++) host.step(60);
  w.player.auto = false; w.pending = []; w.poached = [];
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  const free = Object.values(w.people).filter((x) => isAlive(x) && x.sex === 'm' && x.outfitId === null && x.rank === 'none' && w.day - x.born > 22 * 365 && w.day - x.born < 50 * 365);
  while (members(w, o).length < 24 && free.length) enlist(c, o, free.pop()!);
  pl.wealth = 20000; pl.cheat = { immortal: true };
  if (!pl.traits.includes('made')) pl.traits.push('made');
  if (rank === 'boss') { const b = w.people[o.boss!]; if (b && b.id !== pl.id) b.rank = 'soldier'; o.boss = pl.id; pl.rank = 'boss'; pl.capo = undefined; }
  else { pl.rank = 'soldier'; if (rank === 'capo') fillSeat(c, o, 'capo', pl, true); }
  for (const x of members(w, o).filter((q) => q.id !== pl.id && q.id !== o.boss && q.rank !== 'capo' && !isInside(w, q)).slice(0, 3)) { x.traits.push('made'); fillSeat(c, o, 'capo', x, true); x.standing = 50; }
  assignCrews(c, o);
  w.player.ap = 6; w.pending = [];
  return { w, c, pl, o };
}
const taker = (g: ReturnType<typeof game>): Person => otherCrews(g.w, g.pl)[0];
/** Reads a letter, answers it, and reads the answer. */
function answer(g: ReturnType<typeof game>, kind: string, key: string): string {
  const d = g.w.pending.find((x) => x.kind === kind);
  if (!d) { say(false, `${kind}: the letter came`); return ''; }
  for (const s of [d.title, d.text, ...d.options.flatMap((q) => [q.label, q.hint ?? ''])]) if (s) lint(slips, kind, s);
  if (!d.options.some((q) => q.key === key)) { say(false, `${kind}: ${key} is offered`, d.options.map((q) => q.key).join(', ')); return ''; }
  resolveDecision(g.c, d.id, key);
  const out = g.w.chronicle[g.w.chronicle.length - 1]?.text ?? '';
  lint(slips, `${kind}:${key}`, out);
  return out;
}

console.log('A. by hand');
for (const rank of ['capo', 'soldier'] as const) for (const key of ['word', 'back', 'up', 'let']) {
  const g = game(rank), { w, c, pl } = g;
  w.jobs = [];
  for (let i = 0; i < 40 && !boardOf(w).some((j) => j.eye); i++) { w.jobs = []; offerJobsMonthly(c); }
  const j = boardOf(w).find((x) => x.eye);
  if (!j) { say(false, `${rank}: a job on the board has another crew after it`); continue; }
  const card = workView(w)!.board.find((x) => x.id === j.id);
  const k = w.people[j.eye!.by], lead = leadOf(pl)!;
  w.day = j.eye!.day - 1; jobsDaily(c);
  const before = boardOf(w).includes(j);
  w.day++; jobsDaily(c);
  if (key === 'word') { say(!!card?.eye, `${rank}: the card says who and when`, card?.eye?.until); say(before && !boardOf(w).includes(j) && soreAt(w, lead, k.id) > 0, `${rank}: they take it on the day, and not before`); }
  const s0 = soreAt(w, lead, k.id), out = answer(g, 'work_taken', key);
  say(out.length > 20, `${rank}, ${key}`, out);
  if (key === 'back') say(boardOf(w).some((x) => x.meant === k.id), `${rank}: his job is on the table`);
  if (key === 'let') say(soreAt(w, lead, k.id) === s0, `${rank}: letting it go leaves it where it was`);
}
{
  const g = game('capo'), { w, c, pl } = g;
  w.jobs = [];
  offerJobsMonthly(c);
  for (const j of boardOf(w)) j.eye = undefined;
  const k = taker(g);
  const j = meantJob(c, k)!;
  say(!!workView(w)!.board.find((x) => x.id === j.id)?.meant, 'a job put aside for another crew says so');
  const u = workView(w)!.board.find((x) => x.id === j.id)!;
  w.player.ap = 9;
  const t = planJob(c, j.id, u.usual?.approach ?? u.def, u.usual?.crew.map((x) => x.id) ?? [], 'even');
  lint(slips, 'plan', t);
  say(j.score !== undefined || soreAt(w, k.id, pl.id) > 0, 'doing it makes him sore', t);
}
for (const key of ['pay', 'sorry', 'brush']) {
  const g = game('capo'), { w, c, pl, o } = g, k = taker(g);
  for (let i = 0; i < 3; i++) { w.day += 20; took(c, o, pl, k, pl); }
  poachMonthly(c);
  const s0 = soreAt(w, k.id, pl.id), out = answer(g, 'work_mine', key), s1 = soreAt(w, k.id, pl.id);
  say(key === 'brush' ? s1 > s0 : s1 < s0, `he comes about it, ${key}`, out);
}
for (const key of ['line', 'from', 'taker', 'leave']) {
  const g = game('boss'), { w, c, o } = g, ks = members(w, o).filter((x) => x.rank === 'capo');
  for (let i = 0; i < 4; i++) { w.day += 20; took(c, o, ks[0], ks[1]); }
  poachMonthly(c);
  const out = answer(g, 'work_rule', key);
  say(out.length > 20, `the boss rules, ${key}`, out);
}
{
  const g = game('boss'), { w, c, o } = g, ks = members(w, o).filter((x) => x.rank === 'capo');
  const a = strainOf(w, o, ks[1]).n;
  for (let i = 0; i < 6; i++) { w.day += 20; took(c, o, ks[0], ks[1]); }
  const b = strainOf(w, o, ks[1]).n;
  say(b > a && !!worstFor(w, ks[1].id), 'a capo who keeps losing work has more against the house', `${a} to ${b}${restlessOf(w, o, ks[1]) ? `, ${restlessOf(w, o, ks[1])}` : ''}`);
  say(workView(w)!.whose.length > 0, 'the Work page lists it');
  // one crew, no quarrel
  for (const k of ks) k.rank = 'soldier';
  w.poached = []; poachMonthly(c);
  const pl = w.people[w.player.charId], j = boardOf(w)[0];
  if (j) { eyeJob(c, j, pl); say(!j.eye, 'nobody competes with the boss'); }
}

console.log(`B. ${years} years`);
{
  const w = newWorld({ seed }); w.player.auto = true;
  const c = ctxOf(w);
  const by: Record<string, { months: number; took: number; sore: number }> = {};
  let last = 0;
  for (const end = w.day + years * 365; w.day < end;) if (advanceDay(c)) {
    for (const o of Object.values(w.outfits)) {
      if (o.dissolved) continue;
      const n = members(w, o).filter((k) => k.rank === 'capo').length, key = n < 2 ? '0 to 1' : n < 4 ? '2 to 3' : n < 6 ? '4 to 5' : '6 and up';
      const b = (by[key] ??= { months: 0, took: 0, sore: 0 });
      b.months++;
      for (const x of w.poached ?? []) if (x.outfit === o.id) { b.took += x.days.filter((d) => d > last).length; if (worstFor(w, x.from) === x) b.sore++; }
    }
    last = w.day;
  }
  for (const [k, b] of Object.entries(by).sort()) console.log(`      ${k} capos: ${(b.took / b.months * 12).toFixed(1)} jobs taken a year, ${(b.sore / b.months).toFixed(2)} capos sore at any time (${b.months} months)`);
  say((w.metrics.poached ?? 0) > 0 && !by['0 to 1']?.took, 'crews take each other\'s work, and only where there are two of them', `${w.metrics.poached} taken, ${w.metrics.workRuled ?? 0} settled by the boss`);
  say((w.poached ?? []).every((x) => pairOf(w, x.taker, x.from) === x && x.taker !== x.from), 'one entry a pair');
}
failures += report(slips) ? 1 : 0;
console.log(failures ? `${failures} FAILED` : 'All good.');
process.exit(failures ? 1 : 0);
