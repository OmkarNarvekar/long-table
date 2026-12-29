// Rig a construction bid. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const bid = new Talk({
  key: 'bid', label: 'Rig a construction bid', noun: 'the bid',
  blurb: "The city is putting a new school out to bid, and six concrete companies want it. Only one is going to bid low, and everybody knows who it'll be.",
  cat: 'paper', from: 1946, to: 2019,
  place: { racket: 'construction' },
  crew: [0, 1], roles: ['fixer', 'books'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { collegeman: 0.12, oldschool: 0.04, connected: 0.06 },
  pay: [5000, 30000], heat: 3, danger: 0.01, base: 0.6, respect: 5,
  beats: ['press', 'inspector'],
  ways: [
    { key: 'club', label: 'The club decides who bids low this time', hint: 'Everybody gets a turn. Everybody pays, and the club buys the lunch.', skill: 'presence', roles: ['fixer'],
      win: [
        'The club met on a Thursday and decided who would bid low this time. Everybody got a turn, everybody paid, and the school went to the concrete company that was due.',
        'Six concrete companies, five of them very polite about it, and one that went home with the contract at a low price on paper and a high one in fact.',
      ] },
    { key: 'inspector', label: 'The inspector finds problems with the other bids', hint: '$1,000 to a man with a clipboard and a sore tooth.', skill: 'acumen', cost: 1000, odds: 0.08,
      win: [
        'A hundred and sixty dollars to a man with a clipboard. The other bids turned out to have problems in the third paragraph, and the one bid left was clean.',
        'The inspector found a problem in every bid but one and wrote them up on very official paper, and the contract went where it was meant to.',
      ] },
  ],
  mess: [
    'A bidder who lost made a great deal of noise in the lobby of city hall.',
    'A newspaper columnist wrote a line about how often the same names win.',
  ],
  fail: [
    'A new man at the city had been told to look at every bid. He looked at every one, and he was not a man you could tell anything.',
    { t: 'One of the six companies refused to join the club, bid low, meant it, and won.', ways: ['club'] },
    { t: "The inspector found problems with every one of the bids, yours first. He was very thorough once he'd started.", ways: ['inspector'] },
  ],
  turns: [
    { key: 'bridge', blurb: 'The city is putting a bridge approach out to bid, and the concrete companies have a very comfortable arrangement among themselves. They share a golf club. None of them can play.', pay: 1.3 },
    { key: 'housing', blurb: 'A public housing project is on the table, and each concrete company has been told whose turn it is. One of them has not been told yet and is making a scene at the Elks.', pay: 1.1, odds: 0.03 },
    { key: 'sewer', blurb: "A sewer contract in the next borough has one low bidder, and the low bidder has a cousin in the engineer's office. Nobody is hiding it. That is how sure they are.", pay: 0.9, heat: -2 },
    { key: 'stadium', blurb: "They have drawn up the stadium three times, and each time somebody different won the steel. This time the architect's wife wants the box seats, which complicates things.", from: 1960, pay: 1.4, heat: 2 },
  ],
  leads: [
    { def: 'pension', chance: 0.3, note: 'The contractors who won the school want a loan for the next one. They know a pension fund that is short of friends and long on cash.' },
  ],
  more: [
    { title: 'The gymnasium', text: 'The low bid was the right bid. The man from the school board has unrolled the drawings again. There is also to be a gymnasium, and he would like to know who is going to be lucky.', opts: [
      { label: '"I\'ll ask around."', hint: 'The same six companies, twice in one month.', skill: 'discretion', base: 0.54, ok: { pay: 1.5, heat: 4 }, bad: { pay: 0.9, heat: 10 }, okText: 'The six of them took it in turn to cough. The gymnasium has a very fine floor.', badText: 'A clerk on the second floor had a good memory, and laid the two sets of envelopes side by side.' },
      { label: '"Let somebody honest win something."', hint: 'The school, and the usual cut.', ok: {}, okText: 'An honest man got it and lost his shirt on it. He has asked if he can join the club.' },
    ] },
  ],
});
