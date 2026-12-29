import { BLOCK_CARDS } from './block';
import { FEARED_CARDS } from './feared';
import { PEOPLE_CARDS } from './people';
import { SHOP_CARDS } from './shops';

export const STREET_CARDS = [...SHOP_CARDS, ...BLOCK_CARDS, ...PEOPLE_CARDS, ...FEARED_CARDS];
