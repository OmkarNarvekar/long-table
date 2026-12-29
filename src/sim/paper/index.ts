// The Morning Paper, down the right of the screen: what has happened that the player has not been told, and what goes on without
// him. Its rules, in the order they matter:
//   1. Nobody is told twice. What he read in the reply to a button or in a letter is marked as it is written (`writing` in
//      world.ts). It is in the record, and under "What you did" at the foot of the page, and it isn't news.
//   2. Whatever runs by itself gets one line however much it does, and keeps its own log. That is a `Routine`.
//   3. Each part of the page has its own room, so a busy month in one can't push another off it. What doesn't fit is counted.
//   4. An item is one line, with the story under it for whoever opens it. Bigger news stays longer.
// Nothing in here knows a mechanic by name. A routine is hired and a new kind of news is described from outside: "The Morning
// Paper" in docs/HANDOFF.md.
import { dateOf, MONTHS } from '../calendar';
import { members } from '../outfits';
import { inmates } from '../prison';
import { nm, numberWord } from '../text';
import { tieOf } from '../ties';
import type { ChronicleEntry, Person, World } from '../types';
import { entryVisible } from '../view';
import type { PaperItem, PaperMore, PaperRow, PaperView } from '../viewtypes';
import { tagFor, worthATag, type NamedRef } from '../who';
import { closeKin, ensureIndex, hatredOf, houseMembers } from '../world';
import { KINDS, type Kind } from './kinds';

/** Something that runs by itself from day to day, and would otherwise write a clipping every time it did anything. */
export interface Routine {
  key: string;
  label: string;
  /** What it is, for the helper on its name. */
  tip: string;
  /** What it has been up to lately, in a sentence or two that seldom change. Nothing while it isn't running. */
  line(w: World): string | undefined;
  /** It has stopped the clock and handed the day back, and this is why. */
  stop?(w: World): string | undefined;
  /** Its own log, newest first, for whoever unfolds it. */
  log?(w: World): PaperRow[];
  /** The page where it is set, and what the link says. */
  page?: { key: string; label: string };
  /** The kinds of clipping that are its doing, and so are its line here and nobody else's news. */
  owns?: string[];
}

/** A part of the page. Each clipping goes to the first one that will take it. `near` is how near it is to the player, 0 to 5. */
interface Part {
  key: string;
  title: string;
  tip: string;
  /** Lines it has room for. */
  room: number;
  /** The least weight that gets a line here. Anything under it is only counted. */
  least: number;
  takes: (near: number) => boolean;
  /** What it says when it has nothing. */
  none?: string;
}
const PARTS: Part[] = [
  { key: 'home', title: 'Close to home', room: 4, least: 1, takes: (near) => near >= 2, none: 'Nothing new.',
    tip: 'News of your own people: your family, your friends and rivals, the men you work with, and anybody locked up with you. Press a line to read the story. Whatever a button or a letter has told you already is not repeated here.' },
  { key: 'town', title: 'About town', room: 3, least: 2, takes: () => true,
    tip: 'The biggest of what the rest of the city is talking about. What there was no room for is counted underneath.' },
];

/** Days an item can stay, by its weight: a word at a table for three weeks, the death of a boss for four months. */
const LIFE = [0, 21, 31, 45, 75, 120];
const REACH = LIFE[LIFE.length - 1];
/** What is counted as "this month". */
const MONTH = 31;
const ROUTINES: Routine[] = [];

export const paper = {
  hire: (...rs: Routine[]) => { for (const r of rs) if (!ROUTINES.some((x) => x.key === r.key)) ROUTINES.push(r); },
  knows: (kinds: Record<string, Kind>) => { Object.assign(KINDS, kinds); },
};

// ---------------------------------------------------------------- one item

