// What a save keeps about the microphone: what was said, by whom, and who has been listening. Ids, keys, numbers and words.

/** How something was said. `plain`, one of the ways of not quite saying it, or `hand`: on paper, or out in the yard. */
export type HowV2 = string;
export interface SaidV2 {
  /** Which piece of business it was, and how it was said. */
  k: string; how: HowV2; t: string;
  /** Whoever it was said to, and whoever it was about. */
  man: number; who?: number; place?: number;
}
export interface MeetingV2 {
  room: number; men: number[]; insider?: number; items: { k: string; man: number; who?: number; place?: number }[];
  i: number; walks: number; said: SaidV2[]; heard?: { ok: boolean; t: string };
  /** Somebody has asked him to say it again: about which piece. */
  again?: { i: number; t: string }; asked?: boolean; over?: boolean;
}
/** One line that was performed for whoever is listening, and what they wrote beside it. */
export interface ScriptV2 { n: number; day: number; by: number; card: string; kind: string; t: string; note: string; who?: number; place?: number; acted?: boolean }
export interface CardV2 { id: number; card: string; kind: string; t: string; who?: number; place?: number }
export interface PlayV2 {
  room: number; men: number[]; told: number[]; insider?: number; knowsInsider?: boolean;
  stage: 'who' | 'evening' | 'after' | 'guess'; n: number; next: number;
  /** Do they believe it? 0 to 100. */
  faith: number;
  /** A real person with headphones on, and what sort of person that is. */
  ear: number; sort: string; guesses: string[]; guess?: string; right?: boolean;
  hand: CardV2[]; put: { id: number; by: number }[]; used: string[];
  script: ScriptV2[]; signs: { t: string; k: string }[]; leaks: number;
  /** Whoever the true things were about, and how much of it there is. */
  on?: number; weight: number; end?: 'rival' | 'even' | 'blown';
}
export interface HearingV2 {
  grade: number; lines: SaidV2[]; i: number; ready: boolean; accounts: Record<string, string>; jokes: number;
  believe: number; went: { t: string; n: number }[]; end?: 'won' | 'hung' | 'lost'; years?: number;
}
export interface TapeV2 {
  meeting?: MeetingV2; play?: PlayV2; hearing?: HearingV2;
  /** What there is on the reel: everything that he said at that table. */
  reel: SaidV2[];
  /** The day that he looked at somebody who wanted it said again. */
  looked?: number;
  /** How the last time in court went, until somebody has taken it in. */
  last?: 'won' | 'hung' | 'lost';
  /** He's reading the pages that somebody gave him on a bench. */
  pages?: boolean;
}
