// The nights in v2: every kind of job, played by hand from the first question to the morning, and what comes home afterwards.
// Part A  every kind of job that can be done in a night, played through several times, with every line of it read.
// Part B  a year of what follows: cellars, buyers, people who saw something, and the insurance man.
// Part C  a small crew that goes out whenever it can: what a night is worth, and how many kinds of thing it meets.
// Part D  the awkward cases: a night left open for days, a dead man on a night, a dead tipster, somebody in the family's own job.
// Part E  the jobs that are left to run for a month: their letters have real people in them too.
// Usage: npx tsx src/headless/v2nights.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { JOB, JOBS } from '../sim/data/jobs';
import { dayOf, liveIn } from '../sim/calendar';
import { boardOf, labelOf, makeJob, jobsDaily } from '../sim/jobs';
import { die } from '../sim/life';
import { ctxOf, isAlive } from '../sim/world';
import { me, mine, orgOf, v2, zOf } from '../sim/v2/kit';
import { jobMade, knows } from '../sim/v2/heard';
import { nightView, openNight } from '../sim/v2/night';
import { gameOf } from '../sim/v2/small';
import { goable, outingView, sense as sensible } from '../sim/v2/outing';
import { workPage } from '../sim/v2/workpage';
import { CASTING, NAMELESS, SNAG_CAST, WAY_CAST } from '../sim/v2/data/casting';
import { BEATS } from '../sim/data/jobs';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const vet: [boolean, string, string][] = [];
const seed = Number(process.argv[2] ?? 4242), slips: Slips = new Map(), rng = new Rng(seedRng(seed));
// ---------------------------------------------------------------- every scene is either cast, or has a reason not to be
{
  const PERSON = /\b(man|men|woman|women|boys?|girl|lady|widow|priest|monsignor|father|clerk|guards?|driver|watchman|wife|doctor|judge|owner|foreman|manager|promoter|captain|inspector|patrolman|policeman|detectives?|reporter|undertaker|caterer|landlord|customer|dentist|checker|cousin|brother|he|she|they)\b/i;
  const loose = Object.values(BEATS).filter((b) => PERSON.test(b.text) && !CASTING[b.key] && !NAMELESS[b.key]).map((b) => b.key), gone = [...Object.keys(CASTING), ...Object.keys(NAMELESS)].filter((k) => !BEATS[k]);
  const dead = Object.entries(CASTING).filter(([k, p]) => BEATS[k] && !p.from.test(BEATS[k].text.replace(/\{(street|paper|hood|crew1)\}/g, 'Somewhere'))).map(([k]) => k);
  vet.push([!loose.length, 'every scene with a stranger in it is cast, or says why not', loose.join(' ')], [!gone.length, 'and every part is for a scene there is', gone.join(' ')], [!dead.length, 'and its words still fit the scene', dead.join(' ')]);
}
const parts = { n: 0, cast: 0, met: 0, bad: [] as string[], none: {} as Record<string, number> };
let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
/** Every string on a page that is meant to be read. */
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'key') read(`${where}.${k}`, y); }
const start = (path: string, s = seed) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path, heritage: 'italian' } as never }); return h; };
const press = (h: SimHost, key: string, arg?: string) => h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown;
const say2 = (h: SimHost, k: string) => h.command({ c: 'ext', act: 'outing', arg: k } as never) as unknown;
type View = NonNullable<ReturnType<typeof outingView>>;
const view = (h: SimHost) => outingView(zOf(ctxOf(h.w!)));
/** In the thing itself he mostly knows what he's doing (check:plays is about that part). */
const sense = (h: SimHost) => sensible(ctxOf(h.w!));
const keysOf = (o: View): string[] => (o.doing ? o.doing.opts.filter((x) => !x.block).map((x) => x.key) : o.who ? ['go'] : o.goods ? [...o.goods.rows.filter((r) => !r.block).map((r) => `buyer:${r.who}`), 'sit'] : o.split ? ['even', 'big', 'small', 'tip', 'short'] : ['done']);
/** One night, start to finish. Whoever is pressing has no taste. */
function play(h: SimHost, how: 'any' | 'auto', stages: Record<string, number>): View | undefined {
  for (let i = 0; i < 220; i++) {
    const o = view(h); if (!o) return undefined;
    read(`night.${o.stage}`, o); if (o.stage === 'scene' && o.doing) { const b = h.w!.jobs!.find((j) => j.id === o.job)?.beat ?? ''; if (CASTING[b]) { parts.n++; if (o.doing.who !== undefined) { parts.cast++; if (o.doing.past) parts.met++; if (!o.doing.text.includes(h.w!.people[o.doing.who].last)) parts.bad.push(`${b}: ${o.doing.text}`); if (process.env.SHOW) console.log(`   ${b}: ${o.doing.text} [${o.doing.past ?? ''}]`); } else parts.none[b] = (parts.none[b] ?? 0) + 1; } } stages[o.stage] = (stages[o.stage] ?? 0) + 1;
    if (o.stage === 'morning') { say2(h, 'done'); return o; }
    if (o.who && how === 'any') for (const m of o.who.men.slice(0, o.who.need[1])) if (!m.in && m.word !== 'no') say2(h, `man:${m.id}`);
    const r = say2(h, how === 'auto' && !o.who ? 'auto' : o.play && rng.chance(0.85) ? sense(h) : rng.pick(keysOf(o))); if (typeof r === 'string' && r) { read('said', r); if (o.who) { say2(h, 'back'); return undefined; } }
  }
  say(false, 'a night that never ends', view(h)?.stage); return undefined;
}
const letters = (h: SimHost) => { for (let i = 0; i < 12 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off); h.command({ c: 'decide', id: d.id, key: (os[0] ?? d.options[0]).key }); if (h.w!.pending[0] === d) h.w!.pending.shift(); } };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 20000); const x = v2(w).work; if (x) { x.out = undefined; x.outing = undefined; } if (v2(w).small) v2(w).small!.night = undefined; };

