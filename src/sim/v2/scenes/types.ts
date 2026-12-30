// What a save keeps about the set pieces: the ones that are going on, and when each was last told.
import type { Cast } from '../../director';

export interface RunV2 {
  id: number; story: string;
  /** Whose story it is. An heir doesn't inherit the middle of one. */
  you: number;
  /** Who and what is in it so far. */
  cast: Cast;
  /** The chapter that was told last, and the one that comes next, with its day. */
  at?: string; next?: string; day: number;
  /** Every answer so far, as "chapter:answer". Later chapters look back at them. */
  said: string[];
  /** Things that happen on a day by themselves, whether anybody writes to the player about them or not. */
  due: { deed: string; day: number }[];
  /** How it ended, when something that is due still has to happen. */
  over?: string;
}
/** One that's over: who was in it, what he said, and how it might be told later. Other stories look back at these. */
export interface PastV2 {
  story: string; day: number; ending: string; said: string[]; cast: Cast;
  /** Whose life it was in. */
  you: number;
  /** One sentence, in the past tense, for a book, a hearing or a table of old men. */
  line?: string;
}
export interface ScenesV2 {
  open: RunV2[]; told: Record<string, number>; last?: number; /** The day that anybody first looked. */ since?: number;
  /** The last day that a small one began. */
  small?: number;
  past?: PastV2[];
}
