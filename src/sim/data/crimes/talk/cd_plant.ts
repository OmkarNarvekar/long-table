// Give the task force a present. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const cd_plant = new Talk({
  key: 'cd_plant', label: 'Give the task force a present', noun: 'the tip',
  blurb: "{rival} keep their money and their merchandise at {place} on {street}. The task force doesn't know that yet. Wouldn't it be a shame?",
  cat: 'paper', from: 1920, to: 2019, war: 'crackdown', victim: 'enemy_venue',
  place: {},
  crew: [0, 1], roles: ['eyes', 'books'], lead: { cunning: 0.8, discretion: 0.2 },
  fits: { sharp: 0.06, patient: 0.04, cruel: 0.02 },
  pay: [0, 0], heat: 0, danger: 0.05, base: 0.55, respect: 6,
  beats: ['agents', 'seen'],
  ways: [
    { key: 'letter', label: 'An unsigned letter to the task force', hint: 'Typed on a public library machine, with a stamp licked by a stranger.', skill: 'cunning',
      win: [
        'It went off unsigned, with a comma in the wrong place on purpose.',
      ] },
    { key: 'cop', label: 'A word in the ear of a detective who owes the family', hint: 'He gets the credit. You get the result.', skill: 'presence', odds: 0.08,
      win: [
        'The detective wrote it all down like a man taking an order, and by Thursday it had been his own idea.',
      ] },
    { key: 'stash', label: 'Leave something extra there for them to find', hint: 'A gun with a history. It makes a better headline.', skill: 'nerve', odds: -0.05, heat: 4, menace: 2,
      win: [
        'It was left behind a loose tile in the washroom, wrapped in a newspaper with the right date on it.',
      ] },
  ],
  fail: [
    { t: 'The letter was put in a drawer with four hundred others.', ways: ['letter'] },
    { t: 'The detective had been moved to Traffic.', ways: ['cop'] },
    { t: 'Somebody there found it first, and has been wearing it.', ways: ['stash'] },
    'They had cleared the place out the week before, for the painters.',
  ],
});
