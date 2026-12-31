// Gangs that go in with somebody bigger: the same gang, of each size, taken to the table by people of different sorts. Whoever bargains has to do
// better than whoever takes the first offer, a bigger name has to get more than a smaller one, and what was agreed has to be what happened.
// Then nobody is made in a street gang, and a book from before that was so is put right.
//   npx tsx src/headless/v2joining.ts [seed=4242] [tables=24]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { booksOpen, GANG_BOOKS, makeMan, petitionBar } from '../sim/family';
import { ctxOf, isAlive } from '../sim/world';
import { claimVenue } from '../sim/street';
import { rateOf } from '../sim/gripes';
import { has, me, members, mine, orgOf, orgs, P, perform, v2, venuesOf, zOf, type Outfit } from '../sim/v2/kit';
import { foundGang, setTier } from '../sim/v2/gangs';
import { dealOf, onProbation, strike } from '../sim/v2/affiliates';
import { fallOf } from '../sim/v2/high/fall';
import { doors, tableView } from '../sim/v2/joining/joining';
import { joiningOf, put, sitDown } from '../sim/v2/joining/talk';
import { isMade, worth } from '../sim/v2/joining/worth';
import type { Terms } from '../sim/v2/joining/types';
import { WANTS } from '../sim/talk/kit';
import { lint, report, type Slips } from './slips';
import type { Tier } from '../sim/v2/types';

