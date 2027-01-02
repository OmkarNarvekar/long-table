// What they look like: car, place. The coachwork is in garage/.
import type { Props } from '../../props/kit';
import { BEFORE } from './garage/before';
import { AFTER } from './garage/after';
import { LATE } from './garage/late';
import { HAUL } from './garage/haul';
import { ODD } from './garage/odd';
import { AWAY } from './garage/away';
import { AWAY2 } from './garage/away2';
import { SEEN } from './garage/seen';
import { SEEN2 } from './garage/seen2';
export const MOTOR: Props = { ...BEFORE, ...HAUL, ...AFTER, ...LATE, ...ODD, ...AWAY, ...AWAY2, ...SEEN, ...SEEN2 };
