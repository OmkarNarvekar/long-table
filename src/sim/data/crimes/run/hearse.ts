// Run it in a hearse. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const hearse = new Run({
  key: 'hearse', label: 'Run it in a hearse', noun: 'the hearse',
  blurb: 'The undertaker on {street} buries nine men a week, and his hearse goes to the cemetery with a good deal more weight in it than anybody has asked about.',
  cat: 'smuggling', from: 1920, to: 1933,
  place: { venues: ['garage', 'storefront'] },
  cargo: 'rye',
  crew: [1, 3], roles: ['wheelman', 'inside', 'talker'], lead: { cunning: 0.6, nerve: 0.4 },
  fits: { offtheboat: 0.04, oldschool: 0.05, patient: 0.04, devout: 0.03 },
  pay: [1200, 6000], heat: 5, danger: 0.08, base: 0.7, respect: 3,
  beats: ['procession', 'roadblock', 'hijackers', 'buyer_cop'],
  ways: [
    { key: 'funeral', label: 'A real funeral, and a false coffin', hint: 'Mourners, a band, and a hundred cases of rye in a box nobody will open.', skill: 'presence', roles: ['talker'],
      win: [
        'Mourners, a band and a coffin carried by six men who knew what was in it. A hundred cases of rye went down the avenue behind a priest, and the whole street took its hat off.',
      ] },
    { key: 'dawn', label: 'A hearse at dawn on the ferry', hint: 'Nobody stops a hearse. The man at the ferry gate takes off his hat.', skill: 'nerve', odds: 0.03, roles: ['wheelman'],
      win: [
        'A hearse on the dawn ferry. Nobody stops a hearse. The man at the ferry gate took off his hat, and the cases rode over the river under flowers.',
      ] },
    { key: 'gate', label: 'The cemetery gatekeeper has a friend', hint: 'A shed behind the chapel where the cases wait, and a man who is paid never to look inside.', skill: 'cunning', odds: 0.06, need: 'tip', heat: -2,
      win: [
        'The cemetery gatekeeper had a friend, and the friend had a shed behind the chapel. The cases waited there among the spades until a man who was paid not to look took them away.',
      ] },
  ],
  mess: [
    'A wreath slid off the hearse roof on a corner, and a case of rye showed underneath.',
    { t: 'A mourner cried out at an odd moment, and the priest looked up sharp.', ways: ['funeral'] },
    'A bottle broke at the crossing, and a line of men formed up behind the hearse with their hats off, breathing in.',
  ],
  fail: [
    { t: 'A young patrolman at the bridge had lost his grandfather that spring and wished to pay his respects. He asked to see the coffin.', ways: ['funeral', 'dawn'] },
    { t: 'The undertaker across the road had told the agents, and the agents reached the cemetery the same time as the hearse, carrying spades.', ways: ['funeral', 'gate'] },
    'There was somebody in the coffin. The undertaker had been told a time and a street, and had got one of them wrong.',
  ],
  turns: [
    { key: 'alderman', label: "Run it in an alderman's hearse", blurb: 'An alderman has died, and his funeral will have two hundred cars and a band. The hearse rides a ton heavier than it should, and nobody is going to say so to a widow.', pay: 1.3, heat: 1 },
    { key: 'italian', blurb: 'A feast-day funeral in the old quarter has a priest, a brass band and a coffin carried by six men who are paid not to look at the lid.', pay: 1.1 },
    { key: 'night', blurb: 'A hearse out at night with a body to be buried at dawn is the one thing in the city nobody stops. The sentry at the bridge takes off his hat.', odds: 0.04 },
    { key: 'rival', blurb: 'The undertaker across the street has counted. The hearse next door does a great many funerals for a district this size, and none of the mourners come back twice.', odds: -0.04 },
    { key: 'winter', label: 'Run it in a hearse in the snow', blurb: 'In the dead of winter the roads are empty and the cemetery gates are barred. A hearse is the only thing out there nobody will stop, and the driver is wearing two scarves.', months: [11, 0, 1], odds: 0.03 },
  ],
  more: [
    { title: "The three o'clock", text: 'It is all in the ground at last, forty cases, with a wreath on top. The undertaker has taken his hat off and put it back on. He has another one at three, he says, with a small widow and a very large coffin.', ways: [0, 2], opts: [
      { label: '"How large?"', hint: 'A second trip, with real mourners.', skill: 'cunning', base: 0.55, ok: { pay: 1.6 }, bad: { pay: 0.9, heat: 7 }, okText: 'It took eight men to lift it. The widow told people that he had always been a big eater.', badText: 'A handle came off on the church steps, and then the end came off, and then there was a strong smell of rye.' },
      { label: '"Let the man be buried."', hint: 'Forty cases, and your good suit.', ok: { fx: 'honour' }, okText: 'You stayed for it, since you were dressed. There were only nine people there.' },
    ] },
  ],
});
