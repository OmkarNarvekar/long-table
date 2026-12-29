// Give a columnist a story. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const cd_story = new Talk({
  key: 'cd_story', label: 'Give a columnist a story', noun: 'the story',
  blurb: 'A columnist at the Evening Ledger would print something unkind about {lead}, if it were true, or true enough to survive lunch.',
  cat: 'politics', from: 1920, to: 2019, pace: 'quick', war: 'crackdown',
  place: {},
  crew: [0, 0], roles: ['talker'], lead: { presence: 0.6, cunning: 0.4 },
  fits: { collegeman: 0.08, handsome: 0.04, sharp: 0.05 },
  pay: [0, 0], heat: 2, danger: 0, base: 0.5, respect: 5,
  beats: ['press'],
  ways: [
    { key: 'dirt', label: 'Something true about a brother-in-law', hint: 'Everybody has a brother-in-law, and nobody likes him.', skill: 'cunning', odds: 0.05,
      win: [
        'The brother-in-law turned out to be real, and he had a boat.',
      ] },
    { key: 'money', label: 'An envelope for the columnist', hint: "$500. Nobody pays a columnist what he thinks he's worth.", skill: 'acumen', cost: 500,
      win: [
        'The columnist put the envelope in his hat and the hat on his head, and asked how it was spelled.',
      ] },
    { key: 'lie', label: 'Something that is not true at all', hint: 'It works until somebody checks, and somebody always checks.', skill: 'presence', odds: -0.05, honour: -4,
      win: [
        "There was no truth in it anywhere. The columnist said that it was the best thing he'd been given all year.",
      ] },
  ],
  fail: [
    { t: 'The brother-in-law had been dead for six years.', ways: ['dirt'] },
    { t: 'The columnist kept the envelope as well.', ways: ['money'] },
    { t: 'Somebody checked, and it took him one telephone call.', ways: ['lie'] },
    'The columnist had been to school with somebody on the task force.',
  ],
});
