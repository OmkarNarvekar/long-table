// Find where he sleeps. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const war_find = new Talk({
  key: 'war_find', label: 'Find where he sleeps', noun: 'the search',
  blurb: "{victim} of {rival} hasn't slept at home in weeks. Somebody in {hood} keeps carrying groceries up to a room, a lot of groceries.",
  cat: 'family', from: 1920, to: 2019, pace: 'quick', oneGo: true, war: 'war', victim: 'enemy',
  place: {},
  crew: [0, 1], roles: ['eyes'], lead: { cunning: 0.7, discretion: 0.3 },
  fits: { patient: 0.06, sharp: 0.05, plain: 0.05 },
  pay: [0, 200], heat: 2, danger: 0.08, base: 0.55, respect: 6,
  beats: ['tail', 'seen'],
  ways: [
    { key: 'follow', label: 'Follow the groceries', hint: 'A week on a stoop behind a newspaper, and the same crossword.', skill: 'discretion', roles: ['eyes'], win: [] },
    { key: 'pay', label: 'Pay the delivery boy', hint: '$200 and a boy who dreams of being in the life.', skill: 'acumen', cost: 200, odds: 0.08, win: [] },
    { key: 'debt', label: 'Ask a family that owes yours', hint: 'Somebody on that block owes you one.', skill: 'cunning', odds: 0.12, need: 'debt', win: [] },
  ],
});
