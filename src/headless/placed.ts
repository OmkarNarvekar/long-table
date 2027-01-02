// The player's people inside the system (sim/placed), played: who can go and how they get in, every thing that can be done for them or asked of them on
// every rung, twenty-five years of lists for a player who looks after them and for one who doesn't, and what is left when the player dies.
//   npm run check:placed [seed] [doors|rungs|years|heir]     one part of it by name
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { placedFor, placedView, askC, helpC, startsC } from '../sim/placed/view';
import { placedAct } from '../sim/placed/cmds';
import { enter, hopefuls, keep, out, rise, takeUp, alreadyIn, upOdds } from '../sim/placed/climb';
import { LADDER_KEYS, LADDERS } from '../sim/placed/data';
import { man, placed, rungOf, yours } from '../sim/placed/kit';
import { holdOf, seatOfPerson } from '../sim/seats';
import { dossier } from '../sim/view';
import type { Ctx } from '../sim/world';
import type { Ladder, World } from '../sim/types';
import { SLIPS } from './slips';

const seed = Number(process.argv[2] ?? 77), part = process.argv[3], on = (k: string) => !part || part === k;
let fails = 0; const seen = new Set<string>();
const say = (ok: boolean, line: string) => { if (!ok) fails++; if (!ok || !seen.has(line)) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${line}`); seen.add(line); };
const texts = new Set<string>();
const lint = (at: string, t: string | undefined) => { if (!t || texts.has(t)) return; texts.add(t); const bad = SLIPS.filter(([, re]) => re.test(t)).map(([n]) => n); if (bad.length || /\{|\}|undefined|NaN/.test(t)) { fails++; console.log(`  FAIL ${at}: ${bad.join(', ')} · ${t}`); } };
const lintAll = (at: string, x: unknown) => { if (typeof x === 'string') { if (x.includes(' ')) lint(at, x); } else if (Array.isArray(x)) x.forEach((y) => lintAll(at, y)); else if (x && typeof x === 'object') for (const k in x) if (k !== 'ref' && k !== 'who' && k !== 'face' && k !== 'behind') lintAll(at, (x as Record<string, unknown>)[k]); };

function world(n: number, auto = false): { w: World; c: Ctx } { const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + n } }); const w = h.w!; w.pending = []; w.player.auto = auto; w.people[w.player.charId].wealth = 60000; return { w, c: h.c! }; }
const rich = (w: World) => { const p = w.people[w.player.charId]; p.wealth = Math.max(p.wealth, 200000); w.player.ap = 60; };

// ---- who could go, and the ways in
if (on('doors')) {
  const { w, c } = world(0), list = placedFor(w); rich(w);
  say(list.length >= 6, `there are people to put forward (${list.length}: ${[...new Set(list.map((x) => x.from))].join(', ')})`);
  lintAll('hopefuls', list);
  let went = 0;
  for (const x of list.slice(0, 12)) for (const ch of startsC(w, w.people[x.ref.id])) { if (ch.block || went >= 8) continue; const how = ch.subs?.[ch.subs.length - 1]?.key; lint('going in', placedAct(c, { key: ch.key, seat: x.ref.id, arg: how })); rich(w); went++; break; }
  say(placed(w).length >= 4, `they go in at the bottom (${placed(w).length})`);
  const inside = placed(w).find((m) => m.path === 'police') ?? placed(w)[0]; inside.rung = 2;
  const next = hopefuls(w).find((h) => startsC(w, h.p).some((y) => y.subs?.some((s) => s.key === `w${inside.who}`)));
  say(!!next, 'somebody who is in can hold the door for the next');
  if (next) { const ch = startsC(w, next.p).find((y) => y.subs?.some((s) => s.key === `w${inside.who}`))!; placedAct(c, { key: ch.key, seat: next.p.id, arg: `w${inside.who}` }); say(placed(w).some((m) => m.who === next.p.id && m.behind === inside.who), 'and it is remembered who held it'); }
  const cop = Object.values(w.people).find((p) => p.role === 'patrolman' && p.died === undefined && p.outfitId === null);
  if (cop) { const m = alreadyIn(w, cop) && takeUp(c, cop); say(!!m && m.rung === 1, 'a patrolman who is a friend can be given a hand from where he stands'); }
}
// ---- every rung of every ladder, and everything that can be done there
if (on('rungs')) {
  const { w, c } = world(1); let n = 0, refused = 0;
  for (const path of LADDER_KEYS) {
    w.placed = undefined; rich(w);
    const h = hopefuls(w).find((x) => startsC(w, x.p).some((y) => y.key === `in:${path}` && !y.block) && x.p.outfitId === null); if (!h) { say(false, `nobody could go into ${LADDERS[path].into}`); continue; }
    const m = enter(c, h.p, path, 'fee')!;
    for (let r = 0; r < LADDERS[path].rungs.length; r++) {
      if (r) { const was = rise(c, m); if (!was) { say(false, `${path} stops under ${LADDERS[path].rungs[r].name}`); break; } }
      if (rungOf(m).seat && seatOfPerson(w, m.who)?.kind !== rungOf(m).seat) say(false, `${rungOf(m).name} has the rung and not the office`);
      if (rungOf(m).seat && yours(w, m) >= 30) { keep(w, m); const o = w.people[w.player.charId].outfitId; if (o !== null && holdOf(w, seatOfPerson(w, m.who)!, o) === 'neutral') say(false, `${rungOf(m).name} is yours, and the office doesn't count as yours`); }
      lintAll(`${path} ${r}`, placedView(w)); lintAll(`${path} dossier`, dossier(w, m.who)?.placed);
      if (rungOf(m).name !== LADDERS[path].rungs[r].name) say(false, `${path}: on the wrong rung`);
      for (const list of [helpC, askC]) for (const x of list(w, m)) {
        if (x.block || x.key === 'help:free') continue;
        for (const arg of x.subs?.length ? x.subs.map((s) => s.key) : [undefined]) { m.cool = undefined; m.tie = 95; m.talk = 20; m.list = x.key === 'help:buy' || x.key === 'help:word' ? w.day + 50 : undefined; rich(w); const t = placedAct(c, { key: x.key, seat: m.who, arg }); lint(x.key, t); if (/^Not now|gone\.$/.test(t)) refused++; n++; if (m.left) break; }
      }
      m.list = w.day + 60; m.cool = undefined; lintAll(`${path} list`, helpC(w, m)); for (const k of ['help:word', 'help:buy']) { const x = helpC(w, m).find((y) => y.key === k); if (x && !x.block) { const odds = upOdds(w, m); lint(k, placedAct(c, { key: k, seat: m.who, arg: x.subs?.[0]?.key })); if (upOdds(w, m) <= odds && odds < 0.9) say(false, `${k} doesn't help him`); } } m.list = undefined;
    }
    if (path === 'press') { lint('free', placedAct(c, { key: 'help:free', seat: m.who })); say(!placed(w).length, 'somebody who owes nothing any more is off the list'); } else out(c, m, 'retired');
  }
  say(refused === 0, `everything that was offered could be done (${n} things)`);
}
// ---- twenty-five years
function years(n: number, care: boolean): { top: number; rung: number; gone: number; lists: number; talk: number } {
  const { w, c } = world(n, !care); let lists = 0; rich(w);
  for (const [i, h] of hopefuls(w).filter((x) => x.p.outfitId === null).slice(0, 9).entries()) { const k = LADDER_KEYS.slice().sort((a, b) => ((LADDER_KEYS.indexOf(a) + i) % 6) - ((LADDER_KEYS.indexOf(b) + i) % 6)).find((x) => startsC(w, h.p).some((y) => y.key === `in:${x}` && !y.block)) as Ladder | undefined; if (k) enter(c, h.p, k, 'fee'); }
  const first = placed(w).slice(), end = w.day + Math.round(365.25 * 25);
  while (w.day < end && w.people[w.player.charId]?.died === undefined) {
    advanceDay(c);
    if (w.day % 15) continue;
    for (const d of w.pending) if (d.kind.includes('placed')) lists++;
    w.pending = [];
    if (care) { rich(w); for (const m of placed(w)) for (const k of ['help:word', 'help:buy', 'help:name', 'help:coach', 'help:dinner', 'help:away']) { if (k === 'help:away' && m.talk < 30) continue; if (k === 'help:dinner' && m.talk > 25) continue; if (k === 'help:buy' && m.talk > 30) continue; const x = helpC(w, m).find((y) => y.key === k); if (x && !x.block) { lint(k, placedAct(c, { key: k, seat: m.who, arg: x.subs?.at(-1)?.key })); w.player.ap = 60; } } }
  }
  for (const m of first) for (const l of m.log) lint('log', l.text);
  const alive = first.filter((m) => man(w, m).died === undefined), rungs = first.map((m) => m.rung);
  return { top: Math.max(...rungs), rung: rungs.reduce((a, b) => a + b, 0) / rungs.length, gone: first.filter((m) => m.left).length, lists, talk: alive.reduce((t, m) => t + m.talk, 0) / Math.max(1, alive.length) };
}
if (on('years')) {
  const a = years(2, true), b = years(2, false);
  console.log(`       looked after: top rung ${a.top}, on average ${a.rung.toFixed(1)}, ${a.gone} gone, ${a.lists} letters · left alone: top ${b.top}, average ${b.rung.toFixed(1)}, ${b.gone} gone`);
  say(a.top >= 4, 'in twenty-five years somebody who is looked after gets an office');
  say(a.rung >= b.rung, 'and they get further than the ones who are left alone');
}
// ---- somebody else at the head of the table
if (on('heir')) {
  const { w, c } = world(3); rich(w); for (const h of hopefuls(w).filter((x) => x.p.outfitId === null).slice(0, 4)) enter(c, h.p, 'politics', 'fee');
  const heir = Object.values(w.people).find((p) => p.houseId === w.player.houseId && p.id !== w.player.charId && p.died === undefined && !placed(w).some((m) => m.who === p.id)), before = placed(w).map((m) => m.tie);
  if (heir) { w.player.charId = heir.id; for (let i = 0; i < 40; i++) advanceDay(c); say(placed(w).every((m, i) => m.tie < (before[i] ?? 100)), 'they owe less to whoever comes after'); lintAll('heir', placedView(w)); }
}
console.log(`  ${texts.size} lines read`);
console.log(fails ? `placed: ${fails} to put right` : 'placed: they get in, get up and come down, and nothing was offered that could not be done');
process.exit(fails ? 1 : 0);
