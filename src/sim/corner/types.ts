// What the save keeps about the player's corner. All of it is plain JSON, and every part is optional.
import type { RacketKind } from '../types';

/** How a man holds people, who he is loyal to, and how far he reaches. Each is a running total that fades (name.ts). */
export type Axis = 'love' | 'fear' | 'money' | 'secrets' | 'family' | 'friends' | 'self' | 'reach' | 'show' | 'clean';
export type TypeKey = 'king' | 'earner' | 'lion' | 'soldier' | 'terror' | 'brain' | 'fixer' | 'showman' | 'ghost' | 'snake' | 'out';

/** Somebody waiting to be seen (court.ts). `v` is which telling of it he got, so that it reads the same all month. */
export interface Waiting { id: number; k: string; who: number; about?: number; /** The relative it is about (ties.ts). Without one, he is only passing through. */ kin?: number; v: number; since: number; until: number; warned?: boolean; n?: number; /** The day that he came before, about something else. */ was?: number; back?: { k: string; o: string; day: number } }
/** Something done at the table that has not finished happening. */
export interface Seed { k: string; o: string; who: number; about?: number; kin?: number; day: number; due: number }
export interface Raid {
  op: number; venue: number; why: 'greed' | 'grudge' | 'blood' | 'rise'; since: number;
  /** 0: nobody has noticed. 1: a stranger. 2: a name. 3: a night. */
  known: number; told?: number;
  men?: number[]; self?: boolean; copper?: boolean; tipped?: boolean; minded?: boolean; bluff?: 'weak' | 'strong'; paid?: boolean; tried?: string[];
  /** One of the staff who has been bought, and whether the player knows it. */
  bought?: number; seen?: boolean;
}
export interface Lost { venue: number; day: number; until: number; to: number; by: number; inside?: number }
export interface Foe { id: number; tries: number; last: number; how: 'wiser' | 'more' | 'respect' }
/** A racket the player thought of himself. */
export interface Angle { id: number; k: string; who: number; place: string; since: number; until: number; venue?: number; hood: number; open?: boolean; told?: boolean; pay?: number; copied?: number; made?: number }
/** Clean money that somebody has asked him to put in (holdings.ts). `q` is how sound it really is: 0 sound, 1 thin, 2 rotten. `look` is what he found by asking. */
export interface Offer { id: number; k: string; who: number; place: string; hood: number; since: number; until: number; q: 0 | 1 | 2; look?: { q: 0 | 1 | 2 | -1; sure: boolean } }
/** Clean money that he has put in, and is still there. `put` is what went in, `worth` what it would fetch now, `made` what it has paid. */
export interface Hold { id: number; k: string; who: number; place: string; hood: number; since: number; q: 0 | 1 | 2; put: number; worth: number; made: number; size: 0 | 1 | 2; dry?: number; turn?: number; gone?: boolean; left?: number; last?: { d: number; t: string }; look?: Offer['look'] }
/** The market, once a month: the level (100 when he began), and the last three years of it. */
export interface Market { i: number; hist: number[]; at: number }
export interface Partner { id: number; as: 'brain' | 'gun' | 'talker'; since: number; trust: number }
export interface Night { venue: number; hour: number; pot: number; risk: number; ev: number; v: number; seen: number[]; log: string[] }
export interface Regular { id: number; venue: number; k: string; since: number; owes: number; used?: number }
export interface Theft { venue: number; who: number; since: number; n: number; clues: string[]; said?: string[] }
export interface CityRule { k: string; day: number; by: number; until: number }

export interface Corner {
  char: number; since: number; hood: number;
  axis: Partial<Record<Axis, number>>; type?: TypeKey; typeSince?: number; nick?: string; names?: { t: TypeKey; n: string; d: number }[]; fell?: Partial<Record<TypeKey, number>>;
  waiting: Waiting[]; seats: number; month: number; seeds: Seed[]; recent: string[]; told?: number; /** The day on which everybody last came to the table, so that nobody is always there. */ came?: Record<number, number>; near: { d: number; t: string }[]; stand?: number;
  env: { give: 'all' | 'less' | 'half' | 'extra'; due: number; gave: number; stash: number; sus: number; expect: number; credit: number; next?: number; was?: { due: number; gave: number }; warned?: number };
  angles: Angle[]; offers?: Offer[]; holds?: Hold[]; mkt?: Market; partners: Partner[]; night?: Night; nightRest?: number; moved?: number;
  raids: Raid[]; lost: Lost[]; foes: Foe[]; raidRest?: number; order?: 'ask' | 'pit' | 'pay'; hard?: number;
  won: Record<number, number>;
  rooms: Record<number, 'hide' | 'store' | 'sit' | 'listen'>; regs: Regular[]; bleed: Record<number, number>; theft?: Theft; owner: Record<number, number>;
  tale: Record<number, { d: number; t: string }[]>; firsts: Record<string, number>; story: { d: number; t: string }[]; look: { y: number; h: number; s: number[] }[];
  dream?: { k: string; saved: number; since: number }; dreams?: string[]; last?: { d: number; t: string };
  road?: { ride?: number; dinner?: number; rules?: number };
  used: Record<string, number>;
  racket?: RacketKind;
  /** Whoever sits in his chair while he is locked up (pen/home.ts): how much of it he thinks is his, what he has kept back, his way of doing it, and the way he was told to. */
  minder?: { id: number; since: number; own: number; kept: number; way: import('../manner').Manner; told?: import('../manner').Manner; word?: number; log: { d: number; t: string }[] };
}
