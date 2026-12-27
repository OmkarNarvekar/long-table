// On the road. Either something has to be stopped, and it's one of several that will go by, or there is a load to bring home and more
// than one way to do it. In the first you are looking for marks and get one moment; in the second you are trading hours for risk.
import { castOf } from '../casting';
import { loose } from '../after';
import { labelOf, pickVictim } from '../../jobs';
import { nm } from '../../text';
import { STOPS, WET } from '../data/craft';
import { CLEAR, EMPTY_ROAD, FOUGHT, GAVE, HAPPENED, HOWS, KNOWN_TROUBLE, LOST_THEM, MARKS, NOT_STOPPED, RIGHT, SPOTS, STILL, WATERS, WAYS, WRONG, type HowKey, type SpotKey, type Way } from '../data/road';
import { knows as knowsStreet, work } from '../heard';
import { anew, lim, me, skill, yearOf } from '../kit';
import { able, type End, type Opt, type Play, type Table } from './kit';

export interface Stop { mode: 'stop'; spot?: SpotKey; want: number[]; told: number[]; line: number[][]; hidden: number[][]; i: number; it: number; let: number[]; how?: boolean; chase?: boolean }
export interface Run { mode: 'run'; wet: boolean; leg: number; legs: number; load: number; tail: number; roads: { w: Way; sure: boolean }[]; hold?: boolean; since: number }
export type Road = Stop | Run;
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'last'];

