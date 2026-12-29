import type { SceneCard } from '../scene';
import { PAPER_CARDS } from './papers';
import { STREET_LAW_CARDS } from './street';

export const LAW_CARDS: SceneCard[] = [...PAPER_CARDS, ...STREET_LAW_CARDS];
