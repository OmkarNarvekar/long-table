// Pass counterfeit twenties. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const queer = new Talk({
  key: 'queer', label: 'Pass counterfeit twenties', noun: 'the twenties',
  blurb: "A printer in a basement has run off twenty thousand in twenties. They look fine under a shopkeeper's lamp, and the printer is very proud of the portrait.",
  cat: 'paper', from: 1920, to: 2019, pace: 'week', federal: 1920,
  place: {},
  crew: [1, 3], roles: ['talker', 'eyes'], lead: { cunning: 0.7, presence: 0.3 },
  fits: { sharp: 0.05, handsome: 0.04, plain: 0.04 },
  pay: [800, 5000], heat: 6, danger: 0.03, base: 0.64, respect: 2,
  beats: ['buyer_cop', 'seen'],
  ways: [
    { key: 'shops', label: 'One bill at a time, in shops', hint: 'Buy a pack of gum, take the change. A thousand packs of gum.', skill: 'cunning',
      win: [
        'A pack of gum, a twenty, the change back in good money, and then a thousand times over. By the end of the week the bills had gone out into the district like seeds.',
        'Every shopkeeper held the bill to the light and every one put it in the till. A boy from the neighbourhood counted the change.',
      ] },
    { key: 'track', label: 'At the betting windows at the track', hint: 'Bad bills go in, good bills come out, and a man at the window never looks up.', skill: 'presence', pay: 1.3, roles: ['talker'],
      win: [
        'At the betting windows the bad bills went in and the good ones came out. The clerks were too busy to look, and by the last race the satchel was empty and full.',
        'The crowd at the windows was a river of money, and nobody ever looked at a river for one bad leaf.',
      ] },
  ],
  mess: [
    { t: 'A shopkeeper on {street} had a good eye and a good friend in the bureau.', ways: ['shops'] },
    'A bill turned up in the wrong hands on a Monday, and the Secret Service sent a man to ask where.',
    "The printer was so proud of the portrait that he'd signed the back of one.",
  ],
  fail: [
    { t: 'A federal man was waiting at the first shop in a coat the colour of dust. The way he held a twenty to the light said everything.', ways: ['shops'] },
    { t: 'The printer had run the plates too long and the ink came out too green. The third shopkeeper held the bill up, then held up his hand.', ways: ['shops'] },
    { t: 'The clerk at the window had a lamp under his counter. It had come that morning, with a booklet.', ways: ['track'] },
    'The paper had got damp. It came off the pile in a brick, and nobody on earth takes a brick.',
  ],
  turns: [
    { key: 'tens', blurb: 'The new tens have been out a year and nobody in a shop has learned to look at the portrait. The girl at the candy counter thinks the man on it looks constipated, and that is as far as her inspection goes.', from: 1935, to: 1990, pay: 0.9, odds: 0.04 },
    { key: 'race_day', blurb: 'Big card at the Gardens on Saturday. Forty thousand people, every one of them drunk or hopeful, and not one looking at his change.', months: [4, 5, 8, 9], pay: 1.25, heat: 2 },
    { key: 'rush', blurb: 'The week before Christmas every shop on {street} is three deep at the counter and the owners are too busy to look at a bill. A man could pass a button and get a nod.', months: [10, 11], pay: 1.2, odds: 0.04 },
    { key: 'threads', blurb: 'The new bills have a thread and a watermark. A man in a basement with a magnifying glass and a bad chest has worked out the thread, and wants to be paid like a surgeon.', from: 1991, pay: 1.2, odds: -0.04, heat: 2 },
    { key: 'church', blurb: 'The Sunday collection on {street} is counted by a sexton who was told long ago never to look at a bill harder than a bill deserves.', pay: 0.9 },
    { key: 'tavern', blurb: 'A tavern on {street} is crowded on Saturdays. The barman is in too much of a hurry to hold a twenty up to the light, and the light is bad anyway.', odds: 0.03 },
    { key: 'laundry', blurb: 'A laundry on {street} takes in every bill the neighbourhood owns and gives back change. The girls at the counter have never once looked, and one of them is chewing.', odds: 0.02, pay: 0.85 },
  ],
  more: [
    { title: 'The bank', text: 'Every one of them has gone, in shops, for a packet of gum each time. You own two hundred packets of gum. The printer has sent a boy round with another envelope. He says these are better, and he wants to see one go through a bank.', ways: [0], opts: [
      { label: '"Give me ten of them."', hint: 'The most careful window in the city.', role: 'talker', skill: 'nerve', base: 0.46, ok: { pay: 1.8, heat: 4 }, bad: { heat: 12, fx: 'seen' }, okText: 'The teller held one up to the window, said what a lovely day it was for it, and counted out your change.', badText: 'The teller had been to a lecture about them on the Tuesday.' },
      { label: '"Tell him to frame it."', hint: 'What you have passed, and plenty of gum.', ok: {}, okText: 'He did. It hangs over the press, and you can see the mistake in it from across the room.' },
    ] },
  ],
});
