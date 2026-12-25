// Places in hand (house.ts). Part A sets each thing up by hand and reads every word of it; part B plays the same years four ways, left
// alone, run by the men, run carelessly and run well, and compares what came in.
// Usage: npx tsx src/headless/house.ts [seed=4242] [years=6]
import { SimHost } from '../sim/host';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { crewMen, isPicked, mindRank } from '../sim/crews';
import { mindCap } from '../sim/minding';
import { claimVenue } from '../sim/street';
import { raise, resolveDecision } from '../sim/events';
import { isAlive, isInside, P, skill } from '../sim/world';
import { MATTER_KEYS, matterFits } from '../sim/houseletters';
import { handsFor, handsUsed, houseAct, houseMonth, inHandView, ordersAll } from '../sim/house';
import { ledgerView } from '../sim/view2';
import { FIT_KEYS, FITS, NAMES, ORDERS, POSTS, SPECS, WAYS, type Fit } from '../sim/data/houses';
import { AGAINST, NIGHT_KEYS, NIGHTS, SIDE_KEYS, TERMS } from '../sim/data/houses2';
import { RACKET_KEYS } from '../sim/data/rackets';
import { traitDoes } from '../sim/traitinfo';
import { lint, report, type Slips } from './slips';
import type { InHandView } from '../sim/viewtypes';
import type { Rank, Venue } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 6);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) lint(slips, where, s); return s ?? ''; };

const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
{ const w = host.w!; w.player.auto = true; const to = w.day + 3 * 365; while (w.day < to) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; host.step(60); } }
const base = JSON.stringify({ ...host.w!, idx: undefined });
function game(rank: Rank) {
  host.command({ c: 'load', world: JSON.parse(base) });
  const w = host.w!, pl = w.people[w.player.charId];
  const o = Object.values(w.outfits).filter((x) => !x.dissolved && x.kind === 'family').sort((a, b) => members(w, b).length - members(w, a).length)[0];
  if (pl.outfitId !== null && w.outfits[pl.outfitId].boss === pl.id) { const old = w.outfits[pl.outfitId]; old.boss = members(w, old).find((p) => p.id !== pl.id)?.id; if (old.boss !== undefined) w.people[old.boss].rank = 'boss'; }
  pl.outfitId = o.id; pl.rank = 'soldier'; pl.standing = 50; pl.wealth = 9000; pl.skills.acumen = 11; pl.cheat = { immortal: true }; pl.prisonUntil = undefined; pl.inside = undefined;
  if (!pl.traits.includes('made')) pl.traits.push('made');
  w.player.auto = false; w.pending = []; w.player.delegate = {};
  w.idx = undefined as never; host.command({ c: 'load', world: JSON.parse(JSON.stringify({ ...w, idx: undefined })) });
  const w2 = host.w!, c2 = host.c!, p2 = w2.people[pl.id], o2 = w2.outfits[o.id];
  if (rank === 'boss') { w2.people[o2.boss!].rank = 'capo'; o2.boss = p2.id; p2.rank = 'boss'; } else if (rank !== 'soldier') fillSeat(c2, o2, rank, p2, true);
  assignCrews(c2, o2); w2.pending = []; w2.player.ap = 60;
  return { w: w2, c: c2, pl: p2, o: o2 };
}
/** So many places for his crew to mind, near one another. */
function give(g: ReturnType<typeof game>, n: number): Venue[] {
  const { w, c, pl, o } = g;
  for (const v of w.venues) if (P(w, v.manager)?.capo === pl.id || v.manager === pl.id) v.manager = o.boss;
  const crew = crewMen(w, pl.id).filter((x) => !isInside(w, x)).sort((a, b) => skill(b, 'acumen') - skill(a, 'acumen'));
  const vs = w.venues.filter((v) => v.kind !== 'track' && v.kind !== 'pier').sort((a, b) => a.hood - b.hood || a.id - b.id).slice(0, n);
  vs.forEach((v, i) => { if (v.owner !== o.id) claimVenue(c, v, o, true); v.racket ??= 'numbers'; v.manager = (crew[i % Math.max(1, Math.min(crew.length, Math.ceil(n / 2)))] ?? pl).id; v.closedUntil = undefined; });
  return vs;
}
function readPage(h: InHandView | undefined) {
  if (!h) return;
  for (const l of h.lines) { read('line', l.label); read('line', l.tip); }
  for (const x of [...h.back, ...h.crowd, ...h.posts, ...h.paces, ...h.orders]) { read('choice', x.label); read('choice', x.hint); }
  for (const x of [...h.terms, ...h.sides]) { read('trade', x.label); read('trade', x.hint); }
  for (const x of h.nights) { read('night', x.label); read('night', x.desc); read('night', x.good); read('night', x.bad); read('night', `It goes by ${x.by}.`); }
  for (const x of h.against) for (const y of x.ways) { read('against', y.label); read('against', y.desc); }
  for (const x of h.log) read('log', x.t); for (const x of h.groups) read('group', x.hint);
  for (const x of h.fits) { read('fit', x.next); read('fit', x.label); read('fit', x.desc); read('fit', x.off); }
  for (const x of h.links) read('link', x.line); for (const x of h.could) read('could', x.line);
  for (const x of h.specs) { read('spec', x.desc); x.needs.forEach((n) => read('need', n.label)); }
  read('time', h.time?.line); read('shut', h.shut); read('grow', h.grow?.off);
}

