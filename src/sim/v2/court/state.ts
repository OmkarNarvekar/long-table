import type { Job, World } from '../../types';
import { v2 } from '../kit';
import type { CourtV2 } from './types';

export const casesNow = (w: World): CourtV2 => (v2(w).court ??= { docket: [], knows: {}, seen: { papers: [], turns: [], motives: [], wrinkles: [] }, past: [] });
export const jobOf = (w: World, id: number | undefined): Job | undefined => (id === undefined ? undefined : w.jobs?.find((j) => j.id === id));
/** Is there a case on, with the clock stopped for it? */
export const inCourt = (w: World) => w.v2?.court?.open;
