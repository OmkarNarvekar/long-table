// A vigil: a night, a day or ten months that he has to sit through by the hour. The clock of the game stops, and there's a strip of hours, a
// gauge or two, whoever is there, what he brought with him, and something in front of him that he has to do something about. Which one it is
// comes from `data/`, one file each, written in the same way as a set piece: a beat is words and answers, an answer has results.
//
// This file knows no vigil, no story and no picture. A story puts one on with `Opens`, and afterwards has how it went in its cast, by the
// vigil's key: [tram:soup? ...]. The page (ui/v2/vigils) draws whichever is on. Read "A night by the hour" in docs/STORIES.md before writing one.
import type { Answer, Outcome } from '../../cards/card';
import { Result, type Does } from '../../cards/results';
import { addWords, speak, toldLines, type Say } from '../../cards/say';
import { Stage, type When } from '../../cards/stage';
import { director, type Cast, type Part } from '../../director';
import { dollars, Later } from '../../directors/parts';
import type { Mood } from '../../face';
import { MEMORIES } from '../data/memories';
import { free, isAlive, lim, me, P, v2, yearOf, type Ctx, type Person, type World } from '../kit';
import { runOf } from '../scenes/kit';
import type { VigilV2 } from './types';

export const vigilOf = (w: World): VigilV2 | undefined => w.v2?.vigil;
export const keeping = (w: World) => !!w.v2?.vigil && !w.v2.vigil.over;

export interface GaugeDef {
  /** What it's called on the strip, and the helper on it: what moves it, and what happens when it's gone. */
  label: string; tip: string;
  start: number | ((s: Play) => number);
  /** What it is in words: each is said up to its number. [[20, 'nearly out'], [60, 'burning low'], [100, 'plenty']] */
  words: readonly (readonly [number, string])[];
  /** Where it turns red, and from which side. Below 25 if it isn't said. */
  red?: readonly ['below' | 'above', number];
}
/** Something that lies on the table in front of him, because he brought it, or found it. */
export interface ThingDef { label: string; tip: string }
export interface VigilAnswer extends Answer {
  /** Only with this in his hands. If he hasn't got it, the answer isn't there at all. */
  needs?: string;
  /** Whoever it's about. In its words, and in what comes of it, {one} is that person. */
  of?: number;
  /** How likely it is isn't shown. It is, as a rule: in words, with `why` as the helper that says what it goes by. An answer whose chance would
   *  give away what he hasn't found out has to be blind. */
  blind?: boolean; why?: Say;
  /** It hurts somebody, or can't be taken back: pressed twice, and `sure` is what the second press says. */
  hard?: boolean; sure?: string;
  /** Once in the whole vigil. */
  once?: boolean;
  /** Where it is in the picture, for a drawing that can be pressed. */
  spot?: string;
  /** What it sounds like: page, ask, shut, slam, gavel, heart, crowd, gasp, fall, horn, bell, phone, siren, shot, glass, match, knock, flash,
   *  engine, coin, water (ui/v2/court/sound.ts). */
  noise?: string;
}
export interface BeatDef {
  title?: Say;
  /** What is happening. Everything that he can see and hear, and nothing that he can't. */
  words: Say;
  /** Somebody says something: a part, and the words, without quotation marks. */
  says?: { who: string; t: Say };
  /** Whoever is in front of him, and how they look. */
  who?: string | ((s: Play) => number | undefined); mood?: Mood | ((s: Play) => Mood);
  answers: Record<string, VigilAnswer> | ((s: Play) => Record<string, VigilAnswer>);
  /** It comes by itself: at this step of the strip, or on one of the steps between these two, if this is so. Once, unless `again`. */
  at?: number | readonly [number, number]; if?: When; weight?: number; again?: boolean;
  /** Before anything else that is due. */
  now?: boolean;
  noise?: string;
}
export interface EndDef {
  /** One or two words, very large. */
  word: string; good?: boolean;
  words: Say;
  does?: readonly Does[];
  /** The button that takes him home. */
  home?: string;
}
export interface VigilDef {
  /** What it's called and what it's about, in the Back Room. */
  name: string; about: string;
  /** Who has to be in it. A story that puts it on brings its own people, by the same names. */
  cast?: Record<string, Part>;
  /** Everybody else it might talk about, and its sums. */
  later?: Record<string, Part>;
  /** The head: what this is, and where and when. */
  title: Say; where: Say;
  /** The strip: hours, courses, days, stops. As many of them every time that it's asked. And the helper on it. */
  clock: readonly string[] | ((s: Play) => readonly string[]); clockTip: string;
  gauges?: Record<string, GaugeDef>;
  things?: Record<string, ThingDef>;
  /** Puts everybody where they are, hides what's hidden (`s.x.gun = 12`), hands him what he's earned (`s.gets('lamp')`). */
  sets: (s: Play) => void;
  first: string;
  beats: Record<string, BeatDef>;
  /** Where it goes when nothing says where: whatever is due at this hour, or else this. */
  hub: string | ((s: Play) => string);
  /** Each time that the strip moves on. */
  hour?: (s: Play) => void;
  /** Whether it's over, looked at after everything that he does. */
  done?: (s: Play) => string | undefined;
  ends: Record<string, EndDef>;
  /** People as they sit in the picture: a word under each, how they look, and if they've gone. */
  seats?: (s: Play) => { id: number; note?: string; mood?: Mood; gone?: boolean; stamp?: string; good?: boolean }[];
  /** What the drawing has to know. The player can read all of it, so nothing that he hasn't found out. */
  drawn?: (s: Play) => Record<string, unknown>;
  /** The sensible answer, when it's left to somebody else to play. */
  sense: (s: Play, open: string[]) => string;
  /** What "Leave it to them" means here. And walking out, if he can: how it ends, what's said about it, and what the second press says. */
  leave?: string; walk?: { end: string; tip: string; sure: string };
  /** What is under it: hush, rails, sea, heat, room, press, court, chase. */
  tune?: string;
  /** What the story that put it on is told afterwards: names in `x`. */
  gives?: readonly string[];
  /** How people remember what is done in it, as in data/memories.ts. */
  memories?: Record<string, string>;
  /** For the Back Room and the check: what has to be so before there's anything for it to be about. */
  arranges?: (c: Ctx) => void;
}

