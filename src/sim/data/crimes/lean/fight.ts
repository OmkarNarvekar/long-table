// Fix a fight. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const fight = new Lean({
  key: 'fight', label: 'Fix a fight', noun: 'the fix',
  blurb: 'On Friday a heavyweight who has never touched the canvas fights a nobody with a cauliflower ear. The odds are eight to one, and the nobody is not complaining.',
  cat: 'fix', from: 1920, to: 1975, pace: 'week', victim: 'boxer',
  place: { night: true },
  crew: [0, 1], roles: ['talker', 'fixer'], lead: { cunning: 0.6, presence: 0.4 },
  fits: { gambler: 0.1, sharp: 0.06, veteran: 0.03 },
  pay: [2000, 15000], heat: 5, danger: 0.05, base: 0.55, respect: 4,
  beats: ['fighter_balks', 'press', 'split'],
  ways: [
    { key: 'pay', label: "Buy the fighter's end", hint: '$1,000, and he lies down in the fourth.', skill: 'acumen', cost: 1000, odds: 0.06,
      win: [
        'The fighter took his end and went down in the fourth with a lovely look of surprise. The crowd went home saying what a shame it was.',
      ] },
    { key: 'scare', label: "Tell him about his mother's stairs", hint: 'Fear works on big men. Bigger the man, the more he has to lose.', skill: 'nerve', menace: 4, harm: 'threat',
      win: [
        "A man had a word about his mother's stairs, and the big fellow fought like a man who wanted his supper. He went down in the sixth with great relief.",
      ] },
    { key: 'water', label: "Something in the other man's water", hint: 'A cornerman who owes somebody, with a bottle in his bucket.', skill: 'cunning', roles: ['inside'],
      win: [
        'The cornerman who owed somebody saw to the water. The favourite fought the last rounds like a man walking in the sea, and the bets paid eight to one.',
      ] },
  ],
  mess: [
    'The fighter went down in the fourth and got up in the fifth, which was not in the arrangements. The last two rounds were hard to watch.',
    'A reporter at ringside wrote that it was the worst fight he had ever seen. The commission read it.',
  ],
  fail: [
    { t: 'The fighter took the envelope, then looked at his wife in the third row and fought like a lion. He won.', ways: ['pay'] },
    'The favourite knocked the nobody out in the first round, as everybody in the district said he would, and the money went down with him.',
    { t: 'His mother turned out to live on the ground floor.', ways: ['scare'] },
    { t: "The water went to the wrong corner. The nobody lay down in the second round, smiled at the lamps and wouldn't get up.", ways: ['water'] },
  ],
  turns: [
    { key: 'local_hero', blurb: "The neighbourhood's own boy fights at the Garden on Friday, and a whole street is going to bet its rent on him. That makes it worth a good deal to somebody that he lies down. His mother is bringing a cake.", pay: 1.3, heat: 3 },
    { key: 'comeback', blurb: 'An old champion is making a comeback Friday against a kid, and the old man knows how it ends. He told a man in a bar, who told a man, who told you.', odds: 0.04, pay: 1.1 },
    { key: 'manager', blurb: 'A manager on {street} owns a fighter and a debt, and the fighter does what the debt says. He has the debt framed.', odds: 0.06 },
    { key: 'smoker', label: 'Fix a club smoker', blurb: 'The lodge holds a smoker Saturday with six bouts, and the third has a fighter who could use a night off. And a steak.', pay: 0.6, heat: -2, odds: 0.05 },
  ],
  more: [
    { title: 'The next card', text: "The big man is down and the money is in. The promoter has had a drink on it. He says there's a boy on next month's card whose father would like a word with you as well, and so would his manager, and so would his trainer.", opts: [
      { label: '"Put them all in one room."', hint: 'The same again, with four people who know about it.', skill: 'discretion', base: 0.5, ok: { pay: 1.6, heat: 3 }, bad: { pay: 0.9, heat: 10 }, okText: 'The boy went down in the third, and his father shook his head the way they had practised it.', badText: 'Four men who know a thing are a committee. One of them told the fellow in the next seat, who wrote for a newspaper.' },
      { label: '"One a month. People talk."', hint: 'What you have won, and a promoter in a sulk.', ok: {}, okText: 'The promoter called you a man of principle. He meant it as a complaint.' },
    ] },
  ],
});
