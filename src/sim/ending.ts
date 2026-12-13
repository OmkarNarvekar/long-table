// How the book closes. The hundred years end on the first of January, 2020; a house can end sooner, when the last of
// the name is dead. Nothing here changes an outcome: it keeps the line of the chair, and notes the day the book
// is full so the clock can stop and the last chapter can be read.
import { dayOf } from './calendar';
import type { World } from './types';
import { isAlive } from './world';

/** The first of January, 2020: the last of the eight eras ends with the year before. */
export const END_DAY = dayOf(2020);

/** Who has held the chair, in order. Cheap enough to run every day, so it catches every way the chair can change hands. */
export function trackLine(w: World) {
  const id = w.player.charId;
  const line = (w.player.line ??= []);
  const last = line[line.length - 1];
  // someone is playing on after the house had ended: the book is open again
  if (w.ended?.kind === 'house' && isAlive(w.people[id])) w.ended = undefined;
  if (last?.id === id) return;
  if (last && last.to === undefined) last.to = w.day;
  line.push({ id, from: w.day });
}

/** The day the hundred years are up, once. */
export function checkEnd(w: World) {
  if (!w.ended && w.day >= END_DAY) w.ended = { day: w.day, kind: 'century' };
}

/** The last of the name is dead. */
export function endHouse(w: World) {
  if (w.ended?.kind !== 'house') w.ended = { day: w.day, kind: 'house' };
}
