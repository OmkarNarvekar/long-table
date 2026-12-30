// The view from the chair (v2/chairs/*).
// Part A  cities left alone for years: lines, understandings kept and broken, wars with third men in them, captains with deals.
// Part B  every kind of letter, dealt with in every way.
// Part C  a man who is told a lie acts on it; what is unknown stays unknown; what is found out is what he thinks.
// Part D  the player with an outfit: offers, being sent for, breaking his word, terms.
// Part E  the Back Room, an older save, and the awkward cases.
// Usage: npx tsx src/headless/v2chairs.ts [seed=4242] [cities=3] [years=8]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { declareWar } from '../sim/ops';
import { die } from '../sim/life';
import { ctxOf, isAlive, P } from '../sim/world';
import { boss, me, mine, orgOf, v2, zOf } from '../sim/v2/kit';
import { atPeace, between, city, headOf, livePacts, powers, seems, strength } from '../sim/v2/chairs/kit';
import { agree, comeIn, willing } from '../sim/v2/chairs/pacts';
import { captain, capos, strikeBorder } from '../sim/v2/chairs/captains';
import { quarter, reckon } from '../sim/v2/chairs/reckon';
import { chairs, hidden, sitters } from '../sim/v2/chairs/page';
import { ERRAND_CALLS } from '../sim/v2/chairs/errand';
import { director } from '../sim/director';
import { cheats } from '../sim/v2/cheats';
import type { Errand, ErrandKind } from '../sim/v2/types';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), cities = Number(process.argv[3] ?? 3), years = Number(process.argv[4] ?? 8), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); if (/[{}]|\bNaN\b/.test(x)) { console.log('  FAIL a hole in', where, x.slice(0, 120)); failures++; } } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'key' && k !== 'k') read(`${where}.${k}`, y); }
const start = (s: number, auto = false) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); h.w!.pending = []; h.w!.day += 40; if (auto) h.w!.player.auto = true; return h; };
const press = (h: SimHost, key: string, arg?: string) => { const r = h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown; read(`did ${key.split(':')[0]}`, r); return String(r ?? ''); };
const view = (h: SimHost, who?: number) => { const p = chairs.pages!.chairs(zOf(ctxOf(h.w!)), { who }) as any; read('page', p); return p; };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; p.prisonUntil = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 50000); };
function letters(h: SimHost, want?: string) { const seen: string[] = []; for (let i = 0; i < 20 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off && !o.req); read(d.kind, d.title); read(d.kind, d.text); seen.push(d.kind); const k = (os.find((o) => o.key === want) ?? rng.pick(os.length ? os : d.options)).key, r = h.command({ c: 'decide', id: d.id, key: k } as never) as any; read(`${d.kind} ${k}`, r?.text ?? r); h.w!.pending = h.w!.pending.filter((x) => x.id !== d.id); } return seen; }
/** Three bosses who aren't at war with each other. */
const three = (h: SimHost) => { const w = h.w!; for (const x of w.wars) if (!x.ended) x.ended = w.day; const m = mine(w); return rng.shuffle(powers(w).filter((o) => o !== m)).slice(0, 3); };

