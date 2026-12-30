// Cheating in business, by people who are good at it and people who aren't. Every way of doing it has to be worth doing and has to have a
// bill, whoever pays attention has to do better, and the page never says who is cutting the price.
//   npx tsx src/headless/v2fiddle.ts [seed=4242] [times=40]     READ=1 prints what is said
import { installV2 } from '../sim/v2';
import { director } from '../sim/director';
import { cityIn } from './aged';
import { me, P, offer, perform, zOf, type Ctx } from '../sim/v2/kit';
import { honestOf } from '../sim/v2/honest/state';
import { open as openShop, seats, settled, tradeOf } from '../sim/v2/honest/shop';
import { CUTS, EYES } from '../sim/v2/fiddle/data/cuts';
import { fiddleNow, fiddleOf } from '../sim/v2/fiddle/kit';
import { FIDDLES, FIDDLE_CALLS, fiddleView } from '../sim/v2/fiddle/fiddle';
import { openRing, ringOf } from '../sim/v2/fiddle/ring';
import { fiddleLevers } from '../sim/v2/fiddle/levers';
import { memoryLine } from '../sim/text';
import { releaseFromPrison } from '../sim/prison';
import { isAlive, isInside } from '../sim/world';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, times] = [4242, 40].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(), read = !!process.env.READ; let bad = 0; const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); };
const words = (at: string, x: unknown): void => { if (typeof x === 'string') { if (x.length > 9 && x.includes(' ')) lint(slips, at, x); } else if (Array.isArray(x)) x.forEach((y) => words(at, y)); else if (x && typeof x === 'object') Object.values(x).forEach((y) => words(at, y)); };
const h = cityIn(1929, seed, 'shop', 'italian'), w = h.w!, c = (h as unknown as { c: Ctx }).c, rng = c.rng, said = new Map<string, number>(), ends: Record<string, number> = {}, count = (k: string) => { ends[k] = (ends[k] ?? 0) + 1; };
const fresh = () => { w.pending = []; w.player.talk = undefined; const p = me(w), x = honestOf(w)!; if (isInside(w, p)) releaseFromPrison(c, p, 'served'); p.wealth = 9000; x.shops = []; x.sides = { city: 50, trade: 50, street: 50 }; x.over = undefined; w.v2!.fiddle = undefined; const s = openShop(c, rng.pick(['bakery', 'grocer', 'tailor', 'cafe'].filter((k) => { try { return !!tradeOf({ trade: k } as never); } catch { return false; } })), p.hood, { ready: 25 }); for (let i = 0; i < 9; i++) s.books.push({ d: w.day, sales: 1, goods: 1, wages: 1, rent: 1, tax: 0, other: 0, net: 0, custom: 1, why: [] }); s.ups.push('cover', 'store'); s.custom = seats(w, s) * 0.5; return s; };
const act = (k: string, t: number, a = '') => { w.player.ap = 6; const o = offer(zOf(c), k, t); if (o.block !== undefined || (o.subs && !o.subs.some((s) => s.key === a))) return undefined; words(k, [o.label, o.hint, o.tip, o.subs]); const r = perform(c, `${k}:${t}`, a); words(`${k} after`, r); if (read) console.log(`\n* ${o.label} ${a}\n${String(r)}`); return r; };
/** Whatever is waiting, answered by `how`. */
const answer = (how: (kind: string, keys: string[]) => string) => { for (let g = 0; g < 24; g++) { const d = w.pending.find((q) => q.kind.startsWith('v2_f_')); if (!d) return; words(d.kind, [d.title, d.text, ...d.options.map((o) => [o.label, o.hint])]); const keys = d.options.filter((o) => !o.off).map((o) => o.key), k = how(d.kind, keys); if (!keys.includes(k)) no(`${d.kind} has no ${k}`); said.set(`${d.kind}:${k}`, (said.get(`${d.kind}:${k}`) ?? 0) + 1); const r = h.command({ c: 'decide', id: d.id, key: k } as never); words(`${d.kind}:${k}`, r); if (read) console.log(`\n## ${d.title}\n${d.text}\n > ${k}\n${String(r)}`); w.pending = w.pending.filter((q) => q.id !== d.id); } };
const least = (kind: string, keys: string[]) => [...keys].sort((a, b) => (said.get(`${kind}:${a}`) ?? 0) - (said.get(`${kind}:${b}`) ?? 0))[0];
const later = () => { w.day += 30; for (const f of FIDDLES) f.month?.(c); director.ask(c, [FIDDLE_CALLS], true); };