console.log('A. one place, by hand');
{
  const g = game('capo'), { w, c, pl, o } = g, vs = give(g, 6), v = vs[0];
  const before = inHandView(w, v.id)!;
  say(!before.on && before.pct === 100, 'a place nobody has touched is exactly ordinary', `${before.pct}%`);
  read('take', houseAct(c, v.id, 'take'));
  say(!!v.book?.on, 'it can be taken in hand');
  for (const x of vs.slice(1)) read('take', houseAct(c, x.id, 'take'));
  say(handsUsed(w).length === handsFor(pl), 'only so many can be in hand', `${handsUsed(w).length} of ${handsFor(pl)}`);
  readPage(inHandView(w, v.id));
  const men = inHandView(w, v.id)!.posts.map((p) => p.men[0]?.ref.id);
  const kids = members(w, o).filter((x) => x.rank === 'associate' && !w.venues.some((q) => q.manager === x.id)).slice(0, 3); kids.forEach((x) => { x.capo = pl.id; x.prisonUntil = undefined; x.inside = undefined; }); v.tier = 2;
  POSTS.forEach((k, i) => { if (i < 3) read('post', houseAct(c, v.id, 'post', k, kids[i]?.id)); });
  say(Object.keys(v.book!.posts).length === Math.min(3, kids.length), 'men stand at the posts', `${kids.length} spare, ${men.filter((x) => x !== undefined).length} offered`);
  const b0 = inHandView(w, v.id)!;
  pl.wealth = 5e6;
  const open = inHandView(w, v.id)!.fits.map((f) => f.key);
  for (const k of open) read('fit', houseAct(c, v.id, 'fit', k));
  say(v.book!.fit.length === open.length && open.length > v.tier + 1, 'there is no limit to what can go in', `${open.length} improvements, ${b0.pct}% to ${inHandView(w, v.id)!.pct}%`);
  { // and each can be done over for ever, for more money and less gain, and never for nothing
    const k: Fit = 'counting', pct: number[] = [], cost: number[] = [];
    for (let i = 0; i < 12; i++) { const h = inHandView(w, v.id)!; pct.push(h.lines.find((l) => l.label.startsWith(FITS[k].label))!.pct); cost.push(h.fits.find((f) => f.key === k)!.cost); pl.wealth = 1e9; read('over', houseAct(c, v.id, 'fit', k)); }
    say(v.book!.grade![k] === 13 && pct[11] > pct[0] && pct.every((x, i) => !i || x >= pct[i - 1]) && cost.every((x, i) => !i || x > cost[i - 1]), 'nor to how often one is done over', `grade ${v.book!.grade![k]}, +${pct[0]}% to +${pct[11]}%, $${cost[0]} to $${cost[11]}`);
    v.book!.grade = {}; pl.wealth = 9e4;
  }
  read('strip', houseAct(c, v.id, 'strip', v.book!.fit[0]));
  // every speciality can be reached, by setting the place up the way its own card asks for
  for (const d of SPECS) {
    const s = { racket: (d.rackets?.[0] ?? (d.sort === 'goods' ? 'hijacking' : d.sort === 'paper' ? 'construction' : 'numbers')), crowd: 'any', fit: FIT_KEYS, pace: 'steady', cond: 90, reg: 90, links: 3, linked: RACKET_KEYS, book: 15, floor: 15, door: 15, deal: 15, street: 15, sides: 4, grade: 4, full: true, level: 3 } as Parameters<typeof d.needs[0]['ok']>[0];
    say((['any', 'block', 'sport', 'quality'] as const).some((crowd) => (['quiet', 'steady', 'squeeze'] as const).some((pace) => d.needs.every((n) => n.ok({ ...s, crowd, pace })))), `${d.label} can be had`);
  }
  // each trade's page, read
  for (const r of RACKET_KEYS) { v.racket = r; readPage(inHandView(w, v.id)); for (const t of TERMS[r]) { houseAct(c, v.id, 'term', t.key); say(v.book!.term === t.key, `${r}: ${t.label}`); } readPage(inHandView(w, v.id)); houseAct(c, v.id, 'term', 'usual'); }
  // on the side, one night, and the competition: every one of them, both ways
  for (const k of SIDE_KEYS) { const r = RACKET_KEYS.find((x) => { v.racket = x; return inHandView(w, v.id)!.sides.some((y) => y.key === k); }); if (!r) { console.log(`       ${k} needs another kind of place`); continue; } houseAct(c, v.id, 'side', k); say(!!v.book!.sides?.includes(k), `on the side: ${k}`); readPage(inHandView(w, v.id)); houseAct(c, v.id, 'side', k); }
  for (const k of NIGHT_KEYS) {
    const r = RACKET_KEYS.find((x) => { v.racket = x; return inHandView(w, v.id)!.nights.some((y) => y.key === k); });
    if (!r) { say(false, `${k} can be put on`); continue; }
    const got = new Set<string>();
    for (let i = 0; i < 60 && got.size < 2; i++) { v.book!.night = undefined; w.player.ap = 6; v.heat = 20; v.book!.reg = 40; v.book!.cond = 50; const x = houseAct(c, v.id, 'night', k); read('night', x); got.add(x.startsWith(NIGHTS[k].good.say) ? 'good' : x.startsWith(NIGHTS[k].bad.say) ? 'bad' : x); }
    say(got.has('good') && got.has('bad') && got.size === 2, `${NIGHTS[k].label} can go either way`, [...got].join(', '));
  }
  say(houseAct(c, v.id, 'night', 'scrub') === 'They are still sweeping up after the last one.', 'and only one at a time');
  v.racket = 'numbers'; v.turning = undefined;
  {
    const them = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id)!, q = w.venues.find((x) => x !== v && x.hood === v.hood && !x.book?.on)!, was = { owner: q.owner, racket: q.racket };
    q.racket = 'numbers'; q.closedUntil = undefined;
    for (const k of Object.keys(AGAINST) as (keyof typeof AGAINST)[]) {
      q.owner = AGAINST[k].own ? o.id : them.id; v.book!.beat = {}; const n0 = inHandView(w, v.id)!.rivals; let ok = false;
      for (let i = 0; i < 60 && !ok; i++) { v.book!.tried = undefined; w.player.ap = 6; v.heat = 20; read('rival', houseAct(c, v.id, 'rival', `${k}:${q.id}`)); ok = (v.book!.beat?.[q.id] ?? 0) > w.day; }
      say(ok && inHandView(w, v.id)!.rivals === n0 - 1, `the competition: ${AGAINST[k].label}`); readPage(inHandView(w, v.id));
    }
    Object.assign(q, was);
  }
  { // the till saves for one thing, and buys it by itself
    const h = inHandView(w, v.id)!; houseAct(c, v.id, 'strip', 'paint'); houseAct(c, v.id, 'goal', 'paint'); v.book!.till = 0;
    const cost = inHandView(w, v.id)!.goal!.cost; v.book!.till = cost + 500; v.closedUntil = undefined; w.player.auto = false; houseMonth(c, v, o, P(w, v.manager), 1000);
    say(v.book!.fit.includes('paint') && !v.book!.goal && v.book!.till < 1000 && !!h, 'the till saves for a thing and buys it itself', `$${cost}`);
  }
  v.book!.cond = 90; v.book!.reg = 80; const t = v.tier; pl.wealth = 90000; read('grow', houseAct(c, v.id, 'grow'));
  say(v.tier === t + 1, 'a good one can be made bigger'); v.turning = undefined;
  // letters
  for (const m of MATTER_KEYS) {
    for (const r of RACKET_KEYS) { v.racket = r; if (matterFits(c, v, m)) break; }
    v.heat = 40; v.book!.cond = 70; if (!v.book!.fit.includes('piano')) v.book!.fit.push('piano'); if (!v.book!.fit.includes('lookout')) v.book!.fit.push('lookout'); v.book!.grade = { counting: 3 };
    const again = () => { v.book!.sides = ['cheques', 'cards', 'lender']; }; again(); if (!matterFits(c, v, m)) { say(false, `the matter of ${m} can come up`); continue; }
    w.pending = []; raise(c, 'house_matter', { venue: v.id, m }, true);
    const d0 = w.pending[0]; if (!d0) { say(false, `${m} opened`); continue; }
    read(m, d0.title); read(m, d0.text); for (const x of d0.options) { read(m, x.label.replace(/^[“"]/, '')); read(m, x.hint); }
    for (const x of d0.options) { again(); w.pending = []; raise(c, 'house_matter', { venue: v.id, m }, true); const d = w.pending[0]; if (d) read(`${m} ${x.key}`, resolveDecision(c, d.id, x.key) ?? ''); }
  }
  for (const k of [...Object.keys(NAMES), 'none']) { w.pending = []; raise(c, 'house_name', { venue: v.id }, true); const d = w.pending[0]; if (!d) { say(false, 'the letter about its name came'); break; } read('name', d.text); d.options.forEach((x) => { read('name', x.label); read('name', x.hint); }); read('name', resolveDecision(c, d.id, k) ?? ''); if (k !== 'none') say(v.book!.name === k, `it can be known ${NAMES[k as 'money'].label.toLowerCase()}`); }
  for (const t2 of WAYS) read('trait', traitDoes(t2, false));
  // it goes to somebody else
  const them = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id)!, fit: Fit[] = v.book!.fit.slice();
  claimVenue(c, v, them, true);
  say(!v.book!.on && v.book!.fit.length === fit.length && !Object.keys(v.book!.posts).length, 'a rival who takes it gets the walls and not the men', fit.map((x) => FITS[x].label).join(', '));
  // orders
  read('orders', ordersAll(c, 'build'));
  const run = w.venues.filter((x) => x.book?.auto).length;
  say(run > 0 && handsUsed(w).length <= handsFor(pl), 'the rest can be left to the men, and take none of his attention', `${run} run by their own men`);
  for (const k of Object.keys(ORDERS)) read('orders', houseAct(c, w.venues.find((x) => x.book?.auto)?.id ?? -1, 'orders', k));
  readPage(inHandView(w, w.venues.find((x) => x.book?.auto)!.id));
  for (const r of ledgerView(w).houses!.rows) r.want.forEach((x) => read('want', x.charAt(0).toUpperCase() + x.slice(1)));
  read('orders', ordersAll(c)); say(!w.venues.some((x) => x.book?.auto), 'and called off again');
}

console.log('A2. the Button Men and the Bag Men');
{
  const { w } = game('soldier');
  host.step(40);
  const few = Object.values(w.people).filter((p) => isAlive(p) && isPicked(w, p) && p.id !== w.player.charId);
  const load = (id: number) => w.venues.filter((v) => v.manager === id).length;
  say(few.length > 3 && few.every((p) => load(p.id) <= mindCap(skill(p, 'acumen'), mindRank(w, p)) && load(p.id) <= 2), 'none of them holds more than his one or two', few.map((p) => load(p.id)).join(' '));
}

console.log(`B. ${years} years of it, four ways`);
/** The robot is patient, and still wants its money back in four years. */
const PAYBACK = 48;
type Way = 'left alone' | 'run by the men' | 'carelessly' | 'well';
function play(way: Way, n: number): { net: number; gross: number; last: number; heat: number; mine: number } {
  const g = game('capo'), { w, c, pl, o } = g, vs = give(g, n), ids = vs.map((v) => v.id);
  pl.wealth = 4000;
  if (way === 'run by the men') ordersAll(c, 'build');
  let gross = 0, last = 0, heat = 0, m = 0;
  const spare = members(w, o).filter((x) => x.rank === 'associate' && !w.venues.some((q) => q.manager === x.id) && !isInside(w, x)).slice(0, 6); spare.forEach((x) => { x.capo = pl.id; });
  const from = w.day; let atLast = pl.wealth;
  if (way === 'well' || way === 'carelessly') for (const id of ids) houseAct(c, id, 'take');
  while (w.day - from < years * 365) {
    const day = w.day; w.player.ap = 6; if (day - from <= (years - 1) * 365) atLast = pl.wealth; w.pending = w.pending.filter((d) => d.kind.startsWith('house_'));
    for (const d of w.pending.slice()) resolveDecision(c, d.id, d.options.find((x) => !x.off)!.key);
    w.pending = []; w.player.room = undefined; w.player.talk = undefined; pl.prisonUntil = undefined; pl.inside = undefined;
    // the same places stay his throughout: this measures the running of them and not the wars
    for (const id of ids) { const v = w.venues.find((x) => x.id === id); if (v && v.owner !== o.id) claimVenue(c, v, o, true); if (v) { v.closedUntil = undefined; if (!isAlive(P(w, v.manager)) || P(w, v.manager)!.capo !== pl.id || isInside(w, P(w, v.manager)!)) { v.manager = crewMen(w, pl.id).find((x) => !isInside(w, x) && !Object.values(v.book?.posts ?? {}).includes(x.id))?.id ?? pl.id; } } }
    if (way === 'well') for (const id of ids) {
      const v = w.venues.find((x) => x.id === id); if (!v) continue;
      if (!v.book?.on) houseAct(c, id, 'take');
      const best = <T extends { d?: number; on?: boolean }>(xs: T[]) => xs.slice().sort((a, b) => (b.d ?? 0) - (a.d ?? 0))[0];
      let h = inHandView(w, id); if (!h || !h.on) continue;
      if (best(h.back).d! > 20) houseAct(c, id, 'back', String(best(h.back).key));
      if (best(h.crowd).d! > 30) houseAct(c, id, 'crowd', best(h.crowd).key);
      for (const p of h.posts) if (!p.who && p.open && p.men[0] && ((p.men[0].d ?? 0) > 0)) houseAct(c, id, 'post', p.key, p.men[0].ref.id);
      h = inHandView(w, id)!; const f = best(h.fits.filter((x) => (!x.grade || x.over) && !x.idle && !x.off)); if (f && f.d > 0 && f.cost < f.d * PAYBACK) houseAct(c, id, 'fit', f.key);
      if (best(h.terms).d! > 20) houseAct(c, id, 'term', best(h.terms).key);
      const sd = best(h.sides); if (sd && sd.d > 20) houseAct(c, id, 'side', sd.key);
      if (h.grow && !h.grow.off) houseAct(c, id, 'grow');
    }
    if (way === 'carelessly') for (const id of ids) { const v = w.venues.find((x) => x.id === id); if (v?.book?.on) { v.pace = 'squeeze'; v.book.back = 0; } }
    host.step(30);
    if (w.day === day) { w.pending = []; host.step(1); }
    if (Math.floor(w.day / 30) !== Math.floor(day / 30)) {
      m++;
      const t = ids.reduce((s, id) => s + (w.venues.find((x) => x.id === id)?.earned ?? 0), 0); gross += t; if (w.day - from > (years - 1) * 365) last += t / 12;
      heat += ids.reduce((s, id) => s + (w.venues.find((x) => x.id === id)?.heat ?? 0), 0) / ids.length;
    }
  }
  if (process.env.SHOW && way !== 'left alone') for (const id of ids) {
    const h = inHandView(w, id), v = w.venues.find((x) => x.id === id);
    if (h && v) console.log(`         ${h.name}, ${h.racket}, tier ${h.tier}, ${h.pct}%, ${h.fits.filter((f) => f.grade).length} in, ${h.grades} grades, cond ${h.cond} reg ${h.reg} back ${h.back.findIndex((x) => x.on)} till ${h.till} ${h.pace} heat ${Math.round(v.heat)}/${Math.round(w.hoodState[v.hood].heat)}: ${h.lines.map((l) => `${l.label} ${l.pct}`).join('; ')} | steward ${h.mgr?.level} ${h.mgr?.way}`);
  }
  return { gross: Math.round(gross / m), last: Math.round(last), heat: Math.round(heat / m), net: Math.round(pl.wealth), mine: Math.round((pl.wealth - atLast) / 12) };
}
const got = {} as Record<Way, ReturnType<typeof play>>;
const NUM = Number(process.argv[4] ?? 3), only = process.argv[5]?.split(',');
for (const way of ['left alone', 'run by the men', 'carelessly', 'well'] as Way[]) { if (only && !only.includes(way)) continue; got[way] = play(way, NUM); console.log(`       ${NUM} places ${way}: $${got[way].gross} a month, $${got[way].last} in the last year, heat ${got[way].heat}, he makes $${got[way].mine} a month by then and has $${got[way].net}`); }
if (only) process.exit(0);
const r = got.well.last / Math.max(1, got['left alone'].last), r2 = got['run by the men'].last / Math.max(1, got['left alone'].last);
say(r > 1.7 && r < 5.5, 'three places run well are worth a good many more left alone', `${r.toFixed(2)} times`);
say(r2 > 1.02 && r2 < r * 0.75, 'left to the men, they do better than nothing and worse than him', `${r2.toFixed(2)} times`);
say(got.carelessly.last < got['left alone'].last * 1.35, 'squeezing and mending nothing does not pay for long', `${(got.carelessly.last / Math.max(1, got['left alone'].last)).toFixed(2)} times`);
failures += report(slips);
console.log(failures ? `house: ${failures} problems` : 'house: all well');
process.exit(failures ? 1 : 0);
