// A headline story: one that runs for years, in chapters, with the same few people in it. What is answered in one decides which comes next,
// who turns up in it and what it says. A sub-director of its own (`Saga`) offers the chapters that could come now, and the Director picks the
// month. It never settles what happens to the city: a law passes on its day whether or not anybody is telling this story.
//
// A new one is a list of chapters and one line in subjects.ts. A chapter is a card (`chapters`, below), with:
//   from, to   the years it belongs to            after, not   what has been answered before, or hasn't: 'still', 'boat:buy'
//   who        the people it has from before      keeps        the ones it leaves for later
//   page       what is written on the Threads page for each answer
import { fmtMonth, YEAR, yearOf } from '../calendar';
import type { CardDef } from '../cards/card';
import type { Stage } from '../cards/stage';
import { SceneCard } from '../cards/scene';
import { speak } from '../cards/say';
import { SubDirector, type Cast, type Pitch, type Ref, type Scene } from '../director';
import { asked } from '../scenekit';
import type { World } from '../types';
import { age, isAlive, isInside, isJailed, type Ctx } from '../world';
import { PersonPart, ReasonPart, SumPart, type AsksPerson } from './parts';

const MONTH = 30.44;
/** What a save keeps of one. */
export interface SagaState {
  /** Whose it is. An heir has his own life, and starts his own. */
  of: number; since: number; last: number;
  /** When it last paid, and what it has paid in all. */
  paidAt: number; paid: number;
  /** The people who are in it for good. */
  cast: Cast;
  /** Everything that was answered, as 'chapter:answer'. */
  said: string[];
  /** What is on the page. */
  told: { day: number; line: string }[];
  over?: boolean;
}
export const sagaOf = (w: World, key: string): SagaState | undefined => { const s = w.player.sagas?.[key]; return s && s.of === w.player.charId ? s : undefined; };
/** Was this ever answered so? 'boat:buy', or a chapter that was reached: 'boat'. */
export const saidIn = (st: SagaState | undefined, what: string) => !!st?.said.some((x) => x === what || x.startsWith(`${what}:`));

export interface ChapterDef extends Omit<CardDef, 'every' | 'weight'> {
  from: number; to: number;
  /** Anything else about the day: the night that a law passes is only one night. */
  when?: (c: Ctx) => boolean;
  /** It belongs to its day, so it doesn't wait for the last chapter to have rested. */
  dated?: boolean;
  after?: readonly string[]; not?: readonly string[];
  who?: readonly string[]; keeps?: readonly string[];
  /** Whoever is out of it for good after this answer. */
  drops?: Record<string, readonly string[]>;
  page: Record<string, string>;
  /** The answers that end the story. */
  ends?: readonly string[];
  /** How likely, against the other chapters that could come. */
  pull?: number;
}
export class Chapter extends SceneCard {
  constructor(id: string, readonly saga: string, readonly key: string, readonly own: ChapterDef) { super(id, own); }
  /** What it has brought in since the last time is paid over with the letter that says so. */
  open(c: Ctx, x: Cast): boolean {
    if (!super.open(c, x)) return false;
    const st = sagaOf(c.w, this.saga), n = Number(x.made ?? 0);
    if (st && this.parts.made) { c.w.people[c.w.player.charId].wealth += n; st.paid += n; st.paidAt = c.w.day; }
    return true;
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    const { w } = c, mine = x.me === undefined || Number(x.me) === w.player.charId, line = this.own.page[key];
    // it goes on the page as it was before the answer changed anything
    const page = mine && line ? speak(this.stage(c, x), line) : undefined, end = super.resolve(c, x, key);
    if (!mine) return end;
    const st = sagaOf(w, this.saga) ?? ((w.player.sagas ??= {})[this.saga] = { of: w.player.charId, since: w.day, last: w.day, paidAt: w.day, paid: 0, cast: {}, said: [], told: [] });
    st.last = w.day; st.said.push(`${this.key}:${key}`);
    if (page) st.told.push({ day: w.day, line: page });
    for (const k of this.own.keeps ?? []) if (x[k] !== undefined) st.cast[k] = x[k];
    for (const k of this.own.drops?.[key] ?? []) delete st.cast[k];
    if (this.own.ends?.includes(key)) st.over = true;
    return end;
  }
}
/** For a story: `const chapter = chapters('dry', {...})`, and then `chapter('boat', {...})` for each of them. */
export const chapters = (saga: string, usual: Partial<CardDef>) => (key: string, def: ChapterDef) => new Chapter(`${saga}_${key}`, saga, key, { ...usual, ...def });

// ---------------------------------------------------------------- parts that only a story has

