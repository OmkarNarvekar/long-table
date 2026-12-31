// Supply lines (sim/supply/). Sets up a line by hand and tries everything that can be done to one, then plays the same six places wide and
// deep and compares what came in.
// Usage: npx tsx src/headless/supply.ts [seed=4242] [years=3]
import { SimHost } from '../sim/host';
import { claimVenue, usualGross } from '../sim/street';
import { houseAct, inHandView, handsFor } from '../sim/house';
import { attention, comesOut, cutAt, jointParts, lineAt, linesOf, lineTotal, place, supplyMonthly, undercut } from '../sim/supply/line';
import { supplyAct } from '../sim/supply/acts';
import { placeLine, supplyView, type SupplyView } from '../sim/supply/view';
import { CARGO, FAMOUS, JOINT, LINKS, linkOf } from '../sim/data/links';
import { RACKETS, RACKET_KEYS } from '../sim/data/rackets';
import { FITS } from '../sim/data/houses';
import { afterRaid } from '../sim/places/raided';
import { members } from '../sim/outfits';
import type { RacketKind, Venue } from '../sim/types';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 3);
let failures = 0; const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) { lint(slips, where, s); if (process.env.READ) console.log(`     [${where}] ${s}`); } return s ?? ''; };

/** A boss with his own six places, all in one neighbourhood and small, running whatever is asked. */
function game(trades: RacketKind[], tier = 1) {
  const host = new SimHost(); host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!, pl = w.people[w.player.charId], o = Object.values(w.outfits).filter((x) => x.kind === 'family')[0];
  const old = o.boss !== undefined ? w.people[o.boss] : undefined; if (old) old.rank = 'capo';
  pl.outfitId = o.id; o.boss = pl.id; pl.rank = 'boss'; pl.wealth = 20000; pl.skills.acumen = 9; pl.cheat = { immortal: true }; w.player.ap = 60; w.idx = undefined as never;
  host.command({ c: 'load', world: JSON.parse(JSON.stringify({ ...w, idx: undefined })) });
  const w2 = host.w!, c2 = host.c!, p2 = w2.people[pl.id], o2 = w2.outfits[o.id]; void c;
  const hood = [...w2.hoods].sort((a, b) => w2.venues.filter((v) => v.hood === b.id && v.kind !== 'pier').length - w2.venues.filter((v) => v.hood === a.id && v.kind !== 'pier').length)[0].id;
  const vs = w2.venues.filter((v) => v.hood === hood && v.kind !== 'track').slice(0, trades.length);
  vs.forEach((v, i) => { claimVenue(c2, v, o2, true); v.racket = trades[i]; v.tier = tier; v.manager = p2.id; v.kind = RACKETS[trades[i]].hosts[0]; v.heat = 0; });
  w2.player.auto = false; w2.pending = [];
  return { host, w: w2, c: c2, pl: p2, o: o2, vs };
}
function readPage(v: SupplyView) {
  for (const l of v.lines) {
    read('line', l.name); read('fame', l.fame); for (const j of l.joints) { read('joint', `${j.line}.`); for (const p of j.parts) { read('part', p.t); read('part', p.tip); } }
    for (const x of l.joins) { read('join', `${x.line}.`); read('join', x.off); } for (const x of l.turns) read('turn', `Turn ${x.name} from ${x.now} to ${x.to}. ${x.line}.`); for (const x of l.seen) read('seen', `${x.hood}, ${x.name}, could run ${x.to}. ${x.whose}`);
    for (const x of l.ways) read('way', x.hint); read('load', l.load.off);
  }
}

