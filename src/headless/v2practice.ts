// Lives spent in a room over a bakery. First every kind of agreement is written many times, by somebody careful and by somebody who isn't, and
// then everything that could happen to it happens; then every letter is answered every way; then a few whole lives are played, and linted.
//   npx tsx src/headless/v2practice.ts [seed=4242] [lives=3] [years=8] [deals=24]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { yearOf } from '../sim/calendar';
import { ctxOf, isAlive, type Ctx } from '../sim/world';
import type { World } from '../sim/types';
import { raise } from '../sim/events';
import { me, P, perform, zOf } from '../sim/v2/kit';
import { lawLevers } from '../sim/v2/practice/levers';
import { hire, openDoor, VISITS } from '../sim/v2/practice/practice';
import { inPractice, practiceOf, practises } from '../sim/v2/practice/state';
import { made, paperCaller, caseCaller } from '../sim/v2/practice/callers';
import { PAPERS } from '../sim/v2/practice/data/papers';
import { SENT, wants } from '../sim/v2/practice/data/deck';
import { FINDS, press, sit } from '../sim/v2/practice/table';
import { open, pressReading } from '../sim/v2/practice/reading';
import { call, pressPanel, worth } from '../sim/v2/practice/panel';
import { list as docket } from '../sim/v2/court/letters';
import { casesNow, inCourt } from '../sim/v2/court/state';
import { practiceView, tableView } from '../sim/v2/practice/view';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years, deals] = [4242, 3, 8, 24].map((d, i) => Number(process.argv[2 + i] ?? d));
const slips: Slips = new Map(), seen: Record<string, number> = {}, READ = Number(process.env.READ ?? 0);
let bad = 0; const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); }, tick = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
function comb(where: string, x: unknown): void { if (typeof x === 'string') { if (x.includes(' ')) { if (/^[A-Z"“]/.test(x)) lint(slips, where, x); if (/\{|\}|undefined|NaN|\[object/.test(x)) no(`${where}: ${x.slice(0, 140)}`); } } else if (Array.isArray(x)) x.forEach((y) => comb(where, y)); else if (x && typeof x === 'object') Object.values(x).forEach((y) => comb(where, y)); }
const life = (n: number, year?: number) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: n, path: 'law' as never, heritage: (['italian', 'irish', 'jewish', 'black', 'chinese'] as const)[n % 5], lightPopulation: 2200, startYear: year } } as never); if (year) while (!h.history()?.done) h.step?.(0); return h; };
const world = (h: SimHost) => h.w!;
type TV = Extract<NonNullable<ReturnType<typeof tableView>>, { kind: 'table' }>;
const table = (c: Ctx) => tableView(zOf(c)) as TV;

/** Somebody careful: finds out what they can, wants what would answer it, and gives way on the rest. `how` 0 signs what's there, 1 asks for everything in order, 2 plays it well. */
function write(c: Ctx, how: 0 | 1 | 2): boolean {
  const { w } = c, b = practiceOf(w)!, p = PAPERS.find((q) => q.key === b.table!.paper)!; comb(`table:${p.key}`, table(c));
  const put = (h: string, l: string) => { const r = press(c, { k: 'put', h, l }) as { how: string }; comb(`put:${p.key}`, table(c)); tick(`reply:${r.how}`); return r.how; };
  if (how === 1) for (const h of p.def.heads) { if (b.table!.stage !== 'table') break; const l = [...h.lines].sort((x, y) => y.asks - x.asks)[0]; if (l.asks) put(h.key, l.key); }
  if (how === 2) {
    const want: string[] = []; for (const k of ['look', 'client', 'ask']) { if (b.table!.asks < 1) break; press(c, { k: 'find', h: k }); const said = b.table!.heard[b.table!.heard.length - 1]; const t = p.def.troubles.find((q) => q.key === said?.by) ?? p.def.troubles.find((q) => `dig:${q.digs}` === said?.by); if (t) want.push(...Object.keys(t.holds)); }
    const cheap = (ks: string[]) => ks.map((k) => k.split('.') as [string, string]).sort((x, y) => p.line(...x).asks - p.line(...y).asks), done = new Set<string>();
    for (const [h, l] of cheap(want)) { if (b.table!.stage !== 'table' || done.has(h)) continue; const r = put(h, l); if (r !== 'no') done.add(h); if (r === 'digs') { const t = p.def.troubles.find((q) => q.digs === h); void t; } if (r === 'no') { press(c, 'sweet'); if (b.table!.stage === 'table' && b.table!.patience > 2.5) put(h, l); } }
    for (const h of p.def.heads) { if (b.table!.stage !== 'table' || done.has(h.key)) continue; const l = h.lines.filter((q) => q.asks === 1)[0]; if (l && b.table!.patience > 2.6) put(h.key, l.key); }
  }
  if (b.table!.stage === 'table') press(c, 'copy'); const t = b.table!; comb(`copy:${p.key}`, table(c)); if (t.slip) { tick('slip'); if (how === 2) { const q = press(c, { k: 'point', h: t.slip.head }) as { how: string }; if (q.how !== 'caught') no('a slip could not be caught'); } } else if (how === 1 && t.stage === 'copy') press(c, { k: 'point', h: p.def.heads[0].key });
  press(c, 'sign'); comb(`end:${p.key}`, table(c)); const ok = !!t.signed; if (READ > 1) console.log(`\n[${p.key} ${how}] ${ok} ${t.ends}`); press(c, 'home'); return ok;
}
if (!process.env.ONLY) {
  const h = life(seed), w = world(h), c = ctxOf(w); for (let i = 0; i < 120; i++) { h.step(1); w.pending = []; } const b = practiceOf(w)!, day0 = w.day; const score: Record<string, number[][]> = {};
  for (const p of PAPERS) for (let i = 0; i < deals; i++) for (const how of [0, 1, 2] as const) {
    w.day = p.def.years && p.def.years[0] > 1920 ? (p.def.years[0] - 1919) * 366 : day0 + (i % 3) * 3000; b.deals = []; b.name = 30 + (i % 3) * 15; b.had.table = 1; delete b.had.shut;
    const boss = P(w, wants(w)?.boss), one = Object.values(w.people).find((q) => isAlive(q) && q.outfitId === null && q.role === 'clerk')!, x = p.def.crooked ? made(c, p, boss!, one) : paperCaller(c, p.key); if (!x) { tick(`nobody:${p.key}`); continue; } comb(`asks:${p.key}`, x.t); sit(c, x); const ok = write(c, how), s = ((score[p.key] ??= [[], [], []])[how]); if (!ok) { s.push(-1); continue; }
    const d = b.deals[0]; for (const k of d.coming) { const r = open(c, d, k.key), t = p.trouble(k.key), hold = p.holds(t, d.lines)[0]; tick(`trouble:${p.key}.${k.key}`); comb(`read:${p.key}`, tableView(zOf(c))); s.push(hold ? 1 : 0); const key = hold ? hold.split('.')[0] : i % 3 ? t.digs : p.def.heads[0].key; pressReading(c, { k: 'lay', h: key }); if ((r.stage as string) === 'read') { if (i % 2) pressReading(c, 'meet'); else for (const q of p.def.heads) pressReading(c, { k: 'lay', h: q.key }); } if ((r.stage as string) === 'mercy') pressReading(c, i % 2 ? 'half' : 'all'); tick(`how:${r.how}`); comb(`read:${p.key}:${k.key}`, tableView(zOf(c))); if (READ > 1 && how === 2) console.log(`   ${k.key}: ${r.how} ${r.says.map((q) => q.t).join(' / ')} ${r.ends}`); pressReading(c, 'home'); if (b.reading) no(`${p.key}.${k.key} never ended`); }
    b.told = []; w.v2!.court && (casesNow(w).docket = []);
  }
  const pc = (xs: number[]) => { const q = xs.filter((x) => x >= 0); return q.length ? Math.round((q.filter((x) => x === 1).length / q.length) * 100) : 0; };
  for (const [k, s] of Object.entries(score)) console.log(`  ${k.padEnd(9)} held: signed as it was ${pc(s[0])}%, asked for everything ${pc(s[1])}% (walked out ${s[1].filter((x) => x < 0).length} of ${deals}), played well ${pc(s[2])}% (walked out ${s[2].filter((x) => x < 0).length})`);
  const all = [0, 1, 2].map((i) => pc(Object.values(score).flatMap((s) => s[i]))); console.log(`  altogether ${all.join('%, ')}%`); if (all[2] < all[1] + 8 || all[2] < 60) no('playing it well is not worth it'); if (all[2] > 97) no('it is too easy');
  for (const p of PAPERS) for (const t of p.def.troubles) { if (!t.years && !seen[`trouble:${p.key}.${t.key}`]) no(`${p.key}.${t.key} never came`); for (const x of [t.frets, t.look, t.dig, t.comes, t.claim, t.lost, ...Object.values(t.holds), ...Object.values(t.bites ?? {})]) if (/\{(?!c|o|f|n\}|shop\}|hill\}|firm\}|thing\}|works\}|age\})/.test(x)) no(`${p.key}.${t.key}: ${x.slice(0, 80)}`); }
  w.day = day0;
  // the jury
  const got: Record<number, number> = {}, wise: Record<number, number> = {}; for (let i = 0; i < deals * 2; i++) { const x = caseCaller(c, i % 2 === 0); if (!x) { tick('no case'); continue; } comb('case', x.t); casesNow(w).docket = []; const d = docket(c, { key: 'client', who: x.who, job: x.job, years: 2, crime: x.words.crime, hood: x.hood, fee: x.fee, did: x.did }, { grade: 0, self: true, scene: 'v2_trial' }), p = call(c, d.id)!; const base = worth(p); got[base] = (got[base] ?? 0) + 1; for (const q of [...p.chairs].sort(() => c.rng.next() - 0.5).slice(0, 4)) pressPanel(c, { k: 'ask', id: q.id }); comb('panel', tableView(zOf(c))); for (const q of [...p.chairs].filter((z) => z.asked || Math.abs(z.lean) === 1).sort((a, z) => a.lean - z.lean).slice(0, 3)) if (q.lean < 0) pressPanel(c, { k: 'home1', id: q.id }); const n = worth(p); wise[n] = (wise[n] ?? 0) + 1; pressPanel(c, 'swear'); comb('panel', tableView(zOf(c))); if (i % 4 === 0) { me(w).wealth += 1000; pressPanel(c, { k: 'reach', id: p.chairs.find((q) => !q.home)!.id }); comb('panel', tableView(zOf(c))); } pressPanel(c, 'home'); if (b.panel) no('the jury never went home'); }
  console.log(`  juries, as they came ${JSON.stringify(got)}, and chosen ${JSON.stringify(wise)}`); casesNow(w).docket = [];
  for (const k of ['easy', 'hard', 'digs', 'no', 'given', 'stands']) if (k !== 'given' && !seen[`reply:${k}`]) no(`nobody ever answered ${k}`); void FINDS;
}

