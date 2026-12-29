// Orders from above. A man in the life is asked for things whether or not it is a quiet month, so whoever brings them is asked first, and
// how often there is one depends on how low the man stands.
import { ORDERS_CARDS } from '../cards/orders';
import type { Person } from '../types';
import type { Ctx } from '../world';
import { isJailed } from '../world';
import { above, inLife } from '../scenekit';
import { Subject } from './subject';

/** The chance in a month that somebody above a man asks him for something: more for the man at the bottom, none for the boss. */
export const ordersRate = (c: Ctx, p: Person): number => {
  if (!inLife(p) || !above(c.w, p)) return 0;
  return p.rank === 'associate' ? 0.32 : p.rank === 'soldier' ? 0.28 : p.rank === 'capo' ? 0.16 : 0.08;
};
class Orders extends Subject {
  readonly tries = 6;
  readonly claim = 3;
}
export const ORDERS_DIRECTOR = new Orders('orders', ORDERS_CARDS, (c, p) => !isJailed(c.w, p) && c.rng.chance(ordersRate(c, p)));
