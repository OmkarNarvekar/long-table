// Square a building inspector. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const inspector = new Lean({
  key: 'inspector', label: 'Square a building inspector', noun: 'the inspector',
  blurb: "An inspector keeps finding violations at the family's places on {street}, and each one is another week of closed doors and a wasted order of eggplant.",
  cat: 'politics', from: 1920, to: 2019, pace: 'quick',
  place: {},
  crew: [0, 0], roles: ['fixer'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { connected: 0.08, collegeman: 0.04 },
  pay: [0, 0], heat: 0, danger: 0, base: 0.75, respect: 2,
  beats: ['honest_man'],
  ways: [
    { key: 'envelope', label: 'An envelope folded in a newspaper', hint: '$300, every month, until one of you dies.', skill: 'acumen', cost: 300, odds: 0.08,
      win: [
        'Three hundred dollars folded in a newspaper every month, and from then on the inspector found nothing. The doors on {street} were open when they were meant to be.',
        'The inspector took the paper without looking at it and put it under his arm. His pencil went on writing no violations in a neat hand all year.',
      ] },
    { key: 'dirt', label: 'Something about where he goes on Saturdays', hint: 'Every man has a Saturday.', skill: 'cunning',
      win: [
        "Every man has a Saturday, and the inspector's was a quiet one. When he was told about it, the violations shrank to a size he could live with.",
        'A photograph in an envelope and a word in a corridor. The inspector went red, then white, then very helpful, in that order.',
      ] },
  ],
  mess: [
    { t: 'The inspector thanked you at the top of his voice in front of a clerk, and the clerk wrote it down.', ways: ['envelope'] },
    { t: 'The newspaper he was handed had a headline about corruption on the front page.', ways: ['envelope'] },
    { t: 'He told his wife himself, that same night, to be ahead of you. She has written to the mayor.', ways: ['dirt'] },
    'He bought himself a hat, and everybody in his office asked him about it.',
  ],
  fail: [
    { t: 'The inspector took the newspaper and gave it to his superior, and the superior opened it.', ways: ['envelope'] },
    { t: "The inspector's Saturday was perfectly respectable, a church, a wife and a nice dog.", ways: ['dirt'] },
    { t: "He'd told his wife about the Saturdays years ago. She came to the door and asked if you wanted to see the other photographs.", ways: ['dirt'] },
    'He wrote it all down in front of you in a neat hand, and read it back for corrections.',
  ],
  turns: [
    { key: 'fire', blurb: 'The fire marshal has been to the club on {street} three times this month with a measuring tape and a new notebook. He measures the same door every time and writes down something different.', pay: 1 },
    { key: 'health', blurb: 'The health inspector has found something in the kitchen of every restaurant on {street} that the family has a share in. Last week it was a mouse. It was, the owner swears, a very clean mouse.', odds: 0.03 },
    { key: 'building', blurb: 'The building inspector who used to be a friend has been transferred to Queens, and his replacement is young, has read the code, and brings his own sandwich.', odds: -0.04 },
    { key: 'licence', blurb: 'The man who renews the licences on {street} has just discovered the word "irregular". He is using it very freely, and he has begun to smile when he does.', odds: 0.02 },
  ],
  leads: [
    { def: 'permit', chance: 0.4, note: 'The inspector you squared mentions a builder who has waited eleven weeks for a permit. He has stopped being polite, and started being loud in restaurants.' },
  ],
  /** He leaves the outfit's places alone in the neighbourhood. */
  after: ({ w, job, o, ok }) => { if (ok && o) for (const v of w.venues) if (v.owner === o.id && v.hood === job.hood) v.heat = Math.max(0, v.heat - 15); },
});
