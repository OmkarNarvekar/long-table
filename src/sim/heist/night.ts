// The night itself: a clock that runs while the men work. Each turn of it the people in the building walk where they walk, the
// men do what they were posted to do (or what they have just been told), and when something has to be decided the clock stops
// and asks (trouble.ts). Nothing here knows about the city: it plays on the plan and keeps its own dice, so a night can be
// saved in the middle, and played out again the same.
import { Rng, type RngState } from '../rng';
import type { Doing, Door, Fix, Folk, FolkKind, Man, Mode, Night, Post, Score, Stop, Way } from './types';
import { around, best, chance, clamp, crewIn, crewWay, dist, doorOf, fixOf, folkIn, inside, knows, lead, lockOf, lookout, MID, middle, openTo, opens, openWay, roomOf, spot, trait, trouble, upright, watched, type Env } from './env';
import { beside, bolt, callLaw, canCarry, did, doorNow, drop, DT, fixNow, fixOpen, halt, hold, later, leave, live, nearestTo, once, openDoor, phones, seenBy, send, sendFolk, shake, steady, stir, STRIDE, tie, trip, unitsIn } from './deeds';
import { pickLine, say, TALK, tell } from './lines';
import { grab } from './kerb';

export interface NightIn {
  way: Way; year: number; seed: RngState; men: Man[];
  /** From the police: minutes to the first car, how many men, how ready to shoot. */
  law: { mins: number; men: number; shoot: number };
  car: { cap: number; fast: number };
  name: (k: FolkKind, sex: 'm' | 'f', i: number) => { n: string; name?: string; sex?: 'm' | 'f'; pid?: number };
}
const KIND: Record<FolkKind, { n: string; tough: number; brave: number }> = {
  watch: { n: 'the watchman', tough: 9, brave: 9 }, guard: { n: 'the guard', tough: 10, brave: 10 }, cop: { n: 'the patrolman', tough: 12, brave: 13 },
  clerk: { n: 'the clerk', tough: 7, brave: 8 }, boss: { n: 'the owner', tough: 8, brave: 9 }, cust: { n: 'a customer', tough: 8, brave: 8 }, maid: { n: 'the maid', tough: 7, brave: 8 },
  guest: { n: 'a guest', tough: 8, brave: 8 }, mark: { n: 'the messenger', tough: 8, brave: 9 }, driver: { n: 'the driver', tough: 10, brave: 9 }, hand: { n: 'one of the hands', tough: 11, brave: 9 },
  car: { n: 'the car', tough: 10, brave: 10 }, dog: { n: 'the dog', tough: 8, brave: 12 },
};

// ---------------------------------------------------------------- opening

export function openNight(s: Score, i: NightIn): Env {
  const { way } = i;
  const rng = new Rng(i.seed);
  for (const k of way.known ?? []) s.known[k] = 1;
  const p = s.place!;
  const alarm = way.alarm === 'era' ? (i.year < 1927 ? 'none' : i.year < 1955 ? 'bell' : 'wire') : way.alarm === 'wire' && i.year < 1932 ? 'bell' : way.alarm;
  const n: Night = {
    rng: i.seed, at: way.at[0] * 3600 + way.at[1] * 60, t: 0, mode: way.mode, ...(way.signal ? { signal: 1 as const } : {}),
    stir: way.signal ? 0 : Math.round(s.wary * 0.35), top: 0, shouts: 0, alarm, law: { mins: Math.max(2, i.law.mins - (s.wary >= 50 ? 1 : 0)), men: i.law.men, shoot: i.law.shoot },
    men: i.men, folk: [], doors: {}, fix: {},
    car: { r: way.car, ...middle(p.rooms.find((r) => r.id === way.car)!), load: 0, v: 0, cap: i.car.cap, fast: i.car.fast },
    end: way.mins * 60, due: [], had: {}, log: [], tally: { shots: 0, hurt: 0, dead: 0, cop: 0, faces: 0, broke: 0, kind: 0 },
  };
  s.night = n;
  const e: Env = { s, n, p, way, rng, year: i.year };
  const cr = roomOf(e, way.car);
  // the car stands where it can get out: near an end of the street, on the near side
  n.car.x = way.t === 'street' ? (way.car === 'lot' ? cr.x + 9 : 56) : clamp(50 + (cr.x + cr.w / 2 > 60 ? 14 : -18), cr.x + 8, cr.x + cr.w - 8);
  n.car.y = way.t === 'street' ? (way.car === 'lot' ? cr.y + 13 : 55) : cr.y + cr.h * 0.6;
  for (const [id, lock] of Object.entries(way.set ?? {})) n.doors[id] = { lock };
  if (s.have.key) { const w = openWay(e, { r: way.enter, ...middle(roomOf(e, way.enter)) }, { r: wants(e)[0]?.r ?? way.enter, x: 50, y: 50 }); const d = w?.doors.find((q) => lockOf(e, q) > 0 && q.lk !== 'wall'); if (d) n.doors[d.id] = { lock: 0 }; }
  // the people
  way.folk.forEach((sp, ix) => {
    if (sp.p !== undefined && !rng.chance(sp.p)) return;
    if (sp.k === 'cop' && s.have.beat) return;
    const base = KIND[sp.k];
    const sex = sp.sex ?? (sp.k === 'cust' || sp.k === 'clerk' || sp.k === 'guest' ? (rng.chance(0.5) ? 'f' : 'm') : sp.k === 'maid' ? 'f' : 'm');
    const w = i.name(sp.k, sex, ix);
    const at = sp.x !== undefined ? { x: p.flip ? 100 - sp.x : sp.x, y: sp.y ?? 50 } : spot(e, sp.r);
    const f: Folk = {
      id: `${sp.k}${ix}`, k: sp.k, n: sp.n ?? (w.n || base.n), ...(w.name ? { name: w.name } : {}), ...(w.pid !== undefined ? { pid: w.pid } : {}), sex: w.sex ?? sex, r: sp.r, ...at,
      st: sp.asleep ? 'asleep' : sp.bought ? 'bought' : 'calm', tough: sp.tough ?? base.tough, brave: sp.brave ?? base.brave,
      ...(sp.armed ? { armed: 1 as const } : {}), ...(sp.round ? { round: sp.round, ri: 0, wait: Math.round(sp.round[0][1] * (0.4 + rng.next() * 0.6)) } : {}),
      ...(sp.go ? { go: sp.go } : {}), ...(sp.pace ? { pace: sp.pace } : {}), ...(sp.has ? { has: sp.has } : {}), ...(sp.from !== undefined ? { from: Math.round(sp.from * (0.75 + rng.next() * 0.5)) } : {}),
    };
    n.folk.push(f);
  });
  // two customers are two people
  const seen = new Map<string, number>();
  for (const f of n.folk) { const c = (seen.get(f.n) ?? 0) + 1; seen.set(f.n, c); if (c > 1 && /^the /.test(f.n)) f.n = f.n.replace(/^the /, c === 2 ? 'the other ' : 'the third '); }
  if (way.beat && way.mode === 'quiet') n.due.push({ k: 'beat', at: s.have.beat ? 1e9 : rng.int(3, 9) * 60 });
  // the crew, in the room they come in by
  const er = roomOf(e, way.enter);
  n.men.forEach((m, ix) => {
    const at = way.signal ? waitingAt(e, m, ix) : { r: way.enter, x: clamp(er.x + er.w / 2 + (ix - n.men.length / 2) * 7, er.x + 4, er.x + er.w - 4), y: er.y + er.h / 2 };
    m.r = at.r; m.x = at.x; m.y = at.y;
    if (m.post === 'wheel' && !way.signal) { m.r = way.car; m.x = n.car.x; m.y = n.car.y; m.st = 'car'; }
    if (m.post === 'wheel' && way.signal) { m.r = way.car; m.x = n.car.x; m.y = n.car.y; m.st = 'car'; }
  });
  // what is going to go wrong, and when: two or three of the things that belong to this way in
  const pool = rng.shuffle([...(way.trouble ?? [])]);
  const span = way.span ?? (way.mode === 'quiet' ? 40 * 60 : way.mode === 'guise' ? 14 * 60 : 200);
  const k = way.signal ? 0 : way.mode === 'open' ? 2 : 3;
  pool.slice(0, k).forEach((t, j) => n.due.push({ k: t, at: Math.round(span * ((j + 0.35 + rng.next() * 0.6) / k)) }));
  // on a street there is something before the word as well as after it
  if (way.signal && rng.chance(0.85)) n.due.push({ k: rng.pick(['talking', 'cop_shoe', 'crosses', 'second_man']), at: rng.int(58, 84) });
  say(e, way.signal ? pickLine(e, 'open_wait', OPEN_WAIT) : pickLine(e, `open_${way.t}_${way.mode}`, OPENING[`${way.t}.${way.mode}`] ?? OPENING[way.mode]));
  if (way.mode === 'open' && !way.signal) begin(e);
  return e;
}
const OPEN_WAIT = ['Everybody is where they said they would be. The street does not know it yet.', 'You are all in your places, and trying to look like men with nowhere to go.', 'It is an ordinary street. A boy is bouncing a ball against a wall.'];
const OPENING: Record<string, string[]> = {
  quiet: ['The car stops with its lights off. Nobody slams a door.', 'It is later than anybody wants to be up. You go in one at a time.'],
  guise: ['You walk in at the front, talking about something else.', 'Nobody looks up. That is what the clothes are for.'],
  open: ['The car doors open together.', 'Hats down. You go in all at once.'],
  'loft.quiet': ['Four floors up there is one yellow window, and somebody moving behind it.', 'The alley smells of cats and wet cardboard. The loft is four floors up.'],
  'bank.quiet': ['Two nights of digging. There is one more course of brick, and then the bank.', 'The rented shop is ankle deep in brick dust. On the other side of the wall it is very quiet.'],
  'shop.quiet': ['The alley door opens on the dresser\'s key. It smells of polish inside.', 'You stand in the dark among the glass cases, waiting for your eyes.'],
  'house.quiet': ['The house has one light on, over the front door, for show.', 'Wet grass, and then gravel, which is the worst thing there is to walk on.'],
  'rail.quiet': ['The train stands and ticks as it cools. There is a lamp moving at the far end.', 'A mile of dark cars, and only one that matters.'],
  'freight.quiet': ['The runway lights are blue. A propeller is turning over somewhere, for no reason you can see.', 'The night trucks come at six. Until then it is a very large shed with very few people in it.'],
  'bank.open': ['The doors swing. For a second it is only men coming into a bank.', 'Twelve customers a minute go through those doors. You are the next four.'],
  'shop.open': ['The bell over the door rings, the way it does for everybody.'],
  'rail.open': ['The brakes go on along the whole length of her, and then she stands there breathing.', 'The red lamp holds. The engine blows once, asking.'],
  'track.guise': ['The last race is in the books. Eleven thousand people are looking for their hats.', 'You have the caps, the canvas sacks and the walk. Now it is only a corridor.'],
  'house.guise': ['The door is opened by somebody who has opened it forty times today.', 'You wipe your feet. It is that kind of house.'],
  'depot.open': ['It is ten past five, and the only light in the street is theirs.', 'The side door is on the latch, as promised. You can hear a radio, or a man who sings like one.'],
};
/** Where a man stands about before the word is given. */
function waitingAt(e: Env, m: Man, ix: number): { r: string; x: number; y: number } {
  if (m.post === 'watch') { const f = fixOf(e, 'look1')!; m.doing = { k: 'watch', on: 'look1', left: 0, of: 0 }; return { r: f.r, x: f.x, y: f.y }; }
  if (e.way.enter === 'lot') return { r: 'lot', x: 66 + ix * 4, y: 82 };
  const at = [{ r: 'pn', x: 40, y: 27 }, { r: 'door1', x: 33, y: 19 }, { r: 'al', x: 61, y: 16 }, { r: 'ps', x: 46, y: 70 }];
  return at[(ix + (e.way.enter === 'ps' ? 1 : 0)) % at.length];
}
/** The guns come out: whoever is in the room is on the floor. */
function begin(e: Env) {
  const m = lead(e);
  tell(e, 'in_open', undefined, { m });
}

