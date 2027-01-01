// The supply lines, as the page draws them: every line from one end to the other with what goes between, what could be joined on to it, and
// what else would have to be so.
import { FAMOUS, NAME_LEVELS, type Fame } from '../data/named';
import { CARGO, LINE_WAYS, LINKS, LONGEST, WAYS_FROM, type Cargo, type LineWay } from '../data/links';
import { RACKETS } from '../data/rackets';
import { close, handsFor } from '../house';
import { mayRun, racketsAt } from '../ground';
import { usualGross } from '../street';
import { yearOf } from '../calendar';
import type { RacketKind, Venue, World } from '../types';
import { ref } from '../view';
import type { PersonRef } from '../viewtypes';
import { P, skill } from '../world';
import { couldCarry, joinBar, joinCost, joinGain, growsBy, loadBar, loadOdds, lockedOut, restOf, stakeOf, weeks } from './acts';
import { attention, cap, carrier, coverBy, coverOf, coverWorth, hurting, jointParts, jointWorth, lineAt, linesOf, lineTotal, linkAt, nameOf, onLine, place, plain, shut } from './line';
import { bookOf, growsInto, inYears, levelOf, moveBar, moveHint, nameWorth, namesOn, perk, yearsOf } from './named';
import { outNow } from '../out';
import type { SupplyLine } from './types';

export interface StopView { id: number; name: string; hood: string; racket: string; told: string; take: number; from: number; shut?: string; covers?: boolean }
export interface JointView { i: number; what: string; sort: Cargo; line: string; pct: number; most: number; parts: { t: string; n: number; tip: string }[]; who?: PersonRef; away?: boolean; n?: number; skill: string; men: { ref: PersonRef; n: number; d: number }[] }
/** Something that could be done next: join two, turn one to another trade first, or get hold of one. */
export interface JoinView { a: number; b: number; from: string; to: string; fromName: string; toName: string; what: string; sort: Cargo; line: string; gain: number; cost: number; off?: string }
export interface TurnView { id: number; name: string; now: string; key: RacketKind; to: string; line: string; end: 'head' | 'tail' }
export interface SeenView { id: number; at: number; name: string; hood: string; to: string; whose: string; line: string; end: 'head' | 'tail' }
/** A name that a line has: what it is worth by itself, what of that counts here, and the move that it can make. */
export interface NamedView { key: string; label: string; desc: string; worth: number; counts: number; perk: string; level: number; word: string; m: number; next?: { word: string; at: number; worth: number }; move: { label: string; hint: string; off?: string } }
/** A name that it would have, with something more on one end or the other. */
export interface GrowsView { label: string; add: string; worth: number; perk: string }
/** A name, for the list of all of them. */
export interface FameView {
  key: string; label: string; desc: string; worth: number; perk: string; move: string; moveLine: string;
  trades: { t: string; have: boolean; from?: number }[]; missing: number;
  /** On: one of his lines goes by it. Now: it could be built this year. */
  state: 'on' | 'now' | 'later' | 'gone'; from: number; until?: number; soon?: boolean; within: string[];
  level?: string; levelTip?: string; m?: number; best?: string;
}
export interface LineView {
  id: number; name: string; fame?: string; names: NamedView[]; grows: GrowsView[]; stops: StopView[]; joints: JointView[];
  /** What the line puts on the places in it, all told, in a month. */
  makes: number; takes: number; pct: number;
  /** Whoever looks after the others: what each of them gets for it, and what that comes to. */
  cover?: { id: number; name: string; n: number; worth: number; by: number }; mood?: { t: string; n: number };
  joins: JoinView[]; turns: TurnView[]; seen: SeenView[];
  ways: { key: LineWay; label: string; hint: string; on: boolean }[]; wayOff?: string; hurting: number;
  load: { cost: number; off?: string; grows: number; rest: number; kept?: boolean; on?: { at: number; place: string; worth: number; stake: number; odds?: number; next?: string; said: string[] } };
}
export interface SupplyView { locked?: string; hands: { used: number; max: number }; lines: LineView[]; starts: JoinView[]; turns: TurnView[]; places: number; famous: FameView[] }

const me = (w: World) => w.people[w.player.charId];
const near = (n: number) => (Math.abs(n) >= 200 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);
const label = (k: RacketKind) => RACKETS[k].label;

