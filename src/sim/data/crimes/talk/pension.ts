// Borrow from a union pension fund. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const pension = new Talk({
  key: 'pension', label: 'Borrow from a union pension fund', noun: 'the pension loan',
  blurb: "The pension fund of a local the family is friendly with sits on money that belongs to old men who won't need it for twenty years, if they live.",
  cat: 'paper', from: 1950, to: 2019, rank: 'soldier', federal: 1958,
  place: { seat: 'union' },
  crew: [0, 1], roles: ['books', 'fixer'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { collegeman: 0.14, connected: 0.06, greedy: 0.04 },
  pay: [10000, 60000], heat: 6, danger: 0.01, base: 0.55, respect: 6,
  beats: ['heat_after', 'press'],
  ways: [
    { key: 'loan', label: 'A loan for a hotel in the desert town', hint: 'The hotel is real. Some of the money even goes into it.', skill: 'acumen', roles: ['books'],
      win: [
        { t: "The fund lent the money for a hotel in the desert town. The hotel was real and some of the money went into it. The rest sat in a bank under a name that is not the family's.", not: ['nursing_home', 'building'] },
        { t: 'A board picked for the purpose approved the loan, and the hotel went up in the sun like a wedding cake. The old men of the local never saw it.', not: ['nursing_home', 'building'] },
        'The fund lent the money on the strength of a drawing. Some of it went into the building, and the rest went to a bank with a palm tree on its writing paper.',
      ] },
    { key: 'trustees', label: 'The trustees vote the way they are told', hint: 'They were picked for it. They know they were.', skill: 'presence', roles: ['fixer'],
      win: [
        'The trustees voted the way they were told, because they were picked for it. The whole thing took twenty minutes and a plate of sandwiches.',
        "A show of hands in a hotel room, and the old men's money went from one pocket to another smooth as water.",
      ] },
  ],
  mess: [
    'A pensioner wrote to the Labor Department in pencil.',
    'A trustee nobody had told resigned in tears, and the letter was printed.',
  ],
  fail: [
    "The Labor Department had a man in the fund's office that month reading the minutes, and he was a man who read the minutes.",
    'The board voted no, by one, and the one was an old man whose wife had told him to.',
  ],
  turns: [
    { key: 'hotel', blurb: "The hotel workers' fund has a hundred million dollars sitting in it and a trustee who would love to lend some to a man building a hotel. The trustee has a boat and a second wife, in that order.", pay: 1.25 },
    { key: 'building', blurb: "A friendly local's fund will lend on a building nobody else wants, to a man who is not looking for a building. Everybody at the lunch has agreed not to ask why.", odds: 0.03 },
    { key: 'nursing_home', blurb: 'A nursing home needs a mortgage, and the pension fund of an old union needs a friend. Grandmothers will be sitting in the lobby throughout.', pay: 0.9, heat: -2 },
    { key: 'casino', blurb: 'A man has a licence for a hotel with a gambling room and a very large loan he swears he will pay back from the table. He swears it a lot.', from: 1970, pay: 1.4, heat: 3 },
  ],
});