// ---------------------------------------------------------------- what they came for

/** What the crew is there to carry away, best first. A thing nobody told them about is not on the list until it is found. */
export function wants(e: Env): Fix[] {
  const w = e.way.want;
  const all = e.p.fixes.filter((f) => f.goods && (!w || w.includes(f.id)) && (!f.extra || e.n.had[`found_${f.id}`] || (w?.includes(f.id) ?? false)));
  return w ? all.sort((a, b) => w.indexOf(a.id) - w.indexOf(b.id)) : all.sort((a, b) => b.goods!.each * b.goods!.u - a.goods!.each * a.goods!.u);
}
const left = (e: Env) => wants(e).filter((f) => unitsIn(e, f.id) > 0 && !e.n.fix[f.id]?.off);
const at = (e: Env, id: string, not?: Man) => e.n.men.filter((m) => m !== not && m.st === 'in' && (m.doing?.on === id || m.then?.on === id)).length;

// ---------------------------------------------------------------- what a man does next

/** Doors and boxes: the ways of opening them that this man has, and how long each takes him. */
export function ways(e: Env, m: Man, id: string): { how: string; secs: number; p: number }[] {
  const lv = m.lv.mechanic ?? 0;
  const d = doorOf(e, id), f = fixOf(e, id);
  const open = e.n.mode === 'open';
  const lock = d ? lockOf(e, d) : e.n.fix[id]?.lock ?? f?.lock ?? 0;
  const out: { how: string; secs: number; p: number }[] = [];
  if (d && d.lk !== 'safe') {
    if (d.lk === 'wall') return [{ how: 'dig', secs: 14 * 60, p: 1 }];
    if (d.lk === 'glass') { if (!open) out.push(lv > 0 ? { how: 'cut', secs: [0, 120, 80, 50][lv], p: 0.94 } : { how: 'paper', secs: 100, p: chance(e, m, 0.86, 'mechanic', 'cunning') }); out.push({ how: 'smash', secs: 6, p: 1 }); return out; }
    if (open) return [{ how: 'force', secs: [0, 6, 12, 40][lock], p: 1 }];
    if (e.n.mode === 'guise' && folkNear(e, d).length) out.push({ how: 'ask', secs: 18, p: chance(e, m, 0.62, 'talker', 'presence') });
    const cased = knows(e, 'doors');
    if (e.s.have.cutters && (d.k === 'grille' || d.k === 'gate')) out.push({ how: 'cutters', secs: 25, p: 1 });
    out.push({ how: 'pick', secs: Math.round([260, 160, 100, 60][lv] * [0, 0.7, 1, 1.6][lock] * (cased ? 0.8 : 1)), p: chance(e, m, 0.74 - lock * 0.09 + (cased ? 0.07 : 0), 'mechanic') });
    out.push({ how: 'force', secs: [0, 25, 40, 120][lock], p: 1 });
    return out;
  }
  // a box, or a vault door, which is a box with a room in it
  const hard = lock;
  const key = open && !e.n.had.nokey ? opener(e) : undefined;
  if (key && !(f && (f.k === 'case' || f.k === 'boxes' || f.k === 'truck'))) out.push({ how: 'make', secs: 30, p: clamp(chance(e, m, 0.6, 'gun', 'presence') - (key.brave - 9) * 0.03 + (knows(e, 'who') ? 0.14 : 0), 0.05, 0.96) });
  if (f && f.k === 'case' && e.n.mode === 'guise' && lock) return [{ how: 'palm', secs: [45, 32, 24, 16][lv], p: chance(e, m, 0.74, 'mechanic', 'cunning') }, { how: 'smash', secs: 3, p: 1 }];
  if (f && (f.k === 'case' || f.k === 'boxes' || f.k === 'truck') && lock) { out.push({ how: f.k === 'case' ? 'smash' : 'bar', secs: f.k === 'case' ? 3 : f.k === 'truck' ? 45 : 60, p: 1 }); return out; }
  if (e.s.have.combo) out.push({ how: 'combo', secs: 40, p: 0.96 });
  const read = knows(e, 'box') ? 1 : 0;
  if (lv > 0) out.push({ how: 'dial', secs: Math.round([0, 22, 15, 9][lv] * 60 * [0, 0.6, 0.9, 1.4][hard] * (read ? 0.8 : 1)), p: chance(e, m, 0.72 - hard * 0.12 + read * 0.1, 'mechanic', 'discretion') });
  if (e.s.have.drill) out.push({ how: 'drill', secs: Math.round([15, 10, 8, 6][lv] * 60 * [0, 0.6, 1, 1.5][hard] * (read ? 0.75 : 1)), p: 0.97 });
  if (e.s.have.soup) out.push({ how: 'soup', secs: 210, p: chance(e, m, 0.74 + read * 0.08, 'mechanic', 'nerve') });
  if (hard < 3) out.push({ how: 'peel', secs: Math.round([18, 13, 10, 8][lv] * 60 * [0, 0.6, 1.1, 2][hard]), p: 0.9 });
  return out;
}
/** Somebody in the room with the numbers in his head. */
export const opener = (e: Env): Folk | undefined => e.n.folk.find((f) => f.k === 'boss' && f.from === undefined && (f.st === 'held' || f.st === 'tied' || f.st === 'calm' || f.st === 'bought')) ?? e.n.folk.find((f) => f.k === 'clerk' && f.from === undefined && !!e.p.rooms.find((r) => r.id === f.r) && (f.st === 'held' || f.st === 'tied') && (e.p.t === 'track' || e.p.t === 'rail'));
const folkNear = (e: Env, d: Door) => e.n.folk.filter((f) => (f.r === d.a || f.r === d.b) && f.st === 'calm' && f.from === undefined);
/** What each way of opening a thing sounds like, a turn. */
const RACKET: Record<string, number> = { cutters: 1.2, paper: 0.4, pick: 0.3, dial: 0, cut: 1, dig: 1.1, drill: 2.3, peel: 1.7, bar: 1.4, force: 0, smash: 0, soup: 0, combo: 0, ask: 0, palm: 0, make: 0 };

/** The door or the box he would start on to get at something worth having. */
function obstacle(e: Env, m: Man): { id: string; box?: boolean } | undefined {
  // the alarm first, if he knows it is there and there is anything on it in the way
  const targets = left(e);
  for (const f of targets) {
    const c = middle(roomOf(e, f.r));
    const w = openWay(e, m, { r: f.r, x: c.x, y: c.y });
    if (!w) continue;
    let r = m.r;
    const shut: Door[] = [];
    for (const d of w.doors) { if (!opens(e, d, r)) shut.push(d); r = d.a === r ? d.b : d.a; }
    const box = !fixOpen(e, f.id);
    const wire = e.p.fixes.find((q) => q.k === 'alarm');
    if (wire && e.n.mode !== 'open' && e.n.alarm !== 'none' && !e.n.had.wire && !e.n.had.wire_left && (knows(e, 'alarm') || e.n.had.saw_alarm) && !at(e, wire.id, m) && (shut.some((d) => d.wired) || (box && f.wired) || targets.some((q) => q.wired))) {
      const ww = openWay(e, m, wire);
      if (ww) {
        let wr = m.r;
        for (const d of ww.doors) { if (!opens(e, d, wr) && !d.wired) return at(e, d.id, m) ? undefined : { id: d.id }; wr = d.a === wr ? d.b : d.a; }
        if (!ww.doors.some((d) => d.wired && !opens(e, d, d.a))) return { id: wire.id };
      }
    }
    const first = shut.find((d) => !at(e, d.id, m));
    if (shut.length) { if (first && first === shut[0]) return { id: first.id }; continue; }
    if (box && !at(e, f.id, m)) return { id: f.id, box: true };
  }
  return undefined;
}
/** Something open with something still in it. */
function toBag(e: Env, m: Man): Fix | undefined {
  let top: Fix | undefined, v = -1;
  for (const f of left(e)) {
    if (!fixOpen(e, f.id) || carriedBy(e, f.id)) continue;
    if (m.load + f.goods!.bulk > canCarry(m)) continue;
    const on = at(e, f.id, m);
    if (on >= 2) continue;
    const w = crewWay(e, m, f);
    if (!w) continue;
    const worth = (f.goods!.each / (f.goods!.secs + 8)) / (1 + on * 0.6) / (1 + w.len / 220);
    if (worth > v) { v = worth; top = f; }
  }
  return top;
}
/** The man who is walking down the street with it. */
export const carriedBy = (e: Env, fix: string): Folk | undefined => e.n.folk.find((f) => f.has === fix && f.st !== 'held' && f.st !== 'tied' && f.st !== 'down' && f.st !== 'dead' && f.st !== 'fled');

