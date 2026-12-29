// Raise bail for the boys. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const cd_bail = new Lean({
  key: 'cd_bail', label: 'Raise bail for the boys', noun: 'the bail money',
  blurb: 'Half the crew is in the Halloran lockup waiting on a bail hearing, and the bondsmen want cash, in small bills, today.',
  cat: 'hustle', from: 1920, to: 2019, pace: 'quick', oneGo: true, war: 'crackdown',
  place: {},
  crew: [0, 1], roles: ['talker', 'books'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { generous: 0.05, connected: 0.06, sharp: 0.03 },
  pay: [0, 0], heat: 0, danger: 0, base: 0.65, respect: 6,
  beats: ['brawl', 'cheat_caught'],
  ways: [
    { key: 'card', label: 'A card game where the house never loses', hint: 'Steady money from people who can afford to lose it.', skill: 'acumen',
      win: [
        'The game ran for two days and a night. The house was lucky, and then it was lucky again.',
      ] },
    { key: 'collect', label: 'Call in every debt on the street at once', hint: 'Fast. The street remembers being squeezed, and who did the squeezing.', skill: 'nerve', menace: 3, heat: 3,
      win: [
        'Every debt on the street was called in before supper. One man paid with a jar of dimes and wanted the jar back.',
      ] },
    { key: 'parish', label: 'A collection at the parish, for the families', hint: 'The priest passes the plate. The widows give, and watch each other do it.', skill: 'presence', honour: 3,
      win: [
        'The priest passed the plate, and then he passed it back the other way. Somebody had put in a wedding ring.',
      ] },
  ],
  fail: [
    { t: 'Somebody at the table had a better system than the house did.', ways: ['card'] },
    { t: 'Everybody on the street had paid somebody else that morning.', ways: ['collect'] },
    { t: 'The plate came back with nine dollars in it and a button.', ways: ['parish'] },
    "The judge doubled it at four o'clock, and the bondsmen went home at five.",
  ],
});
