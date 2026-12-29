// What an evening with the books is made of. A trade is a chain: what comes in at the back door is made into something, sold, and carried to
// the bank, and somebody writes a figure down at every step. A scheme is a way for the figures to stop agreeing. The evening itself
// (evening.ts) only knows these shapes, and never the name of one. To add a trade, a scheme, a reason or something to do about it, add one
// object to its table in data/.
import type { Rng } from '../../rng';
import type { VenueKind } from '../../types';
import { him, he, He, His, his, nm } from '../../text';
import { P, yearOf, type Ctx, type Person, type World } from '../kit';
import type { ClientV2, EveningV2 } from './types';

/** A name that changes with the years: [from which year, what it's called then]. */
export type Dated = string | readonly (readonly [number, string])[];
export const inYear = (y: number, d: Dated) => (typeof d === 'string' ? d : [...d].reverse().find(([from]) => y >= from)?.[1] ?? d[0][1]);

export interface RowDef { key: string; label: Dated; unit: string; /** How many of these come out of one of the row before. */ per?: number; /** What it is, for the helper. */ tip: string }
/** The rows that every trade has after its own: the till, the wages, the bank, and the hours, as paid and as clocked. */
export const TAIL = ['till', 'wage', 'bank', 'paid', 'card'] as const;
export type Tail = (typeof TAIL)[number];
export interface ChainDef {
  key: string;
  /** What the firm is, and what it's called when it isn't one of the city's places: {o} is the owner's last name. */
  what: string; names: readonly string[]; kinds?: readonly VenueKind[]; roles?: readonly string[]; from?: number; to?: number;
  rows: readonly RowDef[];
  /** Who works there, and which paper each of them usually keeps. {sender}: whoever the first paper comes from. */
  jobs: readonly { at: number | Tail; what: string }[]; sender: string;
  units: number; price: number;
  /** Things that make a week look odd, and are only what happened: at which row, how much is left of it, and the note about it. */
  oddities: readonly { at: number; keeps: number; t: string }[];
  /** For books that aren't true: what one big order is, what it brings, and what the other end of it is written in. */
  big: { one: string; many: string; price: number; where: string }; spare: string; ghost: string;
}
export class Chain {
  constructor(readonly def: ChainDef) {}
  get key() { return this.def.key; }
  get goods() { return this.def.rows.length; }
  get size() { return this.goods + TAIL.length; }
  row(k: Tail) { return this.goods + TAIL.indexOf(k); }
  tail(r: number): Tail | undefined { return r < this.goods ? undefined : TAIL[r - this.goods]; }
  at(x: number | Tail) { return typeof x === 'number' ? x : this.row(x); }
  /** How many of the last thing that is made come out of one of row r. */
  makes(r: number) { let n = 1; for (let i = r + 1; i < this.goods; i++) n *= this.def.rows[i].per!; return n; }
  /** The steps that ought to agree, one after another. The hours are a pair of their own. */
  get line() { return [...Array(this.goods).keys(), this.row('till'), this.row('bank')]; }
  open(w: World) { const y = yearOf(w.day); return (this.def.from ?? 0) <= y && (this.def.to ?? 9999) > y; }
  /** What a figure is worth at the till, so that any two of them can be laid side by side. */
  worth(e: Pick<EveningV2, 'figs' | 'price' | 'rate'>, r: number, w: number): number {
    const t = this.tail(r), v = e.figs[r][w]; if (t === 'bank') return v + e.figs[this.row('wage')][w]; if (t === 'paid' || t === 'card') return v * e.rate; return t ? v : v * this.makes(r) * e.price;
  }
}

/** A month's figures while they are being written. A scheme changes them, and everything after its step follows. */
export class Month {
  readonly figs: number[][]; readonly by: number[][];
  constructor(readonly c: Ctx, readonly chain: Chain, readonly client: ClientV2, readonly owner: number, readonly price: number, readonly rate: number, scale: number, readonly rng: Rng, readonly weeks = 4) {
    const { goods, size } = chain; this.figs = Array.from({ length: size }, () => Array(weeks).fill(0)); this.by = Array.from({ length: size }, () => Array(weeks).fill(0));
    for (let w = 0; w < weeks; w++) {
      const units = chain.def.units * scale * (0.9 + rng.next() * 0.2); for (let r = 0; r < goods; r++) this.figs[r][w] = units / chain.makes(r) * (r ? 1 - rng.next() * 0.008 : 1);
      const till = this.figs[goods - 1][w] * price, hours = Math.round(till * 0.3 / rate); this.put('till', w, till); this.put('card', w, hours); this.put('paid', w, hours); this.settle(w);
      for (let r = 0; r < size; r++) this.by[r][w] = r === 0 ? client.sender : rng.pick(client.staff.filter((x) => x.id !== owner)).id;
      for (const x of client.staff) if (rng.chance(0.55)) this.by[x.job][w] = x.id;
    }
  }
  at(t: Tail, w: number) { return this.figs[this.chain.row(t)][w]; }
  put(t: Tail, w: number, n: number) { this.figs[this.chain.row(t)][w] = n; }
  /** The wages come out of the till, and the rest goes to the bank. */
  settle(w: number) { this.put('wage', w, Math.round(this.at('paid', w)) * this.rate); this.put('bank', w, this.at('till', w) - this.at('wage', w)); }
  /** Something goes missing on the way to row r, and is missing from there on. */
  lose(r: number, w: number, keeps: number) { const { chain } = this; if (chain.tail(r) === 'bank') { this.put('bank', w, this.at('till', w) * keeps - this.at('wage', w)); return; } for (let i = r; i < chain.goods; i++) this.figs[i][w] *= keeps; this.put('till', w, this.at('till', w) * keeps); this.put('bank', w, this.at('till', w) - this.at('wage', w)); }
  sign(r: number, w: number, id: number) { this.by[r][w] = id; }
  done() { return { figs: this.figs.map((x) => x.map((n) => Math.max(1, Math.round(n)))), by: this.by }; }
}

