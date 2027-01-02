// What a save keeps about supply lines: which of the player's places send to which, and who carries it. Ids, days and numbers.
import type { LineWay } from '../data/links';

/** What lies between one place and the next. */
export interface Joint {
  since: number;
  /** Months it has worked without a break. */
  run: number;
  /** Whoever carries it. */
  who?: number;
}
export interface SupplyLine {
  id: number; since: number;
  /** The places, by number, from whoever sends first to whoever sells last. */
  v: number[];
  /** One fewer than the places. */
  j: Joint[];
  way?: LineWay;
  /** Something has made it better or worse for a time. */
  mood?: { until: number; n: number; why: string };
  /** Everything on one truck: which place it has got to, and what it is worth there. */
  load?: { at: number; worth: number; stake: number; said: string[] };
  /** The day that another can go down it. */
  rest?: number;
  /** It was said, in an old save, that people talk about it. */
  famed?: string;
}
/** A name that one of his lines has, or had: how many months of it there are, the best that it got to, and when it can make its move again. */
export interface NameBook { m: number; best: number; since: number; next?: number }
export interface Supply { lines: SupplyLine[]; next: number; /** Places that came off a line, and that he may not have the eyes for by themselves. */ loose?: number[] }
