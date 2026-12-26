// Is there a rule about it? Asked from all over, so it stands on its own.
import type { World } from '../types';
export const hasRule = (w: World, k: string): boolean => !!w.rules?.some((x) => x.k === k && x.until > w.day);
