// What a save keeps about somebody who lives honestly: the shops, the three sides, the envelope, and what their hands have done.
import type { Back } from '../../places/types';
export type Side = 'city' | 'trade' | 'street';
export type Likes = 'price' | 'goods' | 'kind' | 'quick';
export type Dial = 0 | 1 | 2;
export interface HandV2 { id: number; craft: number; glad: number }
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
  /** Something behind it (back.ts). The licence remembers its raids for longer than the back lasts. */
  back?: Back; hits?: number[];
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
  envelope?: EnvelopeV2; hands: HandsLine[]; had: Record<string, number>; log: { d: number; t: string }[];
  /** He went into the other trade. The shops go on. */
  over?: number;
}
