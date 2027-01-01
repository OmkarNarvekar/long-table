// A set piece: a story that was written beforehand, in chapters, with real people of the city in it. A `Story` says who it needs, what has
// to be true, and which chapter comes first. A chapter is a card (cards/card.ts): words, answers, results. `Then` is what leads from one to
// the next, some days later. Months of ordinary life go by in between, and anybody in it can die, so a chapter says who it can't do without
// (`with`) and what is told instead (`broken`).
//
// Nothing here knows any story. The Screenwriter (writer.ts) offers them, and other sub-directors can have stories of their own.
import { Card, type CardDef } from '../../cards/card';
import { asksFor, speak, toldLines, type Say } from '../../cards/say';
import { Result, type Does } from '../../cards/results';
import { Stage, type When } from '../../cards/stage';
import { director, fact, Scene, type Cast, type Part } from '../../director';
import { dayOf } from '../../calendar';
import { MEMORIES } from '../data/memories';
import { chron, free, isAlive, me, nid, v2, yearOf, type Ctx, type World } from '../kit';
import type { PastV2, RunV2, ScenesV2 } from './types';

export const scenesNow = (w: World): ScenesV2 => (v2(w).scenes ??= { open: [], told: {} });
export const runOf = (w: World, id: unknown): RunV2 | undefined => w.v2?.scenes?.open.find((r) => r.id === Number(id));
/** Was this ever answered so, in this story? "offer:taste", or a chapter that was reached: "offer". */
export const said = (what: string): When => (s: Stage) => !!runOf(s.w, s.x.run)?.said.some((x) => x === what || x.startsWith(`${what}:`));

// ---------------------------------------------------------------- the ones that are over

/** The last time that a story was lived through: by him, or (`family`) by whoever had the house before him as well. */
export const pastOf = (w: World, story: string, family = false): PastV2 | undefined => (w.v2?.scenes?.past ?? []).filter((x) => x.story === story && (family || x.you === w.player.charId)).pop();
/** Has he been through that one? With `what`, did he answer so ("pier:pay"), get as far as that ("pier"), or end so ("paid")? */
export const lived = (story: string, what?: string, family = false): When => (s: Stage) => { const x = pastOf(s.w, story, family); return !!x && (what === undefined || x.ending === what || x.said.some((q) => q === what || q.startsWith(`${what}:`))); };
/** Who had a part in it. */
export const metIn = (w: World, story: string, part: string): number | undefined => { const v = pastOf(w, story, true)?.cast[part]; return v === undefined || v === '' || !w.people[Number(v)] ? undefined : Number(v); };
/** Everything that he has been through, the oldest first, each with the sentence that says so. `not` is the story that asks. */
export const tellings = (w: World, not?: string): (PastV2 & { line: string })[] => (w.v2?.scenes?.past ?? []).filter((x): x is PastV2 & { line: string } => x.you === w.player.charId && !!x.line && x.story !== not);

export interface ChapterDef extends Omit<CardDef, 'cast' | 'needs' | 'every' | 'weight'> {
  /** Parts of the story that are filled when this chapter is told. */
  meets?: readonly string[];
  /** People who have only now come to the city, or to his door. */
  brings?: (c: Ctx, x: Cast) => Cast;
  /** Whoever has to be alive, and about, for it to be told as it is written. */
  with?: readonly string[];
  /** The chapter that is told if they aren't. Without one the story ends there, as they do. */
  broken?: string;
  /** What has happened by the time that he reads it. */
  opens?: readonly Does[];
}
export interface StoryDef {
  /** What it's called, and what it's about, in the Back Room. The player is never told either. */
  name?: string;
  about?: string;
  /** Who has to be in it before it can begin. */
  cast: Record<string, Part>;
  /** Everybody else. A chapter fills these when it needs them (`meets`). */
  later?: Record<string, Part>;
  needs?: readonly string[];
  years?: readonly [number, number];
  /** The first chapter. A name that is in `doors` is settled on the day, by how things stand. A door that says '' is the end of it. */
  first: string;
  doors?: Record<string, (s: Stage) => string>;
  deeds?: Record<string, (s: Stage) => void>;
  chapters: Record<string, ChapterDef>;
  /** Years before the same story can be told again. */
  rests: number;
  weight?: number;
  /** A scene or two. It comes more often than the long ones, and doesn't keep them waiting. */
  small?: boolean;
  /** How people remember what is done in it: the lines for its own acts, as in data/memories.ts. */
  memories?: Record<string, string>;
  /** How it might be told years later, in one sentence in the past tense, by how it went. {you} is his name. Leave out what he'd have kept to himself. */
  after?: (s: Stage, ending: string) => string | undefined;
  /** It goes on beside whatever else is going on, and keeps no set piece waiting. */
  beside?: boolean;
  /** What the Back Room and the checks do first, so that there's something for it to be about. */
  arranges?: (c: Ctx) => void;
  /** What is told if it can't go on. Mostly nothing: things come to nothing. */
  fades?: string;
}

