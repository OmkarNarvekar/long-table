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
    { key: 'follow', label: 'Follow the groceries', hint: 'A week on a stoop behind a newspaper, and the same crossword.', skill: 'discretion', roles: ['eyes'],
      win: [
        'A boy went up four flights with a box of groceries and came down with a good tip. The crossword was never finished.',
      ] },
    { key: 'pay', label: 'Pay the delivery boy', hint: '$200 and a boy who dreams of being in the life.', skill: 'acumen', cost: 200, odds: 0.08,
      win: [
        'The delivery boy drew a map, with the stairs on it, and asked if he could keep the pencil.',
      ] },
    { key: 'debt', label: 'Ask a family that owes yours', hint: 'Somebody on that block owes you one.', skill: 'cunning', odds: 0.12, need: 'debt',
      win: [
        'The family across the landing had heard the radio through the wall for a fortnight, very low, always the ball game. They were glad to have it off their minds.',
      ] },
  ],
  fail: [
    { t: 'The groceries were for a widow with six sons.', ways: ['follow'] },
    { t: 'The boy took the money, and then he took some more from the other side.', ways: ['pay'] },
    { t: "The family that owed the favour had moved, and hadn't said.", ways: ['debt'] },
    'The room was empty and the bed was warm.',
  ],
});
