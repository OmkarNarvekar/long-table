// The shops that go to the customer. A sheet is explained in kit.ts.
import { Round, way as w } from './kit';

export const ice = new Round({
  key: 'ice', label: 'Ice and coal', to: 1956, hosts: ['storefront', 'warehouse', 'yard'], is: ['daily', 'shelf', 'doors'], starter: true,
  names: ['{last} Ice and Coal', 'The Cold Yard'],
  homes: 210, spend: 5.2, goods: 0.55, rent: 28, hands: 2,
  stuff: 'coal', hand: 'driver', role: 'dockworker', best: [1, 2, 7, 8], feeds: ['cafe', 'grocer'],
  ways: [
    w('round', 'The same round, every day', 'The horse knows it. You could stay at home.', { draw: 0.08 }),
    w('big', 'Hotels and halls', 'Fewer doors, and bigger blocks.', { spend: 0.15, draw: -0.06 }),
    w('stairs', 'Up the stairs', 'You carry it to the kitchen. Nobody else does, above the second floor.', { draw: 0.13, cost: 0.06 })]
});
