import type { SceneCard } from '../scene';
import { CHAIN_CARDS } from './chain';
import { CONN_CARDS } from './conn';
import { KNOW_CARDS } from './knows';
import { SCHISM_CARDS } from './schism';

export const SPLIT_CARDS: SceneCard[] = [...SCHISM_CARDS, ...CHAIN_CARDS, ...KNOW_CARDS, ...CONN_CARDS];
