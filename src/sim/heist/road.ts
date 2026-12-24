// The way home, when there is somebody behind. A few blocks of the city drawn as corners and streets. The car goes a corner at a
// time, and after it the police go one. They can see down a straight street and not round a bend, they do not fit in an alley,
// and they are only ever sure of the last place they saw you. It is over at a garage, at the bridge, or when they have lost you.
import { Rng, type RngState } from '../rng';
import type { Corner, Lane, Man, NightLine, Road, RoadCar } from './types';
import { clamp } from './env';

export interface RoadIn {
  seed: RngState; tail: number; year: number;
  driver: Man | undefined; gun: Man | undefined;
  fast: number; route: boolean; dark: boolean; own: boolean;
}
const W = 5, H = 6;
const STREETS = ['Mill Street', 'Cable Street', 'Harbour Street', 'Pearl Street', 'Tannery Lane', 'Orchard Street'];
const AVES = ['First', 'Second', 'the Avenue', 'Third', 'River Street'];
const at = (r: Road, id: number) => r.corners[id];
export const lanesAt = (r: Road, id: number): Lane[] => r.lanes.filter((l) => l.a === id || l.b === id);
export const other = (l: Lane, id: number) => (l.a === id ? l.b : l.a);
const laneBetween = (r: Road, a: number, b: number) => r.lanes.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
const say = (r: Road, s: string, k?: NightLine['k']) => { r.log.push({ t: r.turn, s, ...(k ? { k } : {}) }); };

