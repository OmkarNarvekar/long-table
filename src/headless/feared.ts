// The men who hold a place, and what comes of crossing one. Part A sets the city's names and reads them; part B crosses each kind of
// man as the player and answers every letter every way; part C gives the player each place and uses everything that comes with it.
// Usage: npx tsx src/headless/feared.ts [seed=4242] [years=2]
import { SimHost } from '../sim/host';
import { closeReckoning, holdsPlace, reckoningWith, seatView } from '../sim/feared';
import { shortList } from '../sim/fearedletters';
import { threadsOf } from '../sim/threads';
import { threadsView } from '../sim/threads/view';
import { orgView } from '../sim/orgview';
import { crewMen, isPicked, pickable, placeField, placeWhy, wantsChair } from '../sim/crews';
import { raise, resolveDecision } from '../sim/events';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { dossier } from '../sim/view';
import { performAction } from '../sim/player';
import { age, isAlive, isInside, remember } from '../sim/world';
import { VERBS } from '../sim/approaches';
import { murder } from '../sim/acts';
import { lint, report, type Slips } from './slips';
import type { Person, Rank } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 2);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined | void) => { if (s) lint(slips, where, s); return s ?? ''; };

const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
{ const w = host.w!; w.player.auto = true; run(years * 365); w.player.auto = false; }
const base = JSON.stringify({ ...host.w!, idx: undefined });
/** So many days, whatever letters stop the clock on the way. They are put aside unread. */
function run(days: number) { const w = host.w!, to = w.day + days; for (let i = 0; i < days * 2 && w.day < to; i++) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; host.step(to - w.day); } w.pending = []; }
/** A clean copy of the same city, with the player in the place asked for. */
function game(rank: Rank) {
  host.command({ c: 'load', world: JSON.parse(base) });
  const w = host.w!, c = host.c!, pl = w.people[w.player.charId];
  if (pl.outfitId === null) pl.outfitId = Number(Object.keys(w.outfits).find((k) => !w.outfits[Number(k)].dissolved && w.outfits[Number(k)].kind === 'family'));
  const o = w.outfits[pl.outfitId!];
  if (o.boss === pl.id) { o.boss = members(w, o).find((p) => p.id !== pl.id && p.rank !== 'associate')!.id; w.people[o.boss!].rank = 'boss'; }
  pl.rank = 'soldier'; pl.wealth = 30000; pl.standing = 50; pl.cheat = { immortal: true };
  if (!pl.traits.includes('made')) pl.traits.push('made');
  if (rank === 'boss') { w.people[o.boss!].rank = 'capo'; o.boss = pl.id; pl.rank = 'boss'; }
  else if (rank !== 'soldier') { for (const q of members(w, o)) if (q.rank === rank && rank !== 'capo') q.rank = 'capo'; fillSeat(c, o, rank, pl, true); }
  assignCrews(c, o);
  pl.seat = undefined; w.player.auto = false; w.pending = []; w.reckonings = [];
  run(35);                             // the month turns, and he gets his name
  w.player.ap = 60;
  return { w, c, pl, o };
}

console.log('A. names');
{
  const { w } = game('soldier');
  const all = Object.values(w.people).filter((p) => isAlive(p) && holdsPlace(p));
  const n = (t: string) => all.filter((p) => p.seat?.temper === t).length;
  say(all.length > 10 && all.every((p) => p.seat), 'every capo, underboss and consigliere has a name', `${all.length}: ${n('terror')} terrors, ${n('steady')} steady, ${n('easy')} easy`);
  for (const p of all) { const v = seatView(w, p, 3)!; for (const s of [v.said, v.truth, v.last, v.behind]) read('page', s); }
  const few = Object.values(w.people).filter((p) => isAlive(p) && isPicked(w, p));
  const lots = all.filter((p) => p.rank !== 'capo').map((p) => crewMen(w, p.id).length);
  say(few.length > 0 && lots.every((x) => x <= 4), 'the seconds have their picked men, never more than four', lots.join(' '));
  say(few.every((p) => p.rank === 'soldier' && p.id !== w.player.charId ? p.traits.includes('made') || w.outfits[p.outfitId!].kind !== 'family' : true), 'every picked man is a made man', `${few.length}, standing ${few.map((p) => Math.round(p.standing)).join(' ')}`);
  const men = Object.values(w.people).filter((p) => isAlive(p) && p.rank === 'soldier'), up = men.filter((p) => wantsChair(w, p)).length;
  say(up > men.length * 0.25 && up < men.length * 0.9, 'some soldiers want a chair and some do not', `${up} of ${men.length}`);
  for (const p of few.slice(0, 3)) read('picked', dossier(w, p.id)?.picked);
}

