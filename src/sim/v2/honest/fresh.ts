// An honest life on its first morning, before there's a shop in it.
import type { World } from '../kit';
import type { HonestV2 } from './types';
export const fresh = (w: World): HonestV2 => ({ since: w.day, shops: [], sides: { city: 34, trade: 40, street: 34 }, supply: 1, credit: 22, table: { month: 0, asked: [], past: [] }, hands: [], had: {}, log: [] });