installV2();
const [seed, many] = [4242, 24].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(); let bad = 0;
const ok = (yes: boolean, what: string, more = '') => { if (!yes) { bad++; if (bad < 25) console.log(`  NO  ${what}${more ? `: ${more}` : ''}`); } };
const words = (x: unknown): void => { if (typeof x === 'string') { if (/ .* .* /.test(x) && /^[A-Z"“$\d]/.test(x)) lint(slips, 'joining', x); else if (/undefined|NaN|\{/.test(x)) lint(slips, 'joining', x); } else if (Array.isArray(x)) x.forEach(words); else if (x && typeof x === 'object') Object.values(x).forEach(words); };
const base = new SimHost(); base.command({ c: 'new', opts: { seed, path: 'street', heritage: 'italian' } as never }); base.step(40); base.w!.pending = [];
const saved = JSON.stringify({ ...base.w!, idx: undefined });
const fresh = () => { const h = new SimHost(); h.load(JSON.parse(saved)); h.w!.pending = []; return h; };
/** Days go by, with every letter put away unread and every evening skipped. What came is handed back. */
function on(h: SimHost, days: number) {
  const told: { kind: string; title: string; text: string }[] = [], w = h.w!, to = w.day + days;
  for (let i = 0; i < days * 4 && w.day < to; i++) { h.step(5); told.push(...w.pending); w.pending = []; w.player.talk = undefined; w.player.room = undefined; if (w.player.rounds) w.player.rounds.halt = undefined; if (w.v2!.small) w.v2!.small.night = undefined; }
  ok(w.day >= to, 'the clock stopped', `${to - w.day} days short`); return told;
}
/** The player at the head of a gang of this size, as well known as this. */
function gang(h: SimHost, tier: Tier, name: number): Outfit {
  const w = h.w!, c = ctxOf(w), p = me(w), was = mine(w); if (was) { for (const q of members(w, was)) { q.outfitId = null; q.rank = 'none'; q.capo = undefined; } was.dissolved = w.day; delete v2(w).orgs[was.id]; }
  const o = foundGang(c, { hood: p.hood, tier: tier === 2 ? 3 : tier, boss: p, n: [0, 34, 18, 9, 5][tier], cash: [0, 9000, 3000, 700, 90][tier], places: [0, 9, 5, 2, 1][tier] }); if (tier === 2) setTier(c, o, 2);
  while (venuesOf(w, o).length < [0, 9, 5, 2, 1][tier]) { const v = w.venues.find((x) => x.owner === undefined); if (!v) break; claimVenue(c, v, o, true); }
  const g = orgOf(w, o); g.presence = name; g.word = name; w.pending = []; p.wealth = 500; p.standing = 30; p.born = w.day - 29 * 365; return o;
}
const BIG: Partial<Terms> = { place: 'capo', made: 10, keep: 20, crew: true, box: 0, cut: 15, years: 0 };
const PLAYERS: Record<string, (h: SimHost) => void> = {
  /** Asks for the moon every time, until he's thrown out. */
  greedy: (h) => { for (let i = 0; i < 12 && joiningOf(h.w!)?.stage === 'talking'; i++) { words(tableView(zOf(ctxOf(h.w!)))); put(ctxOf(h.w!), BIG); } },
  /** Takes whatever comes back first. */
  meek: (h) => { put(ctxOf(h.w!), { place: 'soldier', made: 0, keep: 1, crew: true, box: 100, years: 2 }); if (joiningOf(h.w!)?.his) perform(ctxOf(h.w!), 'jn.take:0'); },
  /** Listens, says what there is to say, starts high, and comes down. */
  careful: (h) => {
    const c = ctxOf(h.w!), w = h.w!; for (const i of [0, 3, 4, 1]) perform(c, `jn.say:${i}`);
    let t: Terms = tableView(zOf(c), { ...BIG, box: 50, years: 1, cut: 25 })?.talk?.t as Terms;
    for (let i = 0; i < 60 && joiningOf(w)?.stage === 'talking'; i++) {
      const j = joiningOf(w)!, v = tableView(zOf(c), t)!.talk!; words(v); ok(!('luck' in v) && !JSON.stringify(v).includes('"luck"'), 'the page says what he keeps to himself');
      if (v.p >= 0.6) { put(c, t); continue; } if (j.mood < 30 && j.his) { perform(c, 'jn.take:0'); break; }
      const next = { ...t }; if (next.made > 2) next.made -= 2; else if (next.keep > 1) next.keep--; else if (next.box < 100) next.box += 50; else if (next.years < 2) next.years++; else if (next.made) next.made--; else if (next.place === 'capo') { next.place = 'soldier'; next.made = 2; next.years = 1; next.box = 50; } else if (next.keep) next.keep--; else if (next.crew) next.crew = false; else { put(c, t); if (joiningOf(w)?.his) perform(c, 'jn.take:0'); break; } t = tableView(zOf(c), next)!.talk!.t;
    }
  },
};
const got: Record<string, number> = {}, names: Record<string, Record<string, number>> = {};
for (const [size, tier, name] of [['corner boys', 4, 12], ['a street gang', 3, 26], ['a loud gang', 3, 48], ['a street outfit', 2, 52], ['a strong outfit', 2, 78]] as const) for (const [who, play] of Object.entries(PLAYERS)) {
  const ends: Record<string, number> = {}; let sum = 0, made = 0, n = 0, w0 = 0;
  for (let i = 0; i < many; i++) {
    const h = fresh(), w = h.w!, c = ctxOf(w); for (let k = 0; k < i; k++) c.rng.next(); const o = gang(h, tier, name), p = me(w), ds = doors(zOf(c)); ok(ds.length > 0, 'nobody to ask', size); if (!ds.length) continue;
    const to = ds[i % ds.length], pay = i % 3 === 0 ? ds[(i + 1) % ds.length] : i % 3 === 1 ? to : undefined; if (pay) strike(c, o, pay, { depth: 'record', cut: 0.17, leash: 60 });
    const sworn = members(w, o).filter((q) => isMade(w, q)).map((q) => q.id), men = members(w, o).map((q) => q.id), doorsHeld = venuesOf(w, o).map((v) => ({ id: v.id, racket: v.racket })), had = o.cash + p.wealth;
    if (i % 2) { w.player.ap = 12; perform(c, `jn.ask:${to.id}`); } else sitDown(c, to, 'lunch'); const j = joiningOf(w); ok(!!j, 'nobody sat down', size); if (!j) continue;
    words(tableView(zOf(c))); w0 += worth(w, o, to, P(w, j.who)); play(h); const v = tableView(zOf(c)); words(v); if (j.stage === 'talking') { ok(false, 'it never ends', `${size}, ${who}`); continue; }
    ends[j.stage === 'over' ? 'nothing' : j.last!.place] = (ends[j.stage === 'over' ? 'nothing' : j.last!.place] ?? 0) + 1;
    if (j.stage === 'over') { ok(!o.dissolved && p.rank === 'boss' && mine(w) === o, 'he walked away and lost it all the same'); } else {
      const t = j.last!; n++; made += t.made; ok(mine(w) === to && !!o.dissolved, 'they never went in'); ok(p.rank === t.place, 'not the place that was agreed', `${p.rank}, ${t.place}`);
      if (t.place !== 'associate') ok(isMade(w, p) && (to.kind !== 'family' || has(p, 'made')), 'he was never made');
      ok(sworn.every((id) => isMade(w, P(w, id)!)), 'a made man was unmade'); const now = men.filter((id) => !sworn.includes(id) && id !== p.id && isMade(w, P(w, id)!)).length; ok(now === t.made, 'the wrong number were made', `${now}, not ${t.made}`);
      const others = men.filter((id) => id !== p.id).map((id) => P(w, id)!); if (t.place === 'capo') ok(others.every((q) => q.capo === p.id), 'his crew isn\'t his'); else ok(p.capo !== undefined && P(w, p.capo)?.rank === 'capo' || !members(w, to).some((q) => q.rank === 'capo'), 'he answers to nobody');
      const kept = doorsHeld.filter((d) => { const x = w.venues[d.id] ?? w.venues.find((q) => q.id === d.id)!; return x.owner === to.id && x.manager !== undefined && men.includes(x.manager); }).length; ok(kept === t.keep, 'the wrong number of places', `${kept}, not ${t.keep}`);
      if (t.place === 'capo') ok(Math.abs(rateOf(to, p.id) * 100 - t.cut) < 0.6, 'not the cut that was agreed', `${rateOf(to, p.id)}, ${t.cut}`);
      ok(p.wealth <= had + 1, 'money out of nowhere'); ok(t.years === 0 || others.some((q) => onProbation(w, q.id)), 'nobody is on probation'); ok(!dealOf(w, o.id), 'he still pays somebody');
      sum += { associate: 0, soldier: 22, capo: 48 }[t.place] + (t.made + t.keep) * 2.6 + [10, 4, 0, -4][t.years] + (t.crew ? 3 : 0);
    }
    perform(c, 'jn.done:0'); ok(!joiningOf(w), 'the table is still laid');
    if (i < 3) { w.pending = []; on(h, 35); ok(isAlive(me(w)) ? !fallOf(w) : true, 'they called it a fall'); }
  }
  got[`${size}/${who}`] = n ? sum / many : 0; names[`${size}/${who}`] = ends;
  console.log(`  ${size.padEnd(16)} ${who.padEnd(8)} brings ${String(Math.round(w0 / many)).padStart(3)}  ${Object.entries(ends).map(([k, x]) => `${k} ${x}`).join(', ').padEnd(40)} made ${(made / Math.max(1, n)).toFixed(1)}, worth ${(sum / Math.max(1, n)).toFixed(0)}`);
}
for (const s of ['a street gang', 'a loud gang', 'a street outfit', 'a strong outfit']) ok(got[`${s}/careful`] > got[`${s}/meek`], 'bargaining is worth nothing', s);
ok((names['a strong outfit/careful'].capo ?? 0) > many * 0.6, 'a strong outfit hardly ever gets its crew'); ok((names['corner boys/careful'].capo ?? 0) === 0, 'corner boys came in with a capo');

// ---- nobody is made in a street gang
{
  const h = fresh(), w = h.w!, c = ctxOf(w), o = gang(h, 3, 30), p = me(w), men = members(w, o).filter((q) => q.id !== p.id), a = men[0];
  a.born = w.day - 30 * 365; a.standing = 40; ok(!booksOpen(w, o), 'a street gang has books'); ok(petitionBar(w, o, { kind: 'made', a: a.id }) === GANG_BOOKS, 'he can be made at the Sunday table'); ok(WANTS.button.gen!(w, a, p) === undefined, 'he wants to be made in a street gang');
  // the book of somebody who made men there before
  for (const q of men.slice(0, 2)) makeMan(c, o, q, p); const real = men[2]; real.rank = 'soldier'; real.traits.push('made'); delete (v2(w) as { joining?: unknown }).joining; w.pending = [];
  const again = new SimHost(); again.load(JSON.parse(JSON.stringify({ ...w, idx: undefined }))); const told = on(again, 40); const w2 = again.w!, o2 = w2.outfits[o.id], n = men.slice(0, 2).map((q) => P(w2, q.id)!).filter((q) => isAlive(q) && q.outfitId === o2.id);
  if (process.env.READ) console.log(o2.kind, orgOf(w2, o2).tier, w2.day - w.day, n.map((q) => [q.rank, q.traits.join()]), told.map((d) => d.title));
  ok(n.every((q) => q.rank === 'associate'), 'an old book still has made men in a street gang'); const r = P(w2, real.id)!; ok(!isAlive(r) || r.outfitId !== o2.id || r.rank === 'soldier', 'somebody with the oath lost it');
  ok(told.some((d) => /street gang/.test(d.title)) || n.length === 0, 'nobody told him'); for (const d of told) { lint(slips, d.kind, d.title); lint(slips, d.kind, d.text); }
  const h3 = fresh(), o3 = gang(h3, 2, 55); ok(booksOpen(h3.w!, o3) || !!h3.w!.commission, 'a street outfit can\'t make men');
}
// ---- made in a proper outfit, he's made for good: it goes with him when he starts his own gang, whatever his people are
{
  const h = fresh(), w = h.w!, c = ctxOf(w), p = me(w); p.traits = p.traits.filter((t) => t !== 'made'); const big = orgs(w, 1, 2).find((x) => x.heritage !== p.heritage && x.boss !== undefined && x.id !== p.outfitId)!;
  makeMan(c, big, p, P(w, big.boss)!); ok(!has(p, 'made'), 'the test proves nothing: he has it already'); const o = gang(h, 3, 30);
  on(h, 40); const q = me(h.w!); ok(q.id !== p.id || (has(q, 'made') && q.outfitId === o.id), 'the oath did not follow him into his own gang');
  const lad = members(w, o).find((x) => x.id !== p.id && !has(x, 'made')); if (lad) { makeMan(c, o, lad, p); on(h, 40); ok(!has(lad, 'made'), 'a street gang gave somebody the oath'); }
}
// ---- and the city's own gangs: nobody comes to be made while he is in one
{
  const h = fresh(), w = h.w!; on(h, 720); const odd = orgs(w, 3, 4).filter((o) => o.kind === 'gang').flatMap((o) => members(w, o)).filter((q) => q.rank === 'soldier' && !has(q, 'made')); ok(odd.length === 0, 'made in a street gang', String(odd.length));
}
bad += Number(report(slips)) || 0; console.log(bad ? `NOT ALL RIGHT (${bad})` : 'all right'); process.exit(bad ? 1 : 0);
