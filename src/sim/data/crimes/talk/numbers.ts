// Start a numbers bank. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const numbers = new Talk({
  key: 'numbers', label: 'Start a numbers bank', noun: 'the numbers',
  blurb: "Nickels and dimes on three digits made from the day's total at the track: a neighbourhood of five thousand people bets on it every morning, and the man who holds the bank wins every day but one.",
  cat: 'hustle', from: 1920, to: 1985, oneGo: true,
  place: {},
  crew: [1, 3], roles: ['books', 'eyes', 'muscle'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { oldschool: 0.05, sharp: 0.05, collegeman: 0.04, greedy: 0.04 },
  pay: [600, 3600], heat: 3, danger: 0.05, base: 0.7, respect: 3,
  beats: ['beat_cop', 'welcher', 'press', 'partner_skims'],
  ways: [
    { key: 'runners', label: 'Put runners on every block, and keep the bank', hint: 'Boys on corners with slips. It takes three weeks, and then it runs by itself.', skill: 'acumen',
      win: [
        "Boys on the corners with slips, and a bank in the back of a grocer's. Inside three weeks the whole block was playing and the business ran itself.",
      ] },
    { key: 'fix', label: "Make the day's number come in thin", hint: 'The number is made by arithmetic from the handle at the track. Arithmetic can be leaned on.', skill: 'cunning', odds: 0.04, pay: 1.25, heat: 3,
      win: [
        "The number came off the day's handle at the track, and arithmetic can be leaned on. The number that came out was the one nobody had played.",
      ] },
    { key: 'banker', label: 'Buy the old bank from a tired man', hint: 'He is sick of the police and the runners. He wants a pension and a fishing boat.', skill: 'presence', odds: 0.02, pay: 1.1, months: 1,
      win: [
        'The tired old banker wanted a pension and a fishing boat. He sold you the bank with its runners and its ledgers and a long sigh, and went off to look at the sea.',
      ] },
  ],
  mess: [
    'A runner got picked up with a pocket full of slips. He has been to the station before, and the slips are with the sergeant.',
    { t: 'A number nobody expected came in on a Friday and the bank paid out plenty. The district still talks about it.', ways: ['runners', 'banker'] },
    { t: 'The number came in thin three Fridays running, and an old man on a stoop had chalked all three of them on the wall.', ways: ['fix'] },
  ],
  fail: [
    "The runners were all picked up on the same morning, and the bank in the back of the grocer's was a counter with nothing on it.",
    "The old bank's best runners went to a rival that week and took the slips with them. The new bank opened to an empty street.",
  ],
  turns: [
    { key: 'orphans', label: 'Take over a numbers bank', blurb: 'The bank that served {hood} for ten years was closed by the cops last week. Its runners are standing on the corners with nothing in their hands, looking for a man to work for.', pay: 1.1 },
    { key: 'church', blurb: 'The reverend at the church on {street} preaches against the numbers, and the sexton plays them every morning before the bell. Half the congregation does the same, and the other half keeps the dream book.', odds: 0.03 },
    { key: 'stoop', blurb: 'The women of {street} play their nickels on the stoop every morning, in housecoats, and not one has ever let a runner go by without a word about his mother.', pay: 0.9 },
    { key: 'rival_bank', blurb: 'A rival bank is paying six hundred to one, which the arithmetic does not allow. The runners on the corners have started to look at it, and then at the ground.', odds: -0.03, pay: 1.15 },
  ],
  more: [
    { title: 'Two, one, four', text: 'Every runner on {street} says the same thing tonight. Half the neighbourhood has played 214, because 214 was painted on the milk truck that hit the baker, and the baker got up. A careful man would lay some of it off downtown.', ways: [0, 2], opts: [
      { label: '"Hold it all."', hint: "If 214 doesn't come in, it is the best day you have had. If it does, you owe the whole street.", skill: 'nerve', base: 0.64, ok: { pay: 1.8 }, bad: { pay: 0.1 }, okText: 'It came in at 215. The baker has been apologising to people.', badText: 'It came in. You paid every stoop on {street}, one at a time, and the baker last.' },
      { label: '"Lay half of it off."', hint: 'Safe, and a fee to the man downtown.', ok: { pay: 0.95 }, okText: 'The man downtown took his half and asked after the baker.' },
    ] },
  ],
});