function toCar(e: Env, m: Man): boolean {
  const c = e.n.car;
  if (c.gone || c.away !== undefined) return false;
  if (m.r === c.r && dist(m, c) < 5) { m.doing = { k: 'load', left: m.load ? 10 : 0, of: 10 }; return true; }
  return send(e, m, { r: c.r, x: c.x, y: c.y }, { k: 'load', left: m.load ? 10 : 0, of: 10 });
}
const work = (e: Env, m: Man, id: string, d: Doing): boolean => { const b = beside(e, m, id); return !!b && send(e, m, b, d); };

/** Put him on a door, a box or the alarm. The slow quiet way is the one he takes unless he has been told. */
export function setTo(e: Env, m: Man, id: string, how?: string): boolean {
  const f = fixOf(e, id);
  if (f?.k === 'alarm') { const lv = m.lv.mechanic ?? 0; const secs = [260, 170, 110, 70][lv]; return work(e, m, id, { k: 'wire', on: id, left: secs, of: secs }); }
  const now = f ? fixNow(e, id) : doorNow(e, id);
  const list = ways(e, m, id);
  if (!list.length) return false;
  const pick = list.find((x) => x.how === (how ?? now.how)) ?? list.find((x) => x.how === 'ask') ?? list[0];
  // a thing half drilled is half drilled, whoever takes it up again
  const secs = now.how === pick.how && now.left ? now.left : pick.secs;
  if (now.how !== pick.how) now.left = undefined;
  now.how = pick.how;
  if (pick.how === 'make') { const b = opener(e), at = beside(e, m, id); if (b && at) { hold(e, b); sendFolk(e, b, { r: at.r, x: at.x + 5, y: at.y }); } }
  return work(e, m, id, { k: f ? 'box' : doorOf(e, id)?.lk === 'safe' ? 'box' : 'door', on: id, how: pick.how, left: secs, of: Math.max(secs, pick.secs) });
}
const isBox = (e: Env, id: string) => { const f = fixOf(e, id); return !!f && (f.k === 'safe') || doorOf(e, id)?.lk === 'safe'; };

/** What he does when nobody has told him anything. */
function next(e: Env, m: Man) {
  const { n } = e;
  if (n.out || n.car.load >= n.car.cap) {
    if (m.load || n.out) { if (!toCar(e, m)) escape(e, m); return; }
    // the back is full and his hands are empty: when that is true of everybody, there is nothing to stay for
    if (!n.signal) { n.idle = (n.idle ?? 0) + 1; if (n.idle > around(e).length * 3 && !n.men.some((o) => o.st === 'in' && o.load)) leave(e, false); }
    return;
  }
  if (n.signal) return;
  if (m.post === 'watch') {
    const looks = e.p.fixes.filter((f) => f.k === 'look' && (f.sees ?? []).some((r) => r === e.p.front || r === n.car.r || r === 'office'));
    const f = looks.find((q) => !at(e, q.id, m) && crewWay(e, m, q));
    if (f && work(e, m, f.id, { k: 'watch', on: f.id, left: 0, of: 0 })) return;
  }
  if (m.post === 'wheel') { if (toCar(e, m)) return; }
  const full = m.load > 0 && !toBag(e, m);
  if (full && toCar(e, m)) return;
  // somebody has to stand over them
  if (n.mode === 'open' && (m.post === 'mind' || (m.post === 'lead' && !n.men.some((o) => o !== m && o.post === 'mind' && o.st === 'in')))) {
    const r = needsMinding(e, m);
    if (r) { if (r === m.r) { m.doing = { k: 'hold', left: 12, of: 12 }; return; } if (send(e, m, { r, ...spot(e, r, 8) }, { k: 'hold', left: 12, of: 12 })) return; }
  }
  // under a story, somebody has to tell it
  if (n.mode === 'guise' && (m.post === 'lead' || m.post === 'mind')) {
    const hands = inside(e).some((o) => o !== m && o.hurt < 2 && o.post !== 'watch' && o.post !== 'wheel' && o.post !== 'mind');
    const f = hands || n.t - (n.had.talked ?? -999) > 150 ? needsTalking(e, m) : undefined;
    if (f) n.had.talked = n.t;
    if (f && send(e, m, { r: f.r, x: f.x + (f.x > 50 ? -5 : 5), y: f.y + 3 }, { k: 'line', on: f.id, left: 12, of: 12 })) return;
  }
  const lock = lockman(e);
  if (m === lock || (!lock && m.post !== 'mind')) {
    const o = obstacle(e, m);
    if (o) {
      if (o.box && isBox(e, o.id) && !n.fix[o.id]?.how) { if (work(e, m, o.id, { k: 'stand', on: o.id, left: 0, of: 0 })) return; }
      if (isBox(e, o.id) && !n.doors[o.id]?.how && doorOf(e, o.id)) { if (work(e, m, o.id, { k: 'stand', on: o.id, left: 0, of: 0 })) return; }
      if (setTo(e, m, o.id)) return;
    }
  }
  const b = toBag(e, m);
  if (b && work(e, m, b.id, { k: 'bag', on: b.id, left: secsOf(e, b), of: secsOf(e, b) })) return;
  if (m.load && toCar(e, m)) return;
  // nothing left to do: when that is true of everybody, it is time to go
  if (!left(e).length || !left(e).some((f) => fixOpen(e, f.id) || lock)) { n.idle = (n.idle ?? 0) + 1; if (n.idle > around(e).length * 3 && !n.men.some((o) => o.st === 'in' && o.doing && o.doing.k !== 'stand' && o.doing.k !== 'watch' && o.doing.k !== 'hold')) { say(e, 'There is nothing left here worth the time.'); leave(e, false); } return; }
  // otherwise he waits near the man who is working
  const busy = n.men.find((o) => o !== m && o.st === 'in' && (o.doing?.k === 'door' || o.doing?.k === 'box' || o.doing?.k === 'wire'));
  if (busy && busy.r !== m.r) send(e, m, { r: busy.r, ...spot(e, busy.r) }, { k: 'stand', left: 20, of: 20 });
  else m.doing = { k: 'stand', left: 20, of: 20 };
}
const secsOf = (e: Env, f: Fix) => Math.round(f.goods!.secs * (e.n.mode === 'open' ? 0.6 : 1));
/** Whoever is best with a lock, of the men who are not tied to a corner or a wheel. */
export function lockman(e: Env): Man | undefined {
  const c = inside(e).filter((m) => m.hurt < 2 && m.post !== 'watch' && m.post !== 'wheel' && !(e.n.mode === 'open' && m.post === 'mind'));
  // under a story the man who is telling it has no hands free, if there is anybody else
  const free = e.n.mode === 'guise' ? c.filter((m) => m.post !== 'lead') : c;
  return c.find((m) => m.post === 'locks') ?? best(e, 'mechanic', undefined, free.length ? free : c);
}
/** The room with the most people in it and nobody watching them. */
function needsMinding(e: Env, me: Man): string | undefined {
  let top: string | undefined, v = 0;
  for (const r of e.p.rooms) {
    if (r.out) continue;
    const ppl = folkIn(e, r.id).filter((f) => f.st === 'held' || upright(f));
    if (!ppl.length) continue;
    const others = crewIn(e, r.id).filter((m) => m !== me).length;
    const s = ppl.reduce((q, f) => q + (f.st === 'held' ? 1 : 2.5) + (f.k === 'guard' ? 2 : 0), 0) / (1 + others * 2.5) + (r.id === me.r ? 0.5 : 0);
    if (s > v && crewWay(e, me, { r: r.id, ...middle(r) })) { v = s; top = r.id; }
  }
  return top;
}
/** The stranger most likely to look up at the wrong moment. */
function needsTalking(e: Env, me: Man): Folk | undefined {
  const goal = left(e)[0];
  let top: Folk | undefined, v = 0;
  for (const f of e.n.folk) {
    if (f.st !== 'calm' || f.from !== undefined || f.k === 'dog' || at(e, f.id, me)) continue;
    const near = goal && (f.r === goal.r ? 3 : openTo(e, f.r, goal.r) ? 1.5 : 0.3);
    const s = (near ?? 0.5) + (f.k === 'boss' ? 1 : 0) + (f.r === me.r ? 0.6 : 0);
    if (s > v && s > 1.2 && crewWay(e, me, f)) { v = s; top = f; }
  }
  return top;
}

// ---------------------------------------------------------------- the clock

export function tick(e: Env): void {
  const { n } = e;
  if (n.over || n.stop) return;
  const dt = DT[n.mode];
  n.t += dt;
  const steps: ((e: Env, dt: number) => void)[] = [happen, police, people, crew, meet, gauge];
  for (const f of steps) { f(e, dt); if (n.stop || n.over) return; }
  finish(e);
}