console.log('A. What there is to join');
say(LINKS.every((l) => RACKET_KEYS.includes(l.a) && RACKET_KEYS.includes(l.b) && l.a !== l.b) && new Set(LINKS.map((l) => [l.a, l.b].sort().join())).size === LINKS.length, 'every pair is written once, and one way', `${LINKS.length} pairs`);
say(RACKET_KEYS.every((r) => LINKS.some((l) => l.a === r || l.b === r)), 'every trade goes with something');
say(LINKS.every((l) => RACKETS[l.a].stills || RACKETS[l.a].from <= RACKETS[l.b].to && RACKETS[l.b].from <= RACKETS[l.a].to), 'and both of them in the same years');
say(FAMOUS.every((f) => f.trades.every((t, i) => !i || linkOf(f.trades[i - 1], t)) && Math.max(...f.trades.map((t) => RACKETS[t].from)) <= Math.min(...f.trades.map((t) => RACKETS[t].to))), 'every line with a name can be built');
say(Object.values(CARGO).every((x) => x.rooms.every((f) => !!FITS[f])), 'every room for it can be put in');
for (const l of LINKS) read('link', `${l.line}.`); for (const f of FAMOUS) read('fame', f.desc);

console.log('B. One line, and everything that can be done to it');
{
  const g = game(['protection', 'numbers', 'bookmaking', 'loansharking', 'vending', 'gambling']), { w, c, pl, vs } = g, [a, b, d, e, f] = vs.map((v) => v.id);
  const act = (k: string, arg?: string) => { w.player.ap = 60; return read(k.split(':')[0], supplyAct(c, k, arg)); };
  const alone = usualGross(w, vs[0]); readPage(supplyView(w)); const st = supplyView(w).starts;
  say(st.length > 0 && st.every((x) => x.gain > 0), 'the page says what could be joined, and what it is worth', st.map((x) => `${x.from} to ${x.to} +$${x.gain}`).join(', '));
  act(`join:${a}:${b}`); say(linesOf(w).length === 1 && !!vs[0].book?.on && !!vs[1].book?.on && attention(w) === 1, 'two joined are in hand, for one place\'s worth of attention');
  act(`join:${a}:${f}`); say(linesOf(w)[0].v.length === 2, 'one place sends to one other');
  act(`join:${d}:${e}`); act(`join:${b}:${d}`); say(linesOf(w).length === 1 && linesOf(w)[0].v.join() === [a, b, d, e].join() && attention(w) === 2, 'two lines joined are one line');
  act(`join:${e}:${a}`); say(linesOf(w)[0].v.length === 4, 'and it never goes round in a circle');
  const l = linesOf(w)[0], fresh = supplyView(w).lines[0]; readPage(supplyView(w)); read('its page', placeLine(w, b)?.line?.name);
  say(fresh.fame !== undefined, 'a line that people talk about', fresh.name);
  const men = supplyView(w).lines[0].joints.map((j) => j.men[0]); say(men.every((m) => !!m), 'somebody could carry it');
  act(`carry:${l.id}:0`, String(men[0]?.ref.id)); say(l.j[0].who === men[0]?.ref.id && supplyView(w).lines[0].joints[0].pct >= fresh.joints[0].pct, 'and does', `${fresh.joints[0].pct}% to ${supplyView(w).lines[0].joints[0].pct}%`);
  const t0 = lineTotal(w, l); houseAct(c, a, 'fit', 'counting'); const t1 = lineTotal(w, l); houseAct(c, a, 'fit', 'counting'); const t2 = lineTotal(w, l); say(t1 > t0 && t2 > t1, 'a counting room counts on a joint, and so does doing it over', [t0, t1, t2].map((x) => x.toFixed(2)).join(' '));
  l.j.forEach((x) => { x.run = 24; }); vs.slice(0, 4).forEach((v) => { v.book!.reg = 75; v.book!.cond = 70; });
  const now = usualGross(w, vs[0]); say(now > alone * 4, 'protection at the head of a good line is worth having', `$${Math.round(alone)} alone, $${Math.round(now)} on it`);
  { const h = inHandView(w, a)!; const s = h.lines.reduce((n, x) => n + x.pct, 0); say(h.lines.some((x) => x.label === fresh.name) && Math.abs(h.take - now) < 60, 'and its own page says so', `${s}%`); }
  { // the one that looks after the others: a counting room in it is worth more to them than one of their own
    const b0 = vs[0].book!, had = { fit: b0.fit, grade: b0.grade }, with_ = (n: number) => { b0.fit = n ? ['counting'] : []; b0.grade = n > 1 ? { counting: n } : undefined; return vs.slice(1, 4).map((v) => usualGross(w, v)); };
    const none = with_(0), d = inHandView(w, a)!.fits.find((x) => x.key === 'counting')!.d, five = with_(5), up = five.map((n, i) => Math.round((n / none[i] - 1) * 100));
    const cv = supplyView(w).lines[0].cover!; readPage(supplyView(w));
    vs[1].book!.fit = ['counting']; vs[1].book!.grade = { counting: 5 }; const both = usualGross(w, vs[1]); b0.fit = []; b0.grade = undefined; const own = usualGross(w, vs[1]); vs[1].book!.fit = []; vs[1].book!.grade = undefined;
    say(up.every((n) => n >= 27) && cv.n === 27 && d > 0, 'a counting room at grade 5 in the protection lifts all of the others', `${up.map((n) => `+${n}%`).join(', ')}, $${cv.worth} a month; the first one is shown as worth $${d}`);
    say(both > own * 1.25 && own - none[0] < five[0] - none[0], 'on top of one of their own, and by more than that', `$${Math.round(none[0])} with neither, $${Math.round(own)} with its own, $${Math.round(five[0])} looked after, $${Math.round(both)} with both`);
    b0.fit = had.fit; b0.grade = had.grade;
  }
  act(`way:${l.id}`, 'under'); const near = w.venues.find((v) => v.owner !== undefined && v.owner !== pl.outfitId && undercut(w, v) < 1); say(l.way === 'under', 'it can undercut other people', near ? `${near.name}` : 'nobody near'); act(`way:${l.id}`, 'sell'); act(`way:${l.id}`, 'keep');
  let through = 0, lost = 0, net = 0, put = 0; for (let i = 0; i < 40; i++) { l.rest = undefined; pl.wealth = 20000; vs.forEach((v) => { v.heat = 0; }); act(`load:${l.id}`); const n = pl.wealth; let k = 0; while (l.load && k++ < 9) { readPage(supplyView(w)); act(i % 5 === 4 && l.load.at === 1 ? `sell:${l.id}` : `send:${l.id}`); } net += pl.wealth - 20000; put += 20000 - n; if (pl.wealth > n) through++; else lost++; }
  say(through > 4 && lost > 2, 'a big load gets through or it doesn\'t', `${through} sold, ${lost} lost, ${Math.round(net / put * 100)}% on the money`);
  l.rest = undefined; pl.wealth = 20000; act(`load:${l.id}`); say(!!l.load && read('no', supplyAct(c, `cut:${l.id}:0`)).includes('on the road'), 'and nothing is taken apart while it is out'); l.load = undefined;
  w.outfits[pl.outfitId!].boss = pl.id; l.j[1].run = 20; const heat = vs[2].heat; l.j[1].who = undefined; afterRaid(c, vs[1]); say(l.j[1].run === 10 && vs[2].heat > heat, 'a raid is followed to the next door');
  vs[1].closedUntil = w.day + 60; say(jointParts(w, l, 0).length === 0 && jointParts(w, l, 1).length === 0 && jointParts(w, l, 2).length > 0, 'a padlock stops what goes in and out of it, and nothing else'); vs[1].closedUntil = undefined;
  comesOut(w, b); say(linesOf(w).length === 1 && linesOf(w)[0].v.join() === [d, e].join() && !lineAt(w, a), 'a place that comes out leaves the rest standing');
  act(`join:${a}:${b}`); act(`join:${b}:${d}`); vs[2].racket = 'fish'; supplyMonthly(c); say(linesOf(w).every((x) => x.v.every((id, i) => !i || !!linkOf(place(w, x.v[i - 1])!.racket, place(w, id)!.racket))), 'another trade breaks it where it no longer fits', `${linesOf(w).length} left`);
  houseAct(c, a, 'leave'); say(!lineAt(w, a), 'and letting a place tick over takes it out'); cutAt; JSON.parse(JSON.stringify(w.player.supply ?? {}));
}