/** A part that the scene can be played without. */
const loose = (p: Part): Part => (p.optional ? p : Object.create(p, { optional: { value: true } }) as Part);
/** And one that it can't, whatever the story could have begun without. */
const firm = (p: Part): Part => (p.optional ? Object.create(p, { optional: { value: false } }) as Part : p);

export class Chapter extends Card {
  constructor(readonly story: Story, readonly key: string, readonly own: ChapterDef) {
    const all = { ...story.def.cast, ...story.def.later };
    super(`${story.id}_${key}`, { ...own, waits: null, cast: Object.fromEntries(Object.entries(all).map(([k, p]) => [k, own.with?.includes(k) ? firm(p) : loose(p)])) });
    const costs = Object.values(own.answers).flatMap((a) => (a.cost === undefined ? [] : [typeof a.cost === 'string' ? a.cost : a.cost[0]]));
    // A result that pays a sum nobody has said out loud: it has to be worked out as well, or it pays nothing.
    const paid = [...own.opens ?? [], ...Object.values(own.answers).flatMap((a) => [...a.does ?? [], ...(a.goes ?? []).flatMap((o) => o.does ?? [])])].flatMap((d) => (typeof d === 'object' && 'sum' in d ? [String(d.sum)] : []));
    const asked = (when: When | undefined): string[] => (typeof when === 'string' ? [when.replace('!', '').split(':')[0]] : Array.isArray(when) ? when.flatMap(asked) : []), whens = Object.values(own.answers).flatMap((a) => [a.if, ...(a.goes ?? []).map((o) => o.when)]).flatMap(asked);
    for (const k of [...this.written().flatMap((l) => { const a = asksFor(l.line, this.parts); return [...a.uses.map((u) => u.key), ...a.whens.flatMap(asked), ...asked(l.when)]; }), ...whens, ...costs, ...paid]) if (this.parts[k] && ['note', 'sum'].includes(this.parts[k].of)) this.says.add(k);
  }
  /** The sums and the words that it says. It works them out for itself: only people have to be asked for (`meets`). */
  private readonly says = new Set<string>();
  protected get art() { return this.own.art ?? 'street'; }
  protected lines(s: Stage, say: Say) { return toldLines(s, say); }
  ready(c: Ctx, given: Cast): Cast {
    const x: Cast = { ...given, ...this.own.brings?.(c, given) };
    for (const k of new Set([...this.own.meets ?? [], ...this.says])) if (x[k] === undefined) { const one = director.office.late(c, this.parts[k], x, this.parts); if (one !== undefined) x[k] = one; }
    return this.looks(c, { ...x, me: c.w.player.charId });
  }
  open(c: Ctx, x: Cast): boolean {
    const s = this.stage(c, x); for (const d of this.own.opens ?? []) if (typeof d === 'function') d(s); else d.run(s);
    return super.open(c, x);
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    const r = runOf(c.w, x.run); if (!r) return 'It was over before you had an answer.';
    r.next = undefined; r.said.push(`${this.key}:${key}`);
    const out = super.resolve(c, x, key);
    for (const k of Object.keys(this.parts)) if (x[k] !== undefined) r.cast[k] = x[k];
    if (r.next === undefined) finish(c, r, key);
    return out;
  }
}