/** What was going to happen, happens. */
function happen(e: Env) {
  const { n } = e;
  const i = n.due.findIndex((d) => d.at <= n.t);
  if (i < 0) return;
  const d = n.due.splice(i, 1)[0];
  if (d.k === 'beat') { patrol(e); return; }
  if (d.k === 'agency') {
    const f = n.folk.find((q) => q.id === d.x?.f);
    if (f && (f.st === 'tied' || f.st === 'dead' || f.st === 'down') && phones(e) && !n.out && n.law.called === undefined) halt(e, 'agency', { f: f.id });
    return;
  }
  if (d.k === 'call') { callLaw(e, 'phone', false); return; }
  // the trouble that belongs to the place, if it still makes sense when its time comes. On a street it can come on the way to the car
  // and not with the police at the door; on a quiet night, not once they have been sent for
  const late = n.law.here !== undefined || (n.law.due !== undefined && n.law.due - n.t < 30) || (n.mode === 'quiet' && n.law.called !== undefined);
  if ((n.out && e.p.t !== 'street') || late) return;
  const cast = ready(e, d.k);
  if (cast) halt(e, d.k, cast); else if (!d.x?.again) n.due.push({ k: d.k, at: n.t + e.rng.int(60, 200), x: { again: 1 } });
}
/** Set by trouble.ts, so the clock does not have to know every kind of trouble there is. */
let ready: (e: Env, k: string) => Partial<Stop> | undefined = () => undefined;
export const bindReady = (f: typeof ready) => { ready = f; };

/** The beat man comes by, and goes on. */
function patrol(e: Env) {
  const { n, way, rng } = e;
  const r = roomOf(e, rng.pick(way.beat!));
  const ltr = rng.chance(0.5), y = r.y + r.h * 0.45;
  const f: Folk = { id: `beat${n.t}`, k: 'cop', n: 'the patrolman', sex: n.walks?.sex ?? 'm', ...(n.walks ? { name: n.walks.n, pid: n.walks.id } : {}), r: r.id, x: ltr ? r.x + 1 : r.x + r.w - 1, y, st: 'calm', armed: 1, tough: 12, brave: 12, pace: 5, path: [{ x: r.x + r.w / 2, y, r: r.id }, { x: ltr ? r.x + r.w - 1 : r.x + 1, y, r: r.id }] };
  n.folk = n.folk.filter((q) => !(q.k === 'cop' && q.st === 'off'));
  n.folk.push(f);
  n.due.push({ k: 'beat', at: n.t + rng.int(18, 28) * 60 });
}

function police(e: Env, dt: number) {
  const { n } = e, L = n.law;
  if (L.called === undefined) return;
  // the set in the car has the police band on it: they hear the number of their own street
  if (!L.known && e.s.have.radio && n.t - L.called > 25 && L.here === undefined && once(e, 'radio')) { L.known = 1; halt(e, 'radio', { m: n.men.find((m) => m.st === 'car')?.id ?? lead(e).id }); return; }
  if (L.here === undefined) {
    const out = lookout(e, e.p.front);
    if (n.t >= L.due! - 50 && out && !L.known) { L.known = 1; if (once(e, 'cars')) halt(e, 'cars', { m: out.id, early: 1 }); return; }
    if (n.t >= L.due!) {
      L.here = n.t; L.cover = [e.p.front]; L.known = 1;
      tell(e, 'cars', 'law');
      n.had.siege = 1;
      if (around(e).length) halt(e, 'law');
    }
    return;
  }
  if ((L.cover?.length ?? 0) < 2 && n.t - L.here > 80 && L.men > 3) { L.cover = [e.p.front, e.p.rear]; say(e, 'They have put men round the back.', 'law'); }
  // whoever is still in there: they come in
  const wait = 100 + (n.had.stalled ?? 0) * 240;
  if (n.t - L.here > wait && inside(e).length && !n.had.stormed) { n.had.stormed = 1; halt(e, 'storm'); }
  void dt;
}

/** The people who belong there. */
function people(e: Env, dt: number) {
  const { n } = e;
  for (const f of n.folk) {
    if (n.stop || n.over) return;
    if (f.from !== undefined) { if (n.t < f.from) continue; f.from = undefined; if (n.mode === 'open' && !n.signal && f.k !== 'cop' && f.k !== 'guard' && e.p.t === 'street') { f.st = 'off'; continue; } if (f.has) tell(e, 'mark_in', undefined, { f }); }
    switch (f.st) {
      case 'tied': case 'down': case 'dead': case 'fled': case 'off': case 'bought': continue;
      case 'asleep': if (n.stir > 58 && e.rng.chance(0.35)) { f.st = f.k === 'dog' ? 'alarmed' : 'look'; f.wait = 20; say(e, pickLine(e, 'wakes', ['{F} is awake.', '{F} has woken up, and is looking for {fhis} shoes.']), 'bad', { f }); if (f.k === 'dog') halt(e, 'dog', { f: f.id }); else if (n.ear) sendFolk(e, f, { r: n.ear, ...spot(e, n.ear) }); } continue;
      case 'busy': if (n.t >= (f.until ?? 0)) { f.st = 'calm'; f.until = undefined; } continue;
      case 'held': if (f.path?.length) { stepAlong(f, 5); continue; } if (n.mode === 'open' && !crewIn(e, f.r).length && !crewIn2(e, f.r) && e.rng.chance(0.05 + f.brave * 0.006)) { bolt(e, f); if (watched(e).has(f.r)) say(e, '{F} is up off the floor.', 'bad', { f }); } continue;
    }
    if (n.mode === 'open' && !n.signal && f.k !== 'car') { if (startled(e, f)) continue; }
    if (f.path?.length) { if (stepAlong(f, (f.pace ?? (n.mode === 'open' ? 7 : 3.4)) * (f.st === 'alarmed' ? 1.4 : 1))) arrived(e, f); continue; }
    if (f.go) {
      const to = f.go.find(([, x, y]) => !(Math.abs(x - f.x) < 0.6 && Math.abs(y - f.y) < 0.6) && (f.go!.indexOf(f.go!.find(([, gx, gy]) => gx === x && gy === y)!) > (f.ri ?? -1)));
      if (!to) { gone(e, f); continue; }
      f.ri = f.go.indexOf(to);
      f.path = [{ r: to[0], x: to[1], y: to[2] }];
      stepAlong(f, f.pace ?? 2.4);
      continue;
    }
    if (f.wait && f.wait > 0) { f.wait -= dt; continue; }
    if (f.st === 'look') { f.st = 'calm'; n.had.lookAt = n.t; stir(e, -22); if (watched(e).has(f.r)) tell(e, 'back_round', undefined, { f }); }
    if (f.round?.length) {
      f.ri = ((f.ri ?? 0) + 1) % f.round.length;
      const [r, w] = f.round[f.ri];
      f.told = undefined;
      if (r === f.r) f.wait = w; else if (!sendFolk(e, f, { r, ...spot(e, r) })) f.wait = 60;
    }
  }
}
const crewIn2 = (e: Env, room: string) => e.n.men.some((m) => m.st === 'in' && openTo(e, m.r, room));
/** He has walked out of the end of the street. */
function gone(e: Env, f: Folk) {
  f.st = 'off';
  if (f.has && e.n.signal) { tell(e, 'missed', 'bad', { f }); e.n.had.missed = 1; e.n.over = 1; for (const m of e.n.men) m.end ??= 'home'; }
}
/** A turn of walking. True when he has got there. */
function stepAlong(o: { x: number; y: number; r: string; path?: { x: number; y: number; r?: string; j?: 1; w?: number }[] }, units: number): boolean {
  let go = units;
  while (o.path?.length) {
    const s = o.path[0];
    if (s.j) { if ((s.w ?? 0) > 1) { s.w = s.w! - 1; return false; } o.x = s.x; o.y = s.y; o.r = s.r ?? o.r; o.path.shift(); continue; }
    const d = dist(o, s);
    if (d <= go) { o.x = s.x; o.y = s.y; o.r = s.r ?? o.r; go -= d; o.path.shift(); continue; }
    o.x += ((s.x - o.x) / d) * go; o.y += ((s.y - o.y) / d) * go;
    return false;
  }
  o.path = undefined;
  return true;
}
/** He has got where he was going. */
function arrived(e: Env, f: Folk) {
  const { n } = e;
  if (f.k === 'cop' && f.id.startsWith('beat')) { f.st = 'off'; return; }
  if (f.go) return;
  if (f.st === 'alarmed') {
    const fix = f.to ? fixOf(e, f.to) : undefined;
    if (fix) { if (watched(e).has(f.r)) say(e, fix.k === 'button' ? '{F} has a hand under the counter.' : '{F} has got to the telephone.', 'bad', { f }); callLaw(e, fix.k === 'button' ? 'wire' : 'phone', watched(e).has(f.r)); f.st = 'held'; f.wait = undefined; return; }
    f.st = 'fled';
    if (n.law.called === undefined) later(e, 'call', e.rng.int(20, 60));
    return;
  }
  if (f.st === 'look') { f.wait = 40; return; }
  if (f.round) f.wait = f.round[f.ri ?? 0][1];
}
/** With guns out: what somebody does who has seen them, or heard. */
function startled(e: Env, f: Folk): boolean {
  const { n } = e;
  const here = crewIn(e, f.r);
  if (here.length && (f.st === 'calm' || f.st === 'look' || f.st === 'alarmed')) {
    if (f.k === 'cop') { if (!f.told) { f.told = 'x'; halt(e, 'cop', { f: f.id }); } return true; }
    if (f.armed && f.brave >= 9 && !f.told) { f.told = 'x'; halt(e, 'draws', { f: f.id, m: nearestTo(e, f, here)?.id }); return true; }
    hold(e, f);
    if ((n.had.holds = (n.had.holds ?? 0) + 1) <= 3) tell(e, 'held', undefined, { f });
    return true;
  }
  if (f.st === 'calm' && n.t > 6 && (e.p.rooms.some((r) => openTo(e, r.id, f.r) && crewIn(e, r.id).length) ? e.rng.chance(0.4) : e.rng.chance(0.035 + n.stir * 0.002))) {
    if (roomOf(e, f.r).out && f.k !== 'cop') { f.st = 'fled'; if (n.law.called === undefined && e.rng.chance(0.5)) later(e, 'call', e.rng.int(20, 70)); return true; }
    if (f.k === 'cop') { f.st = 'look'; const c = crewIn(e, e.p.front)[0] ?? inside(e)[0]; if (c) sendFolk(e, f, c); return false; }
    bolt(e, f);
  }
  return false;
}

