// Doing time as the player: the hour in the yard, getting something done through the men who run the rooms, the letters that
// ask him, and the same left to play itself. The preview of the hour has to be the truth, no goal may have a dead end, and a
// careful man has to live longer than a careless one.
// Usage: npx tsx src/headless/pen.ts [seed=4242] [cities=2]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive, type Ctx } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { resolveDecision } from '../sim/events';
import { sendToPrison } from '../sim/prison';
import { YEAR } from '../sim/calendar';
import { wire } from '../sim/wire';
import { meOf } from '../sim/prison/state';
import { callYard, penAct } from '../sim/pen';
import { openHour, options, pass, playOut, preview, send, SPOT_KEYS, undo, act } from '../sim/pen/hour';
import { goalsNow, nightAct, startFix } from '../sim/pen/fix';
import { penOf } from '../sim/pen/kit';
import { GOAL_KEYS, ROLES, ROLE_KEYS, SNAGS, WANTS, type Goal } from '../sim/pen/people';
import { penView } from '../sim/pen/view';
import type { Hour, Pen } from '../sim/pen/types';
import type { World } from '../sim/types';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), CITIES = Number(process.argv[3] ?? 2);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map(), read = new Set<string>();
const look = (where: string, t: string | undefined) => { if (t && !read.has(t)) { read.add(t); lint(slips, where, t); if (/[\u2013\u2014]/.test(t)) { console.log('  dash:', t); failures++; } } };

function city(s: number, years = 8): { w: World; c: Ctx } {
  const w = newWorld({ seed: s }), c = ctxOf(w); w.player.auto = true;
  for (let i = 0; i < 60; i++) advanceDay(c);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId]; pl.health = 100; pl.wealth = 400;
  const others = Object.values(w.people).filter((p) => p.id !== pl.id && p.sex === 'm' && p.tier === 'full' && isAlive(p) && !p.inside && p.houseId !== pl.houseId).slice(0, 6);
  for (const o of others) sendToPrison(c, o, 'coldwater', w.day + 6 * YEAR, 'a warehouse job');
  sendToPrison(c, pl, 'coldwater', w.day + years * YEAR, 'a payroll robbery'); w.pending = [];
  for (let i = 0; i < 40 && !penOf(w); i++) { advanceDay(c); w.pending = []; }
  return { w, c };
}
/** Everything the page would show, read over. */
function readView(w: World) {
  const v = penView(w); if (!v) return;
  for (const k of v.keepers) { look(k.role, k.want); look(k.role, k.look); for (const d of k.deals) { look(k.role, d.hint); look(k.role, d.label); look(k.role, d.block); } }
  if (v.fix) { [...v.fix.lines, ...v.fix.out, v.fix.news].forEach((t) => look(v.fix!.goal, t)); for (const o of v.fix.opts) { look(v.fix.goal, o.label); look(v.fix.goal, o.hint); look(v.fix.goal, o.block); } }
  if (v.hour) { for (const e of [...v.hour.log, ...v.hour.ahead]) look('hour', e.t); for (const o of v.hour.options) { look('hour', o.label); look('hour', o.hint); } for (const i of v.hour.intents) look('hour', i.say); look('hour', v.hour.why); v.hour.over?.text.forEach((t) => look('hour', t)); }
  for (const l of v.log) look('log', l.t);
}

