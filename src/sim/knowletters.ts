// Letters about what men know and who is talking: a man in a cell who was on your jobs, one who feels cheated and has worked out what
// it is worth, a detective who knows too much about one night; the squad being got together downtown; and the boy from a street
// that thinks well of you. Registered at startup (see wire.ts).
import { raise } from './events';
import type { Person } from './types';
import { type Ctx } from './world';
import { knowHooks, whatHeKnows } from './knows';
import { brewHooks } from './brew';
import { moodHooks } from './mood';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
/** All he has on the player is that the player told him to. */
export const sentOnly = (c: Ctx, m: Person): boolean => { const xs = whatHeKnows(c.w, m, me(c).id); return xs.length > 0 && xs.every((x) => !x.men.includes(me(c).id)); };

export function wireKnows() {
  knowHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  brewHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  moodHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
}