// fires: somebody who only takes one thing and looks upstairs, and somebody who takes all that he can
for (const [who, most] of [['takes one thing', 1], ['takes nothing', 0], ['takes three', 3]] as const) {
  const t: Record<string, number> = {}; for (let i = 0; i < times; i++) {
    const s = fresh(); act('ff.own', s.id); let n = 0; const used = new Set<string>();
    answer((kind, keys) => { if (kind !== 'v2_f_tonight') return least(kind, keys); const items = keys.filter((k) => !['up', 'light', 'home'].includes(k)); if (keys.includes('up') && most < 3) return 'up'; if (n < most && items.length) { n++; return least(kind, items); } return 'light'; });
    for (let v = 0; v < 3; v++) { w.day += 20; const f = fiddleOf(w)!.fire!; f.next = 0; f.visit++; f.next = w.day + 999; (c as unknown as object); h.command({ c: 'noop' } as never); raiseVisit(f.man); answer((_k, keys) => { const best = ['name', 'mine', 'week', 'owe', 'home', 'cry', 'ask', 'back', 'what'].filter((k) => keys.includes(k) && !used.has(k)); const k = most === 3 ? rng.pick(keys) : best[0] ?? keys[0]; used.add(k); return k; }); }
    const e = fiddleOf(w)!.fire!.end ?? 'never settled'; if (e === 'never settled') no('the insurance never made up its mind'); t[e] = (t[e] ?? 0) + 1;
  }
  console.log(`  a fire, ${who.padEnd(16)} ${Object.entries(t).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
function raiseVisit(man: number) { h.command({ c: 'noop' } as never); (rawRaise)(c, 'v2_f_visit', { who: man }, true); }
import { raise as rawRaise } from '../sim/events';

// stripping it: somebody who stops at the second warning, somebody who goes on, and somebody who takes everything at once
for (const who of ['careful', 'greedy', 'all at once'] as const) {
  let got = 0, value = 0, caught = 0; for (let i = 0; i < times; i++) {
    const s = fresh(); value += Math.max(0, settled(w, s)) * 20; const was = me(w).wealth; act('fb.start', s.id); let g = 0;
    while (fiddleOf(w)?.strip && g++ < 20) { const x = fiddleOf(w)!.strip!, low = Math.min(...x.owes.map((o) => o.nerve)); answer(() => (who === 'all at once' ? (x.n >= 2 ? 'shut' : 'all') : who === 'careful' ? (low < 38 ? 'shut' : low < 60 ? 'some' : 'twice') : x.n > 4 ? 'shut' : rng.pick(['twice', 'some', 'all']))); if (fiddleOf(w)?.strip) later(); }
    if (g >= 20) no('it never ended'); if (honestOf(w)!.shops.includes(s)) no('the shop is still there'); got += me(w).wealth - was; if (/all come at once/.test('')) caught++;
  }
  void caught; console.log(`  stripped, ${who.padEnd(12)} got $${Math.round(got / times)} on average, for shops worth about $${Math.round(value / times)}`);
}

// a price that's agreed: how long it lasts if nobody looks, and if somebody does
const life = { sleeps: 0, looks: 0 }; let wrong = 0, right = 0;
for (const who of ['sleeps', 'looks'] as const) for (let i = 0; i < times; i++) {
  const s = fresh(); while (!(tradeOf(s).isA('food') || tradeOf(s).isA('shelf'))) { s.trade = 'bakery'; } const before = settled(w, s); openRing(c, s); if (settled(w, s) <= before) no('it isn\'t worth agreeing a price');
  let m = 0; while (ringOf(w) && m < 60) {
    later(); m++; answer(least); const r = ringOf(w); if (!r) break; const v = fiddleView(zOf(c), s); words('page', v); if (/"cuts"|greed/.test(JSON.stringify(v))) no('the page says who it is');
    if (who === 'looks' && r.talk) { const way = CUTS.find((x) => x.talk === v.ring!.talk)!, e = EYES.find((x) => x.sees.includes(way.key))!; for (const b of r.bakers.filter((x) => !x.seen.includes(e.key))) { if (r.errands <= 0) break; act('fr.send', b.id, e.key); if (b.found) { right++; act('fr.deal', b.id, least('deal', ['talk', 'pay', 'pay', 'out', 'like'])); said.set('deal:talk', (said.get('deal:talk') ?? 0) + 1); break; } wrong++; } }
  }
  life[who] += m;
}
console.log(`  a price lasts ${(life.sleeps / times).toFixed(0)} months if nobody looks, and ${(life.looks / times).toFixed(0)} if somebody does (found in ${((wrong + right) / Math.max(1, right)).toFixed(1)} errands)`); if (life.looks <= life.sleeps) no('looking made no difference');
if (CUTS.some((x) => !EYES.some((e) => e.sees.includes(x.key)))) no('nobody would ever notice one of them');

// what a name on the payroll and a dear year for insurance do to the sums: they cost something, and they don't finish the shop
{ const s = fresh(), was = settled(w, s), p = Object.values(w.people).find((q) => isAlive(q) && q.id !== me(w).id)!; fiddleNow(w).roll.push({ id: p.id, shop: s.id, since: w.day }); const one = settled(w, s); fiddleNow(w).dear = w.day + 90; const two = settled(w, s);
  console.log(`  a month comes to ${was.toFixed(0)}; with a name on the payroll ${one.toFixed(0)}, and with dear insurance too ${two.toFixed(0)}`); if (!(one < was && two < one && was - two < 60)) no('what cheating adds to the bills is out of proportion'); }

// and everything else, until each answer has been given
for (let i = 0; i < times; i++) {
  const s = fresh(); act('fh.buy', s.id); if (i % 3 === 0) act('fs.call', s.id, offer(zOf(c), 'fs.call', s.id).subs?.[0]?.key); act('ft.up', s.id, String(1 + (i % 3))); if (i % 4 === 0) act('ft.river', s.id); if (i % 5 === 0) { s.rival = { name: 'the Palace', hard: 40 }; act('ff.theirs', s.id, 'rival'); }
  words('page', fiddleView(zOf(c), s)); for (let m = 0; m < 26; m++) { later(); answer(least); if (!honestOf(w)!.shops.length) break; if (m === 9 && i % 2) act('fh.scrub', s.id); }
  for (const [k, l] of Object.entries(fiddleLevers.cheats)) if (i < 3) { fresh(); if (l.can?.(zOf(c)) === undefined || k === 'visit') { if (l.can?.(zOf(c)) !== undefined) continue; words(`lever ${k}`, [l.label, l.hint, l.run(zOf(c), '')]); answer((kind, keys) => (kind === 'v2_f_tonight' ? rng.pick(['light', 'home']) : least(kind, keys))); if (fiddleOf(w)?.strip) answer(() => 'shut'); } }
}
for (const r of Object.values(w.rels)) for (const m of r.mems) if (String(m.act).startsWith('v2_f_')) { const p = w.people[r.a]; if (p) for (const you of [true, false]) { const t = memoryLine(w, p, m, you); words('memory', t); if (read) console.log(t); } }
if (/null/.test(JSON.stringify(w.v2!.fiddle ?? {}))) no('the save isn\'t plain'); void P; void count; void fiddleNow;
console.log(`  ${[...said].sort().map(([k, n]) => `${k.replace('v2_f_', '')} ${n}`).join(', ')}`);
const n = report(slips); console.log(`\ncheating: ${bad || n ? `${bad} wrong, ${n} slips` : 'all right'}`); process.exit(bad || n ? 1 : 0);
