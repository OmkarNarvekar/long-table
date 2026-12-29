// What the ways in are brought with: nothing. They are only ever told to whoever has just been built by that way in, so each sample
// builds him, as paths.ts does when a life is begun, and leaves him as the player.
import type { Cast } from '../../sim/director';
import { heritagesFor, placePlayer, type PathKey } from '../../sim/paths';
import type { Person } from '../../sim/types';
import type { Ctx } from '../../sim/world';
import { yearOf } from '../../sim/calendar';

const way = (path: PathKey) => (c: Ctx, _p: Person, n: number): Cast => {
  const all = heritagesFor(yearOf(c.w.day));
  placePlayer(c, { path, heritage: all[n % all.length] });
  return {};
};
const PATHS: PathKey[] = ['soldier', 'street', 'born', 'married', 'godson', 'recognised', 'professional', 'boat', 'inside', 'defector'];
export const BROUGHT = Object.fromEntries(PATHS.map((k) => [`pl_${k}`, way(k)]));
