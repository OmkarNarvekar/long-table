// What the three police stories share (threads/file.ts, threads/squad.ts, threads/blue.ts): how long before one of a kind may come
// round again. The stories are arcs of the Threads engine; only this part belongs to the Department.
import type { ThreadKind, World } from '../types';

/** None of this kind is running, and it has been long enough since the last. */
export function threadReady(w: World, kind: ThreadKind): boolean {
  return !(w.threads ?? []).some((t) => t.kind === kind && !t.done) && (w.player.cool?.[`farc:${kind}`] ?? 0) <= w.day;
}
export function startThreadCool(w: World, kind: ThreadKind, years: number) { (w.player.cool ??= {})[`farc:${kind}`] = w.day + Math.round(years * 365.25); }