export class Story extends Scene {
  readonly chapters: Record<string, Chapter>;
  constructor(readonly id: string, readonly def: StoryDef) {
    super(id); this.parts = def.cast; this.needs = (def.needs ?? []).map(fact); Object.assign(MEMORIES, def.memories);
    this.chapters = Object.fromEntries(Object.entries(def.chapters).map(([k, d]) => [k, new Chapter(this, k, d)]));
    STORIES.set(id, this);
  }
  get runs() { return true; }
  scenes(): Scene[] { return [this, ...Object.values(this.chapters)]; }
  /** Once it has begun it goes on until its last chapter, whoever has gone. */
  still(c: Ctx, x: Cast) { return !!c.w.v2?.scenes?.open.some((r) => r.story === this.id && Object.keys(this.parts).every((k) => r.cast[k] === x[k])); }
  alone() { /* nobody is there to read it, so it isn't told */ }
  open(c: Ctx, x: Cast): boolean {
    const { wait = 0, ...cast } = x, r: RunV2 = { id: nid(c.w), story: this.id, you: c.w.player.charId, cast, next: this.def.first, day: c.w.day + Number(wait), said: [], due: [] };
    scenesNow(c.w).open.push(r); if (!Number(wait)) tellNext(c, r);
    return true;
  }
  stage(c: Ctx, r: RunV2) { return new Stage(c, { ...r.cast, run: r.id }, { ...this.def.cast, ...this.def.later }); }
}
export const STORIES = new Map<string, Story>();
/** Could it begin today? */
export function canBegin(c: Ctx, story: Story): boolean {
  const { w } = c, x = scenesNow(w), y = yearOf(w.day), [from, to] = story.def.years ?? [0, 9999];
  return y >= from && y <= to && !x.open.some((r) => r.story === story.id) && w.day - (x.told[story.id] ?? -1e6) > story.def.rests * 365;
}
/** Begins one, whoever has asked for it, some days from now. */
export function begin(c: Ctx, story: Story, given: Cast = {}, wait = 0): boolean {
  const cast = canBegin(c, story) ? director.office.fill(c, story, given) : undefined; if (!cast) return false;
  director.bring(c, story.id, { ...cast, wait }, true); return true;
}

