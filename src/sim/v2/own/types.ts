// What the player owns, as the save keeps it (`w.v2.own`).
import type { Act } from '../kit';

export type Sort = 'coat' | 'suit' | 'hat' | 'watch' | 'ring' | 'room' | 'car' | 'gun' | 'art' | 'drink' | 'beast' | 'place' | 'tool' | 'gift' | 'neck' | 'lapel' | 'eyes' | 'smoke' | 'hair' | 'beard';
export type Quality = 'plain' | 'known' | 'fine' | 'warm' | 'fast' | 'roomy' | 'hidden' | 'quiet' | 'rises' | 'races' | 'company' | 'talks' | 'away' | 'public' | 'masks' | 'opens' | 'listens' | 'child' | 'love';
/** One thing, with everything that has happened to it. */
export interface Item {
  id: number; k: string;
  /** What was paid for it. */
  paid: number;
  /** He asked to have it in his portrait: the day that he did. */
  pose?: number;
  /** It's on him, or in use. */
  on?: boolean;
  /** Whose it was before it was stolen, and whether they have been met. */
  whose?: number;
  /** It was seen somewhere that it shouldn't have been: how well it's remembered, 0 to 100. */
  seen?: number;
  /** Everybody who has had it, the first one first. */
  had: number[];
  log: { d: number; t: string }[];
  /** It's a copy: 1 and he hasn't been told, 2 and he has. */
  fake?: 1 | 2;
  /** At the pawnbroker's: what it takes to get it back, and until when. */
  pawn?: { owed: number; due: number };
}
/** A thing that is somebody else's. */
export interface Theirs { id: number; k: string; day: number; paid: number; how: 'bought' | 'gift' | 'left' | 'had'; /** Whoever gave it to them, or left it. */ from?: number }
/** Somebody has been to the shops. `gone`: it was something that the player could have had. */
export interface Bought { id: number; who: number; k: string; price: number; d: number; shop: string; to?: number; like?: boolean; gone?: boolean }
export interface Offer { id: number; k: string; price: number; whose?: number; log?: string; best?: boolean }
export interface Dealer { who: number; good: number; stock: Offer[]; day: number; tick?: { owed: number; due: number; what: string }; haggled?: number; /** What somebody else has had out of it since the last delivery. */ sold?: { k: string; who: number; price: number; d: number }[] }
export type SpotKey = 'front' | 'back' | 'small' | 'cellar' | 'yard' | 'up' | 'gate';
export interface OwnV2 {
  /** Whose things these are, so that it's noticed when somebody else has them. */
  of: number; n: number; things: Item[]; lost: { d: number; t: string }[];
  /** What each part of the house is used for. */
  rooms: Partial<Record<SpotKey, string>>;
  /** What the family lives on: 0 to 2. And how the table is laid when somebody comes. */
  board: 0 | 1 | 2; lay: 0 | 1 | 2; dined?: number;
  dealers: Record<string, Dealer>;
  /** Money that could be spent in front of anybody, and money that was spent with nothing to say for it. */
  can: number; loud: number;
  /** When each of the ways to explain money was last used. */
  told: Record<string, number>;
  /** Somebody whose name it's in. */
  name?: { who: number; n: number; day: number };
  /** What people have said lately. */
  talk: { d: number; id: number; t: string; good: boolean }[];
  wants: Record<string, { who: number; since: number; asked?: boolean }>; had: Record<string, number>;
  last?: number;
  /** What other people have got: bought with their own money, given, or left to them. */
  theirs?: Record<number, Theirs[]>;
  /** What has been seen in the shops lately, the newest first. */
  town?: Bought[];
  /** How it was kept before other people bought anything: only what he had given them. */
  given?: Record<number, string[]>;
  /** What each of those who had all this before him had on, the last time anybody saw them. */
  sat?: Record<number, string[]>;
  /** Somebody of his who is lying low in the house. */
  hid?: number;
}
export interface ThingRow { id: number; k: string; fits: boolean; sex?: 'm' | 'f'; sort: Sort; n: string; line: string; on: boolean; state: string; fake: boolean; show: number; worth: number; quals: Quality[]; past: { y: number; t: string }[]; owners: { y?: string; n: string }[]; hot: boolean; seen?: string; pawn?: { owed: number; due: string }; acts: Act[] }