// ---------------------------------------------------------------- A
const h = start('street'), w = h.w!, c = ctxOf(w), stages: Record<string, number> = {}, ends: Record<string, number> = {}, never: string[] = [];
let squared = 0, nights = 0, cats: Record<string, number> = {};
for (const y of [1924, 1948, 1972, 1996]) {
  me(w).born = (me(w).born ?? 0) + (dayOf(y, 0, 1) - w.day); w.day = dayOf(y, 0, 1); for (const p of Object.values(w.people)) if (p.died === undefined) p.born = p.role === 'child' ? dayOf(y - 10, 0, 1) : dayOf(y - 22 - (p.id % 45), 0, 1);
  for (const def of JOBS) {
    if (def.war || def.months || y < def.from || !liveIn(def.to, y)) continue;
    fit(h); const who = me(w), job = makeJob(c, def, who, rng.int(0, w.hoods.length - 1), 'own'); jobMade(c, job); if (!goable(w, job)) { if (y === 1948) never.push(def.key); continue; }
    read('face', workPage.pages!.work(zOf(c), undefined as never)); if (rng.chance(0.5)) { press(h, `wk.scout:${job.id}`); w.player.ap = 24; const see = (workPage.pages!.work(zOf(c), undefined as never) as any).faces[job.id]?.acts.find((a: any) => a.key.startsWith('wh.see') && a.block === undefined); if (see) { squared++; read('see', see); read('saw', press(h, see.key, rng.pick(see.subs as { key: string }[]).key)); } } w.player.ap = 24;
    const r = press(h, `out.go:${job.id}`), m = view(h) ? play(h, 'any', stages) : undefined; if (!m) { if (typeof r === 'string' && r) read('said', r); continue; }
    nights++; cats[def.cat] = (cats[def.cat] ?? 0) + 1; ends[m.end ?? '?'] = (ends[m.end ?? '?'] ?? 0) + 1;
  }
}
console.log('A ', nights, 'nights', JSON.stringify({ stages, ends, cats }), 'not in a night:', never.length);
say(nights > 300, 'every kind of job can be played'); say(['who', 'scene', 'thing', 'turn', 'man', 'more', 'goods', 'split', 'morning'].every((s) => (stages[s] ?? 0) > 3), 'every part of a night turns up');

