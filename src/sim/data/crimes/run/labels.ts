// Print the labels. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const labels = new Run({
  key: 'labels', label: 'Print the labels', noun: 'the labels',
  blurb: 'A printer on {street} can reproduce the label of any Scotch in the world down to the last stitch of the thistle, and a barrel of rye cut with water and tea does the rest.',
  cat: 'paper', from: 1920, to: 1933, goods: true,
  place: { wealthMax: 3 },
  cargo: 'Scotch',
  crew: [1, 2], roles: ['mechanic', 'books'], lead: { cunning: 0.6, acumen: 0.4 },
  fits: { patient: 0.05, sharp: 0.05, didtime: 0.04, honest: -0.05 },
  pay: [1000, 6000], heat: 5, danger: 0.04, base: 0.68, respect: 2,
  beats: ['bad_batch', 'inspector', 'buyer_cop', 'deadline'],
  ways: [
    { key: 'printer', label: 'The printer does the labels, and you fill the bottles', hint: 'A good label sells ten dollars of bad liquor for forty.', skill: 'cunning', roles: ['mechanic'],
      win: [
        "The printer did the labels down to the last stitch of the thistle, the bottles were filled in a cellar, and a dollar's worth of bad liquor sold for forty.",
      ] },
    { key: 'cellar', label: 'Re-bottle the real thing, stretched', hint: 'Real Scotch, thinned with something worse. It keeps well, which is the problem.', skill: 'acumen', odds: 0.03, pay: 1.1, heat: 2,
      win: [
        'Real Scotch thinned with something worse. It kept well, which was the trouble, and a hundred cases left the cellar looking exactly like the genuine article.',
      ] },
    { key: 'sell', label: 'Sell to the men who do not read labels', hint: 'A hotel bar on a Friday. Nobody asks. They are very grateful.', skill: 'presence', odds: 0.02, pay: 0.9, heat: -1,
      win: [
        'A hotel bar on a Friday night. Nobody asked, every man who drank it was grateful, and the barman took his cut with a grave and honest face.',
      ] },
  ],
  mess: [
    'A man in a hotel bar found a bad taste in his glass and said so, and a waiter looked quickly at the label.',
    { t: 'The printer boasted about his work to a man at a bar, who happened to be a customs inspector.', ways: ['printer'] },
    'The paste was cheap. On a warm night the labels slid down to the bottom of every bottle in the room.',
  ],
  fail: [
    { t: 'The labels were perfect and the whisky was tea. The first buyer knew the difference at once and said so, loudly, in a restaurant.', ways: ['printer', 'sell'] },
    { t: 'A Prohibition agent found the cellar. He was following a rat.', ways: ['printer', 'cellar'] },
    "The bottles had been washed in the same tub as the dog. The customers couldn't say what it was, but they could say that it was something.",
  ],
  turns: [
    { key: 'hotel', blurb: 'A hotel bar on {street} pours Scotch for men who have never tasted it. They pay the Scotch price, and they say it is smoother than last time.', pay: 1.1 },
    { key: 'banquet', blurb: 'A lodge dinner for four hundred wants a case of Scotch to every table. The secretary asks no questions about the label, and takes a cigar for not asking.', pay: 1.3, heat: 1 },
    { key: 'taste', blurb: 'The man who buys for the speakeasy on {street} cannot tell Scotch from rye, from tea, or from his wife. It is the most useful thing about him.', odds: 0.04 },
    { key: 'wedding', blurb: 'The father of the bride on {street} wants the real thing for the toast and has told the whole parish so. The label is a very fine one, and he has a very fine nose.', odds: -0.03 },
  ],
  more: [
    { title: "The senator's daughter", text: 'The last crate has gone, with a thistle on every bottle. A caterer is at the door in a sweat. He has two hundred guests on Saturday who have been promised real Scotch, and the father of the bride is a senator.', ways: [0, 1], opts: [
      { label: '"He\'ll have the twelve-year-old."', hint: 'It is eleven days old.', skill: 'cunning', base: 0.55, ok: { pay: 1.6 }, bad: { pay: 0.9, heat: 9 }, okText: 'The senator asked the name of it and wrote it on his cuff.', badText: 'A senator knows what he votes against. He could tell from across the lawn.' },
      { label: '"For a wedding, you give them the real thing."', hint: 'Four good cases, out of your own cellar.', ok: { pay: 0.88, fx: 'honour' }, okText: 'The bride danced with the caterer.' },
    ] },
  ],
});
