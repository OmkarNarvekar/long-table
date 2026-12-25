// Men who get on behind other men's backs (schemers.ts). Part A sets a family up by hand and answers every letter every way, and
// looks at what the page gives away. Part B plays years on the autopilot and counts who rises.
// Usage: npx tsx src/headless/schemers.ts [seed=4242] [years=25]
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { raise, resolveDecision } from '../sim/events';
import { members } from '../sim/outfits';
import { enlist } from '../sim/family';
import { caughtOut, did, isSchemer, roseOn } from '../sim/schemers';
import { dossier } from '../sim/view';
import { memoryLine } from '../sim/text';
import { ensureIndex, isAlive, isInside } from '../sim/world';
import { lint, report, type Slips } from './slips';
import type { Person, Rank } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 25);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

function game(top = false) {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!, pl = w.people[w.player.charId], o = w.outfits[pl.outfitId ?? Number(Object.keys(w.outfits)[0])];
  const free = Object.values(w.people).filter((x) => isAlive(x) && x.sex === 'm' && x.outfitId === null && x.rank === 'none' && w.day - x.born > 22 * 365 && w.day - x.born < 50 * 365);
  if (pl.outfitId === null) enlist(c, o, pl);
  while (members(w, o).length < 14 && free.length) enlist(c, o, free.pop()!);
  pl.rank = 'soldier'; pl.standing = 35; w.player.auto = false; w.pending = [];
  if (top) { const b = w.people[o.boss!]; if (b && b.id !== pl.id) b.rank = 'soldier'; o.boss = pl.id; pl.rank = 'boss'; }
  const m = members(w, o).filter((x) => x.id !== pl.id && x.id !== o.boss && !isInside(w, x));
  for (const x of m) x.rank = 'soldier';
  const by = m[0], about = m.find((x) => x.houseId !== by.houseId && x.houseId !== pl.houseId && x.id !== by.id)!;
  by.traits = by.traits.filter((t) => t !== 'standup' && t !== 'fearless').concat(['twofaced', 'ambitious']);
  return { w, c, pl, o, by, about };
}

console.log('A. by hand');
const CASES: [string, string[], Record<string, number>[]][] = [
  ['sly_word', ['find', 'deny', 'let'], [{ blame: 0 }, { blame: 1 }]],
  ['sly_credit', ['room', 'price', 'let'], [{}]],
  ['sly_friend', ['believe', 'ask', 'face', 'let'], [{ so: 0 }, { so: 1 }]],
];
let exposed = 0;
const heard = new Set<string>();
for (const top of [false, true]) for (const [kind, keys, xs] of CASES) for (const x of xs) for (const key of keys) for (let n = 0; n < 3; n++) {
  if (top && kind !== 'sly_friend') continue;
  const g = game(top), { w, c, by, about } = g;
  for (let i = 0; i < n * 7; i++) c.rng.next();
  if (kind !== 'sly_friend') did(w, by, 'whisper', g.pl.id);
  raise(c, kind, { by: by.id, ...(kind === 'sly_friend' ? { about: about.id } : {}), ...x }, true);
  const d = w.pending.find((q) => q.kind === kind);
  if (!d) { say(false, `${kind} came`); continue; }
  for (const s of [d.title, d.text, ...d.options.flatMap((q) => [q.label, q.hint ?? ''])]) if (s) lint(slips, kind, s);
  if (kind === 'sly_word' && (d.title + d.text).includes(`${by.first} ${by.last}`)) say(false, 'the letter keeps the name back');
  const out = String(resolveDecision(c, d.id, key) ?? '');
  const last = w.chronicle[w.chronicle.length - 1]?.text ?? '';
  for (const s of [out, last]) if (s) { lint(slips, `${kind}:${key}`, s); heard.add(s.slice(0, 40)); }
  if (caughtOut(w, by)) exposed++;
}
say(heard.size >= 12, 'every answer has something to say', `${heard.size} endings`);
say(exposed > 0, 'a schemer can be found out');
{
  const g = game(), { w, c, by, about, o } = g;
  did(w, by, 'whisper', about.id); did(w, by, 'credit', about.id);
  const d0 = dossier(w, by.id)!;
  say(d0.intel >= 3 || !d0.traits.some((t) => t.key === 'twofaced'), 'his page does not say two-faced', `known ${d0.intel} of 3, ${d0.hiddenTraits} unknown`);
  (w.player.marks ??= {})[`face${by.id}`] = w.day;
  if (d0.intel === 2) say(dossier(w, by.id)!.traits.some((t) => t.key === 'twofaced'), 'unless somebody has told you');
  roseOn(c, o, by, 'capo');
  const e = w.chronicle[w.chronicle.length - 1]; lint(slips, 'rose', e.text); say(e.kind === 'sly', 'the street says how he got it', e.text);
  by.ploys![1].out = w.day;
  const d1 = dossier(w, by.id)!;
  say(d1.traits.some((t) => t.key === 'twofaced') || d1.intel < 2, 'once caught, it does');
  if (d1.intel >= 1) say(!!d1.sly?.length, 'and it says what he did', d1.sly?.map((x) => x.line).join(' '));
}

