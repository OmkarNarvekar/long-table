// Lift a painting. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const gallery = new BreakIn({
  key: 'gallery', label: 'Lift a painting', noun: 'the painting', head: 'Painting stolen in {hood}',
  blurb: "A widow on {street} keeps a small painting over the stairs. Three dealers have offered her a fortune for it, and she told all three it was her late husband's favourite and what did they know about her husband.",
  cat: 'heist', from: 1950, to: 2019, goods: true,
  place: { wealthMin: 4 },
  building: 'house', cargo: 'an oil painting',
  crew: [2, 3], roles: ['inside', 'mechanic', 'eyes'], lead: { cunning: 0.7, discretion: 0.3 },
  fits: { patient: 0.1, sharp: 0.06, collegeman: 0.06, plain: 0.04, didtime: 0.05 },
  pay: [8000, 45000], heat: 14, danger: 0.08, base: 0.46, respect: 8,
  beats: ['alarm', 'watchman', 'wrong_room', 'fence_low'],
  ways: [
    { key: 'cleaners', label: 'With the cleaning women, on a Sunday', hint: 'Three women, a bucket and a long mirror. Nobody counts the mops.', skill: 'cunning', roles: ['inside'],
      win: [
        'Three women, a bucket and a long mirror. Nobody counts the mops, and a small painting left the house on a Sunday in the bottom of a laundry basket, under a clean sheet.',
        'The cleaning women were thorough, as they always are, and when the owner came home the hall was shining and the nail on the wall was bare.',
      ] },
    { key: 'copy', label: 'A copy on the wall, and nobody the wiser for a year', hint: 'A forger wants three weeks and his supper brought in. The cleanest way, and the slowest.', skill: 'cunning', odds: 0.08, heat: -8, months: 1, cost: 1200,
      win: [
        "Three weeks, and a very patient man with a very fine brush. The owner looks at the painting every morning and hasn't noticed a thing.",
        "The forger's copy went up in the night and the original came down, and the two of them passed on the stair like strangers on a train.",
      ] },
    { key: 'party', label: 'As a guest, at her own party', hint: 'A good suit and a better story. The painting leaves later, in a different coat.', skill: 'presence', odds: 0.05, trait: 'handsome', roles: ['talker'],
      win: [
        "A good suit and a better story, and the painting left the party an hour after the guests did, in a different coat, in somebody else's car.",
        'The owner made a wonderful host, and took the whole room up to see the painting. Everybody admired it, and one of them went back for it at three in the morning.',
      ] },
  ],
  mess: [
    "A dealer who'd been turned down three times heard about it by Tuesday, and he is a man who guesses.",
    'The frame got left behind, and the frame has a number on it.',
  ],
  fail: [
    'The owner had the painting taken down that week to be cleaned, and the wall where it hung was a pale rectangle with a nail in it.',
    { t: 'The painting over the stairs was a copy already. The real one was in a bank, and a man who knew had looked at you very carefully on the way in.', not: ['restorer', 'auction', 'loan'] },
    { t: 'The door had a new lock that morning, because the man who minds the picture had lost his key. There were two more men on until he found it.', turns: ['loan', 'restorer', 'auction'] },
    { t: 'There was a nurse sitting up with somebody in the next room, with the door open and a book. It was a long book.', not: ['loan', 'restorer', 'auction'] },
  ],
  turns: [
    { key: 'bequest', blurb: 'A dead collector left a small painting to the museum, and it hangs in the hall of his house on {street} one more month while the lawyers argue over the stairs. The housekeeper dusts it with a sock.', pay: 1.1 },
    { key: 'loan', label: 'Lift a loaned painting', blurb: 'The bank on {street} has lent a picture to the city gallery for the spring. The guard on the loan room is a retired cop who naps after his lunch, and his lunch is two sandwiches and a bottle of stout.', odds: 0.04, pay: 1.2 },
    { key: 'insured', label: 'Lift a painting the owner will not miss', blurb: 'A shipping man on {street} has insured his best painting for twice what it would fetch. He has been heard at the club saying he would hardly mind if it went. He laughed when he said it, and looked around.', odds: 0.06, pay: 0.75, note: 'The owner would not mind.' },
    { key: 'restorer', blurb: 'A restorer in a studio over a shop on {street} has had a painting eight weeks. He says to anybody who asks that he is paid by the month and not by the masterpiece, and he keeps the door on a chain.', odds: 0.04 },
    { key: 'auction', label: 'Lift the best lot', blurb: 'The spring sale is a week off, and the best lot hangs in a locked room on {street} with a bored porter and a very expensive lock. The porter reads the same newspaper every day. It is, by now, a Tuesday from last month.', months: [3, 4, 10, 11], pay: 1.3, heat: 2 },
  ],
});
