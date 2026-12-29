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
export interface ScenesV2 { open: RunV2[]; told: Record<string, number>; last?: number; /** The day that anybody first looked. */ since?: number }
