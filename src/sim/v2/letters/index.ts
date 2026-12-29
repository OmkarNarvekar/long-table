// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { BAIL_LETTERS } from './bail';
import { COURT_LETTERS } from './court';
import { COVER_LETTERS } from './cover';
import { SMALL_LETTERS } from './small';

export const V2_LETTERS: readonly SceneCard[] = [...SMALL_LETTERS, ...COVER_LETTERS, ...BAIL_LETTERS, ...COURT_LETTERS];
