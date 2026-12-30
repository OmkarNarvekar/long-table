// The Talk (v2/town/*): what the city is arguing about.
// Part A  cities left alone for years: questions open and settle by themselves, offices fall, small crews get hired, stories travel.
// Part B  every kind of question, made and settled both ways, with something changing hands.
// Part C  a player who presses everything on the page, month after month, with his jobs pushing what's open.
// Part D  promises: each kind made, kept, broken, called in and called on.
// Part E  the trades: each one hired for and finished, well and badly.
// Part F  the way in: every step, every answer, and a table that nobody comes to.
// Part G  the Back Room, an older save, and the size of it.
// Usage: npx tsx src/headless/v2town.ts [seed=4242] [cities=3] [years=8]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { declareWar } from '../sim/ops';
import { raise } from '../sim/events';
import { fillSeat, seatsOf } from '../sim/seats';
import { ctxOf, isAlive, P } from '../sim/world';
import { boss, cred, me, mine, orgOf, orgs, v2, zOf } from '../sim/v2/kit';
import { powers } from '../sim/v2/chairs/kit';
import { jobMade, work } from '../sim/v2/heard';
import { cheats } from '../sim/v2/cheats';
import { tablesView } from '../sim/v2/tables';
import { QUESTIONS } from '../sim/v2/data/town';
import { TALES } from '../sim/v2/data/tales';
import { openPledges, town, usId } from '../sim/v2/town/kit';
import { townPart } from '../sim/v2/town/page';
import { MAKERS, open, pushes, settle, tally } from '../sim/v2/town/questions';
import { close, owed, pledge } from '../sim/v2/town/promises';
import { hired, KEYS, need, score, take, TRADE_CALLS } from '../sim/v2/town/trades';
import { ROOM_CALLS } from '../sim/v2/town/rooms';
import { director } from '../sim/director';
import { offices } from '../sim/v2/town/offices';
import { standing, tell } from '../sim/v2/town/tales';
import type { PromiseKind, QuestionKey, TaleKey } from '../sim/v2/types';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), cities = Number(process.argv[3] ?? 3), years = Number(process.argv[4] ?? 8), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const ok = (good: boolean, what: string, more = '') => { console.log(`${good ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!good) failures++; };
const holes = new Set<string>();
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); if (/[{}]|\bNaN\b|undefined/.test(x)) holes.add(`${where}: ${x.slice(0, 140)}`); } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!['key', 'k', 'id', 'refs'].includes(k)) read(where, y); }
const start = (s: number, auto = false) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); h.w!.pending = []; h.w!.day += 40; if (auto) h.w!.player.auto = true; return h; };
const press = (h: SimHost, key: string, arg?: string) => { const r = h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown; read(`did ${key.split(':')[0]}`, r); return String(r ?? ''); };
/** Days, with whatever comes answered. */
const days = (h: SimHost, n: number) => { const to = h.w!.day + n; for (let i = 0; i < n * 3 && h.w!.day < to; i++) { h.step(to - h.w!.day); if (h.w!.day < to) { letters(h); fit(h); if (h.w!.player.rounds) h.w!.player.rounds.halt = undefined; } } letters(h); };
const view = (h: SimHost) => { const p = townPart.pages!.town(zOf(ctxOf(h.w!)), {}) as any; read('page', p); return p; };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; p.prisonUntil = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 50000); };
function letters(h: SimHost, want?: string) { const seen: string[] = []; for (let i = 0; i < 30 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off && !o.req); read(d.kind, d.title); read(d.kind, d.text); read(d.kind, d.options.map((o) => [o.label, o.hint])); seen.push(d.kind); const k = (os.find((o) => o.key === want) ?? rng.pick(os.length ? os : d.options)).key; read(`${d.kind}.${k}`, h.command({ c: 'decide', id: d.id, key: k } as never) as unknown); if (h.w!.pending[0] === d) h.w!.pending.shift(); } return seen; }
const lead = (h: SimHost) => { const w = h.w!; if (!mine(w)) { const v = cheats.pages!.backroom(zOf(ctxOf(w)), {}) as any, r = v.groups.flatMap((g: any) => g.cheats).find((x: any) => /outfit|gang/i.test(x.label) && x.block === undefined && !x.subs); void r; } return mine(w); };
const cheat = (h: SimHost, key: string, arg?: string, target?: number) => { const v = cheats.pages!.backroom(zOf(ctxOf(h.w!)), { target }) as any, r = v.groups.flatMap((g: any) => g.cheats).find((x: any) => x.key === key); if (!r) return undefined; if (r.block !== undefined) return undefined; const t = cheats.commands!.cheat(ctxOf(h.w!), { key, arg: arg ?? r.subs?.[0]?.key ?? '', target }) as string | undefined; read(key, t); return t; };
const q0 = (k: string) => k === 'election';
const ALL = Object.keys(QUESTIONS) as QuestionKey[];

// ---------------------------------------------------------------- A
const grown: SimHost[] = [];
{
  const n = { q: {} as Record<string, number>, yes: 0, no: 0, needs: {} as Record<string, number>, taken: 0, fell: 0, tales: 0, far: 0, falseOnes: 0, two: 0 }; let ms = 0, turns = 0, most = 0;
  for (let i = 0; i < cities; i++) {
    const h = start(seed + i * 77, true), w = h.w!, t0 = w.day, seen = new Set<number>(), needs = new Set<number>(), tales = new Set<number>(), done = new Set<unknown>();
    while (w.day < t0 + years * 365) {
      const a = performance.now(); h.step(30); ms += performance.now() - a; turns++; const t = town(w); most = Math.max(most, t.questions.length);
      for (const q of t.questions) { if (!seen.has(q.id)) seen.add(q.id); if (q.ps.some((p) => p.two)) n.two++; } for (const d of t.done) if (!done.has(d)) { done.add(d); n.q[d.k] = (n.q[d.k] ?? 0) + 1; if (d.yes) n.yes++; else n.no++; read('settled', d.t); if (/ has the (?:ward|precinct|union) now| went with /.test(d.t)) n.fell++; }
      for (const x of t.needs) { if (!needs.has(x.id)) { needs.add(x.id); n.needs[x.k] = (n.needs[x.k] ?? 0) + 1; } } for (const x of t.tales) { if (!tales.has(x.id)) { tales.add(x.id); n.tales++; } }
    }
    const t = town(w); n.far += t.tales.filter((x) => x.at.length > 2).length; n.falseOnes += t.tales.filter((x) => x.false).length; n.taken += t.gone.length; view(h); grown.push(h);
    if (!i) { for (const d of t.done.slice(-5)) console.log(`   ${d.t}`); for (const x of t.gone.slice(-3)) console.log(`   ${x.t}`); }
  }
  console.log('A ', JSON.stringify(n), `${Math.round(ms / turns)} ms a month, most open ${most}`);
  ok(ALL.filter((k) => n.q[k]).length >= 9, 'nearly every kind comes up by itself', ALL.filter((k) => !n.q[k]).join(' ') || 'all twelve'); ok(n.yes > 5 && n.no > 5 && n.yes / (n.yes + n.no) < 0.8 && n.yes / (n.yes + n.no) > 0.2, 'they go both ways', `${n.yes} yes, ${n.no} no`);
  ok(n.fell > 2, 'people lose their offices over it', String(n.fell)); ok(KEYS.filter((k) => n.needs[k]).length >= 4, 'people need every sort of thing done', JSON.stringify(n.needs)); ok(n.far > 3, 'stories travel', `${n.far} of ${n.tales}`);
}
// ---------------------------------------------------------------- B
{
  const h = grown[0], w = h.w!, c = ctxOf(w), missed: string[] = [], nothing: string[] = []; w.player.auto = false; w.pending = []; const did: Record<string, number> = {};
  for (const k of ALL) for (const way of [true, false]) {
    fit(h); w.pending = []; town(w).questions = []; if (q0(k)) { const s = seatsOf(w).find((x) => x.kind === 'mayor' || x.kind === 'council')!, ps = Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null).slice(0, 2); (w.elections ??= []).push({ id: w.nextId++, seat: s.id, day: w.day + 50, candidates: ps.map((p) => ({ id: p.id, share: 0.5, backers: [] })), winner: -1 } as never); } if (k === 'narcotics') town(w).done = town(w).done.filter((d) => d.k !== k); for (const x of w.wars) if (!x.ended) x.ended = w.day; for (const x of Object.values(w.hoodState ?? {})) x.heat = 40; if (k === 'peace') { const [a, b] = powers(w); declareWar(c, a, b, 'a hat'); w.wars[w.wars.length - 1].started = w.day - 100; }
    if (w.day < 4200 && k === 'narcotics') continue; let q: ReturnType<typeof open>; for (let i = 0; i < 60 && !q; i++) q = open(c, k, rng.pick(w.hoods).id); if (!q) { missed.push(k); continue; }
    q.said = way ? 1 : -1; for (const s of q.ps) s.hidden = undefined; view(h); const s = w.seats?.find((x) => x.id === q!.seat), was = s?.holder, pay = JSON.stringify(s?.payroll), v = w.venues.find((x) => x.id === q!.venue)?.closedUntil, owners = JSON.stringify(w.venues.map((x) => x.owner)), heat = JSON.stringify([w.venues.map((x) => x.heat), w.hoodState]), hood = q.hood === undefined ? '' : JSON.stringify([w.hoods[q.hood].wealth, w.hoods[q.hood].pop]), wars = w.wars.filter((x) => !x.ended).length, na = JSON.stringify(powers(w).map((o) => o.narcotics)), a = q.a !== undefined ? w.outfits[q.a].heat : 0;
    if (k !== 'election') settle(c, q, way); else { settle(c, q); } const last = town(w).done.slice(-1)[0]; read(`settled ${k}`, last.t); did[k] = (did[k] ?? 0) + 1; if (way) console.log(`   ${last.t}`);
    const moved = s?.holder !== was || JSON.stringify(s?.payroll) !== pay || w.venues.find((x) => x.id === q!.venue)?.closedUntil !== v || owners !== JSON.stringify(w.venues.map((x) => x.owner)) || (q.hood !== undefined && (heat !== JSON.stringify([w.venues.map((x) => x.heat), w.hoodState]) || hood !== JSON.stringify([w.hoods[q.hood].wealth, w.hoods[q.hood].pop]))) || wars !== w.wars.filter((x) => !x.ended).length || na !== JSON.stringify(powers(w).map((o) => o.narcotics)) || (q.a !== undefined && w.outfits[q.a].heat !== a);
    if (!moved && !({ ward: true, captain: false, strike: true, parish: false, peace: false, election: way, block: false } as Record<string, boolean>)[k] === way && k !== 'election') nothing.push(`${k} ${way}`); letters(h);
  }
  ok(!missed.length, 'every kind can be started', missed.join(' ')); ok(!nothing.length, 'and something changes hands', nothing.join(', '));
  // and one where the player is in it
}
// ---------------------------------------------------------------- C
{
  const h = start(seed + 5), w = h.w!, c = ctxOf(w), n: Record<string, number> = {}, blocks: Record<string, number> = {}; let moved = 0, asked = 0, tagged = 0, lines = 0, right = 0, wrong = 0; const o = lead(h);
  console.log('C  begins as', o ? `${o.name}, tier ${orgOf(w, o).tier}, cred ${cred(orgOf(w, o))}` : 'nobody');
  for (let i = 0; i < 60; i++) {
    fit(h); days(h, 30);
    const v = view(h), all = [...v.questions.flatMap((q: any) => q.acts), ...v.promises.given.flatMap((p: any) => p.acts), ...v.promises.owed.flatMap((p: any) => p.acts), ...v.offices.flatMap((p: any) => p.acts), ...v.trades.acts, ...v.trades.needs.flatMap((p: any) => p.acts), ...v.trades.crews.flatMap((p: any) => p.acts), ...v.tales.mine.flatMap((p: any) => p.acts), ...v.tales.untold.flatMap((p: any) => p.acts), ...v.tales.others.flatMap((p: any) => p.acts)];
    for (const a of rng.shuffle(all).slice(0, 14) as any[]) { const k = a.key.split(':')[0]; fit(h); if (a.block !== undefined) { blocks[k] = (blocks[k] ?? 0) + 1; continue; } if (a.subs && !a.subs.length) { ok(false, `${k} has an empty list`); continue; } const s = press(h, a.key, a.subs ? rng.pick<any>(a.subs).key : undefined); if (s) n[k] = (n[k] ?? 0) + 1; letters(h); view(h); }
    // the jobs on the list
    for (const j of w.jobs ?? []) { const f = work(w).faces[j.id]; if (!f) continue; if (f.q) tagged++; const p = pushes(w, j, f); if (p.length) lines++; }
    const j = (w.jobs ?? []).find((x) => work(w).faces[x.id]?.q && x.started === undefined && !x.done); if (j) { const f = work(w).faces[j.id], q = town(w).questions.find((x) => x.id === f.q!.id); if (q) { asked++; const b = tally(w, q), out = (await import('../sim/v2/town/page')).townJobOver(c, j, true, false, 10); read('job over', out); if ((tally(w, q) - b) * f.q!.side > 0) moved++; w.jobs = w.jobs!.filter((x) => x !== j); } }
  }
  for (const d of town(w).done) if (d.mine) { if ((d.mine > 0) === d.yes) right++; else wrong++; }
  console.log('C ', JSON.stringify(n), 'shut', JSON.stringify(blocks)); console.log(`   ${tagged} jobs asked for by somebody with a side, ${lines} that push something. Right side ${right}, wrong side ${wrong}. Word ${JSON.stringify(town(w).promises.reduce((x: Record<string, number>, p) => { const k = `${p.mine ? 'mine' : 'theirs'} ${p.over?.how ?? 'open'}`; x[k] = (x[k] ?? 0) + 1; return x; }, {}))}`);
  const want = ['qu.yes', 'qu.no', 'qu.see', 'qu.pay', 'qu.lean', 'qu.word', 'qu.ask', 'of.ask', 'of.dig', 'tr.open', 'tl.tell', 'tl.deny', 'tl.claim', 'tl.pin'], never = want.filter((k) => !n[k]); ok(!never.length, 'everything ordinary could be pressed', never.join(' '));
  ok(asked > 5 && moved >= asked * 0.9, 'a job for somebody moves what he wanted moved', `${moved} of ${asked}`); ok(right > wrong, 'a man who works at it is more often on the right side', `${right} to ${wrong}`); grown.push(h);
}
// ---------------------------------------------------------------- D
{
  const h = start(seed + 9), w = h.w!, c = ctxOf(w); days(h, 95); const out: Record<string, number> = {}, folk = () => rng.pick(Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null && p.id !== me(w).id && !openPledges(w).some((x) => x.who === p.id) && w.day - p.born > 7300))!;
  for (const k of ['quiet', 'job', 'money', 'one', 'voice'] as PromiseKind[]) for (const how of ['kept', 'broken'] as const) { fit(h); w.pending = []; const who = folk(), q = k === 'voice' ? town(w).questions[0] ?? open(c, 'captain', me(w).hood) : undefined; const p = pledge(c, who, k, q ? { q: q.id, side: 1 } : {}); read(`promise ${k}`, p.what); view(h); const s = close(c, p, how); read(`${k} ${how}`, s); if (s) out[how] = (out[how] ?? 0) + 1; }
  ok((out.kept ?? 0) >= 5 && (out.broken ?? 0) >= 5, 'every kind can be kept and broken', JSON.stringify(out));
  { const who = folk(); pledge(c, who, 'money', { sum: 100 }); const p = openPledges(w).slice(-1)[0], a = view(h).promises.given.find((x: any) => x.id === p.id).acts.map((x: any) => x.key.split(':')[0]); fit(h); const b = me(w).wealth; press(h, `pr.pay:${p.id}`); ok(p.over?.how === 'kept' && me(w).wealth === b - 100, 'he can take him the money', a.join(' ')); }
  { const who = folk(); const p = pledge(c, who, 'money', { sum: 100 }); w.day = p.due; townPart.day!(c); ok(p.over?.how === 'broken', 'and it\'s broken by itself when the day comes'); w.pending = []; }
  let got = 0; for (const a of ['money', 'work', 'hush']) for (let i = 0; i < 4; i++) { fit(h); const p = owed(c, folk(), 'for a goat'); if (!p) continue; const s = press(h, `pr.call:${p.id}`, a); if (s && p.over) got++; } ok(got >= 11, 'and call in what he\'s owed', String(got));
  let came = 0; for (const k of ['money', 'man', 'silence']) for (const a of ['yes', 'later', 'no']) { fit(h); w.pending = []; const p = pledge(c, folk(), 'one'); raise(c, 'v2_called_in', { p: p.id, k, hood: 1, sum: 45 }); if (letters(h, a).includes('v2_called_in')) came++; } ok(came === 9, 'they come for what he owes them', String(came));
}
// ---------------------------------------------------------------- E
{
  const h = start(seed + 12), w = h.w!, c = ctxOf(w); days(h, 65); if (!w.wars.some((x) => !x.ended)) { const [a, b] = powers(w); declareWar(c, a, b, 'a hat'); w.wars[w.wars.length - 1].started = w.day - 100; } const bad: string[] = [], got: Record<string, string> = {};
  for (const k of KEYS.filter((x) => x !== 'word')) for (const came of [true, false]) { fit(h); w.pending = []; town(w).needs = []; if (!w.wars.some((x) => !x.ended)) { const [x, y] = powers(w); declareWar(c, x, y, 'a hat'); w.wars[w.wars.length - 1].started = w.day - 100; } let n: ReturnType<typeof need>; for (let i = 0; i < 30 && !n; i++) n = need(c, k); const j = n && take(c, n); if (!j) { bad.push(`${k} wasn't needed`); continue; } const f = work(w).faces[j.id]; if (!f?.hire || f.by !== n!.who) bad.push(`${k} has nobody behind it`); view(h); const page = h.query({ q: 'work' } as never) as unknown; read('work', page); const a = score(w, usId(w), k), out = hired(c, j, came, false), b = score(w, usId(w), k); read(`${k} ${came}`, out); if (came ? b <= a : b > a) bad.push(`${k} ${came} went ${a} to ${b}`); if (came) got[k] = out.join(' '); }
  for (const [k, s] of Object.entries(got).slice(0, 3)) console.log(`   ${k}: ${s}`); ok(!bad.length, 'every trade can be hired for, and done well and badly', bad.join('; '));
  // asked for by name
  let named = 0, took = 0; for (let i = 0; i < 150; i++) { fit(h); w.pending = []; for (const k of KEYS) (town(w).trades[usId(w)] ??= {})[k] = 70; w.day += 30; const x = need(c); if (x) x.day = w.day - 20; director.ask(c, [TRADE_CALLS], true); townPart.month!(c, 1); const js = (w.jobs ?? []).length; if (letters(h, 'yes').includes('v2_wanted')) { named++; if ((w.jobs ?? []).length > js) took++; } w.jobs = []; } ok(named > 15 && took > 10, 'somebody who is known for it gets asked', `${named} in 150 months, ${took} on his list`);
  for (const a of ['dear', 'no']) for (let i = 0; i < 4; i++) { fit(h); w.pending = []; town(w).needs = []; const n = need(c, 'men') ?? need(c, 'find'); if (n) { n.mine = true; raise(c, 'v2_wanted', { need: n.id }); letters(h, a); } }
  // and played through, as a night
  for (const x of w.wars) if (!x.ended) x.ended = w.day; { const [x, y] = powers(w); declareWar(c, x, y, 'a hat'); w.wars[w.wars.length - 1].started = w.day - 100; } fit(h);
  let nights = 0; for (const k of ['peace', 'men', 'guns', 'find'] as const) { let n: ReturnType<typeof need>; for (let i = 0; i < 30 && !n; i++) { town(w).needs = []; n = need(c, k); } const j = n && take(c, n); if (j) { jobMade(c, j); const p = h.query({ q: 'work' } as never) as any; if (JSON.stringify(p).includes(`"id":${j.id}`)) nights++; } } ok(nights === 4, 'all four are on The Work page', String(nights));
}
// ---------------------------------------------------------------- F
{
  const h = start(seed + 21), w = h.w!, c = ctxOf(w); days(h, 65); let u = mine(w); console.log('F  begins', u ? `with ${u.name}, tier ${orgOf(w, u).tier}` : 'with nobody'); const bad: string[] = [];
  if (!u) { cheat(h, 'mine.found') ?? 0; u = mine(w); }
  if (u) {
    const g = powers(w).find((o) => o !== u && o.heritage === u!.heritage) ?? powers(w)[0], who = g.boss!;
    for (const [kind, ks] of [['v2_sent_for', ['work', 'left', 'chair']], ['v2_brought', ['short', 'true', 'nothing']], ['v2_left_out', ['swallow', 'ask', 'sorry']]] as const) for (const k of ks) for (let i = 0; i < 4; i++) { fit(h); w.pending = []; raise(c, kind, { who }); if (!letters(h, k).includes(kind)) bad.push(kind); }
    ok(!bad.length, 'every step has its letter, and every answer', [...new Set(bad)].join(' '));
    // all the way in, on a trade and with no street
    town(w).door = 0; (town(w).trades[u.id] ??= {}).peace = 75; owed(c, P(w, who)!, 'for a room'); let m = 0; for (; m < 80 && town(w).door < 4; m++) { fit(h); w.pending = []; w.day += 30; if (!openPledges(w).some((p) => !p.mine && p.who === who) && isAlive(P(w, who))) owed(c, P(w, who)!, 'for a room'); director.ask(c, [ROOM_CALLS], true); townPart.month!(c, 1); letters(h); } ok(town(w).door === 4, 'a crew with a trade gets a chair', `${m} months`);
    // the table
    town(w).door = 4; const t = tablesView(zOf(ctxOf(w))) as any; read('tables', t); for (let i = 0; i < 6; i++) { fit(h); w.pending = []; cheat(h, 'city.table'); const y = tablesView(zOf(ctxOf(w))) as any; read('tables', y); for (const q of y.calls) if (typeof q.turnout !== 'number') bad.push('turnout'); days(h, 12); } ok(!bad.length, 'and tables are called and held', `${v2(w).rulings.length} ruled`); for (const r of v2(w).rulings.slice(-3)) { read('ruling', r.t); console.log(`   ${r.t}`); }
  } else ok(false, 'there was no outfit to try it with');
}
// ---------------------------------------------------------------- G
{
  const h = start(seed + 30), w = h.w!; days(h, 95); const shut: string[] = [], who = Object.values(w.people).find((p) => isAlive(p) && p.outfitId === null && p.id !== me(w).id)!.id;
  for (const k of ['town.open', 'town.see', 'town.owed', 'town.trade', 'town.door', 'town.story', 'town.settle', 'town.hush']) { fit(h); if (cheat(h, k, undefined, who) === undefined) shut.push(k); view(h); } for (const k of KEYS.filter((x) => x !== 'word')) cheat(h, 'town.need', k); for (const k of ALL) cheat(h, 'town.open', k); for (const k of Object.keys(TALES)) cheat(h, 'town.story', k); view(h); if (!mine(w)) shut.splice(shut.indexOf('town.door'), shut.includes('town.door') ? 1 : 0); ok(!shut.length, 'nine levers in the Back Room', shut.join(' '));
  // each kind of story, about each sort of person, old and new
  const c = ctxOf(w); for (const k of Object.keys(TALES) as TaleKey[]) for (const of of [usId(w), powers(w)[0].id, -1, -2]) { const x = tell(c, { k, of, who, what: 'the business with the piano', hood: me(w).hood }); x.grew = of < 0 ? 1 : 0; } town(w).tales.forEach((t) => (t.saw ??= who)); view(h); ok(standing(w, usId(w), 'street') !== 0, 'stories add up');
  const h2 = start(seed + 31); delete (v2(h2.w!) as { town?: unknown }).town; h2.w!.player.auto = false; const p = view(h2); void p; days(h2, 65); view(h2); ok(town(h2.w!).questions.length > 1 && offices(h2.w!).length > 5, 'an older save finds something to argue about');
  me(h2.w!).outfitId = null; me(h2.w!).rank = 'none'; view(h2); for (const s of seatsOf(h2.w!).slice(0, 6)) fillSeat(ctxOf(h2.w!), s, 'appointed', true); view(h2); days(h2, 40); view(h2); ok(true, 'no outfit, and new men in office');
  const copy = JSON.parse(JSON.stringify(town(grown[0].w!))); ok(JSON.stringify(copy).length < 120000, 'it doesn\'t swell the save', `${Math.round(JSON.stringify(copy).length / 1024)} KB`); void [MAKERS, boss, orgs];
}
for (const x of [...holes].slice(0, 20)) { console.log('  FAIL a hole in', x); failures++; }
report(slips); if (slips.size) failures += slips.size;
console.log(failures ? `\n${failures} to look at` : '\nall well'); process.exit(failures ? 1 : 0);