const short = (w: World, day: number) => { const t = dateOf(day), m = MONTHS[t.m].slice(0, 3), d = t.d, y = t.y; return y === dateOf(w.day).y ? `${m} ${d}` : `${m} ${y}`; };
const ABBR = /(?:^|\s)(?:St|Mr|Mrs|Dr|Fr|No|Jr|Sr|Lt|Capt|Sgt|Det|Gen|Ave|[A-Z])\.$/;
/** The first sentence of a piece of writing, or the first two when the first says next to nothing ("Election night."). */
export function opening(text: string, most = 96): string {
  let end = 0;
  for (const m of text.matchAll(/[.!?]["”’']?(?=\s|$)/g)) {
    const at = m.index! + m[0].length, soFar = text.slice(0, at);
    if (ABBR.test(soFar)) continue;
    if (end && at > most) break;
    end = at;
    if (at >= 36) break;
  }
  const s = end ? text.slice(0, end) : text;
  if (s.length <= most) return s.replace(/\.$/, '');
  // too long for a line: leave off where somebody telling it would draw breath, or failing that between two words
  const cut = s.slice(0, most), breath = [...cut.matchAll(/,(?= )| (?=(?:and|but|with|for|over|while|who|because|after|before) )/g)].map((m) => m.index!).filter((i) => i > most * 0.42);
  return `${cut.slice(0, breath.pop() ?? cut.lastIndexOf(' ')).replace(/[\s,;:]+$/, '')}…`;
}
/** What it says on the page. A headline is used as it was written, unless it names nobody and the news is somebody in particular. */
export function lineOf(w: World, e: Pick<ChronicleEntry, 'kind' | 'head' | 'text' | 'people'>): string {
  const p = w.people[e.people[0]], line = KINDS[e.kind]?.line;
  if (line && p && !e.head?.includes(p.last)) return line(`${p.first} ${p.last}`);
  return e.head ? e.head.replace(/\.$/, '') : opening(e.text);
}

/** Everybody the story names, so that a name in it is the way to his page. Nobody who is in it and not named: the paper doesn't know. */
function namedIn(w: World, pl: Person, e: ChronicleEntry): NamedRef[] {
  const out: NamedRef[] = [];
  for (const id of new Set(e.people.slice(0, 8))) {
    const p = w.people[id], full = p && nm(p);
    if (!p || p.id === pl.id || !e.text.includes(full)) continue;
    const tag = tagFor(w, pl, p);
    out.push({ id, name: full, tag: worthATag(tag) ? tag : '', match: [full] });
  }
  return out;
}
function item(w: World, pl: Person, e: ChronicleEntry, tag?: string): PaperItem {
  const old = w.day - e.day, line = lineOf(w, e);
  return { id: e.id, line, headed: !e.text.startsWith(line.replace(/…$/, '')), text: e.text, when: short(w, e.day), age: old <= 7 ? 0 : old <= MONTH ? 1 : 2, tag, who: namedIn(w, pl, e) };
}

// ---------------------------------------------------------------- how near it is to him

/** Everybody who matters to the player, and how much: his blood 4, his friends, rivals and crew 3, the men on his tier 2. */
function circleOf(w: World, pl: Person, house: Set<number>): Map<number, number> {
  const m = new Map<number, number>();
  const put = (id: number | undefined, n: number) => { if (id !== undefined && id !== pl.id && (m.get(id) ?? 0) < n) m.set(id, n); };
  for (const id of house) put(id, 4);
  for (const p of closeKin(w, pl)) put(p.id, 4);
  for (const id of [...(pl.friends ?? []), ...(pl.rivals ?? []), pl.capo, pl.sponsor, pl.mentor, pl.vendetta?.target]) put(id, 3);
  for (const t of w.threads ?? []) if (t.done === undefined && (t.a === pl.id || t.b === pl.id || t.c === pl.id)) for (const id of [t.a, t.b, t.c]) put(id, 3);
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (o) for (const p of members(w, o)) put(p.id, p.capo === pl.id || p.sponsor === pl.id || p.id === o.boss ? 3 : 2);
  if (pl.inside) for (const p of inmates(w, pl.inside.prison)) put(p.id, 2);
  for (const [id, r] of ensureIndex(w).rm.get(pl.id) ?? []) if (r.f.affection + r.f.trust >= 80 || (r.mems.length && hatredOf(r) >= 30)) put(id, 3);
  return m;
}
/** How near a clipping is, and the person who makes it so. Only who is named in it counts: that a man of his had a hand in something
 *  the paper has not worked out is not for the paper to give away. */
function nearness(w: World, pl: Person, circle: Map<number, number>, e: ChronicleEntry): { near: number; by?: Person } {
  let near = e.people.includes(pl.id) ? 5 : !e.public && e.houses.includes(pl.houseId) ? 3 : e.outfit !== undefined && e.outfit === pl.outfitId ? 2 : 0;
  let by: Person | undefined, most = 0;
  for (const id of e.people) {
    const n = circle.get(id) ?? 0;
    if (n > most && e.text.includes(nm(w.people[id]))) { most = n; by = w.people[id]; }
  }
  near = Math.max(near, most);
  // a war or a quarrel between names has nobody in it: it is his when it is about his outfit, or his house
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (near < 3 && o && e.text.includes(o.name)) near = e.people.length ? 2 : 3;
  if (near < 3 && !e.people.length && e.houses.includes(pl.houseId)) near = 3;
  return { near, by };
}
/** Who he is to the player, when that is worth a word on the line. */
function tagOf(w: World, pl: Person, p: Person | undefined): string | undefined {
  if (!p) return undefined;
  const tie = tieOf(w, pl.id, p.id), tag = tagFor(w, pl, p);
  return tie && !/^your /.test(tag) ? `your ${tie}` : worthATag(tag) ? tag : undefined;
}

// ---------------------------------------------------------------- the page

interface Story { e: ChronicleEntry; score: number; near: number; by?: Person; more: ChronicleEntry[] }
/** His own doing, or his own meddling in the Back Room: he knows. */
const his = (e: ChronicleEntry) => !!(e.told || e.cheat);
/** Things about one person this many days apart are one story: the killing, the notice and the funeral. */
const ONE_STORY = 60;

/** Everybody who was ever of his house. In a long game that is a search through a hundred years of people, so it is made once for a page. */
const houseOf = (w: World, pl: Person) => new Set(houseMembers(w, pl.houseId, false).map((p) => p.id));

function layOut(w: World, pl: Person, house: Set<number>): { parts: Map<string, Story[]>; did: ChronicleEntry[] } {
  const circle = circleOf(w, pl, house);
  const routine = new Set(ROUTINES.flatMap((r) => r.owns ?? []));
  const stories: Story[] = [], about = new Map<number, Story>(), did: ChronicleEntry[] = [];
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i], old = w.day - e.day;
    if (old > REACH) break;
    if (routine.has(e.kind) || !entryVisible(w, e, house)) continue;
    if (his(e)) { if (old <= MONTH) did.push(e); continue; }
    const life = LIFE[e.weight] ?? REACH;
    if (old > life) continue;
    const { near, by } = nearness(w, pl, circle, e), score = e.weight + near * 0.6 - (2 * old) / life;
    const who = e.people[0] !== pl.id ? e.people[0] : undefined, was = who !== undefined ? about.get(who) : undefined;
    if (was && was.e.day - e.day <= ONE_STORY) {
      // the biggest of it is the line, and the rest goes underneath
      if (e.weight > was.e.weight) { was.more.push(was.e); was.e = e; } else was.more.push(e);
      if (near > was.near) { was.near = near; was.by = by; }
      was.score = Math.max(was.score, score);
      continue;
    }
    const x: Story = { e, near, by, score, more: [] };
    stories.push(x);
    if (who !== undefined) about.set(who, x);
  }
  const parts = new Map<string, Story[]>(PARTS.map((p) => [p.key, []]));
  for (const x of stories.sort((a, b) => b.score - a.score || b.e.id - a.e.id)) parts.get(PARTS.find((p) => p.takes(x.near))!.key)!.push(x);
  return { parts, did };
}
const toItem = (w: World, pl: Person, x: Story): PaperItem => ({ ...item(w, pl, x.e, tagOf(w, pl, x.by)), more: x.more.length ? x.more.sort((a, b) => b.id - a.id).map((e) => item(w, pl, e)) : undefined });
const newest = (a: Story, b: Story) => b.e.day - a.e.day || b.e.id - a.e.id;

