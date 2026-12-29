// Burn their place. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const war_burn = new Lean({
  key: 'war_burn', label: 'Burn their place', noun: 'the fire',
  blurb: '{place} on {street} belongs to {rival}. It is old wood and old grease, and it closes at two.',
  cat: 'muscle', from: 1920, to: 2019, pace: 'week', war: 'war', victim: 'enemy_venue',
  place: {},
  crew: [1, 2], roles: ['wheelman', 'eyes'], lead: { nerve: 0.6, cunning: 0.4 },
  fits: { hotblooded: 0.05, cruel: 0.04, patient: 0.02 },
  pay: [200, 700], heat: 14, danger: 0.12, base: 0.62, respect: 5,
  beats: ['fire', 'watchman', 'beat_cop', 'rival_men'],
  ways: [
    { key: 'gas', label: 'Gasoline through the mail slot at four', hint: 'It burns to the waterline. If anybody is asleep upstairs, it is murder.', skill: 'nerve', heat: 4, win: [] },
    { key: 'bomb', label: 'A bomb under the bar', hint: 'The whole street hears it. Nobody reads that message wrong.', skill: 'cunning', heat: 10, menace: 6, roles: ['mechanic'], win: [] },
    { key: 'windows', label: 'Only the windows and the stock', hint: 'Bricks, bats and a warning. It reopens on Monday, and they understand.', skill: 'nerve', odds: 0.1, heat: -6, pay: 0.5, win: [] },
  ],
});