/** The men. */
function crew(e: Env, dt: number) {
  const { n } = e;
  if (n.car.away !== undefined && n.t >= n.car.away) { n.car.away = undefined; say(e, 'The car is back.'); }
  for (const m of n.men) {
    if (n.stop || n.over) return;
    if (m.st !== 'in') continue;
    n.had[`r_${m.r}`] = 1;
    if (m.stuck) { m.stuck = Math.max(0, m.stuck - dt) || undefined; continue; }
    if (m.hurt >= 2) continue;
    if (n.hush) continue;
    if (m.path?.length) {
      const bulk = m.load > 0 ? 0.82 : 1;
      if (stepAlong(m, STRIDE[n.mode] * bulk * (m.hurt ? 0.65 : 1) * (n.out && n.law.called !== undefined ? 1.35 : 1))) { m.doing = m.then; m.then = undefined; came(e, m); }
      continue;
    }
    if (m.doing) { labour(e, m, m.doing, dt); continue; }
    m.told = undefined;
    next(e, m);
  }
}
/** He has walked into a room: he sees what is in it. */
function came(e: Env, m: Man) {
  const wire = e.p.fixes.find((f) => f.k === 'alarm');
  if (wire && openTo(e, wire.r, m.r) && e.n.alarm !== 'none' && !e.n.had.saw_alarm && !knows(e, 'alarm') && e.n.mode !== 'open') { e.n.had.saw_alarm = 1; say(e, '{M} {has|have} seen the alarm box on the wall.', undefined, { m }); }
  // whoever has his hands on something that is wired is told so, before it moves
  if (e.n.had.saw_alarm && e.n.mode !== 'open' && !e.n.had.wire_left) for (const o of e.n.men) {
    const d = o.doing;
    if (o.st !== 'in' || !d?.on || (d.k !== 'door' && d.k !== 'box') || d.how === 'ask' || !live(e, d.on) || e.n.had[`warn_${d.on}`]) continue;
    e.n.had[`warn_${d.on}`] = 1; e.n.had.saw_wire = 1; halt(e, 'wired', { m: o.id, on: d.on }); return;
  }
  for (const f of e.p.fixes) if (f.extra && f.r === m.r && !e.n.had[`found_${f.id}`] && !(e.way.want?.includes(f.id)) && e.rng.chance(knows(e, 'goods') ? 0.9 : 0.35)) { e.n.had[`found_${f.id}`] = 1; halt(e, 'found', { m: m.id, on: f.id }); return; }
  if (m.doing?.k === 'stand' && m.doing.on && isBox(e, m.doing.on)) halt(e, 'box', { m: m.id, on: m.doing.on });
}

