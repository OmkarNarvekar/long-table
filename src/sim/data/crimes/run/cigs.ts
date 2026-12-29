// A load of cigarettes from the south. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const cigs = new Run({
  key: 'cigs', label: 'A load of cigarettes from the south', noun: 'the cigarettes',
  blurb: 'Cigarettes cost half as much four states south, because nobody down there taxes them. The difference fits in a truck, with room for a ham.',
  cat: 'smuggling', from: 1950, to: 2019, pace: 'week',
  place: {},
  cargo: 'cigarettes',
  crew: [1, 2], roles: ['wheelman', 'books'], lead: { cunning: 0.6, nerve: 0.4 },
  fits: { orphan: 0.03, greedy: 0.04 },
  pay: [1200, 6000], heat: 4, danger: 0.06, base: 0.68, respect: 2,
  beats: ['tail', 'hijackers'],
  ways: [
    { key: 'truck', label: 'A rented truck, straight up the highway', hint: 'Twelve hours of driving and a state trooper at every other exit.', skill: 'nerve', roles: ['wheelman'],
      win: [
        { t: 'Twelve hours up the highway with cartons stacked to the roof and every trooper on the road looking at some other truck. The load came in at dawn as tired as its driver.', not: ['duty_free'] },
        { t: 'A rented truck, a good map and a very early start. The load crossed three state lines by noon and was sold to four stores before dark.', not: ['duty_free'] },
      ] },
    { key: 'boxcar', label: 'In a boxcar, the brakeman paid', hint: '$200, and the railroad does the driving while the brakeman looks at the clouds.', skill: 'cunning', cost: 200, odds: 0.06,
      win: [
        { t: 'Sixty dollars to the brakeman and the railroad did the driving. The cartons rode north in the dark in a car marked for something else.', not: ['duty_free'] },
        { t: "The boxcar was sealed in Carolina and opened in the yard across the river. The seal was a beauty, and somebody's work.", not: ['duty_free'] },
      ] },
  ],
  mess: [
    { t: 'A trooper stopped the truck at the border over a taillight and then looked at the tailgate a long time.', ways: ['truck'], not: ['duty_free'] },
    { t: 'A tobacco tax man in a grey hat was seen at the yard two mornings running.', ways: ['boxcar'], not: ['duty_free'] },
    "One of the stores put its cartons in the window with the wrong state's stamp facing the street.",
  ],
  fail: [
    { t: 'A patrolman at the second state line liked to look at things, and what he saw was not Christmas trees.', ways: ['truck'], not: ['duty_free'] },
    { t: 'The brakeman took the sixty dollars and then sent word to the railroad, and a man with a ledger opened the boxcar.', ways: ['boxcar'], not: ['duty_free'] },
    'It had rained in at one corner, and nobody had looked. Eleven hundred cartons had turned into soup.',
  ],
  turns: [
    { key: 'tax_hike', blurb: 'The state has raised the tax on cigarettes again. A carton costs two dollars less one state over, and a man with a trunk can do the sum on his fingers.', pay: 1.2 },
    { key: 'duty_free', blurb: "A cargo of duty-free cigarettes sits on a ship at the pier, and the ship's purser has a nephew with a truck. The nephew also has an opinion of what the truck is worth.", docks: true, pay: 1.15, win: ["The purser was at dinner with the captain, and the nephew's truck was at the foot of the gangway. It took less time than the soup."], mess: ['The nephew told his whole street what his truck was worth, and what had been in it.'], fail: ['The ship sailed on the early tide with every carton aboard, and left the nephew on the pier with his truck, explaining.'] },
    { key: 'vending', blurb: 'Every cigarette machine on the avenue is stocked by one man who buys from one wholesaler. The wholesaler is open to a better offer, and sulks at the one he has.', odds: 0.03 },
    { key: 'toll', blurb: 'The road to the state line crosses a bridge with a toll booth, and the tollman waves through any truck that blinks its lights twice. He likes to be thanked at Christmas, in an envelope.', odds: 0.05, heat: -2 },
  ],
  leads: [
    { def: 'taxstamp', chance: 0.45, note: 'The cigarettes cost half as much down south, but the stamps say the wrong state. A printer on {street} can mend that. He mends a lot of things.' },
  ],
  more: [
    { title: 'By Thursday', text: "The truck is unloaded and the boys are eating the ham. The man who buys from you says he could take the same again on Thursday, if somebody left now and didn't sleep.", ways: [0], opts: [
      { label: '"Who can still see straight?"', hint: 'Nineteen hours down and back, on coffee.', role: 'wheelman', skill: 'nerve', base: 0.55, ok: { pay: 1.7, heat: 3 }, bad: { heat: 6, fx: 'hurt_crew' }, okText: 'They came back on the Thursday with the load and a second ham.', badText: 'Whoever was driving fell asleep outside a town called Harmony, and woke up in its duck pond.' },
      { label: '"Next week. Finish the ham."', hint: 'One load, paid for.', ok: {}, okText: 'They finished it.' },
    ] },
  ],
});