const joinView = (w: World, a: Venue, b: Venue, off = joinBar(w, a, b)): JoinView => {
  const k = LINKS.find((l) => l.a === a.racket && l.b === b.racket)!;
  return { a: a.id, b: b.id, from: label(k.a), to: label(k.b), fromName: a.name, toName: b.name, what: k.what, sort: k.sort, line: k.line, gain: near(joinGain(w, a, b)), cost: joinCost(w, a, b), off };
};
/** Pairs of his that go together and could be joined today, the best first. */
function pairs(w: World, mine: Venue[], ok: (a: Venue, b: Venue) => boolean, most: number): JoinView[] {
  const out: [Venue, Venue, string | undefined][] = [];
  for (const a of mine) for (const b of mine) {
    if (!LINKS.some((l) => l.a === a.racket && l.b === b.racket) || !ok(a, b)) continue;
    const off = joinBar(w, a, b); if (!off || off.startsWith('That is more')) out.push([a, b, off]);
  }
  return out.sort((x, y) => plain(w, y[0]) + plain(w, y[1]) - plain(w, x[0]) - plain(w, x[1])).slice(0, most * 3).map(([a, b, off]) => joinView(w, a, b, off)).filter((x) => x.gain > 0).sort((x, y) => y.gain - x.gain).slice(0, most);
}
/** Places of his that are on no line, and could be turned to something that `end` has a use for. */
function turnsFor(w: World, mine: Venue[], end: Venue, which: 'head' | 'tail', most: number): TurnView[] {
  const o = w.outfits[me(w).outfitId!], out: TurnView[] = [];
  for (const v of mine) {
    if (v.id === end.id || lineAt(w, v.id) || shut(w, v) || !close(w, v.hood, end.hood) || LINKS.some((l) => (which === 'tail' ? l.a === end.racket && l.b === v.racket : l.b === end.racket && l.a === v.racket))) continue;
    const can = racketsAt(w, v, o), k = LINKS.filter((l) => (which === 'tail' ? l.a === end.racket && can.includes(l.b) : l.b === end.racket && can.includes(l.a))).sort((x, y) => RACKETS[which === 'tail' ? y.b : y.a].income - RACKETS[which === 'tail' ? x.b : x.a].income)[0];
    if (k) { const to = which === 'tail' ? k.b : k.a; out.push({ id: v.id, name: v.name, now: v.racket ? label(v.racket) : 'nothing', key: to, to: label(to), line: k.line, end: which }); }
  }
  return out.slice(0, most);
}
/** Other people's places, or nobody's, that would do. */
function seenFor(w: World, end: Venue, which: 'head' | 'tail', most: number): SeenView[] {
  const o = w.outfits[me(w).outfitId!], out: (SeenView & { free: number })[] = [];
  for (const v of w.venues) {
    if (v.owner === o.id || v.kind === 'track' || !close(w, v.hood, end.hood)) continue;
    const can = racketsAt(w, v, o), k = LINKS.find((l) => (which === 'tail' ? l.a === end.racket && can.includes(l.b) : l.b === end.racket && can.includes(l.a)));
    if (!k) continue;
    const whose = v.owner !== undefined ? w.outfits[v.owner] : undefined;
    out.push({ id: v.id, at: v.hood, name: v.name, hood: w.hoods[v.hood].name, to: label(which === 'tail' ? k.b : k.a), whose: whose ? `It pays ${whose.name}.` : 'It pays nobody.', line: k.line, end: which, free: Number(!whose) + Number(v.hood === end.hood) * 0.5 });
  }
  return out.sort((a, b) => b.free - a.free || a.id - b.id).slice(0, most).map(({ free: _, ...x }) => x);
}

