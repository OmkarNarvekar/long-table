// Take a share of the parish bingo. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const bingo = new Hold({
  key: 'bingo', label: 'Take a share of the parish bingo', noun: 'the bingo',
  blurb: 'Every Tuesday {place} holds bingo for the parish, and it takes in more than the Sunday collection. Three ladies and a cashbox count it, and one of the ladies wears the hat everybody talks about.',
  cat: 'hustle', from: 1946, to: 1995, oneGo: true,
  place: { venues: ['social_club'] },
  crew: [1, 2], roles: ['inside', 'books'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { devout: 0.05, oldschool: 0.05, greedy: 0.04, godless: -0.04 },
  pay: [500, 3000], heat: 2, danger: 0.02, base: 0.72, respect: 2,
  beats: ['monsignor', 'honest_man', 'priest_passing', 'inspector_early'],
  ways: [
    { key: 'supply', label: 'Sell the hall its cards, its blowers and its prizes', hint: "A supplier's margin on everything, and a seat on the committee.", skill: 'acumen',
      win: [
        'The cards, the blowers and the prizes all came from your man. The committee got a seat for nothing and the margin went into a drawer with a very good lock.',
      ] },
    { key: 'count', label: 'Count the cashbox with the ladies', hint: 'Somebody carries it to the night safe. Somebody always does.', skill: 'cunning', odds: 0.04, pay: 1.2, heat: 2,
      win: [
        "The ladies counted the cashbox with a priest's blessing and a pencil. The figure written down ran shy of the figure counted, and nobody on earth ever looked at the pencil.",
      ] },
    { key: 'big', label: 'A big Saturday, with a car as the prize', hint: 'The whole district comes. The car is a loan from a dealer who owes you.', skill: 'presence', odds: 0.02, pay: 1.35, months: 1,
      win: [
        'The whole district came for the Saturday, with a car for a prize. The car was a loan from a dealer who owed you. It went home with a widow, and the hall cheered her.',
      ] },
  ],
  mess: [
    'A winner with a voice like a tram announced that her card had been called three times before. Several people agreed.',
    'The monsignor looked at the takings, then at the figure in the book, and stayed quiet a good while.',
  ],
  fail: [
    'Bingo was cancelled for a funeral. The hall stood dark and the cards stayed in the box.',
    'A new priest had come to the parish that week and counted the cashbox himself. He was not a man to miscount twice.',
  ],
  turns: [
    { key: 'jackpot', blurb: 'The jackpot at {place} has grown for eleven weeks. It now stands at a figure every priest in the district would like to see in the plate, and two of them have come to play.', pay: 1.3, heat: 1 },
    { key: 'roof', label: 'Take a share of the bingo for the roof', blurb: 'The parish needs a new roof, and the bingo at {place} has been told to make a thousand by Easter, which is a great many dimes. Monsignor counts them himself, wetting his thumb.', pay: 1.15, heat: -1 },
    { key: 'ladies', blurb: 'The bingo at {place} is run by the same three ladies who have run it since the war. None of them has ever been seen to add a column twice, and none of them forgets who owes her a pie plate.', odds: -0.03, pay: 0.9 },
    { key: 'christmas', label: 'Take a share of the Christmas bingo', blurb: 'The Christmas bingo at {place} has a turkey for every winner and a hall full of men holding cards for their wives, who are home cooking the other turkey.', months: [10, 11], pay: 1.2 },
  ],
  more: [
    { title: 'The car on the stage', text: 'The ladies have counted the box twice and gone home happy. There are four hundred people still in the hall with nothing to do, and a motor car up on the stage with a ribbon on it, waiting for the Easter raffle.', ways: [0, 1], opts: [
      { label: '"Sell them tickets for the car."', hint: 'Every one of them will want it. One of them has to get it.', skill: 'presence', base: 0.58, ok: { pay: 1.6, heat: 1 }, bad: { pay: 1.1, fx: 'outrage' }, okText: 'It was won by a nun, who cannot drive, and who sold it back to you for the price of a roof.', badText: 'The ticket that came out belonged to a man nobody had ever seen before. Four hundred people looked at him, and then they looked at you.' },
      { label: '"Let them go home. It\'s a church."', hint: 'The box as it stands.', ok: { fx: 'honour' }, okText: 'Father locked the hall himself and gave you the last of the coffee cake.' },
    ] },
  ],
});
