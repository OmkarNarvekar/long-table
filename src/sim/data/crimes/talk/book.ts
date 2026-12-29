// Book the big fight. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const book = new Talk({
  key: 'book', label: 'Book the big fight', noun: 'the book on the fight',
  blurb: 'The whole neighbourhood wants a piece of the middleweight fight on Saturday, and the regular book is in the hospital with a gallbladder and a loud wife.',
  cat: 'hustle', from: 1920, to: 2019,
  place: {},
  crew: [0, 1], roles: ['books', 'muscle'], lead: { acumen: 0.8, nerve: 0.2 },
  fits: { gambler: 0.06, sharp: 0.05, collegeman: 0.04 },
  pay: [600, 4200], heat: 2, danger: 0.05, base: 0.7, respect: 2,
  beats: ['welcher', 'beat_cop'],
  ways: [
    { key: 'lay', label: 'Lay off the big money', hint: 'Spread the risk with the other books. Smaller, safer, and nobody writes you a poem.', skill: 'acumen', odds: 0.08, pay: 0.8,
      win: [
        'The big money was spread across four other books. When the result came in the arithmetic leaned your way, and the week was good without being wild.',
        'The risk went out across the city in small pieces and the favourite came home. The district was paid out smiling, and a modest wad stuck to your hands.',
      ] },
    { key: 'hold', label: 'Hold every bet ourselves', hint: 'If the favourite wins, it is a fine week. If he loses, it is a very long one.', skill: 'nerve', pay: 1.7, odds: -0.1,
      win: [
        'The favourite let them down, every dollar stayed in the room, and a lot of men went home to think about their rent.',
        'Every bet held in the one room, and the result went the way the money hoped. The back room was a pleasant place that Saturday night.',
      ] },
  ],
  mess: [
    'A winner got paid late, and a late payment is a story with legs.',
    'The man who owed the most would not pay, and said so at the bar. The bar enjoyed it.',
  ],
  fail: [
    'The favourite won with something to spare, the whole district got paid, and the book sat there pale as a candle with an empty drawer.',
    "Nobody placed a bet. The event was called off at the last minute, the money went back, and a week's work went with it.",
  ],
  turns: [
    { key: 'series', blurb: 'The whole neighbourhood has money on the World Series, and the regular bookie on {street} has taken more than he can pay if the wrong team wins. He prays to the right one, loudly.', months: [9], pay: 1.3 },
    { key: 'derby', blurb: 'The big race is Saturday and every kitchen on {street} has a dime on it. The man who runs the book has gone to see his sister. He has no sister.', months: [4], pay: 1.25 },
    { key: 'radio', blurb: 'The heavyweight bout is on the radio Friday night, and every window on {street} has a set turned up. Everybody has an opinion and a dollar, and the opinions are worse.', from: 1925, to: 1960, pay: 1.1 },
    { key: 'playoffs', blurb: 'The playoffs have started and the office pools on {street} are the biggest in years. Somebody has to hold the money, and the man who does it will need an honest face.', from: 1955, pay: 1.1, odds: 0.02 },
    { key: 'parlay', blurb: 'The parlay cards that go round the shops on {street} every Thursday are printed in a basement that smells of ink and cat, and every one of them has a vig built in.', from: 1950, odds: 0.04, pay: 0.9 },
    { key: 'barber', blurb: 'The book in the back of the barber shop on {street} takes bets on anything with a score. The barber has been seen with a very large roll and a very small haircut.', pay: 1 },
    { key: 'bar_book', blurb: 'The book at the end of the bar on {street} is a man with a notebook, a telephone and a limit he stopped keeping in March. He takes bets in pencil.', odds: 0.03, heat: 1 },
    { key: 'parish_pool', blurb: 'The parish football pool on {street} is the biggest in the district. The treasurer is a priest who has no idea of the odds and prays for the underdog.', pay: 0.9, heat: -2 },
  ],
  leads: [
    { def: 'shylock', chance: 0.4, on: 'any', note: "After the big fight the men who lost need money to cover it by Monday, and they are asking around for somebody who has it and won't ask what for." },
  ],
  more: [
    { title: 'The chauffeur', text: "Ten minutes before the bell a man in a chauffeur's cap puts an envelope on the bar. His employer would like all of it on the other fellow. It is more than the rest of the book put together.", opts: [
      { label: '"Tell him he\'s on."', hint: 'If the other fellow wins, it is the worst night you have had.', skill: 'acumen', base: 0.57, ok: { pay: 1.8 }, bad: { pay: 0.3 }, okText: 'The other fellow went down in the second and lay there with his eyes open, thinking about it. The chauffeur took his cap off for the count.', badText: 'The other fellow won it in the fourth. You paid the chauffeur, and he counted it, and he was quick at counting for a man who drives a car.' },
      { label: '"Book\'s closed. I can hear the bell."', hint: 'The small bets, and a quiet night.', ok: {}, okText: "He took the envelope to the bar across the street. They don't have a book across the street any more." },
    ] },
  ],
});
