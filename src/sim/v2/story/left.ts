// What was never answered, by whoever had the house before him, and is waiting for him with the furniture.
import { free, type World } from '../kit';
import type { AnsweredV2 } from './types';

export const leftTo = (w: World): AnsweredV2[] => (w.v2?.story?.done ?? []).filter((d) => d.left && d.you !== w.player.charId && w.day - d.day < 25 * 365 && free(w, w.people[d.who]));