/** "Two weddings, a funeral and four other items". */
export function tally(kinds: string[]): string {
  const n = new Map<string, number>();
  for (const k of kinds) { const name = KINDS[k]?.many ?? ''; n.set(name, (n.get(name) ?? 0) + 1); }
  const known = [...n].filter(([name]) => name).sort((a, b) => b[1] - a[1]), shown = known.slice(0, 3);
  const rest = kinds.length - shown.reduce((s, [, c]) => s + c, 0), one = new Map(Object.values(KINDS).map((k) => [k.many, k.one]));
  const bits = shown.map(([many, c]) => (c === 1 ? one.get(many)! : `${numberWord(c)} ${many}`));
  if (rest) bits.push(`${numberWord(rest)} ${bits.length ? 'other ' : ''}${rest === 1 ? 'item' : 'items'}`);
  return bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0] ?? '';
}

/** The story at the head of the page, if there is one worth it: the front page of the city, or something serious close to home. */
function leadOf(parts: Map<string, Story[]>, w: World): Story | undefined {
  let best: Story | undefined;
  for (const list of parts.values()) for (const x of list) if (w.day - x.e.day <= 45 && (x.e.weight >= 4 || (x.e.weight >= 3 && x.near >= 3)) && (!best || x.score > best.score)) best = x;
  return best;
}
/** Whoever the story opens with, if it names him. */
const leading = (w: World, e: ChronicleEntry): Person | undefined => { const p = w.people[e.people[0]]; return p && e.text.includes(nm(p)) ? p : undefined; };
/** What each part has room for, and what it hasn't. */
function split(w: World, parts: Map<string, Story[]>, lead: Story | undefined, key: string): { top: Story[]; rest: Story[] } {
  const p = PARTS.find((x) => x.key === key)!, list = parts.get(key)!.filter((x) => x !== lead), top = list.filter((x) => x.e.weight >= p.least).slice(0, p.room);
  return { top: top.sort(newest), rest: list.filter((x) => !top.includes(x) && w.day - x.e.day <= MONTH).sort(newest) };
}

