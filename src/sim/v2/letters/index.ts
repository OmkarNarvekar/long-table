// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { CRAFT_LETTERS } from './craft';
import { DAY_LETTERS } from './day';
import { GANG_LETTERS } from './gangs';
import { SMALL_LETTERS } from './small';
import { STARTS_LETTERS } from './starts';

export const V2_LETTERS: readonly SceneCard[] = [...SMALL_LETTERS, ...STARTS_LETTERS, ...GANG_LETTERS, ...DAY_LETTERS, ...CRAFT_LETTERS];