// ------------------------------------------------------------------ stopping something
const stops = (t: Table, s: Stop, how: HowKey) => { const p = me(t.w), S = SPOTS[s.spot ?? 'bend']; return lim(t.base * 0.72 + 0.2 + S.odds + (how === 'block' ? 0.12 : how === 'badge' ? (skill(p, 'cunning') + skill(p, 'presence') - 18) * 0.025 + (t.knows('badge') ? 0.16 : 0) - 0.02 : able(t, 'gun') * 0.05 + (skill(p, 'nerve') - 9) * 0.03), 0.06, 0.96); };
const chases = (t: Table) => lim(t.base * 0.45 + able(t, 'wheelman') * 0.11 - 0.05, 0.05, 0.8);
const fits = (s: Stop, i: number) => s.told.filter((m) => !s.hidden[i].includes(m)).every((m) => s.line[i][m] === s.want[m]);
function beginStop(t: Table): Stop {
  const { rng } = t.c, want = MARKS.map((m) => rng.int(0, m.a.length - 1)), f = work(t.w).faces[t.job.id], n = lim(2 + (f?.seen ?? 0) + (f?.known ? 1 : 0) + (t.knows('marks') ? 1 : 0), 2, 5), told = rng.shuffle(MARKS.map((_, i) => i)).slice(0, n).sort((a, b) => a - b);
  const count = rng.int(4, 5), it = rng.int(1, count - 1), line: number[][] = [];
  for (let i = 0; i < count; i++) {
    if (i === it) { line.push([...want]); continue; }
    // the others are like it in some ways, and never in all of them
    const v = MARKS.map((m, k) => (rng.chance(0.5) ? want[k] : rng.int(0, m.a.length - 1))), off = rng.pick(told); if (told.every((k) => v[k] === want[k])) v[off] = (want[off] + 1) % MARKS[off].a.length; line.push(v);
  }
  return { mode: 'stop', want, told, line, hidden: line.map(() => rng.shuffle(MARKS.map((_, k) => k))), i: 0, it, let: [] };
}
const place = (s: Stop, spot: SpotKey) => { s.spot = spot; s.hidden = s.hidden.map((h) => h.slice(0, MARKS.length - SPOTS[spot].sees)); };
function gone(t: Table, s: Stop): End | void {
  s.i++; t.later(0.75); if (s.i < s.line.length) return;
  t.say(EMPTY_ROAD.replace('{nth}', NTH[s.it])); s.chase = true;
}
function actStop(t: Table, s: Stop, k: string): End | void {
  const { rng } = t.c, [op, arg] = k.split(':');
  if (!s.spot) { if (op === 'spot' && arg in SPOTS) { place(s, arg as SpotKey); t.louder(SPOTS[arg as SpotKey].noise); t.say(`You found somewhere to stand, and stood there. ${MARKS.length - s.hidden[0].length < 5 ? 'It\'s very dark.' : 'You can see everything from here, including the man in the café, who can see you.'}`); } return; }
  if (s.chase) { if (op === 'chase') { t.louder(20); t.later(1); t.met('marks'); if (rng.chance(chases(t))) { t.say('You caught it at the level crossing, waiting for a train. The driver was eating a pear.'); return { end: 'won', pay: 0.9 }; } return { end: 'turn' }; } if (op === 'home') return { end: 'home', said: 'You drove home. Nobody said which one they\'d thought it was, although all of them had thought it.' }; return; }
  if (!s.how) { if (op === 'let') { s.let.push(s.i); t.say(`You let the ${NTH[s.i]} one go by.`); return gone(t, s); } if (op === 'stop') s.how = true; return; }
  if (op === 'let') { s.how = false; s.let.push(s.i); t.say(`You'd put your hand up, and you put it down again. The ${NTH[s.i]} one went by.`); return gone(t, s); }
  if (op !== 'how' || !(arg in HOWS)) return;
  const how = arg as HowKey, right = s.i === s.it; t.louder(HOWS[how].noise); s.how = false; if (how === 'badge') t.met('badge');
  if (!rng.chance(stops(t, s, how))) { t.say(anew(t.c, 'v2:notstopped', NOT_STOPPED)); if (right) return { end: 'turn' }; t.louder(14); return gone(t, s); }
  if (right) { t.say(anew(t.c, 'v2:right', RIGHT)); t.later(0.5); return { end: 'won', pay: 1 }; }
  t.met('marks'); t.say(anew(t.c, 'v2:wrong', WRONG)); t.louder(12); const who = castOf(t.w, t.job, 'driver') ?? pickVictim(t.c, t.job.hood, 'civilian'); if (who && rng.chance(how === 'badge' ? 0.2 : 0.4)) { loose(t.c, 'face', who.id, labelOf(t.job), t.job.hood, 0); t.mark(`${nm(who)} was driving the wrong truck, and has told everybody about it.`); }
  if (t.o.noise >= 82) return { end: 'turn' }; return gone(t, s);
}
function optsStop(t: Table, s: Stop): Opt[] {
  if (!s.spot) return (Object.keys(SPOTS) as SpotKey[]).map((k) => ({ key: `spot:${k}`, label: SPOTS[k].label, hint: SPOTS[k].hint }));
  if (s.chase) return [{ key: 'chase', label: 'Go after it', hint: 'It has an hour\'s start, and it\'s heavy.', p: chases(t) }, { key: 'home', label: 'Go home', hint: 'There\'ll be another truck.' }];
  if (s.how) return [...(Object.keys(HOWS) as HowKey[]).map((k) => ({ key: `how:${k}`, label: HOWS[k].label, hint: HOWS[k].hint, p: stops(t, s, k) })), { key: 'let', label: 'No. Let it go', hint: 'It isn\'t the one.' }];
  return [{ key: 'stop', label: 'That\'s the one', hint: 'Stop it.' }, { key: 'let', label: 'Let it go by', hint: s.i === s.line.length - 1 ? 'There may not be another.' : 'Wait for the next.' }];
}

