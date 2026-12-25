// What a capo has against how the house is run (gripes.ts). Part A sets a family up by hand, gives a capo each complaint in turn,
// and tries every answer the boss has, on the Family page and by letter; then the player is the capo and takes his own to the boss.
// Part B checks the promise that matters: a boss who puts things right is left alone, and a loyal capo hardly feels any of it.
// Part C plays years and counts how often each complaint comes up. Usage: npx tsx src/headless/gripes.ts [seed=4242] [years=20]
import { SimHost } from '../sim/host';
import { ctxOf, isAlive, isInside, loyalty, remember } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews, enlist } from '../sim/family';
import { resolveDecision } from '../sim/events';
import { declareWar } from '../sim/ops';
import { crewsOf, due, fixesFor, GRIPES, gripeHooks, gripesMonthly, gripesOf, lostMan, rateOf } from '../sim/gripes';
import { gripeAct, gripesView } from '../sim/gripeletters';
import { strainOf } from '../sim/schism';
import { lint, report, type Slips } from './slips';
import type { GripeKey, Person } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 20);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
host.w!.player.auto = true;
for (let i = 0; i < 6; i++) host.step(60);
const base = JSON.stringify({ ...host.w!, idx: undefined });

/** A family of four crews in 1955. The player is its boss or one of its capos, and `k` is the capo with the complaint. */
function game(rank: 'capo' | 'boss', key: GripeKey, old = false) {
  const w = JSON.parse(base) as typeof host.w & object, c = ctxOf(w);
  w.player.auto = false; w.pending = []; w.wars = []; w.schisms = [];
  const jump = 35 * 365; w.day += jump;
  for (const p of Object.values(w.people)) p.born += jump;
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  const free = Object.values(w.people).filter((x) => isAlive(x) && x.sex === 'm' && x.outfitId === null && x.rank === 'none' && w.day - x.born > 22 * 365 && w.day - x.born < 50 * 365);
  while (members(w, o).length < 34 && free.length) enlist(c, o, free.pop()!);
  pl.wealth = 20000; pl.cheat = { immortal: true };
  if (!pl.traits.includes('made')) pl.traits.push('made');
  if (rank === 'boss') { const b = w.people[o.boss!]; if (b && b.id !== pl.id) b.rank = 'soldier'; o.boss = pl.id; pl.rank = 'boss'; pl.capo = undefined; }
  else { pl.rank = 'soldier'; fillSeat(c, o, 'capo', pl, true); }
  for (const x of members(w, o).filter((q) => q.id !== pl.id && q.id !== o.boss && q.rank !== 'capo' && !isInside(w, q)).slice(0, 3)) { x.traits.push('made'); fillSeat(c, o, 'capo', x, true); x.standing = 50; }
  assignCrews(c, o);
  const capos = members(w, o).filter((x) => x.rank === 'capo');
  const k = rank === 'capo' ? pl : capos.find((x) => x.id !== pl.id)!;
  k.born = w.day - 42 * 365;
  k.traits = k.traits.filter((t) => !['oldschool', 'devout', 'humble', 'generous', 'greedy'].includes(t)); k.ambition = { kind: 'rise', since: w.day };
  // three places each, so there is a cut to complain of, and one place the boss keeps
  w.venues.filter((v) => v.owner === o.id).forEach((v, i) => { v.manager = i % 5 === 4 ? o.boss : capos[i % capos.length].id; v.earned = 300; });
  o.cash = 60000; o.kickup = 0.3; o.narcotics = false;
  if (w.commission) w.commission.narcotics = 'tolerated';
  if (key === 'cut') { o.kickup = 0.45; k.traits.push('greedy'); }
  if (key === 'outgrown') for (const x of members(w, o).filter((q) => (q.rank === 'soldier' || q.rank === 'associate') && q.id !== pl.id).slice(0, 16)) x.capo = k.id;
  if (key === 'war') { const them = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id)!; declareWar(c, o, them, 'a parking space'); w.pending = []; const war = w.wars[w.wars.length - 1]; for (let i = 0; i < 3; i++) lostMan(war, { outfitId: o.id, capo: k.id, rank: 'soldier' } as Person); }
  if (key === 'drugs') { if (old) { k.traits.push('oldschool'); o.narcotics = true; const v = w.venues.find((x) => x.owner === o.id); if (v) v.racket = 'narcotics'; } else k.traits.push('greedy'); }
  if (key === 'inside') { o.cash = 5000; o.unpaid = w.day; const m = members(w, o).filter((q) => q.capo === k.id && q.id !== pl.id); if (m.length < 2) for (const x of members(w, o).filter((q) => q.rank === 'associate' && q.id !== pl.id).slice(0, 2)) { x.capo = k.id; m.push(x); } for (const x of m.slice(0, 2)) x.prisonUntil = w.day + 2000; }
  w.player.ap = 6;
  return { w, c, pl, o, k, key };
}
type G = ReturnType<typeof game>;
const others = 4;
const deserved = (g: G) => due(g.w, g.o, g.k, g.key, crewsOf(g.w, g.o), others);
const last = (g: G) => g.w.chronicle[g.w.chronicle.length - 1]?.text ?? '';
function read(g: G, kind: string) {
  const d = g.w.pending.find((x) => x.kind === kind);
  if (!d) { say(false, `${kind} ${g.key}: the letter came`); return undefined; }
  for (const s of [d.title, d.text, ...d.options.flatMap((q) => [q.label, q.hint ?? ''])]) if (s) lint(slips, `${kind}:${g.key}`, s);
  return d;
}

