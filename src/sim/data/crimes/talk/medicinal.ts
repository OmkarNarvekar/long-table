// Write medicinal prescriptions. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const medicinal = new Talk({
  key: 'medicinal', label: 'Write medicinal prescriptions', noun: 'the prescriptions',
  blurb: 'A doctor on {street} has a pad of prescriptions for medicinal whisky and a conscience that stopped bothering him when the practice went bad. Every pharmacy in the neighbourhood wants a dozen.',
  cat: 'paper', from: 1920, to: 1933, federal: 1920,
  place: { wealthMin: 2 },
  crew: [1, 2], roles: ['books', 'inside', 'talker'], lead: { acumen: 0.6, cunning: 0.4 },
  fits: { crooked: 0.06, collegeman: 0.05, greedy: 0.04, honest: -0.06 },
  pay: [1500, 8000], heat: 5, danger: 0.03, base: 0.66, respect: 3,
  beats: ['inspector', 'honest_man', 'agents', 'crooked_clerk'],
  ways: [
    { key: 'doctor', label: 'The doctor signs a hundred at a time', hint: 'A stack of prescriptions at a dollar a name. He tells himself it is for the patients.', skill: 'acumen', cost: 100,
      win: [
        'The doctor signed a hundred at a time at a dollar a name and told himself it was for the patients. Every patient in the neighbourhood turned out to be very sick indeed.',
      ] },
    { key: 'pad', label: 'Print the pads, and skip the doctor', hint: 'A printer who asks no questions and has a very good eye for paper.', skill: 'cunning', odds: 0.04, heat: 3,
      win: [
        "The printer did the pads and the pads did the rest. A hundred pharmacies filled a hundred prescriptions without once looking at the doctor's name.",
      ] },
    { key: 'pharmacy', label: 'Buy a pharmacy, and fill every one', hint: 'The legal way, mostly. A druggist with a licence is worth ten men with a truck.', skill: 'acumen', odds: 0.02, pay: 1.3, months: 1,
      win: [
        'The pharmacy was bought for a fair price and a promise. It filled every prescription that came in the door with a clear conscience and a good licence.',
      ] },
  ],
  mess: [
    'A Prohibition agent was seen at the pharmacy twice in a week, buying nothing.',
    { t: 'The doctor fell sick with remorse and said so, at the top of his voice, at a dinner.', ways: ['doctor'] },
    'Half the parish had the same complaint, spelled the same way, in the same hand. A schoolteacher saw two of them side by side.',
  ],
  fail: [
    { t: "The agents had been to the doctor's office on Monday with a warrant and a pleasant manner, and the pad was in the stove.", ways: ['doctor'] },
    { t: 'The state board closed the pharmacy over an irregularity in its books, and every prescription went worthless overnight.', ways: ['pad', 'pharmacy'] },
    'The wholesaler had none left. There was a great deal of illness about that month.',
  ],
  turns: [
    { key: 'dentist', blurb: "A dentist on {street} writes a prescription for a pint of whisky with every filling. His patients' teeth have never been so well looked after, and neither has his boat.", pay: 0.9 },
    { key: 'druggist', blurb: 'A druggist on {street} has been told he may sell medicinal whisky. He would like to know how much medicine one neighbourhood can need, and then he stops asking.', odds: 0.03 },
    { key: 'retired', label: "Write prescriptions with a retired doctor's pad", blurb: 'An old doctor on {street} retired a year ago and kept the stamp and the pad. He has a great many friends, and every one of them feels poorly on Saturday.', odds: 0.04, heat: -1 },
    { key: 'christmas', blurb: 'The medical needs of the neighbourhood go up sharply before Christmas. The doctor on {street} has a queue of men with a cough, a limp and a very steady hand.', months: [10, 11], pay: 1.25 },
    { key: 'raid', blurb: 'The agents closed a rival doctor last month. His patients are walking around with their symptoms and nowhere to take them, and they are looking for a man who will.', pay: 1.15, heat: 2 },
  ],
  more: [
    { title: 'Two hundred beds', text: 'The pads are used up. The doctor has begun to dress better. He knows a man who runs a sanatorium upstate: two hundred beds, four patients, and a licence for every kind of medicine there is.', ways: [0], opts: [
      { label: '"Then let\'s get them all very ill."', hint: 'A hospital is a large thing to forge.', skill: 'acumen', base: 0.55, ok: { pay: 1.7, heat: 4 }, bad: { heat: 10 }, okText: 'A hundred and ninety-six men with weak chests were admitted that week. None of them has ever been seen.', badText: 'An inspector went up to visit the sick. He took flowers.' },
      { label: '"You\'re a doctor. Go and see a patient."', hint: 'What the pads brought in.', ok: {}, okText: 'He went that afternoon. She had been waiting since March.' },
    ] },
  ],
});
