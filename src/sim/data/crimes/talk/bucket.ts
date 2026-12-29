// Open a bucket shop. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const bucket = new Talk({
  key: 'bucket', label: 'Open a bucket shop', noun: 'the brokerage',
  blurb: 'A back room on {street} with a ticker, a blackboard and a dozen telephones takes the savings of clerks and widows on stocks that were never bought, and the man at the blackboard is looking for salesmen.',
  cat: 'paper', from: 1920, to: 1935,
  place: { wealthMin: 3 },
  crew: [1, 3], roles: ['talker', 'books'], lead: { presence: 0.6, acumen: 0.4 },
  fits: { handsome: 0.06, collegeman: 0.05, sharp: 0.04, greedy: 0.04 },
  pay: [3000, 24000], heat: 6, danger: 0.02, base: 0.58, respect: 4,
  beats: ['press', 'honest_man', 'agents', 'cheat_caught'],
  ways: [
    { key: 'board', label: 'Run the blackboard and the phones', hint: 'Every sale is a bet against the customer. Every customer is told he is winning.', skill: 'presence', roles: ['talker'],
      win: [
        'A man at the blackboard chalked a rising price and a dozen men on the telephones sold it. Every sale was a bet against the customer, and every customer was told he was winning.',
      ] },
    { key: 'crash', label: 'Close the doors the week before a bad day', hint: 'The books are cooked and the room is empty by Monday. The salesmen are paid off in cash.', skill: 'cunning', odds: 0.04, pay: 1.3, heat: 4,
      win: [
        'The doors shut the week before a bad day and the books were cooked. By Monday the room was empty and the salesmen had been paid off in cash and told to go to Florida.',
      ] },
    { key: 'tips', label: 'A newsletter of tips, mailed to the hopeful', hint: 'Slow, quiet and legal on a good day. A thousand envelopes and a hundred answers.', skill: 'acumen', odds: 0.02, heat: -3, months: 1,
      win: [
        'A thousand envelopes, a hundred answers and a newsletter sure about everything. The money came in by the post in postal orders and dimes.',
      ] },
  ],
  mess: [
    'A widow in the next borough lost her whole pension and wrote to the newspaper, and the newspaper printed the address.',
    "A customer who made money talked about it at the barber's, and the man in the next chair was an investigator.",
  ],
  fail: [
    'The district attorney closed the room on a Thursday with a dozen men in overcoats, and an officer wiped the blackboard clean with his sleeve.',
    'The market rose and kept rising, every customer made money, and the shop paid out till the safe was empty.',
  ],
  turns: [
    { key: 'club', blurb: "A club of widows on {street} has a dead husband's insurance and a nephew who works for the shop. They meet on Thursdays over a cake and a ledger.", pay: 1.1 },
    { key: 'barbers', blurb: "The barbers on {street} each put their savings in the same stock on the same man's tip, and now they are not speaking. Four men with razors and a grievance, and nobody shaves.", odds: 0.03 },
    { key: 'boom', label: 'Open a bucket shop in the boom', blurb: 'The market has not gone down in two years. Every barber and bootblack on {street} has a friend who made a thousand dollars, and a story about it.', from: 1920, to: 1929, pay: 1.35 },
    { key: 'tipster', label: 'Open a bucket shop on the wireless', blurb: 'A man with a smooth voice tells a thousand listeners every night which stocks to buy. The back room sells them to him at breakfast.', from: 1925, pay: 1.2 },
    { key: 'closed_bank', label: "Open a bucket shop for a closed bank's savers", blurb: "The bank on {street} shut with everybody's savings in the vault. The people who kept accounts there stand on the steps all day, and they will listen to anybody in a hat.", from: 1930, to: 1933, pay: 1.1, heat: 2 },
  ],
  more: [
    { title: 'The hatbox', text: "It is four o'clock and the blackboard is full of other people's savings. A woman in a veil has asked for the manager. She has sold a house. She would like copper, please, all of it, and she has brought the money in a hatbox.", ways: [0, 1], opts: [
      { label: '"Copper is a fine choice, madam."', hint: 'A whole house, if she is what she looks like.', skill: 'presence', base: 0.57, ok: { pay: 1.8 }, bad: { pay: 0.9, heat: 10 }, okText: 'She had a cup of tea and a receipt with an eagle on it. She took the hatbox home again, because it was a good hatbox.', badText: "She was the district attorney's sister, and somebody had written down the numbers of the top two layers." },
      { label: '"Buy a house, madam. Buy the same one."', hint: "The day's takings, and one widow with a roof.", ok: { fx: 'mercy' }, okText: 'She did. At Easter she sent the firm a card, but the firm had moved.' },
    ] },
  ],
});
