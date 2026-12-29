// See to a jury. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const jury = new Lean({
  key: 'jury', label: 'See to a jury', noun: 'the jury',
  blurb: 'A friend of the family goes on trial Monday. Twelve names sit in a drum at the courthouse, and somebody could take a peek before they are called.',
  cat: 'fix', from: 1920, to: 2019, rank: 'soldier',
  place: { wealthMin: 2 },
  crew: [0, 2], roles: ['fixer', 'inside', 'talker'], lead: { cunning: 0.5, presence: 0.5 },
  fits: { connected: 0.06, crooked: 0.05, patient: 0.04 },
  pay: [3000, 20000], heat: 10, danger: 0.06, base: 0.5, respect: 5,
  beats: ['jury_sick', 'honest_man', 'press', 'agents'],
  ways: [
    { key: 'foreman', label: "The foreman's brother-in-law", hint: 'One man, persuaded in a quiet room. If he is the foreman, it is all over.', skill: 'presence', cost: 500,
      win: [
        'The foreman had a brother-in-law, and the brother-in-law had a talk in a quiet room. The jury was out forty minutes and came back with a very short word.',
      ] },
    { key: 'drum', label: 'A clerk who reads the drum first', hint: 'The twelve are settled before they are called. A great deal of work for one clerk.', skill: 'cunning', odds: 0.05, need: 'tip', heat: -3,
      win: [
        'The clerk read the drum first, and the twelve called were the twelve already settled. A lot of work for one clerk and an easy morning for everybody else.',
      ] },
    { key: 'forget', label: 'Make the main witness forget', hint: 'The oldest way, and the one the papers like best.', skill: 'nerve', odds: 0.04, heat: 6, menace: 4,
      win: [
        'The main witness forgot everything from the day he was born to the day he was sworn. The prosecutor stood in the well of the court with his mouth open.',
      ] },
  ],
  mess: [
    { t: 'The verdict came in, but a juror told his wife, his wife told her sister, and her sister told the newspaper.', ways: ['foreman', 'drum'] },
    'The judge stared at the jury a full minute after the verdict, the way a man stares at a stopped clock.',
    { t: "The witness forgot his own name as well, which was more than he'd been asked for, and the judge wrote that down.", ways: ['forget'] },
  ],
  fail: [
    { t: 'The foreman turned out to be a man of principle, which nobody had mentioned. He stood up in the jury room and said so for two hours.', ways: ['foreman'] },
    { t: 'A clerk who disliked the family changed the drum that morning, and the twelve called were twelve nobody knew.', ways: ['drum'] },
    { t: "The foreman's brother-in-law wasn't speaking to him, on account of a ladder.", ways: ['foreman'] },
    { t: 'The clerk read the wrong drum. Somewhere down the hall a man was let off for bigamy.', ways: ['drum'] },
    { t: 'The witness remembered everything. He remembered you, too, and pointed.', ways: ['forget'] },
    'There was a mistrial over a sandwich, and the whole business was put off until the autumn, with a new jury.',
  ],
  turns: [
    { key: 'cousin', blurb: 'A cousin of the family is on trial for assault. The man he hit has a brother on the force, and the brother plans to sit in the front row and chew gum.', odds: -0.02 },
    { key: 'union_man', blurb: 'A union man is on trial for assault and says he was defending himself. The local would like twelve men in the box who know what a picket line is, and what it smells like in February.', pay: 1.1 },
    { key: 'doctor', blurb: 'A doctor who has been good to the family is on trial over a dead patient. The family would like twelve people with some sympathy, or failing that, twelve people with sick mothers.', pay: 1.2, odds: 0.02 },
    { key: 'grand', label: 'See to a grand jury', blurb: 'A grand jury is sitting on the waterfront. Twenty-three citizens in a locked room with a prosecutor who wants his name in the newspapers and his picture next to it.', from: 1935, odds: -0.05, pay: 1.4, heat: 3 },
  ],
});