/** Lay the streets out: a grid with some of it missing, a few alleys through the blocks, and two or three ways to be home. */
export function openRoad(i: RoadIn): Road {
  const rng = new Rng(i.seed);
  const corners: Corner[] = [], lanes: Lane[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) corners.push({ id: y * W + x, x: Math.round(12 + x * 19 + (rng.next() - 0.5) * 5), y: Math.round(10 + y * 16 + (rng.next() - 0.5) * 4) });
  const id = (x: number, y: number) => y * W + x;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < W - 1 && !(rng.chance(0.14) && y > 0 && y < H - 1)) lanes.push({ a: id(x, y), b: id(x + 1, y), k: 'street', n: STREETS[y] });
    if (y < H - 1 && !(rng.chance(0.12) && x !== 2)) lanes.push({ a: id(x, y), b: id(x, y + 1), k: 'street', n: AVES[x] });
  }
  // no corner is an island
  for (const c of corners) if (!lanes.some((l) => l.a === c.id || l.b === c.id)) { const x = c.id % W, o = x < W - 1 ? c.id + 1 : c.id - 1; lanes.push({ a: Math.min(c.id, o), b: Math.max(c.id, o), k: 'street', n: STREETS[Math.floor(c.id / W)] }); }
  // alleys go through the middle of a block, corner to corner
  for (let k = 0; k < 6; k++) { const x = rng.int(0, W - 2), y = rng.int(0, H - 2), down = rng.chance(0.5); const a = down ? id(x, y) : id(x + 1, y), b = down ? id(x + 1, y + 1) : id(x, y + 1); if (!laneBetweenRaw(lanes, a, b)) lanes.push({ a, b, k: 'alley' }); }
  const start = id(2, H - 1);
  const r: Road = {
    rng: i.seed, corners, lanes, at: start, cops: [], exits: [], turn: 0, hid: 0, steps: 0, hits: 0, log: [], had: {}, thrown: 0, ...(i.year >= 1932 ? { radio: 1 as const } : {}),
  };
  // where home is
  const gx = rng.chance(0.5) ? 0 : W - 1;
  r.exits.push({ at: id(gx, rng.int(1, 2)), k: 'garage', n: 'the lock-up' });
  r.exits.push({ at: id(rng.int(0, 1) ? 1 : 3, 0), k: 'bridge', n: 'the bridge' });
  if (i.own) r.exits.push({ at: id(gx ? 0 : W - 1, rng.int(2, 3)), k: 'home', n: 'our own streets' });
  // a street that is up, a parade of barrows: a man who drove it on Tuesday knows, and another finds out
  const shut = rng.shuffle(lanes.filter((l) => l.k === 'street' && !r.exits.some((x) => x.at === l.a || x.at === l.b) && l.a !== start && l.b !== start)).slice(0, 3);
  for (const l of shut) { l.shut = 1; if (i.route) l.n = `${l.n}, which is up`; }
  if (i.route) r.had.route = 1;
  r.had.fast = i.fast; r.had.lv = i.driver?.lv.wheelman ?? 0; r.had.nerve = i.driver?.sk.nerve ?? 8; r.had.gun = i.gun ? (i.gun.lv.gun ?? 0) + 1 : 0; r.had.dark = i.dark ? 1 : 0;
  // the first of them are at the end of the street already
  const from = [id(1, H - 1), id(3, H - 1), id(2, H - 2)];
  for (let k = 0; k < Math.max(1, i.tail); k++) r.cops.push({ id: k + 1, at: k === 2 ? id(rng.chance(0.5) ? 0 : 4, 2) : from[rng.chance(0.5) ? k % 2 : (k + 1) % 2], last: start });
  if (r.cops.length > 1 && r.cops[0].at === r.cops[1].at) r.cops[1].at = r.cops[0].at === from[0] ? from[1] : from[0];
  say(r, rng.pick(['You come out of the end of the street with the back door still open. There is a car behind that was not there before.', 'A bell behind you, and a lamp in the mirror. Whoever is in the back has started to count out loud.', 'You are away from the kerb, and so are they.']));
  if (!anyWay(r)) openUp(r);
  // and there is some road, however long, to every one of the places that would have him
  for (const x of r.exits) if (field(r, [r.at])[x.at] >= 99) { const q = x.at % W, o = q < W - 1 ? x.at + 1 : x.at - 1, up = x.at >= W ? x.at - W : x.at + W; for (const t of [o, up]) if (!laneBetween(r, x.at, t) && field(r, [r.at])[x.at] >= 99) r.lanes.push({ a: Math.min(x.at, t), b: Math.max(x.at, t), k: 'street', n: STREETS[Math.floor(x.at / W)] }); }
  return r;
}
const laneBetweenRaw = (ls: Lane[], a: number, b: number) => ls.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
/** Is there a road from here to somewhere? If the digging has cut the city in two, somebody fills in a hole. */
function anyWay(r: Road): boolean { const d = field(r, r.exits.map((x) => x.at), (l) => !l.shut); return d[r.at] < 99; }
function openUp(r: Road) { for (const l of r.lanes) if (l.shut) { l.shut = undefined; l.n = l.n?.replace(', which is up', ''); if (anyWay(r)) return; } for (let k = 0; k < r.corners.length - W && !anyWay(r); k++) if (!laneBetween(r, k, k + W)) r.lanes.push({ a: k, b: k + W, k: 'street', n: AVES[k % W] }); }
/** How far every corner is from the nearest of these. */
export function field(r: Road, from: number[], ok: (l: Lane) => boolean = () => true): number[] {
  const d = r.corners.map(() => 99);
  const q = [...from];
  for (const f of from) d[f] = 0;
  while (q.length) { const c = q.shift()!; for (const l of lanesAt(r, c)) { if (!ok(l)) continue; const o = other(l, c); if (d[o] > d[c] + 1) { d[o] = d[c] + 1; q.push(o); } } }
  return d;
}
/** Down a straight street, and no further than the lamps reach. */
export function sees(r: Road, cop: number, car: number): boolean {
  if (cop === car) return true;
  const a = cop % W, b = Math.floor(cop / W), x = car % W, y = Math.floor(car / W);
  if (a !== x && b !== y) return false;
  const reach = r.had.dark && r.had.lights ? 1 : r.had.dark ? 2 : 3;
  if (Math.abs(a - x) + Math.abs(b - y) > reach) return false;
  const sx = Math.sign(x - a), sy = Math.sign(y - b);
  for (let p = cop; p !== car; p += sx + sy * W) if (!laneBetween(r, p, p + sx + sy * W)) return false;
  return true;
}
export const seen = (r: Road) => r.cops.some((c) => !c.out && !c.lost && sees(r, c.at, r.at));

// ---------------------------------------------------------------- a turn

