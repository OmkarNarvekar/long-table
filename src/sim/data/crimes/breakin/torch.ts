// Torch a business for the insurance. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const torch = new BreakIn({
  key: 'torch', label: 'Torch a business for the insurance', noun: 'the fire',
  blurb: 'The owner of {place} is drowning, and his policy is worth more than his business. He asked whether something could happen, and he asked it looking at his shoes.',
  cat: 'paper', from: 1920, to: 2019, pace: 'week', victim: 'shop',
  place: { venues: ['restaurant', 'storefront', 'bakery', 'candy_store', 'garage'] },
  building: 'shop', burns: true,
  crew: [0, 1], roles: ['mechanic'], lead: { cunning: 0.8, nerve: 0.2 },
  fits: { patient: 0.04, sharp: 0.04 },
  pay: [1000, 6000], heat: 6, danger: 0.12, base: 0.66, respect: 2,
  beats: ['fire', 'press'],
  ways: [
    { key: 'wiring', label: 'Bad wiring behind the fuse box', hint: 'The fire marshal writes it up as an accident and has a drink on it.', skill: 'cunning', roles: ['mechanic'], odds: 0.04,
      win: [
        'The wiring behind the fuse box went at two in the morning with a modest pop. The fire marshal wrote it up as an accident, and the owner wept in all the right places.',
        'A frayed wire and a patient night. It was over by dawn, and the policy was a sheet of paper the owner kissed.',
      ] },
    { key: 'gasoline', label: 'Gasoline and a match', hint: 'Fast, sure, and the fire marshal can smell it from his car.', skill: 'nerve', heat: 4,
      win: [
        'Gasoline and a match. The place went up in a rush you could see from three boroughs, and the marshal smelled it and said nothing, because he had been told what to smell.',
        'A quick, bright, ugly fire. The street came out in its nightclothes to watch, and the owner stood in the crowd with the face of a widower.',
      ] },
  ],
  mess: [
    'The fire spread to the shop next door, and the shop next door was not insured.',
    'A fireman looked at the floor a long time and said something to another fireman.',
  ],
  fail: [
    'The fire went out by itself. A dull night of smoke and a black wall, and the owner stood in the rubble with an unburnt policy and a foul temper.',
    'A neighbour called the brigade at the first smell. The engine was there in four minutes, and the owner told the neighbour what he thought of him.',
  ],
  turns: [
    { key: 'ovens', blurb: 'Three ovens have gone wrong at {place} since October, and the owner can tell you to the penny what the policy pays for an oven. He has asked the insurance man twice. Nobody asks twice by accident.', venues: ['bakery'], odds: 0.03 },
    { key: 'season', blurb: 'Bad summer at {place}. Nobody came, the ice cream man quit, and the owner knows to the day how much the policy pays and when it runs out.', months: [8, 9], pay: 1.1 },
    { key: 'partners', blurb: "Two partners own {place} and they have not spoken since the christening. One of them would like the other's half of the building to burn with the policy still in his own name.", pay: 1.2, odds: -0.03 },
    { key: 'cars', blurb: "There are three customers' cars in the garage at {place}, one of them a Packard with the owner's wife's fur in the back seat. A fire there pays three times, and somebody will be crying about the fur.", venues: ['garage'], pay: 1.3, heat: 2 },
    { key: 'cold', blurb: 'Coldest week of the winter, and everybody at {place} has a space heater plugged into something it should not be. Nobody will think a fire strange. They will think it overdue.', months: [11, 0, 1], odds: 0.05, heat: -2 },
    { key: 'bankrupt', blurb: "The owner of {place} has not paid his rent in three months. He has bought more insurance than he ever sold goods, and he sleeps at his brother-in-law's.", odds: 0.02 },
    { key: 'landlord', blurb: 'A landlord who owns {place} wants the old building empty and burned by spring. He has found a builder who wants the ground, and the two of them are very friendly at the bar.', pay: 1.2, heat: 2 },
    { key: 'inventory', blurb: 'The stock at {place} is worth less every month it sits on the shelf. The policy on it is worth more, and the owner has started dusting the policy.', odds: 0.03 },
  ],
  leads: [
    { def: 'permit', chance: 0.35, note: "The owner of the place that burned wants to rebuild bigger. The city has sat on his permit for ten weeks and it isn't hatching." },
  ],
  more: [
    { title: 'The man next door', text: "The owner of {place} has gone to his sister's, to be seen there. The man who has the shop next door has come out on his step in his vest. He looks at the can, and at his own window, and says that a fire can jump.", ways: [1], opts: [
      { label: '"It can, for a third."', hint: 'Two policies, one match, and whatever way the wind is going.', skill: 'cunning', base: 0.5, ok: { pay: 1.5, heat: 4 }, bad: { pay: 0.8, heat: 10, fx: 'outrage' }, okText: 'It jumped. The insurance man stood across the street and wrote down the word "wind".', badText: 'It jumped, and it went on jumping. Eleven families stood on the pavement in blankets.' },
      { label: '"Go inside and shut your window."', hint: 'The one you were paid for.', ok: {}, okText: 'It stopped at his wall, black to the brick, and he has complained to the landlord about the smoke.' },
    ] },
  ],
});
