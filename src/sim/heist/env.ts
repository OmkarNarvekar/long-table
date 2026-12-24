// What every rule of the night has in its hands: the place, the men, the clock and the night's own dice. The night never
// touches the city. What it does to the city (who died, who talked, whose money it was) is worked out afterwards in after.ts.
import { Rng } from '../rng';
import type { Role } from '../data/jobs';
import type { SkillKey } from '../types';
import type { Door, Fix, Folk, Know, Man, Night, Place, Room, Score, Step, Way } from './types';

export interface Env {
  s: Score; n: Night; p: Place; way: Way; rng: Rng; year: number;
  m?: Man; f?: Folk; r?: string;
  /** The wording last picked by `fresh`, so that a choice can use it up. */
  said?: string;
}

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export const roomOf = (e: Env, id: string): Room => e.p.rooms.find((r) => r.id === id) ?? e.p.rooms[0];
export const doorOf = (e: Env, id: string): Door | undefined => e.p.doors.find((d) => d.id === id);
export const fixOf = (e: Env, id: string): Fix | undefined => e.p.fixes.find((f) => f.id === id);
export const middle = (r: Room) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
/** Somewhere to stand in a room, off the walls. */
export function spot(e: Env, id: string, m = 5): { x: number; y: number } {
  const r = roomOf(e, id);
  const mx = Math.min(m, r.w / 2 - 1), my = Math.min(m, r.h / 2 - 1);
  return { x: Math.round((r.x + mx + e.rng.next() * (r.w - 2 * mx)) * 10) / 10, y: Math.round((r.y + my + e.rng.next() * (r.h - 2 * my)) * 10) / 10 };
}

export const knows = (e: Env, k: Know) => !!e.s.known[k];
export const has = (e: Env, k: string) => (e.s.have[k] ?? 0) > 0;
export const trait = (m: Man, t: string) => m.tr.includes(t);

/** The men on their feet inside, and all the ones who are still anybody's worry. */
export const inside = (e: Env): Man[] => e.n.men.filter((m) => m.st === 'in');
export const around = (e: Env): Man[] => e.n.men.filter((m) => m.st === 'in' || m.st === 'car');
export const crewIn = (e: Env, room: string): Man[] => e.n.men.filter((m) => m.st === 'in' && m.r === room);
export const lead = (e: Env): Man => e.n.men.find((m) => m.you && (m.st === 'in' || m.st === 'car')) ?? around(e)[0] ?? e.n.men[0];
export const upright = (f: Folk) => f.st === 'calm' || f.st === 'look' || f.st === 'busy' || f.st === 'alarmed';
export const wakeful = (f: Folk) => f.st === 'calm' || f.st === 'look' || f.st === 'alarmed';
/** Anybody who would call out if he saw something. */
export const trouble = (f: Folk) => (f.st === 'calm' || f.st === 'look') && f.k !== 'car';
export const folkIn = (e: Env, room: string) => e.n.folk.filter((f) => f.r === room && f.from === undefined && f.st !== 'fled' && f.st !== 'off');

/** What an ordinary made man brings to a thing he was never taught: most of them are fours and fives. */
export const MID = 5;
const BONUS = [-0.06, 0.08, 0.16, 0.24];
/** His chance at a thing: what it is worth in the abstract, his trade, his head, his nerves and the state he is in. */
export function chance(e: Env, m: Man, base: number, role?: Role, sk?: SkillKey): number {
  let p = base;
  if (role) p += BONUS[m.lv[role] ?? 0];
  if (sk) p += (m.sk[sk] - MID) * 0.02;
  if (role === 'gun' && m.you && e.s.have.piece) p += e.s.have.piece / 100;
  if (m.calm < 50) p -= (50 - m.calm) * 0.004;
  p -= m.hurt * 0.12;
  return Math.round(clamp(p, 0.05, 0.96) * 100) / 100;
}
/** The best of the men who are there for it. */
export function best(e: Env, role: Role | undefined, sk: SkillKey | undefined, from: Man[] = inside(e)): Man | undefined {
  let top: Man | undefined, v = -99;
  for (const m of from) {
    if (m.stuck || m.hurt > 1) continue;
    const q = (role ? (m.lv[role] ?? 0) * 4 : 0) + (sk ? m.sk[sk] * 0.6 : 0) + (m.you ? 0.4 : 0);
    if (q > v) { v = q; top = m; }
  }
  return top;
}

// ---------------------------------------------------------------- the way from here to there

