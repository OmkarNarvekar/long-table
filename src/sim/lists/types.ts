// What a save keeps about the people who pay: the shopkeepers on a round and the ones who owe. The list belongs to the place that they pay at,
// and only a place that the player runs himself has one (house.ts).

/** One name on a list. */
export interface Payer {
  who: number; since: number;
  /** How they feel about you, and how afraid of you they are, 0 to 100 each. */
  like: number; fear: number;
  /** A little, the usual, or all that they can bear. */
  ask: 0 | 1 | 2;
  /** Months in a row that they haven't paid. */
  late: number;
  /** How big a payer it is: 1 is an ordinary one. */
  can: number;
  /** A shopkeeper's shop, where it is one of the city's places. */
  spot?: number;
  /** What they still owe, in the money of 1920, and what it was for. */
  owed?: number; why?: string;
  /** It came out of the player's own pocket, and what comes off it goes back there. */
  lent?: 1;
  /** Nobody asks them for anything until this day. */
  off?: number;
  /** The day that you last went round, and the day that they began to talk to somebody with a notebook. */
  seen?: number; talks?: number;
}
export interface PayList {
  xs: Payer[];
  /** Whose list it is. It is kept while the place only ticks over, and torn up when somebody else has the place. */
  by?: number;
  /** How many there were to be had when it was begun, if that was fewer than an ordinary place lives off. */
  norm?: number;
  /** The ones who have left it, and the day that they could be asked again. */
  out?: { who: number; until: number }[];
  /** The last things that happened on it, newest last. */ log?: { d: number; t: string }[];
}
