import type { SceneCard } from '../scene';
import { MEN_CARDS } from './men';
import { OWN_CARDS } from './own_cover';
import { TAKEN_CARDS } from './taken';
import { HOUSE_MATTER_CARDS } from './houses';
import { TABLE_LETTER_CARDS } from './table';

export const CREW_CARDS: SceneCard[] = [...MEN_CARDS, ...OWN_CARDS, ...TAKEN_CARDS, ...TABLE_LETTER_CARDS, ...HOUSE_MATTER_CARDS];
