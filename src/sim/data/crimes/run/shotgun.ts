// Ride shotgun on a load. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const shotgun = new Run({
  key: 'shotgun', label: 'Ride shotgun on a load', noun: 'the load',
  blurb: "A load goes across two boroughs tonight, and the people who own it want a man with a gun on the seat, and don't want to hear about his back.",
  cat: 'muscle', from: 1920, to: 2019, pace: 'week',
  place: {},
  crew: [0, 1], roles: ['gun'], lead: { nerve: 1 },
  fits: { veteran: 0.08, robust: 0.03, hardened: 0.04 },
  pay: [300, 1500], heat: 2, danger: 0.18, base: 0.78, respect: 2,
  beats: ['hijackers', 'beat_cop'],
  ways: [
    { key: 'cab', label: 'In the cab, the gun on your knee', hint: 'You see everything coming. You also get to smell the driver.', skill: 'nerve',
      win: [
        'In the cab with the gun on your knee you saw everything coming and nothing came. The load crossed two boroughs in the dark, quiet as a funeral.',
        'Eleven hours on the seat with a coat over the gun and a thermos of coffee. The only trouble on the road was a dog.',
      ] },
    { key: 'behind', label: 'In a car behind it', hint: "Nobody knows you're there until it matters.", skill: 'cunning', roles: ['wheelman'],
      win: [
        'In the car behind the truck with the lights off, nobody knew you were there until the stranger at the second light, and then everybody did.',
        'You followed the load seventy miles and it went where it was meant to. A man in another car spotted you and turned off at the next exit.',
      ] },
  ],
  mess: [
    'A patrolman pulled the truck over for a taillight. The driver talked ten minutes and the patrolman wrote down every word.',
    'A car pulled up alongside at a light, and its passenger took a long look at the cab.',
  ],
  fail: [
    'The load never left. A man at the depot said the owners had changed their minds, and you sat all night in a cold car with a gun on your knee.',
    'Somebody had told the other side. At the second bridge the road was blocked by a truck on its side and three men with shotguns.',
  ],
  turns: [
    { key: 'liquor', blurb: 'A load of rye is crossing two boroughs tonight. The people who own it want a man on the seat with a gun and a short temper for potholes.', from: 1920, to: 1933, pay: 1.15 },
    { key: 'cash', blurb: "A truck is moving a night's cash from the clubs on {street} to a vault. The men who pay for it think the police are an extra, and an expensive one.", from: 1934, pay: 1.15 },
    { key: 'furs', blurb: "Furs from a loft on {street} are going to a buyer in the north, and the driver, who has heard stories, has asked if a man might come along. He'll pay for the sandwiches.", odds: 0.03 },
    { key: 'bookmaker', blurb: 'A bookmaker with a very large day wants it at his banker before dark. There is a man in the district who would like him not to, and he is not the banker.', pay: 1.25, heat: 2 },
  ],
  more: [
    { title: 'The box under the seat', text: 'The load is delivered. The driver says he carries a box of his own on this run, under the seat, every week, for a man two streets on who pays on the spot. Tonight the driver has a bad feeling about it.', opts: [
      { label: '"Drive. I\'ll hold the bad feeling."', hint: 'Half of whatever is in the box, and all of whatever is waiting for it.', role: 'gun', skill: 'nerve', base: 0.56, ok: { pay: 1.6 }, bad: { pay: 0.9, heat: 5, fx: 'hurt_crew' }, okText: 'A man in slippers paid for it through a letterbox.', badText: 'The driver has good instincts. Somebody was standing beside the letterbox.' },
      { label: '"That\'s your box, friend."', hint: 'One load, one ride.', ok: {}, okText: 'He took it round by himself in the morning. The feeling had gone off.' },
    ] },
  ],
});