type At = { r: string; x: number; y: number };
/** Through which doors, and in which order. `cost` says what a door costs to go through, or nothing if it cannot be gone through. */
export function route(p: Place, from: At, to: At, cost: (d: Door, from: string) => number | undefined): { steps: Step[]; doors: Door[]; len: number } | undefined {
  if (from.r === to.r) return { steps: [{ x: to.x, y: to.y, r: to.r }], doors: [], len: dist(from, to) };
  const bestTo = new Map<string, number>([[from.r, 0]]);
  const open: { r: string; x: number; y: number; c: number; steps: Step[]; doors: Door[]; been: string[] }[] = [{ r: from.r, x: from.x, y: from.y, c: 0, steps: [], doors: [], been: [from.r] }];
  let end: { steps: Step[]; doors: Door[]; len: number } | undefined;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].c < open[bi].c) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (end && cur.c >= end.len) break;
    if (cur.r === to.r) {
      const len = cur.c + dist(cur, to);
      if (!end || len < end.len) end = { steps: [...cur.steps, { x: to.x, y: to.y, r: to.r }], doors: cur.doors, len };
      continue;
    }
    if (cur.c > (bestTo.get(cur.r) ?? 1e9) + 30) continue;
    for (const d of p.doors) {
      const fwd = d.a === cur.r;
      if (!fwd && d.b !== cur.r) continue;
      const next = fwd ? d.b : d.a;
      if (cur.been.includes(next)) continue;
      const k = cost(d, cur.r);
      if (k === undefined) continue;
      const far = d.x2 !== undefined;
      const here = far && !fwd ? { x: d.x2!, y: d.y2! } : { x: d.x, y: d.y };
      const there = far ? (fwd ? { x: d.x2!, y: d.y2! } : { x: d.x, y: d.y }) : here;
      const c = cur.c + dist(cur, here) + (far ? 14 : 0) + k;
      if (c >= (bestTo.get(next) ?? 1e9) + 12) continue;
      if (c < (bestTo.get(next) ?? 1e9)) bestTo.set(next, c);
      open.push({ r: next, x: there.x, y: there.y, c, doors: [...cur.doors, d], been: [...cur.been, next], steps: [...cur.steps, { ...here, r: cur.r }, far ? { ...there, r: next, j: 1, w: 3 } : { ...there, r: next }] });
    }
  }
  return end;
}

export const lockOf = (e: Env, d: Door): number => (e.n.doors[d.id]?.open ? 0 : e.n.doors[d.id]?.lock ?? d.lock);
/** Does it open to the hand, from this side? */
export const opens = (e: Env, d: Door, from: string): boolean => lockOf(e, d) === 0 || d.free === from;
const hidden = (e: Env, d: Door) => !!d.hid && !knows(e, 'back') && !e.n.doors[d.id]?.open;

/** The way for one of the crew: only what is open. */
export const crewWay = (e: Env, from: At, to: At) => route(e.p, from, to, (d, r) => (hidden(e, d) || !opens(e, d, r) ? undefined : d.k === 'window' || d.k === 'hatch' ? 8 : 0));
/** The way if every lock could be dealt with, and what each would cost: it tells a man which door to start on. */
export const openWay = (e: Env, from: At, to: At) => route(e.p, from, to, (d, r) => {
  if (hidden(e, d)) return undefined;
  if (opens(e, d, r)) return 0;
  if (d.lk === 'wall') return e.way.enter === 'next' ? 5 : undefined;
  if (d.lk === 'glass') return e.n.mode === 'open' ? 6 : 60;
  if (d.lk === 'safe') return 60;
  return 14 + lockOf(e, d) * 22;
});
/** The people who belong there have keys, and do not use skylights. */
export const folkWay = (e: Env, f: Folk, to: At) => route(e.p, f, to, (d) => (d.k === 'hatch' || d.k === 'hole' || d.k === 'window' || d.k === 'lift' || d.lk === 'safe' ? undefined : f.k === 'cust' || f.k === 'guest' ? (lockOf(e, d) ? undefined : 0) : 0));

/** Rooms that are one room as far as eyes are concerned. */
export function openTo(e: Env, a: string, b: string): boolean {
  return a === b || e.p.doors.some((d) => (d.k === 'arch' || d.k === 'step') && ((d.a === a && d.b === b) || (d.a === b && d.b === a)));
}
/** Every room somebody in the crew has his eyes on now. */
export function watched(e: Env): Set<string> {
  const out = new Set<string>();
  for (const m of e.n.men) {
    if (m.st !== 'in' && m.st !== 'car') continue;
    out.add(m.r);
    for (const r of e.p.rooms) if (openTo(e, m.r, r.id)) out.add(r.id);
    if (m.doing?.k === 'watch') for (const r of fixOf(e, m.doing.on ?? '')?.sees ?? []) out.add(r);
  }
  return out;
}
/** Somebody is standing lookout who can see this room. */
export const lookout = (e: Env, room: string): Man | undefined => e.n.men.find((m) => m.st === 'in' && m.doing?.k === 'watch' && (fixOf(e, m.doing.on ?? '')?.sees ?? []).includes(room));
