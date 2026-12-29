// Lend a man the money. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const shylock = new Talk({
  key: 'shylock', label: 'Lend a man the money', noun: 'the loan',
  blurb: 'A man on {street} with a good trade and a bad winter needs two hundred dollars by Friday, and three banks have told him, in three different voices, that he is not the sort they lend to.',
  cat: 'hustle', from: 1920, to: 2019, pace: 'week', victim: 'civilian', mark: 'm',
  place: {},
  crew: [0, 1], roles: ['books', 'muscle'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { greedy: 0.06, collegeman: 0.04, cruel: 0.04, merciful: -0.06 },
  pay: [250, 2200], heat: 2, danger: 0.06, base: 0.74, respect: 2,
  beats: ['sob_story', 'welcher', 'hard_case'],
  ways: [
    { key: 'fair', label: 'Lend it at a rate he can nearly bear', hint: 'Five for six on the Friday. Steady money, and a man who tips his hat to you in front of his wife.', skill: 'acumen',
      win: [
        'Five for six on the Friday. The man paid on the dot with his hat in his hand and thanked you twice, which is more than a bank ever gets.',
      ] },
    { key: 'pledge', label: 'Take his car as pledge', hint: 'He pays faster. He also hates you every time you drive by.', skill: 'nerve', odds: 0.04, pay: 1.15, menace: 2,
      win: [
        'He left the car with you as pledge and the money came back on the day. He took the car away, and for a year looked at you in his mirror every time he drove past.',
      ] },
    { key: 'piece', label: 'Take a piece of his business instead of interest', hint: 'A quiet partner in a good shop is worth more than a loan, and eats free on Sundays. It takes a month to arrange.', skill: 'presence', odds: 0.02, pay: 1.4, months: 1,
      win: [
        'A quiet partner in a good shop beats interest. The papers went through on a Monday, and his wife sent over a cake with your name on it in icing.',
      ] },
  ],
  mess: [
    'He paid, but the neighbours saw who came to collect, and they have long memories and short tempers.',
    'The man paid in coins and made a speech about it. The whole block heard the speech.',
  ],
  fail: [
    'He had borrowed from three other men that week, and all three got there before you did.',
    'The house was shut up and the family gone. The key was under the mat with a note that said nothing at all.',
  ],
  turns: [
    { key: 'wedding', label: 'Lend a man the money for a wedding', blurb: "{victim} wants his daughter's wedding to be the best on {street}. The hall, the band and the priest come to more than a year of his wages, and his brother-in-law has already been to see the cake.", pay: 1.1 },
    { key: 'horses', blurb: '{victim} had a bad week at the track and a worse one at the dice. He is looking for a man who will not ask what the money is for, and has been trying to look as if he were not looking.', odds: -0.03 },
    { key: 'shop', blurb: "{victim}'s shop on {street} has lost money since the chain store opened on the corner. Without new stock he will lose the lease before the month is out, and the landlord has started to drop by to measure the windows.", pay: 1.15 },
    { key: 'hospital', label: 'Lend a man the money for the hospital', blurb: "{victim}'s wife is in the hospital and the bill is in the hall, waiting for him like a relative. He needs three hundred by the end of the month and has stopped being proud.", odds: 0.03, pay: 0.9, heat: -2 },
    { key: 'coal', label: 'Lend a man the money for the coal', blurb: 'The coal bill on {street} is two months late. {victim} has children and a cold stove and needs eighty dollars by Friday, and has begun to burn the porch chairs.', months: [10, 11, 0, 1, 2], pay: 0.85, heat: -2 },
  ],
  leads: [
    { def: 'collect', chance: 0.35, on: 'any', note: "A man you lent money to has stopped answering his door. He lives on {street}, and his wife tells everybody he's out, though his shoes are on the step." },
  ],
  more: [
    { title: 'The brother-in-law', text: 'He paid. He paid early, which they never do, and he has brought his brother-in-law with him, who has a wife, a van and an idea about ice cream.', ways: [0], opts: [
      { label: '"Tell me about the ice cream."', hint: 'The same money out again, on a man you have known four minutes.', skill: 'acumen', base: 0.55, ok: { pay: 1.5 }, bad: { pay: 0.5 }, okText: 'He pays on Fridays, in coins, in a paper bag that smells of vanilla.', badText: 'It rained from May to September.' },
      { label: '"One in a family is plenty."', hint: 'What he brought you, and the door.', ok: {}, okText: 'The brother-in-law said he understood. He left his card, which had a drawing of a cone on it.' },
    ] },
  ],
});
