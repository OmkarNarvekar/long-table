// Work the crowd. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const crowd = new BreakIn({
  key: 'crowd', label: 'Work the crowd', noun: 'the crowd',
  blurb: "A saint's day, a ball game, a fire sale on {street}: wherever there is a crowd, there are pockets, and the beat patrolman has a very bad sense of direction.",
  cat: 'theft', from: 1920, to: 2019, pace: 'quick', oneGo: true,
  place: {},
  cargo: 'wallets',
  crew: [0, 2], roles: ['eyes', 'talker'], lead: { cunning: 0.6, discretion: 0.4 },
  fits: { plain: 0.05, sharp: 0.04, orphan: 0.04, honest: -0.05 },
  pay: [60, 420], heat: 1, danger: 0.04, base: 0.8, respect: 1,
  beats: ['beat_cop', 'loose_tongue'],
  ways: [
    { key: 'bump', label: 'The bump and the lift', hint: 'A shoulder, an apology and a lighter wallet. It takes quick hands.', skill: 'cunning',
      win: [
        "A shoulder, an apology and a lighter wallet. The man on the pavement kept looking over the heads of the crowd with a puzzled face, like he'd lost a thought.",
        'It takes quick hands and a quicker conscience, and by the end of the afternoon there were more wallets in the lining of a coat than anybody had counted.',
      ] },
    { key: 'team', label: 'A team of three: one to stall, one to lift, one to carry', hint: 'Better money, and three men for a witness to pick out.', skill: 'presence', odds: 0.04, pay: 1.3, roles: ['talker'],
      win: [
        'One to stall, one to lift, one to carry. Three men who never met in the crowd met again at the corner, and a very fat wallet went from hand to hand and was gone.',
        'The first man stopped short, the second bumped him, and the third was at the corner with an empty pocket and a full coat before the shouting started.',
      ] },
    { key: 'sleeve', label: 'A newspaper over the arm', hint: 'The old way. Fewer wallets, and the cops stopped looking for it years ago.', skill: 'discretion', odds: 0.06, pay: 0.8, heat: -1,
      win: [
        'A newspaper over the arm, the old way, and a few wallets from the very back of the crowd, and nobody on earth the wiser.',
        'Nobody ever looks at a man reading his newspaper in a crowd. Nobody looked at the paper either, until it was a good deal heavier than when it came out.',
      ] },
  ],
  mess: [
    'A woman felt a hand in her bag and screamed, and for a moment the whole street turned to look at your face.',
    'A patrolman with a bad sense of direction found, for once, the right way.',
  ],
  fail: [
    'The man whose pocket you tried had been a pickpocket himself in his day and knew exactly where to look.',
    'The crowd broke up early in the rain and left the street to the people who live on it, who all know each other very well.',
  ],
  turns: [
    { key: 'parade', blurb: 'A parade comes up {street} at noon with a band and a general on a horse that does not like the band. Every face on the pavement is turned the same way, and none of them is looking at pockets.', odds: 0.03 },
    { key: 'sale', blurb: 'A fire sale on {street} is selling coats at half price, and the queue has been at the door since six with its purses in its hands. By nine the women are elbowing for a sleeve.', pay: 1.1 },
    { key: 'rush', blurb: 'At six in the evening the steps down to the subway on {street} are a crush where nobody can say whose elbow is whose. Or whose wallet.', odds: 0.04, pay: 0.9 },
    { key: 'feast', label: 'Work the feast crowd', blurb: "The feast of the saint fills {street} for three days with people in their good clothes and the week's pay in a back pocket. The saint is carried past with dollar bills pinned to him like a man at his own wedding.", months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'ballgame', label: 'Work the crowd at the ball park', blurb: 'Opening day puts forty thousand people through six gates, hollering. The patrolman on {street} has been looking at the same hot dog for an hour.', months: [3, 4, 5, 6, 7, 8], pay: 1.25 },
  ],
  leads: [
    { def: 'boosters', chance: 0.3, on: 'any', note: 'The girl who lifts purses in the crowd has a sister in a big store on {street}. The floorwalker there trusts everybody, she says, including the wrong people. He wears a carnation.' },
  ],
  more: [
    { title: 'The sausage man', text: "Thirty-one wallets and a baby's rattle, which was a mistake. The band has started up again. At the front, by the rail, is a fat man with a gold watch and both his hands full of sausage.", opts: [
      { label: '"One more. The sausage man."', hint: 'A very good watch, and a very good view of him.', skill: 'discretion', base: 0.5, ok: { pay: 1.5 }, bad: { heat: 6, fx: 'arrest_one' }, okText: 'He finished the sausage before he looked at the time. By then you were four streets away, and you could have told him: ten past nine.', badText: "He was a police captain from another borough on his day off, and he dropped the sausage a good deal faster than you'd think." },
      { label: '"Give the kid his rattle, and home."', hint: 'Thirty-one is plenty.', ok: {}, okText: 'The baby was easy to find. It was the one screaming.' },
    ] },
  ],
});
