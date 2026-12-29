// What a save keeps about cheating in business: whoever agreed a price together, stolen boxes, a fire, a strike, and orders that won't be paid for.
export interface BakerV2 { id: number; shop: string; greed: number; nerve: number; /** How they're going behind everybody's back, if they are. */ cuts?: string; since?: number; /** Whether he knows it, and what he has ruled out. */ found?: boolean; seen: string[] }
export interface RingV2 { since: number; trade: string; hood: number; bakers: BakerV2[]; talk?: { d: number; way: string }; errands: number; month: number; eyes: number; asked?: boolean }
export interface HotV2 { shop: number; from: number; owner: number; until: number; seen?: boolean }
export type Taken = string;
export interface FireV2 { shop: string; trade: string; pays: number; took: Taken[]; man: number; visit: number; next: number; doubt: number; said: string[]; asked: string[]; upstairs?: number; warned?: boolean; witness?: number; end?: 'paid' | 'refused' | 'charged' }
export interface StrikeV2 { who: string; owner?: number; delegate: number; d: number; until: number; workers: number[] }
export interface StripV2 { shop: number; n: number; took: number; owes: { id: number; k: string; sum: number; nerve: number; sign: number }[] }
export interface RollV2 { id: number; shop: number; since: number }
export interface FiddleV2 { ring?: RingV2; hot?: HotV2; fire?: FireV2; strike?: StrikeV2; strip?: StripV2; roll: RollV2[]; /** How much more than it sold the till says, 0 to 3, and how many sacks have gone in the river. */ till: Record<number, { up: number; sacks: number; doubt: number }>; dear?: number; past: Record<string, number>; n: number }