const pct = (n: number) => Math.round(n * 100);
const listed = (xs: string[]) => xs.join(', then ');
function namedView(w: World, l: SupplyLine, f: Fame, share: number): NamedView {
  const lv = levelOf(w, f), up = NAME_LEVELS[lv + 1], m = bookOf(w, f.key)?.m ?? 0, worth = nameWorth(w, f);
  return { key: f.key, label: f.label, desc: f.desc, worth: pct(worth), counts: pct(worth * share), perk: f.perk.tip, level: lv, word: NAME_LEVELS[lv].word, m, next: up && { word: up.word, at: up.at, worth: pct(worth / NAME_LEVELS[lv].by * up.by) }, move: { label: f.move.label, hint: moveHint(w, l, f), off: moveBar(w, l, f) } };
}
/** All of them, whether he could build one this year or not: what he has first, then what is nearest. */
function fameViews(w: World, mine: Venue[]): FameView[] {
  const year = yearOf(w.day), on = new Set(linesOf(w).flatMap((l) => namesOn(w, l).map((f) => f.key))), have = new Set(mine.map((v) => v.racket)), order = { on: 0, now: 1, later: 2, gone: 3 };
  return FAMOUS.map((f): FameView => {
    const y = yearsOf(f), b = bookOf(w, f.key), lv = levelOf(w, f), ends = y.to < 2019, state = on.has(f.key) ? 'on' : inYears(f, year) ? 'now' : year < y.from ? 'later' : 'gone';
    return {
      key: f.key, label: f.label, desc: f.desc, worth: pct(nameWorth(w, f)), perk: f.perk.tip, move: f.move.label, moveLine: f.move.line, state, from: y.from, until: ends ? y.to : undefined, soon: ends && y.to - year <= 5 || undefined,
      trades: f.trades.map((t) => ({ t: cap(label(t)), have: have.has(t), from: RACKETS[t].from > year ? RACKETS[t].from : undefined })), missing: f.trades.filter((t) => !have.has(t)).length,
      within: FAMOUS.filter((x) => x !== f && f.trades.join().includes(x.trades.join())).map((x) => x.label),
      level: b && NAME_LEVELS[lv].word, levelTip: b && `${b.m} months of it. ${NAME_LEVELS[lv].tip}`, m: b?.m, best: b && b.best > lv ? NAME_LEVELS[b.best].word : undefined,
    };
  }).sort((a, b) => order[a.state] - order[b.state] || (a.state === 'later' ? a.from - b.from : a.missing - b.missing) || b.trades.length - a.trades.length);
}

function lineView(w: World, l: SupplyLine, mine: Venue[]): LineView {
  const out = outNow(w), vs = l.v.map((id) => place(w, id)!), head = vs[0], tail = vs[vs.length - 1], room = l.v.length < LONGEST, cv = coverOf(w, l);
  const stops = vs.map((v): StopView => {
    const on = onLine(w, v, out), take = usualGross(w, v), line = v.book && on ? take - without(w, v) : 0;
    return { id: v.id, name: v.name, hood: w.hoods[v.hood].name, racket: label(v.racket!), told: RACKETS[v.racket!].blurb, take: near(shut(w, v) ? 0 : take), from: near(line), shut: (v.closedUntil ?? 0) > w.day ? `Padlocked for ${weeks(v.closedUntil! - w.day)}` : (v.turning ?? 0) > w.day ? `Shut for ${weeks(v.turning! - w.day)}` : undefined, covers: cv?.v.id === v.id || undefined };
  });
  const joints = l.j.map((x, i): JointView => {
    const k = linkAt(w, l, i)!, sort = CARGO[k.sort], who = P(w, x.who), now = carrier(w, l, i, out), was = jointWorth(w, l, i, undefined, out);
    const tryOn = (id: number) => { const had = x.who; x.who = id; const n = jointWorth(w, l, i, undefined, out); x.who = had; return n; };
    return { i, what: k.what, sort: k.sort, line: k.line, pct: Math.round(was * 100), most: 62, parts: jointParts(w, l, i, undefined, out).map((p) => ({ ...p, n: Math.round(p.n * 100) })), who: who && ref(w, who), away: !!who && !now, n: who && skill(who, sort.skill), skill: sort.word,
      men: couldCarry(w, l, i).map((p) => ({ ref: ref(w, p), n: skill(p, sort.skill), d: Math.round((tryOn(p.id) - was) * 100) })) };
  });
  const x = l.load, next = x && vs[x.at + 1], odds = x && next ? loadOdds(w, l, x.at) : 0, fs = namesOn(w, l), fame = fs[0], full = perk(fs, 'full');
  return {
    cover: cv && { id: cv.v.id, name: cv.v.name, n: Math.round(cv.n * 100), worth: near(coverWorth(w, l, (v) => usualGross(w, v))), by: coverBy(w, l) },
    names: fs.map((f, i) => namedView(w, l, f, i && !full ? 0.5 : 1)), grows: growsInto(w, l, yearOf(w.day)).map(({ f, before, after }) => ({ label: f.label, worth: pct(nameWorth(w, f)), perk: f.perk.tip, add: [before.length ? `${listed(before.map(label))} in front` : '', after.length ? `${listed(after.map(label))} ${before.length ? 'after it' : 'on the end'}` : ''].filter(Boolean).join(', and ') })),
    id: l.id, name: nameOf(w, l), fame: fame?.desc, stops, joints, makes: stops.reduce((n, s) => n + s.from, 0), takes: stops.reduce((n, s) => n + s.take, 0), pct: Math.round(lineTotal(w, l, undefined, out) * 100), mood: l.mood && l.mood.until > w.day ? { t: l.mood.why, n: Math.round(l.mood.n * 100) } : undefined,
    joins: room ? pairs(w, mine, (a, b) => a.id === tail.id || b.id === head.id, 4) : [],
    turns: room ? [...turnsFor(w, mine, tail, 'tail', 2), ...turnsFor(w, mine, head, 'head', 2)] : [],
    seen: room ? [...seenFor(w, tail, 'tail', 2), ...seenFor(w, head, 'head', 1)] : [],
    ways: (Object.keys(LINE_WAYS) as LineWay[]).map((k) => ({ key: k, label: LINE_WAYS[k].label, hint: k === 'under' && perk(fs, 'under') ? LINE_WAYS[k].hint.replace('Three quarters of what the line would make.', 'It costs this line nothing.') : k === 'sell' && perk(fs, 'sells') ? LINE_WAYS[k].hint.replace(', and half as much heat again', ', and no more heat than before') : LINE_WAYS[k].hint, on: (l.way ?? 'keep') === k })), wayOff: l.v.length < WAYS_FROM ? `It takes ${WAYS_FROM} places in a row.` : undefined, hurting: hurting(w, l).length,
    load: { grows: growsBy(w, l), rest: restOf(w, l), kept: perk(fs, 'back'), cost: stakeOf(w, l), off: loadBar(w, l), on: x && { at: x.at, place: vs[x.at].name, worth: x.worth, stake: x.stake, odds: odds || undefined, next: next?.name, said: x.said } },
  };
}
/** The same month, if the place were on no line. */
function without(w: World, v: Venue): number { const had = w.player.supply; w.player.supply = undefined; const n = usualGross(w, v); w.player.supply = had; return n; }

