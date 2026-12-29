// The courthouse at night, the umbrella and the storm. Nights are dealt many times and played by somebody careful, somebody careless and the
// lawyer; friends are met, leaned on and lost; storms are stood through; then a few whole lives are played, and everything said is linted.
//   npx tsx src/headless/v2cover.ts [seed=5151] [lives=2] [years=8] [nights=40] [later=1948]   (one of the lives begins in that year, and the city has to be lived up to it first)
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { ctxOf, isAlive, type Ctx } from '../sim/world';
import type { World } from '../sim/types';
import { director } from '../sim/director';
import { free, me, members, mine, orgOf, perform, zOf } from '../sim/v2/kit';
import { taken, whoCould } from '../sim/v2/room';
import { bailOf, nightOn } from '../sim/v2/bail/kit';
import { pressNight, type PressB } from '../sim/v2/bail/night';
import { bailView, nightView } from '../sim/v2/bail/view';
import { FLAWS } from '../sim/v2/bail/data/flaws';
import { NATURES_B } from '../sim/v2/bail/data/natures';
import { coverLevers } from '../sim/v2/cover/levers';
import { coverView } from '../sim/v2/cover/view';
import { ASKS_C } from '../sim/v2/cover/data/asks';
import { slipsView } from '../sim/v2/slips/slips';
import { coverOf, friends } from '../sim/v2/cover/state';
import { lawView } from '../sim/v2/law';
import { raise } from '../sim/events';
import { addEvidence, indict, openCase } from '../sim/law';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years, nights, later] = [5151, 2, 8, 40, 1948].map((d, i) => Number(process.argv[2 + i] ?? d)), READ = Number(process.env.READ ?? 0);
const slips: Slips = new Map(), seen: Record<string, number> = {}; let bad = 0;
const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); }, tick = (k: string, n = 1) => { seen[k] = (seen[k] ?? 0) + n; };
function comb(where: string, x: unknown): void { if (typeof x === 'string') { if (x.includes(' ')) { if (/^[A-Z"“]/.test(x)) lint(slips, where, x); if (/\{|\}|undefined|NaN|\[object/.test(x)) no(`${where}: ${x.slice(0, 160)}`); } return; } if (Array.isArray(x)) { x.forEach((y) => comb(where, y)); return; } if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!['refs', 'key'].includes(k)) comb(where, y); }
const START = ['born', 'soldier'];
const life = (n: number, year?: number, path?: string) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: n, path: path as never, heritage: (['italian', 'irish', 'jewish', 'black', 'chinese'] as const)[n % 5], sex: n % 3 ? 'm' : 'f', startYear: year } as never }); if (year) while (!h.history()?.done); return h; };
/** The player is the boss of something, so that there's somebody to be taken. */
function crown(w: World) { const p = me(w); if (mine(w)?.boss === p.id) return; const o = Object.values(w.outfits).filter((q) => !q.dissolved && orgOf(w, q).tier === 2).sort((a, b) => members(w, b).length - members(w, a).length)[0] ?? Object.values(w.outfits)[0], was = w.people[o.boss!]; if (was) was.rank = 'capo'; p.outfitId = o.id; p.rank = 'boss'; o.boss = p.id; p.wealth += 60000; }
const lever = (c: Ctx, k: string, a = '') => { const d = coverLevers.cheats[k], z = zOf(c), why = d.can?.(z); if (why !== undefined) return undefined; const t = d.run(z, a, 0 as never); comb(`lever:${k}`, t); return t; };
const read = (t: string) => { if (READ) console.log(t); };

/** Somebody who reads the sheet: the right line if it can be known, a word that suits the face, and money for the rest. */
function play(c: Ctx, how: 'careful' | 'careless' | 'lawyer') {
  const { w } = c, n = nightOn(w); if (!n) { no('no night'); return; } comb('night', nightView(c)); tick(`${how}:nights`); tick(`${how}:men`, n.men.length);
  const act = (a: PressB) => { const r = pressNight(c, a); if (r) { comb(`night:${a.k}`, r.t); read(`   [${a.k}] ${r.t}`); } return r; };
  read(`\n## ${n.title} (${how}, ${n.men.length} men, ${n.left} calls)`); for (const m of n.men) read(`   ${w.people[m.id].first}: ${m.sheet.map((l) => `${l.label} ${l.t}`).join(' | ')} [${m.flaw ?? 'fine'}] ${m.says}`);
  if (how === 'lawyer') act({ k: 'lawyer' });
  else {
    for (const m of [...n.men].sort((a, b) => b.knows - a.knows)) {
      if (n.left < 1) break;
      if (how === 'careless') { act({ k: 'show', who: m.id, line: c.rng.pick(m.sheet)!.key }); continue; }
      if (m.flaw) { act({ k: 'show', who: m.id, line: m.wrong! }); if (!m.out) no(`${m.flaw}: showing the wrong line did nothing`); tick(`flaw:${m.flaw}`); continue; }
      if (m.hold < 45 && n.left > 1 && NATURES_B.get(m.nature).needs && c.rng.chance(0.4)) act({ k: 'word', who: m.id, word: NATURES_B.get(m.nature).needs! });
      const v = nightView(c)!.men.find((x) => x.id === m.id)!, help = nightView(c)!.help[0]; if (help && c.rng.chance(0.5)) { act({ k: 'friend', who: m.id, key: help.key }); tick('friend'); continue; }
      const way = v.ways.filter((x) => !x.wont).flatMap((x) => x.on.filter((q) => !q.block).map((q) => ({ x, q }))); const p = c.rng.pick(way); if (p) { act({ k: 'bond', who: m.id, by: p.x.id, on: p.q.key }); tick(`on:${p.q.key}`); }
    }
    if (nightOn(w)?.stage === 'night') act({ k: 'dawn' });
  }
  comb('dawn', nightView(c)); for (const m of n.men) { if (!m.end) { no('somebody has no end'); continue; } read(`   ${m.end.k}: ${m.end.t}`); tick(`${how}:${m.end.k}`); }
  act({ k: 'home' }); if (nightOn(w)) no('the night never ends');
}
function letters(c: Ctx, h: SimHost, every = false) { let g = 0; while (c.w.pending.length && g++ < 30) { const d = c.w.pending[0]; comb(`letter:${d.kind}`, [d.title, d.text, d.options.map((q) => [q.label, q.hint])]); const os = d.options.filter((q) => !q.off), k = (c.rng.pick(os.length ? os : d.options))?.key ?? 'ok'; if (every) read(`\n-- ${d.title}\n${d.text}\n   > ${d.options.map((q) => `${q.label} (${q.hint ?? ''}${q.off ? `; NO: ${q.off}` : ''})`).join('\n   > ')}`); const t = h.command({ c: 'decide', id: d.id, key: k } as never) as string | undefined; comb(`answer:${d.kind}`, t); if (every && t) read(`   [${k}] ${t}`); tick(`letter:${d.kind}`); while (nightOn(c.w)) play(c, 'careful'); if (c.w.pending[0] === d) { c.w.pending.shift(); no(`${d.kind} wouldn't be answered with ${k}`); } } }

// ---- the nights
for (let n = 0; n < Math.ceil(nights / 14); n++) {
  const h = life(seed + n, undefined, START[n % 2]), w = h.w!, c = ctxOf(w); crown(w); lever(c, 'friends'); lever(c, 'names'); lever(c, 'night'); while (nightOn(w)) play(c, 'careful');
  for (let i = 0; i < 14; i++) { me(w).wealth = 80000; for (const p of members(w, mine(w)!)) if (p.inside) { p.inside = undefined; } const men = c.rng.shuffle(members(w, mine(w)!).filter((p) => free(w, p) && p.id !== me(w).id)).slice(0, 4); if (men.length < 2) break; w.day += 40; if (!taken(c, men.map((p) => p.id), 'raid', me(w).hood, i % 2)) { no('nobody saw to it'); break; } play(c, (['careful', 'careless', 'lawyer', 'careful'] as const)[i % 4]); }
  comb('bail', bailView(zOf(c))); comb('slips', slipsView(zOf(c))); if (Math.floor(mine(w) ? w.v2!.offices[mine(w)!.id].book : 0) !== slipsView(zOf(c))!.list.length && slipsView(zOf(c))!.list.length < 14) { perform(c, 'none', undefined); }
}
// ---- the friends, everything that they ask for, and the storms
for (let n = 0; n < 4; n++) {
  const h = life(seed + 50 + n, n === 1 ? later : undefined, START[n % 2]), w = h.w!, c = ctxOf(w); crown(w); lever(c, 'friends'); const z = zOf(c); w.pending.length = 0;
  for (const a of ASKS_C) { me(w).wealth = 80000; lever(c, 'ask', a.key); letters(c, h, READ > 1); if (friends(w).length < 3) lever(c, 'friends'); } lever(c, 'bend'); letters(c, h, READ > 1);
  for (const f of coverView(zOf(c)).friends) for (const a of f.acts) if (a.block === undefined) comb(`act:${a.key}`, perform(c, a.key, a.subs?.[0]?.key)); comb('cover', coverView(z));
  for (let k = 0; k < 3; k++) { lever(c, 'friends'); if (k === 1) for (const f of friends(w)) f.load = 70; coverOf(w).past = []; lever(c, 'storm'); let g = 0; while (coverOf(w).storm && g++ < 12) { comb('storm', coverView(zOf(c))); if (g === 2) comb('dig', perform(c, 'cs.dig:0')); letters(c, h, READ > 1); w.day += 7; director; for (const p of [1]) void p; stormWeek(c); } const p = coverOf(w).past.at(-1); if (coverOf(w).storm) no('a storm that never ends'); tick(p?.broke ? 'storm:broke' : `storm:stood`); tick('storm:told', p?.fell ?? 0); letters(c, h, READ > 1); if (!isAlive(me(w)) || me(w).inside) break; }
  for (const need of ['raid', 'bench', 'paper', 'print', 'hall'] as const) comb('who could', whoCould(c, need, me(w).hood));
  for (let i = 0; i < 12; i++) { const v = coverView(zOf(c)); coverOf(w).had = {}; for (const a of [...v.acts, ...v.theirs.flatMap((t) => t.acts)]) if (a.block === undefined) { comb(`act:${a.key}`, perform(c, a.key, a.subs ? c.rng.pick(a.subs)?.key : undefined)); tick(`act:${a.key.split(':')[0]}`); } }
  for (const l of ['raid', 'sold', 'ran', 'raid', 'raid']) { lever(c, l); letters(c, h, READ > 1); while (nightOn(w)) play(c, 'careful'); }
  for (const o of lawView(zOf(c)).acts) if (o.block === undefined && o.key.startsWith('um.')) { comb(`act:${o.key}`, perform(c, o.key, o.subs?.[0]?.key)); letters(c, h, READ > 1); }
}
// ---- a big case: whoever was refused bail, and then a word with the bench before it's heard
for (let n = 0; n < 5; n++) {
  const h = life(seed + 70 + n, undefined, START[n % 2]), w = h.w!, c = ctxOf(w); crown(w); lever(c, 'friends'); w.pending.length = 0; const o = mine(w)!, inv = openCase(c, 'da', o, 'a ledger'); if (!inv) { tick('charge:no case'); continue; }
  inv.knownBy.push(o.id); for (const p of members(w, o).filter((q) => free(w, q) && q.id !== me(w).id).slice(0, 6)) for (let i = 0; i < 4; i++) addEvidence(inv, 'witness', p.id, 14, w.day, 'what a waiter saw'); indict(c, inv); if (!nightOn(w)) { tick('charge:all bailed'); } else { tick('charge:nights'); play(c, (['careful', 'lawyer'] as const)[n % 2]); }
  comb('bail', bailView(zOf(c))); for (let d = 0; d < 170; d++) { letters(c, h); while (nightOn(w)) play(c, 'careful'); if (!isAlive(me(w)) || mine(w) !== o) break; const a = lawView(zOf(c)).courtActs.find((q) => q.block === undefined); if (a?.subs?.length) { comb('word', perform(c, a.key, a.subs[0].key)); tick('word'); } if (w.v2?.court?.open) { tick('word:heard', Number(w.v2.court.open.notes.some((t) => t.includes('good morning')))); w.v2.court.open = undefined; } h.command({ c: 'step', days: 1 } as never); }
  tick('charge:bonds', w.v2?.bail?.bonds.length ?? 0);
}
function stormWeek(c: Ctx) { coverParts.week!(c); }
import { cover as coverParts } from '../sim/v2/cover/cover';
void raise; void bailOf;
// ---- whole lives, with the clock running
for (let n = 0; n < lives; n++) {
  const h = life(seed + 90 + n, undefined, START[n % 2]), w = h.w!, c = ctxOf(w); crown(w); lever(c, 'friends'); let t0 = Date.now(), days = 0;
  for (let d = 0; d < years * 365; d++) { days++; if (!isAlive(me(w))) break; h.command({ c: 'step', days: 1 } as never); if (w.day % 1 === 0) { while (nightOn(w)) play(c, 'careful'); letters(c, h); } if (d % 90 === 0) { if (mine(w)?.boss !== me(w).id && !me(w).inside) crown(w); comb('law', lawView(zOf(c))); comb('cover', coverView(zOf(c))); const v = coverView(zOf(c)); for (const f of v.friends) { const a = f.acts.find((q) => q.key.startsWith('cv.lunch') && q.block === undefined); if (a) perform(c, a.key); } const m = v.acts.find((q) => q.key.startsWith('cv.meet') && q.block === undefined); if (m?.subs) { perform(c, m.key, c.rng.pick(m.subs)!.key); tick('met'); } } }
  tick('life:friends', friends(w).length); tick('life:storms', w.v2?.cover?.past.length ?? 0); tick('life:nights', w.v2?.bail?.nights ?? 0); console.log(`  life ${n}: ${days} days in ${Math.round((Date.now() - t0) / 1000)} s; ${w.v2?.cover?.friends.map((f) => `${f.post} ${Math.round(f.load)}/${Math.round(f.warm)}`).join(', ')}`); t0 = 0;
}
for (const f of FLAWS.all) if (!seen[`flaw:${f.key}`]) console.log(`  (never dealt: ${f.key})`);
console.log(Object.entries(seen).sort().map(([k, v]) => `${k} ${v}`).join('\n')); report(slips); console.log(bad ? `${bad} things wrong` : 'All of it holds.'); if (bad) process.exit(1);
