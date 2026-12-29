// Run whisky in from Rum Row. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const rumrun = new Run({
  key: 'rumrun', label: 'Run whisky in from Rum Row', noun: 'the whisky run',
  blurb: 'A schooner from the islands rides at anchor past the three-mile limit with a thousand cases of Scotch, and the cook is selling the extra lemons.',
  cat: 'smuggling', from: 1920, to: 1933,
  dark: true,
  place: { docks: true },
  boat: true, cargo: 'Scotch',
  crew: [2, 4], roles: ['wheelman', 'gun'], lead: { nerve: 0.6, cunning: 0.4 },
  fits: { veteran: 0.06, offtheboat: 0.04, hotblooded: 0.04 },
  pay: [1500, 8000], heat: 6, danger: 0.2, base: 0.62, respect: 3,
  beats: ['coastguard', 'hijackers', 'wrong_cargo'],
  ways: [
    { key: 'boat', label: 'Out past the limit in a fast boat', hint: 'Twin engines, no lights, and the Coast Guard somewhere out there with a searchlight and a grudge.', skill: 'nerve', roles: ['wheelman'],
      win: [
        'Out past the limit in a fast boat, no lights, twin engines, the Coast Guard somewhere in the dark. A thousand cases came ashore in the small hours under a lovely sky.',
        "The schooner was where she said she'd be, riding at anchor like a public house. The cases came down her side in the dark, and the boat ran home low in the water while the Coast Guard's searchlight swept the wrong horizon.",
      ] },
    { key: 'customs', label: 'Off a freighter at the pier, the customs man paid', hint: '$300 and the cases are machine parts. The inspector never saw a machine in his life.', skill: 'cunning', cost: 300, odds: 0.08,
      win: [
        'Eighty dollars to the man at the pier and the cases were machine parts for as long as it took to say so. The whisky went through the gate on a truck marked agricultural implements.',
        'The customs man looked at the manifest, then at the sky, then at his shoes. The cases went down the gangway one at a time marked as something else.',
      ] },
  ],
  mess: [
    { t: 'The Coast Guard cutter swept its searchlight across the bay for a quarter of an hour, and the boat ran home with her engines howling.', ways: ['boat'] },
    { t: 'A case fell off the pier with a clink that was nothing like the sound of machine parts.', ways: ['customs'] },
    'Somebody on the night shift had opened a case to make sure of it. By two in the morning he was sure of it, and singing.',
  ],
  fail: [
    { t: 'The schooner was not there. The sea was empty from the lighthouse to the horizon, and the boat ran about all night in the fog hunting a thousand cases of Scotch and the people who owned them.', ways: ['boat'] },
    { t: 'The Coast Guard cutter was waiting at the limit with all her lights out, and a polite young officer with a megaphone.', ways: ['boat'] },
    { t: 'The customs man had been moved to another pier, and the new one wanted to see the machine.', ways: ['customs'] },
    'The cases were all there, and every one of them was full of sand.',
  ],
  turns: [
    { key: 'winter', blurb: 'A schooner has sat offshore a week in ice and fog. The captain wants to be rid of his cargo before his crew is rid of him, and the cook has started praying out loud.', months: [11, 0, 1], pay: 1.2, odds: -0.03 },
    { key: 'ketch', blurb: 'A fast ketch out of the islands can do the run in one night. Her skipper has never been caught, and will tell you so before you ask, and again after.', odds: 0.04 },
    { key: 'second_boat', blurb: "Another outfit's boat is due the same night, and the coastguard has one cutter in the sound. It will be a very polite race, up to the point where it is not.", pay: 1.15, heat: 2, odds: -0.02 },
    { key: 'dories', blurb: 'A fleet of dories brings a hundred cases each in at dusk, off a trawler that is fishing, as far as anyone can see. It has not caught a fish since March.', odds: 0.03, pay: 0.9 },
  ],
  leads: [
    { def: 'hearse', chance: 0.4, note: 'The skipper says the cases are piling up in a shed by the pier. The undertaker on {street} has a hearse, a good name and no questions. Nobody stops a hearse.' },
  ],
  more: [
    { title: 'He would rather go home empty', text: "The cases are in and your boat is low in the water. The captain leans over the schooner's rail. He has two hundred more, he says, and a wife in Nassau, and he would rather go home empty than sober.", ways: [0], opts: [
      { label: '"Put them on the deck."', hint: 'You will be slow, and wetter than you would like.', role: 'wheelman', skill: 'nerve', base: 0.5, ok: { pay: 1.6, heat: 2 }, bad: { pay: 0.6, heat: 5 }, okText: 'You came in with the sea over your ankles and a man sitting on each end of it.', badText: "Half of it went over the side at the bar, with a cutter's light going back and forth behind you. They were drinking salt Scotch on that beach for a month." },
      { label: '"Kiss her for me."', hint: 'What you came for, and a dry pair of shoes.', ok: {}, okText: 'He left with two hundred cases, and the word is that he got home with ninety.' },
    ] },
  ],
});
