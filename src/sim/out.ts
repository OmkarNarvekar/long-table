// Men are in one place at a time. A man who is out on the player's work is not minding his place, and is not free for anything else.
// Kept apart from the jobs and the operations, so that the street can read it without pulling either in.
import { doorHelp } from './house';
import type { Job, Venue, World } from './types';

/** How much a guard adds to the defence of a place, or softening it up takes off. */
export const GUARD = 6;
/** What a place makes while the man who runs it is out on other work. */
export const UNMINDED = 0.7;

/** The operations that take men out of doors. */
const STREET: ReadonlySet<string> = new Set(['takeover', 'shakedown', 'hit', 'hijack', 'bombing']);

/** Everybody who is out, on anybody's work: the men on a move, the men on the player's jobs, and the men other outfits have away on
 *  theirs. Errands are over by the next night and do not count, and nor does the job that is asking. */
export function outNow(w: World, but?: Job): Set<number> {
  const out = new Set<number>();
  const mine = w.people[w.player.charId]?.outfitId;
  for (const op of w.ops) if (!op.done && (op.parts || (op.outfit !== mine && STREET.has(op.kind)))) { for (const id of op.team) out.add(id); if (!op.parts) out.add(op.leader); }
  for (const [id, x] of Object.entries(w.outs ?? {})) { if (x.from <= w.day && x.until > w.day) out.add(Number(id)); }
  for (const j of w.jobs ?? []) if (j !== but && j.player && !j.done && j.started !== undefined && (j.due ?? 0) - j.started > 3) for (const id of j.crew) out.add(id);
  return out;
}
export const isOut = (w: World, id: number): boolean => outNow(w).has(id);

/** Another outfit's men go off to work, and are not back for a week or three. */
export function sendOut(w: World, ids: number[], from: number, until: number, hood: number) {
  const s = (w.outs ??= {});
  for (const id of ids) if (id !== w.player.charId) s[id] = { from, until, hood };
}
export function outsMonthly(w: World) { for (const [id, x] of Object.entries(w.outs ?? {})) if (x.until <= w.day) delete w.outs![Number(id)]; }

/** What the state of a place does to somebody who comes for it. */
export function groundDef(w: World, v: Venue, by: number): number {
  return ((v.guardUntil ?? 0) > w.day ? GUARD : 0) - (v.weak && v.weak.by === by && v.weak.until > w.day ? GUARD : 0) + doorHelp(w, v) + wallHelp(v);
}
/** What is built into it: a steel door, a gun under the counter, somebody asleep upstairs, a buzzer. */
function wallHelp(v: Venue): number { const f = v.book?.fit; return f ? (f.includes('steel') ? 3 : 0) + (f.includes('gun') ? 5 : 0) + (f.includes('upstairs') ? 2 : 0) + (f.includes('buzzer') ? 1.5 : 0) : 0; }
