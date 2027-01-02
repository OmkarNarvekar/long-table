// Where a thing goes in a portrait. One thing to a place: he can only hold one thing in one hand, and there's one nail on each side of his head.
import type { Sort } from './types';
export type Spot = 'coat' | 'suit' | 'hat' | 'neck' | 'lapel' | 'eyes' | 'smoke' | 'hair' | 'beard' | 'left' | 'right' | 'one' | 'other';
/** left, right: on the wall, or through the window. one, other: in his hands, or at his elbow. */
export const SPOT: Partial<Record<Sort, Spot>> = { coat: 'coat', suit: 'suit', hat: 'hat', neck: 'neck', lapel: 'lapel', eyes: 'eyes', smoke: 'smoke', hair: 'hair', beard: 'beard', art: 'left', place: 'left', room: 'right', car: 'right', watch: 'one', beast: 'one', drink: 'one', ring: 'other', gun: 'other', tool: 'other' };
/** Places that several sorts share, so that there's something to choose. */
export const SHARED: Spot[] = ['left', 'right', 'one', 'other'];
/** Nobody has his picture taken with one of these unless he asks to. */
export const SHY: Sort[] = ['gun', 'tool'];
