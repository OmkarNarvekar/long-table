// Keep a boy out of the army. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const draft = new Talk({
  key: 'draft', label: 'Keep a boy out of the army', noun: 'the draft board',
  blurb: 'A mother from the parish has been told that her boy reports to the draft board on Monday, and she has come to the back of the social club in her good black coat, holding her hat in both hands like a collection plate.',
  cat: 'fix', from: 1940, to: 1973,
  place: {},
  crew: [0, 1], roles: ['fixer', 'inside', 'talker'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { connected: 0.06, collegeman: 0.05, merciful: 0.04, familyman: 0.04 },
  pay: [200, 1800], heat: 2, danger: 0.02, base: 0.62, respect: 4,
  beats: ['crooked_clerk', 'telegram', 'honest_man', 'inspector_early'],
  ways: [
    { key: 'doctor', label: 'A doctor with a letter about a heart nobody has heard', hint: 'It costs money, and the doctor will want to be remembered at Christmas.', skill: 'acumen', cost: 200,
      win: [
        'The doctor wrote a letter about a heart nobody had heard of. The army doctor read it, looked at the boy, and wrote one word on a form. The mother wept in the parlour.',
      ] },
    { key: 'clerk', label: 'A clerk at the board who loses the file', hint: 'The file turns up in six months. By then the boy is thirty-six and married.', skill: 'cunning', odds: 0.04, need: 'tip',
      win: [
        'The clerk at the board lost the file. It turned up six months later, when the boy was married with a limp and nobody was in any hurry.',
      ] },
    { key: 'plant', label: 'A job at a plant the army wants kept running', hint: 'Essential work. A cousin who is a foreman signs the paper.', skill: 'presence', odds: 0.03, trait: 'connected',
      win: [
        'The cousin who was a foreman signed the paper, and the boy went to a plant the army wanted kept running. Every morning he stood at his lathe, a very essential man.',
      ] },
  ],
  mess: [
    'A neighbour who had lost a son said something to the mother in the street. She will not forget it.',
    'The boy was kept out, and by Sunday the whole parish knew how. Not all of them were pleased.',
  ],
  fail: [
    'The board was in a mood that week. It had been told to send ten per cent more, and the file was on the first desk anybody looked.',
    "The boy reported on Monday in his good suit with his mother's rosary in his pocket, and the army took him.",
  ],
  turns: [
    { key: 'priest', blurb: 'The priest came himself, which never happens, and stood in the kitchen with his hat in his hands. He wants a boy kept out who would make a rotten soldier and a very good husband.', pay: 0.9, heat: -2 },
    { key: 'tailor', blurb: 'A tailor on {street} has a son who is a first-rate tailor and a terrible shot. The tailor says the family would pay anything. That is what men say until they see the figure.', pay: 1.1 },
    { key: 'widow', label: "Keep a widow's last boy out of the army", blurb: 'A widow on {street} lost one son in the Pacific. She has had a letter that says the other is next, and she keeps it in her apron.', from: 1942, to: 1946, pay: 0.7, heat: -2, odds: 0.03 },
    { key: 'student', label: 'Keep a rich boy out of the army', blurb: 'A boy from a good family on {street} was called up in the middle of his last term at the university. His father has a great deal of money, a camel-hair coat and no idea whom to ask.', wealthMin: 3, pay: 1.6, odds: -0.03 },
    { key: 'korea', blurb: 'Korea took the boys who were too young for the last war. The mothers of the parish are lighting more candles than the church can sell, and Father is putting the price up.', from: 1950, to: 1953, pay: 1.15 },
    { key: 'lottery', label: 'Keep a boy out of the lottery', blurb: 'The lottery numbers are out and a boy from {street} drew a low one. His mother has been to see everybody in the city except the army.', from: 1969, to: 1973, pay: 1.2 },
    { key: 'trumpet', blurb: "A boy on {street} plays the trumpet, and has been told the army has plenty of those. His father has a friend with a doctor's stamp and a taste for veal.", pay: 0.9 },
  ],
  more: [
    { title: 'Three more mothers', text: 'The mother has told her sister. By Sunday there are three more of them at the back of the club in their good black coats, each with an envelope, and three large healthy boys on the step outside.', ways: [0], opts: [
      { label: '"One at a time, ladies."', hint: 'Four bad hearts from one parish.', skill: 'acumen', base: 0.54, ok: { pay: 1.9, heat: 3 }, bad: { heat: 10 }, okText: 'The doctor with the letter wrote three more of them, all hearts. The army has asked somebody to look at the water in {hood}.', badText: 'The army sent a doctor of its own, and he listened to all four of them himself, one after another.' },
      { label: '"I only had the one heart, ladies."', hint: 'The boy you promised.', ok: {}, okText: 'They thanked you and went across to the church to ask there.' },
    ] },
  ],
});
