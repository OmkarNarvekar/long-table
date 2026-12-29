// Talk to a witness. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const cd_witness = new Lean({
  key: 'cd_witness', label: 'Talk to a witness', noun: 'the witness',
  blurb: '{victim} was seen going into the courthouse by the side door, in a hat. The family would like {victim} to develop a poor memory.',
  cat: 'fix', from: 1920, to: 2019, pace: 'quick', war: 'crackdown', victim: 'witness',
  place: {},
  crew: [0, 1], roles: ['talker', 'muscle'], lead: { presence: 0.6, nerve: 0.4 },
  fits: { handsome: 0.03, cruel: 0.04, hardened: 0.04, merciful: -0.03 },
  pay: [0, 300], heat: 6, danger: 0.06, base: 0.55, respect: 7,
  beats: ['agents', 'seen'],
  ways: [
    { key: 'money', label: 'An envelope and a ticket to Florida', hint: '$1,000. Everybody likes Florida.', skill: 'acumen', cost: 1000, odds: 0.1, win: [] },
    { key: 'scare', label: 'Two men outside the building, every night', hint: 'Nobody says a word. Two men in overcoats, smoking, every night.', skill: 'nerve', menace: 4, heat: 3, win: [] },
    { key: 'gone', label: 'The witness does not testify', hint: 'Permanently. A dead witness is on the front page, and the feds come to dinner.', skill: 'nerve', honour: -10, menace: 8, heat: 20, win: [] },
  ],
});
