// The Morning Paper, down the right of the screen: what has happened that the player has not been told, and what goes on without
// him. Its rules, in the order they matter:
//   1. Nobody is told twice. What he read in the reply to a button or in a letter is marked as it is written (`writing` in
//      world.ts). It is in the record, and under "What you did" at the foot of the page, and it isn't news.
//   2. Whatever runs by itself gets one line however much it does, and keeps its own log. That is a `Routine`.
//   3. Each part of the page has its own room, so a busy month in one can't push another off it. What doesn't fit is counted.
//   4. An item is one line, with the story under it for whoever opens it. Bigger news stays longer.
//   5. The same thing again is the same line: the funeral goes under the killing, and the third beating under the second.
// Nothing in here knows a mechanic by name. A routine is hired and a new kind of news is described from outside: "The Morning
// Paper" in docs/HANDOFF.md.
import { dateOf, MONTHS } from '../calendar';
import { members } from '../outfits';
import { inmates } from '../prison';
import { nm, numberWord } from '../text';
import { tieOf } from '../ties';
import type { ChronicleEntry, Decision, Outfit, Person, World } from '../types';
import { entryVisible } from '../view';
import type { PaperItem, PaperMore, PaperPage, PaperRow, PaperView } from '../viewtypes';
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
  /** Words in that line with a helper of their own: the word, and its name in the glossary. */
  terms?: Record<string, string>;
  /** It has stopped the clock and handed the day back, and this is why. */
  stop?(w: World): string | undefined;
  /** The player has read why, and has started the clock again. */
  goOn?(w: World): void;
  /** Its own log, newest first, for whoever unfolds it. The top of it is shown. */
  log?(w: World): PaperRow[];
  /** What the way into the log says, when "Day by day" isn't what it is. */
  logged?: string;
  /** Where it is set. */
  page?: PaperPage;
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

// ---------------------------------------------------------------- for a routine's line and its log

/** What has been written up of one kind in so many days, newest first. */
export function clippings(w: World, kind: string, days: number): ChronicleEntry[] {
  const out: ChronicleEntry[] = [];
  for (let i = w.chronicle.length - 1; i >= 0 && w.day - w.chronicle[i].day <= days; i--) if (w.chronicle[i].kind === kind) out.push(w.chronicle[i]);
  return out;
}
/** A line of a log, with its day in front of it. */
export const dated = (day: number, text: string): PaperRow => { const t = dateOf(day); return { head: `${MONTHS[t.m].slice(0, 3)} ${t.d}`, text }; };

// ---------------------------------------------------------------- one item

