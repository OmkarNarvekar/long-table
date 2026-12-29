import type { SceneCard } from '../scene';
import { DENIABLE_CARDS } from './deniables';
import { NIGHT_CARDS } from './night';
import { TIMES_OF_WAR } from './times';
import { LIVE_CARDS } from './live';

export const ERAS_CARDS: SceneCard[] = [...LIVE_CARDS, ...TIMES_OF_WAR, ...DENIABLE_CARDS, ...NIGHT_CARDS];
