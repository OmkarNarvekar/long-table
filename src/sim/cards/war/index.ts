// The letters of the wars and the crackdowns.
import type { SceneCard } from '../scene';
import { CRACKDOWN_CARDS } from './crackdown';
import { FIGHTING_CARDS } from './war';

export const WAR_CARDS: SceneCard[] = [...CRACKDOWN_CARDS, ...FIGHTING_CARDS];
