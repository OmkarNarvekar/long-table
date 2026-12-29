// Move a trunk of guns. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const guns = new Run({
  key: 'guns', label: 'Move a trunk of guns', noun: 'the guns',
  blurb: 'A trunk of army surplus sits in a garage, and some men in another country want it badly enough to pay in American.',
  cat: 'smuggling', from: 1920, to: 2019, pace: 'week', federal: 1934,
  place: {},
  cargo: 'rifles',
  crew: [0, 1], roles: ['eyes', 'wheelman'], lead: { discretion: 0.7, nerve: 0.3 },
  fits: { veteran: 0.08, excop: 0.04, plain: 0.04 },
  pay: [1500, 8000], heat: 7, danger: 0.08, base: 0.66, respect: 3,
  beats: ['tail', 'buyer_cop'],
  ways: [
    { key: 'floor', label: 'In a car with a false floor', hint: 'A long drive with a heavy car.', skill: 'discretion',
      win: [
        'A long drive in a heavy car with a false floor and a quiet border at the end. A man in a hat counted the cases without a word.',
        'The car sat low on its springs all the way south. Every policeman on the road looked at it and had the same thought, and kept it to himself.',
      ] },
    { key: 'boat', label: 'Out by boat to the islands', hint: 'More money, more ocean.', skill: 'cunning', pay: 1.4, from: 1950,
      win: [
        'Out by boat to the islands in the dark, more money to be made and more ocean in the way. A man with a lantern on a beach said the right word.',
        'The trunk went over the side into a dinghy off the island at three in the morning, and the men on the shore paid in gold.',
      ] },
  ],
  mess: [
    { t: 'A customs man in the next lane looked into the back of the car and then very carefully away.', ways: ['floor'] },
    { t: 'A crate split on the quay, and the barrel of a rifle caught the lamp.', ways: ['boat'] },
    "There was a soldier's name painted inside the lid of the trunk, and he was still in the army.",
  ],
  fail: [
    { t: 'The buyer on the other side did not show. The boat rocked all night in the dark off a beach where nobody lit a lamp.', ways: ['boat'] },
    'A federal man was in the garage that morning with a long list and a short temper.',
    { t: "The axle broke nine miles short of the border. The floor wasn't the only false thing about that car.", ways: ['floor'] },
  ],
  turns: [
    { key: 'surplus', blurb: 'Army surplus is cheap and nobody asks. A warehouse in the next state sells carbines by the crate, and the sergeant who runs it still salutes the money.', from: 1945, to: 1955, pay: 1.1 },
    { key: 'old_country', blurb: 'Men in the old country want rifles and have gold. A sailor on a boat for Naples is the only man who knows, and he has been drinking on the strength of it.', from: 1920, to: 1950, pay: 1.2 },
    { key: 'gunsmith', blurb: 'The gunsmith on {street} has a bench of pistols with the numbers filed off, and a licence that is always up to date. His own mother has never been inside the shop.', odds: 0.04, heat: 2 },
    { key: 'island', blurb: 'The government of a small island needs a hundred rifles and has not said where it plans to put them. The man who came to ask wore white shoes in November.', from: 1950, pay: 1.3, heat: 3 },
    { key: 'pawnshop', blurb: 'A pawnbroker on {street} has forty pistols in a trunk he is not allowed to sell. He also has a customer who is not allowed to buy, and a very long afternoon.', odds: 0.03 },
  ],
  more: [
    { title: 'Under the tarpaulin', text: 'The trunk has gone, and the men from the other country have kissed everybody on both cheeks. One of them has stayed behind. He wants to know about the thing in the corner under the tarpaulin, which came with the garage.', opts: [
      { label: '"That? That\'s extra."', hint: 'You have no idea what it is either.', skill: 'presence', base: 0.55, ok: { pay: 1.5, heat: 3 }, bad: { pay: 0.9, heat: 9 }, okText: 'It was a machine for putting the caps on bottles. He had it crated. Somewhere there is a revolution with very good lemonade.', badText: 'It was a machine for putting the caps on bottles. He took it as an insult to his country, and said so on the telephone, to several people.' },
      { label: '"That stays with the garage."', hint: 'The trunk, and the money for it.', ok: {}, okText: 'He lifted a corner, looked, and said that he understood. You would like to know what he thought it was.' },
    ] },
  ],
});
