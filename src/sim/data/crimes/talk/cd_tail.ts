// Learn the prosecutor's habits. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const cd_tail = new Talk({
  key: 'cd_tail', label: "Learn the prosecutor's habits", noun: 'the tail',
  blurb: "{lead} has made the family a life's work. The boss wants to know about the breakfasts, the walk home, and any hour of the day that is spent alone.",
  cat: 'family', from: 1920, to: 2019, oneGo: true, war: 'crackdown',
  place: {},
  crew: [0, 1], roles: ['eyes'], lead: { discretion: 0.7, cunning: 0.3 },
  fits: { patient: 0.06, plain: 0.06, sharp: 0.04 },
  pay: [0, 0], heat: 3, danger: 0.06, base: 0.6, respect: 8,
  beats: ['agents', 'tail'],
  ways: [
    { key: 'walk', label: 'Walk behind for a month', hint: 'A different hat every day, and a cough.', skill: 'discretion',
      win: [
        'It took a month, nine hats and a very bad cough.',
      ] },
    { key: 'doorman', label: 'Pay the doorman', hint: '$200, and by Friday he wants more.', skill: 'acumen', cost: 200, odds: 0.08,
      win: [
        'The doorman kept a list of the comings and goings for his own amusement, and had been waiting years for somebody to ask.',
      ] },
    { key: 'car', label: 'A different parked car every night', hint: 'If you have a man who can get cars.', skill: 'cunning', roles: ['wheelman'],
      win: [
        'There was a different car across the street every night for a month. A neighbour complained to the city about the parking.',
      ] },
  ],
  fail: [
    { t: 'A man can only tie his shoe so many times.', ways: ['walk'] },
    { t: 'The doorman took the money and then rang upstairs.', ways: ['doorman'] },
    { t: 'The street-sweeper came on the Tuesday, and there was one car left standing in the road with somebody in it.', ways: ['car'] },
    'The prosecutor stopped at the corner, turned round and said good evening.',
  ],
});