/** The corners he could go to next, and his chance where it is not a certainty. */
export function choices(r: Road): { at: number; p?: number; k: Lane['k']; shut?: boolean; two?: number }[] {
  const out: { at: number; p?: number; k: Lane['k']; shut?: boolean; two?: number }[] = [];
  for (const l of lanesAt(r, r.at)) {
    const o = other(l, r.at);
    const known = !!r.had.route || !!r.had[`up_${l.a}_${l.b}`];
    out.push({ at: o, k: l.k, ...(l.shut && known ? { shut: true } : {}), ...(l.k === 'alley' ? { p: alleyOdds(r) } : {}) });
  }
  return out;
}
export const alleyOdds = (r: Road) => Math.round(clamp(0.66 + r.had.lv * 0.09 + (r.had.nerve - 9) * 0.02 - r.hits * 0.05, 0.2, 0.96) * 100) / 100;
export const burstOdds = (r: Road) => Math.round(clamp(0.4 + r.had.lv * 0.11 + r.had.fast * 0.08 + (r.had.nerve - 9) * 0.02 - r.hits * 0.06, 0.1, 0.94) * 100) / 100;
export const shootOdds = (r: Road) => Math.round(clamp(0.22 + r.had.gun * 0.12, 0.1, 0.75) * 100) / 100;

