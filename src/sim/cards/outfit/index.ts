import type { SceneCard } from '../scene';
import { CHAIR_CARDS } from './chair';
import { PETITION_CARDS } from './petitions';
import { TABLE_CARDS } from './table';

export const OUTFIT_CARDS: SceneCard[] = [...CHAIR_CARDS, ...PETITION_CARDS, ...TABLE_CARDS];
