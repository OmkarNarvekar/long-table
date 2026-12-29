// A union hall over a barber's: who stands for how many, what's in the tin, and one strike, a week at a time.
import type { LifeV2 } from '../types';
/** One of the people whom the others listen to. Each stands for so many at the same place. */
export interface LeadV2 { id: number; n: number; nerve: number; hungry: number; want: string; /** The office has been talking to them. */ got?: number }
export interface WorksV2 { n: number; kind: string; name: string; owner: number; nature: string; leads: LeadV2[]; sore: number; signed?: number; terms: string[]; hood: number; strikes: number; shut?: number }
export interface WeekV2 { week: number; works: number; tin: number; soup: 'full' | 'half' | 'none'; /** How much longer he can stand it. Never leaves the sim. */ last: number; most: number; offer?: { pay: number; key: string; t: string }; evenings: number; seen: number[]; out: number[]; lies: number; said: string[]; blow?: { key: string; who?: number }; had: string[]; clue: string; ask: string; heard: number; hurt: number; fouled?: boolean; meeting?: string; end?: { k: 'won' | 'met' | 'broke' | 'ruined'; t: string; marks: string[] } }
export interface HallV2 extends LifeV2 { union: string; tin: number; n: number; works: WorksV2[]; now?: WeekV2; won: number; lost: number; friend?: { outfit: number; boss: number; since: number }; blacklisted: number[] }
