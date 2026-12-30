// What the player has going inside: his crew and the three others in the yard, the men who run the rooms, and the thing he is
// trying to get done. It lives on w.player.pen while he is doing time and is thrown away at the gate. See docs/YARD.md.
import type { Goal, Role } from './people';

export type CrewKey = 'me' | 'a' | 'b' | 'c';
export type Spot = 'weights' | 'bench' | 'dice' | 'tap' | 'court' | 'steps';
/** One of the men who stand in the yard. `pid` when he is somebody the city knows; the rest are names inside and nothing else. */
export interface Pal { id: number; n: string; pid?: number; boss?: boolean; back?: number }
export interface Crew { men: Pal[]; car?: string; grudge: Partial<Record<CrewKey, number>>; owed?: number }

export interface HourMan { id: number; n: string; c: CrewKey; at: Spot | 'gone'; was?: Spot | 'gone'; boss: boolean; hurt: boolean }
export interface Intent { c: CrewKey; k: 'take' | 'hit'; men: number[]; p?: Spot; t?: number; vs?: CrewKey }
export interface HourEvent { t: string; c?: 'good' | 'bad' | 'warn' | 'shot' | 'dim'; p?: Spot; hit?: number }
export interface HourOver { k: 'bell' | 'shot' | 'down'; by?: CrewKey; n: number; keys: boolean; text: string[] }
export interface Hour {
  r: number; round: number; orders: number; cartons: number; strikes: number; blind: boolean; men: HourMan[]; held: Record<Spot, CrewKey | null>;
  grudge: Record<CrewKey, Partial<Record<CrewKey, number>>>; told: Partial<Record<CrewKey, 1>>; owed: Partial<Record<CrewKey, 1>>; pact?: CrewKey;
  intents: Intent[]; log: HourEvent[]; lost: number[]; undo: string[]; said: number; sung?: Record<string, number>; over?: HourOver; why: string; sought?: CrewKey; heard?: number; league?: CrewKey[];
}

/** The rooms he can come to hold, by their key as a section of the prison, and his share of what they bring. */
export type Room = 'mess' | 'laundry' | 'commissary';
export type Feeling = 'owes' | 'paid' | 'scared';
export interface Keeper { role: Role; n: string; want: string; st?: Feeling; warm: number; chair?: boolean; sore?: number; told?: string; since: number }
export interface Fix {
  goal: Goal; day: number; due: number; left: number; q: number; step: number; phase: 'week' | 'night' | 'end' | 'done';
  used: Role[]; news: string; at?: Role | 'stairs'; opts?: { key: string; label: string; hint: string; block?: string }[]; snag: string; x: string; g: string; b: string; lines: string[]; out: string[]; won?: boolean;
}
export interface Pen {
  stint: number; crews: Record<CrewKey, Crew>; held: Record<Spot, CrewKey | null>; smokes: number; keepers: Keeper[]; fix?: Fix; did: Partial<Record<Goal, number>>; hour?: Hour;
  /** Who plays what: the business and the bad days. `wake`: stop and ask when his life is in it. */
  biz: 'me' | 'auto'; danger: 'me' | 'auto'; wake: boolean; asked?: boolean;
  /** He said “not this month”: the month from which he may be asked again. And the day on which somebody last called him out into the yard. */
  rest?: number; called?: number;
  month: number; lastYard: number; walked: number; nid: number; log: { d: number; t: string }[]; sought?: number; favour: boolean; rooms: Partial<Record<Room, number>>; keys?: number; menu: Goal[];
  /** Who has had the chair on visiting day, and how often home has been sent away in a row; whether he has been told what is coming; the hole. */
  visits?: Partial<Record<'home' | 'law' | 'old' | 'mind', number>>; missed?: number; minded?: boolean; heard?: boolean; dark?: number; voice?: number;
}
