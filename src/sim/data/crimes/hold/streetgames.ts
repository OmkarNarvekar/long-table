// Run a street game. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const streetgames = new Hold({
  key: 'streetgames', label: 'Run a street game', noun: 'the game',
  blurb: "Three cards on a folded crate take a stranger's week in ninety seconds, if he is shown a winner early and the man on the corner has a good whistle.",
  cat: 'hustle', from: 1920, to: 2019, pace: 'quick', oneGo: true,
  place: {},
  crew: [0, 2], roles: ['talker', 'eyes'], lead: { cunning: 0.5, presence: 0.5 },
  fits: { sharp: 0.05, gambler: 0.04, handsome: 0.04, plain: 0.03 },
  pay: [80, 520], heat: 1, danger: 0.04, base: 0.78, respect: 1,
  beats: ['beat_cop', 'cheat_caught', 'loose_tongue'],
  ways: [
    { key: 'monte', label: 'Three cards on a crate', hint: 'The easiest money in the city, until the wrong stranger stops to watch.', skill: 'presence',
      win: [
        'Three cards on a folded crate and a man on the corner with a good whistle. A stranger was shown the winner early and lost his week in ninety seconds.',
      ] },
    { key: 'shell', label: 'The shell game outside the ferry', hint: 'Slower than the cards, and the crowds are bigger and softer.', skill: 'cunning', odds: 0.02, pay: 0.9, heat: -1,
      win: [
        'The shell game outside the ferry took a hundred men in an hour, and every one of them was sure he had seen the pea.',
      ] },
    { key: 'pool', label: 'A hustle at the pool hall: lose slowly, win big', hint: 'A man in a cheap suit who cannot play. He plays a little better all evening.', skill: 'cunning', odds: 0.03, pay: 1.4, roles: ['eyes'], trait: 'sharp',
      win: [
        'The man in the cheap suit who could not play found his stroke at the third hour, and the money that lay on the table went home in a very large pocket.',
      ] },
  ],
  mess: [
    { t: 'A man out twenty dollars pulled a knife, and the corner emptied faster than a church.', ways: ['monte', 'shell'] },
    { t: 'A patrolman strolled by with his hands behind his back and his eyes on the sky. The corner whistled him past, but he had counted.', ways: ['monte', 'shell'] },
    { t: "He won the last frame with one hand, which he needn't have done, and they threw him out through the door. It was shut.", ways: ['pool'] },
    "A man followed the winnings home at a distance of half a block, and he wasn't even hiding.",
  ],
  fail: [
    { t: "The stranger at the crate was a policeman's brother and looked at things like a policeman. The game folded in the middle of a sentence.", ways: ['monte', 'shell'] },
    { t: 'The wind took the cards, the rain took the crowd, and the man on the corner stopped whistling.', ways: ['monte'] },
    { t: 'He lost slowly, as arranged, and then he went on losing. The other man had a cheap suit as well.', ways: ['pool'] },
    'There was a better game on the next corner, with music.',
  ],
  turns: [
    { key: 'payday', blurb: 'It is payday at the plant on {street}. The men come out at four with their envelopes in their fists and no reason to be sensible, and a few are already shouting for the dice.', pay: 1.2 },
    { key: 'subway', blurb: 'The steps down to the subway on {street} are a gold mine at six, and the transit police have not noticed in a month. One of them has, but he has a cold.', odds: 0.03 },
    { key: 'ferry', label: 'Run a street game by the ferry', blurb: 'The ferry crowd at six is five hundred men with a pay envelope and twenty minutes to wait. Nobody on a ferry has ever walked away from a game of three cups.', docks: true, pay: 1.25 },
    { key: 'fair', label: 'Run a street game at the fair', blurb: 'The county fair has set up on the lot at the end of {street}. The district is out in its Sunday best, and a great many men think they are lucky. They are wrong, but they are cheerful about it.', months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'leave', label: 'Run a street game for the soldiers', blurb: "Soldiers on a weekend pass are the best marks in the city. The station on {street} is full of them, with their hats on the back of their heads and a month's pay burning a hole.", from: 1941, to: 1946, pay: 1.35 },
    { key: 'racetrack_gate', blurb: 'The crowd going in at the gate of the track is full of men who feel lucky. A game on the pavement need only look like the next step, and a man with a folding table looks like a friend.', pay: 1.1 },
  ],
  more: [
    { title: "The man in the farmer's hat", text: "The crate has done well and it is time to fold it. A big man in a farmer's hat has been watching for an hour. He puts down more than all the others together and says he knows where the queen is.", ways: [0], opts: [
      { label: '"Then show me, friend."', hint: 'He has had an hour to look.', skill: 'cunning', base: 0.57, ok: { pay: 1.7 }, bad: { pay: 0.3, fx: 'hurt_crew' }, okText: 'He was very sure. He had come up that morning to buy a tractor.', badText: 'He did know where the queen was. He also knew where your wrist was, and he kept hold of it until he had been paid.' },
      { label: '"Game\'s over, friend. Here comes the rain."', hint: 'The crate, and round the corner.', ok: {}, okText: 'You gave him a card to keep, and it was the queen.' },
    ] },
  ],
});
