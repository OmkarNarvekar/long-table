// Bust out a restaurant. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const bustout = new Talk({
  key: 'bustout', label: 'Bust out a restaurant', noun: 'the bust-out',
  blurb: 'The owner of {place} owes the family more than the place is worth. He signs it over, and the place keeps its good name with the suppliers for six more weeks.',
  cat: 'paper', from: 1930, to: 2019, victim: 'shop', months: 2,
  place: { venues: ['restaurant', 'nightclub'] },
  crew: [1, 2], roles: ['books', 'talker'], lead: { acumen: 0.7, presence: 0.3 },
  fits: { collegeman: 0.1, greedy: 0.06, sharp: 0.05, merciful: -0.04 },
  pay: [5000, 28000], heat: 6, danger: 0.02, base: 0.6, respect: 4,
  beats: ['press', 'sob_story'],
  ways: [
    { key: 'credit', label: 'Order on credit from every supplier, sell it out the back', hint: 'Veal, liquor, linen, all on account. Then the doors close, and the tablecloths go to a cousin in Queens.', skill: 'acumen', roles: ['books'],
      win: [
        'Meat, liquor, linen and glass, all on account, all out the back door in a truck. Then the doors shut and the creditors came and found a fine name over an empty kitchen.',
        'The suppliers loved such a fine customer. They delivered and delivered and sent the bills a month late, and by then there was nobody to send them to.',
      ] },
    { key: 'burn', label: 'Strip it, then burn it', hint: 'The insurance pays for stock that was never there.', skill: 'cunning', pay: 1.2, heat: 5, burns: true,
      win: [
        'The place was stripped and the fire did the rest. The insurance paid for what was no longer there, and the owner went to Florida for his health.',
        "Everything that could be carried went out the back in the night, and everything that couldn't was burned. The claim was a handsome one.",
      ] },
  ],
  mess: [
    'A supplier with a long memory and a short temper turned up at the restaurant on the last night and sat at the best table.',
    'The owner left a note on the door that was nasty about the family, and the neighbours read it.',
  ],
  fail: [
    'The suppliers had been talking. They all came the same morning with the same bills and the same hard looks.',
    'The owner paid every bill in one afternoon with money from a rich uncle nobody had heard of, and the place has never had better credit.',
  ],
  turns: [
    { key: 'wine', blurb: 'The owner of {place} has bought wine on credit for nine months, and drinks a good deal of it himself. The wine merchant is a friend of the family, which is the only reason he is still alive to be robbed.', pay: 0.9, odds: 0.03 },
    { key: 'holiday', blurb: 'The new restaurant at {place} opened on a loan and a chef who cries when you send the veal back. Come the holidays he will order everything in the city, on paper, and pay for none of it.', months: [9, 10], pay: 1.3 },
    { key: 'nightclub', blurb: 'The singer at {place} sells the room out every night. The manager cannot add, drinks his lunch, and keeps the books in a hatbox. In a week they will be public.', venues: ['nightclub'], pay: 1.25, heat: 2 },
    { key: 'gambler', blurb: 'The owner of {place} owes the book more than the place is worth. A man in a good suit told him over coffee that he is going to be sold to somebody. He has stopped eating the coffee cake.', odds: 0.04 },
    { key: 'suppliers', blurb: 'The owner of {place} has a hundred suppliers who each think he is their best customer. He has no intention of paying a single one, and is ordering more.', pay: 1.1 },
  ],
  leads: [
    { def: 'torch', chance: 0.4, note: 'The place that was busted out is an empty shell with a full insurance policy. The owner keeps asking, in the voice of a man asking about the weather, whether something might happen to it.' },
  ],
  more: [
    { title: 'The liquor man', text: "Every supplier in the city has been very patient, and {place} is down to its walls. The liquor man telephones. He has heard there's a wedding there on Saturday, and does he send forty cases or sixty?", opts: [
      { label: '"Sixty. It\'s a big wedding."', hint: 'One last delivery. He is a man who likes weddings.', skill: 'presence', base: 0.56, ok: { pay: 1.3, heat: 3 }, bad: { pay: 0.9, heat: 8 }, okText: 'It came in at the front and went out at the back without touching the floor. He sent a card for the bride.', badText: 'He came himself, with the sixty, to kiss the bride.' },
      { label: '"There\'s no wedding. Put the chairs up."', hint: 'What you have had out of it already.', ok: {}, okText: 'You turned the sign round yourself. The owner asked if he could keep it.' },
    ] },
  ],
});