console.log('the hour in the yard');
const { w, c } = city(seed), pen = penOf(w)!;
say(!!pen, 'the pen is made in the first month');
say(!!w.player.rounds?.on, 'the ordinary days look after themselves');
const kit: Pen = JSON.parse(JSON.stringify(pen));
{
  let lies = 0, n = 0, badUndo = 0;
  const tally = (play: (h: Hour) => Hour) => { let down = 0, keys = 0, held = 0; for (let i = 0; i < 150; i++) { const h = play(openHour(kit, seed + i * 7919, '')); if (h.over!.k === 'down') down++; if (h.over!.keys) keys++; held += h.over!.n; } return { down, keys, held: held / 150 }; };
  const idle = tally((h) => { while (!h.over) { const p = preview(h).after.held; pass(h); n++; if (!h.over && JSON.stringify(p) !== JSON.stringify(h.held)) lies++; } return h; });
  let r = seed; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const wild = tally((h0) => { let h = h0; while (!h.over) { for (let i = 0; i < 3 && !h.over; i++) { const o = options(h).filter((x) => !x.off), mine = h.men.filter((m) => m.c === 'me' && !m.hurt); if (rnd() < 0.4 && o.length) { const s = JSON.stringify({ ...h, undo: [] }), n0 = h.undo.length; act(h, o[Math.floor(rnd() * o.length)].id); if (h.undo.length > n0) { const b = undo(JSON.parse(JSON.stringify(h))); if (JSON.stringify({ ...b, undo: [] }) !== s) badUndo++; } } else send(h, mine[Math.floor(rnd() * mine.length)].id, SPOT_KEYS[Math.floor(rnd() * 6)]); } if (!h.over) pass(h); } return h; });
  const plan = tally((h) => playOut(h, 0.5, true));
  say(lies === 0, 'what the page says will happen is what happens', `${n} rounds`);
  say(badUndo === 0, 'an order taken back leaves no trace');
  const hotKit: Pen = JSON.parse(JSON.stringify(kit)); hotKit.crews.a.grudge.me = 7;
  const hot = (play: (h: Hour) => Hour) => { let d = 0, k = 0; for (let i = 0; i < 150; i++) { const h = play(openHour(hotKit, seed + i * 104729, '', 'a')); if (h.over!.k === 'down') d++; if (h.over!.keys) k++; } return `${d} down, ${k} keys`; };
  console.log(`     sought: nothing ${hot((h) => { while (!h.over) pass(h); return h; })}; careful ${hot((h) => playOut(h, 0, false))}; thinking ${hot((h) => playOut(h, 0.5, true))}`);
  say(/^(1[0-4]\d|150|\d\d) down/.test(hot((h) => { while (!h.over) pass(h); return h; })), 'a man who stands there while he is being looked for is got');
  say(plan.keys > wild.keys * 3 && plan.keys > idle.keys * 3 && plan.down <= wild.down, 'thinking pays', `keys in 150: thinking ${plan.keys}, anyhow ${wild.keys}, nothing ${idle.keys}; down: ${plan.down}, ${wild.down}, ${idle.down}; places: ${plan.held.toFixed(1)}, ${wild.held.toFixed(1)}, ${idle.held.toFixed(1)}`);
}

console.log('getting something done');
{
  let stuck = 0, wins = 0, n = 0; const ends = new Set<string>();
  const reset = () => { const p = w.player.pen!; p.fix = undefined; p.did = {}; p.smokes = 14; p.favour = true; for (const k of p.keepers) { k.st = undefined; k.warm = 0; k.chair = false; k.sore = undefined; } for (const m of p.crews.me.men) m.back = undefined; meOf(w.people[w.player.charId].inside!).hole = undefined; };
  let r = seed + 5; const rnd = (k: number) => Math.floor(((r = (r * 48271) % 2147483647) / 2147483647) * k);
  for (const goal of GOAL_KEYS) for (const s of SNAGS) for (let i = 0; i < 8; i++) {
    reset(); const f = startFix(c, goal)!; f.snag = s.k; n++;
    for (const k of w.player.pen!.keepers) k.want = WANTS.filter((x) => !x.not?.includes(k.role))[rnd(12)].k;
    readView(w);
    for (let j = rnd(6); j > 0; j--) { const v = penView(w)!, k = v.keepers[rnd(ROLE_KEYS.length)], d = k.deals.filter((x) => !x.block); if (d.length) { const t = penAct(c, `deal:${k.role}:${d[rnd(d.length)].key}`); look('deal', t); } }
    penAct(c, 'night');
    for (let g = 0; g < 12 && w.player.pen!.fix!.phase !== 'done'; g++) { readView(w); const o = w.player.pen!.fix!.opts!.filter((x) => !x.block); if (!o.length) { stuck++; break; } const k = o[rnd(o.length)].key; if (w.player.pen!.fix!.phase === 'end') ends.add(`${goal}:${k}`); look('night', String(nightAct(c, k) ?? '')); }
    if (w.player.pen!.fix!.phase !== 'done') stuck++; else if (w.player.pen!.fix!.won) wins++;
    readView(w);
  }
  const want = GOAL_KEYS.length * 3;
  say(stuck === 0, 'nothing he starts has a dead end', `${n} played`);
  say(ends.size >= want, 'every way that it can end has been seen', `${ends.size}`);
  say(wins > n * 0.3 && wins < n, 'it can be won and it can be lost', `${wins} of ${n} played anyhow`);
  reset();
  say(GOAL_KEYS.every((g: Goal) => goalsNow(c, w.player.pen!).length > 0 && !!g) && ROLE_KEYS.every((x) => !!ROLES[x]), 'there is always something to do');
}

