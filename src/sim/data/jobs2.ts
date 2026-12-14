// More kinds of work, and the complications that go with them. (Written in jobsA.ts, jobsB.ts and beatsMore.ts; joined to the rest in jobs.ts.)
import type { BeatDef, JobDef } from './jobs';
import { KINDS_A } from './jobsA';
import { KINDS_B } from './jobsB';
import { BEATS_MORE } from './beatsMore';

export const MORE_JOBS: JobDef[] = [...KINDS_A, ...KINDS_B];

export const MORE_BEATS: BeatDef[] = BEATS_MORE;
