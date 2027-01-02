// What a man owns (sim/v2/own): plays a few lives that buy, wear, give, pawn, move house, dine and explain, and one that is left something.
// Every page, button and answer is read for slips. npm run check:own [seed lives years]
import { SimHost } from '../sim/host';
import { installV2 } from '../sim/v2';
import { bumpGen, ctxOf, isAlive } from '../sim/world';
import { me, offer, perform, yearOf, zOf } from '../sim/v2/kit';
import { SORTS, THINGS } from '../sim/v2/own/data/things';
import { DEALERS } from '../sim/v2/own/data/dealers';
import { QUALS } from '../sim/v2/own/data/quals';
import { boardCost, SPOT_KEYS } from '../sim/v2/own/home';
import { def, most, ownOf, wearing } from '../sim/v2/own/state';
import { corner, loudness, show } from '../sim/v2/own/show';
import { STORIES } from '../sim/v2/own/data/stories';
import { EXTRAS } from '../sim/v2/own/data/homes';
import { listOf } from '../sim/v2/own/theirs';
import { circle, natures, worth } from '../sim/v2/story/people';
import { remember } from '../sim/world';
import { die } from '../sim/life';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years] = [4242, 4, 6].map((d, i) => Number(process.argv[2 + i] ?? d));
const slips: Slips = new Map();
const seen: Record<string, number> = {};
let bad = 0;
let turns = 0;
const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); };
const tick = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
function comb(where: string, x: unknown): void {
  if (typeof x === 'string') { if (x.includes(' ') && (where !== 'page' || /^[A-Z"]/.test(x))) lint(slips, where, x); }
  else if (Array.isArray(x)) x.forEach((y) => comb(where, y));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => comb(where, y));
}
const HOW = ['rich', 'careful', 'crook', 'poor'];
const GIVEN: Record<string, number> = { rich: 900, crook: 600, careful: 150, poor: 0 };
/** What is done with a thing, by the month. */
const CHORES: Record<number, string> = { 1: 'os.give', 2: 'os.off', 3: 'os.pawn', 6: 'os.open', 8: 'os.go', 10: 'os.pass', 4: 'os.use', 5: 'os.back', 7: 'os.paint', 9: 'os.name', 11: 'os.sink', 13: 'os.sell' };

// the table itself: every thing has a name of its own, somebody sells it, and there's plenty of every sort in any year
const LEAST: Partial<Record<keyof typeof SORTS, number>> = { beast: 5, gun: 3 };
for (const t of THINGS) {
  comb('a thing', [`${t.line}`, ...(t.go ?? [])]);
  if (THINGS.filter((q) => q.key === t.key).length > 1) no(`two things are called ${t.key}`);
  if (THINGS.filter((q) => q.n === t.n).length > 1) no(`two things are "${t.n}"`);
  if (!DEALERS.some((d) => d.sorts.includes(t.sort))) no(`nobody sells ${t.n}`);
  if (t.sort === 'place' && !(t.go && t.go.length > 1)) no(`nobody can say what a day at the ${t.n} was like`);
  if (t.sort === 'beast' && !t.lives) no(`the ${t.n} would live for ever`);
  for (const q of t.quals ?? []) if (!QUALS[q]) no(`nobody can say what "${q}" is`);
}
for (const y of [1920, 1935, 1950, 1970, 1990, 2010]) for (const sex of ['m', 'f'] as const) for (const k of Object.keys(SORTS) as (keyof typeof SORTS)[]) { const n = THINGS.filter((t) => t.sort === k && (t.from ?? 0) <= y && (t.to ?? 9999) >= y && (!t.sex || t.sex === sex)).length; if (k === 'beard' && sex === 'f') continue; if (n < (LEAST[k] ?? 6)) no(`in ${y} there are only ${n} under "${SORTS[k].label}" (${sex})`); }

for (let n = 0; n < lives; n++) {
  const h = new SimHost(), how = HOW[n % 4];
  h.command({ c: 'new', opts: { seed: seed + n, heritage: ['italian', 'irish', 'jewish', 'black'][n % 4], path: how === 'careful' ? 'shop' : 'street' } } as never);
  const z = () => zOf(ctxOf(h.w!)), began = h.w!.day;
  let last = -1, passed = false;
  const act = (key: string, t = 0): boolean => {
    const o = offer(z(), key, t);
    if (o.block !== undefined) { if (o.block) comb(`${key} no`, o.block); return false; }
    if (o.subs && !o.subs.length) return false;
    const k = o.subs ? o.subs[turns++ % o.subs.length].key : '', was = me(h.w!).wealth;
    comb(key, [o.label, o.hint, o.subs]);
    const r = perform(ctxOf(h.w!), `${key}:${t}`, k); comb(`${key} after`, r);
    if (process.env.READ) console.log(`  > ${o.label}: ${r}`);
    if (me(h.w!).wealth < -1 && was >= 0) no(`${key} left him with ${me(h.w!).wealth} (he had ${was})`);
    tick(key); return true;
  };
  for (let turn = 0; turn < 40000 && h.w!.day - began < years * 365.25; turn++) {
    const w = h.w!, day = w.day - began, month = Math.floor(day / 30);
    for (const d of [...w.pending]) {
      const mine = d.kind.startsWith('v2_o_'), times = (k: string) => seen[`${d.kind}:${k}`] ?? 0;
      const o = d.options.filter((q) => !q.off).sort((a, b) => times(a.key) - times(b.key))[0] ?? d.options[0];
      if (mine) { tick(d.kind); tick(`${d.kind}:${o.key}`); comb(d.kind, [d.title, d.text, d.options.map((q) => [q.label, q.hint])]); }
      const r = h.command({ c: 'decide', id: d.id, key: o.key } as never);
      if (mine) { comb(`${d.kind}:${o.key}`, r); if (process.env.READ) console.log(`\n[${yearOf(w.day)}] ${d.title}\n${d.text}\n > ${o.label}\n${String(r)}\n`); }
      w.pending = w.pending.filter((q) => q.id !== d.id);
    }
    w.player.talk = undefined;
    if (w.ended) break;
    if (month !== last && isAlive(me(w))) {
      last = month; const p = me(w), o = ownOf(w); p.wealth += GIVEN[how];
      const page = h.query({ q: 'ext', page: 'own' } as never); comb('page', page);
      if (/undefined|NaN/.test(JSON.stringify(page))) no('the page has a hole in it');
      const all = Object.values(o.dealers), d = all[month % Math.max(1, all.length)];
      for (const f of d ? [...d.stock] : []) {
        if (month % 3 === 1) act('ob.haggle', f.id);
        if (month % 5 === 2) act('ob.tick', f.id);
        if (p.wealth > f.price * (how === 'crook' ? 1.1 : 2.5) && act('ob.buy', f.id)) break;
      }
      if (month % 4 === 3) all.forEach((_d, k) => act('ob.settle', k));
      for (const x of [...o.things]) { const k = CHORES[(month + x.id) % 14]; if (k) act(k, x.id); }
      // other people's: every one that the page shows can be praised, asked for or gone off with, and the page for a file has no holes
      const town = (page as { town: { folk: { id: number; things: { id: number }[] }[] } }).town;
      for (const q of town.folk.slice(month % 4, month % 4 + 2)) {
        const t = q.things[month % q.things.length], mine = o.things.length; comb('page', h.query({ q: 'ext', page: 'theirs', arg: q.id } as never));
        if (act(['op.say', 'op.offer', 'op.lift'][month % 3], t.id) && o.things.length > mine && listOf(w, w.people[q.id]).some((y) => y.id === t.id)) no('a thing is in two places');
      }
      for (const [id, l] of Object.entries(o.theirs ?? {})) { if (Number(id) === p.id) no('his own things are on a list of other people'); if (l.length > 12 || l.some((y) => !y.k || y.paid < 0)) no(`somebody has a bad list: ${id}`); }
      act('oh.room', month % SPOT_KEYS.length);
      if (month % 6 === 5) act('oh.move');
      if (month % 5 === 0) act('oh.extra', (month / 5) % EXTRAS.length);
      if (month % 9 === 4) act('oh.board');
      if (month % 4 === 2) act('oh.lay');
      act('oh.dinner');
      if (loudness(w) > 25 && !process.env.SILENT) STORIES.forEach((x, t) => (x.who ? act('oe.sign') : act('oe.say', t)));
      for (const x of wearing(w)) if (wearing(w).filter((y) => def(y).sort === def(x).sort).length > Math.max(1, most(w, def(x).sort))) no(`he has too many of them out: ${def(x).sort}`);
      if (process.env.YEARS && month % 12 === 0) console.log(`   ${how} ${yearOf(w.day)}: $${Math.round(p.wealth)}, shows ${show(w)}, unexplained ${Math.round(o.loud)} (${Math.round(loudness(w))}), ${corner(w).key}, ${o.things.length} things, table ${boardCost(w)}`);
    }
    if (n === 0 && !passed && day > years * 280) { passed = true; die(ctxOf(w), me(w), 'his heart'); bumpGen(w); }
    h.step(3);
  }
  const lists = Object.values(ownOf(h.w!).theirs ?? {}), had = lists.flat(), paid = had.filter((y) => y.how === 'bought');
  if (had.length < 200 || paid.length < 100) no(`only ${paid.length} things have been bought by anybody else`);
  if (process.env.THEIRS) {
    const sorts: Record<string, number> = {}; for (const y of had) { const t = THINGS.find((q) => q.key === y.k)!; sorts[t.sort] = (sorts[t.sort] ?? 0) + 1; }
    console.log(`   others: ${lists.length} people, ${had.length} things, ${paid.length} bought, ${had.filter((y) => y.how === 'left').length} left, ${had.filter((y) => y.how === 'gift').length} given, ${Math.round(JSON.stringify(lists).length / 1024)} KB, dearest $${Math.max(...paid.map((y) => y.paid))}`, JSON.stringify(sorts));
    for (const x of (ownOf(h.w!).town ?? []).slice(0, 12)) { const q = h.w!.people[x.who]; console.log(`     ${q?.first} ${q?.last} (${q?.rank}, $${Math.round(q?.wealth ?? 0)}, ${q?.traits.join(' ')}): ${x.k} $${x.price}${x.like ? ' like his' : ''}${x.gone ? ' gone' : ''}${x.to ? ' for a wife' : ''}`); }
  }
  // things are not the story: presents, praise and dinners put nobody in it, and nobody who was only in a letter about a hat is any nearer to it
  {
    const w = h.w!, you = me(w), near = new Set(circle(w).map((p) => p.id)), far = Object.values(w.people).filter((p) => isAlive(p) && p.id !== you.id && !near.has(p.id) && p.houseId !== you.houseId).slice(0, 12), was = natures(w).join(), before = far.map((p) => worth(w, p, []));
    const gifts = ['v2_o_gave', 'v2_o_praised', 'v2_o_table', 'v2_o_dined'], back = structuredClone(w.rels);
    far.forEach((p, i) => remember(w, p.id, you.id, { kind: 'bond', act: gifts[i % gifts.length], w: 25, what: 'hat' }));
    const now = circle(w).filter((p) => far.includes(p)).length; if (now) no(`${now} people are in the story because of a present`);
    if (natures(w).join() !== was) no(`presents have changed what he is known for: ${was || 'nothing'}, now ${natures(w).join()}`);
    // being liked for it still counts, and that is all that does
    far.forEach((p, i) => { const more = worth(w, p, []) - before[i]; if (more > 6) no(`a present is worth ${more.toFixed(1)} to the story`); });
    w.rels = back; bumpGen(w);
    for (const t of w.director?.told ?? []) if (t.kind.startsWith('v2_o_') && t.kind !== 'v2_o_tax' && t.who?.length) no(`${t.kind} has made somebody part of the story`);
  }
  const w = h.w!, o = ownOf(w), plain = JSON.stringify(o);
  if (plain.includes('null') || plain.includes('NaN')) no('the save isn\'t plain');
  if (passed && !w.ended) { if (o.of !== me(w).id) no('nobody has noticed whose things they are'); tick('left to somebody'); }
  console.log(`life ${n} (${how}): ${yearOf(w.day)} ${me(w).first}, $${Math.round(me(w).wealth)}, shows ${show(w)}, unexplained ${Math.round(o.loud)}, ${corner(w).key}, ${o.things.length} things, ${o.lost.length} gone, ${o.talk.length} opinions`);
}
console.log(Object.entries(seen).sort().map(([k, v]) => `${k} ${v}`).join(', '));
report(slips);
if (bad || slips.size) { console.log(`${bad} wrong, ${slips.size} slips`); process.exit(1); }
console.log('What he owns: all right.');
