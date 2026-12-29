// A small savings bank: whose money it is, who has borrowed it, and one day with a line outside.
import type { LifeV2 } from '../types';
export type Truth = 'sound' | 'brave' | 'thin' | 'bent';
export interface SaverV2 { id: number; sum: number; since: number }
export interface AskV2 { n: number; id: number; key: string; sum: number; truth: Truth; until: number; asked: string[] }
export interface LoanV2 { n: number; id: number; key: string; sum: number; left: number; pays: number; truth: Truth; since: number; late: number; /** Somebody else signed as well. */ with?: number; /** Paid off, gone, or let go. */ end?: 'paid' | 'gone' | 'let'; ended?: number; good?: boolean }
export interface TurnedV2 { id: number; key: string; truth: Truth; d: number }
/** Tuesday morning. */
export interface MorningV2 { room: number; asks: AskV2[]; left: number; at?: number; heard: { n: number; topic: string; t: string }[]; done: { n: number; how: 'lent' | 'signed' | 'no'; with?: number; t: string }[] }
export interface HeadV2 { id: number; sum: number; fear: number; /** How many people listen to them. */ loud: number; why: string; /** Why they might believe him: what he's done for them. */ warm: number }
/** The day that everybody wants it back. */
export interface RunV2 { minute: number; cash: number; owed: number; calm: number; line: HeadV2[]; behind: number; tricks: string[]; vans: { at: number; sum: number; t: string }[]; said: string[]; served: number; sent: number; last?: { id: number; how: string }; cause: string; first: number; end?: { k: 'open' | 'shut' | 'broke'; t: string; marks: string[] } }
export interface BankV2 extends LifeV2 {
  bank: string; vault: number; savers: SaverV2[]; /** Everybody else's, in one figure. */ rest: number; loans: LoanV2[]; asks: AskV2[]; turned: TurnedV2[]; pays: 'little' | 'usual' | 'plenty'; nerves: number; n: number; helped: number; lost: number; suitcase?: { outfit: number; boss: number; sum: number };
  morning?: MorningV2; run?: RunV2;
}
