// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { CRAFT_LETTERS } from './craft';
import { DAY_LETTERS } from './day';
import { GANG_LETTERS } from './gangs';
import { HUNT_LETTERS } from './hunt';
import { LAW_LETTERS } from './law';
import { MYWAR_LETTERS } from './mywars';
import { REGARD_LETTERS } from './regard';
import { SMALL_LETTERS } from './small';
import { STARTS_LETTERS } from './starts';
import { WAR_LETTERS } from './war';

export const V2_LETTERS: readonly SceneCard[] = [
  ...CRAFT_LETTERS,
  ...DAY_LETTERS,
  ...GANG_LETTERS,
  ...HUNT_LETTERS,
  ...LAW_LETTERS,
  ...MYWAR_LETTERS,
  ...REGARD_LETTERS,
  ...SMALL_LETTERS,
  ...STARTS_LETTERS,
  ...WAR_LETTERS,
];
