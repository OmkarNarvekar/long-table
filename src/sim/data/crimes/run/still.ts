// Set up a still in a tenement. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const still = new Run({
  key: 'still', label: 'Set up a still in a tenement', noun: 'the still',
  blurb: "A widow on {street} will rent her back room to a copper still for ten dollars a week, and she'll light a candle for you on Sunday.",
  cat: 'smuggling', from: 1920, to: 1933, months: 1,
  place: { wealthMax: 2 },
  cargo: 'rye',
  crew: [1, 2], roles: ['mechanic'], lead: { acumen: 0.7, cunning: 0.3 },
  fits: { offtheboat: 0.06, patient: 0.04 },
  pay: [600, 2600], heat: 4, danger: 0.1, base: 0.7, respect: 1,
  beats: ['fire', 'beat_cop'],
  ways: [
    { key: 'cellar', label: 'In a cellar on the block', hint: "Everybody smells it. Everybody's uncle has a glass.", skill: 'acumen',
      win: [
        'The copper still went into the cellar. The whole block smelled of mash and said nothing, and by the end of the week there was a barrel of white spirit under the coal.',
        "The cellar ran day and night for a month with a boy at the coal hole watching the street. What came out was terrible and strong, like the boy's uncle.",
      ] },
    { key: 'farm', label: 'On a farm upstate', hint: 'Bigger, quieter, and a long drive.', skill: 'cunning', heat: -2, months: 2,
      win: [
        'Bigger, quieter, a long drive. The farm upstate made the whisky in a barn, and nobody within three miles asked why the chimney smoked at night.',
        'The farmer wanted rent and a bit over. The barn was full of copper by the weekend, and the milk truck went home every morning with something else under the churns.',
      ] },
  ],
  mess: [
    { t: 'The smell reached the end of the street, and a woman at a window said the word Prohibition very loudly to the iceman.', ways: ['cellar'] },
    { t: "A neighbour's boy came down the cellar stairs for a ball and went back up fast, with plenty to tell.", ways: ['cellar'] },
    { t: 'The cows got at the mash. People drove out from the county seat to look at the cows.', ways: ['farm'] },
    "The first batch turned a man's moustache green, and he has been showing people.",
  ],
  fail: [
    { t: 'The still blew on the second night, a clap like a gun and a fountain of mash through the ceiling. The whole house stood in the street in its nightclothes, white as flour.', ways: ['cellar'] },
    { t: 'A Prohibition agent came to the farm door to ask the way to somewhere else, and stood there a good while sniffing.', ways: ['farm'] },
    'The man who sold you the copper had sold it to three other people, and all of them had come for it.',
  ],
  turns: [
    { key: 'church', blurb: 'The cellar of the church hall on {street} has a dry floor and a good drain. The sexton needs money since his wife took ill and has agreed to hear nothing, which for a sexton is easy.', odds: 0.04 },
    { key: 'bakery', blurb: 'The ovens in the back of a bakery on {street} burn all night, and nobody in the district would notice a smell of yeast. Or of anything that is not yeast.', pay: 1.1 },
    { key: 'stable', blurb: "A stable on {street} has had no horses for six years. It has a loft, a well, and a landlord who has been out of the country on his mother's account since spring.", heat: -1, odds: 0.03 },
  ],
  leads: [
    { def: 'labels', chance: 0.4, note: 'The whisky is made, and it tastes like a shoe. A printer on {street} says a proper label would double what it fetches, and he has a sample in his pocket with a Scotch castle on it.' },
  ],
  more: [
    { title: "The widow's sister", text: 'The first run is as clear as water and nobody has gone blind. The widow has a sister on the next block, with a bigger room, a better drain and a husband at sea.', ways: [0], opts: [
      { label: '"Let\'s meet the sister."', hint: 'Twice the whisky, and twice the smell.', skill: 'acumen', base: 0.56, ok: { pay: 1.6, heat: 3 }, bad: { pay: 0.8, heat: 8 }, okText: "You have two stills now, and two candles on a Sunday. The sisters don't speak, because of the price of corn sugar.", badText: 'The husband came home from sea. He got as far as the back room, and then he and the still went through the floor together and landed on a dentist.' },
      { label: '"One candle\'s enough."', hint: 'One still, one widow.', ok: {}, okText: 'She lights it on Sundays, and tells Father it is for her eyes.' },
    ] },
  ],
});