/** Somebody from an earlier chapter. The casting office never finds anybody for it: the story says who it is. */
export class FromBefore extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [14, 120], ...want }); }
  fits(): [Ref, number][] { return []; }
}
/** How it went before: the first of these that was answered, by a word for each. */
export class Before extends ReasonPart {
  constructor(saga: string, ways: Record<string, string | readonly string[]>, otherwise?: string) {
    const got = ({ w }: Ctx) => Object.entries(ways).find(([, what]) => [what].flat().some((x) => saidIn(sagaOf(w, saga), x)))?.[0] ?? otherwise;
    super(Object.fromEntries([...new Set([...Object.keys(ways), ...(otherwise ? [otherwise] : [])])].map((k) => [k, (c: Ctx) => got(c) === k])));
  }
}

// ---------------------------------------------------------------- the story itself

export interface SagaDef {
  key: string;
  /** What it is called on the Threads page, and what it is about. */
  name: string; line: string;
  /** What an answer is worth in a month to a capo, in the money of 1945. What a man gets goes with his place, like anything else. */
  pays?: Record<string, number>;
  /** The answers after which it pays nothing more. */
  stops?: readonly string[];
  /** The fewest months between one chapter and the next. */
  rests: number;
  needs?: (c: Ctx) => boolean;
  chapters: readonly Chapter[];
}
/** No more than this many months are ever owing: a man who hears nothing for years is being robbed. */
const OWING = 18;

export class Saga extends SubDirector {
  readonly claim = 5;
  constructor(readonly def: SagaDef) { super(); }
  get name() { return this.def.name; }
  scenes(): Scene[] { return [...this.def.chapters]; }
  state(w: World) { return sagaOf(w, this.def.key); }
  /** What it brings in now. */
  monthly(w: World): number {
    const st = this.state(w), n = !st || st.over || this.def.stops?.some((x) => saidIn(st, x)) ? 0 : Object.entries(this.def.pays ?? {}).reduce((sum, [what, x]) => sum + (saidIn(st, what) ? x : 0), 0);
    return n > 0 ? asked(w, w.people[w.player.charId], n) : 0;
  }
  owing(w: World): number { const st = this.state(w); return st ? Math.round((this.monthly(w) * Math.min(OWING, (w.day - st.paidAt) / MONTH)) / 5) * 5 : 0; }

  ready(c: Ctx) {
    const { w } = c, p = w.people[w.player.charId], st = this.state(w);
    // one chapter at a time: nothing is offered while another is on the desk, or is being held for a quiet morning
    const told = [...w.pending, ...(w.director?.held ?? [])].some((d) => this.def.chapters.some((ch) => ch.id === d.kind));
    return !told && age(w, p) >= 16 && !isJailed(w, p) && !st?.over && (this.def.needs?.(c) ?? true);
  }
  pitches(c: Ctx): Pitch[] {
    const { w } = c, year = yearOf(w.day), st = this.state(w), did = (x: string) => saidIn(st, x), rested = !st || w.day - st.last >= this.def.rests * MONTH;
    return this.def.chapters.flatMap((ch) => {
      const { from, to, after = [], not = [], who = [], pull = 1, when, dated } = ch.own;
      if (year < from || year > to || did(ch.key) || !after.every(did) || not.some(did) || !(rested || dated) || (when && !when(c))) return [];
      const given: Cast = {};
      for (const k of who) if (st?.cast[k] !== undefined && ch.parts[k].holds(c, st.cast[k], given)) given[k] = st.cast[k]; else if (!ch.parts[k].optional) return [];
      return [{ scene: ch, given, weight: pull, matters: 0.9 }];
    });
  }
  /** For the Threads page. One that was turned down at the door was never his, and one that is over is talked about for a few years. */
  view(w: World) {
    const st = this.state(w); if (!st || (st.over && (st.said.length < 2 || w.day - st.last > 3 * YEAR))) return undefined;
    const people = Object.values(st.cast).map((id) => w.people[Number(id)]).filter((p) => isAlive(p) && !isInside(w, p));
    return { key: this.def.key, name: this.def.name, line: this.def.line, since: fmtMonth(st.since), over: !!st.over, monthly: this.monthly(w), owing: this.owing(w), paid: st.paid, people, told: st.told.map((t) => ({ when: fmtMonth(t.day), text: t.line })) };
  }
}
/** What it has brought in since the last chapter, and in all. The chapter pays it. */
export const madeBy = (saga: () => Saga) => new SumPart(({ w }) => saga().owing(w));
export const paidBy = (saga: () => Saga) => new SumPart(({ w }) => (saga().state(w)?.paid ?? 0) + saga().owing(w));
/** How many years it has been going. */
export const yearsOf = (s: Stage, key: string) => { const st = sagaOf(s.w, key); return st ? Math.max(1, Math.round((s.w.day - st.since) / YEAR)) : 1; };
