// What a save keeps of a vigil: a night, or ten months, that he sits through by the hour. Ids, words and numbers, and nothing else.
import type { Cast } from '../../director';

export interface VigilV2 {
  /** Which one, whose it is, and the set piece that it belongs to, if there is one. */
  key: string; you: number; run?: number;
  /** Who is in it, and whatever else it has to remember, by name. What he hasn't found out is in here as well, and never on the page. */
  x: Cast;
  /** How far along the strip. */
  at: number;
  /** What's in front of him now, and which of its lines are said. */
  beat: string; dice: number;
  g: Record<string, number>;
  /** Whoever is there. */
  people: number[];
  /** What he has with him. */
  have: string[];
  /** What he has noticed, and about whom. */
  notes: { t: string; who?: number }[];
  /** What has happened so far, and what came of the last thing that he did. */
  log: string[]; came?: { t: string; good?: boolean };
  /** Every beat that he's been through and every answer that he's given: "door", "door:knock". */
  seen: string[];
  /** What came of it all, a line for each thing. */
  marks: string[];
  /** How it ended, what was said as it did, and that he has gone home since. */
  end?: string; last?: string; over?: boolean;
}
