// The things that can happen on the night, one at a time: a noise, a call to the precinct, a man tied to a chair, a shot. The
// clock (night.ts) and the trouble (trouble*.ts) are both made out of these.
import type { Doing, Folk, FixNow, Law, Man, Mode, Stop } from './types';
import { chance, clamp, crewIn, crewWay, dist, doorOf, fixOf, folkWay, inside, lead, MID, middle, openTo, opens, roomOf, spot, trait, upright, wakeful, watched, type Env } from './env';
import { fmt, say, tell } from './lines';

/** Seconds in a turn of the clock, and how far a man gets in one. */
export const DT: Record<Mode, number> = { quiet: 10, guise: 6, open: 3 };
export const STRIDE: Record<Mode, number> = { quiet: 4.2, guise: 4.6, open: 6 };

// ---------------------------------------------------------------- noise and nerves

/** It makes a noise, or it looks wrong. The gauge is one gauge: how awake the place is, how much they wonder, how near the room is to running. */
export function stir(e: Env, n: number, room?: string) {
  const N = e.n;
  N.stir = clamp(N.stir + n, 0, 100);
  N.top = Math.max(N.top, Math.round(N.stir));
  if (room && n > 1.5) N.ear = room;
}
/** What it does to the men to see it. A veteran has seen it. */
export function shake(e: Env, n: number, who: Man[] = inside(e)) {
  for (const m of who) {
    const k = trait(m, 'veteran') || trait(m, 'hardened') ? 0.4 : trait(m, 'hotblooded') ? 0.8 : m.sk.nerve <= 2 ? 1.4 : 1;
    m.calm = Math.round(clamp(m.calm - n * k * (1 - (m.sk.nerve - MID) * 0.04), 0, 100));
  }
}
export const steady = (e: Env, n: number, who: Man[] = inside(e)) => { for (const m of who) m.calm = Math.round(clamp(m.calm + n, 0, 100)); };

export function halt(e: Env, k: string, o: Omit<Stop, 'k'> = {}) { if (!e.n.stop) e.n.stop = { k, ...o }; }
export const once = (e: Env, k: string): boolean => { if (e.n.had[k]) return false; e.n.had[k] = 1; return true; };
export const later = (e: Env, k: string, secs: number, x?: Record<string, string | number>) => { e.n.due.push({ k, at: e.n.t + secs, ...(x ? { x } : {}) }); };
export const did = (m: Man, k: string, n = 1) => { m.did[k] = (m.did[k] ?? 0) + n; };

// ---------------------------------------------------------------- the law

/** Somebody has sent for them. The crew does not always know it. */
export function callLaw(e: Env, how: NonNullable<Law['how']>, known: boolean, soon = 0) {
  const L = e.n.law;
  if (L.called === undefined) {
    L.how = how; L.called = e.n.t;
    L.due = Math.round(e.n.t + L.mins * 60 * (how === 'bell' ? 1 : how === 'wire' ? 0.85 : 1.05) + e.rng.int(-50, 70) - soon);
    if (how === 'bell') { stir(e, 60); shake(e, 14); }
  }
  if (known) L.known = 1;
}
/** Something on the alarm has been touched. What happens next depends on which alarm it is, and on whether anybody cut it. */
export function trip(e: Env, what: string, m?: Man) {
  const N = e.n;
  if (N.alarm === 'none' || N.had.wire) return;
  if (N.alarm === 'bell') {
    tell(e, 'bell', 'law');
    callLaw(e, 'bell', true);
    // some work is done with the bell going from the start
    if (N.mode !== 'open') halt(e, 'bell', { m: m?.id, on: what });
  } else {
    callLaw(e, 'wire', false);
    // a man who knows alarms sees it go; the rest find out when they find out
    const s = m && (m.lv.mechanic ?? 0) >= 1 ? 0.35 + (m.lv.mechanic ?? 0) * 0.2 : 0.12;
    if (m && e.rng.chance(s)) { N.law.known = 1; halt(e, 'silent', { m: m.id, on: what }); }
  }
}
/** Is a thing still on the wire? */
export const live = (e: Env, id: string): boolean => e.n.alarm !== 'none' && !e.n.had.wire && !!(doorOf(e, id)?.wired ?? fixOf(e, id)?.wired);

// ---------------------------------------------------------------- doors, boxes, bags

