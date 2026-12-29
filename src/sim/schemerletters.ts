// What it is like to be on the wrong end of a schemer (see schemers.ts): somebody has put a story about the player in the boss's
// ear, somebody has told the player's work as his own, or a friend has come with something that another man is supposed to have
// said. In the first the name is not given, and in the last it may not be true. Finding out is what brings a schemer into the open.
import { raise } from './events';
import { slyHooks } from './schemers';
import type { Person } from './types';
import { remember, skill, type Ctx } from './world';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const up = (p: Person, n: number) => { p.standing = clamp(p.standing + n, 0, 100); };

export const findOdds = (c: Ctx, by: Person) => clamp(0.42 + (skill(me(c), 'cunning') - skill(by, 'cunning')) * 0.035, 0.12, 0.85);
export const denyOdds = (c: Ctx) => clamp(0.4 + (skill(me(c), 'presence') - 7) * 0.035 + (me(c).standing - 30) / 250, 0.15, 0.85);
export const roomOdds = (c: Ctx, by: Person) => clamp(0.5 + (skill(me(c), 'presence') - skill(by, 'presence')) * 0.035, 0.15, 0.85);
/** The story sticks: less of a name, and a boss who looks at him differently. */
export const sticks = (c: Ctx, boss: Person | undefined, n = 1) => { up(me(c), -3 * n); if (boss) remember(c.w, boss.id, me(c).id, { kind: 'slight', act: 'heard_worse', w: 8 * n }); };

export function wireSchemers() {
  slyHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
}
