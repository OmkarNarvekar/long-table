// Move a package. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const parcel = new Run({
  key: 'package', label: 'Move a package', noun: 'the package',
  blurb: 'A seaman off a ship from Marseille is carrying something in his coat that is worth more than the ship. He keeps patting the pocket.',
  cat: 'smuggling', from: 1950, to: 2019, pace: 'quick', federal: 1950, narcotics: true,
  place: { docks: true },
  crew: [0, 2], roles: ['eyes', 'gun'], lead: { discretion: 0.6, nerve: 0.4 },
  fits: { modern: 0.08, greedy: 0.06, addict: -0.1, oldschool: -0.06 },
  pay: [5000, 40000], heat: 14, danger: 0.22, base: 0.58, respect: 3,
  beats: ['buyer_cop', 'tail', 'split'],
  ways: [
    { key: 'ship', label: 'Off a ship, from a seaman with a heavy coat', hint: 'A bar near the piers, a handshake, a coat on a hook.', skill: 'discretion',
      win: [
        { t: 'A bar near the piers, a handshake and a coat on a hook. The seaman left in the morning without it, and the coat went home with you, a good deal heavier than it came.', not: ['diplomat', 'stewardess', 'used_cars', 'courier'] },
      ] },
    { key: 'carriage', label: 'A woman with a baby carriage', hint: 'Nobody in the world searches a baby.', skill: 'cunning', odds: 0.05,
      win: [
        { t: 'Nobody searches a baby. The woman pushed the carriage down the gangway, through the gate and up the avenue, singing, and the package was home before the baby woke.', not: ['diplomat', 'stewardess', 'used_cars', 'courier'] },
      ] },
    { key: 'panels', label: 'In the door panels of a new car', hint: 'Shipped in, driven off the pier, taken apart in a garage under a bad bulb.', skill: 'cunning', pay: 1.2, roles: ['mechanic'],
      win: [
        { t: 'The cars came off the ship from overseas, were driven off the pier and taken apart in a garage with the radio on. The door panels came away one at a time like the pages of an expensive book.', not: ['diplomat', 'stewardess', 'courier'] },
      ] },
  ],
  mess: [
    { t: 'A customs dog sat down in front of the carriage and would not move, and was led away.', ways: ['carriage'] },
    { t: 'A seaman told a girl in a bar how heavy his coat was.', ways: ['ship'], not: ['diplomat', 'stewardess', 'used_cars', 'courier'] },
    { t: 'The mechanic put the doors back on the wrong cars, and a blue one went to its owner with one red door.', ways: ['panels'] },
    'Something had leaked. The whole street sneezed, and a patrolman sneezed with it.',
  ],
  fail: [
    { t: 'The seaman never came ashore. Two men in grey took him off the ship in the harbour and he was not seen again.', ways: ['ship'], not: ['diplomat', 'stewardess', 'used_cars', 'courier'] },
    { t: 'A matron at the gate had a feeling about a baby that never cried, and lifted the blanket.', ways: ['carriage'] },
    { t: 'The cars had gone to a showroom in another city, and nobody there would sell you just the doors.', ways: ['panels'] },
    "The other end had been paid for it and had sent it, and what they'd sent was flour.",
  ],
  turns: [
    { key: 'diplomat', blurb: 'A man with a diplomatic passport carries a bag nobody is permitted to open. He has a very high opinion of himself and a very small hat.', pay: 1.2, odds: -0.03, win: ['He put the bag down himself, to have both hands free for telling you who he was.'] },
    { key: 'stewardess', blurb: 'A stewardess on a flight from overseas has a doll in her bag and a boyfriend who needs a favour. She does not like the doll. It has one eye.', from: 1960, pay: 1.1, odds: 0.03, win: ["The doll went home in your pocket with its one eye looking out. The stewardess didn't ask for it back."] },
    { key: 'used_cars', blurb: 'A shipment of used cars from overseas, and something in every door. The man who sold them swears they were all owned by one old lady, who is dead.', from: 1970, pay: 1.3, heat: 3, win: ['Every door on the lot had something in it except the one marked sold.'] },
    { key: 'deckhand', blurb: 'A deckhand on a liner in the harbour carries a small parcel in his sock on every voyage. Lately he has taken to larger ones, and walks like a man with a piano.', pay: 0.9 },
    { key: 'courier', blurb: 'A courier on a night boat from the south has one suitcase he must never let out of his sight. He told a friend which cabin, and the friend told a barber.', odds: 0.04, pay: 1.2, win: ['He left the suitcase alone for eleven minutes, to see about some soup. He had told a friend that he never did.'] },
  ],
  leads: [
    { def: 'ferry', chance: 0.3, note: "The seaman says there is more where that came from, and a man on the other bank who'll pay to have it carried over the river. Carried, he said, not shipped. Like a baby." },
  ],
  more: [
    { title: 'The same tailor', text: 'The coat has changed hands and the seaman looks twenty years younger. He has a shipmate, he says, who uses the same tailor. The shipmate sails at midnight.', ways: [0], opts: [
      { label: '"Which bar?"', hint: 'The same again, from a man you have not met.', skill: 'discretion', base: 0.5, ok: { pay: 1.6, heat: 4 }, bad: { heat: 12, fx: 'seen' }, okText: 'He was in the third bar, in a heavy coat, in August, being very careful how he sat.', badText: 'He did use the same tailor. He had also brought two friends from the government.' },
      { label: '"One coat a night."', hint: 'What you have.', ok: {}, okText: 'The seaman bought himself a new one, very thin, and walks about in it in the rain.' },
    ] },
  ],
});