console.log(`B. ${years} years`);
const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
const w = host.w!, c = host.c!;
w.player.auto = true;
const by: Partial<Record<Rank, { n: number; sly: number; two: number; cow: number }>> = {};
const act = new Set(['flattered', 'heard_worse', 'stole_credit', 'whispered', 'blamed_him', 'set_at_odds', 'caught_lying']);
const acts = new Set<string>();
for (let y = 0; y < years; y++) {
  for (let i = 0; i < 365; i++) advanceDay(c);
  w.pending = [];
  for (const id of ensureIndex(w).alive) {
    const p: Person = w.people[id];
    if (p.outfitId === null || p.rank === 'none' || p.sex !== 'm') continue;
    const r = (by[p.rank] ??= { n: 0, sly: 0, two: 0, cow: 0 });
    r.n++; if (isSchemer(p)) r.sly++; if (p.traits.includes('twofaced')) r.two++; if (p.traits.includes('coward')) r.cow++;
  }
  for (const r of Object.values(w.rels)) for (const m of r.mems) if (act.has(m.act)) { acts.add(m.act); if (isAlive(w.people[r.a])) lint(slips, m.act, memoryLine(w, w.people[r.a], m, false)); }
}
for (const e of w.chronicle) if (e.kind === 'sly' || e.kind === 'succession') lint(slips, e.kind, e.text);
const pc = (n: number, d: number) => `${Math.round((100 * n) / Math.max(1, d))}%`;
for (const k of ['boss', 'underboss', 'consigliere', 'capo', 'soldier', 'associate'] as Rank[]) { const r = by[k]; if (r) console.log(`       ${k.padEnd(12)} schemers ${pc(r.sly, r.n)}, two-faced ${pc(r.two, r.n)}, cowards ${pc(r.cow, r.n)}`); }
const M = w.metrics;
say((M.ploys ?? 0) > years, 'men scheme', `${M.ploys} moves, ${M.ploysOut ?? 0} came out, ${M.ployCalls ?? 0} calls to the police, ${M.slyRises ?? 0} rose by it, ${M.harmless ?? 0} harmless men in the chair`);
const share = (k: Rank) => (by[k]?.sly ?? 0) / Math.max(1, by[k]?.n ?? 0);
const topN = (['capo', 'underboss', 'consigliere', 'boss'] as Rank[]).reduce((a, k) => ({ n: a.n + (by[k]?.n ?? 0), s: a.s + (by[k]?.sly ?? 0) }), { n: 0, s: 0 });
say(topN.s / Math.max(1, topN.n) > share('soldier'), 'there are more of them at the top than below', `${pc(topN.s, topN.n)} against ${pc(share('soldier') * 100, 100)}`);
say(acts.size >= 6, 'and men remember it', [...acts].join(', '));
if (report(slips)) failures++;
console.log(failures ? `${failures} FAILED` : 'all ok');
process.exit(failures ? 1 : 0);