// ---------------------------------------------------------------- C, with B read along the way
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
const all: { big: number[]; small: number[]; ends: Record<string, number>; faces: Set<string>; loose: Set<string>; away: number } = { big: [], small: [], ends: {}, faces: new Set(), loose: new Set(), away: 0 }; let sold = 0, answered = 0, idle = 0, days = 0;
for (let s = 0; s < 4; s++) {
  const g = start('street', seed + s), W = () => g.w!, end = W().day + 730;
  while (W().day < end && !W().ended) {
    g.step(4); days += 4; letters(g); W().player.talk = undefined; W().player.room = undefined;
    for (let i = 0; i < 14; i++) { const n = g.query({ q: 'ext', page: 'night' } as never) as { stage: string; take: number; find?: unknown; beat?: { opts: { key: string }[] } } | null; if (!n) break; read('small', n); if (n.stage === 'morning') all.small.push(n.take); g.command({ c: 'ext', act: 'night', arg: n.stage === 'dusk' ? '0' : n.stage === 'who' ? 'go' : n.stage === 'beat' ? rng.pick(n.beat!.opts).key : n.stage === 'split' ? 'even' : 'ok' } as never); }
    const p = workPage.pages!.work(zOf(ctxOf(W())), undefined as never) as any; read('page', p);
    for (const l of p.loose) { all.loose.add(l.title); const a = l.acts.filter((x: any) => x.block === undefined); if (a.length && rng.chance(0.4)) { const x = rng.pick(a) as any; read('did', press(g, x.key, x.subs?.[0]?.key)); answered++; } }
    for (const q of p.hauls) { const a = q.acts.find((x: any) => /^hl.sell/.test(x.key) && x.block === undefined && x.subs?.length); if (a) { read('did', press(g, a.key, a.subs[a.subs.length - 1].key)); sold++; } }
    const open = p.look.find((x: any) => x.block === undefined && x.subs); if (open && rng.chance(0.3)) read('did', press(g, open.key, (rng.pick(open.subs) as any).key));
    const go = [...Object.values(p.faces), ...p.finds].flatMap((f: any) => f.acts).filter((a: any) => /^(out|fd)\.go/.test(a.key) && a.block === undefined) as any[]; if (!go.length) { idle += 4; continue; }
    const k = rng.pick(go).key, id = Number(k.split(':')[1]), j = (W().jobs ?? []).find((x) => x.id === id); if (j) { const f = v2(W()).work!.faces[id]; all.faces.add(f?.whose ?? '?'); if (knows(W(), j.hood) < 60) all.away++; }
    press(g, k); if (view(g)) { const m = play(g, rng.chance(0.5) ? 'auto' : 'any', stages); if (m) { all.ends[m.end ?? '?'] = (all.ends[m.end ?? '?'] ?? 0) + 1; if (JOB[j!.def].pay[1] > 0) all.big.push(m.take); } }
  }
  console.log(`  ${me(W()).last}: tier ${mine(W()) ? orgOf(W(), mine(W())!).tier : '-'}, $${Math.round(me(W()).wealth)}`);
}
console.log('C ', JSON.stringify({ jobs: all.big.length, typical: med(all.big), won: med(all.big.filter((x) => x > 0)), small: all.small.length, typicalSmall: med(all.small), ends: all.ends, whose: [...all.faces], loose: [...all.loose], away: all.away, sold, answered, idle: Math.round((idle / days) * 100) }));
say(med(all.big.filter((x) => x > 0)) > 180, 'a night pays more than it used to'); say(all.faces.size >= 5, 'work of every sort is heard of'); say(all.loose.size >= 3, 'things come home');

for (const v of vet) say(...v);
console.log('cast', JSON.stringify({ ...parts, squared }));
say(!parts.bad.length, 'whoever is cast is named in the scene', parts.bad.slice(0, 5).join(' | ')); say(parts.cast > parts.n * 0.85, 'strangers are people', `${parts.cast} of ${parts.n}, ${parts.met} met before, ${squared} seen first`);