console.log(`C. ${years} years, wide and deep`);
type How = 'left alone' | 'wide' | 'deep';
function play(how: How, trades: RacketKind[]) {
  const g = game(trades), { host, w, c, pl, o, vs } = g, ids = vs.map((v) => v.id), from = w.day; let last = 0, spent = 0, first = 0;
  while (w.day - from < years * 365) {
    const y = (w.day - from) / 365; w.player.ap = 60; w.pending = []; w.player.room = undefined; w.player.talk = undefined; pl.prisonUntil = undefined; pl.inside = undefined; pl.outfitId = o.id; pl.rank = 'boss'; o.boss = pl.id; o.mattresses = undefined; w.player.auto = false; w.player.delegate = {};
    vs.forEach((v, i) => { const x = place(w, v.id) ?? v; if (!w.venues.includes(x)) w.venues.push(x); if (x.owner !== o.id) claimVenue(c, x, o, true); if (x.racket !== trades[i]) x.racket = trades[i]; x.closedUntil = undefined; x.manager = pl.id; });
    if (how !== 'left alone') {
      if (how === 'deep') for (let i = 0; i + 1 < ids.length; i++) if (linkOf(trades[i], trades[i + 1]) && !lineAt(w, ids[i])?.v.includes(ids[i + 1])) supplyAct(c, `join:${ids[i]}:${ids[i + 1]}`);
      for (const v of vs) { if (!v.book?.on && attention(w) < handsFor(pl)) houseAct(c, v.id, 'take'); if (!v.book?.on) continue; v.book.back = 2; }
      // the same money goes into the places either way: so much a year, into whatever the page says is best
      while (spent < 2500 * (y + 1)) {
        const best = vs.flatMap((v) => (v.book?.on ? inHandView(w, v.id)!.fits.filter((f) => !f.idle && (!f.grade || f.over) && f.d > 0).map((f) => ({ v, f })) : [])).sort((p, q) => q.f.d / q.f.cost - p.f.d / p.f.cost)[0];
        if (!best) break; pl.wealth = Math.max(pl.wealth, 20000); houseAct(c, best.v.id, 'fit', best.f.key); spent += best.f.cost;
      }
      for (const l of linesOf(w)) l.j.forEach((x, i) => { if (x.who === undefined) { const m = supplyView(w).lines.find((q) => q.id === l.id)!.joints[i].men[0]; if (m) supplyAct(c, `carry:${l.id}:${i}`, String(m.ref.id)); } });
    }
    const m = Math.floor(w.day / 30); host.step(30); if (Math.floor(w.day / 30) === m) continue;
    const t = vs.reduce((n, v) => n + (v.earned ?? 0), 0); if (y < 1) first += t / 12; if (y > years - 1) last += t / 12;
  }
  void members;
  return { first: Math.round(first), last: Math.round(last), each: vs.map((v) => `${trades[vs.indexOf(v)]} ${Math.round(v.earned ?? 0)}`).join(', ') };
}
for (const trades of [['protection', 'numbers', 'bookmaking', 'loansharking'], ['protection', 'numbers', 'bookmaking', 'loansharking', 'hijacking', 'garment']] as RacketKind[][]) {
  const got = (['left alone', 'wide', 'deep'] as How[]).map((h) => [h, play(h, trades)] as const);
  for (const [h, r] of got) console.log(`       ${trades.length} places ${h}: $${r.first} a month in the first year, $${r.last} in the last: ${r.each}`);
  const x = got[2][1].last / got[1][1].last; say(x > 1.3 && x < 3.5, 'the same places, joined up, are worth a good deal more', `${x.toFixed(2)} times`);
}
failures += report(slips);
console.log(failures ? `supply: ${failures} problems` : 'supply: all well');
process.exit(failures ? 1 : 0);
