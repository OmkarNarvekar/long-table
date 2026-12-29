// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { CHAIR_LETTERS } from './chairs';
import { HIGH_LETTERS } from './high';
import { INHERIT_LETTERS } from './inherit';
import { OFFICE_LETTERS } from './office';
import { SMALL_LETTERS } from './small';
import { TOWN_LETTERS } from './town';

export const V2_LETTERS: readonly SceneCard[] = [...SMALL_LETTERS, ...HIGH_LETTERS, ...CHAIR_LETTERS, ...OFFICE_LETTERS, ...TOWN_LETTERS, ...INHERIT_LETTERS];
