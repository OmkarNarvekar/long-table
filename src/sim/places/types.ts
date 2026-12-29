// What a save keeps about a place with a front and a back. An outfit's place has a racket, and may have a real shop put in front of it. An
// honest shop has its own state (the second edition), and may have a racket put behind it.
import type { RacketKind } from '../types';

/** The real shop in front of a place that an outfit holds. It is kept on the venue. */
export interface Shopfront {
  trade: string; since: number;
  /** Whoever stands behind the counter: somebody of the neighbourhood, with a clean name. */
  who?: number;
  /** Which of the trade's three ways it is run. */
  way: string;
  /** How many households buy there, and what people say about it, 0 to 100. */
  custom: number; name: number;
  /** The days it was raided and the licence was marked for it. */
  hits: number[];
  /** What it made last month. */
  net?: number;
}
/** What an honest shop has behind it. It is kept on the shop. */
export interface Back {
  racket: RacketKind; since: number;
  /** Attention, 0 to 100, as a place's own. */
  heat: number;
  hits: number[];
  earned?: number;
  /** The outfit whose street it is. It has a share, because it would have had one anyway. */
  share?: number;
  /** Nothing is on there until this day. */
  rests?: number;
}
