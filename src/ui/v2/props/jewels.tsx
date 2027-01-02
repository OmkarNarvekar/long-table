// What they look like: watch, ring. The bench is jewels/bits.tsx, and the hands that they're seen on are hands.tsx.
import type { Props } from '../../props/kit';
import { RINGS } from './jewels/rings';
import { SMALL } from './jewels/small';
import { WATCHES } from './jewels/watches';
export const JEWELS: Props = { ...WATCHES, ...RINGS, ...SMALL };
