// The Work page of v2: what has been heard, what isn't over yet, and what became of the rest.
import { afterView } from './after';
import { heardView } from './heard';
import type { Part, Z } from './kit';

export const workView = (z: Z) => ({ ...heardView(z), ...afterView(z) });
export const workPage: Part = { key: 'workpage', pages: { work: workView } };
