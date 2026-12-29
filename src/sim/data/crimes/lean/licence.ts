// Save a liquor licence. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const licence = new Lean({
  key: 'licence', label: 'Save a liquor licence', noun: 'the licence',
  blurb: 'The state liquor board is going to suspend the licence of {place} for a month on a complaint, and an owner who loses a month in this business loses the place.',
  cat: 'fix', from: 1934, to: 2019, victim: 'shop',
  place: { venues: ['bar', 'restaurant', 'nightclub'] },
  crew: [0, 1], roles: ['fixer'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { connected: 0.06, collegeman: 0.04, crooked: 0.04 },
  pay: [1200, 8000], heat: 3, danger: 0.02, base: 0.64, respect: 3,
  beats: ['crooked_clerk', 'inspector_early', 'press', 'honest_man'],
  ways: [
    { key: 'hearing', label: 'A hearing, with the right man in the room', hint: 'The hearing officer has had dinner. He knows who was at it.', skill: 'presence', roles: ['fixer'],
      win: [
        'The hearing officer had eaten a very good dinner, and he knew who else had been at it. The board voted three to nothing to drop the matter.',
      ] },
    { key: 'complainant', label: 'The complainant changes his mind', hint: 'A neighbour who wrote a letter, and now thinks about his own windows.', skill: 'nerve', odds: 0.04, heat: 3, menace: 2,
      win: [
        'The neighbour who wrote the letter thought again about his own windows and his own wife. He stood up at the hearing and said it had all been a misunderstanding.',
      ] },
    { key: 'transfer', label: "Put the licence in somebody else's name", hint: "A widow, a nephew, a priest's sister. The board is always more careful with widows.", skill: 'cunning', odds: 0.03, heat: -2,
      win: [
        "The licence went into a widow's name. The board is always gentle with widows, and the place stayed open and was never so busy.",
      ] },
  ],
  mess: [
    "The licence was saved, but the board's chairman said something about the neighbourhood at the end of the hearing, and nobody liked it.",
    'A letter in the newspaper next week asked why a certain licence had been treated so kindly.',
  ],
  fail: [
    'The board met, the board suspended, and the owner stood on the pavement and watched the sign come down.',
    'The complainant was a stubborn man with a good lawyer. The hearing lasted four hours, and the licence did not.',
  ],
  turns: [
    { key: 'sunday', blurb: 'Somebody saw {place} pour a drink on a Sunday morning. He was a man who has never in his life been seen anywhere else on a Sunday, and the board has noticed that too.', pay: 1.1 },
    { key: 'minor', blurb: 'A boy of nineteen was served at {place} on a very good set of papers. The board has the boy and his mother in the front row, and the mother brought a photograph.', odds: -0.03 },
    { key: 'fire', blurb: 'The fire marshal wrote up the exits at {place}. It is a long report, and the liquor board has just discovered it can read.', odds: 0.02, heat: 1 },
    { key: 'rival', blurb: 'A rival reported the owner of {place} to the board. The rival has a sister-in-law on the committee, and she has been bringing cake.', odds: -0.02, pay: 1.15 },
    { key: 'feast', blurb: 'The licence at {place} runs out on the first. The feast of the saint needs it on the thirtieth, and the saint has a very large procession and a very dry throat.', months: [5, 6, 7, 8], pay: 1.25 },
  ],
});