export function paperView(w: World): PaperView | undefined {
  const pl = w.people[w.player.charId];
  if (!pl) return undefined;
  const house = houseOf(w, pl), { parts, did } = layOut(w, pl, house), lead = leadOf(parts, w);
  // two that are set on the same page need one way to it between them
  const ways = new Set<string>(), way = (r: Routine) => { if (!r.page || ways.has(r.page.key)) return undefined; ways.add(r.page.key); return r.page; };
  const runs = ROUTINES.flatMap((r) => { const line = r.line(w); return line ? [{ key: r.key, label: r.label, tip: r.tip, line, page: way(r), log: !!r.log }] : []; });
  const halted = ROUTINES.map((r) => ({ r, text: r.stop?.(w) })).find((x) => x.text);
  return {
    lead: lead && { ...toItem(w, pl, lead), tag: tagOf(w, pl, lead.by ?? leading(w, lead.e)) },
    parts: PARTS.map((p) => {
      const { top, rest } = split(w, parts, lead, p.key);
      return { key: p.key, title: p.title, tip: p.tip, items: top.map((x) => toItem(w, pl, x)), also: rest.length ? tally(rest.map((x) => x.e.kind)) : undefined, none: top.length || (lead && p.takes(lead.near) && PARTS.find((q) => q.takes(lead.near)) === p) ? undefined : p.none };
    }),
    runs,
    stop: halted && { text: halted.text!, page: runs.some((x) => x.key === halted.r.key) ? halted.r.page : undefined },
    did: did.length,
    fresh: [...parts.values()].flat().filter((x) => x.near >= 2 && w.day - x.e.day <= MONTH).reduce((n, x) => Math.max(n, x.e.id), -1),
    sound: lastSound(w, pl, house),
  };
}
/** The last thing to happen in his own house that makes a noise. */
function lastSound(w: World, pl: Person, house: Set<number>): PaperView['sound'] {
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i], s = KINDS[e.kind]?.sound;
    if (w.day - e.day > MONTH) return undefined;
    if (s && entryVisible(w, e, house) && (e.houses.includes(pl.houseId) || e.people.some((id) => house.has(id)))) return { id: e.id, play: s };
  }
  return undefined;
}

/** What is folded away, fetched when it is unfolded: the rest of a part, what the player did, or a routine's log. */
export function paperMore(w: World, key: string): PaperMore {
  const pl = w.people[w.player.charId], r = ROUTINES.find((x) => key === `run:${x.key}`);
  if (r) return { rows: r.log?.(w) ?? [] };
  if (!pl) return {};
  const { parts, did } = layOut(w, pl, houseOf(w, pl));
  if (key === 'did') return { items: did.slice(0, 12).map((e) => item(w, pl, e)) };
  if (!parts.has(key)) return {};
  return { items: split(w, parts, leadOf(parts, w), key).rest.slice(0, 14).map((x) => toItem(w, pl, x)) };
}

/** The player has just put down a letter. Whatever was written up lately in the same words is old news to him. */
export function readAlready(w: World, letter: string) {
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > 45) return;
    if (!e.told && e.weight <= 2 && letter.includes(e.text.slice(0, 50))) e.told = true;
  }
}
