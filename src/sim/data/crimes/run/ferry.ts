// Run it across the river. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const ferry = new Run({
  key: 'ferry', label: 'Run it across the river', noun: 'the crossing',
  blurb: 'A river lies between the avenue and the state line, and on a moonless night a flat boat with no lights takes nine minutes to cross it, which is eleven fewer than the bridge.',
  cat: 'smuggling', from: 1920, to: 2019,
  dark: true,
  place: { docks: true },
  boat: true,
  crew: [1, 3], roles: ['wheelman', 'eyes', 'muscle'], lead: { nerve: 0.5, cunning: 0.5 },
  fits: { orphan: 0.04, hotblooded: 0.03, offtheboat: 0.04, plain: 0.03 },
  pay: [1500, 7500], heat: 6, danger: 0.12, base: 0.64, respect: 3,
  beats: ['coastguard', 'hijackers', 'tail', 'getaway'],
  ways: [
    { key: 'flatboat', label: 'A flat boat with a muffled engine', hint: 'Nine minutes over, nine minutes back, and the river police have their coffee at midnight.', skill: 'nerve', roles: ['wheelman'],
      win: [
        { t: 'Nine minutes over and nine back on a muffled engine. The river police had their coffee at midnight, and the job was done before the cups were empty.', not: ['ice'] },
      ] },
    { key: 'tug', label: 'A deckhand on a tug who will carry a crate', hint: 'Slow and steady. The tug is in no hurry, and nobody is looking at it.', skill: 'cunning', odds: 0.05, need: 'tip', heat: -2,
      win: [
        { t: 'A deckhand on a tug took the crate across the river like a sack of potatoes. The tug was in no hurry, and nobody looked at it.', not: ['ice'] },
      ] },
    { key: 'barge', label: 'In the hold of a barge of coal', hint: 'Under the coal a layer of straw, under the straw the goods. It takes a month to arrange.', skill: 'cunning', odds: 0.03, months: 1, pay: 1.15,
      win: [
        { t: "Coal on top, straw under the coal, the goods under the straw. The barge went down the river with the tide and the goods went ashore at the far end, a month's work in an hour.", not: ['ice'] },
      ] },
  ],
  mess: [
    { t: 'A searchlight touched the water thirty yards off, and the whole boat held its breath.', not: ['ice'] },
    { t: 'A dog on the far bank barked at the engine for half an hour.', not: ['ice'] },
  ],
  fail: [
    { t: 'The man on the other bank never waved his lamp. The boat sat mid-river with her engine off until the tide took her a quarter of a mile down.', ways: ['flatboat'], not: ['ice'] },
    { t: 'The river police skipped their coffee that night and went out on the water with a bright light, hunting a flat boat.', ways: ['flatboat'], not: ['ice'] },
    { t: 'The deckhand had been put ashore that morning for drinking, and the tug went by without him.', ways: ['tug'], not: ['ice'] },
    { t: 'The barge went aground at the turn of the tide, in full view of everybody, and stayed there until the next one.', ways: ['barge'], not: ['ice'] },
    { t: 'It went over the side in the middle. It floated very well, and it went to sea.', not: ['ice'] },
  ],
  turns: [
    { key: 'fog', label: 'Run it across the river in the fog', blurb: 'A fog has closed the river for three nights. The river police gave up and went home to their wives.', odds: 0.06, note: 'The fog hides everything.' },
    { key: 'moonless', blurb: 'There is no moon on Thursday. On the far bank a man with a lamp will wave it twice, and he is paid extra to keep his coughing down.', odds: 0.03 },
    { key: 'ice', label: 'Run it across the river on the ice', blurb: 'The river has frozen over. A boy with a sled can cross faster than any boat, and the police boat cannot get out of its shed.', months: [0, 1, 2], pay: 1.2, odds: 0.03, win: ['The boy with the sled made eleven trips, and was in bed before his mother looked in. The police boat never left its shed.'], mess: ["There was one line of tracks from bank to bank, as straight as a street, and it didn't snow again for a week."], fail: ['The ice spoke, once, in the middle. Everybody lay down on it, and the goods went where they wanted.'] },
    { key: 'storm', blurb: 'A storm has the river rolling and the police ashore. A flat boat with a good engine is the one thing left on the water, and its skipper is praying out loud.', odds: -0.02, pay: 1.2 },
    { key: 'strike', blurb: 'The ferrymen are on strike. Everything that wants to cross the river is stranded on this side with a great deal of money and a bad temper.', pay: 1.3, heat: 1 },
  ],
  more: [
    { title: 'The man in the mud', text: "The boat is empty and the night is still black. On the far bank a man in a good overcoat is standing in the mud with a small case. He will pay what the whole load paid to be on the other side by morning. He doesn't say why.", ways: [0], opts: [
      { label: '"Get in. Sit low."', hint: 'Somebody is looking for him, and tomorrow they may be looking for a boat.', skill: 'nerve', base: 0.56, ok: { pay: 1.6 }, bad: { heat: 11 }, okText: "He didn't say a word the whole way over. He left the case behind. There was a clean shirt in it, and half a sandwich.", badText: 'His face was on the front page by breakfast, and by the evening edition so was a drawing of the boat.' },
      { label: '"We don\'t carry people."', hint: 'One crossing, paid for.', ok: {}, okText: 'He thanked you and walked off along the bank, north, with his trousers rolled.' },
    ] },
  ],
});
