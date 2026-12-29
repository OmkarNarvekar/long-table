// Run a card game. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const cards = new Hold({
  key: 'cards', label: 'Run a card game', noun: 'the card game',
  blurb: "The room over {place} sits empty on Thursday nights, and half the men in this neighbourhood are dying to lose their wives' money in it.",
  cat: 'hustle', from: 1920, to: 2019, pace: 'quick', oneGo: true, months: 1,
  place: { venues: ['social_club', 'bar', 'restaurant', 'nightclub'] },
  crew: [1, 2], roles: ['talker', 'muscle'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { gambler: 0.08, handsome: 0.04, collegeman: 0.04, spendthrift: 0.03 },
  pay: [500, 2600], heat: 2, danger: 0.1, base: 0.74, respect: 2,
  beats: ['stickup', 'cheat_caught'],
  ways: [
    { key: 'high', label: 'A high game for the garment men', hint: 'Big pots, big bellies, and a rake that pays for the month.', skill: 'presence', pay: 1.4, roles: ['talker'],
      win: [
        'The garment men came up the stairs at nine in their good coats, loud about their cutters, and played until the milkman. The rake alone paid for the month.',
        'Big men, big table, and pots so fat nobody could remember the first one. The room took its cut of each with a smile and a toothpick.',
      ] },
    { key: 'regular', label: 'A Thursday game that never closes', hint: 'Steady, friendly, and every week, with sandwiches.', skill: 'acumen', odds: 0.06,
      win: [
        'Same men, same night, same complaints about their wives. The game ran like a good clock, and nobody went home rich.',
        'Nobody wins much at a game like that, and nobody quits. The room took its small coin off every hand until the sun came up.',
      ] },
    { key: 'mechanic', label: 'A mechanic dealing seconds', hint: "A man with soft hands takes the big pots. If anyone notices, somebody goes home in a taxi, and it isn't you.", skill: 'cunning', pay: 1.7, odds: -0.06, roles: ['mechanic'],
      win: [
        'The man with the soft hands dealt seconds all evening. The big pot went where it was meant to go, and the table blamed the weather for feeling so tired.',
        'A deck is an honest thing in the wrong hands, and these were the right ones. The pot was a good deal bigger by midnight, and the losers shook his hand on the way out.',
      ] },
  ],
  mess: [
    'A loser stood up and told the deck what he thought of its mother. The whole room heard it, and so did the street.',
    'A neighbour on the floor below complained about the noise. He complained to the one man in the district who should never have been told.',
  ],
  fail: [
    'The room over the bar was full of policemen playing badly for low stakes. The evening ended with a knock.',
    "Nobody came. It rained, a funeral ate the men's whole night, and the cards lay on the table face down like a joke nobody got.",
  ],
  turns: [
    { key: 'doctors', blurb: 'Twelve doctors, three dentists and a judge play poker every second Wednesday above {place}. The stakes would embarrass a bookie, and the judge cheats.', pay: 1.3, odds: -0.02 },
    { key: 'railmen', blurb: 'The railwaymen are paid on the fifteenth. By the sixteenth half of them are in the room over {place} with a deck of cards and a wife at home who thinks it is the lodge.', from: 1920, to: 1970, pay: 0.85, odds: 0.04 },
    { key: 'sailors', blurb: "A ship is in with a full crew and a month's pay burning in their pockets, and the room over {place} has been told. Sailors are the best customers. They can't add.", docks: true, pay: 1.2 },
    { key: 'lodge', blurb: 'The lodge brothers meet Thursdays above {place}, in aprons, and every one of them is sure he is the best player at the table. Four of them are wrong, and it is not a small table.', odds: 0.03 },
    { key: 'furlough', blurb: "Soldiers on leave with two months' pay and one night to spend it have found the room over {place}, the only one in the district still open. They arrive singing.", from: 1941, to: 1946, pay: 1.25 },
    { key: 'society', blurb: 'A society woman on {street} has let it be known that a private game runs above {place}. Men come from the other side of the park to lose in good company, and she gets a cut of the sandwiches.', wealthMin: 3, from: 1930, pay: 1.4, odds: -0.03 },
    { key: 'firemen', blurb: "The firemen's benefit on {street} runs a casino night every spring. The real game starts after the raffle, in the back room, with the chief dealing.", pay: 1.1, odds: 0.02 },
  ],
  leads: [
    { def: 'shylock', chance: 0.5, on: 'any', note: "The men who lost at cards want to borrow to play again. They said so loud, in front of the bartender, like men who've never heard of interest." },
  ],
  more: [
    { title: 'The deed', text: "It's five in the morning and the game ought to be over. A man who makes ladies' hats has lost everything he brought. He takes a paper from his inside pocket and lays it on the cloth. It is the deed to his shop.", opts: [
      { label: '"Deal."', hint: 'A hat shop, if the cards hold. He plays well when he is frightened.', skill: 'cunning', base: 0.55, ok: { pay: 1.6, heat: 1 }, bad: { pay: 0.5 }, okText: 'Two pair did it. He shook hands with everybody. He is still in the shop, and on the first of the month he pays you the rent.', badText: 'He had been losing on purpose since midnight. He took back the deed, his own money, and the money of the four men before him.' },
      { label: '"Go home. Tell her you broke even."', hint: "The night's money, and a hatter who will remember it.", ok: { fx: 'mercy' }, okText: 'He stood in the doorway holding the deed until somebody found him his hat.' },
    ] },
  ],
});