const short = (w: World, day: number) => { const t = dateOf(day), m = MONTHS[t.m].slice(0, 3), d = t.d, y = t.y; return y === dateOf(w.day).y ? `${m} ${d}` : `${m} ${y}`; };
const ABBR = /(?:^|\s)(?:St|Mr|Mrs|Dr|Fr|No|Jr|Sr|Lt|Capt|Sgt|Det|Gen|Ave|[A-Z])\.$/;
/** Where each sentence of a piece of writing ends. */
export const stops = (text: string): number[] => [...text.matchAll(/[.!?]["”’']?(?=\s|$)/g)].map((m) => m.index! + m[0].length).filter((at) => !ABBR.test(text.slice(0, at)));
/** A piece cut out of the middle of what somebody says is still in quotation marks at both ends. */
const closed = (s: string): string => (s.split('“').length > s.split('”').length ? `${s}”` : s.split('"').length % 2 ? s : `${s}"`);
/** What a line has that the story it is the start of may not: the dots where it was cut, and the mark that ends a speech. */
const start = (line: string) => line.replace(/…?[”"]?$/, '');
/** The first sentence of a piece of writing, or the first two when the first says next to nothing ("Election night."). */
export function opening(text: string, most = 96): string {
  let end = 0;
  for (const at of stops(text)) {
    if (end && at > most) break;
    end = at;
    if (at >= 36) break;
  }
  const s = end ? text.slice(0, end) : text;
  if (s.length <= most) return closed(s.replace(/\.$/, ''));
  // too long for a line: leave off where somebody telling it would draw breath, or failing that between two words
  const cut = s.slice(0, most), breath = [...cut.matchAll(/,(?= )| (?=(?:and|but|with|for|over|while|who|because|after|before) )/g)].map((m) => m.index!).filter((i) => i > most * 0.42);
  return closed(`${cut.slice(0, breath.pop() ?? cut.lastIndexOf(' ')).replace(/[\s,;:]+$/, '')}…`);
}
/** What it says on the page. A headline is used as it was written, unless it names nobody and the news is somebody in particular. */
export function lineOf(w: World, e: Pick<ChronicleEntry, 'kind' | 'head' | 'text' | 'people'>): string {
  const p = w.people[e.people[0]], line = KINDS[e.kind]?.line;
  if (line && p && !e.head?.includes(p.last)) return line(`${p.first} ${p.last}`);
  return e.head ? e.head.replace(/\.$/, '') : opening(e.text);
}

/** Whether a line says who somebody is, so that a word after it would be taken to be about him. A surname alone may be his outfit's or
 *  belong to his brother, who is in the line with his whole name; and a first name counts when nobody else's surname comes after it. */
function saysWho(w: World, e: ChronicleEntry, line: string, p: Person): boolean {
  if (line.includes(`${p.first} ${p.last}`) || line.includes(nm(p))) return true;
  /** What comes straight after a name in the line, if it is there. */
  const after = (name: string) => { const at = line.indexOf(name); return at < 0 ? undefined : line.slice(at + name.length); };
  const given = after(p.first), family = after(p.last);
  if (given !== undefined && !/^(\p{L}| \p{Lu})/u.test(given)) return true;
  const another = e.people.some((id) => { const q = w.people[id]; return q && id !== p.id && q.last === p.last && line.includes(`${q.first} ${q.last}`); });
  return e.people[0] === p.id && family !== undefined && !/^\p{L}/u.test(family) && !another && !Object.values(w.outfits).some((o) => o.name.includes(p.last) && line.includes(o.name));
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
  return { id: e.id, line, headed: !e.text.startsWith(start(line)), text: e.text, when: short(w, e.day), age: old <= 7 ? 0 : old <= MONTH ? 1 : 2, tag, who: namedIn(w, pl, e) };
}

// ---------------------------------------------------------------- how near it is to him

/** How much somebody matters to the player, 0 to 4, and what he is to him where his name and his rank don't say. */
interface Near { n: number; why?: string }
const outfitOf = (w: World, pl: Person): Outfit | undefined => (pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined);
/** In his own outfit: his crew, whoever has the chair, and to a boss the men who sit nearest it. */
const inHis = (o: Outfit, pl: Person, p: Person): Near => ({ n: p.capo === pl.id || p.sponsor === pl.id || p.id === o.boss || (o.boss === pl.id && p.rank !== 'soldier' && p.rank !== 'associate') ? 3 : 2 });
/** Everybody who matters to him: his blood 4, his friends, his rivals and his crew 3, the men on his tier 2. */
function circleOf(w: World, pl: Person, house: Set<number>): Map<number, Near> {
  const m = new Map<number, Near>();
  const put = (id: number | undefined, n: number, why?: string) => { if (id !== undefined && id !== pl.id && (m.get(id)?.n ?? 0) < n) m.set(id, { n, why }); };
  for (const id of house) put(id, 4);
  for (const p of closeKin(w, pl)) put(p.id, 4);
  for (const id of [...(pl.friends ?? []), ...(pl.rivals ?? []), pl.capo, pl.sponsor, pl.mentor, pl.vendetta?.target]) put(id, 3);
  for (const t of w.threads ?? []) if (t.done === undefined && (t.a === pl.id || t.b === pl.id || t.c === pl.id)) for (const id of [t.a, t.b, t.c]) put(id, 3);
  const o = outfitOf(w, pl);
  if (o) for (const p of members(w, o)) put(p.id, inHis(o, pl, p).n);
  if (pl.inside) for (const p of inmates(w, pl.inside.prison)) put(p.id, 2, 'inside with you');
  for (const [id, r] of ensureIndex(w).rm.get(pl.id) ?? []) {
    if (r.f.affection + r.f.trust >= 80) put(id, 3, 'close to you');
    else if (r.mems.length && hatredOf(r) >= 30) put(id, 3, 'no friend of yours');
  }
  return m;
}
/** It is only talked about in his own house. */
const within = (pl: Person, e: ChronicleEntry) => !e.public && e.houses.includes(pl.houseId);
/** How near a clipping is, and the person who makes it so: of two as near, the one in the line. Only who is named in it counts: that a man
 *  of his had a hand in something the paper has not worked out is not for the paper to give away. */
function nearness(w: World, pl: Person, circle: Map<number, Near>, e: ChronicleEntry, line: string): { near: number; by?: Person; why?: string } {
  const o = outfitOf(w, pl), own = within(pl, e);
  // (what is only talked about in his own house is told in first names)
  const named = (p: Person) => e.text.includes(nm(p)) || (own && e.text.includes(p.first));
  let near = e.people.includes(pl.id) ? 5 : own ? 3 : o && e.outfit === o.id ? 2 : 0;
  let by: Person | undefined, most: Near = { n: 0 };
  for (const id of e.people) {
    const p = w.people[id];
    if (!p || id === pl.id) continue;
    // a dead man is in nobody's outfit any more, and he was still one of his
    const c = circle.get(id) ?? (o && p.outfitId === o.id ? inHis(o, pl, p) : undefined);
    if (c && named(p) && (c.n > most.n || (c.n === most.n && by && saysWho(w, e, line, p) && !saysWho(w, e, line, by)))) { most = c; by = p; }
  }
  near = Math.max(near, most.n);
  // a war or a quarrel between names has nobody in it: it is his when it is about his outfit, or his house
  if (near < 3 && o && e.text.toLowerCase().includes(o.name.toLowerCase())) near = e.people.length ? 2 : 3;
  if (near < 3 && !e.people.length && e.houses.includes(pl.houseId)) near = 3;
  return { near, by, why: most.why };
}
/** Who he is to the player, in a few words on the line. Whoever makes it close to home always gets them, or he'd wonder why it is there. */
function tagOf(w: World, pl: Person, p: Person | undefined, why?: string, always = false): string | undefined {
  if (!p || p.id === pl.id) return undefined;
  const tie = tieOf(w, pl.id, p.id), tag = tagFor(w, pl, p), o = outfitOf(w, p);
  if (tie && !/^your /.test(tag)) return `your ${tie}`;
  return worthATag(tag) ? tag : !always ? undefined : !why ? tag : o && o.id !== pl.outfitId && !o.dissolved ? `with ${o.name}, ${why}` : why;
}

// ---------------------------------------------------------------- the page

interface Story { e: ChronicleEntry; line: string; score: number; near: number; by?: Person; why?: string; more: ChronicleEntry[] }
/** His own doing, or his own meddling in the Back Room: he knows. */
const his = (e: ChronicleEntry) => !!(e.told || e.cheat);
/** Things about the same person, or the same chair, this many days apart are one story: the killing, the notice and the funeral. */
const ONE_STORY = 60;
/** More than this many of a kind in one part are not news, unless it is his own family or the front page. */
const ALIKE = 2;

/** What a clipping is about. Two that share any of it are one story: a man killed, the feud over him, and who has his chair. */
const subjects = (pl: Person, e: ChronicleEntry, line: string): string[] => {
  const whose = (id: number | undefined) => (id !== undefined && id !== pl.id ? [`about ${id}`] : []);
  return [line, ...(KINDS[e.kind]?.chair && e.outfit !== undefined ? [`${e.kind} of ${e.outfit}`] : whose(e.people[0])), ...whose(e.about)];
};
/** The same news as a letter and as a clipping: the letter's title may come before it, so what opens one can be the second thing that the
 *  other says. Gives the names it is known by, and the names to look for. A few words are no proof. */
function wording(e: ChronicleEntry): { put: string[]; find: string[] } {
  const [a, b] = stops(e.text), said = [e.text.slice(0, a), e.text.slice(a, b).trim()].map((s) => (a && s.length >= 28 ? s : ''));
  return { put: said.map((s, i) => s && `${i} ${s}`), find: [said[0] && `0 ${said[0]}`, said[0] && `1 ${said[0]}`, said[1] && `0 ${said[1]}`] };
}
/** Put under the one that is on the page. The same words a second time are not worth unfolding. */
const under = (x: { e: ChronicleEntry; more: ChronicleEntry[] }, e: ChronicleEntry) => { if (![x.e, ...x.more].some((m) => m.text.includes(e.text))) x.more.push(e); };

/** Everybody who was ever of his house. In a long game that is a search through a hundred years of people, so it is made once for a page. */
const houseOf = (w: World, pl: Person) => new Set(houseMembers(w, pl.houseId, false).map((p) => p.id));

function layOut(w: World, pl: Person, house: Set<number>): { parts: Map<string, Story[]>; did: ChronicleEntry[] } {
  const circle = circleOf(w, pl, house);
  const routine = new Set(ROUTINES.flatMap((r) => r.owns ?? []));
  const stories: Story[] = [], known = new Map<string, Story>(), did: ChronicleEntry[] = [];
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i], old = w.day - e.day;
    if (old > REACH) break;
    if (routine.has(e.kind) || !entryVisible(w, e, house)) continue;
    // what a letter told him about the city is not his doing, only no longer news
    if (his(e)) { if (old <= MONTH && e.people.includes(pl.id)) did.push(e); continue; }
    const life = LIFE[e.weight] ?? REACH;
    if (old > life) continue;
    const line = lineOf(w, e), { near, by, why } = nearness(w, pl, circle, e, line), score = e.weight + near * 0.6 - (2 * old) / life;
    const about = subjects(pl, e, line), words = wording(e), was = [...about, ...words.find].map((k) => known.get(k)).find((x) => x && x.e.day - e.day <= ONE_STORY);
    if (was) {
      // the biggest of it is the line, and of two as big the newest. The rest goes underneath
      if (e.weight > was.e.weight) { const x = was.e; was.e = e; was.line = line; under(was, x); } else under(was, e);
      if (near > was.near) { was.near = near; was.by = by; was.why = why; }
      was.score = Math.max(was.score, score);
      continue;
    }
    const x: Story = { e, line, near, by, why, score, more: [] };
    stories.push(x);
    for (const k of [...about, ...words.put]) if (k) known.set(k, x);
  }
  const parts = new Map<string, Story[]>(PARTS.map((p) => [p.key, []]));
  for (const x of stories.sort((a, b) => b.score - a.score || b.e.id - a.e.id)) parts.get(partOf(x)!.key)!.push(x);
  return { parts, did };
}
const partOf = (x: Story) => PARTS.find((p) => p.takes(x.near));
const withMore = (w: World, pl: Person, it: PaperItem, more: ChronicleEntry[]): PaperItem => ({ ...it, more: more.length ? more.sort((a, b) => b.id - a.id).map((e) => item(w, pl, e)) : undefined });
/** There is one of him, and no need of his name. */
const ONLY_ONE = /^the |^your (late )?(father|mother|wife|husband|capo)$/;
/** Whoever the story opens with, if it names him. */
const leading = (w: World, e: ChronicleEntry): Person | undefined => { const p = w.people[e.people[0]]; return p && e.text.includes(nm(p)) ? p : undefined; };
function toItem(w: World, pl: Person, x: Story, lead = false): PaperItem {
  const named = (p: Person) => saysWho(w, x.e, x.line, p), first = lead || x.near >= 2 ? leading(w, x.e) : undefined;
  // what is only talked about in his own house needs nobody to bring it close to home
  const who = x.by && (named(x.by) || !within(pl, x.e)) ? x.by : first && named(first) ? first : undefined, tag = tagOf(w, pl, who, x.why, x.near >= 2);
  // the words are taken to be about whoever the line names. When the one who brings it close to home is only in the story, they say so
  const words = !tag || !who || named(who) ? tag : `${ONLY_ONE.test(tag) ? tag : `${nm(who)}, ${tag},`} is in the story`;
  return withMore(w, pl, { ...item(w, pl, x.e, words), ...(lead && brief(w, x)) }, x.more);
}
/** A story this long is shown whole at the head of the page. A longer one stops at the end of a sentence, after about so much of it. */
const WHOLE = 260, ENOUGH = 210;
/** What is shown under the headline before it is pressed: nothing that the headline has just said, and as far as whoever it names. */
function brief(w: World, x: Story): Pick<PaperItem, 'brief' | 'cut'> {
  const text = x.e.text.startsWith(x.line) ? x.e.text.slice(x.line.length).replace(/^[.\s]+/, '') : x.e.text;
  if (text.length <= WHOLE) return { brief: text };
  const ends = stops(text), about = x.e.people.map((id) => w.people[id]).filter((p) => p && x.line.includes(`${p.first} ${p.last}`)).map((p) => text.indexOf(nm(p)));
  const upTo = Math.min(Math.max(...about, 0), ENOUGH * 1.6), end = ends.find((at) => at > upTo) ?? text.length;
  const at = Math.max(end, ...ends.filter((n) => n <= ENOUGH));
  return { brief: text.slice(0, at), cut: at < text.length };
}
const newest = (a: Story, b: Story) => b.e.day - a.e.day || b.e.id - a.e.id;

/** What he did himself, newest first. The same thing again goes under the first of it, and so does a run of them in one evening: "You sat
 *  down with", six times over, at a wedding. */
function deeds(w: World, did: ChronicleEntry[]): { e: ChronicleEntry; more: ChronicleEntry[] }[] {
  const out: { e: ChronicleEntry; more: ChronicleEntry[] }[] = [], known = new Map<string, (typeof out)[number]>();
  for (const e of did) {
    const line = lineOf(w, e), keys = [line, `${e.day} ${line.split(' ', 4).join(' ')}`], was = keys.map((k) => known.get(k)).find(Boolean);
    if (was) { under(was, e); continue; }
    const x = { e, more: [] }; out.push(x); for (const k of keys) known.set(k, x);
  }
  return out;
}

/** "Two weddings, a funeral and four others". */
export function tally(kinds: string[]): string {
  const n = new Map<string, number>();
  for (const k of kinds) { const name = KINDS[k]?.many ?? ''; n.set(name, (n.get(name) ?? 0) + 1); }
  const known = [...n].filter(([name]) => name).sort((a, b) => b[1] - a[1]), shown = known.slice(0, n.size <= 3 && !n.has('') ? 3 : 2);
  const rest = kinds.length - shown.reduce((s, [, c]) => s + c, 0), one = new Map(Object.values(KINDS).map((k) => [k.many, k.one]));
  const bits = shown.map(([many, c]) => (c === 1 ? one.get(many)! : `${numberWord(c)} ${many}`));
  if (rest) bits.push(`${numberWord(rest)} ${bits.length ? (rest === 1 ? 'other' : 'others') : rest === 1 ? 'item' : 'items'}`);
  return bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0] ?? '';
}

/** Days a story can be at the head of the page: what is close to home, and what has happened to strangers. */
const AT_HEAD = [45, 21];
/** The story at the head of the page, if there is one worth it: something serious close to home, which comes before what happens to
 *  strangers, or else the front page of the city. */
function leadOf(parts: Map<string, Story[]>, w: World): Story | undefined {
  const pull = (x: Story) => x.score + (x.near >= 2 ? 1 : 0);
  let best: Story | undefined;
  for (const list of parts.values()) for (const x of list) if (w.day - x.e.day <= AT_HEAD[x.near >= 2 ? 0 : 1] && (x.e.weight >= 4 || (x.e.weight >= 3 && x.near >= 2)) && (!best || pull(x) > pull(best))) best = x;
  return best;
}
/** What each part has room for, and what it hasn't. The story at the head of the page has taken one line of its own part's room. */
function split(w: World, parts: Map<string, Story[]>, lead: Story | undefined, key: string): { top: Story[]; rest: Story[] } {
  const p = PARTS.find((x) => x.key === key)!, list = parts.get(key)!.filter((x) => x !== lead), top: Story[] = [], room = p.room - (lead && partOf(lead) === p ? 1 : 0);
  for (const x of list) {
    if (top.length === room) break;
    if (x.e.weight < p.least || (x.near < 4 && x.e.weight < 4 && top.filter((y) => y.e.kind === x.e.kind).length >= ALIKE)) continue;
    top.push(x);
  }
  return { top: top.sort(newest), rest: list.filter((x) => !top.includes(x) && w.day - x.e.day <= MONTH).sort(newest) };
}

/** Something that runs by itself has stopped the clock: which, and why. */
function halted(w: World): { r: Routine; text: string } | undefined {
  for (const r of ROUTINES) { const text = r.stop?.(w); if (text) return { r, text }; }
  return undefined;
}
export const stopped = (w: World): boolean => !!halted(w);
/** The player has started the clock again. */
export function carryOn(w: World) { for (const r of ROUTINES) r.goOn?.(w); }

export function paperView(w: World): PaperView | undefined {
  const pl = w.people[w.player.charId];
  if (!pl) return undefined;
  const house = houseOf(w, pl), { parts, did } = layOut(w, pl, house), lead = leadOf(parts, w), stop = halted(w);
  const runs = ROUTINES.flatMap((r) => { const line = r.line(w); return line ? [{ key: r.key, label: r.label, tip: r.tip, line, terms: r.terms, page: r.page, log: r.log && (r.logged ?? 'Day by day') }] : []; });
  return {
    lead: lead && toItem(w, pl, lead, true),
    parts: PARTS.map((p) => {
      // a part with nothing in it to read doesn't say what it left out
      const { top, rest } = split(w, parts, lead, p.key), some = top.length > 0 || (!!lead && partOf(lead) === p);
      return { key: p.key, title: p.title, tip: p.tip, items: top.map((x) => toItem(w, pl, x)), also: some && rest.length ? `Also ${tally(rest.map((x) => x.e.kind))}` : undefined, none: some ? undefined : p.none };
    }),
    runs,
    stop: stop && { text: stop.text, page: runs.some((x) => x.key === stop.r.key) ? stop.r.page : undefined },
    did: deeds(w, did).length,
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

/** How much of each is shown when it is unfolded. After that it is quicker to read in the Chronicle, or on the page where it is set. */
const UNFOLDED = 12, LOGGED = 8;
/** What is folded away, fetched when it is unfolded: the rest of a part, what the player did, or a routine's log. */
export function paperMore(w: World, key: string): PaperMore {
  const pl = w.people[w.player.charId], r = ROUTINES.find((x) => key === `run:${x.key}`);
  if (r) { const l = r.log?.(w) ?? []; return { rows: l.slice(0, LOGGED), left: Math.max(0, l.length - LOGGED) }; }
  if (!pl) return {};
  const { parts, did } = layOut(w, pl, houseOf(w, pl)), some = (l: PaperItem[], n: number): PaperMore => ({ items: l, left: Math.max(0, n - UNFOLDED) });
  if (key === 'did') { const l = deeds(w, did); return some(l.slice(0, UNFOLDED).map((x) => withMore(w, pl, item(w, pl, x.e), x.more)), l.length); }
  if (!parts.has(key)) return {};
  const { rest } = split(w, parts, leadOf(parts, w), key);
  return some(rest.slice(0, UNFOLDED).map((x) => toItem(w, pl, x)), rest.length);
}

const wordsOf = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}’']+/gu));
/** Whether what he has read says what a clipping opens with, in nearly the same words and whatever their order. A few words are no proof. */
function saysIt(read: Set<string>, e: ChronicleEntry): boolean {
  const l = [...wordsOf(opening(e.text, 400))];
  return l.length >= 8 && l.filter((x) => read.has(x)).length >= l.length * 0.9;
}
/** The player has just put down a letter, and what it told him is old news: whatever was written up lately in the same words, and what was
 *  written on the same day of the same business, between him and nobody but the people in the letter, or between those it was about: the
 *  couple whose wedding he was asked to. */
export function readAlready(w: World, letter: Pick<Decision, 'day' | 'text'> & Partial<Pick<Decision, 'ctx'>>, reply = '') {
  const me = w.people[w.player.charId], read = wordsOf(`${letter.text} ${reply}`), inIt = (id: number) => id === me?.id || (!!w.people[id] && letter.text.includes(nm(w.people[id])));
  /** It happened to him, or behind the door to somebody who was talking about him. Something the whole city talks about is news all the same. */
  const hisOwn = (e: ChronicleEntry) => !!me && (!e.public || e.weight <= 2) && (e.people.includes(me.id) || (!e.public && e.text.includes(nm(me))));
  const cast = new Set(Object.values(letter.ctx ?? {}).filter((v) => typeof v === 'number'));
  const theirs = (e: ChronicleEntry) => e.weight <= 2 && e.people.length >= 2 && e.people.every((id) => id === me?.id || cast.has(id));
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > 45) return;
    if (e.told) continue;
    const between = theirs(e) || (hisOwn(e) && e.people.some((id) => id !== me?.id) && e.people.every(inIt));
    if (letter.text.includes(e.text.slice(0, 50)) || saysIt(read, e) || (e.day === letter.day && between)) e.told = true;
  }
}
