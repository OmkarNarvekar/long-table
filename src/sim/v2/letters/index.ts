// The letters of the second edition, a line for each mechanic that has some. The live ones are beside their mechanic, and it adds them itself.
import type { SceneCard } from '../../cards/scene';
import { BAIL_LETTERS } from './bail';
import { CHAIR_LETTERS } from './chairs';
import { COURT_LETTERS } from './court';
import { COVER_LETTERS } from './cover';
import { CRAFT_LETTERS } from './craft';
import { DAY_LETTERS } from './day';
import { GANG_LETTERS } from './gangs';
import { HIGH_LETTERS } from './high';
import { HUNT_LETTERS } from './hunt';
import { INHERIT_LETTERS } from './inherit';
import { LAW_LETTERS } from './law';
import { MYWAR_LETTERS } from './mywars';
import { OFFICE_LETTERS } from './office';
import { REGARD_LETTERS } from './regard';
import { SMALL_LETTERS } from './small';
import { STARTS_LETTERS } from './starts';
import { TOWN_LETTERS } from './town';
import { WAR_LETTERS } from './war';

export const V2_LETTERS: readonly SceneCard[] = [
  ...BAIL_LETTERS,
  ...CHAIR_LETTERS,
  ...COURT_LETTERS,
  ...COVER_LETTERS,
  ...CRAFT_LETTERS,
  ...DAY_LETTERS,
  ...GANG_LETTERS,
  ...HIGH_LETTERS,
  ...HUNT_LETTERS,
  ...INHERIT_LETTERS,
  ...LAW_LETTERS,
  ...MYWAR_LETTERS,
  ...OFFICE_LETTERS,
  ...REGARD_LETTERS,
  ...SMALL_LETTERS,
  ...STARTS_LETTERS,
  ...TOWN_LETTERS,
  ...WAR_LETTERS,
];
