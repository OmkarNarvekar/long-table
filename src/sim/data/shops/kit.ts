// What an honest shop is. Everything about one trade is on its own sheet, in the file of its kind, and the rest of the game asks the shop
// and never goes by its name. There are four kinds, by where the money comes from. What a month comes to is worked out here, from numbers
// alone, so that anybody who keeps a shop can ask: an honest family, or a crook with a card table behind the oven.
import { liveIn } from '../../calendar';
import type { VenueKind } from '../../types';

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

export interface Way { key: string; label: string; line: string; draw?: number; good?: number; cost?: number; spend?: number }
export const way = (key: string, label: string, line: string, o: Partial<Way> = {}): Way => ({ key, label, line, ...o });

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
  /** Its good months, 1 to 12. */
  best: number[];
  /** Three ways to run it. */
  ways: [Way, Way, Way];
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
  seats(size: 1 | 2 | 3 = 1): number { return this.homes * [1, 1.55, 2.2][size - 1]; }
  needs(size: 1 | 2 | 3 = 1): number { return this.hands + (size - 1) * 2; }
  /** What a month comes to, in 1920's money. */
  month(m: MonthIn): MonthOut {
    const { price = 1, goods: kind = 1, wage = 1, size = 1 } = m;
    const units = m.custom * this.spend * (1 + (m.spend ?? 0)) * (m.mood ?? 1) * (m.best ? 1.16 : 0.97) * (m.shut ? 0.1 : 1), sales = units * [0.91, 1, 1.13][price];
    const goods = units * this.goods * [0.86, 1, 1.2][kind] * (m.supply ?? 1) * (1 - (m.save ?? 0)), wages = (m.hands ?? this.needs(size)) * 31 * [0.84, 1, 1.24][wage] + (m.keeper ? 48 : 0);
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
