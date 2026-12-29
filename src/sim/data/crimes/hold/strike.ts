// Break a strike. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const strike = new Hold({
  key: 'strike', label: 'Break a strike', noun: 'the strike',
  blurb: 'The men at {place} have walked out, and the owner will pay anything to see them walk back in, preferably with a limp.',
  cat: 'muscle', from: 1920, to: 1960,
  place: { venues: ['warehouse', 'yard', 'pier', 'garage'] },
  scene: 'strike',
  crew: [2, 4], roles: ['muscle', 'muscle'], lead: { nerve: 0.8, presence: 0.2 },
  fits: { hotblooded: 0.05, veteran: 0.04, robust: 0.05, devout: -0.03 },
  pay: [1500, 5000], heat: 8, danger: 0.25, base: 0.6, respect: 3,
  beats: ['brawl', 'press'],
  ways: [
    { key: 'clubs', label: 'Ax handles on the picket line', hint: 'It ends the strike. The union will remember who did it.', skill: 'nerve', menace: 4,
      win: [
        'Ax handles on the picket line at six in the morning. By seven the line was a few men with their hands over their heads and the gate stood open, and the union will not forget who did it.',
        'Quick, ugly and all one way. By the time the wagon came the line was gone and the foreman was opening the gate, smiling.',
      ] },
    { key: 'leaders', label: 'Pay the strike leaders to sell it', hint: '$500 for three men who will say the deal is good.', skill: 'presence', cost: 500, odds: 0.05, roles: ['fixer'],
      win: [
        'Three leaders took the hundred and fifty, stood up in the hall and said the deal was good. The men trusted them and voted to go back on Monday.',
        'The three men on the platform were persuasive and had excellent reasons, and half the room never learned they had been bought.',
      ] },
  ],
  mess: [
    { t: 'A man on the line went to the hospital, and the union is saying what it means to say about the man who put him there.', ways: ['clubs'] },
    'The owner boasted at his club that the strike was over. The club has a waiter with a brother in the local.',
    { t: 'One of the three bought a car with it the same week, and drove it to the hall.', ways: ['leaders'] },
  ],
  fail: [
    { t: 'The line held. A hundred men stood arm in arm in front of the gate and sang, and the strikebreakers turned round at the corner.', ways: ['clubs'] },
    { t: 'The leaders took the money and then told the men everything, in the hall, in tears. The strike was solid another month.', ways: ['leaders'] },
    "The owner had settled at midnight, for a nickel. He hadn't thought to telephone.",
  ],
  turns: [
    { key: 'dock', blurb: 'The longshoremen at {place} have walked out over a nickel an hour, and the ship in the berth has a perishable cargo. The smell is already coming up the pier.', docks: true, pay: 1.2 },
    { key: 'transit', blurb: 'The mechanics at {place} are out, and the buses pile up on the street outside with their hoods open and nobody to mend them. The boss stands and looks at them like sick cows.', venues: ['garage'], odds: 0.03 },
    { key: 'sitdown', blurb: "The men at {place} have sat down at their machines and won't go home. They're eating sandwiches on the floor. The owner would like them to see reason, quickly and quietly, before the papers get a picture.", from: 1936, to: 1946, pay: 1.25, heat: 2 },
    { key: 'wildcat', blurb: "A wildcat has started at {place} without the union's say. The union would like it finished before the owner starts wondering what a union is for.", odds: 0.05, heat: -2 },
    { key: 'pressers', blurb: 'The pressers at a shirt factory on {street} walked out in a body. The owner wants them walked back in by Monday, and has said so loudly, over lunch.', pay: 1 },
    { key: 'bakers', blurb: 'The bakers called a strike on the eve of a feast. The owner has ten thousand rolls to deliver and nobody to bake them, and his mother is calling from Brooklyn.', pay: 1.2, heat: 1 },
  ],
  leads: [
    { def: 'sweetheart', chance: 0.35, note: 'The owner who got his men back wants the union tamed for good. A man from the local has turned up at the back of the club with his hat in one hand and a pen in the other.' },
  ],
  more: [
    { title: 'The list', text: 'The men have walked back in. The owner is so pleased that he has taken out a fountain pen. He would pay the same again for a list of who started it.', opts: [
      { label: '"Write this down."', hint: 'Eleven men out of work, and the whole of {hood} will hear who gave the names.', ok: { pay: 1.6, fx: 'outrage' }, okText: 'There were eleven names. All eleven were looking for work by the Friday, with a good idea of who had been talking.' },
      { label: '"I break strikes. I don\'t write letters."', hint: 'What was agreed. The men will hear about that too.', ok: { fx: 'standing' }, okText: 'He put the cap back on the pen. A man on the loading bay had heard it, and by evening they all had.' },
    ] },
  ],
});
