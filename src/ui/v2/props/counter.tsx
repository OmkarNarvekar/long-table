// What they look like: gun, tool, gift. Each shop's own are in counter/: the hatboxes, what hides a face, the other drawer, the toys and the presents.
import type { Props } from '../../props/kit';
import { FACES } from './counter/faces';
import { GUNS } from './counter/guns';
import { PRESENTS } from './counter/presents';
import { TOOLS } from './counter/tools';
import { TOYS } from './counter/toys';
export const COUNTER: Props = { ...GUNS, ...FACES, ...TOOLS, ...TOYS, ...PRESENTS };
