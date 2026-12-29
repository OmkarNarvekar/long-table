import type { SceneCard } from '../scene';
import { COURT_CARDS } from './court';
import { RAT_CARDS } from './rats';
import { YARD_CARDS } from './yard';

export const TRIAL_CARDS: SceneCard[] = [...COURT_CARDS, ...RAT_CARDS, ...YARD_CARDS];
