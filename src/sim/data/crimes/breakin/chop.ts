// Strip a car for parts. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const chop = new BreakIn({
  key: 'chop', label: 'Strip a car for parts', noun: 'the parts',
  blurb: 'The man who runs {place} will pay for anything with a good engine and a bad history, and he has a paint booth at the back that has never held a can of paint.',
  cat: 'theft', from: 1950, to: 2019, pace: 'week', oneGo: true, goods: true,
  place: { venues: ['garage', 'yard'] },
  cargo: 'car parts',
  crew: [1, 2], roles: ['mechanic', 'wheelman'], lead: { cunning: 0.7, nerve: 0.3 },
  fits: { patient: 0.06, orphan: 0.04, robust: 0.03, sharp: 0.03, honest: -0.05 },
  pay: [1200, 6000], heat: 5, danger: 0.05, base: 0.7, respect: 2,
  beats: ['dog', 'roadblock', 'beat_cop', 'fence_low'],
  ways: [
    { key: 'order', label: 'To order, for a dealer who needs one panel', hint: 'Steal the exact car. The dealer pays for that and nothing else.', skill: 'cunning', odds: 0.05, pay: 1.15,
      win: [
        'The dealer needed one panel and would pay for nothing else, so you stole the exact car, and it was in pieces in the paint booth before breakfast.',
        'The order was for a left fender in a colour nobody likes. The car that wore it was found by the end of the week, and the fender was in another state by the end of the day.',
      ] },
    { key: 'whole', label: 'Sell the whole car, new papers and all', hint: 'A forger, a plate and a quiet drive across the river.', skill: 'acumen', pay: 1.1, heat: 2, roles: ['books'],
      win: [
        "A new plate, new papers and a quiet drive across the river, and the car went to a family in the next state who'll never know its history.",
        'The forger did the papers in an afternoon, and the car was washed, waxed and sold by Saturday to a man who said what a lovely colour it was.',
      ] },
    { key: 'night', label: 'Strip it where it stands, before dawn', hint: 'Four men, six minutes, and the street wakes up to a car on bricks.', skill: 'nerve', odds: 0.02, heat: 4, roles: ['mechanic'],
      win: [
        'Four men, six minutes, and the street woke up to a car on bricks and a pavement with nothing on it but a cigarette end.',
        'The wheels went first, then the seats, then everything with a number on it. By the time the light came up the car was a shell and the street was very quiet.',
      ] },
  ],
  mess: [
    'A man in a dressing gown watched from a window with the telephone in his hand.',
    "The car had a dealer's sticker in the back window, and a patrolman has noticed the sticker.",
  ],
  fail: [
    'The garage had been told to expect trouble, and trouble was waiting in the paint booth with the lights off.',
    'The car on the street had a good alarm and a light sleeper for an owner. He came down in his slippers with a golf club and a great deal to say.',
  ],
  turns: [
    { key: 'list', blurb: 'The man at {place} has a list pinned up behind the register. Nine cars, nine colours, a price in pencil beside each, and not one of them on any lot he owns. His wife thinks it is a bowling schedule.', pay: 1.1 },
    { key: 'insurance', label: 'Steal a car for its owner', blurb: 'A customer of {place} has been told his car is worth less than he owes on it. He would like it stolen on a particular night, with the keys under the mat and a full tank, for appearances.', odds: 0.06, pay: 0.75, note: 'The owner wants it gone.' },
    { key: 'hospital', blurb: "The car park behind the hospital on {street} fills every morning with doctors' Cadillacs. The attendant takes his break from ten to eleven, and nobody has ever asked him where he goes.", odds: 0.03 },
    { key: 'racers', label: 'Strip a car for the street racers', blurb: 'The boys who race on the avenue after midnight want a part for a Chevrolet that is nowhere to be had, and the man at {place} has promised them one by Saturday. He swore on his mother, who is in Florida.', from: 1955, to: 1985, pay: 0.9 },
    { key: 'import', label: 'Strip an import', blurb: 'Foreign cars are everywhere and the dealers cannot get a fender in under a month. The man at {place} will pay double for anything with a small badge, and triple if it still has the radio.', from: 1970, pay: 1.2 },
  ],
  more: [
    { title: 'The shoebox', text: 'They have the doors off and the seats out, and under the spare wheel there is a shoebox. It is full of money in rubber bands. Nobody puts that much money under a spare wheel and forgets about it.', ways: [0, 2], opts: [
      { label: '"What shoebox?"', hint: 'It belongs to somebody, and he will want to know who had his car.', skill: 'discretion', base: 0.54, ok: { pay: 1.9 }, bad: { pay: 1.1, heat: 3, fx: 'hurt_crew' }, okText: 'Nobody ever came. A man in {hood} sold his house in a hurry that month and moved in with his sister.', badText: 'Two men came for it on the Sunday, with a description of the car and a length of pipe.' },
      { label: '"Put it back. Put the seats back. Put the car back."', hint: 'No money tonight, and somebody will hear that you did it.', ok: { pay: 0, fx: 'standing' }, okText: 'The car was at the kerb by five with all its doors on. On Friday a man none of you had ever met sent a ham.' },
    ] },
  ],
});