export class Vigil {
  /** Who it can't begin without, and everybody that it may talk about. */
  readonly parts: Record<string, Part>; readonly all: Record<string, Part>;
  constructor(readonly key: string, readonly def: VigilDef) { this.parts = def.cast ?? {}; this.all = { ...def.cast, ...def.later, one: new Later() }; Object.assign(MEMORIES, def.memories); VIGILS.set(key, this); }
}
export const VIGILS = new Map<string, Vigil>();

/** What a beat can see and do. It's a `Stage`, so everything that a card can ask or do works in here as well. */
export class Play extends Stage {
  /** Where the answer has said that it goes. */
  goes?: string;
  constructor(c: Ctx, readonly v: VigilV2, readonly vigil: Vigil) { super(c, v.x, vigil.all); }
  get at() { return this.v.at; }
  private strip?: readonly string[];
  get clock(): readonly string[] { return (this.strip ??= typeof this.vigil.def.clock === 'function' ? this.vigil.def.clock(this) : this.vigil.def.clock); }
  /** How many steps of the strip are left after this one. */
  get left() { return this.clock.length - 1 - this.v.at; }
  g(k: string) { return this.v.g[k] ?? 0; }
  add(k: string, by: number) { this.v.g[k] = lim(this.g(k) + by); }
  has(thing: string) { return this.v.have.includes(thing); }
  gets(thing: string) { if (!this.has(thing)) this.v.have.push(thing); }
  uses(thing: string) { this.v.have = this.v.have.filter((k) => k !== thing); }
  /** Has he been through that beat, or given that answer? */
  seen(what: string) { return this.v.seen.includes(what); }
  /** How often. */
  times(what: string) { return this.v.seen.filter((k) => k === what).length; }
  person(id: number | undefined): Person | undefined { return P(this.w, id); }
  get here() { return this.v.people.filter((id) => isAlive(P(this.w, id))); }
  comes(id: number | undefined) { if (id !== undefined && !this.v.people.includes(id)) this.v.people.push(id); }
  leaves(id: number | undefined) { this.v.people = this.v.people.filter((q) => q !== id); }
  /** Says a line of the kind that cards are written in. `one` is whoever {one} is. */
  say(line: string, one?: number) { const had = this.x.one; if (one !== undefined) this.x.one = one; const t = speak(this, line); if (one !== undefined) { if (had === undefined) delete this.x.one; else this.x.one = had; } return t; }
  note(line: string, who?: number) { const t = this.say(line, who); if (!this.v.notes.some((n) => n.t === t)) this.v.notes.push({ t, ...(who === undefined ? {} : { who }) }); }
  log(line: string, one?: number) { this.v.log.push(this.say(line, one)); }
  mark(line: string, one?: number) { const t = this.say(line, one); if (!this.v.marks.includes(t)) this.v.marks.push(t); }
  /** Time goes by. */
  pass(n = 1) { for (let i = 0; i < n && !this.v.end; i++) { if (this.left > 0) this.v.at++; this.vigil.def.hour?.(this); } }
  to(beat: string) { this.goes = beat; }
  /** It's over. It says how it stands, and then what the ending does is done, once. */
  end(key: string) { if (this.v.end) return; const e = this.vigil.def.ends[key]; if (!e) throw new Error(`${this.vigil.key} has no ending called "${key}"`); this.v.end = key; this.v.last = line(this, e.words); perform(this, e.does); }
}
// {now} is where the strip is, and {next} is the step after it
addWords({ now: (s) => (s instanceof Play ? s.clock[s.at] : 'now'), next: (s) => (s instanceof Play ? s.clock[Math.min(s.at + 1, s.clock.length - 1)] : 'later') });
const perform = (s: Stage, does: readonly Does[] = []) => { for (const d of does) if (typeof d === 'function') d(s); else d.run(s); };
export const playOf = (c: Ctx): Play | undefined => { const v = vigilOf(c.w), vigil = v && VIGILS.get(v.key); return v && vigil ? new Play(c, v, vigil) : undefined; };

