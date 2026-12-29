// Clean out a fur loft. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const loft = new BreakIn({
  key: 'loft', label: 'Clean out a fur loft', noun: 'the fur loft', head: 'Fur loft emptied',
  blurb: 'The furrier on the fourth floor of a loft on {street} has the winter stock in, minks and Persian lamb, and half the wives in the borough are waiting on it.',
  cat: 'heist', from: 1920, to: 1995, goods: true,
  dark: true, shut: true,
  place: { venues: ['warehouse'], wealthMin: 2, wealthMax: 4 },
  building: 'shop',
  crew: [2, 3], roles: ['mechanic', 'wheelman'], lead: { cunning: 0.7, discretion: 0.3 },
  fits: { patient: 0.08, sharp: 0.06, didtime: 0.06, plain: 0.04 },
  pay: [2000, 9000], heat: 6, danger: 0.08, base: 0.58, respect: 4,
  beats: ['alarm', 'watchman', 'fence_low', 'seen'],
  ways: [
    { key: 'roof', label: 'Over the roof and in through the skylight', hint: 'Rope, gloves, and a roof that is colder than you were told.', skill: 'nerve',
      win: [
        'The rope held, the skylight gave, and an hour later forty pelts were going down the fire escape in the dark, and nothing was left in the loft but the cold.',
        'A cold night for the roof and a warm one for the furs. The street below was silent while the minks came down the rope one by one, like the most expensive laundry in the city.',
      ] },
    { key: 'watchman', label: 'The night watchman takes an envelope and a nap', hint: '$200, and he sleeps through it like a baby.', skill: 'cunning', odds: 0.1, cost: 200,
      win: [
        'The watchman took his envelope and his nap, and in the morning he woke up and found somebody had been very quiet in the loft.',
        "The watchman had a thermos and a good chair, and once the street was empty he started to snore, as he'd been paid to, and rather well.",
      ] },
    { key: 'alarm', label: 'Cut the alarm wire first', hint: 'Only if you have a man who knows the box.', skill: 'cunning', roles: ['mechanic'], odds: 0.05, heat: -2, from: 1935,
      win: [
        'The alarm wire was cut at the box on the stair, and the loft was a room full of minks and no noise. The men worked in their gloves like clerks at a bank.',
        'Somebody knew the box and somebody knew the wire, and the bell on the fourth floor sat silent for forty minutes, which was thirty-nine more than anyone needed.',
      ] },
  ],
  mess: [
    'The truck at the kerb was seen by a boy with a paper route, and he has a very good memory for a boy, and a mother who talks.',
    'A pelt fell off the load on the way down. The police found it by the second morning and wanted to know whose it was. Nobody was in a hurry to say.',
  ],
  fail: [
    'A tenant on the third floor who had never once worked late was working late. He heard the whole thing, and he was a man who loved a telephone.',
    { t: 'The loft was empty, or near it. The stock had gone to the cold store on Monday, and the one man who knew that was in the hospital having his gall bladder out.', not: ['cold'] },
    'There was a new lock on the door, as big as a hymn book. The whole night went on finding out how good it was.',
  ],
  turns: [
    { key: 'season', blurb: "The fall furs just came in at a loft on {street}. Every dealer in the district comes to feel them on Monday, and they talk about mink like it's their mother.", months: [8, 9], pay: 1.2 },
    { key: 'dyer', label: "Empty the fur dyer's loft", blurb: "A fur dyer on {street} has two hundred pelts hanging to dry in a loft with a window nobody ever locks. The place smells like a wet dog's funeral.", odds: 0.05, pay: 0.85 },
    { key: 'picket', blurb: 'The garment loft on {street} is on strike. The owner locked the coats in a back room away from the pickets, who go home at six for their suppers like everyone else.', from: 1920, to: 1960, heat: 2, odds: 0.03 },
    { key: 'cold', label: 'Empty the cold vault', blurb: 'The summer furs sit in a cold vault on {street} until fall, on tickets. The vault man drinks, and the tickets are in a cigar box.', months: [4, 5, 6, 7], odds: 0.05 },
    { key: 'sample', blurb: 'The sample room of a furrier on {street} holds the whole spring line on racks for the buyers coming Monday. It has a window onto a fire escape, and the fire escape has a loose bolt.', pay: 1.1 },
    { key: 'inventory', blurb: 'A furrier on {street} is shut for the annual inventory. For a week the coats hang in the loft with nobody watching them but a boy with a pencil and a bad cold.', odds: 0.04 },
    { key: 'liquidation', label: 'Clean out a loft before the sale', blurb: 'A furrier on {street} is going out of business. The creditors want to see what is in the loft before the owner sells it, and the owner wants to see it first.', pay: 0.9, heat: -1 },
  ],
  leads: [
    { def: 'truck', chance: 0.35, note: "A driver for the fur trade heard about the loft and mentions, friendly, that his own load goes out Tuesday with a kid for a guard. The kid is the owner's nephew and cannot stay awake past nine." },
  ],
});
