// Sell black-market gasoline coupons. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const gas = new Talk({
  key: 'gas', label: 'Sell black-market gasoline coupons', noun: 'the coupons',
  blurb: 'Every man with a car wants more than his A sticker allows, and {place} will sell anything for cash and a good story.',
  cat: 'paper', from: 1942, to: 1946, pace: 'week',
  place: { venues: ['garage'] },
  cargo: 'gasoline coupons',
  crew: [1, 2], roles: ['books', 'talker'], lead: { acumen: 0.8, presence: 0.2 },
  fits: { greedy: 0.06, sharp: 0.04 },
  pay: [2000, 9000], heat: 4, danger: 0.02, base: 0.68, respect: 2,
  beats: ['buyer_cop', 'fence_low'],
  ways: [
    { key: 'stations', label: 'Through the filling stations', hint: 'Station owners sell them at the pump.', skill: 'acumen',
      win: [
        'The station owners sold the coupons at the pump for double, with a wink. A line of cars went round the block in the rain with their windows down.',
        "Every man with a car wanted more than his A sticker allowed. The stations sold him what he wanted for cash and wrote down what they hadn't.",
      ] },
    { key: 'print', label: 'Print our own', hint: 'Twice the money, and Washington takes it personally.', skill: 'cunning', pay: 1.4, heat: 5,
      win: [
        'The coupons came off the press in the night at twice the money. The federal government took it personally, and the printer shook a hand and said he had never seen such good paper.',
        'A good press, a good printer and a stolen design. By morning there were a million gallons of fuel on paper, and a fine week.',
      ] },
  ],
  mess: [
    'A woman in the line said her coupon had been refused at the very next station, and her husband was an inspector.',
    { t: 'A boy at a gas station told a bar how many coupons the owner kept in the safe.', ways: ['stations'] },
    { t: 'The ink came off. You could tell who had bought from you by looking at their steering wheels.', ways: ['print'] },
  ],
  fail: [
    'The Office of Price Administration had a man at every pump that week in a plain coat.',
    { t: 'The printer was caught with a plate, a roll of paper and a confession that ran to three pages.', ways: ['print'] },
    'The board changed the colour of the coupon on the Monday and gave nobody any warning, which was the whole idea.',
  ],
  turns: [
    { key: 'sticker', blurb: 'A clerk at the ration board will turn A stickers into B stickers for ten dollars a book, and keeps both kinds in a drawer under his lunch.', odds: 0.04 },
    { key: 'fleet', blurb: "A trucking firm holds a B sticker for each of forty trucks and burns a tenth of what they allow. The owner's own Buick has never run dry, which tells you the rest.", pay: 1.2 },
    { key: 'black_pump', blurb: "There is a pump behind {place} that serves any car at any hour, cash only, from a tank that is on no ledger. The man who works it wears a priest's collar on Sundays.", pay: 0.85, heat: -2 },
  ],
  more: [
    { title: 'Sixty taxis', text: "The coupons are sold. The man who runs the cabs on {street} has sixty of them, and a letter from the government. He will take whatever you can bring him by Sunday, and he won't stop to count.", opts: [
      { label: '"Sunday it is."', hint: 'Sixty tanks. He has had one letter already.', skill: 'cunning', base: 0.54, ok: { pay: 1.6, heat: 4 }, bad: { pay: 0.9, heat: 10 }, okText: 'Sixty cabs drove past the ration board on Monday morning, one after another, with their windows down.', badText: 'He did count. He counted for the government, which had written him a second letter.' },
      { label: '"Let him walk, like a patriot."', hint: 'What you have sold, and home.', ok: {}, okText: 'He has bought a horse. The drivers take turns with it.' },
    ] },
  ],
});