console.log('B. crossing one');
let letters = 0, opened = 0; const seen = new Set<string>();
for (const rank of ['capo', 'underboss', 'consigliere'] as Rank[]) for (const home of [true, false]) for (const temper of ['terror', 'easy'] as const) {
  for (let route = 0; route < 6; route++) {
    const { w, c, pl } = game('soldier');
    const by = Object.values(w.people).find((p) => isAlive(p) && p.rank === rank && p.seat && !isInside(w, p) && p.houseId !== pl.houseId && (p.outfitId === pl.outfitId) === home);
    if (!by) continue;
    by.seat!.temper = temper; by.seat!.word = 74;
    remember(w, by.id, pl.id, { kind: 'humiliation', act: 'insulted', w: 30 });
    if (temper === 'terror' && route === 5 && !home) { murder(c, pl, by, {}); for (const r of w.reckonings ?? []) if (r.dead) r.due = w.day; }
    const until = w.day + 210; let met = false;
    for (let i = 0; i < 60 && w.day < until; i++) {
      const open = !!reckoningWith(w, by.id, pl.id) || (w.reckonings ?? []).some((r) => r.dead && !r.end);
      if (open) met = true; else if (met) break;
      w.player.room = undefined; w.player.talk = undefined;
      host.step(31);                    // the clock stops at every letter, so this is often only a few days
      for (const d of [...w.pending]) {
        read(d.kind, d.title); read(d.kind, d.text);
        for (const o of d.options) { read(d.kind, o.label); read(d.kind, o.hint); }
        const open = d.options.filter((o) => !o.off);
        if (d.kind.startsWith('feared_')) { letters++; seen.add(d.kind); }
        // hold out to the end on some routes, and settle at each step on others
        const key = d.kind.startsWith('feared_') && d.kind !== 'feared_last' && route >= 3 ? open.find((o) => ['ignore', 'refuse', 'defy'].includes(o.key))?.key ?? open[0].key : open[Math.min(route % 3 + (d.kind === 'feared_last' ? route % 2 * 2 : 0), open.length - 1)].key;
        read(d.kind, resolveDecision(c, d.id, key) as string | undefined);
      }
      w.pending = [];
    }
    if (met) opened++;
    const r = reckoningWith(w, by.id, pl.id); if (r) closeReckoning(w, r, 'nothing');
  }
}
say(['feared_warning', 'feared_price', 'feared_due', 'feared_last'].every((k) => seen.has(k)), 'warning, price, reckoning and the last word all come', `${opened} opened, ${letters} letters: ${[...seen].join(', ')}`);

console.log('B2. being asked');
for (const k of ['yes', 'no']) {
  for (const seat of ['capo', 'underboss', 'consigliere'] as Rank[]) {
    const { w, c, pl, o } = game('soldier');
    raise(c, 'seat_offer', { seat, boss: o.boss! });
    const d = w.pending.find((x) => x.kind === 'seat_offer')!;
    read('offer', d.title); read('offer', d.text); for (const q of d.options) { read('offer', q.label); read('offer', q.hint); }
    read('offer', resolveDecision(c, d.id, k) as string | undefined);
    say((pl.rank === seat) === (k === 'yes'), `${k} to ${seat}`, pl.rank);
  }
  for (const seat of ['underboss', 'consigliere'] as Rank[]) {
    const { w, c, pl, o } = game('soldier');
    const sits = () => members(w, o).find((p) => p.rank === seat && p.houseId !== pl.houseId);
    if (!sits()) { const q = members(w, o).find((p) => p.rank !== 'boss' && p.rank !== 'associate' && p.id !== pl.id && p.houseId !== pl.houseId); if (q) fillSeat(c, o, seat, q, true); }
    const by = sits();
    pl.born -= Math.max(0, 25 - age(w, pl)) * 365;
    if (!by || !pickable(w, pl)) { console.log(`  --   no ${seat} to ask him`); continue; }
    raise(c, 'picked_offer', { by: by.id });
    const d = w.pending.find((x) => x.kind === 'picked_offer')!;
    read('offer', d.title); read('offer', d.text); for (const q of d.options) { read('offer', q.label); read('offer', q.hint); }
    read('offer', resolveDecision(c, d.id, k) as string | undefined);
    say(isPicked(w, pl) === (k === 'yes'), `${k} to the ${seat}'s few`);
  }
}

