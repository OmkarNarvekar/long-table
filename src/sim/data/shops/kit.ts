// What an honest shop is. Everything about one trade is on its own sheet, in the file of its kind, and the rest of the game asks the shop
// and never goes by its name. There are four kinds, by where the money comes from. What a month comes to is worked out here, from numbers
// alone, so that anybody who keeps a shop can ask: an honest family, or a crook with a card table behind the oven.
import { liveIn } from '../../calendar';
import type { SkillKey, VenueKind } from '../../types';

// ---------------------------------------------------------------- what it is like

/** What a shop is like. Letters and rules ask for these: `isA(shop, 'food')`. */
export const LABELS = {
  food: 'It sells something to eat or drink.',
  daily: 'People can\'t do without it, so they come in bad years too.',
  shelf: 'It has stock, which can be bought ahead, and stolen.',
  sits: 'People sit in it, and talk.',
  doors: 'It goes to people\'s doors.',
  licence: 'It sells drink, and somebody downtown can take the paper off the wall.',
} as const;
export type Label = keyof typeof LABELS;

/** What it buys comes from one of these, and each has a price of its own that moves (v2/honest/market.ts). */
export type Goods = 'flour' | 'meat' | 'coffee' | 'drink' | 'cloth' | 'fuel' | 'parts' | 'timber' | 'medicine' | 'electric';

// ---------------------------------------------------------------- what can be added to a month

/** What something adds to a shop. `draw`, `good` and `spend` bring in more people, better work and more from each of them. `save` is less on
 *  what is sold, `cost` a share of the sales, `reach` more households who could come, `run` dollars a month, and `safe` a bad night. */
export interface Lift { draw?: number; good?: number; spend?: number; save?: number; cost?: number; reach?: number; run?: number; safe?: number }
const LIFT: Record<string, keyof Lift> = { d: 'draw', g: 'good', s: 'spend', v: 'save', c: 'cost', h: 'reach', r: 'run' };
const codes = (t: string) => t.split(' ').filter(Boolean).map((x): [string, number] => [x[0], Number(x.slice(1))]);
/** What comes of a piece of work: `$` a share of a month's sales, `c` custom, `n` what they say about it, `g` how the hands feel, `k` what
 *  they've learned, `t` what the trade thinks of him and `i` what the city does. */
export type Comes = Partial<Record<'$' | 'c' | 'n' | 'g' | 'k' | 't' | 'i', number>>;
/** One of the three things that a shop grows into, each built on the one before. It opens a piece of work that he can do now and then. */
export interface Growth { label: string; cost: number; desc: string; lift: Lift; act: string; skill: SkillKey; good: Comes; bad: Comes; won: string; lost: string }
export const step = (label: string, cost: number, desc: string, lift: string, act: string, skill: SkillKey, good: string, bad: string, won: string, lost: string): Growth => ({
  label, cost, desc, lift: Object.fromEntries(codes(lift).map(([k, n]) => [LIFT[k], n])), act, skill, good: Object.fromEntries(codes(good)), bad: Object.fromEntries(codes(bad)), won, lost,
});

export interface Way extends Lift { key: string; label: string; line: string }
export const way = (key: string, label: string, line: string, o: Partial<Way> = {}): Way => ({ key, label, line, ...o });

// ---------------------------------------------------------------- the big day

/** A job on a big day. The day goes through them in order, and nobody can get ahead of the one before. `fine`: a tired hand spoils it. */
export interface Job { key: string; label: string; need: number; by: SkillKey | 'craft'; line: string; fine?: boolean }
export const job = (key: string, label: string, need: number, by: Job['by'], line: string, fine = false): Job => ({ key, label, need, by, line, ...(fine ? { fine } : {}) });
/** What's wanted, and what they say about it. */
export interface BigDay { orders: [string, string][]; jobs: Job[] }

// ---------------------------------------------------------------- the sheet

/** Money is a month's, in 1920. */
export interface Sheet<K extends string = string> {
  key: K; label: string;
  /** The years it can be kept. */
  from?: number; to?: number;
  /** The kinds of place it goes in, the usual one first. */
  hosts: VenueKind[];
  is: Label[];
  /** Somebody could begin with it. */
  starter?: boolean;
  names: string[];
  /** How many households could buy there, what one spends in a month, and how much of that goes on what is sold. */
  homes: number; spend: number; goods: number; rent: number; hands: number;
  /** What it buys, who makes it worth coming to, and what somebody who works there is down as. */
  stuff: string; hand: string; role: string;
  /** Where what it buys comes from, in shares that make one. */
  buys: Partial<Record<Goods, number>>;
  /** Its good months, 1 to 12. */
  best: number[];
  /** Three ways to run it. */
  ways: [Way, Way, Way];
  /** What it grows into. */
  steps: [Growth, Growth, Growth];
  /** What it could be known for. It belongs to whoever thought of it. */
  marks: [string, string][];
  day: BigDay;
  /** Other trades that it supplies, so that owning both pays. */
  feeds?: string[];
}

