// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { HUNT_LETTERS } from './hunt';
import { LAW_LETTERS } from './law';
import { MYWAR_LETTERS } from './mywars';
import { REGARD_LETTERS } from './regard';
import { SMALL_LETTERS } from './small';
import { WAR_LETTERS } from './war';

export const V2_LETTERS: readonly SceneCard[] = [...SMALL_LETTERS, ...WAR_LETTERS, ...MYWAR_LETTERS, ...LAW_LETTERS, ...HUNT_LETTERS, ...REGARD_LETTERS];
