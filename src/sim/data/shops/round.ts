// The shops that go to the customer. A sheet is explained in kit.ts.
import { Round, job, step, way as w } from './kit';

export const ice = new Round({
  key: 'ice', label: 'Ice and coal', to: 1956, hosts: ['storefront', 'warehouse', 'yard'], is: ['daily', 'shelf', 'doors'], starter: true,
  names: ['{last} Ice and Coal', 'The Cold Yard'],
  homes: 210, spend: 5.2, goods: 0.55, rent: 28, hands: 2,
  stuff: 'coal', hand: 'driver', role: 'dockworker', best: [1, 2, 7, 8], feeds: ['cafe', 'grocer'],
  ways: [
    w('round', 'The same round, every day', 'The horse knows it. You could stay at home.', { draw: 0.08 }),
    w('big', 'Hotels and halls', 'Fewer doors, and bigger blocks.', { spend: 0.15, draw: -0.06 }),
    w('stairs', 'Up the stairs', 'You carry it to the kitchen. Nobody else does, above the second floor.', { draw: 0.13, cost: 0.06 })],
  buys: { fuel: 1 },
  steps: [
    step('A second horse', 220, 'Her name is Contessa. She stops by herself at every house that gives her a carrot, and sometimes you sell something.', 'd.05 h.06 r6', 'Go out in the snow', 'nerve', '$.6 n5', 'g-6', 'Nobody else was moving. You carried a sack up to an old woman on the fifth floor, and she\'d been burning chairs.', 'The horse sat down.'),
    step('A yard with its own scales', 560, 'So that a ton is a ton. Half the ward had been wondering for years.', 'v.06 g.04', 'Fill it in August', 'cunning', '$.9 t3', '$-.4', 'Coal is cheap when it\'s ninety in the shade. They laughed at you for it, and by December they were in your queue.', 'It rained for a week, and then it got into the ice.'),
    step('The ice house', 1500, 'Walls four feet thick. In July people ask to be shown round it, and don\'t come out.', 'h.14 s.05', 'Keep the fish for the whole market', 'acumen', '$.9 t6', 'n-3', 'They had two boats in at once and nowhere to put it. You had somewhere. There\'s been a parcel of sole on your step every Friday since.', 'You kept it a day too long, and the wind was from your side.')],
  marks: [['the clear block', 'You can read a newspaper through it. Bars pay double.'], ['the full sack', 'You fill it, and then you put one more shovel in, while they\'re watching.'], ['the whistle', 'Two notes, at six. Nobody on the round owns an alarm clock.']],
  day: { orders: [['the first freeze', 'Everybody on the round has run out at the same time.'], ['a hundred and four in the shade', 'The hospital, the morgue and eleven bars, and they all want to be first.']], jobs: [job('load', 'Loading', 28, 'nerve', 'Bend your knees. He didn\'t bend his knees.'), job('drive', 'Driving', 24, 'acumen', 'The short way has a tram in it.'), job('cut', 'Cutting it to size', 18, 'craft', 'One tap. If it\'s the right one.', true), job('carry', 'Up the stairs', 26, 'nerve', 'Fourth floor. It\'s always the fourth floor.')] },
});