// ---------------------------------------------------------------- a month

export type Dial = 0 | 1 | 2;
export interface MonthIn {
  /** How many households bought there, and the year, for the tax. */
  custom: number; year: number;
  /** Low, ordinary or high; cheap, ordinary or the best; mean, fair or good. */
  price?: Dial; goods?: Dial; wage?: Dial;
  size?: 1 | 2 | 3; owned?: boolean;
  /** How many work there, and whether somebody is paid to run it. */
  hands?: number; keeper?: boolean;
  /** 1 is an ordinary price for what it buys, and an ordinary year. */
  supply?: number; mood?: number;
  /** One of its good months, and whether it was shut. */
  best?: boolean; shut?: boolean;
  /** More from each customer, less on what is sold, and what else there is to pay: all three added up from its way and what has been put in. */
  spend?: number; save?: number; run?: number; cost?: number;
}
/** What a pair of hands is paid in a month, by how well the shop pays. */
export const handPay = (wage: number) => 31 * [0.84, 1, 1.24][wage];
export interface MonthOut { sales: number; goods: number; wages: number; rent: number; other: number; tax: number; net: number }
const TAX: [number, number][] = [[1980, 0.2], [1942, 0.24], [1935, 0.08], [0, 0.03]];
export const taxIn = (year: number) => TAX.find(([y]) => year >= y)![1];

export interface Shop<K extends string = string> extends Sheet<K> {}
export abstract class Shop<K extends string = string> {
  abstract readonly sort: ShopSort;
  constructor(sheet: Sheet<K>) { Object.assign(this, sheet); }
  live(year: number): boolean { return year >= (this.from ?? 0) && liveIn((this.to ?? 9999) - 1, year); }
  /** Whether it could be kept there now. */
  suits(kind: VenueKind, year: number): boolean { return this.live(year) && this.hosts.includes(kind); }
  isA(...labels: Label[]): boolean { return this.is.some((x) => labels.includes(x)); }
  wayOf(key: string | undefined): Way { return this.ways.find((x) => x.key === key) ?? this.ways[0]; }
  /** How many households there are room for, and how many hands it takes. */
  seats(size: 1 | 2 | 3 = 1): number { return this.homes * [1, 1.45, 1.9][size - 1]; }
  needs(size: 1 | 2 | 3 = 1): number { return this.hands + (size - 1) * 2; }
  /** What a month comes to, in 1920's money. */
  month(m: MonthIn): MonthOut {
    const { price = 1, goods: kind = 1, wage = 1, size = 1 } = m;
    const units = m.custom * this.spend * (1 + (m.spend ?? 0)) * (m.mood ?? 1) * (m.best ? 1.16 : 0.97) * (m.shut ? 0.1 : 1), sales = units * [0.91, 1, 1.13][price];
    const goods = units * this.goods * [0.86, 1, 1.2][kind] * (m.supply ?? 1) * (1 - (m.save ?? 0)), wages = (m.hands ?? this.needs(size)) * handPay(wage) + (m.keeper ? 48 : 0);
    const rent = m.owned ? this.rent * 0.2 : this.rent * [1, 1.9, 3.1][size - 1], other = (m.run ?? 0) + Math.max(0, m.cost ?? 0) * sales, gross = sales - goods - wages - rent - other, tax = Math.max(0, gross) * taxIn(m.year);
    return { sales, goods, wages, rent, other, tax, net: gross - tax };
  }
}

export type ShopSort = 'kitchen' | 'shelf' | 'bench' | 'round';
/** It makes something every morning, and what isn't sold is thrown away. */
export class Kitchen<K extends string = string> extends Shop<K> { readonly sort = 'kitchen'; }
/** It sells what somebody else made. */
export class Shelf<K extends string = string> extends Shop<K> { readonly sort = 'shelf'; }
/** It sells a pair of hands. */
export class Bench<K extends string = string> extends Shop<K> { readonly sort = 'bench'; }
/** It goes to the customer. */
export class Round<K extends string = string> extends Shop<K> { readonly sort = 'round'; }
