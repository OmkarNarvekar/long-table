// What the Director has to be told about the house that it plays in. It has no opinion of its own about who is playing, where the player is,
// where things are put in front of him, or what one person is to another: whoever knows says so (directors/house.ts), and it only asks.
import type { World } from '../types';
import type { Ctx } from '../world';
import type { Cast } from './scene';

/** `nobody`: the game is running itself, and scenes settle themselves. `gone`: he is dead, and whoever comes next hasn't sat down.
 *  `away`: others answer for him, and nobody goes looking for something to ask him. */
export type Seat = 'here' | 'away' | 'gone' | 'nobody';

export interface House {
  seat(w: World): Seat;
  /** Everything that is in front of him and hasn't been dealt with, wherever that sort of thing is kept. */
  lying(w: World): readonly { kind: string; ctx: Cast }[];
  /** How much two people are to each other, for good or ill: 0 is strangers, 1 is as much as there can be. */
  between(c: Ctx, a: number, b: number): number;
}
