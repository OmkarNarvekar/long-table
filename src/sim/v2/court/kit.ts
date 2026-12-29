// What a case in court is made of. Every piece is an object that says when it can be used, what it says and what it does; the case
// itself (case.ts) and the casting (deal.ts) only know these shapes, and never the name of a piece. To add a paper, a kind of witness,
// a reason to lie or a surprise, add one object to its table in data/. Nothing else needs to hear about it.
import { dateOf, dayOf, MONTHS } from '../../calendar';
import { ROLES } from '../../data/places';
import type { Mood } from '../../face';
import { nm } from '../../text';
import type { Person, World } from '../../types';
import { kinLabel } from '../../world';

/** A way out: what a witness can say when he is shown a paper, unless he was asked about it first. */
export type Door = 'day' | 'time' | 'who' | 'mind';
export const DOORS: Door[] = ['day', 'time', 'who', 'mind'];
export type Ask = Door | 'chat';
/** One of the five things that every witness swears to. */
export type Claim = 'place' | 'time' | 'see' | 'why' | 'rel';

/** What is so on the day: who everybody is, by id, and when and where it was. The words of every piece are filled in from this. */
export interface Facts {
  /** The witness, the accused, somebody the two of them know, the prosecutor and the judge. */
  w: number; c: number; x: number; da: number; judge?: number;
  /** Somebody who was really there, or who really did it. */
  b?: number;
  /** Somebody mixed up in the reason. Each reason has its own. */
  o?: number;
  /** The witness's nearest relative, if there is one: {k}, and {kin} for what they are to each other. */
  k?: number;
  day: number; T: number; dark: boolean; clock: string; at: string; street: string; work: string;
  /** What it is about, in a few words, and whether anything was taken. */
  crime: string; theft: boolean;
  /** `crime` is a charge with a name ("extortion"), and not a piece of work. */
  formal?: boolean;
  /** Is it the player's own neck? */
  own: boolean;
  /** How the prosecutor's private papers can be known (data/habits.ts). */
  habit: string;
}

const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const hm = (t: number) => { const q = ((t % 1440) + 1440) % 1440, h = Math.floor(q / 60), m = q % 60; return `${((h + 11) % 12) + 1}.${String(m).padStart(2, '0')}`; };
export const date = (d: number) => { const t = dateOf(d); return `${WD[t.wd]} ${t.d} ${MONTHS[t.m]}`; };
export const yearIn = (d: number) => dateOf(d).y;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const num = (n: number) => NUM[n] ?? String(n);

const PRO = { he: ['he', 'she'], him: ['him', 'her'], his: ['his', 'her'], himself: ['himself', 'herself'] } as const;
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Fills in the words of a piece. {w} {c} {x} {o} {b} {da} are names, {wf} and the like first names, {wl} last names; {he} {him} {his} are the
 *  witness and {c.he} {o.he} the others; {D+3} is a date and {T-40} a time; {You} and {your} are the accused when that is the player. */