console.log('the letters');
{
  w.player.pen!.danger = 'me'; w.pending = []; callYard(c);
  const d = w.pending.find((x) => x.kind === 'pen_yard'); say(!!d, 'yard time comes as a letter');
  if (d) { look('letter', d.title); look('letter', d.text); resolveDecision(c, d.id, 'go'); say(!!w.player.pen!.hour, 'and going out opens the hour'); while (w.player.pen!.hour && !w.player.pen!.hour.over) { readView(w); penAct(c, 'pass'); } readView(w); say(!!w.player.pen?.hour?.over?.text.length, 'the bell says how it went'); penAct(c, 'in'); }
}

console.log('years of it, left to play itself');
{
  const kinds: Record<string, number> = {}; let dead = 0, months = 0, hours = 0, keys = 0, fixes = 0, repeats = 0, rooms = 0, hot = 0, down = 0;
  for (let i = 0; i < CITIES; i++) for (const own of [false, true]) {
    const { w: x, c: k } = city(seed + 100 + i), me = x.people[x.player.charId]; const p0 = penOf(x); if (!p0) continue; if (!own) { p0.biz = 'auto'; p0.danger = 'auto'; }
    let last = -1, told = '';
    for (let day = 0; day < 3 * YEAR && isAlive(me) && me.inside && x.player.charId === me.id; day++) {
      advanceDay(k); const p = penOf(x); if (!p) break;
      if (p.lastYard !== last && p.lastYard === x.day) { hours++; } last = p.lastYard; hot = Math.max(hot, ...['a', 'b', 'c'].map((q) => p.crews[q as 'a'].grudge.me ?? 0)); if (me.health < 45) down++;
      for (const d of [...x.pending]) { kinds[d.kind] = (kinds[d.kind] ?? 0) + (d.kind.startsWith('pen_') ? 1 : 0); if (d.kind.startsWith('pen_')) { look('letter', d.title); look('letter', d.text); } const o = d.options.filter((y) => !y.off); const a = resolveDecision(k, d.id, d.kind === 'pen_yard' ? 'auto' : o[0]?.key ?? 'ok'); if (d.kind.startsWith('pen_')) look('answer', a || undefined); }
      x.pending = [];
      if (p.hour) { p.hour = playOut(p.hour, 1, true); p.hour = undefined; }
      if (own && p.fix?.phase === 'week' && x.day - p.fix.day > 10) penAct(k, 'myway');
      if (day % 60 === 0) readView(x);
      const t = x.player.pen?.log.at(-1)?.t ?? ''; if (t && t === told && x.player.pen!.log.at(-2)?.t === t) repeats++; told = t;
    }
    months += (x.day - p0.stint) / 30; if (!isAlive(me)) dead++;
    keys += penOf(x)?.keys ? 1 : 0; fixes += Object.keys(p0.did).length; rooms += Object.keys(p0.rooms).length;
    console.log(`     city ${i + 1}, ${own ? 'by letter' : 'by itself'}: ${isAlive(me) ? 'alive' : `dead`}, juice ${Math.round(me.inside?.juice ?? 0)}, health ${Math.round(me.health)}, rooms ${Object.keys(p0.rooms).join(' ') || 'none'}, cartons ${p0.smokes}, places ${Object.values(p0.held).filter((q) => q === 'me').length}, worst grudge ${hot.toFixed(1)}, days hurt ${down}, days to go ${(me.inside?.until ?? x.day) - x.day}`);
  }
  say(rooms > 0 || fixes > 4, 'and he gets things done', `${fixes} things, ${rooms} rooms held at the end`);
  console.log(`     letters: ${Object.entries(kinds).filter(([a, b]) => b && a.startsWith('pen_')).map(([a, b]) => `${a} ${b}`).join(', ')}; ${hours} hours in ${Math.round(months)} months; ${fixes} things done`);
  say(hours > months / 14, 'the yard calls him out often enough'); say(dead <= CITIES, 'and it does not kill him every time', `${dead} dead`); say(repeats < 6, 'nothing is written down twice running', String(repeats));
}
console.log(`the writing: ${read.size} pieces read`);
failures += report(slips);
console.log(failures ? `${failures} FAILED` : 'all well'); process.exit(failures ? 1 : 0);