/** A turn of work. */
function labour(e: Env, m: Man, d: Doing, dt: number) {
  const { n } = e;
  const fix = d.on ? fixOf(e, d.on) : undefined;
  const door = d.on ? doorOf(e, d.on) : undefined;
  const thing = fix?.say ?? door?.say ?? '';
  if (d.k === 'watch' || d.k === 'wheel') return;
  if (d.k === 'stand' && d.on && isBox(e, d.on) && !n.fix[d.on]?.how && !n.doors[d.on]?.how) { halt(e, 'box', { m: m.id, on: d.on }); return; }
  if (d.left === d.of) start(e, m, d, thing);
  if (n.stop) return;
  if (d.how) stir(e, (RACKET[d.how] ?? 0) * (trait(m, 'patient') ? 0.75 : 1) * (dt / 10), m.r);
  // under a story, a man with his hands in something is a man somebody may look at
  if (n.mode === 'guise' && (d.k === 'door' || d.k === 'box' || d.k === 'bag' || d.k === 'wire') && d.how !== 'ask' && !e.way.cover?.includes(d.k)) {
    const eyes = e.n.folk.filter((f) => f.st === 'calm' && f.from === undefined && openTo(e, f.r, m.r)).length;
    stir(e, Math.min(3, eyes) * (e.s.have.uniforms ? 0.9 : 1.75) * (dt / 6) * (1 - (m.sk.discretion - MID) * 0.03));
  }
  d.left -= dt;
  if ((d.k === 'door' || d.k === 'box') && d.on) (fix ? fixNow(e, d.on) : doorNow(e, d.on)).left = Math.max(0, d.left);
  if (d.left > 0) return;
  m.doing = undefined;
  done(e, m, d, fix, door, thing);
}
function start(e: Env, m: Man, d: Doing, thing: string) {
  const { n } = e;
  // the first time a hand is laid on something that is still wired
  if (d.on && (d.k === 'door' || d.k === 'box') && d.how !== 'ask' && live(e, d.on) && n.mode !== 'open') {
    const lv = m.lv.mechanic ?? 0;
    if (!n.had[`warn_${d.on}`] && (n.had.saw_alarm || knows(e, 'alarm') || e.rng.chance([0.35, 0.7, 0.9, 1][lv]))) { n.had[`warn_${d.on}`] = 1; n.had.saw_wire = 1; halt(e, 'wired', { m: m.id, on: d.on }); return; }
  }
  if (d.k === 'box' && d.how && ['dial', 'drill', 'peel', 'soup'].includes(d.how)) tell(e, d.how as 'dial', undefined, { m });
  else if (d.k === 'bag' && once(e, `b_${d.on}`)) tell(e, !covert(e) ? 'bagging' : fixOf(e, d.on!)?.k === 'paint' ? 'bagging_paint' : 'bagging_covert', undefined, { m, x: { on: thing } });
}
function done(e: Env, m: Man, d: Doing, fix: Fix | undefined, door: Door | undefined, thing: string) {
  const { n, rng } = e;
  const x = { on: thing };
  switch (d.k) {
    case 'door': {
      const w = ways(e, m, d.on!).find((q) => q.how === d.how);
      const now = doorNow(e, d.on!);
      if (w && !rng.chance(w.p)) {
        now.tried = (now.tried ?? 0) + 1; now.left = undefined;
        if (d.how === 'paper') { openDoor(e, d.on!, true); did(m, 'door'); stir(e, 34, m.r); tell(e, 'paper_bad', 'bad', { m, x }); if (live(e, d.on!)) trip(e, d.on!, m); return; }
        if (d.how === 'ask') { stir(e, 14); now.how = undefined; halt(e, 'refused', { m: m.id, on: d.on }); return; }
        if (now.tried >= 2) { halt(e, 'stubborn', { m: m.id, on: d.on }); return; }
        tell(e, 'pick_bad', undefined, { m, x });
        stir(e, 6, m.r);
        setTo(e, m, d.on!, d.how);
        return;
      }
      const was = live(e, d.on!);
      openDoor(e, d.on!, d.how === 'force' || d.how === 'smash');
      did(m, 'door');
      if (d.how === 'force') { stir(e, n.mode === 'open' ? 6 : 26, m.r); tell(e, 'forced', undefined, { m, x }); }
      else if (d.how === 'smash') { stir(e, n.mode === 'open' ? 10 : 46, m.r); tell(e, 'smashed', undefined, { m, x }); }
      else if (d.how === 'cut') tell(e, 'glass', undefined, { m, x });
      else if (d.how === 'paper') { stir(e, 7, m.r); tell(e, 'paper', undefined, { m, x }); }
      else if (d.how === 'cutters') { stir(e, 3, m.r); tell(e, 'cutters', undefined, { m, x }); }
      else if (d.how === 'dig') { say(e, 'The last brick comes out in {ms} hands. On the other side it is dark, and cooler, and smells of paper.', 'good', { m }); steady(e, 8); }
      else if (d.how === 'ask') say(e, '{M} {knocks|knock}, and {says|say} something, and {on} is opened from the inside.', undefined, { m, x });
      else tell(e, 'picked', undefined, { m, x });
      if (was && d.how !== 'ask') trip(e, d.on!, m);
      return;
    }
    case 'box': {
      const w = ways(e, m, d.on!).find((q) => q.how === d.how);
      const now = fix ? fixNow(e, d.on!) : doorNow(e, d.on!);
      if (w && !rng.chance(w.p)) {
        now.tried = (now.tried ?? 0) + 1; now.left = undefined; now.how = undefined;
        if (d.how === 'soup') { stir(e, 80, m.r); tell(e, 'bang', 'bad'); say(e, 'And the door is still shut. It has bent in its frame, and nothing will open it now but a week with a torch.', 'bad'); now.off = 1; if (rng.chance(0.3)) { e.m = m; m.hurt = 1; say(e, '{M} {has|have} burned {his} hands.', 'bad', { m }); } return; }
        if (d.how === 'palm') { stir(e, 13, m.r); tell(e, 'palm_bad', 'bad', { m, x }); return; }
        if (d.how === 'make') { halt(e, 'wont', { m: m.id, on: d.on, f: opener(e)?.id }); return; }
        halt(e, 'jam', { m: m.id, on: d.on, x: { how: d.how ?? '' } });
        return;
      }
      const was = live(e, d.on!);
      const neat = d.how === 'dial' || d.how === 'combo' || d.how === 'make' || d.how === 'palm';
      if (fix) { now.open = 1; if (!neat) { now.blown = 1; n.tally.broke++; } } else openDoor(e, d.on!, !neat);
      if (d.how === 'soup') { stir(e, 78, m.r); tell(e, 'bang'); }
      if (d.how === 'smash') { stir(e, n.mode === 'open' ? 8 : 34, m.r); tell(e, 'smashed', undefined, { m, x }); }
      else if (d.how === 'palm') tell(e, 'palm', 'good', { m, x });
      else tell(e, 'boxed', 'good', { m, x });
      did(m, fix && fix.k !== 'safe' ? (fix.k === 'case' ? 'case' : fix.k === 'truck' ? 'truck' : 'boxes') : 'box'); steady(e, 8);
      if (was) trip(e, d.on!, m);
      return;
    }
    case 'wire': {
      const lv = m.lv.mechanic ?? 0;
      if (rng.chance([0.5, 0.8, 0.94, 0.99][lv] + (knows(e, 'alarm') ? 0.08 : 0))) { n.had.wire = 1; did(m, 'wire'); tell(e, 'wire', 'good', { m }); steady(e, 6); return; }
      if (rng.chance(0.45)) { tell(e, 'wire_bad', undefined, { m }); setTo(e, m, d.on!); return; }
      say(e, '{M} {cuts|cut} a wire, and it is the wrong one.', 'bad', { m });
      trip(e, d.on!, m);
      n.had.wire = 1;
      return;
    }
    case 'bag': {
      if (!fix?.goods || unitsIn(e, fix.id) <= 0 || carriedBy(e, fix.id)) return;
      const now = fixNow(e, fix.id);
      now.u = unitsIn(e, fix.id) - 1;
      m.load += fix.goods.bulk;
      const worth = fix.goods.each;
      // a greedy man's coat has deep pockets
      if (trait(m, 'greedy') && !m.you && rng.chance(0.16)) { m.pocket = (m.pocket ?? 0) + Math.round(worth * 0.35); m.v += Math.round(worth * 0.65); if (rng.chance(0.4) && !n.had.pocket) halt(e, 'pocket', { m: m.id, on: fix.id }); } else m.v += worth;
      did(m, 'bag');
      if (n.mode === 'quiet') stir(e, 0.8, m.r);
      if (now.u <= 0) { const quietly = covert(e) && fix.k !== 'case' && fix.k !== 'paint'; say(e, quietly ? pickLine(e, 'empty_covert', EMPTY_COVERT) : pickLine(e, `empty_${fix.k}`, EMPTY[fix.k] ?? EMPTY.shelf!), undefined, { m, x }); return; }
      if (m.load + fix.goods.bulk <= canCarry(m)) m.doing = { ...d, left: secsOf(e, fix), of: secsOf(e, fix) + 1 };
      return;
    }
    case 'load': {
      const c = n.car;
      if (m.load) {
        c.load += m.load; c.v += m.v; m.load = 0; m.v = 0;
        if (!n.out) say(e, n.had.loads ? pickLine(e, 'loaded', LOADED) : 'The first load is in the back.', undefined, { m });
        n.had.loads = (n.had.loads ?? 0) + 1;
        if (c.load >= c.cap && once(e, 'full')) say(e, 'The back is full. Anything more goes on somebody\'s knee.');
      }
      if (n.out || m.post === 'wheel') { m.st = 'car'; m.x = c.x; m.y = c.y; if (n.out && n.mode !== 'quiet') tell(e, 'in_car', undefined, { m }); }
      return;
    }
    case 'line': {
      const f = n.folk.find((q) => q.id === d.on);
      if (!f || f.st !== 'calm') return;
      const p = chance(e, m, 0.72 + (e.s.have.uniforms ? 0.08 : 0), 'talker', 'presence');
      if (rng.chance(p)) { f.st = 'busy'; f.until = n.t + [70, 120, 190, 280][m.lv.talker ?? 0]; f.path = undefined; stir(e, -7); did(m, 'talk'); m.doing = { k: 'stand', left: 30, of: 30 }; if ((n.had.lines_told = (n.had.lines_told ?? 0) + 1) <= 4) say(e, pickLine(e, `line_${f.k}`, LINE_FOR[f.k] ?? LINE_FOR.any!), undefined, { m, f }); } else { stir(e, 12); say(e, '{F} listens to {m}, nods, and looks past {him}.', 'bad', { m, f }); }
      return;
    }
    case 'hold': case 'stand': return;
    case 'lie': { fixNow(e, d.on!).off = 1; say(e, '{M} {has|have} {on} out of the wall. It gives one ring as it comes.', undefined, { m, x }); return; }
    case 'tie': { const f = n.folk.find((q) => q.id === d.on); if (f && f.st === 'held') { tie(e, f); say(e, '{F} is tied, and sitting still.', undefined, { m, f }); did(m, 'tie'); } return; }
    case 'grab': { grab(e, m, d.on!, d.how); return; }
    default: if (d.on) halt(e, d.k === 'take' ? 'reach' : d.k, { m: m.id, f: d.on });
  }
}
const LOADED = ['Another load down. {M} {goes|go} back for more.', '{M} {drops|drop} {his} load in the back and {turns|turn} round.', 'The springs have started to sit down.', '{M} {comes|come} down with {his} arms full and {goes|go} up with {his} hands in {his} pockets.', 'The back is filling up.'];
const EMPTY_COVERT = ['That is the last of {on}. {M} {straightens|straighten} what is left, so that it looks like more.', 'There is nothing in {on} now but what {m} {has|have} put there to look like something.'];
const EMPTY: Partial<Record<Fix['k'], string[]>> = {
  rack: ['There is nothing on {on} but hangers.', 'Bare hangers, and moth paper on the floor.', 'That is the last of {on}. It weighs what a dog weighs.'],
  till: ['The drawer is empty. {M} {leaves|leave} the pennies.', 'That drawer is done.', '{M} {pulls|pull} the drawer right out and {looks|look} under it.'],
  case: ['{On} is only velvet now.', 'There is a pale square in {on} where each of them was.'],
  safe: ['{On} is empty. {M} {pushes|push} the door to, from habit.', 'Nothing left in {on} but a birth certificate.'],
  sack: ['That is the last of {on}.'],
  table: ['The table is bare, and there is money on the floor that nobody stops for.', 'That is the last of it off the table.'],
  boxes: ['{M} {has|have} opened every box {he} {is|are} going to open.', 'The last box has a baby\'s shoe in it. {M} {puts|put} it back.'],
  crate: ['That crate is empty.', 'Nothing left in it but straw.'],
  paint: ['There is a clean square on the wall where it hung.', '{M} {has|have} it down. It is smaller than anybody expected.'],
  cabinet: ['{On} is gone, down to the sugar tongs.'],
  truck: ['The back of the truck is empty. It booms when {m} {jumps|jump} down.'],
  shelf: ['That is the last of {on}.', 'There is nothing left on {on}.'],
};
const LINE_FOR: Partial<Record<FolkKind | 'any', string[]>> = {
  boss: ['{M} {has|have} {f} talking about {fhis} father, who started the business.', '{F} is showing {m} something, and has {fhis} back to the room.', '{M} {asks|ask} {f} the one question {fhe} likes to be asked.'],
  clerk: ['{M} {has|have} {f} looking for a form that does not exist.', '{F} is reading {ms} paper line by line, with {fhis} lips moving.'],
  guard: ['{M} and {f} have found out they know the same saloon.', '{M} {gives|give} {f} a cigarette and {stands|stand} between {fhim} and the rest of it.'],
  maid: ['{M} {asks|ask} {f} for a glass of water, and then for another.', '{F} is telling {m} about {fhis} knees.'],
  any: ['{M} {has|have} got {f} talking.', '{F} is laughing at something {m} said.', '{M} {keeps|keep} {f} looking the other way.'],
};

/** No open way to the car: he makes one, or he goes over a wall. */
function escape(e: Env, m: Man) {
  const c = e.n.car;
  const w = openWay(e, m, { r: c.r, x: c.x, y: c.y });
  if (!w) { m.st = 'gone'; m.end = 'foot'; return; }
  let r = m.r;
  for (const d of w.doors) { if (!opens(e, d, r)) { if (d.lk === 'wall' || d.lk === 'safe') { m.stuck = 20; return; } setTo(e, m, d.id, d.lk === 'glass' ? 'smash' : 'force'); return; } r = d.a === r ? d.b : d.a; }
}

// ---------------------------------------------------------------- when they meet

