// What a save keeps about the story that is making itself: the few people it is about, and the questions that are open.

/** Somebody the story is about. */
export interface LeadV2 { id: number; since: number; /** Letters that they have been in since. */ n: number }
/** One letter that had to do with a question: what it was headed, and what he said. */
export interface BeatV2 { day: number; t: string; a?: string; /** One of the question's own, and not something else with the same person in it. */ own?: boolean }
export interface AskedV2 {
  /** The run that tells it (scenes/). */
  run: number;
  story: string; who: number; other?: number; since: number;
  /** The two scenes it came out of, or what it was that made somebody ask. */
  from?: [string, string]; why: string;
  /** The question, in words, for whoever inherits it. */
  ask: string;
  log: BeatV2[];
}
/** One that has been answered. `left`: it never was, because he died or it was let lie, and somebody may inherit it. */
export interface AnsweredV2 { story: string; who: number; you: number; since: number; day: number; ask: string; line?: string; left?: boolean }
export interface StoryV2 {
  you: number; since: number;
  leads: LeadV2[];
  open: AskedV2[];
  done: AnsweredV2[];
  /** The day that the last one was opened. */
  last?: number;
  /** The memories that have been brought up, by who has them, and the last day that one was. */
  echo?: Record<number, { m: number[]; d: number }>;
}
