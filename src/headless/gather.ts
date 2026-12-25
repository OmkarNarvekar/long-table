// Weddings, wakes, feasts and the boss's table. Part A: every memory an evening leaves has a line. Part B: open every kind of
// evening in several lives, play each to the coats with moves picked at random, and lint every word of it. Part C: every beat
// can happen. Part D: the player's own list, from the first name to the doors. Part E: how often the invitations come.
// Usage: npx tsx src/headless/gather.ts [seed=4242] [years=6] [show]
import { readFileSync, readdirSync } from 'node:fs';
import { SimHost } from '../sim/host';
import type { RoomView, TalkView } from '../sim/viewtypes';
import type { RoomKind, TalkMove } from '../sim/types';
import { age, getRel, isAlive, remember } from '../sim/world';
import { members } from '../sim/outfits';
import { memoryLine } from '../sim/text';
import { circleOf } from '../sim/talk/wants';
import { BEATS } from '../sim/gather/kit';
import { beat, openRoom } from '../sim/gather/run';
import { planRoom } from '../sim/gather/plan';
import { canCome } from '../sim/gather/guests';
import { raise } from '../sim/events';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 6), show = process.argv.includes('show');
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined | void | null) => { if (s) { lint(slips, where, s); if (/[\u2014\u2013]/.test(s)) lint(slips, `${where} dash`, ' ,'); } return s ?? ''; };
let r = seed * 7919 + 13;
const roll = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; r ^= r >>> 13; return (r >>> 0) / 4294967296; };
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(roll() * xs.length)];
function life(path: string, s = seed, heritage = 'italian') { const host = new SimHost(); host.command({ c: 'new', opts: { seed: s, path, heritage } as never }); return { host, w: host.w!, c: host.c! }; }
type Game = ReturnType<typeof life>;
const readMoves = (where: string, xs: TalkMove[]) => { for (const m of xs) { read(`${where} ${m.key}`, m.label); read(`${where} ${m.key} hint`, m.hint); read(`${where} ${m.key} req`, m.req); for (const q of m.subs ?? []) { read(`${where} ${m.key} sub`, q.label); read(`${where} ${m.key} sub hint`, q.hint); } } };
const live = (xs: TalkMove[]) => xs.filter((m) => !m.off && (!m.subs || m.subs.some((q) => !q.off)));
const subOf = (m: TalkMove) => (m.subs?.length ? pick(m.subs.filter((q) => !q.off)).key : undefined);
function readRoom(where: string, v: RoomView) {
  read(where, v.title); read(where, v.at);
  for (const s of v.spots) { read(`${where} line`, s.line); for (const p of s.people) { read(`${where} stand`, p.stand); read(`${where} want`, p.want); readMoves(`${where} on`, p.acts); } }
  readMoves(where, v.moves);
  if (v.beat) readMoves(`${where} beat`, v.beat.answers);
}
/** Play one to its end. Returns the text of it. */
function play(g: Game, where: string, script?: (v: RoomView) => { op: string; key: string; who?: number; sub?: string } | undefined): string[] {
  let out: string[] = [];
  for (let i = 0; i < 80; i++) {
    const t = g.host.query({ q: 'talk' }) as TalkView | null;
    if (t) {
      const ms = live(t.offer);
      if (t.done || (!ms.length && i > 60)) { g.host.command({ c: 'talk_close' }); continue; }
      const m = ms.length && roll() < 0.85 ? pick(ms) : undefined;
      if (m) g.host.command({ c: 'say', key: m.key, sub: subOf(m) }); else g.host.command({ c: 'say', key: 'up' });
      continue;
    }
    const v = g.host.query({ q: 'room' }) as RoomView | null;
    if (!v) break;
    out = v.lines.map((l) => (l.who ? `${l.who}: “${l.text}”` : l.text));
    readRoom(where, v);
    if (v.done) { for (const s of v.got) read(`${where} got`, s); out.push(...v.got.map((s) => `  * ${s}`)); for (const l of v.lines) read(`${where} text`, l.text); g.host.command({ c: 'room', op: 'close' }); break; }
    const s = script?.(v);
    if (s) { g.host.command({ c: 'room', op: s.op as never, key: s.key, who: s.who, sub: s.sub }); continue; }
    if (v.beat) { const m = pick(live(v.beat.answers)); const a = g.host.command({ c: 'room', op: 'answer', key: m.key, sub: subOf(m) }) as { ok: boolean; text: string }; if (!a.ok) say(false, `${where}: an answer refused`, `${m.key}: ${a.text}`); continue; }
    const xs = v.spots.flatMap((q) => q.people).flatMap((p) => live(p.acts).map((m) => ({ m, who: p.who.id as number | undefined }))), ys = live(v.moves).map((m) => ({ m, who: undefined as number | undefined }));
    const all = roll() < 0.35 && ys.length ? ys : xs.length ? xs : ys;
    if (!all.length) { g.host.command({ c: 'room', op: 'do', key: 'coat' }); continue; }
    const q = pick(all), a = g.host.command({ c: 'room', op: 'do', key: q.m.key, who: q.who, sub: subOf(q.m) }) as { ok: boolean; text: string };
    if (!a.ok) say(false, `${where}: a move refused`, `${q.m.key}: ${a.text}`);
  }
  if (g.w.player.room) { say(false, `${where}: it never ended`); g.w.player.room = undefined; g.w.player.talk = undefined; }
  return out;
}
/** Set one going, whoever's it is. */
function start(g: Game, kind: RoomKind, mine = false) {
  const { w, c } = g, me = w.people[w.player.charId], o = me.outfitId !== null ? w.outfits[me.outfitId] : undefined;
  const near = circleOf(w, me).filter((x) => x.houseId !== me.houseId && age(w, x) >= 20 && canCome(w, x)), host = mine ? me : kind === 'table' && o && isAlive(w.people[o.boss!]) && o.boss !== me.id ? w.people[o.boss!] : pick(near);
  const a = near.find((x) => x.sex === 'm' && x.id !== host.id), b = Object.values(w.people).find((x) => isAlive(x) && x.sex === 'f' && x.tier === 'full' && x.id !== me.id && x.id !== host.id && age(w, x) >= 18 && age(w, x) < 34);
  const dead = Object.values(w.people).filter((x) => x.died !== undefined && x.tier === 'full' && x.houseId !== me.houseId).sort((p, q) => q.died! - p.died!)[0];
  if (kind === 'wedding' && (!a || !b)) return undefined;
  if (kind === 'wake' && !dead) return undefined;
  return openRoom(c, { kind, host: host.id, about: kind === 'wedding' ? [a!.id, b!.id] : kind === 'wake' ? [dead!.id] : [], title: kind === 'wedding' ? `${b!.first} and ${a!.first} ${a!.last}'s wedding` : kind === 'wake' ? `the wake for ${dead!.first} ${dead!.last}` : kind === 'feast' ? 'the feast' : kind === 'table' ? `Christmas Eve at ${host.first} ${host.last}'s` : 'your own party', gave: Math.floor(roll() * 4), mine, place: w.venues.find((v) => v.owner === me.outfitId && !isAlive(w.people[v.manager ?? -1]))?.id });
}

