// Drive the boss for a month. (A crime: see ../kit.ts.)
import { Run } from '../kit';
import { P, remember } from '../../../world';

export const driver = new Run({
  key: 'driver', label: 'Drive the boss for a month', noun: 'the driving',
  blurb: "The boss's driver is in the hospital with his appendix. Somebody has to sit outside the restaurants and keep his eyes open, and not eat the boss's bread.",
  cat: 'family', from: 1920, to: 2019, oneGo: true, months: 1,
  place: {},
  crew: [0, 0], roles: [], lead: { discretion: 0.6, presence: 0.4 },
  fits: { plain: 0.04, oldschool: 0.06, trusting: 0.02 },
  pay: [0, 250], heat: 0, danger: 0.04, base: 0.9, respect: 6,
  beats: ['ambush'],
  ways: [
    { key: 'quiet', label: 'Keep your mouth shut and your eyes open', hint: "You hear things in that car. By Friday you've forgotten all of them.", skill: 'discretion',
      win: [
        'You kept your mouth shut and your eyes open for a month. You heard plenty in that car and forgot every word, and the boss noticed you had.',
        'A quiet month: the car, the boss and the long silences between restaurants. Nothing was said and everything was understood.',
      ] },
    { key: 'useful', label: 'Make yourself useful', hint: 'Errands, a word in the right ear, the right restaurant. He notices.', skill: 'presence',
      win: [
        'Errands, a word in the right ear, the right restaurant at the right hour. The boss noticed, as bosses do, said nothing, and sent word to a man who owed him a favour.',
        'You were first man at the kerb and last to leave it, and the boss, who trusted nobody, began to say your name when he wanted something done.',
      ] },
  ],
  mess: [
    "The boss's wife asked where he had been on Thursday. You told her, and she was very nice about it.",
    'A name got dropped in a bar that should never have been dropped, and the bar was full of men who write things down.',
  ],
  fail: [
    "You took the wrong turning with the boss in the back, and he saw a street he didn't want to see. He said nothing at all, which was the worst of it.",
    "The boss's regular driver came back from the hospital on the third day. The car was his again and you were back on the pavement.",
  ],
  turns: [
    { key: 'wedding', blurb: "The boss's daughter marries on Saturday, and somebody has to drive the bride's mother, who will not be hurried and has opinions about the corners.", pay: 1.2 },
    { key: 'sunday', blurb: 'The boss goes to see his mother every Sunday at the same hour, and wants a man at the wheel who does not talk. He brings her a cake. She says it is dry.', odds: 0.03 },
    { key: 'meeting', blurb: 'The boss goes to a meeting in another borough. The driver waits three hours outside it, eating from a paper bag, and is asked nothing when it is over. That is the job.', odds: -0.02 },
  ],
  open: ({ w, p, o }) => !!o && !!P(w, o.boss) && o.boss !== p.id && (p.rank === 'associate' || p.rank === 'soldier'),
  after: ({ w, o, leader, ok }) => { const boss = ok && o ? P(w, o.boss) : undefined; if (boss && boss.id !== leader.id) remember(w, boss.id, leader.id, { kind: 'esteem', act: 'drove_for_me', w: 14 }); },
});
