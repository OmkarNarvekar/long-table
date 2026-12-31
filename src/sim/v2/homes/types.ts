// Where people live, as the save keeps it (`w.v2.homes`). The neighbourhood itself is `Person.hood`, which the war, the Corner, the map and the
// work already read. This is only what goes with it: who has a bed at the player's, who has said that they'll come, and who has moved.
export interface Removal { id: number; d: number; from: number; to: number; why: string; ours: boolean }
export interface HomesV2 {
  /** Everybody who sleeps in the player's spare room. */
  bunk: number[];
  /** Who has said that they'd come, and to which neighbourhood. */
  coming: Record<number, number>;
  /** The day each of them last moved, so that nobody lives out of a suitcase. */
  since: Record<number, number>;
  /** The day each of them last said no to the player. */
  no: Record<number, number>;
  /** One of the player's own who would like to live somewhere else, until it's settled. */
  going?: { id: number; to: number; why: string; d: number };
  /** Who has a reason to move, where to, and how many months it has been so. */
  packing: Record<number, { to: number; n: number }>;
  moves: Removal[];
  /** When a letter about any of it last came. */
  last?: number;
}
/** One thing that weighs with somebody who is asked to move, for or against. */
export interface Weight { t: string; n: number }
export interface Mind { ans: 'yes' | 'bed' | 'no'; n: number; notes: Weight[]; word: string }
