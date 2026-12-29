// What a night at the courthouse is made of. Each piece is an object that says when it can be used and what it does. The night itself
// (night.ts) only knows these shapes, and never the name of a piece: to add a mistake, a kind of man, a bondsman or something to put up
// against a bond, add one object to its table in data/.
import type { Outfit, Person, World } from '../../types';
import { era, v2, type Ctx } from '../kit';
import type { BailV2, BondV2, HeldV2, NightB } from './types';

export class Table<T extends { key: string }> {
  private readonly by = new Map<string, T>();
  constructor(readonly all: readonly T[]) { for (const x of all) { if (this.by.has(x.key)) throw new Error(`two pieces are called ${x.key}`); this.by.set(x.key, x); } }
  get(k: string): T { const x = this.by.get(k); if (!x) throw new Error(`no such piece: ${k}`); return x; }
}
export const bailOf = (w: World): BailV2 => (v2(w).bail ??= { bonds: [], lenders: [], spotted: {}, nights: 0, past: [], log: [], had: {} });
export const jotBail = (w: World, t: string) => { const l = bailOf(w).log; l.push({ d: w.day, t }); if (l.length > 24) l.shift(); };
/** Is there a night on, with the clock stopped for it? */
export const nightOn = (w: World): NightB | undefined => w.v2?.bail?.night;

/** What everybody wrote down that night, before anybody makes a mistake in it. Times are minutes from noon. */
export interface Raid { no: number; street: string; signed: number; came: number; officers: string[]; what: string; charge: string }
export interface Sheet { name: string; age: number; at: string; taken: number; booked: number; by: string; charge: string; had: string }
/** A mistake that somebody made in the paperwork. */
export interface Flaw {
  key: string; /** The line on the sheet that it's in, and any other that would show it as well. */ line: string; also?: string; /** Nights before they'd think of it. */ after: number;
  /** Puts it in. False if it can't be done to him. */
  make(c: Ctx, r: Raid, s: Sheet, p: Person): boolean;
  /** Puts in something that looks like it and isn't. */
  near?(c: Ctx, r: Raid, s: Sheet): void;
  /** What the magistrate says when he's shown it. */
  says: string;
}
/** How a man is behind the bars, and what he needs to hear. */
export interface NatureB { key: string; name: string; weight(w: World, p: Person, us: Outfit | undefined): number; hold: number; says: readonly string[]; needs?: string; held: readonly string[]; talked: readonly string[] }
/** Something that can be said to him through the bars. */
export interface WordB { key: string; label: string; hint: string; right: readonly string[]; wrong: readonly string[] }
/** Something put up against a bond. It goes if he does. */
export interface Security {
  key: string; label: string; hint: string;
  /** What it would be, tonight, for him. */
  so(c: Ctx, m: HeldV2, p: Person): { id?: number; t: string; block?: string } | undefined;
  /** It's put up. */ given?(c: Ctx, b: BondV2): void;
  /** He came to court. */ back(c: Ctx, b: BondV2): void;
  /** He didn't. What it cost. */ lost(c: Ctx, b: BondV2): string;
  /** How it changes the odds of his running. */ runs: number;
  /** How well a careful bondsman has to like you to take it. */ trust?: number;
}
/** What sort of bondsman. */
export interface LenderKind { key: string; name: string; tip: string; fee: number; takes: readonly string[]; /** How likely to sell the paper. */ sells: number; /** Takes anybody's word. */ easy?: boolean; says: readonly string[]; from?: number; to?: number; will?(w: World, p: Person): boolean; wont?: string }

export const clock = (t: number) => { const m = ((t % 1440) + 1440) % 1440, h = Math.floor(m / 60) % 12 || 12; return `${h}.${String(m % 60).padStart(2, '0')}`; };
export const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
export const sumFor = (w: World, n: number) => round5(era(w, n));
