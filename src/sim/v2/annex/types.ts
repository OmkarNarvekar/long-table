// What a save keeps about the office over the umbrella shop.
export interface Line { d: number; t: string }
export interface AnnexV2 {
  /** Whoever comes to see him, for as long as that person has the job. */
  contact: number; since: number;
  /** Caught at something, or asked because of how he didn't get caught. */
  how: 'caught' | 'asked' | 'knew';
  /** How it stands between them. */
  stands: 'new' | 'working' | 'even' | 'cool';
  /** Doors that they'll open for him, and haven't yet. */
  owed: number;
  /** What he has done for them. */
  did: number;
  /** The last day that they asked him for something (asks.ts). */
  asked?: number;
  /** What they've written down about him, and what he has on them. */
  file: Line[]; on: Line[];
  /** The player's side of it, over eighty years (long/). */
  long?: LongV2;
}
/** What he does about them, one part for each idea in `long/`. */
export interface LongV2 {
  /** Whose name is on the drawer, and everybody's who had it before, the newest last. */
  of: number[];
  /** The last day that one of the long ones began, so that they come years apart. */
  last?: number;
  /** The doors that he has asked for, with the day. Other people remember the same days. */
  doors: { key: string; d: number }[];
  /** Who used to come, and doesn't any more. */
  old: number[];
  /** Somebody young of his, whom they wrote down before he had thought of it. */
  seen?: { who: number; d: number; t: string };
  inside?: InsideV2;
  book?: BookV2;
  /** Whom he has told, and who found out alone. */
  knows: { id: number; d: number; how: 'told' | 'found' }[];
  /** Somebody has something to ask him, and will, on this day. */
  ask?: { who: number; d: number };
  /** The police and the Annex are in each other's way, until this day. */
  two?: { tec: number; until: number; last: number };
  /** They were shown the door, and things are slow. `over`: how that ended. */
  slow?: { since: number; over?: string };
  /** The cup in his kitchen. They hang it on the wrong hook, every time. On the right one, it's a goodbye. */
  cup?: 'right' | 'gone';
  /** Somebody retired, and gave him a clock that doesn't go. */
  clock?: boolean;
  /** Everybody in the family has the same good umbrella. */
  umbrellas?: boolean;
  /** The next one has been told in writing what he's owed. */
  promised?: boolean;
  /** Somebody has tried to be rid of him, once. */
  closed?: number;
  /** He has had dinner with people who decide things. The one of his who got a chair out of it. */
  dined?: number; seat?: { who: number; d: number };
}
/** One of his own, on the way to working there, or there already (long/inside.ts). */
export interface InsideV2 {
  who: number;
  /** Who sent them, and when. */
  by: number; since: number;
  /** 1 at the university, 2 has sent the form, 3 has the umbrella, 4 is trusted, 5 has the drawer. */
  step: number;
  /** The first day that the next thing could happen. */
  next: number;
  /** What was said, at each step: { case: 'truth', form: 'none' }. */
  so: Record<string, string>;
}
/** What he writes down himself (long/book.ts). */
export interface BookV2 {
  since: number; lines: Line[];
  /** In his own kitchen, with somebody, or in a place. */
  at: 'home' | 'with' | 'place'; who?: number; place?: number;
  /** Since this day it hasn't been where he left it. */
  moved?: number;
  /** They read it on Fridays, and he knows. */
  read?: boolean;
  /** There's a line in it that isn't true. */
  lie?: number;
  /** They know that there is one. The last page that he sent them, and the last line that he wrote for them to find. */
  known?: boolean; sent?: number; fed?: number;
  /** It has kept him alive once, and can't again. */
  spent?: boolean;
}
