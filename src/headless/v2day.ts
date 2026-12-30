// The day (v2/day/*), pressed every way there is.
// Part A  every place to work, in every era that has it: people in it, a job that exists, everything borrowed, and going up in it.
// Part B  everything that goes on, answered every way.
// Part C  robbing the place where you work, loudly and quietly, and every answer to who is blamed.
// Part D  a street that loves you and one that hates you, after the same jobs.
// Part E  every ambition to its end, and somebody finding out.
// Part F  years of it played by hand, then the awkward cases: no outfit, prison, a dead boss, an older save, and names.
// Usage: npx tsx src/headless/v2day.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { JOB } from '../sim/data/jobs';
import * as jobs from '../sim/jobs';
import { jobMade as heardMade } from '../sim/v2/heard';
import { finishJob, liveDef } from '../sim/jobs';
import { die } from '../sim/life';
import { makePerson } from '../sim/gen';
import { isTaken } from '../sim/data/realnames';
import { ctxOf, isAlive, P } from '../sim/world';
import { me, members, mine, orgOf, v2, yearOf, zOf } from '../sim/v2/kit';
import { after } from '../sim/v2/after';
import { trail, cases } from '../sim/v2/trail';
import { director } from '../sim/director';
import { work } from '../sim/v2/heard';
import { dayOf } from '../sim/v2/day/kit';
import { postPart, start as hired } from '../sim/v2/day/post';
import { begin, blockPart } from '../sim/v2/day/block';
import { AIM_CALLS, aimPart, choose } from '../sim/v2/day/aim';
import { dayPage } from '../sim/v2/day/page';
import { cheats } from '../sim/v2/cheats';
import { rate } from '../sim/v2/regard';
import { POSTS } from '../sim/v2/data/posts';
import { GOING, GOINGS } from '../sim/v2/data/block';
import { AIM_KEYS } from '../sim/v2/data/aims';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); if (/[{}]/.test(x)) { console.log('  FAIL a hole in', where, x.slice(0, 90)); failures++; } } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'key') read(`${where}.${k}`, y); }
const start = (s: number) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); h.w!.pending = []; return h; };
const press = (h: SimHost, key: string, arg?: string) => { const r = h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown; read(`did ${key.split(':')[0]}`, r); return String(r ?? ''); };
const page = (h: SimHost) => { const p = dayPage.pages!.day(zOf(ctxOf(h.w!)), undefined as never) as any; read('page', p); return p; };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; w.player.ap = 24; p.wealth = Math.max(p.wealth, 50000); };
const said = new Set<string>();
function letters(h: SimHost, want?: string) { for (let i = 0; i < 20 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off && !o.req); said.add(d.kind); read(d.kind, d.title); read(d.kind, d.text); const k = (os.find((o) => o.key === want) ?? rng.pick(os.length ? os : d.options)).key, r = h.command({ c: 'decide', id: d.id, key: k } as never) as any; read(`${d.kind} ${k}`, r?.text ?? r); if (h.w!.pending[0] === d) h.w!.pending.shift(); } }
const months = (h: SimHost, n: number) => { const c = ctxOf(h.w!); for (let i = 0; i < n; i++) { h.w!.day += 30; fit(h); for (const p of [postPart, blockPart, aimPart]) p.month?.(c, 1); for (const p of [blockPart, aimPart]) p.week!(c); letters(h); } };