/** Puts one on. The people who are named already keep their parts, whoever they are by now, and the casting office finds the rest. */
export function openVigil(c: Ctx, vigil: Vigil, given: Cast = {}): boolean {
  const { w } = c, x: Cast = { ...given };
  for (const [k, part] of Object.entries(vigil.all)) {
    if (x[k] !== undefined || k === 'one') continue;
    const all = director.office.free(c, part, x).filter(([who]) => part.of !== 'person' || !Object.values(x).includes(who)), one = director.office.late(c, part, x, vigil.all, all);
    if (one !== undefined) x[k] = one; else if (k in vigil.parts && !part.optional) return false;
  }
  const v: VigilV2 = v2(w).vigil = { key: vigil.key, you: w.player.charId, ...(given.run === undefined ? {} : { run: Number(given.run) }), x, at: 0, beat: vigil.def.first, dice: c.rng.int(0, 999), g: {}, people: [], have: [], notes: [], log: [], seen: [], marks: [] };
  const s = new Play(c, v, vigil); for (const [k, g] of Object.entries(vigil.def.gauges ?? {})) v.g[k] = lim(typeof g.start === 'number' ? g.start : g.start(s));
  vigil.def.sets(s); if (s.goes) v.beat = s.goes; v.seen.push(v.beat); return true;
}

