// What a piece of writing takes for granted about the player, and whether it is so. "Your capo" needs a capo, "the capos" need an
// outfit that has some, "your men" need men. Nobody has to declare any of it: the needs are read off the words themselves, so a
// letter written tomorrow is held to them as well. What there is to need is said in directors/outfitfacts.ts and directors/familyfacts.ts.
// A letter asks before it goes out (directors/letter.ts), the Corner's table asks before it deals a story, and `npm run check:letters`
// asks about everything the game writes.
import { fact, FACTS, look } from './director';
import type { World } from './types';
import './directors/outfitfacts';
import './directors/familyfacts';

/** What the words need and he hasn't got. Nothing, if it can be said to him. */
export function wants(w: World, text: string): string[] {
  const said = FACTS.filter((f) => f.words?.test(text)); if (!said.length) return [];
  const l = look(w); return l ? said.filter((f) => !f.holds(w, l)).map((f) => f.name) : [];
}
export const fits = (w: World, text: string) => wants(w, text).length === 0;
/** Is one of them so? For a scene that has to know before it is told. */
export const holds = (w: World, key: string): boolean => fact(key).holds(w);
