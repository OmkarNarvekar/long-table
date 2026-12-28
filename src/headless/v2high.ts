// The top of the ladder and the bottom of it (v2/high/*).
// Part A  sending men: chosen, or only told, and who gets asked about it afterwards, to the end of every ladder.
// Part B  a captain: each thing that he can be asked for, done, refused, promised and forgotten, and a crew that he keeps to himself.
// Part C  a boss: every line, each way of bringing a captain round, and a family that gets smaller.
// Part D  the fall: every way into it, every button in it, working for somebody, and each way out.
// Part E  years of all of it, answered at random, and an older save.
// Usage: npx tsx src/headless/v2high.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { raise } from '../sim/events';
import { ctxOf, isAlive, P } from '../sim/world';
import { cheats } from '../sim/v2/cheats';
import { capos } from '../sim/v2/chairs/captains';
import { powers } from '../sim/v2/chairs/kit';
import { chairs, chairsView } from '../sim/v2/chairs/page';
import { dayView } from '../sim/v2/day/page';
import { ASKS, SCENES } from '../sim/v2/data/high';
import { join, leave } from '../sim/v2/gangs';
import { jobAt } from '../sim/v2/heard';
import { wanted } from '../sim/v2/high/captain';
import { fallOf } from '../sim/v2/high/fall';
import { high, jobAgainst } from '../sim/v2/high/kit';
import { landed } from '../sim/v2/high/line';
import { ask, ladder } from '../sim/v2/high/stand';
import { boss, free, me, members, mine, orgOf, v2, zOf, type Outfit } from '../sim/v2/kit';
import { workView } from '../sim/v2/workpage';
import type { AskKind } from '../sim/v2/types';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const ok = (good: boolean, what: string, more = '') => { console.log(`${good ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!good) failures++; };
const holes = new Set<string>();
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); if (/[{}]|\bNaN\b|undefined/.test(x)) holes.add(`${where}: ${x.slice(0, 140)}`); } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!['key', 'k', 'id', 'refs'].includes(k)) read(where, y); }
const start = (s: number, auto = false) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); h.w!.pending = []; h.w!.day += 40; if (auto) h.w!.player.auto = true; return h; };
const press = (h: SimHost, key: string, arg?: string) => { const r = h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown; read(`did ${key.split(':')[0]}`, r); return String(r ?? ''); };
const days = (h: SimHost, n: number) => { const to = h.w!.day + n; for (let i = 0; i < n * 3 && h.w!.day < to; i++) { h.step(to - h.w!.day); if (h.w!.day < to) { letters(h); fit(h); if (h.w!.player.rounds) h.w!.player.rounds.halt = undefined; } } letters(h); };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; p.prisonUntil = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 50000); };
function letters(h: SimHost, want?: string) { const seen: string[] = []; for (let i = 0; i < 30 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off && !o.req); read(d.kind, d.title); read(d.kind, d.text); read(d.kind, d.options.map((o) => [o.label, o.hint])); seen.push(d.kind); const k = (os.find((o) => o.key === want) ?? rng.pick(os.length ? os : d.options)).key; read(`${d.kind}.${k}`, h.command({ c: 'decide', id: d.id, key: k } as never) as unknown); if (h.w!.pending[0] === d) h.w!.pending.shift(); } return seen; }
const cheat = (h: SimHost, key: string, arg?: string, target?: number) => { const v = cheats.pages!.backroom(zOf(ctxOf(h.w!)), { target }) as any, r = v.groups.flatMap((g: any) => g.cheats).find((x: any) => x.key === key); if (!r) return undefined; if (r.block !== undefined) return undefined; const t = cheats.commands!.cheat(ctxOf(h.w!), { key, arg: arg ?? r.subs?.[0]?.key ?? '', target }) as string | undefined; read(key, t); return t; };
const page = (h: SimHost) => { const z = () => zOf(ctxOf(h.w!)), a = chairsView(z()), b = workView(z()), d = dayView(z()); read('chairs', a.own); read('ladders', b.ladders); read('fall', d.fall); read('leads', Object.values(b.faces).map((f) => f!.acts)); return { own: a.own, work: b, fall: d.fall }; };
/** Put him in a real family: at the head of it, or as one of its captains. */
function seat(h: SimHost, rank: 'boss' | 'capo'): Outfit {
  const w = h.w!, p = me(w), c = ctxOf(w), o = powers(w).filter((x) => capos(w, x).length >= 2)[0], b = boss(w, o)!; if (p.outfitId !== null) leave(w, p); join(c, o, p, rank); p.standing = 70;
  if (rank === 'boss') { b.rank = 'capo'; o.boss = p.id; p.capo = undefined; } else { p.capo = undefined; for (const q of members(w, o).filter((x) => x.rank !== 'boss' && x.rank !== 'capo' && x.id !== p.id).slice(0, 9)) q.capo = p.id; }
  w.pending = []; fit(h); return o;
}
const clear = (h: SimHost) => { h.w!.pending = []; fit(h); };

// ---------------------------------------------------------------- A
{
  const h = start(seed), w = h.w!; const o = seat(h, 'boss'); let sent = 0, told = 0, over = 0, asked = 0; const said: string[] = [], c = ctxOf(w);
  for (let i = 0; i < 26; i++) {
    clear(h); const x = powers(w).find((q) => q !== mine(w))!; jobAgainst(c, x); const v = page(h), all = Object.values(v.work.faces).flatMap((f) => f!.acts).filter((a) => a.key.startsWith('up.') && a.block === undefined && a.subs?.length), a = all.find((q) => q.key.startsWith(i % 2 ? 'up.word' : 'up.send')); if (!a) { days(h, 5); continue; }
    const id = Number(a.key.split(':')[1]), r = press(h, a.key, a.subs![i % a.subs!.length].key), j = jobAt(w, id)!; if (i < 2) console.log('  ', r); if (j.started === undefined && !j.done) continue; if (i % 2) told++; else sent++;
    for (let k = 0; k < 40 && !j.done; k++) days(h, 2); if (j.done) { over++; const t = String(j.text ?? ''); read('over', t); if (said.length < 4) said.push(t.slice(-420)); } asked = Math.max(asked, high(w).ladders.length);
  }
  for (const s of said) console.log('   …', s); ok(sent > 4 && told > 4, 'he can choose the man, or only the messenger', `${sent} sent, ${told} told`); ok(over > 8, 'and it gets done', String(over)); console.log(`   ${asked} being asked at once at the most`);
  const ends: Record<string, number> = {}; const free2 = () => members(w, mine(w)!).filter((q) => free(w, q) && q.id !== me(w).id);
  for (let i = 0; i < 24; i++) { clear(h); high(w).ladders = []; const [a, b] = free2(); if (!b) break; const l = ladder(c, a, i % 3 ? b : undefined, 'the business with the hats', me(w).hood); const v = page(h).work.ladders[0]; for (const x of v.acts) if (i % 2 && x.block === undefined && rng.chance(0.3)) press(h, x.key); const logs = high(w).log.length; for (let k = 0; k < 14 && high(w).ladders.includes(l); k++) { ask(c, l); if (high(w).ladders.includes(l)) page(h); } letters(h); const how = /told them that it was you/.test(high(w).log.at(-1)?.t ?? '') && high(w).log.length > 0 ? 'named' : 'held'; high(w).log = []; void logs; ends[how] = (ends[how] ?? 0) + 1; for (const q of [a, b]) { if (!isAlive(q)) continue; q.inside = undefined; q.prisonUntil = undefined; q.away = undefined; } }
  ok((ends.named ?? 0) > 2 && (ends.held ?? 0) > 2, 'some of them say it and some don\'t', JSON.stringify(ends)); void o;
}
// ---------------------------------------------------------------- B
{
  const h = start(seed + 5), w = h.w!; days(h, 31); seat(h, 'capo'); const c = ctxOf(w), H = () => high(w); const got: string[] = [];
  for (const k of Object.keys(ASKS) as AskKind[]) for (const way of ['yes', 'slow', 'no', 'late']) {
    if (mine(w)?.boss === me(w).id || me(w).rank !== 'capo') seat(h, 'capo'); clear(h); for (const q of members(w, mine(w)!)) q.away = undefined; H().ask = undefined; if (cheat(h, 'high.ask', k) === undefined || !H().ask) { console.log('   not asked', k); continue; } const a = H().ask!, was = [H().kept, H().broke]; letters(h, way === 'late' ? 'yes' : way); page(h);
    if (way === 'yes') { const x = a.o !== undefined ? w.outfits[a.o] : undefined; if (k === 'hit') { const j = jobAt(w, a.job!)!; ok(!!j, 'the job that he had in mind is there'); landed(c, j, true, false).forEach((t) => read('landed', t)); } else if (k === 'still') { a.due = w.day; chairs.key; days(h, 1); } else if (k === 'hear') { for (let i = 0; i < 40 && page(h).own?.cap?.acts.find((q) => q.key.startsWith('as.tell'))?.block; i++) { fit(h); const r = press(h, `ch.ask:${a.m}`); if (i === 39) console.log('  ', r, page(h).own?.cap?.acts.map((q) => q.key + q.block).join()); } press(h, 'as.tell'); } else press(h, k === 'money' ? 'as.pay' : 'as.lend'); if (H().kept > was[0]) got.push(k); else console.log('   not kept', k, x?.name); }
    if (way === 'late' || way === 'slow') { a.due = w.day; if (k === 'still') wanted(c, { result: 'messy' } as never, true, true); fit(h); days(h, 2); }
    H().ask = undefined;
  }
  ok(got.length === 5, 'each thing that he\'s asked for can be done', got.join(' ')); console.log(`   kept ${H().kept}, not ${H().broke}`);
  seat(h, 'capo'); clear(h); for (let i = 0; i < 3; i++) { const a = page(h).own!.cap!.ownActs.find((x) => x.key.startsWith('qc.in')); if (a?.subs?.length) press(h, a.key, a.subs[0].key); } ok(H().own.length >= 2, 'a crew of his own', String(H().own.length)); page(h);
  for (const k of ['his', 'sorry', 'deny', 'deny', 'deny', 'deny']) { clear(h); if (!H().own.length) press(h, 'qc.in', String(members(w, mine(w)!).find((q) => q.capo === me(w).id && free(w, q))?.id)); raise(c, 'v2_second', { by: mine(w)!.boss! }); letters(h, k); page(h); }
}
// ---------------------------------------------------------------- C
{
  const h = start(seed + 9), w = h.w!; seat(h, 'boss'); days(h, 20); const lines = new Set<string>(); let brought = 0;
  for (let i = 0; i < 12; i++) { if (me(w).rank !== 'boss') seat(h, 'boss'); clear(h); const a = page(h).own?.line?.acts[0]; if (!a?.subs) continue; const s = a.subs.find((x) => !lines.has(x.key.split('.')[0])) ?? a.subs[i % a.subs.length]; press(h, a.key, s.key); lines.add(s.key.split('.')[0]); const caps = page(h).own?.line?.caps ?? []; for (const p of caps) for (const x of p.acts) if (x.block === undefined && rng.chance(0.4)) press(h, x.key); if (i === 1) for (const p of caps.slice(0, 5)) console.log(`   ${w.people[p.id].last}: ${p.word}, ${p.n}. ${p.wants ?? ''}`); const n = high(w).log.length; days(h, 62); brought += high(w).log.slice(n).filter((l) => /is on The Work/.test(l.t)).length; }
  ok(lines.size >= 5, 'every sort of line', [...lines].join(' ')); ok(high(w).log.some((l) => /is on The Work/.test(l.t)), 'captains who like it bring him work'); for (const l of high(w).log.slice(-4)) console.log('  ', l.t);
  if (me(w).rank !== 'boss') seat(h, 'boss'); clear(h); const x = powers(w).find((q) => q !== mine(w))!; high(w).line = { k: 'hold', o: x.id, since: w.day - 200, was: 999, hits: 3, took: 900 }; days(h, 35); ok(high(w).line?.k === 'grow' || high(w).line === undefined, 'it ends when there isn\'t much left of them');
}
// ---------------------------------------------------------------- D
{
  const ends: Record<string, number> = {}; let served = 0, starts2 = 0;
  for (const way of ['lost', 'broken', 'walked', 'door', 'inside']) for (const [i, out] of ['corner', 'chair', 'out'].entries()) {
    const h = start(seed + 20 + i), w = h.w!; const o = seat(h, i === 2 ? 'capo' : 'boss'); days(h, 3); clear(h); if (mine(w) !== o) continue; const c = ctxOf(w), p = me(w);
    const heir = members(w, o).find((q) => q.id !== p.id)!, drop = () => { if (o.boss === p.id) { o.boss = heir.id; heir.rank = 'boss'; heir.capo = undefined; } };
    if (way === 'lost') { drop(); leave(w, p); o.dissolved = w.day; for (const q of members(w, o)) leave(w, q); } else if (way === 'broken') { drop(); p.rank = 'soldier'; } else if (way === 'walked') press(h, 'fl.go'); else if (way === 'door') { const by = members(w, o).find((q) => q.id !== p.id)!; w.schemes.push({ id: w.nextId++, kind: 'murder', owner: by.id, target: p.id, accomplices: [], progress: 80, started: w.day, reason: 'the chair' }); raise(c, 'v2_door', { by: by.id, from: members(w, o).filter((q) => q !== by && q !== p)[0].id }); letters(h, 'go'); } else { p.prisonUntil = w.day + 30; p.inside = undefined; }
    if (way === 'inside') { drop(); leave(w, p); high(w).was!.inside = w.day; p.prisonUntil = undefined; }
    if (!fallOf(w)) { h.step(1); } if (!fallOf(w)) { ok(false, `falls: ${way}, ${out}`); continue; } starts2++; const f = fallOf(w)!; f.men = f.men.length ? f.men : members(w, o).map((q) => q.id); if (i === 0) { const d = w.pending.find((q) => q.kind === 'v2_fallen'); if (d) console.log(`   [${way}] ${d.title}: ${d.text.slice(0, 200).replace(/\n/g, ' ')}`); } letters(h, i === 0 ? undefined : i === 1 ? 'room' : 'far');
    for (let k = 0; k < 10 && fallOf(w); k++) { clear(h); const v = page(h).fall!; for (const a of v.acts) if (a.block === undefined && !/fl\.(corner|chair|out)/.test(a.key) && rng.chance(0.55)) press(h, a.key, a.subs ? a.subs[k % a.subs.length].key : undefined); letters(h); }
    const old = Object.values(w.people).filter((q) => free(w, q) && q.outfitId !== null && q.outfitId !== o.id && (q.rank === 'capo' || q.rank === 'boss') && q.id !== p.id)[0]; if (fallOf(w) && old) { const g = fallOf(w)!; if (g.serve === undefined) { if (p.outfitId !== null) leave(w, p); join(c, w.outfits[old.outfitId!], p); g.serve = old.id; } for (let n = 0; n < SCENES.length; n++) { raise(c, 'v2_serve', { n }); letters(h); served++; } for (const k of ['ask', 'run', 'pay', 'fight']) { if (!isAlive(me(w)) || !fallOf(w)) break; raise(c, 'v2_caught_up', { man: heir.id }); letters(h, k); fit(h); } }
    if (!fallOf(w)) { ends[out + ' early'] = (ends[out + ' early'] ?? 0) + 1; continue; } cheat(h, 'high.talk'); cheat(h, 'high.forget'); for (const q of fallOf(w)!.men.slice(0, 8)) { const m = P(w, q); if (m) { m.prisonUntil = undefined; m.inside = undefined; } } clear(h);
    for (let k = 0; k < 6 && fallOf(w) && isAlive(me(w)) && me(w).id === p.id; k++) { const a = page(h).fall!.acts.find((x) => x.key.startsWith(`fl.${out}`)); if (!a || a.block !== undefined) { if (!k) console.log(`   ${way}: can't ${out}: ${a?.block ?? 'no button'}`); break; } const r = press(h, a.key); if (i === 1 && k === 0) console.log(`   ${r.slice(0, 160)}`); fit(h); }
    const last = high(w).falls.at(-1); if (!fallOf(w) && last) ends[last.how] = (ends[last.how] ?? 0) + 1; letters(h); page(h);
  }
  console.log('D ', JSON.stringify(ends)); ok(starts2 === 15, 'every way into it', String(starts2)); ok((ends.corner ?? 0) > 0 && (ends.chair ?? 0) > 0 && (ends.out ?? 0) > 0, 'and each way out of it'); ok(served > 10, 'he works for somebody', String(served));
  const h = start(seed + 40), w = h.w!; seat(h, 'boss'); for (const k of ['in', 'money', 'tell', 'no']) { clear(h); const q = Object.values(w.people).find((x) => free(w, x) && x.outfitId === null && x.id !== me(w).id && x.role === 'dockworker')!; raise(ctxOf(w), 'v2_was_somebody', { who: q.id, of: 'The Bellini family' }); letters(h, k); }
}
// ---------------------------------------------------------------- E
{
  for (const rank of ['boss', 'capo'] as const) { const h = start(seed + 60), w = h.w!; seat(h, rank); let asked = 0, falls = 0, last = 0; for (let m = 0; m < 30; m++) { days(h, 30); fit(h); const v = page(h); if (high(w).ask && high(w).ask!.since !== last) { asked++; last = high(w).ask!.since; } for (const a of [...(v.own?.line?.acts ?? []), ...(v.own?.cap?.acts ?? []), ...(v.own?.cap?.ownActs ?? []), ...(v.fall?.acts ?? []), ...v.work.ladders.flatMap((l) => l.acts)]) if (a.block === undefined && !/fl\.(go|out)/.test(a.key) && rng.chance(0.25)) press(h, a.key, a.subs ? rng.pick(a.subs).key : undefined); falls = high(w).falls.length + (fallOf(w) ? 1 : 0); }
    console.log(`E  ${rank}: asked ${asked}, falls ${falls}, now ${me(w).rank} of ${mine(w)?.name ?? 'nothing'}`); if (rank === 'capo') ok(asked > 2, 'a captain is asked for things', String(asked)); else ok(falls <= 2, 'a boss isn\'t thrown out for nothing', String(falls)); }
  const h = start(seed + 61); delete (v2(h.w!) as { high?: unknown }).high; days(h, 65); page(h); ok(true, 'an older save'); const g = start(seed + 62, true); g.step(400); ok(!fallOf(g.w!) && !high(g.w!).ladders.length, 'the autopilot is left alone'); void orgOf;
}
for (const x of [...holes].slice(0, 20)) { console.log('  FAIL a hole in', x); failures++; }
report(slips); if (slips.size) failures += slips.size;
console.log(failures ? `\n${failures} to look at` : '\nall well'); process.exit(failures ? 1 : 0);
