// The pages of v2 name people by number. Before a page leaves, everybody on it is looked up once, so that the screens can draw
// faces and link names without asking again.
import type { PersonRef } from '../viewtypes';
import { intelOn, ref } from '../view';
import type { World } from '../types';

const KEYS = new Set(['id', 'who', 'boss', 'cons', 'under', 'leader', 'of', 'from', 'by', 'dead', 'behind', 'a', 'b', 'carrier', 'dad', 'named', 'pencil', 'for', 'about', 'other']);
export type Page<T> = T & { refs: Record<number, PersonRef> };
export function named(w: World, page: unknown): unknown {
  if (!page || typeof page !== 'object' || Array.isArray(page)) return page;
  const ids = new Set<number>();
  const walk = (x: unknown, key: string) => {
    if (typeof x === 'number') { if ((KEYS.has(key) || key === '[]') && w.people[x]) ids.add(x); return; }
    if (Array.isArray(x)) { for (const y of x) walk(y, typeof y === 'number' ? '[]' : key); return; }
    if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, k);
  };
  walk(page, '');
  const refs: Record<number, PersonRef> = {}; // a man who is standing in front of you has a face, whatever else you know of him
  const here = (page as { inRoom?: (number | undefined)[] }).inRoom;
  for (const id of ids) refs[id] = ref(w, w.people[id], undefined, here?.includes(id) ? Math.max(1, intelOn(w, id).level) : undefined);
  return { ...page, refs };
}
