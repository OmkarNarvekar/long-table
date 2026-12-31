// What a save keeps about a gang that has sat down with a bigger outfit to talk about going in with it.
export type Place = 'associate' | 'soldier' | 'capo';
/** Everything that is on the table at once. */
export interface Terms {
  place: Place;
  /** How many of his men are made on the day, besides any who were made already. */
  made: number;
  /** How many of his places stay in his own hands. The rest are given to other people to run. */
  keep: number;
  /** His men stay with him, instead of being shared out. A crew of his own is always his. */
  crew: boolean;
  /** How much of the box goes to them, in the hundred. */
  box: number;
  /** What his crew sends up, in the hundred. Only a capo has a rate of his own. */
  cut: number;
  /** Years on probation, before any of them has a vote. */
  years: number;
}
/** What the man across the table would sooner have than anything else: asking for it costs more, and giving it counts for more. */
export type Soft = 'money' | 'places' | 'names' | 'time';
export type ArgKey = 'ask' | 'men' | 'other' | 'friend' | 'quiet';
export interface Line { by: 'you' | 'him' | 'room'; t: string; good?: boolean }
export interface JoiningV2 {
  to: number; who: number; via: 'asked' | 'lunch'; since: number;
  stage: 'talking' | 'agreed' | 'over';
  /** How much more of this he will sit through, 0 to 100. */
  mood: number;
  round: number;
  /** What has been said for them so far, on top of what they bring. */
  said: number;
  /** What he thinks of them that he won't say. The page never shows it. */
  luck: number;
  soft: Soft; knows?: boolean;
  used: ArgKey[];
  last?: Terms;
  /** What he has offered. It stands until somebody gets up. */
  his?: Terms;
  log: Line[];
  /** What was agreed, written down for the last page. */
  deal?: string[];
}
