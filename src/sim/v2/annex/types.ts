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
}