// ---------------------------------------------------------------- every letter, and every answer to it
function letters(h: SimHost, all: boolean) {
  const w = world(h);
  for (let i = 0; i < 30 && w.pending.length; i++) { const d = w.pending[0], o = d.options.filter((x) => !x.off); if (d.kind.startsWith('v2_p_')) { tick(d.kind); comb(d.kind, [d.title, d.text, d.options.map((x) => [x.label, x.hint])]); if (READ) console.log(`\n== ${d.title}\n${d.text}\n${d.options.map((x) => `  - ${x.label} (${x.hint ?? ''})`).join('\n')}`); }
    const xs = o.length ? o : d.options, k = (all ? xs[(seen[`n:${d.kind}`] = (seen[`n:${d.kind}`] ?? -1) + 1) % xs.length] : xs[(w.day + d.id) % xs.length])?.key ?? 'ok', r = h.command({ c: 'decide', id: d.id, key: k } as never) as unknown; if (d.kind.startsWith('v2_p_')) { tick(`a:${d.kind}:${k}`); comb(`${d.kind}:${k}`, r); if (READ) console.log(`  > ${k}: ${typeof r === 'string' ? r : JSON.stringify(r)}`); if (!r) no(`${d.kind}: ${k} came to nothing`); } if (w.pending[0] === d) w.pending.shift(); }
}
if (!process.env.ONLY) {
  const h = life(seed + 1), w = world(h), c = ctxOf(w); letters(h, true); const b = () => practiceOf(w)!; const reset = () => { if (!practises(w)) openDoor(c); const x = b(); x.table = x.reading = x.panel = undefined; x.name = 60; delete x.had.shut; delete me(w).inside; me(w).outfitId = null; me(w).rank = 'none'; me(w).health = 90; me(w).wealth = 5000; if (!x.clerks.length) hire(c); };
  const send = (key: string, given: () => Record<string, unknown>) => { for (let i = 0; i < 6; i++) { reset(); w.pending = []; const g = given(), n = w.pending.length; raise(c, `v2_p_${key}`, g as never, true); if (w.pending.length === n) { no(`${key} wasn't told`); return; } letters(h, true); } };
  const some = (k = 0) => Object.values(w.people).filter((p) => isAlive(p) && !p.inside && p.outfitId === null && p.id !== me(w).id && p.role === 'clerk')[k + 3]!, top = () => P(w, wants(w)?.boss)!, fam = () => { b().family = { outfit: top().outfitId!, boss: top().id, since: w.day - 2000, trust: 60, fee: 80 }; };
  const signed = () => { while (b().deals.length < 3) { const x = paperCaller(c, b().deals.length ? undefined : 'lease'); if (!x) break; sit(c, x); press(c, 'copy'); press(c, 'sign'); press(c, 'home'); } return b().deals[0]; };
  send('trouble', () => { const d = signed(); return { who: d.client, deal: d.id, trouble: 'roof', come: 'The roof came down.', label: 'a lease', year: '1920' }; });
  send('truth', () => { const x = caseCaller(c, true); return { who: x?.who ?? some().id, did: x?.did ?? some(1).id, kin: '', crime: 'a warehouse' }; });
  send('family', () => { b().family = undefined; return { who: top().id }; }); send('company', () => { fam(); return { who: top().id }; }); send('errand', () => { fam(); return { who: top().id }; }); send('chair', () => { fam(); return { who: top().id }; }); send('bar', () => { fam(); b().bar = 70; return { who: b().foes[0].id }; }); send('juror', () => ({ who: some().id, for: some(1).id })); send('bench', () => ({}));
  // whoever has the room after somebody who has died
  const late = Object.values(w.people).find((p) => p.died !== undefined)!; for (let i = 0; i < 2; i++) { reset(); b().who = late.id; w.pending = []; raise(c, 'v2_p_heir', { dead: late.id }, true); letters(h, true); if (practiceOf(w) && !practises(w)) no('the room is still a dead man\'s'); }
  // the ones that wait, whatever the year
  for (const x of VISITS) { for (let i = 0; i < 5; i++) { reset(); signed(); if (x.d.needs?.includes('a family\'s lawyer')) fam(); else b().family = undefined; for (const f of b().foes) f.met = 4; b().had[`ruin:${some(2).id}`] = w.day; b().had.bench = w.day; b().told.push({ id: 900 + i, by: some(4).id, about: some(5).id, t: 'Knows who it was.', d: w.day - 400 }); w.pending = []; const cast = lawLevers.cheats[`p_${x.key}`]; comb(`lever:${x.key}`, cast.run(zOf(c), '')); if (w.pending.length) letters(h, true); else tick(`none:${x.key}`); } if (!seen[`v2_p_${x.key}`] && x.key !== 'office') no(`${x.key} was never told`); }
  reset(); fam(); comb('page', practiceView(zOf(c))); for (const [k, d] of Object.entries(lawLevers.cheats)) { reset(); w.pending = []; const z = zOf(c); if (d.can?.(z)) { tick(`can't:${k}`); continue; } comb(`lever:${k}`, d.run(z, d.subs ? d.subs(z)[0]?.key ?? '' : '')); }
  reset(); for (const how of ['warn', 'police', 'family', 'burn']) { fam(); b().told = [{ id: 77, by: some(4).id, about: some(5).id, t: 'Knows.', d: w.day }]; comb(`told:${how}`, perform(c, 'pr.told:77', how)); }
  for (const k of Object.keys(SENT)) if (!seen[`v2_p_${k}`]) no(`${k} was never told`);
}