export const doorNow = (e: Env, id: string): FixNow => (e.n.doors[id] ??= {});
export const fixNow = (e: Env, id: string): FixNow => (e.n.fix[id] ??= { u: fixOf(e, id)?.goods?.u ?? 0 });
export const unitsIn = (e: Env, id: string): number => e.n.fix[id]?.u ?? fixOf(e, id)?.goods?.u ?? 0;
export const fixOpen = (e: Env, id: string): boolean => { const f = fixOf(e, id); return !!e.n.fix[id]?.open || !(e.n.fix[id]?.lock ?? f?.lock); };

export function openDoor(e: Env, id: string, broke = false) {
  const d = doorNow(e, id);
  d.open = 1;
  if (broke) { d.blown = 1; e.n.tally.broke++; }
}
/** What a man can carry, in the same measure as the goods. */
export const canCarry = (m: Man): number => Math.max(5, 10 + (m.lv.muscle ?? 0) * 2 + (trait(m, 'robust') ? 3 : 0) - (trait(m, 'sickly') ? 3 : 0) - m.hurt * 4);

// ---------------------------------------------------------------- sending men about

/** Send him somewhere, and tell him what to do there. False when there is no open way. */
export function send(e: Env, m: Man, to: { r: string; x: number; y: number }, then?: Doing): boolean {
  if (m.st === 'car') m.st = 'in';
  const w = crewWay(e, m, to);
  if (!w) return false;
  m.path = w.steps; m.then = then; m.doing = undefined;
  return true;
}
/** Beside a door on his own side, or beside a thing. */
export function beside(e: Env, m: Man, id: string): { r: string; x: number; y: number } | undefined {
  const f = fixOf(e, id);
  if (f) {
    const r = roomOf(e, f.r), c = middle(r), d = Math.max(1, dist(f, c));
    const s = e.n.men.filter((o) => o !== m && o.st === 'in' && (o.doing?.on === id || o.then?.on === id)).length;
    return { r: f.r, x: f.x + ((c.x - f.x) / d) * 4.5 + s * 4.5, y: f.y + ((c.y - f.y) / d) * 4.5 };
  }
  const d = doorOf(e, id);
  if (!d) return undefined;
  const reach = (side: string) => { const at = side === d.a || d.x2 === undefined ? { x: d.x, y: d.y } : { x: d.x2, y: d.y2! }; const c = middle(roomOf(e, side)); const q = Math.max(1, dist(at, c)); return { r: side, x: at.x + ((c.x - at.x) / q) * 4, y: at.y + ((c.y - at.y) / q) * 4 }; };
  const a = reach(d.a), b = reach(d.b);
  const wa = crewWay(e, m, a), wb = crewWay(e, m, b);
  if (wa && (!wb || wa.len <= wb.len)) return a;
  return wb ? b : undefined;
}
export const idle = (m: Man) => m.st === 'in' && !m.path?.length && !m.doing && !m.stuck && m.hurt < 2;
export function drop(m: Man) { m.path = undefined; m.then = undefined; m.doing = undefined; m.told = undefined; }

/** Everybody makes for the car, with what he has in his arms. */
export function leave(e: Env, line = true) {
  if (!e.n.out && line) tell(e, 'out');
  e.n.out = 1; e.n.hush = undefined;
  // whatever has his hands full, he puts it down
  for (const m of inside(e)) { drop(m); if (m.stuck && m.hurt < 2) m.stuck = Math.min(m.stuck, 9); }
}

// ---------------------------------------------------------------- the people in the way

