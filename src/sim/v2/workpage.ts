// The Work page of v2: what has been heard, what isn't over yet, and what became of the rest.
import { afterView } from './after';
import { laddersView } from './high/stand';
import { heardView } from './heard';
import type { Part, Z } from './kit';
import { robbedView } from './robbed';
import { trailView } from './trail';
import { craftView } from './craft';
import { regardView } from './regard';

export const workView = (z: Z) => ({ ...heardView(z), ...afterView(z), ...trailView(z), robbed: robbedView(z), craft: craftView(z), regard: regardView(z), ladders: laddersView(z) });
export const workPage: Part = { key: 'workpage', pages: { work: workView } };
