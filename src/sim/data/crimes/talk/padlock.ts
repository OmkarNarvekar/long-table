// Get the padlock lifted. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const padlock = new Talk({
  key: 'padlock', label: 'Get the padlock lifted', noun: 'the padlock',
  blurb: 'A federal padlock has gone on the door of {place} for a year, by order of a judge who has never been inside it and drinks like a fish. The owner would give a great deal to have it off by Saturday.',
  cat: 'fix', from: 1920, to: 1933, victim: 'shop',
  place: { venues: ['bar', 'restaurant', 'nightclub'] },
  crew: [0, 1], roles: ['fixer', 'inside'], lead: { presence: 0.5, acumen: 0.5 },
  fits: { connected: 0.06, crooked: 0.05, collegeman: 0.04 },
  pay: [800, 6000], heat: 4, danger: 0.03, base: 0.62, respect: 3,
  beats: ['crooked_clerk', 'inspector', 'honest_man', 'beat_cop'],
  ways: [
    { key: 'clerk', label: "The judge's clerk, who loses paper", hint: 'An order that cannot be found is an order that was never made.', skill: 'cunning', cost: 300, roles: ['inside'],
      win: [
        "The judge's clerk lost the order the way clerks lose things, quietly and on purpose. The padlock came off on Friday with an apology and a screwdriver.",
      ] },
    { key: 'letter', label: 'A letter from the alderman', hint: 'Four lines on very good paper. The precinct reads it faster than the court does.', skill: 'presence', odds: 0.04, need: 'debt',
      win: [
        "The alderman's letter was short and on very good paper. The precinct read it twice, and the padlock was off by evening.",
      ] },
    { key: 'next', label: 'Open next door under a new name', hint: 'Cheaper, and the agents come back in a month. The owner gets to keep his licence.', skill: 'cunning', odds: 0.02, pay: 0.7, heat: 3,
      win: [
        'A new name over the door next door and a fresh set of papers. The agents came back in a month and found a respectable business and a very polite owner.',
      ] },
  ],
  mess: [
    { t: 'The padlock came off, but a federal man stood across the street three days behind a newspaper, and the owner could not sleep.', ways: ['clerk', 'letter'] },
    'The owner thanked everyone in the district at the top of his voice. That was a mistake.',
    { t: 'The new place had the old bartender, the old piano and the old customers, and an agent has recognised the piano.', ways: ['next'] },
  ],
  fail: [
    { t: 'The judge had been warned to expect an approach, so he did not sit that week, and the order stood.', ways: ['clerk', 'letter'] },
    { t: 'The padlock stayed. A second went on the back door, and the notice on the front was in a very good typeface.', ways: ['clerk', 'letter'] },
    { t: "The agents padlocked next door as well. They'd brought two, in case.", ways: ['next'] },
    'The judge died on the Thursday, nobody else could find the file, and the padlock stayed where it was.',
  ],
  turns: [
    { key: 'christmas', label: 'Get the padlock off before Christmas', blurb: 'Federal agents hung a padlock on {place} the week before the holidays. The owner has twenty staff, a hundred Christmas bookings and a note at the bank due on the first, and he has stopped sleeping.', months: [10, 11], pay: 1.3 },
    { key: 'wedding', blurb: 'There is a wedding breakfast booked at {place} for Saturday. Two hundred guests, a priest, a cake the size of a Buick, and a federal padlock on the front door.', odds: 0.03, note: 'The whole parish will be at the door on Saturday.' },
    { key: 'mistake', blurb: 'The agents who padlocked {place} had the wrong address, or so the owner swears. He has the lease to prove it, if somebody would only read it. Nobody wants to be the one.', odds: 0.05, pay: 0.8, heat: -2 },
    { key: 'landlord', blurb: 'The landlord of {place} wants his tenant out before the lease runs. He has told the agents everything he knows, and a good deal he made up on the way over.', odds: -0.03, pay: 1.1 },
    { key: 'election', blurb: 'The judge who ordered the padlock on {place} stands for office in November, and a judge who stands for office is a man you can talk to. He has started going to funerals he was not asked to.', months: [8, 9, 10], odds: 0.04 },
  ],
  more: [
    { title: 'The widows on the kerb', text: 'The padlock is off and {owner} has kissed you on both cheeks. The same judge has hung four more of them along {street}, and the men who own those bars have been sitting on the kerb together like widows.', ways: [0, 1], opts: [
      { label: '"Tell them the price. Each."', hint: 'Five padlocks, one judge.', skill: 'acumen', base: 0.55, ok: { pay: 1.7, heat: 4 }, bad: { pay: 0.9, heat: 9 }, okText: "The judge's clerk said he had never known so much paper go missing in one week. He was wearing a new hat when he said it.", badText: 'The judge sobered up for long enough to count to five.' },
      { label: '"One. I\'m a friend. I\'m no locksmith."', hint: 'The one you were asked for.', ok: {}, okText: "There was a party behind the new lock that night. You could hear it in the judge's chambers." },
    ] },
  ],
});