console.log('C. holding the place');
const used = new Set<string>();
for (const rank of ['capo', 'underboss', 'consigliere', 'boss'] as Rank[]) {
  const { w, c, pl, o } = game(rank);
  say(rank === 'boss' || !!pl.seat, `the player as ${rank} has a name`, pl.seat ? `${Math.round(pl.seat.word)}` : '');
  if (rank === 'boss') {
    say(shortList(w, o, 'underboss').length > 1, 'the boss has a short list');
  }
  const v = VERBS.filter((x) => ['place', 'picked', 'second'].includes(x.key));
  const folk = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && p.id !== pl.id && !isInside(w, p) && p.houseId !== pl.houseId && (p.outfitId === o.id || p.outfitId !== null || p.wealth > 300));
  for (const verb of v) for (const opt of verb.opts) {
    let n = 0;
    for (const t of folk as Person[]) {
      if (n >= 6) break;
      if (!isAlive(t) || t.outfitId === null && opt.key === 'summon') continue;
      w.player.ap = 60; w.player.seatUsed = undefined; w.player.cool = {}; if (opt.key === 'vow') w.player.vow = undefined;
      const a = dossier(w, t.id)?.actions.find((y) => y.key === verb.key)?.opts?.find((y) => y.key === opt.key);
      if (a) { read('action', a.label); read('action', a.hint); read('action', a.reason); }
      if (!a?.enabled) continue;
      const r = performAction(c, verb.key, t.id, opt.key) as { ok: boolean; text: string };
      if (r?.ok) { n++; used.add(opt.key); read(`did ${opt.key}`, r.text); }
    }
  }
  if (pl.seat) { for (const s of Object.values(seatView(w, pl, 3)!)) if (typeof s === 'string') read('mine', s); say(rank === 'capo' || crewMen(w, pl.id).length <= 4, `the player's own men as ${rank}`, `${crewMen(w, pl.id).length}`); }
}
const want = VERBS.filter((x) => ['place', 'picked', 'second'].includes(x.key)).flatMap((x) => x.opts.map((y) => y.key));
say(want.every((k) => used.has(k)), 'everything that comes with a place can be done', want.filter((k) => !used.has(k)).join(', ') || `${want.length} things`);
console.log('D. an open place, in a game already going');
{
  const { w, c, pl, o } = game('soldier');
  for (const seat of ['underboss', 'consigliere'] as Rank[]) if (!members(w, o).some((p) => p.rank === seat)) { const q = members(w, o).find((p) => p.id !== pl.id && p.rank === 'capo'); if (q) fillSeat(c, o, seat, q, true); }
  const ks = members(w, o).filter((p) => p.rank === 'underboss' || p.rank === 'consigliere');
  for (const k of ks) for (const x of crewMen(w, k.id)) x.capo = undefined;
  assignCrews(c, o);
  say(ks.every((k) => !crewMen(w, k.id).length), 'nobody is put in quietly');
  for (const k of ks) { const f = placeField(w, o, k), all = members(w, o).filter((x) => pickable(w, x)); console.log(`       ${k.rank}: ${f.length} of ${all.length} who could have it have asked. ${f.slice(0, 3).map((x) => placeWhy(w, x, k)).join('; ')}`); for (const x of all) read('why', `${x.first} ${x.last}: ${placeWhy(w, x, k)}.`); }
  pl.born = Math.min(pl.born, w.day - 28 * 366); pl.standing = 60;
  const kinds = new Set<string>(), titles: string[] = []; let line = '';
  const from = w.day;
  for (let i = 0; i < 80 && w.day < from + 200; i++) {
    w.player.room = undefined; w.player.talk = undefined; host.step(31);
    for (const t of threadsOf(w).filter((x) => x.kind === 'place' && !x.done)) { kinds.add(String(t.vars.seat)); line = read('thread', threadsView(w).mine.find((x) => x.id === t.id)?.line); }
    for (const x of orgView(w).chart?.crews ?? []) if (x.open) for (const s of x.open.names) read('chart', s);
    for (const d of [...w.pending]) {
      const mine = d.kind === 'thread_beat' && threadsOf(w).find((t) => t.id === Number(d.ctx.th))?.kind === 'place';
      if (mine) { titles.push(`${w.day - from}: ${d.title}`); read('place', d.title); read('place', d.text); for (const q of d.options) { read('place', q.label); read('place', q.hint); } }
      const open = d.options.filter((q) => !q.off);
      read('place', resolveDecision(c, d.id, (mine && open.find((q) => q.key === 'put' || q.key === 'yes') || open[0]).key) as string | undefined);
    }
    w.pending = [];
  }
  say(kinds.size === ks.length, 'each crew has its own line in Threads', [...kinds].join(', '));
  say(titles.length > 1, 'the player is asked, and is told', titles.join(' | '));
  console.log(`       ${line}`);
  console.log(`       after 200 days: ${ks.map((k) => `${k.rank} ${crewMen(w, k.id).length}`).join(', ')}; the player is ${isPicked(w, pl) ? 'one of them' : pl.rank}`);
  say(ks.some((k) => crewMen(w, k.id).length > 0), 'the places fill');
}
failures += report(slips);
console.log(failures ? `feared: ${failures} failed` : 'feared: all good');
process.exit(failures ? 1 : 0);