{
  console.log('A. what people remember');
  const dir = new URL('../sim/gather/', import.meta.url), acts = new Set<string>();
  for (const f of readdirSync(dir)) { const s = readFileSync(new URL(f, dir), 'utf8'); for (const m of s.matchAll(/act: '([a-z_]+)'/g)) acts.add(m[1]); for (const m of s.matchAll(/others\(c, me, r, '([a-z_]+)'/g)) acts.add(m[1]); }
  const { w } = life('soldier'), me = w.people[w.player.charId], xs = members(w, w.outfits[me.outfitId!]).filter((q) => q.id !== me.id), x = xs[0], bare: string[] = [];
  for (const act of acts) for (const kind of ['slight', 'bond'] as const) for (const victim of [undefined, xs[1].id]) {
    remember(w, x.id, me.id, { kind, act, w: 5, victim });
    const m = getRel(w, x.id, me.id)!.mems.find((q) => q.act === act);
    if (m) for (const you of [false, true]) { const line = read(`memory ${act}`, memoryLine(w, x, m, you)); if (line.includes(` ${act.replace(/_/g, ' ')} in `) && act.includes('_')) bare.push(act); }
    getRel(w, x.id, me.id)!.mems = [];
    remember(w, me.id, x.id, { kind, act, w: 5, victim });
    const n = getRel(w, me.id, x.id)!.mems.find((q) => q.act === act); if (n) read(`memory ${act} yours`, memoryLine(w, me, n, true));
    getRel(w, me.id, x.id)!.mems = [];
  }
  say(!bare.length, `all ${acts.size} have a line`, [...new Set(bare)].join(' '));
}
const seen: Record<string, number> = {};
{
  console.log('B. five kinds of evening, played at random');
  const n: Record<string, number> = {};
  for (const [path, her, yrs] of [['soldier', 'italian', 1], ['street', 'irish', 3], ['born', 'jewish', 2], ['soldier', 'black', 46], ['soldier', 'chinese', 1]] as const) {
    const g = life(path, seed + yrs, her);
    if (yrs > 20) { g.w.day += 365 * yrs; for (const x of Object.values(g.w.people)) x.born += 365 * yrs; }
    for (const to = g.w.day + (yrs > 20 ? 60 : 365 * yrs); g.w.day < to;) { g.host.step(30); g.w.pending = []; g.w.player.talk = undefined; g.w.player.room = undefined; }
    for (const kind of ['wedding', 'wake', 'feast', 'table', 'party'] as RoomKind[]) for (let i = 0; i < 3; i++) {
      const me = g.w.people[g.w.player.charId]; if (!isAlive(me)) break;
      me.wealth = Math.max(me.wealth, 900); g.w.player.talk = undefined; g.w.player.room = undefined;
      if (me.inside || me.away) { me.inside = undefined; me.prisonUntil = undefined; me.away = undefined; }
      if (!start(g, kind, kind === 'party' || (kind === 'wake' && i === 2))) continue;
      const beats0 = new Set<string>();
      const text = play(g, `${kind}`, () => { for (const b of g.w.player.room?.beats ?? []) beats0.add(b); return undefined; });
      for (const b of beats0) seen[b] = (seen[b] ?? 0) + 1;
      n[kind] = (n[kind] ?? 0) + 1;
      if (show && i === 0) console.log(`\n---- ${kind}, ${path}, ${her}, ${g.host.summary()?.dateLong} ----\n${text.join('\n')}\n`);
      g.w.pending = []; g.host.step(20); g.w.pending = [];
    }
  }
  say(Object.keys(n).length === 5, 'every kind opened and ended', Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '));
}
{
  // the city is asked for each thing first; what it has not got is set up by hand, and then it has to happen
  console.log('C. everything that can happen in one');
  const last = Object.keys(BEATS).filter((k) => !seen[k]);
  for (const k of last) {
    const g = life('soldier', seed + 40 + last.indexOf(k)), { w, c } = g, me = w.people[w.player.charId], day = w.day;
    w.day += 365 * 8; me.wealth = 900;
    const mates = members(w, w.outfits[me.outfitId!]).filter((x) => x.id !== me.id && x.houseId !== me.houseId), [p, q] = mates, dead = Object.values(w.people).find((x) => x.died !== undefined) ?? mates[5];
    if (k === 'grudge') remember(w, p.id, me.id, { kind: 'humiliation', act: 'slap', w: 60, victim: p.id });
    if (k === 'door') p.secrets.push({ id: 90001, kind: 'affair', about: q.id, day, severity: 2, knownBy: [] });
    if (k === 'ill') { p.health = 30; p.rank = 'capo'; p.born = w.day - 60 * 365; }
    if (k === 'old') { p.born = w.day - 70 * 365; const kin = Object.values(w.people).find((x) => x.houseId === me.houseId && x.id !== me.id && isAlive(x)); if (kin) remember(w, p.id, kin.id, { kind: 'wound', act: 'beat', w: 60, victim: p.id }); }
    if (k === 'uninvited') { const z = Object.values(w.outfits).map((o) => w.people[o.boss!]).find((x) => isAlive(x) && x.outfitId !== me.outfitId)!; remember(w, mates[3].id, z.id, { kind: 'wound', act: 'beat', w: 60, victim: mates[3].id }); }
    if (k === 'noticed') { remember(w, p.id, me.id, { kind: 'wound', act: 'beat', w: 40, victim: p.id }); const s = Object.values(w.people).find((x) => isAlive(x) && x.sex === 'f' && x.tier === 'full' && age(w, x) > 20 && age(w, x) < 50 && x.id !== p.id)!; me.spouse = s.id; s.spouse = me.id; s.houseId = me.houseId; }
    if (k === 'photo' || k === 'hand' || k === 'quarrel') remember(w, p.id, k === 'hand' ? me.id : q.id, { kind: 'wound', act: 'beat', w: k === 'hand' ? 24 : 60, victim: p.id });
    if (k === 'hand') p.rank = 'associate';
    if (k === 'hand') p.traits = p.traits.filter((t) => t !== 'vindictive' && t !== 'godless').concat('devout');   // a man who can be asked
    const v = w.venues.find((x) => x.owner === me.outfitId)!;
    if (k === 'share') { dead.died = w.day - 3; v.manager = dead.id; }
    if (k === 'widow') { dead.died = w.day - 3; w.deeds.push({ id: 90002, act: 'murder', actor: q.id, target: dead.id, day: w.day - 3, place: 'the pier', severity: 3, public: false, witnesses: [], known: {}, spread: 0 }); }
    const wake = k === 'share' || k === 'widow', rm = openRoom(c, { kind: wake ? 'wake' : 'wedding', host: mates[3].id, about: wake ? [dead.id] : [mates[4].id, mates[5].id], title: wake ? `the wake for ${dead.first} ${dead.last}` : 'the wedding', gave: 1, place: v.id });
    if (!rm) { console.log(`      ${k}: the doors would not open`); continue; }
    rm.turn = 3;
    for (const x of [p, q]) if (!rm.guests.some((y) => y.id === x.id)) rm.guests.push({ id: x.id, spot: rm.spot });
    if (me.spouse !== undefined && !rm.guests.some((y) => y.id === me.spouse)) rm.guests.push({ id: me.spouse, spot: rm.spot });
    if (!beat(c, me, rm, k)) continue;
    seen[k] = 1;
    const text = play(g, `beat ${k}`);
    if (show) console.log(`\n---- ${k} ----\n${text.join('\n')}\n`);
  }
  const never = Object.keys(BEATS).filter((k) => !seen[k]);
  say(!never.length, `${Object.keys(BEATS).length - never.length} of ${Object.keys(BEATS).length} happened`, never.length ? `not seen: ${never.join(', ')}` : `${last.length} of them set up by hand`);
}
{
  console.log('D. his own list');
  const g = life('soldier', seed + 5), me = g.w.people[g.w.player.charId];
  me.wealth = 5000;
  planRoom(g.c, { kind: 'party', host: me.id, about: [], title: 'your own party', chairs: 6 });
  let v = g.host.query({ q: 'room' }) as RoomView;
  say(!!v.plan && v.plan.asked <= 6 && v.plan.pool.length > 6, 'more people than chairs', `${v.plan?.pool.length} names, ${v.plan?.chairs} chairs`);
  for (const p of v.plan?.pool ?? []) for (const q of p.notes) read('plan note', q.text);
  const off = v.plan!.pool.find((p) => p.asked)!, on = v.plan!.pool.find((p) => !p.asked)!;
  const full = g.host.command({ c: 'room', op: 'plan', key: 'ask', who: on.who.id }) as { ok: boolean; text: string };
  g.host.command({ c: 'room', op: 'plan', key: 'ask', who: off.who.id });
  const now = g.host.command({ c: 'room', op: 'plan', key: 'ask', who: on.who.id }) as { ok: boolean; text: string };
  g.host.command({ c: 'room', op: 'plan', key: 'beside', who: on.who.id });
  g.host.command({ c: 'room', op: 'plan', key: 'doors' });
  v = g.host.query({ q: 'room' }) as RoomView;
  say(!full.ok && now.ok && !v.plan && v.spots.flatMap((s) => s.people).length >= 4, 'a name comes off, another goes on, and the doors open');
  say(!!getRel(g.w, on.who.id, me.id)?.mems.some((m) => m.act === 'sat_beside'), 'the one in the next chair remembers it');
  play(g, 'own');
}
{
  // the picture that turns up again: every way of finding it, and everything that can be done with it
  const g = life('soldier', seed + 6), { w, c } = g, me = w.people[w.player.charId], mates = members(w, w.outfits[me.outfitId!]).filter((x) => x.id !== me.id && x.houseId !== me.houseId), [a, b, d] = mates;
  w.day += 365 * 34; for (const x of Object.values(w.people)) x.born += 365 * 34;
  d.died = w.day - 200; d.killer = b.id;
  let n = 0;
  for (const by of [a, d]) for (const key of ['wall', 'send', 'burn', 'wall', 'send', 'burn']) {
    raise(c, 'gather_photo', { dead: d.id, by: by.id, day: w.day - 365 * 6, title: 'the wedding', gone: 1 + (n % 3), of: 6, to: n % 4 === 3 ? -1 : a.id, killer: n % 2 ? b.id : -1 }, true);
    const q = g.host.summary()!.pending.find((z) => z.kind === 'gather_photo');
    if (!q) { say(false, 'the photograph', 'no letter'); break; }
    read('photo', q.text); for (const o of q.options) { read('photo option', o.label); read('photo hint', o.hint); }
    const out = g.host.command({ c: 'decide', id: q.id, key: q.options.some((o) => o.key === key) ? key : 'wall' }) as string; read('photo outcome', out); n++;
    if (show && n < 7) console.log(`\n---- the photograph ----\n${q.text}\n> ${key}: ${out}`);
  }
  say(n === 12, 'the photograph turns up again', `${n} times`);
}
{
  console.log(`E. ${years} years of post`);
  const g = life('soldier', seed + 9), n: Record<string, number> = {};
  let went = 0;
  for (let d = 0; d < years * 365; d++) {
    g.host.step(1);
    for (let i = 0; i < 12 && g.w.pending.length; i++) {
      const s = g.host.summary()!, q = s.pending[0], os = q.options.filter((o) => !o.off);
      if (q.kind.startsWith('gather_')) { n[q.kind] = (n[q.kind] ?? 0) + 1; read(`${q.kind} title`, q.title); read(q.kind, q.text); for (const o of q.options) { read(`${q.kind} option`, o.label); read(`${q.kind} hint`, o.hint); } if (show) console.log(`\n[${s.dateLong}] ${q.title}\n${q.text}\n${q.options.map((o) => `   - ${o.label}${o.hint ? `: ${o.hint}` : ''}`).join('\n')}`); }
      const k = q.kind.startsWith('gather_') ? pick(os).key : pick(os)?.key ?? q.options[0].key;
      const out = g.host.command({ c: 'decide', id: q.id, key: k }) as string;
      if (q.kind.startsWith('gather_')) read(`${q.kind} outcome`, out);
      if (g.w.player.room?.plan) g.host.command({ c: 'room', op: 'plan', key: 'doors' });
      if (g.w.player.room) { went++; play(g, q.kind); }
      if (g.w.player.talk) { g.w.player.talk = undefined; }
    }
    if (g.w.player.talk && !g.w.player.room) g.w.player.talk = undefined;
    const me = g.w.people[g.w.player.charId]; if (!isAlive(me)) break;
    if (me.wealth < 60) me.wealth = 200;
  }
  const all = Object.values(n).reduce((a, b) => a + b, 0);
  say(all / years >= 0.6 && all / years <= 4.5, 'a few a year and no more', `${(all / years).toFixed(1)} a year: ${Object.entries(n).map(([k, v]) => `${k.slice(7)} ${v}`).join(', ')}; went to ${went}`);
}
failures += report(slips) ? 1 : 0;
console.log(failures ? `gather: ${failures} problem(s)` : 'gather: all well');
process.exit(failures ? 1 : 0);