export function sendFolk(e: Env, f: Folk, to: { r: string; x: number; y: number }): boolean {
  const w = folkWay(e, f, to);
  if (!w) return false;
  f.path = w.steps; f.wait = undefined; f.to = to.r;
  return true;
}
export function hold(e: Env, f: Folk) { f.st = 'held'; f.path = undefined; f.wait = undefined; seenBy(e, f); }
export function tie(e: Env, f: Folk) { f.st = 'tied'; f.path = undefined; f.wait = undefined; f.until = e.n.t; if (f.k === 'watch') later(e, 'agency', e.rng.int(16, 30) * 60, { f: f.id }); }
/** He has had a proper look at whoever is in the room, and could pick them out again. */
export function seenBy(e: Env, f: Folk) {
  if (f.face || f.k === 'car' || f.k === 'dog') return;
  const masked = e.s.have.masks || (e.n.mode === 'guise' && e.way.dress && e.rng.chance(0.4));
  if (!masked || e.rng.chance(0.15)) { f.face = 1; e.n.tally.faces++; }
}
/** He makes for the nearest telephone or button, or the street. */
export function bolt(e: Env, f: Folk) {
  f.st = 'alarmed';
  const fixes = e.p.fixes.filter((q) => (q.k === 'phone' && !e.n.fix[q.id]?.off) || (q.k === 'button' && !e.n.had.wire && e.n.alarm !== 'none'));
  let to: { r: string; x: number; y: number; id?: string } | undefined, len = 1e9;
  for (const q of fixes) { const w = folkWay(e, f, q); if (w && w.len < len) { len = w.len; to = { r: q.r, x: q.x, y: q.y, id: q.id }; } }
  for (const r of e.p.rooms) if (r.out) { const c = spot(e, r.id); const w = folkWay(e, f, { r: r.id, ...c }); if (w && w.len + 10 < len) { len = w.len + 10; to = { r: r.id, ...c }; } }
  if (to && sendFolk(e, f, to)) f.to = to.id ?? `out:${to.r}`;
}
export function hurtFolk(e: Env, f: Folk, m?: Man, dead = false) {
  f.st = dead ? 'dead' : 'down'; f.path = undefined; f.hit = 1;
  if (dead) e.n.tally.dead++; else e.n.tally.hurt++;
  if (f.k === 'cop') e.n.tally.cop++;
  if (m) { did(m, dead ? 'killed' : 'hurt'); f.by = m.id; }
  shake(e, dead ? 26 : 8);
}
/** One of the crew is hit. */
export function hit(e: Env, m: Man, bad = false) {
  // most men who are shot get home. One in six of the bad ones does not, and it is worse for a man who is already bleeding
  const fatal = m.hurt >= 2 ? 0.55 : bad ? 0.16 + m.hurt * 0.2 : 0.03;
  if (e.rng.chance(m.you ? fatal * 0.4 : fatal)) { m.st = 'dead'; m.end = 'dead'; drop(m); say(e, '{M} {is|are} down, and {is|are} not getting up.', 'bad', { m }); shake(e, 24); return; }
  m.hurt = Math.min(2, m.hurt + (bad ? 2 : 1)) as Man['hurt'];
  drop(m);
  say(e, m.hurt > 1 ? '{M} {is|are} hit, and cannot stand on it.' : '{M} {is|are} hit. {He} {says|say} it is nothing.', 'bad', { m });
  shake(e, 14);
}
/** A gun has gone off, and everybody for two streets has heard it. */
export function shot(e: Env, room?: string, quiet = false) {
  e.n.tally.shots++;
  if (quiet) { stir(e, 12, room); return; }
  stir(e, e.n.mode === 'quiet' ? 80 : 22, room);
  if (e.n.law.called === undefined) callLaw(e, 'phone', false, 40);
}
/** The quiet part of the evening is over. */
export function loud(e: Env) {
  const N = e.n;
  if (N.mode === 'open') return;
  N.mode = 'open'; N.hush = undefined; N.signal = undefined;
  N.had.loud = N.t;
  // whatever was being done up a sleeve is not being done up a sleeve any more
  for (const m of N.men) if (m.doing?.how === 'palm' && m.doing.on) { const x = N.fix[m.doing.on]; if (x) { x.how = undefined; x.left = undefined; } m.doing = undefined; }
  N.stir = Math.min(N.stir, 45);
  for (const f of N.folk) if (upright(f) && f.from === undefined && crewIn(e, f.r).length) { if (f.k === 'cop' || (f.armed && f.k === 'guard')) continue; hold(e, f); }
}
/** Is there a telephone in the place that still works? */
export const phones = (e: Env): boolean => e.p.fixes.some((q) => q.k === 'phone' && !e.n.fix[q.id]?.off);
/** Can this man be seen from where the crew is? */
export const inView = (e: Env, f: Folk): boolean => watched(e).has(f.r);
/** Is anybody close enough to put a hand on him? */
export function nearestTo(e: Env, f: { r: string; x: number; y: number }, from: Man[] = inside(e)): Man | undefined {
  let top: Man | undefined, v = 1e9;
  for (const m of from) {
    if (m.stuck || m.hurt > 1) continue;
    const d = m.r === f.r ? dist(m, f) : openTo(e, m.r, f.r) ? dist(m, f) + 6 : crewWay(e, m, f)?.len ?? 1e8;
    if (d < v) { v = d; top = m; }
  }
  return top;
}
export { chance, crewIn, dist, fmt, inside, lead, opens, wakeful };
