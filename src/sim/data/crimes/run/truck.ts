// Take a truck. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const truck = new Run({
  key: 'truck', label: 'Take a truck', noun: 'the truck',
  blurb: 'Every Tuesday at five a truck leaves {place} with a load somebody will pay good money for, and the driver stops for pie.',
  cat: 'theft', from: 1920, to: 2019, pace: 'week', goods: true,
  place: { venues: ['pier', 'garage', 'warehouse'] },
  theirs: true,
  crew: [1, 3], roles: ['wheelman', 'muscle'], lead: { nerve: 0.6, cunning: 0.4 },
  fits: { orphan: 0.06, robust: 0.04, hotblooded: 0.04, excop: 0.04, collegeman: -0.04 },
  pay: [900, 4500], heat: 6, danger: 0.15, base: 0.62, respect: 3,
  beats: ['wrong_cargo', 'beat_cop', 'driver_fight', 'fence_low'],
  ways: [
    { key: 'light', label: 'At a red light, a gun in the window', hint: 'The old way.', skill: 'nerve',
      win: [
        'The truck stopped at the red light the way trucks do. The driver looked down the barrel of a gun in his window and decided not to be a hero, which was sensible.',
        'The old way is still the best way: a light, a gun, a quiet voice, and a driver walking back down the road in his shirt-sleeves, looking for a telephone.',
      ] },
    { key: 'driver', label: 'The driver is in on it, for a fifth', hint: 'He leaves the keys in it and reports it stolen an hour later, after his pie.', skill: 'cunning', odds: 0.14, pay: 0.8,
      win: [
        'The driver left the keys in it and reported the truck stolen an hour late. He was a long way from it when it was found empty, with a very honest face.',
        "The driver had a fifth coming to him and an alibi he'd been practising for a week. The truck was empty before he got to the end of telling it.",
      ] },
    { key: 'badge', label: 'A fake police stop', hint: 'A borrowed uniform, a red light on the dashboard, and a straight face.', skill: 'cunning', odds: 0.06, heat: -2, trait: 'excop',
      win: [
        "The red light on the dashboard did it. The driver pulled over for a man in a borrowed uniform and said 'Yes, officer' three times, and by the time he stopped saying it the load was gone.",
        'Nobody argues with a badge. He climbed down, handed over the papers, and stood on the shoulder an hour waiting for a policeman to come back.',
      ] },
  ],
  mess: [
    { t: 'The driver got the number of the plates, and the plates were not as false as they might have been.', ways: ['light', 'badge'] },
    'The load was heavier than it looked, and the truck left a line of broken crates down {street} that the police followed to the end of the block.',
    { t: 'The driver told his story so well that the police asked him to tell it again. It came out better the second time.', ways: ['driver'] },
  ],
  fail: [
    "The truck wasn't on the road that Tuesday, or any Tuesday that week. The load had been moved and nobody mentioned it.",
    { t: 'The driver was a man with a family and a short temper, and he had a pistol under the seat and knew how to use it.', ways: ['light', 'badge'] },
    { t: "The driver wanted a third now, and so did the man that he'd told about it.", ways: ['driver'] },
  ],
  turns: [
    { key: 'beer', blurb: 'A brewery truck leaves {place} every Monday at five with forty barrels. The driver stops at the same bar every time, for one beer, which is a lie.', from: 1934, odds: 0.03 },
    { key: 'appliance', blurb: "Eighty television sets, two hundred toasters and one hotel stove go out of {place} every Thursday in a single truck. Somebody's wedding list, you'd think.", from: 1950, pay: 1.25, heat: 1 },
    { key: 'tobacco', blurb: "The tobacco wholesaler's truck makes its rounds from {place} on the first of the month with every cigarette in the district in the back, and a driver who smokes a pipe, to be different.", pay: 1.1 },
    { key: 'toys', blurb: 'The toy truck for the department stores leaves {place} in October with every doll in the state, staring out the back through the slats. The driver sleeps in the cab with his hat on his face.', months: [8, 9, 10], pay: 1.2, odds: 0.03 },
    { key: 'silk', blurb: "A truck of raw silk for the mills in the north leaves {place} on the night boat's schedule, with one driver eating his supper in the cab out of a paper napkin.", from: 1920, to: 1945, pay: 1.3, odds: -0.02 },
    { key: 'bread', blurb: "A bread truck leaves {place} at four in the morning with the neighbourhood's rolls on the shelves and yesterday's takings in a tin under the seat. The driver hums.", pay: 0.8 },
  ],
  more: [
    { title: 'The second one', text: 'The driver is tied up in his own cab with his hat on, and he has been a gentleman about it. He says there is another truck ten minutes behind him with the same load. He says the man driving it owes him forty dollars.', opts: [
      { label: '"Ten minutes. We wait."', hint: 'Twice the load, if there is a second truck.', skill: 'nerve', base: 0.5, ok: { pay: 1.8, heat: 4 }, bad: { pay: 0.8, heat: 9, fx: 'seen' }, okText: 'It came round the corner in nine. The second driver asked after the first one, and then he asked about the forty dollars.', badText: 'What came round the corner in nine minutes was a state trooper eating a peach. You left the way you came, and some of the load stayed there.' },
      { label: '"One is what we came for."', hint: 'What you have, and home.', ok: {}, okText: 'You put his pie on the seat beside him, where he could look at it.' },
    ] },
  ],
});