/** Things a man would notice were wrong with a room. */
export function signs(e: Env, room: string): string | undefined {
  for (const d of e.p.doors) if ((d.a === room || d.b === room) && e.n.doors[d.id]?.blown) return d.say;
  for (const f of e.p.fixes) if (f.r === room && (e.n.fix[f.id]?.blown || (f.goods && f.k !== 'till' && unitsIn(e, f.id) < f.goods.u && !f.extra))) return f.say;
  return undefined;
}
function meet(e: Env) {
  const { n, rng } = e;
  if (n.signal) return;
  if (n.mode === 'open') return;
  for (const f of n.folk) {
    if (f.from !== undefined || !trouble(f) || f.k === 'dog') continue;
    const guise = n.mode === 'guise';
    const here = crewIn(e, f.r).filter((m) => !(guise && !wrong(e, m)));
    if (f.k === 'cop') { if (!guise) copBy(e, f, here); if (n.stop) return; continue; }
    if (guise) continue;                                     // under a story they are allowed to be there: see gauge()
    if (here.length) {
      const key = `m_${f.id}_${f.r}`;
      if (n.had[key] && n.t - n.had[key] < 100) continue;
      n.had[key] = n.t;
      if (n.hush || (f.told === `stay_${f.r}`)) {
        const r = roomOf(e, f.r);
        const bad = clamp(0.5 - r.hide * 0.13 + (r.lit ? 0.15 : 0) + (here.length - 1) * 0.05 - (here.reduce((q, m) => q + m.sk.discretion - MID, 0) / here.length) * 0.02 + (signs(e, f.r) ? 0.3 : 0) + (f.st === 'look' ? 0.12 : 0), 0.04, 0.9);
        if (rng.chance(bad)) halt(e, 'seen', { f: f.id, m: rng.pick(here).id, r: f.r });
        else { tell(e, 'passed', 'good', { f }); f.st = 'calm'; stir(e, -12); steady(e, 4); did(lead(e), 'still'); }
        return;
      }
      halt(e, 'walked_in', { f: f.id, m: nearestTo(e, f, here)?.id, r: f.r });
      return;
    }
    const s = signs(e, f.r);
    if (s && f.told !== `sign_${f.r}`) {
      f.told = `sign_${f.r}`;
      say(e, '{F} stands looking at {sign}. Then {fhe} turns round, and {fhe} is not walking the way {fhe} was before.', 'bad', { f, x: { sign: s } });
      bolt(e, f); seenBy(e, f); f.face = undefined; e.n.tally.faces = Math.max(0, e.n.tally.faces - 1);
      if (watched(e).has(f.r) || knows(e, 'rounds')) halt(e, 'finds', { f: f.id, r: f.r, m: nearestTo(e, f)?.id, x: { sign: s } });
      return;
    }
    // where he is going next: a man who knows the round, or has a lookout, hears him coming
    const coming = f.path?.find((q) => q.r && q.r !== f.r);
    if (coming?.r && dist(f, coming) < 13 && f.told !== coming.r && n.t - (n.had[`c_${f.id}_${coming.r}`] ?? -999) > 200) {
      const there = crewIn(e, coming.r);
      if (there.length) {
        const warned = lookout(e, f.r) ?? (knows(e, 'rounds') ? there[0] : openTo(e, f.r, coming.r) ? there[0] : undefined);
        if (warned) { f.told = coming.r; n.had[`c_${f.id}_${coming.r}`] = n.t; if (n.hush) { say(e, '{F} is coming this way.', 'bad', { f }); continue; } halt(e, 'coming', { f: f.id, m: warned.id, r: coming.r, early: 1 }); return; }
      }
    }
  }
}
/** Helping himself with people looking on, when nothing in the story says that he may. */
export const covert = (e: Env): boolean => e.n.mode === 'guise' && !e.way.cover?.includes('bag');
/** Under a story: is he doing something the story does not cover? */
const wrong = (_e: Env, m: Man) => !!m.doing && ['door', 'box', 'bag', 'wire'].includes(m.doing.k);

/** A policeman on his beat, and what there is for him to see. */
function copBy(e: Env, f: Folk, here: Man[]) {
  const { n, rng } = e;
  if (f.told) return;
  const carHere = n.car.r === f.r && !n.car.gone && n.car.away === undefined;
  const early = !!lookout(e, f.r) || knows(e, 'beat');
  const near = here.length || (carHere && dist(f, n.car) < 26);
  if (early && !n.had[`pc_${f.id}`]) {
    n.had[`pc_${f.id}`] = 1;
    if ((here.length || carHere) && !n.hush) { halt(e, 'beat', { f: f.id, r: f.r, early: 1, m: (lookout(e, f.r) ?? lead(e)).id }); return; }
  }
  if (!near) return;
  f.told = 'x';
  if (here.length && !n.hush) { halt(e, 'beat', { f: f.id, r: f.r, m: nearestTo(e, f, here)?.id }); return; }
  const bad = (here.length ? 0.2 + here.length * 0.06 : 0) + (carHere ? (n.men.some((m) => m.st === 'car') ? 0.12 : 0.2) - (e.s.have.car ? 0.12 : 0) : 0);
  if (rng.chance(clamp(bad, 0.02, 0.6))) halt(e, here.length ? 'beat' : 'beatcar', { f: f.id, r: f.r, m: n.men.find((m) => m.st === 'car')?.id ?? here[0]?.id });
  else tell(e, 'cop_by', 'good', { f });
}

// ---------------------------------------------------------------- the gauge

function gauge(e: Env, dt: number) {
  const { n, rng } = e;
  if (n.signal) { if (n.t % 30 < dt && rng.chance(0.3)) tell(e, 'waiting', undefined, { m: rng.pick(inside(e).length ? inside(e) : n.men) }); return; }
  if (rng.chance(n.mode === 'quiet' ? 0.012 : 0.006)) chatter(e);
  if (n.mode === 'quiet') {
    stir(e, -(n.hush ? 1.7 : 0.55) * (dt / 10));
    const f = n.folk.find((q) => (q.k === 'watch' || q.k === 'guard' || q.k === 'hand') && q.st === 'calm' && q.from === undefined && !roomOf(e, q.r).out);
    if (n.stir >= 42 && f && n.ear && n.t - (n.had.lookAt ?? -999) > 140) {
      n.had.lookAt = n.t; f.st = 'look'; f.told = undefined;
      if (watched(e).has(f.r) || knows(e, 'rounds')) tell(e, 'hears', 'bad', { f });
      if (f.r === n.ear || !sendFolk(e, f, { r: n.ear, ...spot(e, n.ear) })) f.wait = 40;
      return;
    }
    if (n.stir >= 78 && n.law.called === undefined && once(e, 'window')) { halt(e, 'window'); return; }
    if (n.stir >= 99 && n.law.called === undefined) { callLaw(e, 'phone', false); }
    if (n.t > n.end) { if (once(e, 'dawn')) halt(e, 'dawn'); return; }
    if (n.t > n.end + 900 && n.law.called === undefined) callLaw(e, 'phone', false);
  } else if (n.mode === 'guise') {
    // a man who does not know the place looks about him, and people notice it
    const lost = (['who', 'rounds', 'goods'] as const).filter((k) => !knows(e, k)).length;
    stir(e, (n.hush ? -2.2 : -0.35) * (dt / 6) + 0.12 + lost * 0.2);
    if (n.stir >= 48 + (n.had.asks ?? 0) * 9 && (n.had.asks ?? 0) < 3 && n.t - (n.had.asked ?? -999) > 110) {
      const f = n.folk.filter((q) => q.st === 'calm' && q.from === undefined && q.k !== 'dog' && inside(e).some((m) => openTo(e, m.r, q.r))).sort((a, b) => b.brave - a.brave)[0];
      if (f) { n.had.asked = n.t; n.had.asks = (n.had.asks ?? 0) + 1; const m = nearestTo(e, f); halt(e, 'asks', { f: f.id, m: m?.id }); return; }
    }
    if (n.stir >= 99) { const f = n.folk.find((q) => q.st === 'calm' && q.from === undefined); if (f && once(e, `up_${f.id}`)) { bolt(e, f); halt(e, 'finds', { f: f.id, m: nearestTo(e, f)?.id, x: { sign: 'enough' } }); } n.stir = 80; return; }
    if (n.t > n.end && once(e, 'dawn')) { halt(e, 'dawn'); }
  } else {
    if (e.p.t === 'street') { n.stir = clamp(n.stir + 0.5, 0, 100); }
    else {
      let over = 0, ppl = 0;
      for (const r of e.p.rooms) {
        if (r.out) continue;
        const held = folkIn(e, r.id).filter((f) => f.st === 'held');
        if (!held.length) continue;
        ppl += held.length;
        const cap = crewIn(e, r.id).reduce((q, m) => q + (m.doing?.k === 'hold' || m.doing?.k === 'stand' ? 3 : 1.2) + (m.lv.gun ?? 0) * 1.2 + (m.sk.presence > 8 ? 1 : 0), 0);
        over += Math.max(0, held.length - cap);
      }
      stir(e, (0.14 + ppl * 0.04 + over * 0.34) * (n.had.calmed ? 0.7 : 1));
    }
    const ppl = n.folk.filter((f) => f.st === 'held' && f.k !== 'car' && crewIn(e, f.r).length);
    if (ppl.length && n.stir >= 44 + (n.had.uneasy ?? 0) * 16 && (n.had.uneasy ?? 0) < 2 && n.t - (n.had.restless ?? -99) > 70) { n.had.restless = n.t; n.had.uneasy = (n.had.uneasy ?? 0) + 1; halt(e, 'restless', { f: rng.pick(ppl).id }); return; }
    if (ppl.length && n.stir >= 74 && once(e, 'hero')) { const f = [...ppl].sort((a, b) => b.brave - a.brave)[0]; halt(e, 'hero', { f: f.id, m: nearestTo(e, f)?.id }); return; }
    if (n.stir >= 99 && ppl.length) {
      say(e, once(e, 'broke') ? 'Somebody runs, and then they all run. The door is not wide enough for them.' : 'More of them have got out.', 'bad');
      for (const f of ppl) if (rng.chance(0.6)) { f.st = 'fled'; seenBy(e, f); }
      n.stir = 50; shake(e, 6);
      if (n.law.called === undefined) later(e, 'call', 12); else n.law.known = 1;
    }
    if (n.t > n.end && n.law.called === undefined && !n.had.dawn) { n.had.dawn = 1; if (e.p.t !== 'street') callLaw(e, 'phone', false); }
  }
  // a man at the end of his nerve
  if (n.t % 60 < dt) for (const m of inside(e)) if (!m.you && m.calm < 24 && once(e, `nerve_${m.id}`)) { halt(e, 'nerve', { m: m.id }); return; }
}
/** Somebody says something, because nobody else is. */
function chatter(e: Env) {
  const { n, rng } = e;
  if ((n.had.chat ?? 0) >= 3 || n.law.called !== undefined || n.out) return;
  const m = rng.pick(inside(e));
  if (!m || m.you) return;
  const list = TALK.filter((t) => t.t && trait(m, t.t) && !n.had[`t_${t.t}_${t.s.length}`]);
  if (!list.length) return;
  const t = rng.pick(list);
  n.had[`t_${t.t}_${t.s.length}`] = 1; n.had.chat = (n.had.chat ?? 0) + 1;
  say(e, m.sex === 'f' ? t.s.replace(/\bhim\b/g, 'her').replace(/\bhis\b/g, 'her') : t.s, 'said', { m });
}

