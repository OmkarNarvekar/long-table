// The street scores: a man with a bag, or a car with one in the back, is coming down the road, and somebody has to choose the
// moment. Until the word is given everybody stands about. The number on the button moves as he walks: how near he is, how far
// it is to the car, whether there is an alley to do it in, and where the policeman has got to.
import type { Folk, Man } from './types';
import { best, chance, clamp, dist, inside, lead, type Env } from './env';
import { did, drop, fixNow, halt, hold, leave, send, shake, stir } from './deeds';
import { say } from './lines';

export const markOf = (e: Env): Folk | undefined => e.n.folk.find((f) => f.has && f.from === undefined && f.st !== 'off');
/** Who will do it, if it is now. */
export function reacher(e: Env): Man | undefined {
  const f = markOf(e);
  if (!f) return undefined;
  if (f.k === 'car' || e.way.posts[0] === 'wheel') return e.n.men.find((m) => m.post === 'wheel') ?? lead(e);
  const free = inside(e).filter((m) => m.post !== 'watch' && m.post !== 'wheel');
  const from = free.length ? free : inside(e);
  let top: Man | undefined, v = -99;
  for (const m of from) { const q = -dist(m, f) * 0.05 + (e.n.mode === 'guise' ? (m.lv.talker ?? 0) + m.sk.cunning * 0.12 : (m.lv.muscle ?? 0) * 0.7 + (m.lv.gun ?? 0) * 0.5 + m.sk.nerve * 0.12); if (q > v) { v = q; top = m; } }
  return top;
}
export interface Moment { p: number; why: string[] }
/** How good a moment it is. */
export function moment(e: Env): Moment | undefined {
  const f = markOf(e), m = reacher(e);
  if (!f || !m || !e.n.signal) return undefined;
  const car = f.k === 'car';
  const why: string[] = [];
  let p = e.n.mode === 'guise' ? chance(e, m, 0.55, e.way.posts[0] === 'wheel' ? 'wheelman' : 'talker', 'cunning') : car ? chance(e, m, 0.62, 'wheelman', 'nerve') : chance(e, m, 0.68, 'muscle', 'nerve');
  // the middle of the block is the place: too early and he runs back, too late and he is at the door
  const off = Math.abs(f.x - 52);
  p -= off > 30 ? 0.2 : off > 18 ? 0.09 : off < 9 ? -0.06 : 0;
  if (f.x < 26) why.push('too near where he came from'); else if (f.x > 82) why.push('nearly at the door'); else if (off < 9) why.push('the middle of the block');
  if (!car) {
    const d = dist(f, m);
    p -= Math.min(0.24, Math.max(0, d - 10) * 0.007);
    if (d > 34) why.push('nobody near him'); else if (d < 13) why.push('close');
    if (Math.abs(f.x - 61) < 8) { p += 0.07; why.push('by the alley'); }
  }
  const cop = e.n.folk.find((q) => q.k === 'cop' && q.from === undefined && q.st !== 'off');
  if (cop) { const d = dist(cop, f); if (d < 42) { p -= 0.26 * (1 - d / 48); why.push('a policeman in the street'); } }
  const crowd = e.n.folk.filter((q) => q.k === 'cust' && q.from === undefined && q.st === 'calm' && dist(q, f) < 16).length;
  if (crowd) { p -= crowd * 0.035; why.push(crowd > 1 ? 'people round him' : 'somebody beside him'); }
  if (e.s.known.rounds) p += 0.04;
  const edge = e.n.had.edge ?? 0;
  if (edge) { p += edge / 100; why.push(edge > 0 ? 'his mind is somewhere else' : 'he is uneasy'); }
  return { p: Math.round(clamp(p, 0.05, 0.95) * 100) / 100, why: why.slice(-3) };
}
/** The word is given. */
export function now(e: Env) {
  const { n } = e;
  const f = markOf(e), m = reacher(e), at = moment(e);
  if (!n.signal || n.stop || n.over || !f || !m || !at) return;
  n.signal = undefined; n.had.nowp = Math.round(at.p * 100); n.had.went = n.t;
  for (const o of n.men) if (o !== m) drop(o);
  // one of the things that belong to this sort of work, soon after, when there is one and the dice say so
  const pool = e.way.trouble?.filter((k) => k !== 'chain' && k !== 'tug' && k !== 'ball_game' && k !== 'wrong_turn') ?? [];
  if (pool.length && e.rng.chance(0.85)) n.due.push({ k: e.rng.pick(pool), at: n.t + (n.mode === 'guise' ? e.rng.int(16, 30) : e.rng.int(5, 14)) });
  if (f.k === 'car' || e.way.posts[0] === 'wheel') { grab(e, m, f.id, f.k === 'car' ? 'block' : 'fare'); return; }
  f.path = undefined; f.go = undefined;
  const close = { r: f.r, x: f.x - 3, y: f.y + 1 };
  if (m.st === 'car') m.st = 'in';
  send(e, m, close, { k: 'grab', on: f.id, how: n.mode === 'guise' ? 'switch' : 'snatch', left: 3, of: 3 });
  m.path = m.path && m.path.length > 3 ? m.path.slice(-3) : m.path;       // he had been walking up behind for a while
  f.st = n.mode === 'guise' ? 'busy' : f.st; f.until = n.t + 60;
}
/** He has got a hand on it. */
export function grab(e: Env, m: Man, on: string, how?: string) {
  const { n, rng } = e;
  const f = n.folk.find((q) => q.id === on);
  if (!f?.has) return;
  const ok = rng.chance((n.had.nowp ?? 50) / 100);
  const bag = fixNow(e, f.has), fix = e.p.fixes.find((q) => q.id === f.has)!;
  fix.x = f.x; fix.y = f.y; fix.r = f.r;
  if (how === 'block') {
    f.path = undefined; f.go = undefined;
    if (ok) { f.st = 'held'; n.had.stopped = 1; shake(e, 4); stir(e, 12); say(e, 'The way is shut in front of {f} and behind it. It stops with its nose against your bumper.', 'good', { f }); halt(e, 'boxed', { f: f.id, m: lead(e).id }); } else halt(e, 'swerve', { f: f.id, m: m.id });
    return;
  }
  if (how === 'fare') { if (ok) { hold(e, f); f.st = 'busy'; f.until = 1e9; halt(e, rng.chance(0.6) ? 'ball_game' : 'fare', { f: f.id, m: m.id }); } else halt(e, 'no_fare', { f: f.id, m: m.id }); return; }
  if (how === 'switch') {
    if (!ok) { halt(e, 'fumbled', { f: f.id, m: m.id }); return; }
    takeCase(e, m, f);
    f.st = 'calm'; f.until = undefined; f.go = [['pn', 97, 30]]; f.ri = undefined;
    say(e, '{F} goes on down the street with {fhis} head up and the wrong case.', 'good', { f, m });
    did(m, 'switch'); n.had.walkaway = n.t;
    leave(e, false);
    return;
  }
  // the ordinary way
  if (ok) {
    f.path = undefined; f.go = undefined; hold(e, f);
    takeCase(e, m, f);
    say(e, '{M} {has|have} it off {fhim} before {fhe} knows what {fhe} has lost.', 'good', { f, m });
    did(m, 'grab');
    leave(e, false);
  } else halt(e, e.way.trouble?.includes('chain') && rng.chance(0.4) ? 'chain' : 'tug', { f: f.id, m: m.id });
  void bag;
}
/** What he was carrying is in somebody else's hands. */
export function takeCase(e: Env, m: Man, f: Folk) {
  const id = f.has;
  if (!id) return;
  const fix = e.p.fixes.find((q) => q.id === id)!, now = fixNow(e, id);
  const u = now.u ?? 0;
  m.v += fix.goods!.each * u; m.load += fix.goods!.bulk; now.u = 0; now.open = 1;
  f.has = undefined;
}
/** The best man for a job among the ones on their feet, or the player. */
export const who = (e: Env, role: Parameters<typeof best>[1], sk: Parameters<typeof best>[2]) => best(e, role, sk) ?? lead(e);
