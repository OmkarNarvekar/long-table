// Drive for the shooters. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const war_drive = new Lean({
  key: 'war_drive', label: 'Drive for the shooters', noun: 'the drive',
  blurb: "Two of the family's shooters need a driver tonight who won't panic at a red light in {hood}. The capo says it's you. He doesn't say why.",
  cat: 'muscle', from: 1920, to: 2019, pace: 'week', war: 'war',
  place: {},
  crew: [0, 1], roles: ['wheelman'], lead: { nerve: 0.5, discretion: 0.5 },
  fits: { veteran: 0.05, plain: 0.05, patient: 0.04 },
  pay: [200, 600], heat: 10, danger: 0.2, base: 0.62, respect: 7,
  beats: ['getaway', 'tail', 'beat_cop'],
  ways: [
    { key: 'wheel', label: 'Keep the engine running and your hands steady', hint: "Nothing clever. Just don't stall it.", skill: 'nerve', roles: ['wheelman'],
      win: [
        "The engine ran for eleven minutes outside a tailor's on {street}, and nobody touched the horn.",
      ] },
    { key: 'quiet', label: 'A stolen car, swapped plates, a route driven twice', hint: 'Slower to set up, and nobody follows you home.', skill: 'cunning', odds: 0.06, heat: -4,
      win: [
        "The car had been a dentist's until Tuesday. It went out by one road and home by another, and it was in the river by breakfast.",
      ] },
  ],
  fail: [
    { t: 'It stalled. It started again, and by then every light on {street} was on.', ways: ['wheel'] },
    { t: 'The dentist whose car it was happened to be crossing the road.', ways: ['quiet'] },
    'The shooters sat in the back for an hour, and nobody came out of the house. They argued about the heater.',
  ],
});