export function fill(w: World, f: Facts, t: string, more: Record<string, string | number> = {}): string {
  const who: Record<string, Person | undefined> = { w: w.people[f.w], c: w.people[f.c], x: w.people[f.x], o: w.people[f.o ?? -1], b: w.people[f.b ?? -1], da: w.people[f.da], j: w.people[f.judge ?? -1], k: w.people[f.k ?? -1] };
  const pro = (p: Person | undefined, k: string) => { const q = PRO[k.toLowerCase() as keyof typeof PRO]; if (!q) return undefined; const s = q[p?.sex === 'f' ? 1 : 0]; return k[0] === k[0].toLowerCase() ? s : up(s); };
  return t.replace(/\{([^}]+)\}/g, (all, k: string) => {
    if (more[k] !== undefined) return String(more[k]);
    const at = k.match(/^([DTY])([+-]\d+)?$/); if (at) { const n = Number(at[2] ?? 0); return at[1] === 'D' ? date(f.day + n) : at[1] === 'T' ? hm(f.T + n) : String(yearIn(f.day) + n); }
    const of = k.match(/^(da|[wcxobjk])([fl])?$/); if (of && who[of[1]]) { const p = who[of[1]]!; return of[2] === 'f' ? p.first : of[2] === 'l' ? p.last : nm(p); }
    const their = k.match(/^(da|[wcxobjk])\.(\w+)$/); if (their) return pro(who[their[1]], their[2]) ?? all;
    const own = f.own ? { You: 'You', you: 'you', your: 'your', Your: 'Your' } : { You: who.c && nm(who.c), you: who.c && nm(who.c), your: pro(who.c, 'his'), Your: pro(who.c, 'His') };
    if (k in own) return own[k as keyof typeof own] ?? all;
    if (k === 'wd') return WD[dateOf(f.day).wd];
    if ((k === 'kin' || k === 'Kin') && who.w && who.k) { const s = kinLabel(w, who.w, who.k) ?? 'cousin'; return k === 'kin' ? s : up(s); }
    if (k === 'month') return MONTHS[dateOf(f.day).m];
    if (k === 'bribe') return bribe(f.day); if (k === 'Bribe') return up(bribe(f.day));
    if (k === 'role') return trade(who.w);
    if (k === 'Work') return up(f.work);
    const plain = (f as unknown as Record<string, unknown>)[k]; if (typeof plain === 'string') return plain;
    return pro(who.w, k) ?? all;
  });
}
/** What it costs to have somebody say something, over the years. */
const bribe = (d: number) => { const y = yearIn(d); return y < 1945 ? 'fifty dollars' : y < 1968 ? 'two hundred dollars' : y < 1985 ? 'a thousand dollars' : 'five thousand dollars'; };
/** What he does, as a newspaper would put it. */
export const trade = (p: Person | undefined): string => { const l = p ? ROLES[p.role]?.label : undefined; return !l || p!.role === 'homemaker' || p!.role === 'idle' ? 'of this city' : /^(retired|student)$/.test(l) ? l : `a ${l}`.replace(/^a (?=[aeiou])/, 'an '); };

// ---------------------------------------------------------------- the pieces

interface When { from?: number; to?: number; dark?: boolean; when?: (f: Facts, w: World) => boolean }
abstract class Piece<K extends string = string> {
  constructor(readonly key: K, private readonly only: When = {}) {}
  suits(w: World, f: Facts): boolean { const y = yearIn(f.day), q = this.only; return y >= (q.from ?? 0) && y <= (q.to ?? 9999) && (q.dark === undefined || q.dark === f.dark) && (!q.when || q.when(f, w)); }
}

/** A paper. It says something that proves one line of the story wrong, or in another copy looks as if it does and doesn't. */
export class Paper extends Piece {
  readonly name: string; readonly breaks: Claim; readonly doors: readonly Door[]; readonly proves: string; readonly idle: readonly string[];
  constructor(key: string, o: When & { name: string; breaks: Claim; doors: readonly Door[]; proves: string; idle: readonly string[] }) { super(key, o); this.name = o.name; this.breaks = o.breaks; this.doors = o.doors; this.proves = o.proves; this.idle = o.idle; }
}
/** The second story: what the witness says when the first has gone, the paper that was in your hand all along, and what the newspaper made of it. */
export class Turn extends Piece {
  readonly after: Claim; readonly says: string; readonly name: string; readonly doors: readonly Door[]; readonly proves: string; readonly headline: string; readonly you: string;
  constructor(key: string, o: When & { after: Claim; says: string; name: string; doors: readonly Door[]; proves: string; headline: string; you: string }) { super(key, o); this.after = o.after; this.says = o.says; this.name = o.name; this.doors = o.doors; this.proves = o.proves; this.headline = o.headline; this.you = o.you; }
}
/** How the witness knew what time it was. */
export class Clock extends Piece { constructor(key: string, readonly says: string, only: When = {}) { super(key, only); } }

export type Beat =
  | { k: 'say'; who: number; mood: Mood; t: string; fx?: 'beat' | 'shake' | 'sink' }
  | { k: 'you'; t: string } | { k: 'nar'; t: string } | { k: 'banner'; t: string }
  | { k: 'face'; who: number; mood: Mood; fx?: 'beat' | 'shake' | 'sink' }
  | { k: 'jury'; from: number; to: number }
  | { k: 'music'; name: 'court' | 'press' | 'chase' | 'hush' | '' }
  | { k: 'sound'; name: string }
  | { k: 'slam'; word: string; paper: { name: string; text: string; hand?: boolean }; who: number; mood: Mood; last: boolean; hit: boolean }
  | { k: 'verdict'; won: boolean; judge?: number };