console.log('A. every complaint, every answer');
for (const [key, old] of [...GRIPES.map((g) => [g, false] as const), ['drugs', true] as const]) {
  const name = `${key}${old ? ' (old-school)' : ''}`;
  const g0 = game('boss', key, old);
  say(deserved(g0) >= 20, `${name}: the facts make it a complaint`, deserved(g0).toFixed(0));
  for (const f of fixesFor(g0.w, g0.o, g0.k, key)) {
    const g = game('boss', key, old), { w, c, o, k } = g;
    (k.gripes ??= {})[key] = 30;
    const row = gripesView(w)?.rows.find((r) => r.who.id === k.id && r.key === key);
    if (row) for (const s of [row.title, row.line, ...row.fixes.flatMap((q) => [q.label, q.hint])]) lint(slips, `page:${key}`, s);
    const before = deserved(g), had = strainOf(w, o, k).n;
    if (f.bar) { say(gripeAct(c, { who: k.id, key, fix: f.key }) === f.bar, `${name}: ${f.key} is refused, and says why`, f.bar); continue; }
    let out: string;
    if (f.key === 'no' || f.key === 'say') {   // by letter
      gripeHooks.raise!(c, 'gripe_ask', { who: k.id, key });
      const d = read(g, 'gripe_ask'); if (!d) continue;
      resolveDecision(c, d.id, f.key); out = last(g);
    } else out = gripeAct(c, { who: k.id, key, fix: f.key });
    lint(slips, `fix:${key}:${f.key}`, out);
    const now = k.gripes?.[key] ?? 0;
    if (f.key === 'no') say(now > 30 && strainOf(w, o, k).n >= had, `${name}: told no, and it is worse`);
    else say(now < 20 && (k.rank !== 'capo' || deserved(g) < before || now < 12), `${name}: ${f.key} puts it right`, `30 to ${now.toFixed(0)}, deserves ${before.toFixed(0)} then ${k.rank === 'capo' ? deserved(g).toFixed(0) : 'nothing'}`);
    if (f.key === 'rate') say(rateOf(o, k.id) < o.kickup && [...crewsOf(w, o).keys()].filter((id) => id !== k.id).every((id) => rateOf(o, id) === o.kickup), 'cut: only he pays the lighter rate');
  }
  for (const a of ['ask', 'talk', 'quiet']) {
    const g = game('capo', key, old); (g.k.gripes ??= {})[key] = 30;
    gripeHooks.raise!(g.c, 'gripe_mine', { key });
    const d = read(g, 'gripe_mine'); if (!d) continue;
    resolveDecision(g.c, d.id, a); lint(slips, `mine:${key}:${a}`, last(g));
  }
  // asked on the page, often enough to be told yes and no
  for (let i = 0; i < 12; i++) { const g = game('capo', key, old); g.w.day += i; g.c.rng.next(); for (let j = 0; j < i * 7; j++) g.c.rng.next(); (g.k.gripes ??= {})[key] = 30; const r = gripesView(g.w)!.rows[0]; lint(slips, `mine page:${key}`, r.line); lint(slips, `asked:${key}`, gripeAct(g.c, { who: g.k.id, key, fix: 'ask' })); }
}

