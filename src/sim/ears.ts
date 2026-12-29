// Whoever is listening. The checks in src/headless put a listener here and are given every letter, every answer and every line of the
// chronicle at the moment that it is written, with the city as it stood. In the game nobody listens, and it costs nothing.
import type { ChronicleEntry, Decision, World } from './types';

export const ears: {
  letter?: (w: World, d: Decision) => void;
  answer?: (w: World, d: Decision, said: string) => void;
  line?: (w: World, e: ChronicleEntry) => void;
  /** A letter that could wait and was not true of the player: what it wanted. */
  refused?: (w: World, kind: string, wanted: string[]) => void;
} = {};
