// Getting in. A plan of the place: rooms with doors between them, most of them dark. Every room costs a quarter of an hour. Some
// have something in them that makes a noise, and some have something worth taking. Somebody may be walking his round. What was seen
// beforehand, who is on the lookout and what the crew has learned decide how much of it is on the plan from the start.
import { JOB } from '../../data/jobs';
import { somebody } from '../../somebody';
import { He, nm } from '../../text';
import { remember } from '../../world';
import { castOf } from '../casting';
import { loose } from '../after';
import { labelOf } from '../../jobs';
import { PLACE_OF } from '../data/craft';
import { CAUGHT, DAWN, EXTRA, HID, OPEN, OPEN_SELF, QUIET_ROOM, ROOMS, SHOUTED, SNAG, TALKED, TIED, type Place, type Snag } from '../data/inside';
import { knows as knowsStreet, work } from '../heard';
import { anew, isAlive, lim, me, P, skill, yearOf } from '../kit';
import { able, bestOf, type Opt, type Play, type Table } from './kit';

export interface Room { x: number; y: number; name: string; snag?: Snag; /** Worth taking, as a part of the whole. */ extra?: number; seen?: boolean; been?: boolean; out?: boolean }
export interface Inside {
  place: Place; rooms: Room[]; doors: [number, number][]; at: number; goal: number; way: number;
  work: number; got: boolean; bag: number; soft: boolean; turn: number;
  guard?: { who?: number; at: number; round: number[]; i: number; known: boolean; face?: boolean; gone?: boolean };
}
const COLS = 4, ROWS = 3, LIGHT = 22;
const next = (s: Inside, i: number) => s.doors.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a));
function far(s: Pick<Inside, 'doors' | 'rooms'>, from: number): number[] { const d = s.rooms.map(() => 99), q = [from]; d[from] = 0; for (const i of q) for (const [a, b] of s.doors) { const j = a === i ? b : b === i ? a : -1; if (j >= 0 && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } return d; }
export const placeOf = (key: string): Place => PLACE_OF[key] ?? 'yard';
const wise = (t: Table, r: Room): boolean => (r.snag === 'dog' && t.knows('dogs')) || (r.snag === 'bell' && (yearOf(t.w.day) < 1955 ? t.knows('wires') : t.knows('panel')));
/** How likely this room is to make a noise when somebody walks into it. */
export function risk(t: Table, s: Inside, r: Room): number {
  if (!r.snag || r.been || wise(t, r)) return 0;
  let p = 0.86 - t.base * 0.5 - (r.seen ? 0.22 : 0); if (s.soft) p *= 0.5; if (t.knows('boards') && (r.snag === 'boards' || r.snag === 'sleeper')) p *= 0.5;
  if (r.snag === 'locked') p -= able(t, 'mechanic') * 0.18;
  return lim(p, 0.03, 0.9);
}
const hears = (t: Table, s: Inside) => !!s.guard && !s.guard.gone && (s.guard.known || s.guard.at === s.at || next(s, s.at).includes(s.guard.at) || able(t, 'eyes') >= 2);
const hides = (t: Table) => lim(0.3 + t.base * 0.35 + (skill(me(t.w), 'discretion') - 8) * 0.03 - Math.max(0, t.men.length - 2) * 0.05, 0.08, 0.94);
const talks = (t: Table) => lim(0.22 + t.base * 0.25 + (skill(me(t.w), 'presence') + skill(me(t.w), 'cunning') - 16) * 0.025, 0.08, 0.9);
const sits = (t: Table) => lim(0.42 + t.base * 0.25 + able(t, 'muscle') * 0.1, 0.1, 0.95);
const quick = (t: Table) => (yearOf(t.w.day) < 1963 && t.knows('dial')) || t.knows('drill');
const opens = (t: Table) => lim(0.4 + t.base * 0.42 + able(t, 'mechanic') * 0.09, 0.15, 0.97);
const need = (t: Table) => (quick(t) ? 2 : 3);

/** A quarter of an hour goes by. He walks, and it gets later. */
function pass(t: Table, s: Inside, still = false): boolean {
  s.turn++; t.later(0.25); const g = s.guard; if (s.turn === LIGHT) t.say(DAWN); if (s.turn >= LIGHT) t.louder(12);
  if (!g || g.gone) return false;
  const was = g.at;
  if (t.o.noise >= 45) { const d = far(s, s.at); g.at = [...next(s, g.at)].sort((a, b) => d[a] - d[b])[0] ?? g.at; } else { g.i = (g.i + 1) % g.round.length; const to = g.round[g.i]; g.at = next(s, was).includes(to) || to === was ? to : [...next(s, was)].sort((a, b) => far(s, to)[a] - far(s, to)[b])[0] ?? was; }
  // he has come in, or you have walked into each other in the doorway
  const met = g.at === s.at; void still;
  if (met) { g.face = true; t.met('rounds'); t.say(anew(t.c, 'v2:caught', CAUGHT)); }
  return met;
}
const loud = (t: Table) => (t.o.noise >= 82 ? { end: 'turn' as const } : undefined);

export const inside = {
  begin(t) {
    const { rng } = t.c, place = placeOf(t.job.def), T = ROOMS[place], cells = new Map<number, number>(), rooms: Room[] = [], doors: [number, number][] = [], n = rng.int(8, 10);
    const add = (cell: number) => { cells.set(cell, rooms.length); rooms.push({ x: cell % COLS, y: Math.floor(cell / COLS), name: '' }); };
    const round4 = (cell: number) => [cell % COLS ? cell - 1 : -1, cell % COLS < COLS - 1 ? cell + 1 : -1, cell - COLS, cell + COLS].filter((q) => q >= 0 && q < COLS * ROWS);
    add(COLS * (ROWS - 1) + rng.int(0, 1));
    while (rooms.length < n) { const from = rng.pick([...cells.keys()]), to = rng.pick(round4(from).filter((q) => !cells.has(q))); if (to === undefined) continue; add(to); doors.push([cells.get(from)!, cells.get(to)!]); }
    // a second way round here and there, so that there is something to choose
    for (const a of cells.keys()) for (const b of round4(a)) if (b > a && cells.has(b)) { const i = cells.get(a)!, j = cells.get(b)!; if (!doors.some(([x, y]) => (x === i && y === j) || (x === j && y === i)) && rng.chance(0.3)) doors.push([i, j]); }
    const d = far({ doors, rooms }, 0), goal = d.indexOf(Math.max(...d)), names = rng.shuffle([...T.rooms]), hot = JOB[t.job.def].danger, y = yearOf(t.w.day);
    rooms.forEach((r, i) => { r.name = i === 0 ? T.way : i === goal ? T.goal : names.pop() ?? 'Passage'; if (i && i !== goal) { if (rng.chance(0.5 + hot * 0.4)) r.snag = rng.pick((['dog', 'boards', 'sleeper', 'bell', 'locked', 'window'] as Snag[]).filter((q) => (q !== 'dog' || place !== 'office') && (q !== 'sleeper' || place !== 'yard') && (q !== 'boards' || y < 1990))); if (rng.chance(0.4)) r.extra = rng.int(2, 6) * 0.05; } });
    // another way out, somewhere in the far half of the place
    const back = rooms.map((_, i) => i).filter((i) => i && i !== goal && d[i] >= 2); if (back.length && rng.chance(0.5)) rooms[rng.pick(back)].out = true;
    // the guard keeps to the middle of it. A big place always has one
    const mid = rooms.map((_, i) => i).filter((i) => i && i !== goal); let guard: Inside['guard'];
    if (mid.length > 3 && rng.chance(0.45 + hot + (JOB[t.job.def].pay[1] > 3000 ? 0.25 : 0))) {
      const from = rng.pick(mid.filter((i) => d[i] >= 2)) ?? mid[mid.length - 1], round = [from]; let at = from; for (let i = 0; i < 4; i++) { const to = rng.pick(doors.filter(([a, b]) => a === at || b === at).map(([a, b]) => (a === at ? b : a)).filter((q) => q !== 0 && q !== round[round.length - 2])); if (to === undefined) break; round.push(to); at = to; }
      const path = round.length > 1 ? [...round, ...round.slice(1, -1).reverse()] : round, had = castOf(t.w, t.job, 'watchman');
      const who = had ?? somebody(t.c, { sex: 'm', roles: ['watchman', 'dockworker', 'shopkeeper', 'veteran', 'clerk'], age: [26, 74] }, { hood: t.job.hood, not: [...t.job.crew, work(t.w).faces[t.job.id]?.by, work(t.w).faces[t.job.id]?.loser] });
      guard = { who: who?.id, at: path[0], round: path, i: 0, known: false };
    }
    const s: Inside = { place, rooms, doors, at: 0, goal, way: 0, work: 0, got: false, bag: 0, soft: false, turn: 0, guard };
    rooms[0].been = rooms[0].seen = true; rooms[goal].seen = true;
    // what is on the plan already: whatever they went to look at, and how well they know the streets
    const f = work(t.w).faces[t.job.id], looked = (f?.seen ?? 0) + (f?.known ? 3 : 0) + (knowsStreet(t.w, t.job.hood) > 70 ? 1 : 0);
    for (const i of rng.shuffle(mid).slice(0, looked * 2)) rooms[i].seen = true;
    if (guard && (f?.known || t.knows('rounds'))) guard.known = true;
    return s;
  },
  view(t, s) {
    const here = s.rooms[s.at], g = s.guard, near = next(s, s.at), heard = hears(t, s), R = ROOMS[s.place], man = P(t.w, g?.who), opts: Opt[] = [];
    if (g?.face) {
      opts.push({ key: 'hide', label: 'Stand still, and don\'t breathe', hint: t.men.length > 2 ? 'It\'s hard to hide this many of you.' : 'He may walk past.', p: hides(t) }, { key: 'story', label: man ? `Tell ${man.first} a story` : 'Tell him a story', hint: 'And twenty dollars, for his trouble.', p: talks(t), block: me(t.w).wealth < 20 ? 'You haven\'t got twenty dollars.' : undefined }, { key: 'sit', label: 'Sit him down, and tie him to something', hint: 'He won\'t walk about any more. He\'ll have seen all of you, though.', p: sits(t) });
    } else {
      if (s.at === s.goal && !s.got) opts.push({ key: 'work', label: `Open ${R.box}`, hint: `Quietly. ${need(t) - s.work > 1 ? `About ${need(t) - s.work} goes at it.` : 'It\'s nearly there.'}`, p: opens(t) }, { key: 'force', label: `Break ${R.box}`, hint: 'Twice as quick. Everybody in the building will know what it was.' });
      if (here.extra && here.been) opts.push({ key: 'take', label: 'Go through the drawers', hint: 'A quarter of an hour, and something for it.' });
      for (const i of near) { const r = s.rooms[i], p = r.seen && !r.been ? risk(t, s, r) : undefined; opts.push({ key: `go:${i}`, label: r.seen || r.been ? r.name : 'A door', hint: r.been ? 'You\'ve been in there.' : r.seen ? r.snag ? `There's ${SNAG[r.snag].mark === 'locked' ? 'a lock on it' : SNAG[r.snag].mark}.` : 'Nothing that you know of.' : 'Nobody has seen what\'s behind it.', p: p === undefined || !r.snag ? undefined : 1 - p }); }
      opts.push({ key: 'soft', label: s.soft ? 'Walk normally' : 'Creep', hint: s.soft ? 'A quarter of an hour for each room.' : 'Half the noise, and twice as long for each room.' }, { key: 'wait', label: 'Wait, and listen', hint: heard ? 'He\'ll have moved on.' : 'A quarter of an hour.' });
      if (s.at === s.way || here.out) opts.push({ key: 'out', label: s.got ? `Out by the ${(s.at === s.way ? R.way : R.back).toLowerCase()}` : 'Leave it, and go home', hint: s.got ? 'With all of it.' : s.bag ? 'With what you\'ve picked up.' : 'Without what you came for.' });
    }
    return {
      text: g?.face ? `${man ? `It's ${nm(man)}` : 'It\'s the watchman'}, and you're all standing in ${/^[A-Z][a-z]+ (?:above|in)/.test(here.name) ? 'it' : `the ${here.name.toLowerCase()}`}.` : s.at === s.goal && !s.got ? 'This is it. It\'s shut.' : s.got ? 'You\'ve got it. Now you\'ve got to get out with it.' : here.out ? `There's another way out from here, by the ${R.back.toLowerCase()}.` : 'You can hear everybody breathing.',
      board: { kind: 'in' as const, cols: COLS, rows: ROWS, at: s.at, goal: s.goal, got: s.got, bag: Math.round(s.bag * 100), soft: s.soft, work: s.work, need: need(t), left: Math.max(0, LIGHT - s.turn), men: t.men.length, guard: g && !g.gone && heard ? { at: g.at, who: g.who } : undefined, rumour: !!g && !g.gone && !heard,
        rooms: s.rooms.map((r, i) => ({ x: r.x, y: r.y, name: r.seen || r.been ? r.name : '', dark: !r.seen && !r.been, been: !!r.been, snag: r.snag && (r.seen || r.been) ? { mark: SNAG[r.snag].mark, tip: wise(t, r) ? 'You know what to do about that.' : SNAG[r.snag].tip, off: !!r.been || wise(t, r) } : undefined, extra: !!r.extra && !!r.been, out: i === s.way || (!!r.out && !!(r.been || r.seen)), go: !g?.face && near.includes(i) })), doors: s.doors },
      opts,
    };
  },
  act(t, s, k) {
    const { rng } = t.c, [op, arg] = k.split(':'), g = s.guard;
    if (g?.face) {
      const man = P(t.w, g.who), off = () => { g.face = false; };
      if (op === 'hide') { if (rng.chance(hides(t))) { off(); t.say(anew(t.c, 'v2:hid', HID)); g.i = (g.i + 1) % g.round.length; g.at = next(s, s.at).find((i) => i === g.round[g.i]) ?? next(s, s.at)[0] ?? g.at; t.later(0.25); s.turn++; return; } t.say(anew(t.c, 'v2:shout', SHOUTED)); t.louder(30); g.gone = true; off(); if (man && isAlive(man)) loose(t.c, 'face', man.id, labelOf(t.job), t.job.hood, 0); return loud(t); }
      if (op === 'story') { if (me(t.w).wealth < 20) return; me(t.w).wealth -= 20; if (man) man.wealth += 20; if (rng.chance(talks(t))) { off(); g.gone = true; t.say(anew(t.c, 'v2:talked', TALKED)); if (man) { remember(t.w, man.id, me(t.w).id, { kind: 'debt', act: 'v2_paid_quiet', w: 5 }); t.mark(`${nm(man)} took twenty dollars, and has told nobody.`); } return; } t.say(anew(t.c, 'v2:shout', SHOUTED)); t.louder(26); g.gone = true; off(); if (man && isAlive(man)) loose(t.c, 'face', man.id, labelOf(t.job), t.job.hood, 0); return loud(t); }
      if (op === 'sit') { const ok = rng.chance(sits(t)); g.gone = true; off(); s.turn++; t.later(0.25); t.louder(ok ? 5 : 28); t.say(ok ? anew(t.c, 'v2:tied', TIED) : anew(t.c, 'v2:shout', SHOUTED)); if (man && isAlive(man)) { remember(t.w, man.id, me(t.w).id, { kind: 'slight', act: 'v2_tied', w: 9 }); if (rng.chance(0.4)) loose(t.c, 'face', man.id, labelOf(t.job), t.job.hood, 0); t.mark(`${nm(man)} spent the night tied to a chair. ${He(man)} got a good look at you.`); } return loud(t); }
      return;
    }
    if (op === 'soft') { s.soft = !s.soft; return; }
    if (op === 'wait') { t.say('You all stood there and listened to the building.'); pass(t, s, true); return loud(t); }
    if (op === 'take') { const r = s.rooms[s.at]; if (!r.extra || !r.been) return; s.bag += r.extra; r.extra = undefined; t.louder(3); t.say(anew(t.c, 'v2:extra', EXTRA)); pass(t, s, true); return loud(t); }
    if (op === 'work' || op === 'force') {
      if (s.at !== s.goal || s.got) return; const who = bestOf(t, 'mechanic'), O = who.id === me(t.w).id ? OPEN_SELF : OPEN, tag = O === OPEN ? '' : ':me', fill = (x: string) => x.replace(/\{n\}/g, who.first); t.met(yearOf(t.w.day) < 1956 ? 'dial' : 'drill');
      if (op === 'force') { s.work += 2; t.louder(17); t.say(fill(O.hard[0])); } else if (rng.chance(opens(t))) { s.work++; t.louder(1); if (s.work < need(t)) t.say(fill(anew(t.c, `v2:open${tag}`, O.soft))); } else { t.louder(4); t.say(fill(anew(t.c, `v2:stuck${tag}`, O.stuck))); }
      if (s.work >= need(t)) { s.got = true; t.say(anew(t.c, 'v2:got', OPEN.got)); } pass(t, s, true); return loud(t);
    }
    if (op === 'out') {
      if (s.at !== s.way && !s.rooms[s.at].out) return;
      if (s.got) return { end: 'won', pay: 1 + s.bag }; return s.bag > 0 ? { end: 'won', pay: s.bag } : { end: 'home', said: 'You went out the way that you\'d come in. Nobody had been there, as far as anybody will ever know.' };
    }
    if (op === 'go') {
      const i = Number(arg), r = s.rooms[i]; if (!r || !next(s, s.at).includes(i)) return; const p = risk(t, s, r), first = !r.been; s.at = i;
      const crossed = g && !g.gone && g.at === i;
      if (first) {
        if (r.snag) { const S = SNAG[r.snag]; if (r.snag !== 'window') t.met(r.snag === 'dog' ? 'dogs' : r.snag === 'bell' ? (yearOf(t.w.day) < 1955 ? 'wires' : 'panel') : 'boards'); if (rng.chance(p)) { t.louder(S.noise * (s.soft ? 0.7 : 1)); t.say(anew(t.c, `v2:snag:${r.snag}`, S.hit)); } else t.say(anew(t.c, `v2:past:${r.snag}`, S.past)); if (r.snag === 'locked' || (r.snag === 'dog' && wise(t, r))) { s.turn++; t.later(0.25); } }
        else if (i !== s.goal) t.say(anew(t.c, 'v2:room', QUIET_ROOM));
      }
      r.been = r.seen = true; if (crossed) { g.face = true; t.met('rounds'); t.say(anew(t.c, 'v2:caught', CAUGHT)); return loud(t); }
      if (pass(t, s)) return loud(t); if (s.soft && first) { pass(t, s); } return loud(t);
    }
  },
  best(t, s) {
    if (s.guard?.face) return [['hide', hides(t)], ['sit', sits(t) - 0.12], ['story', me(t.w).wealth < 20 ? 0 : talks(t)]].sort((a, b) => Number(b[1]) - Number(a[1]))[0][0] as string;
    if (s.at === s.goal && !s.got) return s.turn > LIGHT - 8 ? 'force' : 'work';
    if (s.got && (s.at === s.way || s.rooms[s.at].out)) return 'out'; if (s.turn > LIGHT + 2 && s.at === s.way) return 'out';
    // the shortest way, going round what is known to be bad
    const goals = s.got || s.turn > LIGHT ? s.rooms.map((r, i) => (i === s.way || (r.out && r.seen) ? i : -1)).filter((i) => i >= 0) : [s.goal], cost = s.rooms.map(() => 1e9), q = [...goals]; for (const i of q) cost[i] = 0;
    for (let n = 0; n < 40; n++) for (const [a, b] of s.doors) for (const [x, y] of [[a, b], [b, a]]) { const step = 1 + (s.rooms[y].been ? 0 : s.rooms[y].snag && s.rooms[y].seen ? risk(t, s, s.rooms[y]) * 4 : 0.6); if (cost[y] < 1e8 && cost[x] > cost[y] + step) cost[x] = cost[y] + step; }
    const to = next(s, s.at).sort((a, b) => cost[a] - cost[b])[0]; if (to === undefined) return 'wait';
    if (s.guard && !s.guard.gone && hears(t, s) && (s.guard.at === to || s.guard.round[(s.guard.i + 1) % s.guard.round.length] === to) && s.turn < LIGHT) return 'wait';
    return `go:${to}`;
  },
} satisfies Play<Inside>;
