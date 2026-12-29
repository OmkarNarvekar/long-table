// Take the payroll. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const payroll = new BreakIn({
  key: 'payroll', label: 'Take the payroll', noun: 'the payroll', head: 'Payroll taken in {hood}',
  blurb: 'A plant on {street} pays in cash every other Friday, and the cash walks four blocks from the bank in a canvas bag with one old guard and his bad knee.',
  cat: 'heist', from: 1920, to: 1975,
  place: { venues: ['warehouse', 'yard', 'garage'], wealthMax: 3 },
  building: 'office',
  crew: [2, 4], roles: ['wheelman', 'gun', 'eyes'], lead: { nerve: 0.6, cunning: 0.4 },
  fits: { veteran: 0.12, raisedinside: 0.1, hardened: 0.1, hotblooded: 0.05, orphan: 0.05, collegeman: -0.06 },
  pay: [4000, 18000], heat: 16, danger: 0.3, base: 0.5, respect: 6,
  beats: ['guards', 'hero', 'getaway', 'split'],
  ways: [
    { key: 'sidewalk', label: 'On the sidewalk, between the bank and the gate', hint: 'Fast and loud. Guns out, bags in the car, nobody stops to count.', skill: 'nerve', roles: ['gun'],
      win: [
        "The paymaster's car came down {street} right on the minute, and the guards never got a hand to their holsters.",
        'The guard with the satchel was the first to see the gun and the last to argue with it. The bags were in the back seat before the whistle at the gate had finished blowing.',
      ] },
    { key: 'office', label: "In the paymaster's office, while they count it", hint: 'Somebody has to know which door. Quiet, if the paymaster keeps his head.', skill: 'cunning', odds: 0.06, heat: -4, need: 'tip',
      win: [
        'The paymaster was counting when the door opened, so he finished counting for you, very carefully, with his lips moving.',
        'Somebody knew which door and which hour. The girl at the window was told to keep her hands where she could see them, which she did, and she told her sister afterwards it had been nearly polite.',
      ] },
    { key: 'box', label: 'Box the car in on the way', hint: 'Two cars and a driver with ice water in him. The guards never get out.', skill: 'nerve', odds: 0.04, heat: 4, roles: ['wheelman'],
      win: [
        "Two cars closed on the paymaster's on {street}, and by the time the guards got their doors open it was over. One of them was still holding his sandwich.",
        "The second car swung across the front of the paymaster's and the third came in behind it, and the street went quiet, the way a street does when it has seen this before and knows to go indoors.",
      ] },
  ],
  mess: [
    "It went off, but a guard got a good look at somebody's face and a patrolman got a better look at the car. The patrolman has a brother-in-law on the force, naturally.",
    'The satchel came out and so did two shots. Nobody was hit. Everybody on {street} heard, and by supper the butcher had it that nine men were dead.',
  ],
  fail: [
    { t: 'The paymaster never came down the street that day, or any day that anybody could account for. You stood in the cold till your feet went, and the boy with the car asked if he could go home.', ways: ['sidewalk', 'box'] },
    'The guards had been told. They were standing in all the wrong places, which turned out to be the right ones, and it was over in a minute. Nobody even shouted.',
    { t: "The money had gone out at noon by another door, on account of a clerk's wedding. The paymaster offered you a slice of the cake.", ways: ['office', 'turkey'] },
  ],
  turns: [
    { key: 'ice', label: 'Take the ice yard payroll', blurb: 'The ice and coal yard on {street} pays its drivers in cash on Saturday mornings. The man who carries the satchel is sixty, walks, and complains about his feet to anybody on the pavement.', from: 1920, to: 1955, odds: 0.03 },
    { key: 'shipyard', label: 'Take the shipyard payroll', blurb: "The shipyard pays off on the pier at four o'clock, in envelopes, with two watchmen and a dog. The dog is the one to worry about.", docks: true, heat: 3, pay: 1.2 },
    { key: 'christmas', blurb: 'The week before Christmas the plant on {street} pays double wages and a turkey voucher, and there has never been so much cash on the premises.', months: [10, 11], pay: 1.4, heat: 3, approach: { key: 'turkey', label: 'As the men who deliver the turkeys', hint: 'A van, white coats, and nobody looks at a man carrying a box.', skill: 'cunning', odds: 0.05 }, win: [{ t: 'Nobody looks at a man carrying a turkey. You walked out the front gate with the satchel under it, and the guard wished you a merry Christmas and asked if the bird was a big one.', ways: ['turkey'] }] },
    { key: 'laundry', label: 'Take the laundry payroll', blurb: 'The steam laundry on {street} pays two hundred girls in cash on Friday afternoons. The paymaster is a big woman in a black hat who has never once been late, and never once alone.', from: 1920, to: 1965, odds: 0.04, pay: 0.85 },
    { key: 'cannery', blurb: 'The cannery on {street} pays off its seasonal hands in cash on the last day of the pack. Six hundred of them stand in a line at the gate smelling of fish and singing.', months: [7, 8, 9], pay: 1.25, wealthMax: 2 },
    { key: 'streetcar', label: "Take the streetcar barn's count", blurb: 'The streetcar barn on {street} counts the fares overnight in a room with one door. The satchel goes to the bank at six with a guard who reads the racing page the whole way.', from: 1920, to: 1955, heat: -2 },
    { key: 'foundry', blurb: 'The foundry on {street} pays in envelopes. A boy and a clerk bring them from the bank in a station wagon, and have done since before the war, always the same road, always the same bakery stop.', odds: 0.03 },
    { key: 'bakery_shift', blurb: 'The big bakery on {street} pays its night shift on Friday at the loading dock. The paymaster is a woman who knits and has never once looked up.', pay: 0.9 },
    { key: 'bonus', label: 'Take the bonus-day payroll', blurb: 'It is the day the plant on {street} pays its yearly bonus. The cash room holds twice the usual, the same two guards are on the door, and one of them has a cold.', pay: 1.3, heat: 2 },
  ],
  leads: [
    { def: 'warehouse', chance: 0.4, note: 'A man off the loading dock at the plant saw the cars on payday. He has a friend with a warehouse, and nobody watches it, not even the friend.' },
  ],
});