function finish(c: Ctx, r: RunV2, ending: string) {
  const x = scenesNow(c.w); if (!x.open.includes(r)) return;
  // what was going to happen by itself still does
  if (r.due.length) { r.next = undefined; r.over = ending; return; }
  remembers(c, r, ending); x.open = x.open.filter((y) => y !== r); x.told[r.story] = c.w.day;
  director.report(c, r.story, r.cast, { ending, size: 0.5 });
}
/** It's over, and it stays with the family: who was in it, what he said, and a sentence about it. */
function remembers(c: Ctx, r: RunV2, ending: string) {
  const story = STORIES.get(r.story), x = scenesNow(c.w), s = story?.stage(c, r); if (!story || !r.said.length) return;
  const told = s && story.def.after?.(s, ending), line = told && speak(s, told);
  (x.past ??= []).push({ story: r.story, day: c.w.day, ending, said: r.said, cast: r.cast, you: r.you, ...(line ? { line } : {}) }); if (x.past.length > 80) x.past.shift();
  // and it's in the family's book. He was there, so it isn't news to him
  if (line) chron(c.w, { kind: 'life', text: line, people: [r.you], houses: [c.w.people[r.you].houseId], weight: story.def.small ? 2 : 3, public: false, told: true });
}
/** Tells the chapter that is next, or what there is instead of it. */
export function tellNext(c: Ctx, r: RunV2) {
  const { w } = c, story = STORIES.get(r.story); if (!story || r.next === undefined) return;
  const s = story.stage(c, r), key = story.def.doors?.[r.next]?.(s) ?? r.next, ch = story.chapters[key];
  if (key === '') { finish(c, r, r.said[r.said.length - 1]?.split(':').pop() ?? 'over'); return; }
  const gone = (def: ChapterDef) => def.with?.some((k) => r.cast[k] !== undefined && !free(w, s.p(k)));
  // somebody is away, or inside: it can wait for him for a while
  if (ch && gone(ch.own) && ch.own.with!.every((k) => r.cast[k] === undefined || isAlive(s.p(k))) && w.day - r.day < 45) return;
  const to = ch && gone(ch.own) ? story.chapters[ch.own.broken ?? ''] : ch;
  // the place that it was about has been pulled down since, and nobody can be met there
  const razed = to && Object.entries(to.parts).some(([k, p]) => p.of === 'place' && r.cast[k] !== undefined && r.cast[k] !== '' && !w.venues.some((v) => v.id === Number(r.cast[k])));
  if (!to || razed || gone(to.own)) { if (story.def.fades && director.clear(w)) director.bring(c, 'v2_note', { title: 'Nothing came of it', text: story.def.fades }, true); finish(c, r, 'broken'); return; }
  r.next = undefined; r.at = to.key;
  const cast = to.ready(c, { ...r.cast, run: r.id });
  if ((to.own.with ?? []).some((k) => cast[k] === undefined)) { finish(c, r, 'nobody for it'); return; }
  for (const k of Object.keys(to.parts)) if (cast[k] !== undefined) r.cast[k] = cast[k];
  director.bring(c, to.id, cast, true);
}
/** Daily. */
export function moveOn(c: Ctx) {
  const { w } = c, x = w.v2?.scenes; if (!x) return;
  for (const r of [...x.open]) {
    const story = STORIES.get(r.story); if (!story) { x.open = x.open.filter((y) => y !== r); continue; }
    for (const d of r.due.filter((q) => q.day <= w.day)) { r.due = r.due.filter((q) => q !== d); story.def.deeds?.[d.deed]?.(story.stage(c, r)); }
    if (r.you !== me(w).id || w.player.auto) { r.due = []; finish(c, r, 'he was gone'); continue; }
    if (r.over !== undefined) { finish(c, r, r.over); continue; }
    if (r.next === undefined) { if (!w.pending.some((d) => Number(d.ctx?.run) === r.id)) finish(c, r, 'never answered'); continue; }
    if (w.day < r.day || !director.clear(w) || !free(w, me(w)) || w.v2!.work?.outing || w.v2!.small?.night || w.v2!.court?.open) continue;
    tellNext(c, r);
  }
}

// ---------------------------------------------------------------- results that only a story has

/** The next chapter, so many days from now. Without one, the answer is the end of it. */
export class Then extends Result {
  constructor(readonly chapter: string, readonly after: readonly [number, number] = [0, 0]) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run); if (r) { r.next = this.chapter; r.day = s.w.day + s.rng.int(this.after[0], this.after[1]); } }
}
/** The next chapter, on a date that everybody will remember, or in a few weeks if that has gone by. */
export class On extends Result {
  constructor(readonly chapter: string, readonly year: number, readonly month: number, readonly date: number) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run); if (r) { r.next = this.chapter; r.day = Math.max(s.w.day + 20, dayOf(this.year, this.month, this.date)); } }
}
/** Something that happens on a day, by itself. */
export class Deed extends Result {
  constructor(readonly deed: string, readonly after: number) { super(); }
  run(s: Stage) { runOf(s.w, s.x.run)?.due.push({ deed: this.deed, day: s.w.day + this.after }); }
}
/** Something to remember for the rest of the story. */
export class Marks extends Result {
  constructor(readonly key: string, readonly as: string | ((s: Stage) => string | number)) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run), v = typeof this.as === 'function' ? this.as(s) : this.as; if (r) r.cast[this.key] = v; s.x[this.key] = v; }
}
/** Calls something out to the room. Whoever it concerns hears it, and this story never learns who that was. */
export class Says extends Result {
  constructor(readonly what: string, readonly about: (s: Stage) => Cast) { super(); }
  run(s: Stage) { director.callOut(s.c, { what: this.what, about: this.about(s) }); }
}
