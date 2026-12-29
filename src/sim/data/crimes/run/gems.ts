// Switch the courier's case. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const gems = new Run({
  key: 'gems', label: "Switch the courier's case", noun: "the courier's case", head: 'Gem courier robbed in {hood}',
  blurb: 'Every Thursday a man with a steel case chained to his wrist walks eleven blocks from the cutters on {street} to a bank vault. He wears a good hat and has never once looked behind him.',
  cat: 'heist', from: 1950, to: 2019, oneGo: true, goods: true,
  place: { wealthMin: 3 },
  theirs: true, cargo: 'cut stones',
  crew: [2, 3], roles: ['talker', 'eyes', 'wheelman'], lead: { cunning: 0.5, presence: 0.5 },
  fits: { sharp: 0.06, plain: 0.06, handsome: 0.05, hotblooded: -0.04 },
  pay: [7000, 38000], heat: 12, danger: 0.1, base: 0.5, respect: 7,
  beats: ['hero', 'getaway', 'fence_low', 'seen'],
  ways: [
    { key: 'bump', label: 'A bump on the pavement, and a case that is the same', hint: 'He goes down, you pick him up and apologise twice, and the cases change hands. It has to be perfect, and it has to be polite.', skill: 'cunning', roles: ['talker'],
      win: [
        'He fell, you apologised, and the cases changed hands on the kerb in the time it takes to say so. The courier walked the last block to the vault with a case full of glass and a happy face.',
        "A perfect bump, with an old man's cough and an old man's apology. Nobody on the street thought it worth a second look, which is the whole art.",
      ] },
    { key: 'cab', label: 'A taxi he thinks is his own', hint: 'A cab at the kerb at the right moment, and a driver who talks about the ball game. The ride is eleven blocks long and goes twelve.', skill: 'nerve', odds: 0.03, heat: 3, roles: ['wheelman'],
      win: [
        'The cab was at the kerb at the right moment, and the ride was eleven blocks long and went twelve. The courier was set down very politely a long way from anywhere, with an empty chain on his wrist.',
        'He thought the cab was his own, and the driver was so courteous about the fare that the courier never thought to ask where the meter had got to.',
      ] },
    { key: 'cutter', label: "The cutter's clerk is in debt", hint: 'He owes a bookie who only takes pencil. He sends the case by a different route and a different man.', skill: 'cunning', odds: 0.1, need: 'tip', heat: -5,
      win: [
        "The cutter's clerk sent the case by a different route and a different man. The man did what he was paid for, and the case was in a stranger's car before the cutter noticed the time.",
        "The clerk with the debts changed the day and the street and said nothing. The stones left the cutters' row in a boy's pocket and not in a steel case.",
      ] },
  ],
  mess: [
    { t: 'The courier shouted, and a policeman shouted louder, and for a minute on {street} all the traffic stopped to watch.', ways: ['bump', 'cab'] },
    { t: 'A woman at a window three floors up saw it and told the police exactly what she saw: a tall man and a short one and a very good coat.', ways: ['bump'] },
    { t: 'The clerk with the debts paid them all on the Friday, in front of everybody he owed.', ways: ['cutter'] },
    'One stone fell through a hole in a coat lining and was handed in by a child, who got his picture in the paper.',
  ],
  fail: [
    { t: 'The courier took the other street, as he does once a year, and the corner where you waited stayed dead quiet.', ways: ['bump', 'cab'] },
    { t: "The chain on the case was a better one than it looked, and the courier wouldn't let go of it, not even for a gun.", ways: ['bump', 'cab'] },
    { t: 'The clerk lost his nerve and told the cutter, and the cutter gave him a raise.', ways: ['cutter'] },
    'The case had his lunch in it. The stones had gone on ahead, with a woman nobody had noticed.',
  ],
  turns: [
    { key: 'new_courier', blurb: "The cutters' regular courier is in the hospital with his back, and the man they sent instead has never done the walk. He has been told twice to keep to the big streets and sweats through his collar to prove he will.", odds: 0.05, note: 'The new man does not know the walk.' },
    { key: 'rain', blurb: 'The rain on {street} has every umbrella in the city up, and a man with a steel case chained to his wrist has one hand for the case and one for the umbrella. He keeps trying to find a third.', odds: 0.03 },
    { key: 'buyer', label: "Switch a private buyer's case", blurb: 'A private buyer on {street} has bought a parcel of stones and sent his own man to carry them home. The man is a former boxer, very proud of his right hand, with no reason at all to look behind him.', odds: -0.04, pay: 1.4, heat: 2 },
    { key: 'bridal', label: 'Switch the bridal-week case', blurb: "The weeks before June are the busy ones, and every jeweller on the row sends his best stones out to be set. The case on the courier's wrist is heavier than it will be all year, and so is his wife's opinion of his salary.", months: [3, 4, 5], pay: 1.3 },
    { key: 'estate', blurb: "A widow on {street} is selling her husband's stones in a private sale, crying through the whole of it. The dealer's man will collect on Thursday in a steel case he has been told to chain to himself, and he does not like chains.", pay: 1.1 },
  ],
});
