import type { SceneCard } from '../scene';
import { BOARD_CARDS } from './board';
import { CELL_CARDS } from './cell';
import { DEATH_CARDS } from './death';
import { HOME_CARDS } from './home';

export const INSIDE_CARDS: SceneCard[] = [...CELL_CARDS, ...HOME_CARDS, ...DEATH_CARDS, ...BOARD_CARDS];
