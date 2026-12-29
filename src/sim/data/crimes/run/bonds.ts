// A brokerage messenger's satchel. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const bonds = new Run({
  key: 'bonds', label: "A brokerage messenger's satchel", noun: 'the bonds', head: 'Bonds stolen',
  blurb: 'A messenger walks bearer bonds between two brokerage houses at noon, carrying them in a satchel he swings like a lunch pail.',
  cat: 'heist', from: 1950, to: 1995, oneGo: true, federal: 1950, goods: true,
  place: { wealthMin: 4 },
  theirs: true,
  crew: [1, 2], roles: ['eyes', 'books'], lead: { cunning: 0.5, acumen: 0.5 },
  fits: { collegeman: 0.14, sharp: 0.06, modern: 0.04 },
  pay: [5000, 45000], heat: 10, danger: 0.1, base: 0.58, respect: 6,
  beats: ['fence_low', 'seen', 'heat_after'],
  ways: [
    { key: 'snatch', label: 'Snatch it on the street', hint: 'A shove, a car at the curb, and he sits down in the gutter.', skill: 'nerve', roles: ['eyes'],
      win: [
        { t: "The shove, the apology and the car at the kerb took four seconds. The messenger was still saying 'Excuse me' when the satchel went round the corner.", not: ['widow', 'sunday_move', 'coupons'] },
        { t: 'He was a careful man with a careful walk, and he never saw it coming. For a full minute after the satchel was gone he kept walking with an empty hand.', not: ['widow', 'sunday_move', 'coupons'] },
      ] },
    { key: 'clerk', label: 'A back-office clerk who plays the horses', hint: "He tells you which bag and which day, as long as it's the third race first.", skill: 'cunning', odds: 0.1, pay: 1.2, need: 'tip',
      win: [
        { t: 'The clerk told you which bag and which day, and he was at his desk when the messenger came back with nothing in his hand, looking as shocked as anybody.', not: ['widow', 'sunday_move', 'coupons'] },
        { t: 'The clerk who plays the horses had sold the day and the hour, and the messenger walked straight into it, same as he had every day for years.', not: ['widow', 'sunday_move', 'coupons'] },
      ] },
    { key: 'pledge', label: 'Pledge the paper as collateral, out of state', hint: 'A bank in another city lends against it at full value. Clever, and the feds take it personally.', skill: 'acumen', pay: 1.5, heat: 4, roles: ['books'],
      win: [
        'A bank in another city lent against the paper at full value, and by the time anybody checked the numbers the money was in three accounts under three names.',
        "The pledge was taken in a grey office in another state by a man who'd never heard of the family. That is why it worked, and why it is a federal matter now.",
      ] },
  ],
  mess: [
    { t: 'The messenger got a look at the car, and a policeman got a look at the messenger. Neither of them likes you.', ways: ['snatch', 'clerk'], not: ['widow', 'sunday_move', 'coupons'] },
    { t: "A broker's boy chased the car for two blocks, shouting, and was the only one on the street who kept his head.", ways: ['snatch', 'clerk'], not: ['widow', 'sunday_move', 'coupons'] },
    { t: "The bank's clerk copied out the numbers, because he copied out everything, and sent them to a friend at the Exchange.", ways: ['pledge'] },
    "Somebody at the Exchange sent round a list of the numbers by the four o'clock post.",
  ],
  fail: [
    { t: 'The messenger changed his hour, as he does once a year, and you stood on the wrong corner at the right time, with a newspaper, looking like a man who stands on corners.', ways: ['snatch', 'clerk'], not: ['widow', 'sunday_move', 'coupons'] },
    { t: 'The satchel was full of old newspapers. Somebody at the brokerage had a low opinion of the neighbourhood and a high one of his own cleverness, and today he was right about both.', ways: ['snatch', 'clerk'], not: ['widow', 'sunday_move', 'coupons'] },
    { t: 'The bank across the state line had lent on the very same bonds the year before, to somebody else.', ways: ['pledge'] },
    'The bonds had been called in that spring. What you had was very handsome paper.',
  ],
  turns: [
    { key: 'lunch', blurb: 'A brokerage clerk eats a liverwurst sandwich on a bench on {street} every day at twelve, with a briefcase between his feet. He never looks at it. He looks at the pigeons.', pay: 0.8, heat: -2 },
    { key: 'widow', blurb: "A widow on {street} keeps her late husband's bearer bonds in a shoebox in a closet, under the galoshes. She has a very bad opinion of banks and a worse one of her son-in-law.", pay: 0.7, odds: 0.06, heat: -3, win: ['The shoebox was under the galoshes, where she had told the whole parish it was. You put the galoshes back.'], mess: [{ t: "She was in the next room the whole time with her sewing, and she'd know your step again.", ways: ['snatch', 'clerk'] }], fail: ["There were galoshes in the shoebox. The bonds were at the son-in-law's."] },
    { key: 'sunday_move', blurb: 'The bank moves a block of municipal bonds to a new vault on Sunday, by car, with one guard in the front seat. They told him it was routine. He brought a thermos.', pay: 1.3, heat: 3, win: ["The guard had finished his thermos and gone to have a word with a hedge. The car wasn't where he'd left it."], mess: [{ t: 'The guard in the front seat had brought a whistle as well as a thermos.', ways: ['snatch', 'clerk'] }], fail: ["They'd moved it on the Saturday. Nobody had told the guard either, and he was sitting in an empty car with his thermos."] },
    { key: 'coupons', blurb: 'A brokerage mails coupons to its clients every quarter in plain brown envelopes. Every envelope is worth a thousand dollars to the right man, and the mailman is whistling.', from: 1955, pay: 0.9, odds: 0.04, win: ['The mailman put his bag down to talk to a dog. It was a good deal lighter when he picked it up, and he was glad of it.'], mess: ['A dozen clients wrote in about their coupons by the same post, and one of them was a judge.'], fail: ["The envelopes that morning all held a letter about the brokerage's new address."] },
  ],
});
