// Stop the mail train. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const rail = new Run({
  key: 'rail', label: 'Stop the mail train', noun: 'the mail train', head: 'Mail train held up outside {hood}',
  blurb: 'The registered mail from the Exchange goes north on the night train in a locked car with two clerks who play pinochle. It stops four minutes at a signal outside the yards at {hood}.',
  cat: 'heist', from: 1920, to: 1962, oneGo: true, rank: 'soldier', federal: 1920,
  dark: true,
  place: { docks: true },
  theirs: true,
  crew: [4, 6], roles: ['gun', 'mechanic', 'inside', 'wheelman'], lead: { nerve: 0.5, cunning: 0.5 },
  fits: { veteran: 0.12, hardened: 0.08, patient: 0.06, raisedinside: 0.06 },
  pay: [20000, 90000], heat: 32, danger: 0.42, base: 0.32, respect: 13,
  beats: ['guards', 'hero', 'getaway', 'split', 'heat_after'],
  ways: [
    { key: 'signal', label: 'Change the signal and stop it dead', hint: 'A lantern, a square of red glass and a man who does not sweat. The car is opened with a sledge.', skill: 'nerve', roles: ['gun'],
      win: [
        'The red glass went up at the signal and the night train stopped dead. For four minutes a sledge hammer worked on the door of the mail car, and then it was quiet.',
        'The engineer saw the lantern, and the lantern was red, and he did what a good engineer does. The mail car was open before he got down from the cab.',
      ] },
    { key: 'clerk', label: 'A mail clerk who has a key', hint: 'He leaves the car unlocked and takes a long walk for his health. Somebody has to know which clerk has a daughter getting married.', skill: 'cunning', odds: 0.1, need: 'tip', heat: -6,
      win: [
        'The clerk left the car unlocked and went to stretch his legs along the cinders. The guards found him in the morning with a very sore head and a very good story.',
        'The key turned for a man who had never been given it, and a clerk with a good memory for faces went on looking out of the window at the dark.',
      ] },
    { key: 'siding', label: 'Cut the car loose at the siding', hint: 'Two men, a switch engine and an hour nobody is awake for. A great deal of steel moves, and none of it fast.', skill: 'cunning', odds: 0.03, roles: ['mechanic'], months: 1,
      win: [
        'Two men, a switch engine and a quiet hour. The mail car left the train at the siding soft as a coat off a hook, and was a long way down the line before anybody counted the cars.',
        'The coupling came apart without a sound, and the car rolled off the main line into the dark. The rest of the train went on to Albany none the wiser, and the dining car served pie.',
      ] },
  ],
  mess: [
    { t: 'The engineer heard a sledge on the iron and blew his whistle, and for ten minutes the whole line knew.', ways: ['signal'] },
    "A brakeman with a lantern saw the last of it from the top of the next car, and hasn't stopped telling people, with gestures.",
    'A mailbag burst, and for a week people all along the line had letters that were meant for Albany.',
  ],
  fail: [
    { t: "The train didn't stop at the signal that night. It went through at forty miles an hour with the whistle going and left you standing in its wind, holding a lantern.", ways: ['signal'] },
    { t: "The mail car held four clerks, where you were told two, and the four had a way of looking at a man that said they'd been here before.", ways: ['signal', 'clerk'] },
    { t: 'The wrong car came off. It was full of hens, and it took them all night to stop.', ways: ['siding'] },
    'The train was put through on the other line, on account of a cow. You could hear it going by a mile away, keeping good time.',
  ],
  turns: [
    { key: 'exchange', blurb: 'The Exchange sends its registered packets north on Thursdays. The clerk who seals the mail bags has been seen at the track more often than a clerk should be, and he bets like a man who knows he will be rich by Friday.', pay: 1.2 },
    { key: 'tired', blurb: 'The two clerks in the mail car work a double on Fridays. By the first long bend both are asleep on the sacks, one of them with his shoes off.', odds: 0.04, note: 'The clerks will be asleep.' },
    { key: 'christmas', label: 'Stop the Christmas mail', blurb: 'Two weeks before Christmas the stores send their takings and the families their money orders, and the night train carries more cash than a bank does in a bad quarter. It also carries forty sacks of fruitcake.', months: [10, 11], pay: 1.35, heat: 2 },
    { key: 'blizzard', label: 'Stop the train in the snow', blurb: 'In a blizzard the night train crawls, and when it halts at the signal outside the yards at {hood} nobody aboard will be surprised. Nobody will be in a hurry to look out of a window, either. It is cold, for the love of God.', months: [11, 0, 1, 2], odds: 0.05, note: 'The snow keeps everybody indoors.' },
    { key: 'army', label: 'Stop the army payroll', blurb: 'The payroll for the army camp upstate rides the mail car on the last night of the month, guarded by two privates who have not been paid either and have been seen eyeing it.', from: 1941, to: 1946, pay: 1.3, heat: 3 },
    { key: 'express', blurb: "The express company's car on the night train carries diamonds in the safe. The clerk with the key keeps a very regular schedule, down to the minute he eats his pie.", pay: 1.15 },
  ],
});
