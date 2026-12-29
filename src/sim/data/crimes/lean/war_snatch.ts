// Take their bagman's satchel. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const war_snatch = new Lean({
  key: 'war_snatch', label: "Take their bagman's satchel", noun: 'the satchel',
  blurb: "Every Friday {victim} walks {rival}'s collections from their places in {hood} to a bank on {street}, in a satchel with a brass lock.",
  cat: 'muscle', from: 1920, to: 2019, war: 'war', victim: 'enemy',
  place: {},
  crew: [1, 2], roles: ['muscle', 'wheelman'], lead: { nerve: 0.6, cunning: 0.4 },
  fits: { hotblooded: 0.04, veteran: 0.06, sharp: 0.04 },
  pay: [1500, 8000], heat: 10, danger: 0.2, base: 0.55, respect: 6,
  beats: ['guards', 'getaway', 'hero', 'seen'],
  ways: [
    { key: 'street', label: 'On the street, a gun in his ribs', hint: "Fast. He'll know who sent you before you finish.", skill: 'nerve', win: [] },
    { key: 'box', label: 'Box his car in at a light', hint: 'Two cars and a good driver.', skill: 'nerve', roles: ['wheelman'], odds: 0.04, win: [] },
    { key: 'teller', label: 'A teller tells you which Friday is the big one', hint: 'Somebody at the bank who owes you, and hates the job.', skill: 'cunning', odds: 0.1, pay: 1.3, need: 'tip', win: [] },
  ],
});