// ---------------------------------------------------------------- whole lives
for (let n = 0; n < lives; n++) {
  const h = life(seed + 10 + n, n % 3 === 2 ? 1970 : undefined), w = world(h), c = ctxOf(w), from = w.day, first = me(w); let tables = 0, reads = 0, courts = 0; const cash0 = first.wealth;
  for (let d = 0; d < years * 365; d++) {
    h.step(1); letters(h, false); const b = practiceOf(w); if (!b || w.ended) break;
    if (inCourt(w)) { courts++; h.command({ c: 'ext', act: 'court', arg: 'leave' } as never); h.command({ c: 'ext', act: 'court', arg: 'home' } as never); }
    if (b.table) { tables++; write(c, 2); } if (b.reading) { reads++; const r = b.reading, dl = b.deals.find((x) => x.id === r.deal)!, p = PAPERS.find((x) => x.key === dl.paper)!, hold = p.holds(p.trouble(r.trouble), dl.lines)[0]; pressReading(c, { k: 'lay', h: hold?.split('.')[0] ?? p.def.heads[0].key }); if ((r.stage as string) === 'mercy') pressReading(c, 'half'); if ((r.stage as string) === 'read') pressReading(c, 'meet'); comb('read', tableView(zOf(c))); pressReading(c, 'home'); }
    if (b.panel) { pressPanel(c, 'swear'); pressPanel(c, 'home'); } if (inPractice(w)) no('something never ended');
    if (d % 15 === 5) { const page = practiceView(zOf(c)); if (page) { comb('page', page); const x = page.waiting.slice().sort((q) => (q.kind === 'case' ? -1 : 1)).find((q) => q.acts.some((a) => !a.block && a.key !== `pr.no:${q.k}`)); if (x) perform(c, `${x.kind === 'case' ? 'pr.take' : 'pr.sit'}:${x.k}`); for (const q of page.cases) for (const a of q.acts) if (!a.block) perform(c, a.key); for (const a of page.deskActs) if (!a.block && !a.hard && !a.key.startsWith('pr.part')) comb(a.key, perform(c, a.key, a.subs?.[0]?.key)); } }
  }
  const b = practiceOf(w); if (b && JSON.stringify(b).length > 60000) no('the practice has grown too heavy for a save');
  console.log(`  life ${n + 1}: ${yearOf(from)} to ${yearOf(w.day)}, ${b ? `name ${Math.round(b.name)}, bar ${Math.round(b.bar)}, ${tables} tables, ${reads} read out (${b.held} held of ${b.read}), ${courts} days in court, ${b.waiting.length} waiting, ${b.family ? 'a family' : 'no family'}, ${b.told.length} told` : `gave it up (${me(w).died !== undefined ? 'dead' : me(w).outfitId})`}, $${Math.round(cash0)} to $${Math.round(me(w).wealth)}, save ${b ? Math.round(JSON.stringify(b).length / 1000) : 0} KB`);
  if (years >= 6 && tables < years * 2) no('hardly anything to write'); if (years >= 6 && !reads) no('nothing was ever read out');
}
console.log(`  seen: ${Object.entries(seen).filter(([k]) => !k.startsWith('a:') && !k.startsWith('n:') && !k.startsWith('trouble')).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if (report(slips)) bad++; if (bad) { console.log(`${bad} things wrong`); process.exit(1); } console.log('It says so.');