const TAKEN = ['into {n}', 'left into {n}', 'round by {n}', 'along {n}, on the wrong side'];
/** He drives. `burst` asks for two corners in the time of one, straight on. */
export function driveTo(r: Road, to: number, burst = false) {
  const rng = new Rng(r.rng);
  if (r.over || r.stop) return;
  const l = laneBetween(r, r.at, to);
  if (!l) return;
  r.turn++; r.steps++; r.had.lights = 0; r.hid = 0;
  if (l.shut && !r.had[`up_${l.a}_${l.b}`] && !r.had.route) { r.had[`up_${l.a}_${l.b}`] = 1; say(r, rng.pick(['The street is up. There is a lamp, a hole, and a man asleep beside it. You have to back out.', 'Barrows, all across the road, and a man with his back to you selling eels.', 'A hay cart, a tram, and a policeman between them waving his arms at both.']), 'bad'); police(r, rng); return; }
  if (l.shut) return;
  if (l.k === 'alley') {
    const ok = rng.chance(alleyOdds(r));
    if (!ok) { r.hits++; say(r, rng.pick(['It is narrower than it was in daylight. You leave a wing on the wall, and a minute.', 'Ash cans, and a flight of steps nobody remembered. You get through it. It takes too long.']), 'bad'); r.was = r.at; r.at = to; police(r, rng); if (!r.over && !r.stop) police(r, rng); return; }
    say(r, rng.pick(['Through the alley with an inch on each side. Washing comes down on the bonnet.', 'In between two walls, with the lamps off, and out at the other end like a cork.']), 'good');
    r.was = r.at; r.at = to; police(r, rng, true); return;
  }
  if (burst) {
    const ok = rng.chance(burstOdds(r));
    const far = straight(r, r.at, to);
    if (ok && far !== undefined) { r.was = to; r.at = far; say(r, rng.pick(['Foot flat. Two corners go by before anybody breathes in.', 'It is a better car than theirs, or a worse driver. Two blocks, with the needle against the pin.']), 'good'); if (arrive(r)) return; police(r, rng); return; }
    if (!ok) { r.hits++; r.was = r.at; r.at = to; say(r, rng.pick(['The back goes. You go round once, all the way, and past the same lamp-post twice.', 'You take the corner with the kerb. Something has begun to knock.']), 'bad'); police(r, rng); if (!r.over && !r.stop) police(r, rng); return; }
  }
  r.was = r.at; r.at = to;
  if (r.steps <= 2 || rng.chance(0.5)) say(r, `You turn ${rng.pick(TAKEN).replace('{n}', l.n ?? 'the next street')}.`);
  if (arrive(r)) return;
  police(r, rng);
}
/** The next corner in the same line. */
export function straight(r: Road, a: number, b: number): number | undefined { const c = b + (b - a); const l = r.corners[c] ? laneBetween(r, b, c) : undefined; return l && l.k === 'street' && !l.shut ? c : undefined; }
function arrive(r: Road): boolean {
  const x = r.exits.find((q) => q.at === r.at);
  if (!x) return false;
  if (x.k === 'garage' && seen(r)) { say(r, 'You are at the lock-up with a police car looking at you. You cannot put it away in front of them.', 'bad'); return false; }
  r.over = 'away'; r.had.by = x.k === 'garage' ? 1 : x.k === 'bridge' ? 2 : 3;
  say(r, x.k === 'garage' ? 'In at the lock-up, and the doors are shut behind you before the engine has stopped. You sit in the dark and listen to them go by.' : x.k === 'bridge' ? 'Over the bridge. It is another county, and another man\'s police.' : 'These are our own streets. A cart has come out of a yard and stopped across the road behind you. The driver takes off his hat to you.', 'good');
  return true;
}
/** Stop in a dark place with the engine off, and wait. */
export function wait(r: Road) {
  if (r.over || r.stop) return;
  const rng = new Rng(r.rng);
  r.turn++; r.had.lights = 1;
  if (seen(r)) { say(r, 'You stop. They were looking straight at you.', 'bad'); police(r, rng); return; }
  r.hid++;
  say(r, r.hid === 1 ? rng.pick(['Lamps off, engine off, in under an arch. Somebody\'s breath is very loud.', 'You put it in behind a coal wagon and turn the key.']) : 'You are still there. A cat walks along the bonnet and looks in.');
  police(r, rng);
  if (!r.over && !r.stop && r.hid >= 3 && !seen(r)) { r.over = 'away'; r.had.by = 4; say(r, 'The bells have gone off towards the river. After a while you start the engine, and drive home at the speed of a hearse.', 'good'); }
}
/** Something heavy goes out of the back, under their wheels. It is worth so much. */
export function throwOut(r: Road): boolean {
  if (r.over || r.stop || r.thrown >= 3) return false;
  const rng = new Rng(r.rng);
  const c = r.cops.filter((x) => !x.out).sort((a, b) => field(r, [r.at])[a.at] - field(r, [r.at])[b.at])[0];
  if (!c || !sees(r, c.at, r.at)) return false;
  r.thrown++; c.lost = 2;
  say(r, rng.pick(['A sack goes out of the back and bursts. They could drive over it. They do not. One of them has got out, and is picking it up.', 'It opens in the air. For a moment the street behind you is full of money, and then it is full of people.']), 'good');
  return true;
}
/** Somebody leans out and shoots at the tyres. */
export function shootBack(r: Road): boolean {
  if (r.over || r.stop || !r.had.gun) return false;
  const rng = new Rng(r.rng);
  const c = r.cops.filter((x) => !x.out && sees(r, x.at, r.at))[0];
  if (!c) return false;
  r.turn++; r.had.shots = (r.had.shots ?? 0) + 1;
  if (rng.chance(shootOdds(r))) { c.out = 1; say(r, 'The front of it drops, and it goes into a barber\'s, quite gently, and the pole falls on it.', 'good'); } else { say(r, rng.pick(['It takes the lamp off, and makes them angry.', 'You have broken a window on the third floor.']), 'bad'); if (rng.chance(0.3)) { r.had.hurt = (r.had.hurt ?? 0) + 1; say(r, 'They are shooting too. The back window comes in, and somebody says "Oh," in a surprised way.', 'bad'); } }
  police(r, rng);
  return true;
}
/** They go a corner nearer to where they saw him last, or look about. */
function police(r: Road, rng: Rng, blind = false) {
  if (r.over) return;
  for (const c of r.cops) {
    if (c.out) continue;
    if (c.lost) { c.lost--; if (!c.lost) c.lost = undefined; continue; }
    if (!blind && sees(r, c.at, r.at)) c.last = r.at;
    if (c.last === undefined) { const o = lanesAt(r, c.at).filter((l) => l.k !== 'alley' && !l.shut); if (o.length) c.at = other(rng.pick(o), c.at); }
    else if (c.at !== c.last) { const d = field(r, [c.last], (l) => l.k !== 'alley' && !l.shut); const o = lanesAt(r, c.at).filter((l) => l.k !== 'alley' && !l.shut).map((l) => other(l, c.at)).sort((a, b) => d[a] - d[b])[0]; if (o !== undefined && d[o] < d[c.at]) c.at = o; }
    if (c.at === r.at) { r.stop = { k: 'caught', m: c.id }; say(r, rng.pick(['It is across the front of you, and there are two men getting out of it.', 'You come round the corner and there it is, sideways, with its doors open.']), 'bad'); return; }
    if (c.at === c.last && !sees(r, c.at, r.at)) c.last = undefined;
  }
  // the ones with a radio have told the others
  if (r.radio && r.turn === 3 && seen(r) && r.cops.length < 4) { const far = r.corners.filter((q) => field(r, [r.at])[q.id] >= 3 && !r.exits.some((x) => x.at === q.id)); const q = far.length ? rng.pick(far) : undefined; if (q) { r.cops.push({ id: r.cops.length + 1, at: q.id, last: r.at }); say(r, 'They have a radio. There is another one, ahead of you somewhere, and it is not using its bell.', 'bad'); } }
  if (!r.cops.some((c) => !c.out)) { r.over = 'away'; r.had.by = 4; say(r, 'There is nobody behind you. You look twice, and then somebody else looks.', 'good'); }
  else if (r.turn >= 5 && !seen(r) && r.cops.every((c) => c.out || c.last === undefined) && rng.chance(0.3)) { r.over = 'away'; r.had.by = 4; say(r, 'They have lost you. You can hear them doing it, three streets over.', 'good'); }
}