export interface Laid { at: number; bad: number[]; /** Who did it. Nobody, if nobody did. */ culprit?: number; /** Somebody who doesn't work there: whoever collects, or whose money it is. */ outside?: number; /** Whose name was borrowed, and in which week they were ill in bed. */ away?: { id: number; w: number } }
/** A way for a month's papers to stop agreeing. */
export abstract class Scheme {
  abstract readonly key: string;
  /** What the owner says when he brings the box round. {o} is the firm. */
  abstract readonly says: readonly string[];
  /** Whose doing it is: this decides what can be done about it. */
  abstract readonly whose: 'staff' | 'owner' | 'sender' | 'nobody';
  /** Whether it needs somebody who knows what he's doing: how many evenings he has had. */
  readonly after: number = 0;
  weight(_c: Ctx, _k: ClientV2): number { return 1; }
  abstract lay(m: Month, hard: number): Laid | undefined;
  /** What it was, in one line, once it's known. */
  abstract was(s: Told): string;
}
/** Everything that a line can name. */
export interface Told { w: World; client: ClientV2; who?: Person; owner: Person; o?: Person; chain: Chain; row: string }
export const told = (w: World, client: ClientV2, chain: Chain, e?: Pick<EveningV2, 'culprit' | 'outside' | 'motive' | 'at'>): Told => ({ w, client, chain, who: P(w, e?.culprit), owner: w.people[client.owner], o: P(w, e?.motive?.o ?? e?.outside), row: e ? rowName(chain, e.at, yearOf(w.day)) : '' });
const TAILS: Record<Tail, { label: Dated; unit: string; tip: string }> = {
  till: { label: [[0, 'Till'], [1972, 'Register']], unit: '$', tip: 'What the customers paid, in dollars.' }, wage: { label: 'Wages', unit: '$', tip: 'What was paid out of the till to the people who work here.' },
  bank: { label: [[0, 'Bank slip'], [1985, 'Bank statement']], unit: '$', tip: 'What got to the bank. The till, less the wages, ought to be the same.' },
  paid: { label: [[0, 'Hours paid'], [1975, 'Payroll hours']], unit: 'hrs', tip: 'The hours that somebody was paid for.' }, card: { label: [[0, 'Time cards'], [1990, 'Clock-ins']], unit: 'hrs', tip: 'The hours that people clocked. These two ought to be the same.' },
};
export const rowName = (ch: Chain, r: number, y: number) => { const t = ch.tail(r); return r < 0 ? '' : inYear(y, t ? TAILS[t].label : ch.def.rows[r].label); };
export const rowOf = (ch: Chain, r: number, y: number) => { const t = ch.tail(r), d = t ? TAILS[t] : ch.def.rows[r]; return { label: inYear(y, d.label), unit: d.unit, tip: d.tip }; };

/** Fills in a line: {n} {f} {he} {his} are whoever did it, {own} the owner, {o} the other one, {shop} the firm, {row} the paper. */
export function say(t: string, s: Told): string {
  const pro = (p: Person | undefined, k: string) => (!p ? undefined : k === 'he' ? he(p) : k === 'He' ? He(p) : k === 'him' ? him(p) : k === 'his' ? his(p) : k === 'His' ? His(p) : k === 'self' ? (p.sex === 'm' ? 'himself' : 'herself') : undefined);
  return t.replace(/\{(\w+)(?:\.(\w+))?\}/g, (all, k: string, f?: string) => {
    if (f) return pro(k === 'own' ? s.owner : k === 'o' ? s.o : s.who, f) ?? all;
    if (k === 'n') return s.who ? nm(s.who) : 'Somebody'; if (k === 'f') return s.who?.first ?? 'Somebody'; if (k === 'own') return nm(s.owner); if (k === 'ownf') return s.owner.first; if (k === 'o') return s.o ? nm(s.o) : 'somebody'; if (k === 'of') return s.o?.first ?? 'somebody';
    if (k === 'shop') return s.client.name; if (k === 'row') return s.row.toLowerCase(); if (k === 'sender') return nm(s.w.people[s.client.sender]);
    return pro(s.who, k) ?? all;
  });
}
/** A table of pieces, by name. */
export class Table<T extends { key: string }> {
  private readonly by = new Map<string, T>();
  constructor(readonly all: readonly T[]) { for (const x of all) this.by.set(x.key, x); }
  get(k: string): T { const x = this.by.get(k); if (!x) throw new Error(`no such piece: ${k}`); return x; }
  has(k: string) { return this.by.has(k); }
}
