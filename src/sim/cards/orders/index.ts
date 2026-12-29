import type { SceneCard } from '../scene';
import { ERRAND_ORDERS } from './errands';
import { MONEY_ORDERS } from './money';

export const ORDERS_CARDS: SceneCard[] = [...MONEY_ORDERS, ...ERRAND_ORDERS];
