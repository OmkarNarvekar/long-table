// What an agreement is made of. A `Paper` is a kind of agreement: its heads, the lines that could go under each, and what the city may do to
// it afterwards. To add one, write a file in data/papers and add it to the list. No rule asks which paper it has.
import { He, he, him, his, nm } from '../../text';
import { isAlive, type Person, type World } from '../kit';

export interface LineDef { key: string; t: string; /** How much it asks of the other side. What they wrote themselves asks nothing. */ asks: number }
export interface HeadDef { key: string; label: string; tip: string; lines: LineDef[] }
export interface TroubleDef {
  key: string; years?: readonly [number, number];
  /** What the client says beforehand, if he's asked. What can be seen by somebody who goes and looks. */
  frets: string; look: string;
  /** The head that the other side won't let go of, if they know about it, and what they say. */
  digs: string; dig: string;
  /** What has happened, and what the other side says that the paper says. */
  comes: string; claim: string;
  /** By line (`head.line`): what it did when it was read out. The ones that hold, and the ones that are read out against him. */
  holds: Record<string, string>; bites?: Record<string, string>;
  lost: string;
}
export interface Want { roles?: readonly string[]; age: readonly [number, number] }
export interface PaperDef {
  key: string; label: string; what: string; years?: readonly [number, number]; art: string;
  client: Want; other: Want; /** The other side is one of the client's own children. */ heir?: boolean; /** It's for a family, and the Bar wouldn't like it. */ crooked?: boolean;
  /** It isn't read until the client is dead. */ death?: boolean;
  stake: number; fee: number; long: number; weight?: number; place: string;
  words?: Record<string, readonly string[]>; asks: readonly string[]; heads: HeadDef[]; troubles: TroubleDef[];
  /** What became of it, if nobody ever had to read it. */ quiet: string;
}
type Line = readonly [string, string, number];
/** The first line is what the other side has written already. */
export const head = (key: string, label: string, tip: string, ...lines: Line[]): HeadDef => ({ key, label, tip, lines: lines.map(([k, t, asks]) => ({ key: k, t, asks })) });

export class Paper {
  constructor(readonly def: PaperDef) {
    for (const t of def.troubles) for (const k of [...Object.keys(t.holds), ...Object.keys(t.bites ?? {})]) if (!this.has(k)) throw new Error(`${def.key}.${t.key}: there's no line ${k}`);
    for (const t of def.troubles) if (!def.heads.some((h) => h.key === t.digs)) throw new Error(`${def.key}.${t.key}: there's no head ${t.digs}`);
  }
  get key() { return this.def.key; }
  open(year: number) { return !this.def.years || (year >= this.def.years[0] && year <= this.def.years[1]); }
  head(k: string): HeadDef { return this.def.heads.find((h) => h.key === k)!; }
  line(h: string, l: string): LineDef { return this.head(h).lines.find((x) => x.key === l)!; }
  has(ref: string) { const [h, l] = ref.split('.'); return !!this.def.heads.find((x) => x.key === h)?.lines.some((x) => x.key === l); }
  /** What the other side has brought with them. */
  draft(): Record<string, string> { return Object.fromEntries(this.def.heads.map((h) => [h.key, h.lines[0].key])); }
  trouble(k: string): TroubleDef { return this.def.troubles.find((t) => t.key === k)!; }
  troubles(year: number) { return this.def.troubles.filter((t) => !t.years || (year >= t.years[0] && year <= t.years[1])); }
  hard(lines: Record<string, string>) { return this.def.heads.reduce((n, h) => n + this.line(h.key, lines[h.key]).asks, 0); }
  /** Which of these lines would hold, if this happened, and which would be read out against him. */
  holds(t: TroubleDef, lines: Record<string, string>) { return this.def.heads.map((h) => `${h.key}.${lines[h.key]}`).filter((k) => t.holds[k]); }
  bites(t: TroubleDef, lines: Record<string, string>) { return this.def.heads.map((h) => `${h.key}.${lines[h.key]}`).filter((k) => t.bites?.[k]); }
}

export interface Cast { c: number; o: number; f: number; x?: number }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const form = (p: Person, f: string) => (f === 'last' ? p.last : f === 'full' ? nm(p) : f === 'He' ? He(p) : f === 'he' ? he(p) : f === 'him' ? him(p) : f === 'his' ? his(p) : f === 'His' ? cap(his(p)) : p.first);
/** `{c}` is the client, `{o}` the other side, `{f}` whoever speaks for them. `{c.he}`, `{o.last}`, `{f.full}`. Anything else is one of the paper's own words. */
export function fill(w: World, so: Cast, t: string, words: Record<string, string> = {}): string {
  return t.replace(/\{([a-z]+)(?:\.([A-Za-z]+))?\}/g, (all, k: string, f: string | undefined) => { const id = k === 'c' ? so.c : k === 'o' ? so.o : k === 'f' ? so.f : k === 'x' ? so.x : undefined, p = id === undefined ? undefined : w.people[id]; return p ? form(p, f ?? 'first') : words[k] ?? all; });
}
export const about = (w: World, p: Person | undefined): p is Person => !!p && isAlive(p) && p.id !== w.player.charId;