// ---------------------------------------------------------------- A
const grown: SimHost[] = [];
{
  const n = { wars: 0, joined: 0, lines: {} as Record<string, number>, pacts: {} as Record<string, number>, over: {} as Record<string, number>, secret: 0, borders: 0, slow: 0, caps: {} as Record<string, number>, sold: 0, helped: 0, peace: 0, told: 0, bosses: 0 };
  for (let i = 0; i < cities; i++) {
    const h = start(seed + i * 77, true), w = h.w!; const lines = new Set<string>(), pacts = new Map<number, any>(), borders = new Set<number>(), beside = new Set<number>(), t0 = w.day, logs = new Set<string>();
    while (w.day < t0 + years * 365) { h.step(30); const ct = city(w); for (const o of powers(w)) { const l = headOf(w, o)?.line; if (l) lines.add(`${o.id}|${l.k}|${l.o}`); } for (const p of ct.pacts) pacts.set(p.id, p); for (const b of ct.borders) borders.add(b.id); for (const b of ct.beside) beside.add(b.war); for (const l of ct.log) logs.add(l.t); }
    const ct = city(w); n.wars += w.wars.filter((x) => x.started > t0).length; n.joined += beside.size; for (const l of lines) { const k = l.split('|')[1]; n.lines[k] = (n.lines[k] ?? 0) + 1; } for (const p of pacts.values()) { n.pacts[p.k] = (n.pacts[p.k] ?? 0) + 1; if (p.over) n.over[p.over.how] = (n.over[p.over.how] ?? 0) + 1; if (p.secret) n.secret++; }
    n.borders += borders.size; for (const l of logs) { if (/selling to both/.test(l)) n.sold++; if (/changed the locks/.test(l)) n.helped++; if (/made the peace/.test(l)) n.peace++; if (/ten men|his cars/.test(l)) n.slow++; } n.bosses += powers(w).length;
    for (const x of Object.values(ct.caps)) n.caps[x.k] = (n.caps[x.k] ?? 0) + 1; read('log', ct.log); read('rows', Object.values(ct.heads).map((r) => r.rows)); for (const x of sitters(w)) view(h, x.p.id); grown.push(h);
  }
  console.log('A ', JSON.stringify(n));
  if (grown[0]) for (const l of city(grown[0].w!).log.slice(-6)) console.log(`   ${l.t}. ${l.why}`);
  say(n.joined > 0 && n.joined < n.wars, 'some wars have a third man in them, and most don\'t', `${n.joined} of ${n.wars}`); say(Object.keys(n.lines).length >= 7, 'bosses hold every sort of line', Object.keys(n.lines).join(' '));
  say(['leave', 'share', 'stand'].every((k) => n.pacts[k]), 'they come to understandings', JSON.stringify(n.pacts)); say(!!n.over.kept && !!n.over.broken, 'some kept and some broken', JSON.stringify(n.over)); say(n.borders > 0, 'captains have deals of their own', String(n.borders)); say(n.sold + n.helped + n.peace > 2, 'and others live on other people\'s wars', `${n.sold} sold, ${n.helped} helped themselves, ${n.peace} made a peace`); say(Object.keys(n.caps).length >= 5, 'captains want different things', JSON.stringify(n.caps));
}
// ---------------------------------------------------------------- B
{
  const h = start(seed + 5), w = h.w!, c = ctxOf(w); quarter(c); let n = 0; const missed: string[] = [], did: Record<string, number> = {};
  for (const k of ['offer', 'warn', 'last', 'call'] as ErrandKind[]) for (const how of ['give', 'read', 'sweet', 'sour', 'sell', 'late', 'lose', 'paid', 'dead']) for (let t = 0; t < 3; t++) {
    fit(h); w.pending = []; const [a, b, x] = three(h); if (!x) { missed.push('bosses'); continue; } city(w).errands = []; for (const p of livePacts(w)) p.over = { d: w.day, how: 'ended' }; city(w).borders = [];
    let about: number | undefined; if (k === 'warn') { const p = capos(w, b)[0] ?? boss(w, b)!, q = capos(w, x)[0] ?? boss(w, x)!; strikeBorder(w, p, q, p.hood); about = p.id; } if (k === 'call') declareWar(c, a, x, 'a hat'); w.pending = [];
    const e: Errand = { id: w.nextId++, k, from: a.boss!, to: b.boss!, fo: a.id, ao: b.id, day: w.day, due: w.day + 6, pay: 40, about, sold: [], pact: k === 'offer' || k === 'call' ? { k: k === 'call' || t ? 'stand' : 'leave', against: k === 'call' || t ? x.id : undefined } : undefined }; city(w).errands.push(e); const cap = capos(w, a)[0]; if (how === 'paid' && cap) e.lose = { who: cap.id, pay: 90 };
    const v = view(h), key = (z: string) => `er.${z}:${e.id}`; if (v.errands.length !== 1 || (v.errands[0].inside !== undefined)) missed.push(`${k} ${how} shows too much`);
    if (['read', 'sweet', 'sour', 'sell'].includes(how)) { press(h, key('read')); if (!view(h).errands[0].inside) missed.push(`${k} unread`); fit(h); }
    if (how === 'sweet' || how === 'sour') { press(h, key('change'), how); view(h); fit(h); } if (how === 'sell') { const s = view(h).errands[0].acts.find((q: any) => q.key === key('sell')); if (s?.subs?.length) { press(h, s.key, s.subs[0].key); did.sold = (did.sold ?? 0) + 1; } fit(h); }
    const p0 = livePacts(w).length, w0 = w.wars.length;
    if (how === 'late' || how === 'paid') { w.day += 9; chairs.day!(c); w.day -= 0; } else if (how === 'dead') { die(c, boss(w, a)!, 'illness'); chairs.day!(c); } else press(h, key(how === 'lose' ? 'lose' : 'give'));
    if (livePacts(w).length > p0) did[`${k} agreed`] = (did[`${k} agreed`] ?? 0) + 1; if (w.wars.length > w0) did[`${k} war`] = (did[`${k} war`] ?? 0) + 1; if (city(w).errands.length) missed.push(`${k} ${how} is still there`); letters(h); n++;
  }
  console.log('B ', n, JSON.stringify(did)); say(!missed.length, `${n} letters carried, read, changed, sold, late and lost`, [...new Set(missed)].slice(0, 5).join('; ')); say((did['offer agreed'] ?? 0) > 0 && (did['call war'] ?? 0) > 0 && (did['last war'] ?? 0) > 0, 'and what was in them happened');
  // and asked for in the ordinary way
  let asked = 0; for (let i = 0; i < 70; i++) { fit(h); w.day += 30; city(w).errands = []; w.pending = []; chairs.month!(c, 1); director.ask(c, [ERRAND_CALLS], true); if (i % 3 === 0) quarter(c); const ks = letters(h, 'take'); if (ks.includes('v2_carry')) asked++; letters(h); } say(asked > 6, 'big men ask him to carry things', `${asked} in 70 months`);
}
// ---------------------------------------------------------------- C
{
  const h = grown[0], w = h.w!, c = ctxOf(w); w.player.auto = false; w.pending = []; let moved = 0, tried = 0, leaks = 0; city(w).known = {}; city(w).seen = [];
  for (const o of powers(w).slice(0, 8)) { const v = view(h, o.boss); if (!v.chair || v.chair.id === me(w).id) continue; if (v.chair.rows.some((r: any) => r.text) || v.chair.pacts.some((p: any) => p.secret && !p.mine)) leaks++; }
  say(!leaks, 'what he hasn\'t found out isn\'t shown');
  for (const o of powers(w).filter((q) => q !== mine(w))) { const small = powers(w).filter((q) => q !== o && q !== mine(w)).sort((a, b) => strength(w, b) - strength(w, a))[0]; if (!small) continue; const r = headOf(w, o) ?? reckon(c, o), before = seems(w, o, small); r.told[small.id] = { x: 1.9, until: w.day + 400 }; const after = reckon(c, o); tried++; if (seems(w, o, small) > before * 1.5 && [after.rows.fears?.o, after.rows.rising?.o].includes(small.id)) moved++; }
  say(moved >= tried * 0.6, 'a man who is told that somebody is strong is afraid of them', `${moved} of ${tried}`);
  let found = 0, sold = 0, tales = 0; for (let i = 0; i < 160; i++) { fit(h); w.pending = []; const x = rng.pick(sitters(w)), v = view(h, x.p.id); for (const a of v.chair.acts) { if (a.block !== undefined || (a.key.startsWith('ch.ask') ? false : rng.chance(0.7))) continue; const s = press(h, a.key, a.subs ? rng.pick<any>(a.subs).key : undefined); if (s === 'Not possible.') { failures++; console.log('  FAIL', a.key); } if (a.key.startsWith('ch.sell')) sold++; if (a.key.startsWith('ch.tale')) tales++; fit(h); } if (view(h, x.p.id).chair?.rows.some((r: any) => r.text)) found++; letters(h); if (i % 40 === 0) quarter(c); }
  say(found > 60 && sold > 0 && tales > 4, 'he can find out, sell it and make things up', `${found} known, ${sold} sold, ${tales} told`);
}
// ---------------------------------------------------------------- D
{
  const h = start(seed + 9), w = h.w!, c = ctxOf(w); quarter(c); const u = powers(w)[1]; const was = u.boss!; const p = me(w); if (p.outfitId !== null && mine(w)) { const o = mine(w)!; if (o.boss === p.id) o.boss = undefined; } p.outfitId = u.id; p.rank = 'boss'; u.boss = p.id; w.people[was].rank = 'capo'; w.idx = undefined as never; u.cash = 90000; fit(h); const missed: string[] = [];
  const c2 = ctxOf(w), others = () => powers(w).filter((o) => o !== u && atPeace(w, u, o));
  let agreed = 0; for (let i = 0; i < 40; i++) { fit(h); w.pending = []; const o = rng.pick(others()); if (!o) break; const v = view(h, o.boss), a = v.chair.acts.find((q: any) => q.key.startsWith('ch.terms')); if (!a || a.block !== undefined || !a.subs?.length) continue; const n = livePacts(w).length; press(h, a.key, rng.pick<any>(a.subs).key); if (livePacts(w).length > n) agreed++; }
  say(agreed > 1, 'he can offer terms', String(agreed)); const v = view(h); say(v.mine.length > 0, 'and sees what he has agreed', String(v.mine.length)); const q = livePacts(w).find((x) => x.a === u.id || x.b === u.id); if (q) { press(h, `ch.break:${q.id}`); say(q.over?.how === 'broken' && city(w).broke[u.id].length > 0, 'he can break his word, and it is remembered'); const o = w.outfits[q.a === u.id ? q.b : q.a]; say(willing(w, o, u, { k: 'leave' }) < 0.6, 'and it costs him'); }
  for (const k of ['yes', 'quiet', 'no']) for (const t of [{ k: 'stand', against: others()[1]?.id }, { k: 'leave' }, { k: 'lend', sum: 500 }] as any[]) { fit(h); w.pending = []; const o = others()[0]; for (const x of livePacts(w)) x.over = { d: w.day, how: 'ended' }; const { raise } = await import('../sim/events'); raise(c2, 'v2_offer', { a: o.id, terms: JSON.stringify(t), why: 'He wanted to.' }); const n = livePacts(w).length; letters(h, k); if ((livePacts(w).length > n) !== (k !== 'no') && !(k === 'quiet' && t.k === 'lend')) missed.push(`${k} ${t.k}`); }
  for (const k of ['go', 'money', 'no']) { fit(h); w.pending = []; for (const x of w.wars) if (!x.ended) x.ended = w.day; const [s, e] = others(); agree(c2, s, u, { k: 'stand', against: e.id }, 'x y', { secret: true }); declareWar(c2, s, e, 'a dog'); w.pending = []; chairs.week!(c2); if (!w.pending.some((l) => l.kind === 'v2_stand')) missed.push(`${k}: not sent for`); const had = w.wars.length; letters(h, k); /* begun, whether or not a later letter stopped it the same day */ const at = w.wars.slice(had).some((x) => x.a === u.id || x.b === u.id); if (at !== (k === 'go')) missed.push(`${k}: war ${at}`); view(h); }
  say(!missed.length, 'offers, and being sent for, can be answered every way', missed.join('; '));
}
// ---------------------------------------------------------------- E
{
  const h = start(seed + 12), w = h.w!, c = ctxOf(w), shut: string[] = []; for (const k of ['chairs.all', 'chairs.pact', 'chairs.letter', 'chairs.war', 'chairs.think']) { fit(h); const v = cheats.pages!.backroom(zOf(c), {}) as any, r = v.groups.flatMap((g: any) => g.cheats).find((x: any) => x.key === k), s = r && r.block === undefined ? h.command({ c: 'cheat', cmd: { op: 'ext', key: k, arg: r.subs?.[0]?.key } } as never) as any : undefined; read(k, s?.msg); if (!s?.ok) shut.push(k); letters(h); }
  say(!shut.length, 'five levers in the Back Room', shut.join(' ')); chairs.week!(c); view(h);
  const h2 = start(seed + 13), w2 = h2.w!; v2(w2).city = undefined; view(h2); chairs.month!(ctxOf(w2), 1); view(h2); say(Object.keys(city(w2).heads).length > 2, 'an older save works it out for itself');
  me(w2).inside = undefined; const o = mine(w2); if (o) { me(w2).outfitId = null; me(w2).rank = 'none'; } view(h2); const c2 = ctxOf(w2); for (const x of powers(w2).slice(0, 2)) die(c2, boss(w2, x)!, 'illness'); chairs.month!(c2, 2); quarter(c2); view(h2); say(true, 'no outfit, and dead bosses');
  const size = JSON.stringify(city(grown[0].w!)).length; say(size < 160000, 'it doesn\'t swell the save', `${Math.round(size / 1024)} KB`); void [between, captain, comeIn, hidden, isAlive, P, orgOf];
}
report(slips); if (slips.size) failures += slips.size;
console.log(failures ? `\n${failures} to look at` : '\nall well'); process.exit(failures ? 1 : 0);
