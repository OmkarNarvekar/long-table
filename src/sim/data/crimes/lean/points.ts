// Shave points in a college game. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const points = new Lean({
  key: 'points', label: 'Shave points in a college game', noun: 'the point-shaving',
  blurb: 'The college across the river has a star forward. His father lost his job in the spring, and it is the only thing the boy talks about.',
  cat: 'fix', from: 1945, to: 1985,
  place: { wealthMin: 3 },
  crew: [0, 1], roles: ['talker', 'books'], lead: { presence: 0.5, cunning: 0.5 },
  fits: { collegeman: 0.14, gambler: 0.06, handsome: 0.03 },
  pay: [3000, 20000], heat: 6, danger: 0.02, base: 0.52, respect: 3,
  beats: ['fighter_balks', 'press'],
  ways: [
    { key: 'star', label: 'Get to the star forward', hint: "He doesn't have to lose. He only has to win by less, which every boy thinks is honest.", skill: 'presence', roles: ['talker'],
      win: [
        'The star forward did not have to lose. He had to win by less. He won by four, the spread was seven, and a hundred men in a dozen rooms lost their rent.',
        "He played the whole game with his mind on his father's job, very good and very careless. The final score was a polite disappointment to everybody with money on the home side.",
      ] },
    { key: 'ref', label: 'Get to the referee', hint: 'Two whistles at the right time, and a ref who needs a new roof.', skill: 'cunning',
      win: [
        'Two whistles at the right time, and a team ahead by nine was suddenly ahead by two. A man in the stands who understood what he had seen sat very still.',
        "The referee blew three times in the last two minutes, none of them for anything, and the spread slid out of the home side's reach.",
      ] },
  ],
  mess: [
    { t: 'A sports writer noticed the whistles and wrote four lines about them. Four lines is plenty.', ways: ['ref'] },
    'A coach with a long memory told the dressing room he had not liked the look of the thing.',
    { t: 'The boy missed four easy ones in a row, and then he looked up at the stand to see whether that was enough.', ways: ['star'] },
  ],
  fail: [
    'The home side won by twenty, the star scored four times, and every man who bet the spread lost his week.',
    { t: 'The referee had a bad cold and an honest substitute, and nothing happened that had been paid for.', ways: ['ref'] },
    { t: "The boy's father found work on the Thursday, and the boy played like it.", ways: ['star'] },
  ],
  turns: [
    { key: 'bowl', blurb: 'The big bowl game is a week off. A team that has never been out of the top ten has a centre whose mother is sick, he says, and who wants a doctor for her, and a coat.', months: [11, 0], pay: 1.35, heat: 2 },
    { key: 'tournament', blurb: 'The tournament on {street} is on every wire, and the point spread has moved three since Monday. Somebody is already working it. Somebody always is.', pay: 1.15, odds: -0.03 },
    { key: 'referee', blurb: 'A referee in the pro league owes a man a good deal of money, and the man knows somebody. The referee has started wearing a different tie.', from: 1955, odds: 0.05 },
    { key: 'scout', blurb: 'A scout for the pro teams has been seen at three games on {street}, talking to the same boy. The boy knows the point spread better than the coach does, and is wearing a new coat.', pay: 1.1 },
    { key: 'booster', blurb: 'A booster club on {street} put five thousand on the home team. The man who runs it has just heard from the coach that the star has a bad knee, and he has gone the colour of the cheese.', odds: 0.03 },
    { key: 'dorm', blurb: 'The dormitory on {street} has a book run by a sophomore who is losing his nerve. He has a roommate who plays guard, and the roommate has a girl who talks.', odds: 0.04, pay: 0.85 },
  ],
  more: [
    { title: 'The boy in his socks', text: 'The star forward has done what he was asked and gone home to be sick. Now the boy who plays beside him is at the back door of the gymnasium in his socks. He has heard. He would like to be included.', ways: [0], opts: [
      { label: '"Put your shoes on and get in the car."', hint: 'Two of them are easier to believe. Two of them are easier to break.', skill: 'discretion', base: 0.5, ok: { pay: 1.6, heat: 3 }, bad: { pay: 0.8, heat: 10 }, okText: 'Between them they made it look like basketball. The coach blamed the floor.', badText: 'His room-mate had heard as well, and his room-mate was studying to be a priest.' },
      { label: '"I don\'t know what you mean, son. Go to class."', hint: 'One boy, and what you agreed.', ok: { fx: 'honour' }, okText: 'He went. He passed geometry.' },
    ] },
  ],
});
