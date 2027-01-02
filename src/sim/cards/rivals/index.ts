import type { SceneCard } from '../scene';
import { FEARED_CARDS } from './feared';
import { MET_CARDS } from './met';
import { MOVE_CARDS } from './moves';
import { PLOT_CARDS } from './plots';
import { POACH_CARDS } from './poach';
import { SCHEMER_CARDS } from './schemers';

export const RIVALS_CARDS: SceneCard[] = [...FEARED_CARDS, ...POACH_CARDS, ...SCHEMER_CARDS, ...PLOT_CARDS, ...MOVE_CARDS, ...MET_CARDS];
