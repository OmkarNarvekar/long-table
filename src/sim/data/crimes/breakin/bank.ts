// Rob a bank. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const bank = new BreakIn({
  key: 'bank', label: 'Rob a bank', noun: 'the bank job', head: 'Bank robbed in {hood}',
  blurb: "The savings bank on {street} looks like a funeral parlour and holds twice what you'd guess in the vault on Mondays.",
  cat: 'heist', from: 1920, to: 2019, federal: 1934,
  place: { wealthMin: 3 },
  building: 'office',
  crew: [2, 4], roles: ['gun', 'wheelman', 'mechanic'], lead: { nerve: 0.5, cunning: 0.5 },
  fits: { veteran: 0.1, raisedinside: 0.08, patient: 0.06, sharp: 0.06, didtime: 0.05 },
  pay: [6000, 35000], heat: 24, danger: 0.35, base: 0.42, respect: 8,
  beats: ['alarm', 'guards', 'hero', 'getaway', 'split'],
  ways: [
    { key: 'noon', label: 'At noon, with masks', hint: 'Ninety seconds inside. Everything depends on some clerk deciding he is not a hero.', skill: 'nerve', roles: ['gun'],
      win: [
        'Ninety seconds by the clock over the door, and nobody got brave. The tellers lay down on the marble the way they were told, one of them apologising to the floor, and a boy outside kept the engine running.',
        "The manager's hands shook so badly on the vault handle that you took the key and did it yourself. After that there was only the walk to the car, which is the part nobody practises.",
      ] },
    { key: 'wall', label: 'Through the wall over a long weekend', hint: 'A rented shop next door, three days of digging, a safe to open. Nobody to point at you.', skill: 'cunning', odds: 0.06, heat: -8, roles: ['mechanic'], months: 2,
      win: [
        'Three nights the rented shop next door sat dark and smelling of damp plaster. By Monday morning the vault floor was a hole and the safe had been opened like a tin of sardines.',
        "The wall gave way on the third night with a noise like a man clearing his throat, and the deposit boxes stood open before the watchman's clock came round again.",
      ] },
    { key: 'manager', label: 'The manager opens it, because you have his wife', hint: 'It works nearly every time. And the street will have a word for the man who does it.', skill: 'nerve', odds: 0.14, menace: 8, honour: -12, trait: 'cruel',
      win: [
        'The manager opened the vault at seven, with his wife at home in a chair and a man he did not know telling her about the weather. He was a good manager. He did exactly what he was asked.',
        'The manager had been told what would happen to his family and what would not. He opened the vault with his hat on and went on standing there for some minutes after, asking nobody if he could sit down.',
      ] },
  ],
  mess: [
    'It was done, but a teller pressed something under her counter, and a bell nobody expected rang the length of {street}.',
    'The money was in the bags and the bags were in the car, and then a cashier decided to be a hero. He is very brave. He is also in the hospital, on a ward with a nun.',
  ],
  fail: [
    'A teller who should have been home with a cold was at her window. She saw a face she was not meant to see and kept screaming until the police came, and then a while after.',
    "The alarm had been cut. A second alarm had been put in on the Friday, and nobody thought to ask whether there was one. Madonn', the sound it made.",
  ],
  turns: [
    { key: 'branch', label: 'Rob the little branch', blurb: 'The little branch on {street} has a manager who opens at nine on the dot, alone, with a key on a chain. He goes in by the side door and says good morning to the cat.', odds: 0.05, pay: 0.7, heat: -4 },
    { key: 'timer', blurb: 'The vault at the bank on {street} is on a time lock that opens at nine. For ninety seconds either side of it the great door is just a door, and the vault man is always late with his coffee.', odds: 0.02, pay: 1.1 },
    { key: 'payday', label: 'Rob the bank on payday', blurb: 'The bank on {street} cashes every pay envelope in the district on Friday. By Thursday night the money is in, in canvas bags, in a room with a lock you could open with a hairpin.', pay: 1.2, heat: 2 },
    { key: 'christmas_club', blurb: "The Christmas club at the bank on {street} pays out in November. Four thousand families' dimes and quarters sit in the vault for a fortnight, and every one of them is saved for a goose.", months: [9, 10], pay: 1.35, heat: 3, from: 1920, to: 1975 },
    { key: 'drive_in', label: 'Rob the new branch', blurb: 'The new branch on {street} has a drive-up window and a back office door that sticks. The manager is proud of a camera he calls state of the art. Nobody has ever plugged it in.', from: 1955, odds: 0.03, pay: 0.9, approach: { key: 'window', label: 'Through the drive-up window, in a very ordinary car', hint: 'A woman in a hat with a note. The teller was trained for a man.', skill: 'presence', odds: 0.02, trait: 'handsome' }, win: ['The teller had been trained for a man. The woman in the hat who slid the note under the glass was not one, and the drawer was out on the ledge before the girl had finished reading.'] },
  ],
  leads: [
    { def: 'bonds', chance: 0.3, note: "A clerk at the bank had one drink too many and mentioned that a messenger walks bearer bonds between two brokers every day at noon. Never once been bothered, he says. He says it like it's a record." },
  ],
});