export function supplyView(w: World): SupplyView {
  const pl = me(w), locked = lockedOut(w);
  if (!pl || pl.outfitId === null || !w.outfits[pl.outfitId]) return { locked, hands: { used: 0, max: 0 }, lines: [], starts: [], turns: [], places: 0, famous: [] };
  const mine = w.venues.filter((v) => v.racket && v.kind !== 'track' && v.owner === pl.outfitId && mayRun(w, v)), free = mine.filter((v) => !lineAt(w, v.id));
  const lines = linesOf(w).map((l) => lineView(w, l, mine)), starts = pairs(w, free, () => true, 5);
  const turns = starts.length || lines.length ? [] : free.flatMap((v) => [...turnsFor(w, free, v, 'tail', 1), ...turnsFor(w, free, v, 'head', 1)]).filter((x, i, xs) => xs.findIndex((y) => y.id === x.id) === i).slice(0, 3);
  return { locked, hands: { used: attention(w), max: handsFor(pl) }, lines, starts, turns, places: mine.length,
    famous: fameViews(w, mine) };
}
/** What one place can do about it, for its own page. */
export interface PlaceLine { line?: LineView; at?: number; joins: JoinView[]; turns: TurnView[]; locked?: string }
export function placeLine(w: World, id: number): PlaceLine | undefined {
  const v = place(w, id), pl = me(w); if (!v?.racket || !pl || pl.outfitId === null || !mayRun(w, v)) return undefined;
  const mine = w.venues.filter((x) => x.racket && x.kind !== 'track' && x.owner === pl.outfitId && mayRun(w, x)), l = lineAt(w, id);
  return { locked: lockedOut(w), line: l && lineView(w, l, mine), at: l?.v.indexOf(id), joins: pairs(w, mine, (a, b) => a.id === id || b.id === id, 5), turns: l ? [] : [...turnsFor(w, mine, v, 'tail', 2), ...turnsFor(w, mine, v, 'head', 1)] };
}