// ---------------------------------------------------------------- D
{
  const g = start('street', seed + 9), W = g.w!, C = ctxOf(W), mk = (key: string) => { fit(g); const j = makeJob(C, JOB[key], me(W), me(W).hood, 'own'); jobMade(C, j); return j; }, ks = JOBS.filter((d) => !d.war && !d.months && d.from <= 1920).map((d) => d.key), open = () => { for (const k of ks) { const j = mk(k); if (!goable(W, j)) continue; press(g, `out.go:${j.id}`); if (view(g)) return j; } return undefined; };
  const j1 = open(); g.step(1); say(!!j1 && !!view(g), 'a night that is open keeps the clock waiting'); if (view(g)) play(g, 'any', stages);
  const j2 = open(); if (view(g)) { const go = say2(g, 'go'); die(C, me(W), 'illness'); letters(g); g.step(3); say(view(g) === null, 'a dead man has no night', String(go || '')); say(j2?.done !== false || j2.started === undefined, 'and his job is over'); }
  const j3 = mk(ks[0]), f = v2(W).work!.faces[j3.id]; if (f.by !== undefined && f.by !== me(W).id) die(C, W.people[f.by], 'illness'); press(g, `out.go:${j3.id}`); if (view(g)) play(g, 'auto', stages); read('page', workPage.pages!.work(zOf(ctxOf(W)), undefined as never)); say(!view(g), 'a dead tipster asks for nothing');
  say(boardOf(W).every((j) => labelOf(j).length > 2), 'the board reads');
}
// ---------------------------------------------------------------- E  the ones that are left to run: a letter in the middle
{
  const long = JOBS.filter((d) => !d.war && d.approaches.some((a) => a.months) && d.from <= 1960), n = { letters: 0, parts: 0, named: 0, remembered: 0 }, bad: string[] = [];
  const g = start('street', seed + 11), W = g.w!, C = ctxOf(W); W.day = dayOf(1935, 1, 5);
  for (let r = 0; r < 12; r++) for (const d of long) {
    if (!isAlive(me(W)) || !liveIn(d.to, 1935)) continue; fit(g); me(W).prisonUntil = undefined; me(W).inside = undefined; W.player.beats = {}; W.pending = []; if (v2(W).work) v2(W).work!.out = undefined;
    const j = makeJob(C, d, me(W), me(W).hood, 'own'); jobMade(C, j); (W.jobs ??= []).includes(j) || W.jobs!.push(j); j.player = true; j.leader = me(W).id; j.started = W.day; j.due = W.day; j.approach = d.approaches.find((a) => a.months)!.key;
    jobsDaily(C); const l = W.pending.find((x) => x.kind === 'job_beat'); if (!l) continue; n.letters++; read('letter', l.text); const b = j.beat!, id = v2(W).work!.faces[j.id]?.cast?.[b];
    if (CASTING[b] && CASTING[b].as !== 'mark') { n.parts++; if (id !== undefined) { n.named++; if (!l.text.includes(W.people[id].last)) bad.push(`${b}: ${l.text}`); } }
    const os = l.options.filter((o) => !o.off); const was = id === undefined ? 0 : W.rels[`${id}>${me(W).id}`]?.mems?.length ?? 0; const said = g.command({ c: 'decide', id: l.id, key: rng.pick(os).key } as never); read('answer', said); if (id !== undefined && (W.rels[`${id}>${me(W).id}`]?.mems?.length ?? 0) > was) n.remembered++;
  }
    console.log('E ', JSON.stringify(n)); say(n.letters > 8, 'jobs left to run send letters'); say(!bad.length && n.named >= n.parts * 0.85, 'and the strangers in them are people', bad.slice(0, 2).join(' | '));
}
{
  // and the small nights: whoever is in the way, and whoever turns up
  const g = start('street', seed + 12), W = g.w!, C = ctxOf(W), s = { ways: 0, who: 0, snags: 0, met: 0 }, odd: string[] = [];
  for (let i = 0; i < 60; i++) {
    fit(g); W.pending = []; const m = gameOf(W); openNight(C); if (!m.night) continue; const o = m.night; for (const l of o.leads) if (WAY_CAST[l.way]) { s.ways++; if (l.who !== undefined) s.who++; }
    const act = (k: string) => read('small said', g.command({ c: 'ext', act: 'night', arg: k } as never)), see = () => nightView(zOf(ctxOf(W)))!;
    act('0'); act('go');
    for (let t = 0; t < 8 && m.night?.stage === 'beat'; t++) { const v = see(), b = m.night.beats[m.night.at]; read('small', v); if (SNAG_CAST[b.snag]) { s.snags++; if (b.who !== undefined) { s.met++; if (!v.beat!.text.includes(W.people[b.who].last)) odd.push(v.beat!.text); } } if (b.snag === 'deal' && b.who === undefined) odd.push('nobody to bargain with'); act(rng.pick(v.beat!.opts).key); }
    m.night = undefined; if (!isAlive(me(W))) break; me(W).prisonUntil = undefined; me(W).inside = undefined;
  }
  console.log('E2', JSON.stringify(s)); say(s.snags > 5 && s.met >= s.snags * 0.85 && s.who >= s.ways * 0.85 && !odd.length, 'small nights have real people in them', odd.slice(0, 2).join(' | '));
}
failures += report(slips);
console.log(failures ? `\n${failures} to look at` : '\nall well');
process.exit(failures ? 1 : 0);
