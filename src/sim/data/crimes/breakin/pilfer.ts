// Short a cargo on the piers. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const pilfer = new BreakIn({
  key: 'pilfer', label: 'Short a cargo on the piers', noun: 'the short cargo',
  blurb: 'A freighter is unloading at the foot of {street}: whisky, radios, Swiss watches. Every ship arrives lighter than it left, and nobody has ever once found out why.',
  cat: 'theft', from: 1920, to: 1975, pace: 'week', oneGo: true,
  place: { docks: true },
  crew: [1, 3], roles: ['inside', 'muscle'], lead: { cunning: 0.6, presence: 0.4 },
  fits: { offtheboat: 0.08, robust: 0.04, oldschool: 0.03 },
  pay: [700, 3500], heat: 3, danger: 0.05, base: 0.72, respect: 2,
  beats: ['wrong_cargo', 'watchman'],
  ways: [
    { key: 'checker', label: 'Pay the checker to miscount', hint: '$150 and the tally sheet says whatever you like.', skill: 'acumen', odds: 0.06, cost: 150,
      win: [
        "The checker's sheet said eleven hundred cases, the dock said eleven hundred, and the truck at the end of the pier had a hundred and forty more than either.",
        "Fifty dollars bought a pencil that couldn't count. The ship sailed on to her next port a little lighter and none the wiser.",
      ] },
    { key: 'sling', label: 'Drop a sling load and call it breakage', hint: 'The insurance pays for the broken crates. The crates were fine, and the sling operator has a cousin.', skill: 'nerve',
      win: [
        "The sling dropped at the wrong moment for the cargo and the right one for you, and the insurance men wrote 'breakage' against a hundred crates that weren't broken.",
        'It looked like an accident. The crates burst on the quay, everybody ran to help, and an hour later the quay was swept clean of a good deal that had never been on it.',
      ] },
  ],
  mess: [
    'A dockside man saw the crates go into the wrong truck, and he has an opinion about everything.',
    'The foreman counted twice and was angry twice, and will be angry a third time on Friday.',
  ],
  fail: [
    'The ship carried machine parts and a very large number of onions, and neither is worth the risk.',
    'The company had a man on the pier that night who counted everything himself. The count came out right, and that was the end of it.',
  ],
  turns: [
    { key: 'coffee', blurb: 'A coffee ship has been tied up three days at the foot of {street} waiting for a berth. Every night the hatch crew goes down with a sack, and the whole pier smells like breakfast.', pay: 0.9, odds: 0.04 },
    { key: 'strike', blurb: "The pier is dead for the strike, and the ship's cargo is guarded by two men who have just been told they won't be paid. They are not eager.", odds: 0.06, wt: 0.8 },
    { key: 'banana', blurb: 'A boat from the islands is unloading bananas and something else at the foot of {street}. The something else is not on the manifest and has been seen to move.', from: 1920, to: 1970, pay: 1.15 },
    { key: 'perfume', blurb: 'A French boat with perfume and champagne is in at the foot of {street} before Christmas. The men who sling the cargo have a cousin for every case and a wife for every bottle of scent.', months: [9, 10, 11], pay: 1.25, heat: 1 },
    { key: 'containers', blurb: 'The new container ships stack cargo to the sky. The crane man on {street} can drop a box wherever he likes and call it an accident, and he has a boat to pay for.', from: 1966, pay: 1.2 },
  ],
  leads: [
    { def: 'tally', chance: 0.35, note: 'The checker who counted short says a bigger boat is in Friday. The tally clerk, he adds, is a man who can be taught to count differently.' },
  ],
  more: [
    { title: 'Four trunks', text: "The checker has stopped counting and is looking at the river. One more sling has come down by itself: four trunks with a brass plate on each, somebody's whole house, and nobody standing anywhere near them.", opts: [
      { label: '"Put them on the end."', hint: "A rich man's trunks. Rich men write letters.", skill: 'discretion', base: 0.5, ok: { pay: 1.5, heat: 3 }, bad: { pay: 0.9, heat: 10 }, okText: 'Silver, table linen, and a stuffed pike in a glass case. The pike hangs in the social club and has been given a name.', badText: 'They belonged to a consul. By Thursday the pier was full of men in good hats, asking the checker how high he could count.' },
      { label: '"That\'s somebody\'s furniture. Leave it."', hint: 'What came off the ship, and home.', ok: {}, okText: 'You stood a longshoreman beside them until the owner came. The owner tipped him a quarter.' },
    ] },
  ],
});
