// How the work ends, in its own words, kind by kind. (See Tale in jobs.ts.) The files are written by what they cover.
import type { Tale } from './jobs';
import { TALES_A } from './talesA';
import { TALES_B } from './talesB';
import { TALES_C } from './talesC';
import { TALES_D } from './talesD';

export const TALES: Record<string, Tale> = { ...TALES_A, ...TALES_B, ...TALES_C, ...TALES_D };
