// Run stolen credit cards. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const plastic = new Talk({
  key: 'plastic', label: 'Run stolen credit cards', noun: 'the credit cards',
  blurb: 'Waiters at the good restaurants copy down card numbers for a dollar each, and a man in a back room turns them into television sets.',
  cat: 'paper', from: 1970, to: 2019, federal: 1970,
  place: {},
  crew: [1, 2], roles: ['inside', 'books'], lead: { cunning: 0.6, acumen: 0.4 },
  fits: { modern: 0.08, collegeman: 0.06, sharp: 0.04, oldschool: -0.05 },
  pay: [1500, 9000], heat: 5, danger: 0.02, base: 0.64, respect: 2,
  beats: ['buyer_cop', 'seen'],
  ways: [
    { key: 'waiters', label: 'Through waiters at the good restaurants', hint: 'Slow, steady, and tips are down.', skill: 'cunning', roles: ['inside'],
      win: [
        "The waiters wrote the numbers on the backs of their order pads for a dollar each. By the end of the month a man in a back room had a drawer full of other people's lives.",
        'Slow and steady. A waiter, a card, a number on a napkin, and a man in a back room with a very good machine and a fine memory for names.',
      ] },
    { key: 'mailroom', label: 'Out of the post office mail room', hint: 'New cards still in their envelopes, gone before anybody knows to miss them.', skill: 'cunning', odds: 0.08, pay: 1.3, need: 'tip',
      win: [
        'The new cards came out of the mail room in their envelopes before anyone knew they were missing, and the owners never knew till the bill came.',
        'A post office clerk with a drawer and a debt. The envelopes went home in his coat and came back in the morning empty.',
      ] },
  ],
  mess: [
    'A woman in the suburbs found a charge for a hotel she had never seen and wrote the company a letter.',
    { t: 'A waiter was seen copying a number, and a manager wrote down his name.', ways: ['waiters'] },
    { t: 'One whole street had been waiting three weeks for its cards, and its people had begun to talk to each other about it.', ways: ['mailroom'] },
  ],
  fail: [
    { t: "The restaurant had been warned and the waiters had been warned, and the cards in the book that month were the police's.", ways: ['waiters'] },
    { t: 'The mail room was full of inspectors who had been counting the envelopes for a week.', ways: ['mailroom'] },
    'The man in the back room had bought forty television sets on the one card. The company rang its owner to congratulate him.',
  ],
  turns: [
    { key: 'hotel', blurb: 'The concierge at the hotel on {street} sees four hundred cards a day. He has a pocket reader, a daughter at college and a hat he has been told to keep his mouth under.', pay: 1.1 },
    { key: 'airline', blurb: 'A man at an airline reservations desk has a list of every card that bought a ticket this year. He keeps it in his sock, on account of a rumour about the cleaners.', pay: 1.2, odds: 0.03, heat: 2 },
    { key: 'telephone', blurb: 'The mail-order catalogue takes its orders by telephone all week. The girl who types them cannot spell, but she never forgets a number, and she has just been passed over for a raise.', from: 1975, to: 2005, odds: 0.05 },
    { key: 'pump', blurb: 'The pump on {street} reads every card twice. The kid at the till has never once been asked why, and would not tell you if he were.', from: 1985, pay: 0.9, heat: -2 },
    { key: 'catalogue', blurb: 'The man who prints the catalogue for a mail-order house on {street} keeps a list of every card number ever read out over the telephone. He keeps it in a Bible.', pay: 1.1 },
  ],
  more: [
    { title: 'The one that does not stop', text: 'By Friday the cards are all dead, as they are supposed to be. One is not. It belongs to somebody who never looks at the bill, and this afternoon it bought a second piano.', opts: [
      { label: '"Let\'s find out what it\'ll stand."', hint: 'Somebody, somewhere, opens the envelope in the end.', skill: 'cunning', base: 0.5, ok: { pay: 1.7, heat: 3 }, bad: { heat: 11 }, okText: 'It stood eleven weeks, a boat engine and a fortnight in the islands.', badText: 'It belonged to the wife of a man at the card company. She had been putting the slips in a folder for you.' },
      { label: '"Cut it up. Nobody\'s that rich."', hint: "The week's work, and an early night.", ok: {}, okText: 'It took the good scissors.' },
    ] },
  ],
});
