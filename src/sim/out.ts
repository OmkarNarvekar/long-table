// Men are in one place at a time. A man who is out on the player's work is not minding his place, and is not free for anything else.
// Kept apart from the jobs and the operations, so that the street can read it without pulling either in.
import type { Venue, World } from './types';

/** How much a guard adds to the defence of a place, or softening it up takes off. */
export const GUARD = 6;
/** What a place makes while the man who runs it is out on other work. */
export const UNMINDED = 0.7;

/** Everybody who is out: the men on the player's moves, and the men on the player's jobs. Errands are over by the next night and do not count. */
export function outNow(w: World): Set<number> {
  const out = new Set<number>();
  for (const op of w.ops) if (!op.done && op.parts) for (const id of op.team) out.add(id);
  for (const j of w.jobs ?? []) if (j.player && !j.done && j.started !== undefined && (j.due ?? 0) - j.started > 3) for (const id of j.crew) out.add(id);
  return out;
}
export const isOut = (w: World, id: number): boolean => outNow(w).has(id);

/** What the state of a place does to somebody who comes for it. */
export function groundDef(w: World, v: Venue, by: number): number {
  return ((v.guardUntil ?? 0) > w.day ? GUARD : 0) - (v.weak && v.weak.by === by && v.weak.until > w.day ? GUARD : 0);
}
