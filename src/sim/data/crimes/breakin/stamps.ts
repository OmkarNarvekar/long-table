// Steal ration stamps. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const stamps = new BreakIn({
  key: 'stamps', label: 'Steal ration stamps', noun: 'the ration stamps',
  blurb: 'The ration board on {street} keeps sheets of gasoline and sugar stamps in a cabinet with a two-dollar lock, and the clerk wears the key on a shoelace.',
  cat: 'theft', from: 1942, to: 1946, pace: 'week', federal: 1942,
  dark: true, shut: true,
  place: { wealthMin: 2 },
  building: 'office',
  crew: [1, 2], roles: ['mechanic', 'books'], lead: { cunning: 0.6, acumen: 0.4 },
  fits: { sharp: 0.05, greedy: 0.04 },
  pay: [2000, 9000], heat: 6, danger: 0.05, base: 0.62, respect: 3,
  beats: ['watchman', 'fence_low'],
  ways: [
    { key: 'board', label: 'From the ration board at night', hint: 'In through the coal chute.', skill: 'cunning',
      win: [
        'Through the coal chute by torchlight, and out with eleven sheets of A stickers under a coat. The ration board will find the cabinet empty in the morning.',
        "The cabinet had a two-dollar lock and a clerk who'd gone home at five, and the sheets of stamps came out in a pile as thick as a Bible.",
      ] },
    { key: 'printer', label: 'From the printer, before they are numbered', hint: 'Unnumbered sheets are worth twice as much.', skill: 'acumen', pay: 1.3, roles: ['books'],
      win: [
        "The printer handed over the unnumbered sheets in a parcel marked 'spoiled', and nobody on earth has ever looked in a parcel marked that.",
        'Unnumbered sheets are worth twice what numbered ones are. The printer was only too glad to help, and studied the ceiling while the parcel was carried out.',
      ] },
  ],
  mess: [
    'An inspector counted the sheets twice that week and the count came up short, and he is a man who counts a third time.',
    { t: 'A woman at the ration board saw a man leaving in a coat too heavy for the weather.', ways: ['board'] },
    { t: "The printer's boy carried the parcel to the door for you, and asked what was spoiled about it.", ways: ['printer'] },
  ],
  fail: [
    { t: 'The cabinet held the usual: forms, a pot of paste and a calendar from a funeral parlour. The stamps had gone to the bank on Friday.', ways: ['board'] },
    { t: 'A warden on his rounds saw the light in the window, and he was a man who took the war very seriously, with a whistle.', ways: ['board'] },
    { t: "The printer had found religion, or a policeman had found the printer. There were last year's calendars in the parcel.", ways: ['printer'] },
    { t: "They'd put a soldier in the printing shop that week to watch the numbers go on. He was nineteen, and he watched them.", ways: ['printer'] },
    "The stamps had changed colour on the first of the month. What you had was last month's, and very neat.",
  ],
  turns: [
    { key: 'cousin', blurb: 'The clerk who stamps the books at the ration board on {street} has a cousin who has spent a month trying to get his mother more sugar. She makes a cake for every saint and the saints are many.', odds: 0.05 },
    { key: 'train', blurb: 'A tin box of unused stamp sheets goes from the printing office to the ration boards on the Monday train, in the care of a boy of eighteen with pimples and a very new hat.', pay: 1.2, heat: 2 },
    { key: 'vestry', blurb: 'The parish on {street} runs a stamp collection for the troops. The boxes sit in the vestry all week with the door off the latch, and Father is at the racetrack, praying.', pay: 0.8, odds: 0.04, heat: -2 },
  ],
  more: [
    { title: 'The other drawer', text: "The sheets are in the bag. Under them in the cabinet is a second drawer, and in the second drawer are the board's own seal and a rubber stamp of the chairman's signature.", ways: [0], opts: [
      { label: '"Take the stamp. We can be the ration board."', hint: 'Worth more than the sheets. He will miss it on Monday.', skill: 'cunning', base: 0.54, ok: { pay: 1.6, heat: 4 }, bad: { pay: 0.9, heat: 12 }, okText: 'For eleven weeks you were the ration board of {hood}, and nobody ever complained about the queue.', badText: 'The chairman missed it by nine on Monday, and cried in front of two men from Washington.' },
      { label: '"Shut the drawer. Shut both of them."', hint: 'The sheets, and home.', ok: {}, okText: 'The clerk found the lock broken and was congratulated on how little was gone.' },
    ] },
  ],
});
