// Run a refrigerated truck. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const reefer = new Run({
  key: 'reefer', label: 'Run a refrigerated truck', noun: 'the truck',
  blurb: 'A refrigerated truck out of the produce terminal carries peaches in the front and something else in a false wall at the back, and the driver is very sure of his temperature gauge.',
  cat: 'smuggling', from: 1934, to: 2019,
  place: { docks: true },
  crew: [1, 2], roles: ['wheelman', 'eyes', 'mechanic'], lead: { cunning: 0.5, nerve: 0.5 },
  fits: { patient: 0.04, orphan: 0.04, plain: 0.04, greedy: 0.03 },
  pay: [2500, 14000], heat: 6, danger: 0.07, base: 0.62, respect: 3,
  beats: ['roadblock', 'inspector_early', 'tail', 'wrong_cargo'],
  ways: [
    { key: 'wall', label: 'A false wall behind the crates', hint: 'The inspectors do not like the cold. That is the whole plan.', skill: 'cunning', roles: ['mechanic'],
      win: [
        'Inspectors hate the cold, and that was the whole plan. The false wall stood behind the crates, and the inspector looked at the front and was glad to get out.',
      ] },
    { key: 'swap', label: 'Swap the trailer at the truck stop', hint: 'A driver who sleeps, a spare trailer, and a very quiet morning.', skill: 'nerve', odds: 0.03, heat: 3,
      win: [
        'The driver slept at the truck stop and the trailers changed in the dark. He woke to a quiet morning and the same number on the door.',
      ] },
    { key: 'produce', label: 'Mix it in with a regular shipment', hint: 'A bribed foreman at the terminal. It rides under the peaches all the way there.', skill: 'acumen', odds: 0.04, need: 'tip', heat: -2,
      win: [
        'It rode under the load all the way, in a regular shipment with a regular bill of lading, and the foreman at the terminal, who had been paid, looked at the sky.',
      ] },
  ],
  mess: [
    { t: 'An inspector put his hand on the trailer wall and said it was colder than it ought to be.', ways: ['wall', 'produce'] },
    'The driver stopped at the wrong place for coffee and talked too long about his cargo.',
    'Something dripped from the tailgate all the way through {hood}, and a great many cats came out to see what it was.',
  ],
  fail: [
    'The gauge broke, the compressor quit, and a truckload of perishables started to sweat on a hot road. So did the driver.',
    { t: 'The truck was opened at the weigh station for no reason anyone could give, and the false wall had a familiar knock.', ways: ['wall'] },
    'It was the wrong trailer. You opened the doors on four tons of lettuce.',
  ],
  turns: [
    { key: 'fish', label: 'Run it in the fish truck', blurb: 'The fish truck at dawn smells so bad that no inspector in living memory has opened the back. Men have retired on that smell.', odds: 0.03 },
    { key: 'meat', blurb: 'A beef truck from the stockyards carries the best cuts and the worst. The man on the scale at the terminal does not care which, as long as the ham comes home with him.', pay: 1.1 },
    { key: 'dairy', blurb: 'A dairy truck with its compressor humming and its doors sealed passes the inspectors on the turnpike twice a day. They wave. Sometimes they ask for cheese.', odds: 0.02 },
    { key: 'peaches', label: 'Run it in the peach crop', blurb: 'The peach crop is in. A hundred trucks a day leave the produce terminal with a smell that covers a great many other things, mostly sweet.', months: [6, 7, 8], pay: 1.25 },
    { key: 'flowers', blurb: "The flower trucks before Valentine's Day and Mother's Day get handled like eggs. Nobody opens a box, in case it is somebody's mother.", months: [1, 4], pay: 1.2 },
  ],
  more: [
    { title: 'Nine tons of peaches', text: 'The false wall is empty, and nobody looked behind it. That leaves nine tons of peaches, sweating, and ripe by about lunchtime. The driver says the market opens in forty minutes.', ways: [0], opts: [
      { label: '"Then why are we standing here?"', hint: 'Honest money. You may have to shout.', skill: 'acumen', base: 0.6, ok: { pay: 1.3 }, bad: { pay: 0.95 }, okText: 'You sold the lot off the tailgate by seven. It was the easiest money of the year, and every cent of it was legal, and nobody will believe you.', badText: 'You were still there at seven, giving it away. The street was slippery for a week.' },
      { label: '"Take them to the school."', hint: 'What was behind the wall, and a good deed.', ok: { fx: 'mercy' }, okText: 'It came to eleven peaches a child. The nuns have asked you not to do it again.' },
    ] },
  ],
});