const beatOf = (s: Play): BeatDef => { const b = s.vigil.def.beats[s.v.beat]; if (!b) throw new Error(`${s.vigil.key} has no beat called "${s.v.beat}"`); return b; };
/** The answers that are there, with why one can't be chosen. */
export function answersOf(s: Play): { key: string; a: VigilAnswer; off?: string }[] {
  const b = beatOf(s), all = typeof b.answers === 'function' ? b.answers(s) : b.answers;
  return Object.entries(all).filter(([k, a]) => withOne(s, a.of, () => s.holds(a.if)) && (a.needs === undefined || s.has(a.needs)) && !(a.once && s.seen(`${s.v.beat}:${k}`))).map(([key, a]) => {
    const cost = costs(s, a), shut = withOne(s, a.of, () => a.shut?.(s)), off = shut === true ? 'Not now.' : shut ?? (cost > 0 && cost > s.you.wealth ? `You haven't got ${dollars(cost)}.` : undefined);
    return { key, a, ...(off ? { off } : {}) };
  });
}
/** Does something with {one} being that person, and puts it back. */
function withOne<T>(s: Play, one: number | undefined, f: () => T): T { if (one === undefined) return f(); const had = s.x.one; s.x.one = one; try { return f(); } finally { if (had === undefined) delete s.x.one; else s.x.one = had; } }
const costs = (s: Stage, a: Answer) => (a.cost === undefined ? 0 : typeof a.cost === 'string' ? s.n(a.cost) : s.n(a.cost[0]) / a.cost[1]);
export const oddsOf = (s: Play, a: VigilAnswer): number | undefined => withOne(s, a.of, () => { const o = (a.goes ?? []).find((q) => q.odds !== undefined && s.holds(q.when)); return o === undefined ? undefined : typeof o.odds === 'function' ? o.odds(s) : o.odds; });
/** One of the lines that are true. Which one was settled when the beat came up, so that it doesn't change between two looks. */
const line = (s: Play, say: Say | undefined, one?: number) => (say === undefined ? undefined : withOne(s, one, () => { const all = toldLines(s, say); return all.length ? speak(s, all[s.v.dice % all.length]) : undefined; }));