console.log('B. a boss who keeps his capos in line');
{
  const run = (warm: number, fix: boolean) => {
    const g = game('boss', 'cut'), { w, c, o, k } = g;
    for (const r of [k]) remember(w, r.id, g.pl.id, { kind: warm > 0 ? 'bond' : 'slight', act: warm > 0 ? 'looked_after_family' : 'refused_demands', w: Math.abs(warm) });
    if (warm > 0) { remember(w, k.id, g.pl.id, { kind: 'debt', act: 'made_me', w: 40 }); remember(w, k.id, g.pl.id, { kind: 'esteem', act: 'listened', w: 40 }); }
    for (let m = 0; m < 18; m++) { w.day += 30; w.venues.forEach((v) => { if (v.owner === o.id) v.earned = 300; }); gripesMonthly(c); w.pending = []; if (fix && m === 6) o.kickup = 0.25; }
    return { n: k.gripes?.cut ?? 0, l: loyalty(w, k.id, g.pl.id), s: strainOf(w, o, k).n };
  };
  const cold = run(-25, false), warm = run(70, false), fixed = run(-25, true);
  say(cold.n >= 20, 'eighteen months of a heavy cut makes a sore capo', `level ${cold.n.toFixed(0)}, loyalty ${cold.l.toFixed(0)}`);
  say(warm.n < cold.n * 0.7, 'a loyal one feels it much less', `level ${warm.n.toFixed(0)}, loyalty ${warm.l.toFixed(0)}`);
  say(fixed.n < 10, 'and it goes when the cut comes down', `level ${fixed.n.toFixed(0)}`);
  say(warm.s < 35, 'a loyal capo with a heavy cut is not restless', `strain ${warm.s}`);
}

console.log(`C. ${years} years`);
{
  const h = new SimHost();
  h.command({ c: 'new', opts: { seed } as never });
  const w = h.w!; w.player.auto = true;
  const seen: Record<string, number> = {}; let capos = 0, look = 0;
  const end = w.day + Math.max(years, 1) * 365;
  while (w.day < end) {
    h.step(60);
    if (w.day < look) continue;
    look = w.day + 90;
    for (const o of Object.values(w.outfits)) if (!o.dissolved) for (const k of members(w, o)) if (k.rank === 'capo') { capos++; for (const g of gripesOf(k)) seen[g.key] = (seen[g.key] ?? 0) + 1; }
  }
  console.log(`  of ${capos} capos looked at: ${GRIPES.map((g) => `${g} ${(100 * (seen[g] ?? 0) / Math.max(1, capos)).toFixed(1)}%`).join(', ')}; ${w.metrics.gripesFixed ?? 0} put right, ${w.metrics.gripesRefused ?? 0} refused, ${w.metrics.schismsSplit ?? 0} walked out`);
  say((seen.cut ?? 0) + (seen.outgrown ?? 0) > 0 && (w.metrics.gripesFixed ?? 0) > 0, 'complaints come up, and other bosses see to them');
  say(Object.values(seen).reduce((a, b) => a + b, 0) < capos * 0.6, 'and most capos have none');
}
failures += report(slips);
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
