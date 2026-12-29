// Put the machines in. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const jukebox = new Lean({
  key: 'jukebox', label: 'Put the machines in', noun: 'the machines',
  blurb: 'A jukebox, a cigarette machine and a pinball table earn more at {place} than the kitchen does, and whoever owns the machines gets half. The owner of the place never thought to be the one.',
  cat: 'hustle', from: 1946, to: 1990, victim: 'shop',
  place: { venues: ['bar', 'restaurant', 'candy_store', 'nightclub'] },
  crew: [1, 2], roles: ['muscle', 'talker'], lead: { presence: 0.5, nerve: 0.5 },
  fits: { robust: 0.04, oldschool: 0.05, connected: 0.04, honest: -0.03 },
  pay: [400, 2600], heat: 3, danger: 0.08, base: 0.7, respect: 2,
  beats: ['owner_back', 'rival_men', 'partner_skims', 'brawl'],
  ways: [
    { key: 'free', label: 'Put the machine in for nothing, and take half', hint: 'The owner gets music and a cut. He should be glad, and mostly is.', skill: 'presence',
      win: [
        'The machine went in for nothing, the owner got music and a cut, and he should have been glad. Mostly he was.',
      ] },
    { key: 'rival', label: "Take out the other man's machines", hint: 'Some water in the works, a bent coin in the slot. More if he is slow to take the hint.', skill: 'nerve', odds: 0.03, heat: 3, menace: 2, roles: ['muscle'],
      win: [
        "A spoonful of water in the other man's machines, and by Saturday every bar on the avenue had a dead jukebox and a proprietor who wanted to talk.",
      ] },
    { key: 'route', label: 'Buy the whole route from a tired old man', hint: 'A hundred bars and a very old ledger. It takes a month and a good lawyer.', skill: 'acumen', odds: 0.02, pay: 1.3, months: 1,
      win: [
        'It took a month and a good lawyer. The old man signed with a shaking hand over a huge ledger, and a hundred bars in the district now played your records.',
      ] },
  ],
  mess: [
    'The old owner of the machines showed up at the bar next night with a very large friend, and did not buy a drink.',
    'A machine ate a coin, a customer broke the glass, and a policeman was called to settle a quarrel about a song.',
  ],
  fail: [
    { t: 'The bar had bought its own machine the week before, a modern one with chrome, and was proud of it.', ways: ['free', 'rival'] },
    { t: 'The man who owned the old route had heard you were coming. He was waiting on the pavement with four friends.', ways: ['rival'] },
    { t: "The owner's mother heard one record, and had the machine put out on the pavement.", ways: ['free'] },
    { t: "The old man's sons had sold it out from under him the week before, to somebody who doesn't sell.", ways: ['route'] },
    'The owner had signed with somebody else on the Tuesday, and that somebody was sitting at the bar with a stack of dimes.',
  ],
  turns: [
    { key: 'old_country', blurb: 'The old men at {place} want records from the old country, and the machine in the corner has played nothing but the Hit Parade since the war. One of them has threatened to bring his own accordion.', pay: 0.9 },
    { key: 'new_place', blurb: '{place} has a wet floor, a long counter and no music at all. The man who runs it would be glad of a machine and has no idea what it costs, which is the best way to sell him one.', odds: 0.03 },
    { key: 'sailors', blurb: 'A sailor on shore leave drops a dime in a machine every four minutes, and {place} has no machine to drop it in. They sing instead, badly, and break things.', docks: true, pay: 1.25 },
    { key: 'pinball', label: 'Put the pinball in', blurb: 'The new pinball table with flippers has everybody at {place} bumping it with their hips. The owner has been asked by the police whether it is gambling, and said it was a game of skill, and then lost.', from: 1947, to: 1960, heat: 2, pay: 1.2 },
    { key: 'rock', label: 'Put the machines in for the kids', blurb: "The kids on {street} have found a place with a counter, a booth and nothing to play, and the new records sell faster than the shop can get them. The owner's mother says it is noise, and tips her hat to it.", from: 1955, pay: 1.15 },
  ],
  more: [
    { title: 'The storeroom', text: 'The machine is in and the place is jumping. {owner} has had an idea since: a card game in the storeroom on Thursdays, with the music up. The house would hold the light, if you would hold the money.', ways: [0, 1], opts: [
      { label: '"Thursday. I\'ll bring the cards."', hint: 'A second living out of the same address.', skill: 'acumen', base: 0.56, ok: { pay: 1.5, heat: 2 }, bad: { pay: 0.9, heat: 7 }, okText: 'The storeroom seats nine if you move the tomatoes.', badText: 'The light was held very well. It was also held for the precinct, who wanted to see how much was on the table.' },
      { label: '"The machine\'s enough. Go and cook."', hint: 'Half of what goes in the slot.', ok: {}, okText: '{owner} went back to the sauce and sang along with the machine, half a line behind.' },
    ] },
  ],
});