/** Whatever comes up by itself at this hour, if there's anything that he hasn't been through. */
function due(s: Play): string | undefined {
  const all = Object.entries(s.vigil.def.beats).filter(([k, b]) => { if (b.at === undefined || (!b.again && s.seen(k))) return false; const [a, z] = typeof b.at === 'number' ? [b.at, b.at] : b.at; return s.at >= a && s.at <= z && s.holds(b.if) && (b.now || s.rng.chance(1 / (z - s.at + 1))); }), now = all.filter(([, b]) => b.now), here = now.length ? now : all;
  return here.length ? s.rng.weighted(here.map(([k]) => k), (k) => s.vigil.def.beats[k].weight ?? 1) : undefined;
}
/** He does one of the things that he can do. What came of it is on the page, and something else is in front of him. */
export function choose(c: Ctx, key: string): boolean {
  const s = playOf(c); if (!s || s.v.end) return false; const it = answersOf(s).find((o) => o.key === key); if (!it || it.off !== undefined) return false;
  const { v } = s, { a } = it, had = s.x.one, from = v.beat; if (a.of !== undefined) s.x.one = a.of;
  const cost = costs(s, a); if (cost > 0) { s.you.wealth = Math.max(0, s.you.wealth - cost); (c.w.ledger ??= []).push({ day: c.w.day, line: a.booked ? speak(s, a.booked) : 'one long night', amount: -Math.round(cost) }); }
  v.seen.push(`${from}:${key}`); v.came = undefined;
  if (a.goes) perform(s, a.does);
  const o: Outcome = (a.goes ?? [a]).find((q) => s.holds(q.when) && (q.odds === undefined || s.rng.chance(typeof q.odds === 'number' ? q.odds : q.odds(s)))) ?? {}, risked = a.goes?.some((q) => q.odds !== undefined);
  perform(s, o.does); const t = o.tells?.(s) || line(s, o.ends);
  if (t) { v.came = { t, ...(risked ? { good: o.odds !== undefined } : {}) }; }
  if (a.of !== undefined) { if (had === undefined) delete s.x.one; else s.x.one = had; }
  turn(s); return true;
}
/** On to whatever is next. */
function turn(s: Play) {
  const { v, vigil: { def } } = s, over = v.end ? undefined : def.done?.(s); if (over) s.end(over); if (v.end) return;
  v.dice = s.rng.int(0, 999); v.beat = s.goes ?? due(s) ?? (typeof def.hub === 'function' ? def.hub(s) : def.hub); v.seen.push(v.beat);
}
/** Somebody sensible plays the rest of it for him. */
export function byItself(c: Ctx) {
  for (let i = 0; i < 400; i++) { const s = playOf(c); if (!s || s.v.end) return; const open = answersOf(s).filter((o) => !o.off).map((o) => o.key), k = s.vigil.def.sense(s, open); if (!choose(c, open.includes(k) ? k : open[open.length - 1])) break; }
  const s = playOf(c); if (s && !s.v.end) s.end(Object.keys(s.vigil.def.ends)[0]);
}
export function walkOut(c: Ctx) { const s = playOf(c), walk = s?.vigil.def.walk; if (s && walk && !s.v.end) { s.v.came = undefined; s.end(walk.end); } }
/** He goes home, and the story that put it on is told how it went: how it ended, by its key ([tram:soup? ...], said('tram:soup')), and whatever it `gives`. */
export function goHome(c: Ctx) {
  const s = playOf(c); if (!s || !s.v.end) return; s.v.over = true; const r = runOf(c.w, s.v.run); if (!r) return;
  for (const k of s.vigil.def.gives ?? []) if (s.x[k] !== undefined) r.cast[k] = s.x[k];
  r.cast[s.v.key] = s.v.end; r.said.push(`${s.v.key}:${s.v.end}`);
}

// ---------------------------------------------------------------- the page

export function vigilView(c: Ctx) {
  const s = playOf(c); if (!s || s.v.over) return null; const { v, vigil: { def } } = s, e = v.end ? def.ends[v.end] : undefined, b = e ? undefined : beatOf(s);
  const who = b?.who === undefined ? undefined : typeof b.who === 'function' ? b.who(s) : s.p(b.who)?.id;
  const seats = def.seats ? def.seats(s) : v.people.map((id) => ({ id })), says = b?.says && s.there(b.says.who) ? s.p(b.says.who)!.id : undefined;
  return {
    // everybody who's in front of him has a face, whatever else he knows of them
    inRoom: [...seats.map((q) => q.id), who, says], key: v.key, year: yearOf(c.w.day), title: line(s, def.title)!, where: line(s, def.where)!, tune: def.tune ?? 'hush', self: { id: s.you.id },
    clock: { list: [...s.clock], at: v.at, tip: def.clockTip },
    gauges: Object.entries(def.gauges ?? {}).map(([k, g]) => { const n = s.g(k), [side, at] = g.red ?? ['below', 25]; return { key: k, label: g.label, tip: g.tip, n: Math.round(n / 5) * 5, word: (g.words.find(([top]) => n <= top) ?? g.words[g.words.length - 1])[1], red: side === 'below' ? n < at : n > at }; }),
    have: v.have.map((k) => ({ key: k, ...(def.things?.[k] ?? { label: k, tip: '' }) })), notes: v.notes, log: v.log.slice(-6), came: v.came,
    people: seats as { id: number; note?: string; mood?: Mood; gone?: boolean; stamp?: string; good?: boolean }[], drawn: def.drawn?.(s) ?? {},
    beat: b && { key: v.beat, n: v.seen.length, title: line(s, b.title), words: line(s, b.words)!, says: says === undefined ? undefined : { who: { id: says }, t: line(s, b.says!.t)! }, who: who === undefined ? undefined : { id: who, mood: typeof b.mood === 'function' ? b.mood(s) : b.mood }, noise: b.noise },
    answers: b ? answersOf(s).map(({ key, a, off }) => { const p = a.blind ? undefined : oddsOf(s, a), cost = costs(s, a); return { key, say: line(s, a.say, a.of)!, hint: line(s, a.hint, a.of), off, odds: p, why: line(s, a.why, a.of), money: cost > 0 ? Math.round(cost) : undefined, hard: a.hard, sure: line(s, a.sure, a.of), of: a.of, spot: a.spot, noise: a.noise }; }) : [],
    leave: line(s, def.leave), walk: def.walk && { tip: line(s, def.walk.tip)!, sure: line(s, def.walk.sure)! },
    end: e && { key: v.end!, word: e.word, good: e.good, words: v.last ?? line(s, e.words)!, marks: v.marks, home: e.home ?? 'Go home' },
  };
}
export type VigilView = NonNullable<ReturnType<typeof vigilView>>;

