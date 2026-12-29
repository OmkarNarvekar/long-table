import type { SceneCard } from '../scene';
import { DENIABLE_CARDS } from './deniables';
import { NIGHT_CARDS } from './night';
import { TIMES_OF_WAR } from './times';
import { WINDOWS } from './window';

export const ERAS_CARDS: SceneCard[] = [...WINDOWS, ...TIMES_OF_WAR, ...DENIABLE_CARDS, ...NIGHT_CARDS];
