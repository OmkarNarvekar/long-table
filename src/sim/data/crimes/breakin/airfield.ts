// The night freight at Harrow Field. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const airfield = new BreakIn({
  key: 'airfield', label: 'The night freight at Harrow Field', noun: 'the night freight', head: 'Cargo theft at Harrow Field',
  blurb: 'The cargo vault at the airfield holds whatever the night flights bring: furs, watches, sometimes cash in a crate, all waiting on the morning trucks.',
  cat: 'heist', from: 1948, to: 2019, federal: 1948, goods: true,
  dark: true,
  place: { hoods: ['Airfield', 'Steinway Corners', 'Long Reach City', 'Corona Flats'] },
  crew: [2, 4], roles: ['inside', 'wheelman', 'books'], lead: { cunning: 0.7, presence: 0.3 },
  fits: { sharp: 0.08, patient: 0.06, connected: 0.08, excop: 0.04 },
  pay: [8000, 90000], heat: 18, danger: 0.15, base: 0.46, respect: 10,
  beats: ['alarm', 'split', 'fence_low', 'heat_after'],
  ways: [
    { key: 'clerk', label: 'A cargo clerk who owes a shylock', hint: 'He tells you which night and leaves the vault key where you can copy it. He cries a little first.', skill: 'cunning', odds: 0.12, need: 'tip',
      win: [
        'The cargo clerk owed money to a man who is not patient. He left the vault key on its hook and went to the canteen to be seen, and was seen, and ordered pie.',
        'The clerk copied the key in his lunch hour. The vault opened like it had been waiting for you, and the clerk was still in the canteen telling a long story about his sister.',
      ] },
    { key: 'uniforms', label: 'In coveralls, with a forklift and a clipboard', hint: 'Nobody in the world stops a man with a clipboard.', skill: 'presence', roles: ['talker'],
      win: [
        'Nobody stops a man with a clipboard. The coveralls were the right blue, the forklift had the right number, and the night manager waved on the way out.',
        "A forklift, a clipboard and a confident walk. The manifest said what it needed to say, and the guard at the gate signed for the night's work without reading it.",
      ] },
  ],
  mess: [
    { t: 'A watchman looked at the clipboard twice, and he will remember the boots were wrong. He mentioned the boots to three people already.', ways: ['uniforms'] },
    'The flight came in early, and for ten minutes the whole apron was lit up like a stage and you were the only act.',
    { t: 'The clerk was so frightened that he had a second piece of pie, and told the girl at the counter why.', ways: ['clerk'] },
  ],
  fail: [
    "The night supervisor had been told the vault was due an inspection. He stood at the door with his arms folded like he'd been waiting all his life for you.",
    'The freight that was meant to be in the vault had gone out on the earlier flight, and what remained was a great many boxes of ball bearings. Try selling a ball bearing.',
  ],
  turns: [
    { key: 'night_freight', blurb: 'The night freight from overseas lands at one in the morning, and the whole load stands on the tarmac for twenty minutes before anybody signs for it. The ground crew uses the time to smoke.', pay: 1.1 },
    { key: 'customs', blurb: "The bonded shed at the field holds goods that haven't cleared customs. The customs man has a daughter in a hospital with a French name and a bill to match.", odds: 0.04, heat: -2 },
    { key: 'mail_van', blurb: 'The registered mail van leaves the field for the main post office at four, and the driver has been known to stop for a coffee and a sticky bun, with the van unlocked.', pay: 0.9, heat: 3 },
    { key: 'diamond', label: 'Meet the diamond flight', blurb: 'A flight from the cutters overseas lands on Tuesdays with a courier and a pouch. The customs inspector has never once opened the pouch, and has a new Buick.', from: 1955, pay: 1.35, odds: -0.03, heat: 3 },
  ],
});
