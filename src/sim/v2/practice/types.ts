// What a save keeps about somebody who practises law: who is waiting, what is being written, what has been signed, and what he has been told.
export interface CallerV2 { id: number; kind: 'paper' | 'case'; paper?: string; who: number; other?: number; fee: number; until: number; t: string; job?: number; did?: number; years?: number; hood: number; words: Record<string, string> }
/** Something that will happen to an agreement one day. `at` is the day; a will waits for a death instead. */
export interface ComingV2 { key: string; at: number; done?: boolean; /** It could have, and it won't. */ never?: boolean }
export interface DealV2 {
  id: number; paper: string; client: number; other: number; foe: number; words: Record<string, string>; stake: number;
  /** By head: which line is in it. */
  lines: Record<string, string>; hard: number; signed: number; until: number; coming: ComingV2[]; past: { d: number; k: string; how: Outcome }[]; clerk?: boolean;
}
export type Outcome = 'held' | 'argued' | 'settled' | 'lost';
export interface SaidV2 { by: 'foe' | 'you' | 'nar' | 'client'; t: string; mood?: string }
/** One afternoon with a table in it. What is coming, and how much the other side minds, never leave the sim. */
export interface TableV2 {
  id: number; paper: string; client: number; other: number; foe: number; words: Record<string, string>; fee: number; stake: number;
  stage: 'table' | 'copy' | 'over'; lines: Record<string, string>; settled: string[]; patience: number; full: number; minds: Record<string, number>;
  nature: string; asks: number; asked: string[]; heard: { by: string; t: string }[]; coming: string[]; said: SaidV2[]; sweet?: boolean;
  /** The fair copy, if a word in it has changed. */
  slip?: { head: string; line: string; seen?: boolean }; first: boolean; ends?: string; gains?: string[]; signed?: boolean;
}
/** The day that somebody comes back with it. */
export interface ReadingV2 { id: number; deal: number; trouble: string; stage: 'read' | 'mercy' | 'over'; tries: number; laid: string[]; says: SaidV2[]; how?: Outcome; line?: string; ends?: string; gains?: string[] }
export interface ChairV2 { id: number; lean: number; plain: string; more: string; asked?: boolean; home?: boolean }
/** Nine people from the city, of whom six will sit. */
export interface PanelV2 { id: number; docket: number; who: number; chairs: ChairV2[]; asks: number; homes: number; stage: 'pick' | 'over'; ends?: string; reached?: number }
/** Something that a client said with the door shut. */
export interface ToldV2 { id: number; by: number; about: number; t: string; d: number; used?: number }
export interface FoeV2 { id: number; nature: string; met: number; won: number; lost: number }
export interface PracticeV2 {
  since: number; who: number; name: number; bar: number; small: number;
  waiting: CallerV2[]; deals: DealV2[]; table?: TableV2; reading?: ReadingV2; panel?: PanelV2; told: ToldV2[]; foes: FoeV2[];
  clerks: { id: number; craft: number }[]; family?: { outfit: number; boss: number; since: number; trust: number; fee: number };
  seen: string[]; had: Record<string, number>; held: number; read: number; log: { d: number; t: string }[];
  reached: { id: number; d: number; for: number }[];
}