// ---------------------------------------------------------------- A
{
  const bad: string[] = [], top = new Set<number>(), acts = new Set<string>(); let n = 0;
  for (const at of [1920, 1947, 1970, 2005]) {
    const h = start(seed + at), w = h.w!, c = ctxOf(w); w.day += Math.round((at - 1920) * 365.25) + 40; me(w).born = w.day - 30 * 365;
    for (const d of POSTS) {
      if ((d.from ?? 0) > at || (d.to ?? 9999) < at) continue;
      const name = rng.pick(d.names), x = hired(c, { key: d.key, name, hood: rng.int(0, w.hoods.length - 1) }); n++; fit(h);
      if (!isAlive(P(w, x.boss)) || x.mates.length !== 2 || new Set([x.boss, ...x.mates]).size !== 3) bad.push(`${d.key}: people`);
      if (!d.jobs.some((k) => JOB[k] && liveDef(w, JOB[k], mine(w)))) bad.push(`${d.key} ${at}: no job`);
      for (const k of d.jobs) if (!JOB[k]) bad.push(`${d.key}: ${k}`);
      x.inside = 70; x.trust = 90; x.stage = 1; page(h);
      for (const k of ['po.lend', 'po.drink', 'po.look', 'po.books', 'po.buy', 'po.buy']) { const a = page(h).post.acts.find((q: any) => q.key === `${k}:0`); if (a && a.block === undefined) { press(h, a.key, a.subs?.[0]?.key); acts.add(k); } w.player.ap = 24; }
      top.add(x.stage); x.stage = 3; x.up = w.day - 1500; dayOf(w).good[me(w).hood] = 60; postPart.month!(c, 1); letters(h); top.add(x.stage);
    }
  }
  say(!bad.length, `${n} jobs in the daytime`, bad.slice(0, 6).join('; ')); say(acts.size === 5, 'everything at work can be pressed', [...acts].join(' ')); say(top.has(3) && top.has(4), 'and a man can go all the way up');
}
// ---------------------------------------------------------------- B
{
  let n = 0; const missed: string[] = [], leads = { job: 0, small: 0 }, pals: string[] = [];
  const h = start(seed + 2), w = h.w!, c = ctxOf(w);
  for (const g of GOINGS) for (let i = 0; i < g.a.length; i++) for (let t = 0; t < 4; t++) {
    fit(h); const d = dayOf(w); d.goings = []; w.jobs = []; const f0 = work(w).finds.length; me(w).inside = undefined; if (!d.post || d.post.stage) hired(c, { key: 'pier', name: 'Pier Nine', hood: me(w).hood });
    let x = begin(c, g); for (let j = 0; !x && j < 3; j++) x = begin(c, g); if (!x) { missed.push(g.key); continue; }
    if (g.key === 'cake') { const y = page(h).goings[0]; if (t === 0 && i === 0) console.log(`   ${y.title}. ${y.text}`); }
    page(h); const m0 = mine(w) ? members(w, mine(w)!).length : 0, s = press(h, `go.${'abc'[i]}:${x.id}`); if (!s || s === 'Not possible.') missed.push(`${g.key} ${i} ${s}`); n++; letters(h);
    if (w.jobs!.length) leads.job++; if (work(w).finds.length > f0) leads.small++; if (mine(w) && members(w, mine(w)!).length > m0) pals.push(g.key);
  }
  for (const g of GOINGS) { const x = begin(c, g) ?? begin(c, g); if (x) { x.until = w.day; blockPart.week!(c); } } page(h); letters(h);
  say(!missed.length, `${n} answers to ${GOINGS.length} things`, [...new Set(missed)].slice(0, 8).join('; ')); say(leads.job > 5 && leads.small > 5, 'some of them are work', JSON.stringify(leads)); say(new Set(pals).size >= 3, 'and some of them are friends', [...new Set(pals)].join(' '));
  const chains = GOINGS.flatMap((g) => g.a.flatMap((a) => [a.ok, a.bad])).flatMap((o) => (o?.fx?.next ? [o.fx.next[0]] : [])); say(chains.every((k) => GOING[k]?.later), 'whoever comes back exists', chains.join(' '));
}
// ---------------------------------------------------------------- C
{
  const ends = new Set<string>(); let lost = 0, kept = 0, blamed = 0;
  for (const how of ['clean', 'messy', 'failed'] as const) for (const ans of ['let', 'lawyer', 'own']) for (const key of ['laundry', 'pier']) {
    const h = start(seed + 30 + ans.length), w = h.w!, c = ctxOf(w); fit(h); const x = hired(c, { key, name: key === 'pier' ? 'Pier Nine' : 'Oakes and Sister', hood: me(w).hood }); x.inside = 80; x.trust = 70;
    const a = page(h).post.acts.find((q: any) => q.key === 'po.inside:0'); press(h, a.key, a.subs[0].key); const j = w.jobs!.find((q) => q.id === x.robbed)!; if (!j) { say(false, 'the job is on the board', key); continue; }
    j.started = w.day; j.approach = JOB[j.def].approaches[0].key; j.crew = []; j.fate = how; finishJob(c, j, true); ends.add(`${how}:${dayOf(w).post ? 'kept' : 'lost'}`);
    if (w.pending.some((q) => q.kind === 'v2_blamed')) { blamed++; while (w.pending[0] && w.pending[0].kind !== 'v2_blamed') letters1(h); letters(h, ans); }
    if (how === 'messy') { if (!dayOf(w).post && dayOf(w).barred[key] > w.day) lost++; } else if (how === 'clean' && ans !== 'own' && dayOf(w).post) kept++;
  }
  function letters1(h: SimHost) { h.w!.pending.shift(); }
  say(lost === 6, 'done loudly, the trade is shut to you', `${lost} of 6`); say(kept === 4 && blamed === 6, 'done quietly, somebody else is blamed', `${kept} kept, ${blamed} blamed`); console.log('   ', [...ends].join(' '));
}
// ---------------------------------------------------------------- D
{
  const res = { loved: { faces: 0, weeks: 0, noise: 0 }, hated: { faces: 0, weeks: 0, noise: 0 } };
  for (const k of ['loved', 'hated'] as const) for (let s = 0; s < 4; s++) {
    const h = start(seed + 50 + s), w = h.w!, c = ctxOf(w);
    for (let i = 0; i < 8; i++) {
      const x = work(w); x.cases = []; x.loose = []; x.hauls = []; w.pending = []; fit(h); if (!mine(w)) break; dayOf(w).good[me(w).hood] = k === 'loved' ? 80 : -80; orgOf(w, mine(w)!).noise.jobs = 0;
      const z = zOf(c), j = (() => { const q = dayOf(w); void q; const { makeJob } = jobs; const y = makeJob(c, JOB.warehouse, me(w), me(w).hood, 'own'); heardMade(c, y); (w.jobs ??= []).includes(y) || w.jobs!.push(y); return y; })(); void z;
      j.started = w.day; j.approach = JOB[j.def].approaches[0].key; j.crew = []; j.fate = 'messy'; finishJob(c, j, true); dayOf(w).good[me(w).hood] = k === 'loved' ? 80 : -80;
      res[k].faces += work(w).loose.filter((l) => l.kind === 'face').length; let n = 0; for (; n < 40 && cases(w).some((q) => q.job === j.id && q.man !== undefined); n++) { w.day += 7; fit(h); after.week!(c); trail.week!(c); if (n % 4 === 3) { blockPart.month!(c, 1); dayOf(w).good[me(w).hood] = k === 'loved' ? 80 : -80; } letters(h); }
      res[k].weeks += n; res[k].noise += mine(w) ? orgOf(w, mine(w)!).noise.jobs : 0;
    }
  }
  console.log('D ', JSON.stringify(res)); say(res.loved.faces < res.hated.faces * 0.6, 'a street that likes you sees fewer faces'); say(res.loved.weeks < res.hated.weeks * 0.8, 'and forgets sooner');
  const h = start(seed + 60), w = h.w!, o = mine(w)!; o.cash = 1000; h.command({ c: 'ext', act: 'way', arg: { hood: me(w).hood, way: 'look' } } as never); months(h, 6); const a = dayOf(w).good[me(w).hood], ca = o.cash; h.command({ c: 'ext', act: 'way', arg: { hood: me(w).hood, way: 'bleed' } } as never); months(h, 8); const b = dayOf(w).good[me(w).hood];
  say(a > 10 && ca < 1000, 'looking after it costs, and is noticed', `${Math.round(a)}`); say(b < a - 25 && o.cash > ca, 'bleeding it pays, and is noticed', `${Math.round(b)}, ${Math.round(o.cash - ca)}`);
}
// ---------------------------------------------------------------- E
{
  const got: string[] = [], not: string[] = [];
  for (const k of AIM_KEYS) {
    const h = start(seed + 70), w = h.w!, c = ctxOf(w); fit(h); const p = me(w), foe = Object.values(w.outfits).find((o) => o.id !== mine(w)?.id && isAlive(P(w, o.boss)))!.boss!;
    const kid = (n: number) => { const q = makePerson(c, { age: n, sex: 'f', heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', father: p.id }); q.role = 'clerk'; return q; };
    const v = page(h).want.acts.find((a: any) => a.key === 'am.choose:0'), sub = v?.subs?.find((s: any) => s.key.split(':')[0] === k); if (sub) press(h, v.key, sub.key); else choose(w, k, k === 'ruin' ? foe : undefined); page(h);
    if (k === 'kin') { for (let i = 0; i < 2; i++) { fit(h); press(h, 'am.fare:0'); } }
    if (k === 'house') (w.player.spend ??= {} as never).home = ['address1', 'address2'] as never;
    if (k === 'wife') kid(17); if (k === 'judge') kid(31); if (k === 'ruin') die(c, P(w, dayOf(w).aim!.who)!, 'his heart');
    if (k === 'firm' || k === 'out') hired(c, { key: 'garage', name: 'the Corner Garage', hood: p.hood }).stage = 3;
    if (k === 'best') { work(w).craft = { [p.id]: { in: 90 } }; for (const o of Object.values(w.outfits).filter((q) => orgOf(w, q).tier <= 2)) rate(w, P(w, o.boss), 90, 'in', 'has seen it.'); }
    if (k === 'street') dayOf(w).good[p.hood] = 100; if (k === 'table') orgOf(w, mine(w)!).tier = 1;
    if (k === 'out') { p.outfitId = null; p.rank = 'none'; }
    for (let i = 0; i < 15 && dayOf(w).aim; i++) { if (k === 'out') work(w).cases = []; if (k === 'street') dayOf(w).good[p.hood] = 100; months(h, 1); }
    (dayOf(w).dones.includes(k) ? got : not).push(k); page(h);
  }
  say(!not.length, `${got.length} things to want, and all of them can be had`, not.join(' '));
  for (const k of AIM_KEYS) for (const ans of ['yes', 'lie', 'no', 'no']) { const h = start(seed + 80), w = h.w!, c = ctxOf(w), foe = Object.values(w.outfits).filter((o) => o.id !== mine(w)?.id && isAlive(P(w, o.boss))).map((o) => o.boss!); const a = choose(w, k, k === 'ruin' ? foe[0] : undefined); a.since = w.day - 100; a.told = true; if (k === 'firm') hired(c, { key: 'garage', name: 'the Corner Garage', hood: me(w).hood }); for (let i = 0; i < 200 && a.known === undefined; i++) { w.pending = []; director.ask(c, [AIM_CALLS], true); } if (a.known === undefined) { say(false, 'somebody finds out', k); break; } letters(h, ans); page(h); }
  say(said.has('v2_aim'), 'and somebody finds out');
}
// ---------------------------------------------------------------- the Back Room
{
  const h = start(seed + 85), c = ctxOf(h.w!), got: string[] = [], shut: string[] = []; const view = () => cheats.pages!.backroom(zOf(c), {}) as any; fit(h);
  const keys = ['day.job', 'day.trusted', 'day.up', 'day.going', 'day.love', 'work.lead', 'work.know', 'work.seen', 'work.craft', 'work.rated', 'work.rob', 'work.cold', 'work.sell', 'day.aim'];
  for (const k of keys) {
    if (k === 'work.cold') work(h.w!).loose.push({ id: 5, kind: 'face', who: me(h.w!).id, label: 'x y', day: 0, next: 9e9, step: 0, take: 1, hood: 0 }); if (k === 'work.sell') work(h.w!).hauls.push({ id: 6, job: 1, label: 'x y', what: 'x y', worth: 90, hot: 0, since: 0, hood: 0 });
    if (k === 'day.aim') choose(h.w!, 'kin'); if (k === 'work.rob' && !mine(h.w!)!.turf.length) mine(h.w!)!.turf.push(me(h.w!).hood);
    for (let i = 0; i < (k === 'day.aim' ? 3 : 1); i++) { const v = view(); read('backroom', v); const r = v.groups.flatMap((g: any) => g.cheats).find((x: any) => x.key === k); const s = r && r.block === undefined ? h.command({ c: 'cheat', cmd: { op: 'ext', key: k, arg: r.subs?.[0]?.key } } as never) as any : undefined; read(k, s?.msg); (s?.ok ? got : shut).push(k); letters(h); }
  }
  page(h); say(!shut.length, `${new Set(got).size} new levers in the Back Room`, shut.join(' ')); say(dayOf(h.w!).dones.includes('kin'), 'and they do what they say');
}
// ---------------------------------------------------------------- F
{
  const tally = { goings: 0, left: 0, weeks: 0, lead: 0 }; const h = start(seed + 90), w = h.w!; fit(h); let seenG = new Set<number>();
  press(h, 'po.take:0', '0');
  for (let i = 0; i < 1500 && w.day < 365 * 3 && isAlive(me(w)); i++) { fit(h); h.command({ c: 'step', days: 7 } as never); h.w!.v2!.small && (h.w!.v2!.small.night = undefined); tally.weeks++; const p = page(h); for (const g of p.goings) { if (!seenG.has(g.id)) { seenG.add(g.id); tally.goings++; } } letters(h); void p; }
  console.log('F ', JSON.stringify(tally), 'day', w.day, yearOf(w.day));
  const h2 = start(seed + 91), w2 = h2.w!, c2 = ctxOf(w2); const x = hired(c2, { key: 'hotel', name: 'the Harcourt', hood: me(w2).hood }); x.trust = 30; die(c2, P(w2, x.boss)!, 'his heart'); months(h2, 1); say(isAlive(P(w2, dayOf(w2).post!.boss)), 'a dead boss is replaced');
  me(w2).prisonUntil = w2.day + 900; me(w2).inside = undefined; const c3 = ctxOf(w2); for (let i = 0; i < 4; i++) { w2.day += 30; for (const p of [postPart, blockPart, aimPart]) { p.month?.(c3, 1); p.week?.(c3); } w2.pending = []; } page(h2); say(!dayOf(w2).post, 'they do not hold it for ever');
  me(w2).prisonUntil = undefined; const o = mine(w2); if (o) { me(w2).outfitId = null; me(w2).rank = 'none'; } page(h2); months(h2, 3); delete v2(w2).day; page(h2); months(h2, 1); v2(w2).small = undefined; page(h2); months(h2, 1); say(true, 'no outfit, no small game, an older save');
  const c = ctxOf(w); let real = 0, tot = 0; for (const q of [...Object.values(w.people), ...Object.values(w2.people)]) { tot++; if (isTaken(q.first, q.last)) real++; }
  for (let i = 0; i < 6000; i++) { const q = makePerson(c, { age: 30, sex: 'm', heritage: rng.pick(['italian', 'irish', 'jewish', 'black'] as const), houseId: me(w).houseId, hood: 0, tier: 'background' as never }); tot++; if (isTaken(q.first, q.last)) real++; }
  say(real === 0, `nobody out of ${tot} is somebody who really lived`, String(real));
}
failures += report(slips);
console.log(failures ? `${failures} to look at` : 'all well'); process.exit(failures ? 1 : 0);
