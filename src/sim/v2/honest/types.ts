// What a save keeps about somebody who lives honestly: the shops, the three sides, the envelope, and what their hands have done.
import type { Goods } from '../../data/shops/kit';
import type { Back } from '../../places/types';
export type Side = 'city' | 'trade' | 'street';
export type Likes = 'price' | 'goods' | 'kind' | 'quick';
export type Dial = 0 | 1 | 2;
/** What whoever runs a shop has been told to do with it (orders.ts). */
export type Order = 'build' | 'earn' | 'quiet';
export interface HandV2 { id: number; craft: number; glad: number; /** The job that he's been given. Nobody has said, if it's empty. */ post?: string }
export interface RegularV2 { id: number; likes: Likes; glad: number; since: number }
/** One month, as it was written down. Everything is in the money of its day. */
export interface MonthV2 { d: number; sales: number; goods: number; wages: number; rent: number; tax: number; other: number; net: number; custom: number; why: string[] }
export interface ShopV2 {
  id: number; trade: string; name: string; hood: number; venue?: number; since: number;
  price: Dial; goods: Dial; wage: Dial; way: string;
  /** What people say about it, 0 to 100, and how many households buy there. */
  name_: number; custom: number;
  hands: HandV2[]; regulars: RegularV2[]; ups: string[]; size: 1 | 2 | 3; owned: boolean;
  /** Whoever runs it, when he doesn't stand in it himself. */
  keeper?: number;
  shut?: number;
  rival?: { name: string; by?: number; hard: number; found?: boolean };
  books: MonthV2[];
  /** Who sends it, what's put by (in months, at the price that was paid), and a price that was agreed. */
  from?: { id: number; k: string }; stock?: { left: number; at: number }; fixed?: { at: number; until: number };
  /** How many of the three it has grown into, and when each piece of work was last done. */
  grown?: number; worked?: Record<number, number>;
  /** What it's known for: which of its marks, whose it is, and how far the word has got. `paper`: it's written down. `part`: whose it is has a part of the shop. */
  known?: { k: number; by: number; fame: number; since: number; paper?: boolean; part?: boolean };
  /** Something that's being tried out, by whom, and how nearly it's right. */
  trying?: { k: number; by: number; done: number };
  /** What whoever runs it has been told, what they've put by to do it with, and what they've done lately. */
  orders?: Order; till?: number; done?: { d: number; t: string }[];
  /** Photographs of the big days. */
  wall?: { d: number; t: string; best?: boolean }[];
  /** Something behind it (back.ts). The licence remembers its raids for longer than the back lasts. */
  back?: Back; hits?: number[];
}
/** Something that's going to happen to a price, or is happening. `real` never leaves the sim until its day. */
export interface NewsV2 { k: string; g: Goods; from: number; until: number; real: boolean; who?: number; on?: boolean; /** Which of the ways that it can happen. */ i?: number }
export interface MarketV2 {
  /** The last two years of each price, in hundredths of an ordinary one. */
  p: Partial<Record<Goods, number[]>>; news: NewsV2[];
  /** How often each of them has been right and wrong. */
  ears: Record<number, [number, number]>;
  /** Who'd send it. */
  from: Partial<Record<Goods, { id: number; k: string }[]>>;
}
/** What a shopkeeper on the street is afraid of. It's what decides the thing to say. */
export type Fear = 'window' | 'money' | 'shame' | 'alone' | 'tied';
export interface AllyV2 { id: number; fear: Fear; with: boolean; tried: string[]; until?: number }
export interface EnvelopeV2 {
  who: number; outfit: number; sum: number; since: number;
  /** new: not answered. free: nobody comes any more. agreed: his boss has said to leave it. */
  stands: 'new' | 'paying' | 'refusing' | 'agreed' | 'free';
  how?: string; months: number; paid: number; press: number; seen?: number;
  allies: AllyV2[]; police: { id: number; straight: boolean; tried?: boolean }[]; guard?: number;
}
export interface HandsLine { d: number; t: string; crossed?: boolean; knows?: number; out?: boolean }
export interface HonestV2 {
  since: number; shops: ShopV2[]; sides: Record<Side, number>; supply: number;
  credit: number; loan?: { owed: number; pays: number; since: number; missed: number };
  table: { month: number; asked: { id: number; side: Side }[]; sat?: number; past: { d: number; id: number }[] };
  market?: MarketV2; envelope?: EnvelopeV2; hands: HandsLine[]; had: Record<string, number>; log: { d: number; t: string }[];
  /** He went into the other trade. The shops go on. */
  over?: number;
  /** He bought it, and never stood behind the counter: somebody in one of the families. */
  owner?: boolean;
  /** What every new shop is told. */
  orders?: Order;
}
