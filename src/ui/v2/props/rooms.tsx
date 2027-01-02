// What they look like: room. What has a plug or a spring is in rooms/works, and what only stands there is in rooms/best.
import type { Props } from '../../props/kit';
import { OLD } from './walls/old';
import { WORKS } from './rooms/works';
import { BEST } from './rooms/best';
export const ROOMS: Props = { boats: OLD.boats, ...WORKS, ...BEST };
