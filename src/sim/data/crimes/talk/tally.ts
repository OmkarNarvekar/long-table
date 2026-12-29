// Make the pier's count come out short. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const tally = new Talk({
  key: 'tally', label: "Make the pier's count come out short", noun: 'the count',
  blurb: 'The tally clerk at {place} chalks every crate off the boats, and he has stood on the same cold pier nineteen years without a raise. A man like that can be taught to count short.',
  cat: 'theft', from: 1920, to: 1985, goods: true,
  place: { docks: true, venues: ['pier'] },
  cargo: 'machine parts',
  crew: [1, 3], roles: ['inside', 'books', 'muscle'], lead: { cunning: 0.6, acumen: 0.4 },
  fits: { offtheboat: 0.04, connected: 0.05, greedy: 0.04, plain: 0.03 },
  pay: [900, 4800], heat: 4, danger: 0.06, base: 0.7, respect: 3,
  beats: ['watchman', 'inspector_early', 'union_agent', 'fence_low'],
  ways: [
    { key: 'chalk', label: 'The clerk counts short, and a truck takes the difference', hint: 'Forty crates that were never on the boat, on paper. All he wants is a quiet weekend and his name kept out of it.', skill: 'cunning', odds: 0.05, need: 'tip',
      win: [
        'The clerk counted forty crates short with a face like a saint, a truck at the end of the pier took the difference, and he went home to a quiet weekend.',
        'Chalk on a crate says what the clerk wants it to say. The clerk wanted forty fewer than the boat had put down, and he was a man of his word.',
      ] },
    { key: 'swap', label: 'Change the labels on the dock', hint: 'Sixty crates of machine parts go to a warehouse in another port. Somebody does the stencils.', skill: 'acumen', roles: ['books'],
      win: [
        'The stencils were done in the night, and sixty crates marked for one port were on their way to another by dawn, and the paperwork agreed with them.',
        { t: 'Somebody changed the labels in the dark. The machine parts went to a warehouse in the other port, and the whisky went where the machine parts were meant to go.', not: ['fruit', 'bonded', 'machines'] },
      ] },
    { key: 'net', label: 'A crane man who drops a net at the right moment', hint: 'A net of crates splits on the quay, and every man on the pier turns up helpful, with his own truck.', skill: 'nerve', heat: 3, roles: ['muscle'],
      win: [
        "The crane man dropped the net exactly where he'd been told, and it split over the quay. Everybody was very helpful, and a good many crates were carried off by helpful men.",
        'A net of crates burst on the quay like a wedding cake. The quay became a free-for-all of men who happened to be passing, and the tally was never quite the same.',
      ] },
  ],
  mess: [
    { t: 'A union man counted the empty slings that evening and found one of them had been used twice.', ways: ['chalk', 'net'] },
    "The ship's mate noticed that the tally and the hold didn't agree, and he is a man who writes letters.",
    "A crate came down on a man's foot, and he told the hospital what had been in the crate.",
  ],
  fail: [
    'The tally clerk was replaced that morning by a man who counted everything and then counted it again out of habit.',
    'The boat was in, and the boat was empty, or near enough. The cargo had been put off at the port before and nobody had corrected the manifest.',
  ],
  turns: [
    { key: 'fruit', blurb: 'There is a fruit boat in at {place}. The tally clerk has four hours to count eleven thousand crates, which is two hours short of what it takes, and the bananas are already turning.', pay: 1.1 },
    { key: 'go_slow', blurb: 'The dockers are on a go-slow at {place} and the clerk is counting alone. Whatever he is told is what he counts, and he has been told a great many things since lunch.', odds: 0.05, note: 'The clerk is counting alone.' },
    { key: 'new_clerk', blurb: 'The tally clerk at {place} is new, thin and eager to please. He has been seen having a drink with a man from the shipping company, and the man was not being kind.', odds: 0.03, heat: 1 },
    { key: 'bonded', label: 'Make the bonded count come out short', blurb: "A bonded cargo of Scotch for the medicinal trade is coming off the boat at {place} under a government seal. The clerk's sheet is the only thing anyone will look at, and half the doctors in town are waiting on it.", from: 1920, to: 1933, pay: 1.5, heat: 3 },
    { key: 'machines', label: 'Make the machine count come out short', blurb: 'The surplus machine tools come in by the hundred at {place}, crated and numbered. The clerk who numbers them has a wife who wants a house with a porch, and has said so at dinner, loudly.', from: 1946, pay: 1.2 },
  ],
  more: [
    { title: 'The barge that sank', text: "The count came out short and nobody blinked. The clerk has got a taste for it. He says there's a barge of coffee on the other side of the pier that he has written down as sunk.", ways: [0], opts: [
      { label: '"Sunk where?"', hint: 'A barge is a large thing to explain.', skill: 'cunning', base: 0.48, ok: { pay: 1.8, heat: 4 }, bad: { pay: 0.8, heat: 10 }, okText: 'It sank for eleven days, at a wharf across the river, and came up empty. All of {hood} smelled of coffee.', badText: 'The insurance company sent a diver. He was down there an hour, and he came up smiling.' },
      { label: '"You\'ve chalked enough for one night."', hint: 'The crates, and home.', ok: {}, okText: 'The clerk was sorry. He had a whole speech ready about the tide.' },
    ] },
  ],
});