// ---------------------------------------------------------------- when they are in front

export interface RoadOpt { key: string; label: string; hint?: string; p?: number }
export function roadOpts(r: Road): RoadOpt[] {
  return [
    { key: 'ram', label: 'Do not stop.', hint: 'The wheel, and the nerve to hold it.', p: Math.round(clamp(0.44 + r.had.lv * 0.1 + (r.had.nerve - 9) * 0.02 - r.hits * 0.06, 0.1, 0.9) * 100) / 100 },
    { key: 'foot', label: 'Out, and over the wall. Every man for himself.', hint: 'You leave the car, and what is in it.' },
    { key: 'up', label: 'Hands on the roof. It is over.' },
  ];
}
export function answerRoad(r: Road, key: string): string {
  if (!r.stop) return '';
  const rng = new Rng(r.rng);
  const c = r.cops.find((x) => x.id === r.stop!.m);
  const o = roadOpts(r).find((x) => x.key === key);
  r.stop = undefined;
  if (!o) return '';
  if (key === 'ram') {
    r.hits++;
    if (rng.chance(o.p!)) { if (c) { c.out = 1; } say(r, 'You take the front off it. It goes round like a dropped plate, and you are through, with one lamp and a noise.', 'good'); police(r, rng); return r.log[r.log.length - 1].s; }
    r.over = 'wreck'; r.had.hurt = (r.had.hurt ?? 0) + 1; say(r, 'It is a good deal heavier than it looks. When it is quiet there is steam, and a wheel going round, and torches.', 'bad'); return r.log[r.log.length - 1].s;
  }
  if (key === 'foot') { r.over = 'wreck'; r.had.foot = 1; say(r, 'Four doors open at once. There is a wall, and a yard, and a dog, and another wall.'); return r.log[r.log.length - 1].s; }
  r.over = 'caught'; say(r, 'You put your hands on the roof. The metal is still warm.'); return r.log[r.log.length - 1].s;
}
/** The driver on his own, for when nobody is holding the phone. */
export function robotRoad(r: Road, limit = 60) {
  let i = 0;
  while (!r.over && i++ < limit) {
    if (r.stop) { answerRoad(r, roadOpts(r)[0].p! > 0.5 ? 'ram' : 'foot'); continue; }
    const cops = r.cops.filter((c) => !c.out).map((c) => c.at);
    const danger = field(r, cops, (l) => l.k !== 'alley' && !l.shut), home = field(r, r.exits.map((x) => x.at), (l) => !l.shut);
    if (!seen(r) && r.hid > 0) { wait(r); continue; }
    if (seen(r) && r.thrown < 1) throwOut(r);
    const opts = choices(r).filter((c) => !c.shut).map((c) => ({ c, v: -home[c.at] * 1.1 + Math.min(3, danger[c.at]) * 1.4 - (danger[c.at] <= 1 ? 3 : 0) + (c.k === 'alley' ? (c.p ?? 1) - 0.3 : 0) - (c.at === r.was ? 0.6 : 0) })).sort((a, b) => b.v - a.v);
    if (!opts.length) { wait(r); continue; }
    if (!seen(r) && opts[0].v < -3) { wait(r); continue; }
    driveTo(r, opts[0].c.at);
  }
  if (!r.over) r.over = 'away';
}
export const nearestCop = (r: Road): RoadCar | undefined => { const d = field(r, [r.at]); return r.cops.filter((c) => !c.out).sort((a, b) => d[a.at] - d[b.at])[0]; };
export { at as cornerAt };
