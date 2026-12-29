// Something that is true of the player or isn't: he has men, he has a son. Whoever looks after that side of the game says what its facts are.
import type { Person, World } from '../types';

/** One look at the player. What it costs to find out is found out once a look (see `once`). */
export interface Look { w: World; p: Person }

export class Fact {
  constructor(readonly name: string, private readonly so: (l: Look) => boolean, /** The words that take it for granted, for letters that don't say what they need. */ readonly words?: RegExp) {}
  holds(w: World, l = look(w)): boolean { return !!l && this.so(l); }
}
export const look = (w: World): Look | undefined => { const p = w.people[w.player.charId]; return p && { w, p }; };
/** Works something out the first time that it is asked for in a look, and remembers it for the rest of that look. */
export function once<T>(f: (l: Look) => T): (l: Look) => T {
  const had = new WeakMap<Look, { is: T }>();
  return (l) => { let x = had.get(l); if (!x) had.set(l, x = { is: f(l) }); return x.is; };
}

export const FACTS: Fact[] = [];
export function addFacts(...xs: Fact[]) { FACTS.push(...xs); }
export function fact(name: string): Fact {
  const f = FACTS.find((x) => x.name === name);
  if (!f) throw new Error(`facts: nothing is called "${name}"`);
  return f;
}
