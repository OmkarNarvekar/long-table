// Learn the prosecutor's habits. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const cd_tail = new Talk({
  key: 'cd_tail', label: "Learn the prosecutor's habits", noun: 'the tail',
  blurb: "{lead} has made the family a life's work. The boss wants to know where {lead} eats, where {lead} walks, and when {lead} is alone.",
  cat: 'family', from: 1920, to: 2019, oneGo: true, war: 'crackdown',
  place: {},
  crew: [0, 1], roles: ['eyes'], lead: { discretion: 0.7, cunning: 0.3 },
  fits: { patient: 0.06, plain: 0.06, sharp: 0.04 },
  pay: [0, 0], heat: 3, danger: 0.06, base: 0.6, respect: 8,
  beats: ['agents', 'tail'],
  ways: [
    { key: 'walk', label: 'Walk behind for a month', hint: 'A different hat every day, and a cough.', skill: 'discretion', win: [] },
    { key: 'doorman', label: 'Pay the doorman', hint: '$200, and by Friday he wants more.', skill: 'acumen', cost: 200, odds: 0.08, win: [] },
    { key: 'car', label: 'A different parked car every night', hint: 'If you have a man who can get cars.', skill: 'cunning', roles: ['wheelman'], win: [] },
  ],
});
