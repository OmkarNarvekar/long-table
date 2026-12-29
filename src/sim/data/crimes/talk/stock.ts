// Pump a penny stock. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const stock = new Talk({
  key: 'stock', label: 'Pump a penny stock', noun: 'the stock',
  blurb: "A company with a mine in Nevada and no ore in it has a million shares at three cents, and a brokerage on {street} would sell the mine's shadow.",
  cat: 'paper', from: 1980, to: 2019, rank: 'soldier', federal: 1980,
  place: { wealthMin: 3 },
  crew: [1, 3], roles: ['talker', 'books'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { collegeman: 0.18, modern: 0.08, sharp: 0.06, oldschool: -0.06, slow: -0.08 },
  pay: [10000, 90000], heat: 8, danger: 0.01, base: 0.55, respect: 5,
  beats: ['press', 'heat_after', 'split'],
  ways: [
    { key: 'boiler', label: 'A boiler room with twenty phones', hint: 'Boys in white shirts calling dentists in Ohio, who love a tip.', skill: 'presence', roles: ['talker'],
      win: [
        'Twenty phones and twenty young men in white shirts, calling dentists in Ohio about a mine in Nevada. By the end of the month every dentist held a certificate and a hope.',
        'The young men read their script till they believed it, and the share price went up, and the dentists believed it too. By the day of the sale the stock was a beautiful thing.',
      ] },
    { key: 'broker', label: 'A broker who owes us', hint: "He puts it in his widows' accounts himself.", skill: 'acumen', odds: 0.1, need: 'debt',
      win: [
        "The broker who owed you put the stock into his clients' accounts himself, in the quiet of the afternoon, and they thanked him at Christmas.",
        'A trusted man dropped a little of the stock into every account he had. The price rose, the clients were delighted, and nobody asked what a mine was for.',
      ] },
  ],
  mess: [
    { t: 'A dentist in Ohio asked to see the mine, and the question went to a man at the Commission.', ways: ['boiler'] },
    { t: 'The price fell on a Friday, and a few of the young men spoke to a reporter.', ways: ['boiler'] },
    { t: 'One of his clients was a retired judge, who read his statements with a ruler.', ways: ['broker'] },
    'Somebody flew out to have a look at the company, and there was a man there selling lemonade.',
  ],
  fail: [
    { t: 'The Commission suspended trading on the Tuesday. The phones went on ringing in a room where nobody dared pick them up.', ways: ['boiler'] },
    { t: 'The stock went up and then down, and the dentists all wanted their money back at once, in a loud chorus.', ways: ['boiler'] },
    { t: 'The broker owed somebody else more, and had owed it for longer.', ways: ['broker'] },
    'The certificates came back from the printer with the name of another company on them, and it was a real one.',
  ],
  turns: [
    { key: 'pump', blurb: 'A drug company with a cure and no licence is about to be talked up by every broker with a telephone, first thing Monday. Half of them will believe it by lunch, which is the beauty of it.', pay: 1.2, heat: 3 },
    { key: 'merger', blurb: 'There is a merger that gets announced on Thursday. It has been mentioned, for a fee, to a few men who have been very quiet since and have all bought the same new overcoat.', pay: 1.3, odds: 0.03, heat: 2 },
    { key: 'launch', blurb: 'A technology company goes public in the autumn, and its underwriter has been very kind to a friend of the family. Lunch at the good place. Twice.', from: 1995, pay: 1.35, odds: -0.03 },
    { key: 'boiler', blurb: "The boiler room on {street} has a new script, forty salesmen in clip-on ties, and a widow on every list. Nobody in there has ever said the company's name twice the same way.", pay: 1, odds: 0.04 },
  ],
  more: [
    { title: 'Nine hundred dentists', text: "The mine in Nevada has gone from three cents to four dollars, and in the morning it is supposed to go back. Tonight there's a message from a convention of dentists. There are nine hundred of them in one hotel, and they have heard about it.", opts: [
      { label: '"Hold it up another day."', hint: 'Nine hundred dentists, if nobody else sells first.', skill: 'nerve', base: 0.5, ok: { pay: 1.6, heat: 5 }, bad: { pay: 0.4, heat: 9 }, okText: 'They bought it between the fillings and the fish. By noon it was a hole in Nevada again.', badText: 'The dentists slept on it. In the morning they sold what they had bought the day before, and so did everybody.' },
      { label: '"Sell. Before breakfast."', hint: 'What it is worth tonight.', ok: {}, okText: 'It was back to three cents by lunch. There is still no ore in it.' },
    ] },
  ],
});
