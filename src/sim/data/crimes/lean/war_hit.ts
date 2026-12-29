// Hit one of theirs. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const war_hit = new Lean({
  key: 'war_hit', label: 'Hit one of theirs', noun: 'the hit',
  blurb: '{victim} of {rival} drinks at the same bar on {street} every night until eleven and walks home alone. He wears the same hat.',
  cat: 'muscle', from: 1920, to: 2019, pace: 'week', war: 'war', victim: 'enemy',
  place: {},
  crew: [0, 2], roles: ['gun', 'wheelman'], lead: { nerve: 0.8, discretion: 0.2 },
  fits: { hotblooded: 0.06, veteran: 0.1, hardened: 0.08, cruel: 0.05, scarred: 0.04, devout: -0.04 },
  pay: [400, 1500], heat: 18, danger: 0.35, base: 0.5, respect: 9,
  beats: ['bodyguard', 'beat_cop', 'seen', 'getaway'],
  ways: [
    { key: 'door', label: 'At the door of the bar, as he comes out', hint: 'Quick, close, with whoever is on the sidewalk to see it.', skill: 'nerve', roles: ['gun'], heat: 4,
      win: [
        "Eleven o'clock, and the bar let its last customer out. The hat went one way down {street} and its owner went the other.",
      ] },
    { key: 'car', label: 'From a car at the corner', hint: "A driver who doesn't panic, and a window rolled down.", skill: 'nerve', roles: ['wheelman'], odds: 0.03,
      win: [
        'The window went down at the corner and up again a minute later. The bartender on {street} went on wiping the same glass.',
      ] },
    { key: 'friend', label: 'A friend of his brings him somewhere quiet', hint: "Somebody he trusts tells him there's money in it. It works. And the street will say what kind of man arranges that.", skill: 'cunning', odds: 0.12, honour: -8, heat: -6, need: 'tip',
      win: [
        'The friend said that there was money in it, and held the door. He stayed out in the hall with his hands over his ears.',
      ] },
  ],
  fail: [
    { t: 'The bar on {street} had a back door. Nobody had thought to ask.', ways: ['door', 'car'] },
    { t: 'The friend came alone, sweating, with a story about a sick aunt.', ways: ['friend'] },
    'A bus went by at the wrong moment, full of people looking out.',
  ],
});
