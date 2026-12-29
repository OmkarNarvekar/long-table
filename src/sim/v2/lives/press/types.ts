// A newspaper at night: what has come in, who has been rung, what they said and who told them, and every front page that he's made.
import type { LifeV2 } from '../types';
/** Something that has come in and might be a story. The cast are people who live here. */
export interface TipV2 { n: number; key: string; since: number; cast: Record<string, number>; hood: number; /** Which killing, if it's a real one. */ dead?: number }
export interface SaidV2 { who: string; f: string; t: string; how?: string }
export interface NightV2 { tip: TipV2; left: number; all: number; said: SaidV2[]; dry: string[]; last?: { who: string; t: string }; known: string[]; mouth: boolean; friend?: boolean; side?: 'asked' | 'offered'; money?: number; held?: boolean; end?: { page: FrontV2; t: string; marks: { good: boolean; t: string }[] } }
export interface FrontV2 { n: number; d: number; head: string; lines: string[]; under: string[]; hood: number; good: boolean; sold: number; wrong?: string }
export interface PressV2 extends LifeV2 { paper: string; rival: string; editor: number; sold: number; tips: TipV2[]; n: number; now?: NightV2; pages: FrontV2[]; friends: number[]; foes: { id: number; d: number; head: string }[]; wrong: number; right: number; used: string[] }
