import type { SceneCard } from '../scene';
import { HEIR_LETTERS } from './heir';
import { INLAW_LETTERS } from './inlaws';
import { MATCH_LETTERS } from './match';
import { TROUBLE_LETTERS } from './troubles';

export const KIN_CARDS: SceneCard[] = [...MATCH_LETTERS, ...INLAW_LETTERS, ...HEIR_LETTERS, ...TROUBLE_LETTERS];