// ---------------------------------------------------------------- the end of it

/** Is everybody who is coming, in the car? */
function finish(e: Env) {
  const { n } = e;
  if (!n.out) return;
  const still = inside(e).filter((m) => m.hurt < 2 || crewIn(e, m.r).some((o) => o !== m && o.hurt < 2));
  if (still.length) return;
  drive(e);
}
/** The car goes, with whoever is in it. */
export function drive(e: Env) {
  const { n, rng } = e;
  if (n.over) return;
  const L = n.law;
  for (const m of n.men) {
    if (m.st === 'car') m.end = 'home';
    else if (m.st === 'in') { m.st = 'left'; m.end = L.called !== undefined && rng.chance(L.here !== undefined ? 0.75 : 0.45) ? 'caught' : 'foot'; }
    else if (m.st === 'gone') m.end ??= 'foot';
    else if (m.st === 'held') m.end = 'caught';
  }
  n.car.gone = 1;
  // is there anybody behind them?
  if (L.here !== undefined) n.tail = clamp(Math.round(L.men / 2), 1, 3);
  else if (L.called !== undefined && L.due! - n.t < 75) n.tail = rng.chance(0.7) ? 1 : 0;
  else if (L.called !== undefined && n.tally.shots) n.tail = rng.chance(0.35) ? 1 : 0;
  if (!n.men.some((m) => m.end === 'home')) n.tail = 0;
  if (!n.tail) tell(e, 'away', 'good');
  n.over = 1;
}

// ---------------------------------------------------------------- what the player can say

/** Freeze and hide; or let the talk die down; or shout at the room. */
export function hush(e: Env, on?: boolean) {
  const { n } = e;
  if (n.stop || n.over || n.signal) return;
  if (n.mode === 'open') {
    const m = lead(e);
    const k = (n.shouts = (n.shouts ?? 0) + 1);
    const by = [16, 11, 6, 2][Math.min(3, k - 1)] + Math.max(0, m.sk.presence - MID);
    stir(e, -by);
    say(e, pickLine(e, 'shout', k < 3 ? ['"Eyes on the floor," {m} {says|say}. "All of you. It is nearly done."', '"Nobody is going to be hurt," {m} {says|say}, loud enough to frighten them.', '{M} {fires|fire} nothing, and {lets|let} them hear the hammer.'] : ['{M} {shouts|shout} again. They have heard it before.', '{Ms} voice has started to go.']), undefined, { m });
    return;
  }
  n.hush = (on ?? !n.hush) ? 1 : undefined;
  if (n.hush && once(e, 'hush1')) say(e, n.mode === 'quiet' ? 'Everybody stops where they are and finds something to stand behind.' : 'Everybody remembers what they are supposed to be here for.');
}
export function everybodyOut(e: Env) { if (!e.n.stop && !e.n.over && !e.n.signal) leave(e); }
/** The car goes now, with whoever is in it. */
export function driveNow(e: Env) { if (!e.n.stop && !e.n.over && e.n.men.some((m) => m.st === 'car')) drive(e); }

export interface Verb { key: string; label: string; hint?: string }
/** What this man could be told to do about the thing the player has put a finger on. */
export function verbsFor(e: Env, m: Man, id: string): Verb[] {
  const { n } = e;
  const out: Verb[] = [];
  if (m.st !== 'in' && !(m.st === 'car' && !n.signal)) return out;
  const f = n.folk.find((q) => q.id === id);
  if (f) {
    if (f.st === 'tied' || f.st === 'dead' || f.st === 'off' || f.st === 'fled' || f.k === 'car') return out;
    if (!crewWay(e, m, f)) return out;
    if (n.mode === 'guise' && f.st === 'calm') out.push({ key: 'line', label: 'Keep him talking', hint: `${pc(chance(e, m, 0.72 + (e.s.have.uniforms ? 0.08 : 0), 'talker', 'presence'))}` });
    if (f.st === 'held') out.push({ key: 'tie', label: 'Tie his hands' });
    else if (f.st !== 'bought') out.push({ key: 'take', label: 'Take him', hint: pc(takeOdds(e, m, f)) });
    return out.map((v) => (f.sex === 'f' ? { ...v, label: v.label.replace(/\bhim\b/, 'her').replace(/\bhis\b/, 'her') } : v));
  }
  const fix = fixOf(e, id), door = doorOf(e, id);
  if (fix) {
    if (fix.k === 'look') { if (crewWay(e, m, fix)) out.push({ key: 'watch', label: 'Stand lookout' }); return out; }
    if (fix.k === 'alarm') { if (n.alarm !== 'none' && !n.had.wire && crewWay(e, m, fix)) out.push({ key: 'wire', label: 'Cut the alarm', hint: `${mins([260, 170, 110, 70][m.lv.mechanic ?? 0])}` }); return out; }
    if (fix.k === 'phone') { if (!n.fix[id]?.off && crewWay(e, m, fix)) out.push({ key: 'line_cut', label: 'Pull out the telephone' }); return out; }
    if (fix.goods && unitsIn(e, id) > 0 && crewWay(e, m, fix) && !carriedBy(e, id)) {
      if (fixOpen(e, id)) out.push({ key: 'bag', label: covert(e) ? 'Take what will go under a coat' : 'Fill a bag', hint: `${secsOf(e, fix)} seconds each` });
      else for (const w of ways(e, m, id)) out.push({ key: `how_${w.how}`, label: HOW_LABEL[w.how], hint: `${mins(w.secs)}, ${pc(w.p)}` });
    }
    return out;
  }
  if (door) {
    const side = m.r === door.a || m.r === door.b ? m.r : undefined;
    if (lockOf(e, door) === 0 || (side && opens(e, door, side))) return out;
    if (!beside(e, m, id)) return out;
    for (const w of ways(e, m, id)) out.push({ key: `how_${w.how}`, label: HOW_LABEL[w.how], hint: `${mins(w.secs)}${w.p < 1 ? `, ${pc(w.p)}` : w.how === 'force' || w.how === 'smash' ? ', and it will be heard' : ''}` });
    return out;
  }
  if (e.p.rooms.some((r) => r.id === id)) { if (id !== m.r && crewWay(e, m, { r: id, ...middle(roomOf(e, id)) })) out.push({ key: 'go', label: 'Go there' }); }
  if (id === 'car' && m.st === 'in') out.push({ key: 'car', label: m.load ? 'Take it to the car' : 'Go to the car' });
  return out;
}
export const HOW_LABEL: Record<string, string> = { cutters: 'Use the cutters', pick: 'Pick it', force: 'Force it', cut: 'Cut the glass', paper: 'Treacle and brown paper', palm: 'Slip the catch', smash: 'Smash it', dig: 'Dig', dial: 'Work the dial', drill: 'Drill it', soup: 'Blow it', peel: 'Peel the back off', bar: 'Use the bar', combo: 'Use the numbers', ask: 'Knock, and ask', make: 'Make him open it' };
const pc = (p: number) => `${Math.round(p * 100)} in 100`;
export const mins = (s: number) => (s < 90 ? `${Math.round(s / 5) * 5} seconds` : `about ${Math.round(s / 60)} minutes`);
/** His chance of getting hold of somebody without a sound. */
export function takeOdds(e: Env, m: Man, f: Folk): number {
  const back = f.st === 'busy' || f.st === 'asleep' ? 0.18 : f.st === 'look' || f.st === 'alarmed' ? -0.1 : 0;
  return clamp(chance(e, m, 0.6, 'muscle', 'nerve') + back - (f.tough - 9) * 0.03 - (f.armed ? 0.08 : 0), 0.05, 0.96);
}

export function order(e: Env, id: number, on: string, verb: string): string | undefined {
  const { n } = e;
  if (n.stop || n.over || n.signal) return undefined;
  const m = n.men.find((q) => q.id === id);
  if (!m || m.hurt >= 2 || !verbsFor(e, m, on).some((v) => v.key === verb)) return 'He cannot do that from there.';
  if (m.st === 'car') { m.st = 'in'; m.x = n.car.x; m.y = n.car.y; }
  drop(m);
  n.hush = undefined; n.idle = 0;
  let ok = true;
  if (verb === 'go') ok = send(e, m, { r: on, ...spot(e, on) }, { k: 'stand', left: 40, of: 40 });
  else if (verb === 'car') ok = toCar(e, m);
  else if (verb === 'watch') ok = work(e, m, on, { k: 'watch', on, left: 0, of: 0 });
  else if (verb === 'wire') ok = setTo(e, m, on);
  else if (verb === 'line_cut') ok = work(e, m, on, { k: 'lie', on, left: 10, of: 10 });
  else if (verb === 'bag') { const f = fixOf(e, on)!; ok = work(e, m, on, { k: 'bag', on, left: secsOf(e, f), of: secsOf(e, f) }); }
  else if (verb === 'take' || verb === 'tie') { const f = n.folk.find((q) => q.id === on)!; ok = send(e, m, { r: f.r, x: f.x, y: f.y }, { k: verb, on, left: verb === 'tie' ? 20 : 0, of: verb === 'tie' ? 20 : 0 }); }
  else if (verb === 'line') { const f = n.folk.find((q) => q.id === on)!; ok = send(e, m, { r: f.r, x: f.x + (f.x > 50 ? -5 : 5), y: f.y + 3 }, { k: 'line', on, left: 12, of: 12 }); }
  else if (verb.startsWith('how_')) ok = setTo(e, m, on, verb.slice(4));
  if (ok) m.told = 1;
  return ok ? undefined : 'There is no open way there.';
}

/** The night as it stands, picked up again after a save. */
export function envOf(s: Score, way: Way, year: number): Env | undefined {
  return s.night && s.place ? { s, n: s.night, p: s.place, way, rng: new Rng(s.night.rng), year } : undefined;
}
export { tie };
export type { Mode, Post, Stop };