// ------------------------------------------------------------------ bringing something home
const LATE = 7;
function roadsFor(t: Table, s: Pick<Run, 'wet'>, not: string[] = []): Run['roads'] {
  const { rng } = t.c, all = (s.wet ? WATERS : WAYS).filter((w) => !not.includes(w.name)), radio = t.knows('radio') && yearOf(t.w.day) >= 1955, k = knowsStreet(t.w, t.job.hood);
  return rng.shuffle([...all]).slice(0, 3).map((w) => ({ w, sure: rng.chance(0.3 + k / 160) || (radio && w.what === 'police') })).sort((a, b) => a.w.hours - b.w.hours);
}
const shakes = (t: Table) => lim(0.3 + t.base * 0.3 + able(t, 'wheelman') * 0.11 + (t.knows('lamps') ? 0.15 : 0), 0.1, 0.95);
const stands = (t: Table) => lim(0.25 + t.base * 0.3 + (able(t, 'gun') + able(t, 'muscle')) * 0.07 + (t.men.length - 1) * 0.05, 0.1, 0.95);
function actRun(t: Table, s: Run, k: string): End | void {
  const { rng } = t.c, [op, arg] = k.split(':'), late = () => s.since > LATE;
  if (s.hold) {
    if (op === 'fight') { s.hold = false; t.louder(16); if (rng.chance(stands(t))) { t.say(anew(t.c, 'v2:fought', FOUGHT)); return; } t.say(anew(t.c, 'v2:gaveup', GAVE)); s.load = Math.max(0.15, s.load - 0.45); const x = rng.pick(t.men); x.health = Math.max(20, x.health - rng.int(8, 22)); t.mark(x.id === me(t.w).id ? 'You were hurt on the road.' : `${nm(x)} was hurt on the road.`); return; }
    if (op === 'toll') { s.hold = false; s.load = Math.max(0.15, s.load - 0.25); t.say(anew(t.c, 'v2:gaveup', GAVE)); }
    return;
  }
  if (op === 'lose') { if (s.tail < 25) return; t.met('lamps'); t.later(0.5); s.since += 0.5; if (rng.chance(shakes(t))) { s.tail = 0; t.say(anew(t.c, 'v2:shaken', LOST_THEM)); } else { s.tail = lim(s.tail + 12); t.louder(6); t.say(anew(t.c, 'v2:still', STILL)); } return s.tail >= 100 ? { end: 'turn' } : undefined; }
  if (op === 'pull') { t.later(1); s.since += 1; s.tail = lim(s.tail - 35); t.say('You pulled in behind a chapel and turned everything off. Somebody passed round some peppermints.'); return; }
  if (op !== 'way') return; const r = s.roads[Number(arg)]; if (!r) return;
  t.later(r.w.hours); s.since += r.w.hours; let p = r.w.p; if (r.w.what === 'police' && t.knows('radio') && yearOf(t.w.day) >= 1955) p *= 0.6; p *= 1.35 - t.base * 0.55;
  if (s.tail > 0) s.tail = lim(s.tail + 14 - (r.w.hours >= 1 ? 10 : 0));
  if (r.w.what !== 'none' && rng.chance(p)) {
    t.say(anew(t.c, `v2:road:${r.w.what}`, HAPPENED[r.w.what]));
    if (r.w.what === 'police') { s.tail = lim(s.tail + 44); t.louder(9); t.met(yearOf(t.w.day) >= 1955 ? 'radio' : 'lamps'); } else if (r.w.what === 'rough') { t.met('springs'); if (!t.knows('springs')) s.load = Math.max(0.15, s.load - 0.2); else t.say('Nothing broke. It was the straw.'); } else s.hold = true;
  } else t.say(anew(t.c, 'v2:clear', CLEAR));
  s.leg++; if (s.tail >= 100) return { end: 'turn' };
  if (s.leg >= s.legs && !s.hold) return home(t, s, late());
  s.roads = roadsFor(t, s, s.roads.map((q) => q.w.name));
}
function home(t: Table, s: Run, late: boolean): End {
  if (s.tail >= 45) { t.say('You\'re home, and so is he. He\'s stopped at the end of the road, with his lights off.'); return { end: 'turn' }; }
  if (late) t.say('It was nearly light when you got in. The man who was going to meet you had been and gone, and left a note, and the note had a lower number on it.');
  return { end: 'won', pay: s.load * (late ? 0.75 : 1) };
}
function optsRun(t: Table, s: Run): Opt[] {
  if (s.hold) return [{ key: 'fight', label: 'Get down, all of you', hint: 'And see who minds most.', p: stands(t) }, { key: 'toll', label: 'Let them have some of it', hint: 'A quarter of what you\'re carrying.' }];
  return [...s.roads.map((r, i) => ({ key: `way:${i}`, label: r.w.name, hint: `${r.w.line} ${r.sure ? KNOWN_TROUBLE[r.w.what] : 'You don\'t know it at night.'}` })), ...(s.tail >= 25 ? [{ key: 'lose', label: 'Lose him', hint: 'Half an hour of corners.', p: shakes(t) }] : []), ...(s.tail > 0 ? [{ key: 'pull', label: 'Pull in, and wait', hint: 'An hour, with everything turned off.' }] : [])];
}

