import type { SceneCard } from '../scene';
import { KILLING_CARDS } from './killings';
import { PLOT_CARDS } from './plots';
import { QUARREL_CARDS } from './quarrels';

export const BLOOD_CARDS: SceneCard[] = [...KILLING_CARDS, ...PLOT_CARDS, ...QUARREL_CARDS];