/** What sort of person is in the chair: how he takes to questions, and how he comes apart. */
export class Nature extends Piece {
  readonly name: string; readonly tip: string; readonly nerve: number; readonly calm: Mood; readonly lying: Mood; readonly traits: readonly string[];
  /** The end of him, line by line. A line with no `t` is told and not said. */
  readonly falls: readonly { mood: Mood; t?: string; told?: string }[];
  constructor(key: string, o: { name: string; tip: string; nerve: number; calm: Mood; lying: Mood; traits: readonly string[]; falls: Nature['falls'] }) { super(key); this.name = o.name; this.tip = o.tip; this.nerve = o.nerve; this.calm = o.calm; this.lying = o.lying; this.traits = o.traits; this.falls = o.falls; }
  /** How much a question frightens him. */
  frightens(_q: Door, _pointed: boolean): number { return 1; }
  /** How many ways out can be left open when the paper goes down. */
  spare(_doors: number): number { return 0; }
  /** What the jury makes of it when he gets out of one. */
  slips(): number { return 1; }
}

/** Why he lied. It is only the truth when it is true of the people in the case. */
export abstract class Motive extends Piece {
  abstract readonly paper: { name: string; text: string; hand?: boolean };
  /** What you say, if you say it. */
  abstract readonly says: string;
  /** What he says then, and what the room does. */
  abstract readonly spills: readonly [string, string];
  /** Whose face goes with it. */
  face(f: Facts): { who?: number; mood: Mood } { return { who: f.o, mood: 'wary' }; }
  /** Somebody it could be about, and how likely it is to be so. Nothing when it can't be. */
  abstract so(c: import('../kit').Ctx, f: Facts): { o?: number; weight: number } | undefined;
  /** Somebody it could be about if it were a lie. */
  could(c: import('../kit').Ctx, f: Facts): { o?: number } | undefined { return this.so(c, f); }
  /** It is the truth of this one: whatever has to be so in the city from now on. */
  made(_c: import('../kit').Ctx, _f: Facts): void {}
  /** It has been said out loud. */
  told(_c: import('../kit').Ctx, _f: Facts): void {}
}

/** Something about the day that isn't the usual. */
export abstract class Wrinkle extends Piece {
  /** What you are told before you go in. */
  note(_c: import('../kit').Ctx, _s: import('./types').CaseV2): string | undefined { return undefined; }
  /** How likely, against the others. */
  weight(_c: import('../kit').Ctx, _s: import('./types').CaseV2): number { return 1; }
  /** The witness isn't lying at all. */
  readonly honest: boolean = false;
  /** The reason that goes with it. */
  readonly motive?: string;
  /** Once it has been dealt. */
  dealt(_c: import('../kit').Ctx, _s: import('./types').CaseV2): void {}
}

/** Where a case comes from, and what hangs on it. */
export abstract class Matter<M extends { key: string } = { key: string }> {
  abstract readonly key: string;
  /** It can still be heard. */
  abstract still(c: import('../kit').Ctx, m: M): boolean;
  abstract settle(c: import('../kit').Ctx, m: M, won: boolean): void;
  /** Nobody went, or he left it to the lawyer: the odds of walking. */
  abstract odds(c: import('../kit').Ctx, m: M): number;
  /** What it does to the day: the jury at the start, how long the judge will wait. */
  weighs(_c: import('../kit').Ctx, _m: M): { jury: number; asks: number; note?: string } { return { jury: 0, asks: 0 }; }
}
/** A table of pieces, looked up by name. */
export class Table<T extends { key: string }> {
  private readonly by = new Map<string, T>();
  constructor(readonly all: readonly T[]) { for (const x of all) { if (this.by.has(x.key)) throw new Error(`two pieces are called ${x.key}`); this.by.set(x.key, x); } }
  get(k: string): T { const x = this.by.get(k); if (!x) throw new Error(`no such piece: ${k}`); return x; }
}
export { dayOf, up as cap };