export const road = {
  begin(t) { if (STOPS.has(t.job.def)) return beginStop(t); const wet = WET.has(t.job.def); return { mode: 'run', wet, leg: 0, legs: 4, load: 1, tail: 0, since: 0, roads: roadsFor(t, { wet }) }; },
  view(t, s) {
    if (s.mode === 'run') return { text: s.hold ? 'They\'re standing in front of you, and one of them is looking at what\'s on the back.' : s.leg === 0 ? 'It\'s all aboard, and it\'s yours to get home. There\'s more than one way.' : `${['', 'A quarter', 'Half', 'Three quarters'][s.leg] ?? 'Most'} of the way. ${s.tail >= 60 ? 'He\'s right behind you.' : s.tail >= 25 ? 'There\'s somebody back there.' : 'Nobody behind you.'}`, board: { kind: 'run' as const, wet: s.wet, leg: Math.min(s.leg, s.legs), legs: s.legs, load: Math.round(s.load * 100), tail: Math.round(s.tail), hours: s.since, late: LATE, men: t.men.length, stuck: !!s.hold, roads: s.hold ? [] : s.roads.map((r, i) => ({ i, name: r.w.name, hours: r.w.hours, what: r.sure ? r.w.what : undefined })) }, opts: optsRun(t, s) };
    const can = s.spot ? MARKS.length - s.hidden[0].length : 0;
    return { text: !s.spot ? 'It\'ll come along here some time before two. So will some others. Where do you want to be?' : s.chase ? 'Nobody wants to be the first to say it.' : s.how ? 'It\'s slowing down. How do you stop it?' : `Here comes the ${NTH[s.i]} one.`,
      board: { kind: 'stop' as const, told: s.told.map((m) => MARKS[m].say[s.want[m]]), spot: s.spot && SPOTS[s.spot].label, i: s.i, n: s.line.length, passed: s.let, chase: !!s.chase, sees: can, truck: s.spot && !s.chase ? MARKS.map((m, k) => ({ key: m.key, label: m.label, v: s.hidden[s.i].includes(k) ? undefined : m.a[s.line[s.i][k]], told: s.told.includes(k) })) : undefined }, opts: optsStop(t, s) };
  },
  act: (t, s, k) => { if (s.mode === 'stop') return actStop(t, s, k); const e = actRun(t, s, k); return e ?? (s.leg >= s.legs && !s.hold ? home(t, s, s.since > LATE) : undefined); },
  best(t, s) {
    if (s.mode === 'stop') {
      if (!s.spot) return s.told.length <= 3 ? 'spot:cafe' : 'spot:bridge'; if (s.chase) return chases(t) > 0.5 ? 'chase' : 'home';
      if (s.how) return `how:${(Object.keys(HOWS) as HowKey[]).sort((a, b) => stops(t, s, b) - HOWS[b].noise / 200 - stops(t, s, a) + HOWS[a].noise / 200)[0]}`;
      return fits(s, s.i) ? 'stop' : 'let';
    }
    if (s.hold) return stands(t) > 0.6 ? 'fight' : 'toll'; if (s.tail >= 40) return shakes(t) > 0.45 ? 'lose' : 'pull';
    const cost = (r: Run['roads'][number]) => (r.sure ? r.w.p * (r.w.what === 'rough' && t.knows('springs') ? 0 : 1) : 0.3) + r.w.hours * (s.since > 4 ? 0.3 : 0.12); return `way:${s.roads.map((r, i) => ({ i, c: cost(r) })).sort((a, b) => a.c - b.c)[0].i}`;
  },
} satisfies Play<Road>;