/** Everything that he couldn't be there for: he's inside, or it's been left to the machine. */
export const cantBeThere = (w: World) => !!w.player.auto || !free(w, me(w)) || w.v2!.vigil!.you !== w.player.charId;

// ---------------------------------------------------------------- results that only a vigil has

const here = (s: Stage) => s as Play;
/** Time goes by: a step of the strip, or several. */
export class Passes extends Result { constructor(readonly steps = 1) { super(); } run(s: Stage) { here(s).pass(this.steps); } }
/** A gauge goes up or down. */
export class Moves extends Result { constructor(readonly gauge: string, readonly by: number | ((s: Play) => number)) { super(); } run(s: Stage) { here(s).add(this.gauge, typeof this.by === 'number' ? this.by : this.by(here(s))); } }
/** On to that beat, whatever is due. */
export class To extends Result { constructor(readonly beat: string | ((s: Play) => string)) { super(); } run(s: Stage) { here(s).to(typeof this.beat === 'string' ? this.beat : this.beat(here(s))); } }
/** It's over, so. */
export class Ends extends Result { constructor(readonly end: string | ((s: Play) => string)) { super(); } run(s: Stage) { here(s).end(typeof this.end === 'string' ? this.end : this.end(here(s))); } }
/** Something in his hands, or out of them. */
export class Gets extends Result { constructor(readonly thing: string) { super(); } run(s: Stage) { here(s).gets(this.thing); } }
export class Uses extends Result { constructor(readonly thing: string) { super(); } run(s: Stage) { here(s).uses(this.thing); } }
/** He has noticed something. `about` is a part, and {one} is that person in the line. */
export class Notices extends Result { constructor(readonly line: string, readonly about?: string) { super(); } run(s: Stage) { here(s).note(this.line, this.about === undefined ? undefined : s.p(this.about)?.id); } }
/** One line in what has happened so far. */
export class Logs extends Result { constructor(readonly line: string) { super(); } run(s: Stage) { here(s).log(this.line); } }
/** One line in what came of it all, on the last page. */
export class Tally extends Result { constructor(readonly line: string) { super(); } run(s: Stage) { here(s).mark(this.line); } }
/** Something to remember until it's over. */
export class Keeps extends Result { constructor(readonly key: string, readonly as: string | number | ((s: Play) => string | number)) { super(); } run(s: Stage) { s.x[this.key] = typeof this.as === 'function' ? this.as(here(s)) : this.as; } }

/** From a set piece: puts one on, with the same people in it. */
export class Opens extends Result {
  constructor(readonly vigil: Vigil, readonly more: (s: Stage) => Cast = () => ({})) { super(); }
  run(s: Stage) { openVigil(s.c, this.vigil, { ...s.x, ...this.more(s) }); }
}
