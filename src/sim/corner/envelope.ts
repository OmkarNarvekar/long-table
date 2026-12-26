// The envelope. What goes up out of the player's places used to go by itself; now he can fill it as he likes. Leave it alone and
// it goes up whole, as it always did. What he keeps goes into a stash that nobody knows about, and pays for whatever the old man
// would forbid. The old man counts, sooner or later.
import type { Outfit, World } from '../types';
import type { Ctx } from '../world';
import type { Corner } from './types';

export type Give = Corner['env']['give'];
export const GIVE: Record<Give, { label: string; hint: string; up: number }> = {
  extra: { label: 'More than he asked for', hint: 'A quarter again, out of your own pocket. It buys cover, and he gets used to it. The other earners will hate you.', up: 1.25 },
  all: { label: 'All of it', hint: 'What he is owed, to the dollar. He thinks better of you, slowly.', up: 1 },
  less: { label: 'A little light', hint: 'A fifth stays with you, where nobody can see it. He might not notice for years.', up: 0.8 },
  half: { label: 'Half', hint: 'Half stays with you. He will notice.', up: 0.5 },
};
/** What goes up, from what was asked. Called for each of his places as the month is counted (street.ts). */
export function envelope(w: World, o: Outfit, asked: number): number {
  const k = w.player.corner, pl = w.people[w.player.charId];
  if (!k || w.player.auto || o.boss === pl.id || o.id !== pl.outfitId || asked <= 0) return asked;
  const e = k.env;
  e.due += asked;
  const extra = e.give === 'extra' && pl.wealth > asked, n = Math.round(asked * (e.give === 'extra' && !extra ? 1 : GIVE[e.give].up));
  e.gave += n;
  if (n > asked) { pl.wealth -= n - asked; return n; }
  e.stash += asked - n;
  return n;
}
export type { Ctx };
