// Fix a race. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const race = new Lean({
  key: 'race', label: 'Fix a race', noun: 'the race',
  blurb: 'The fifth at the Gardens on Saturday has seven horses and four jockeys who need money for their mothers, or so they say.',
  cat: 'fix', from: 1920, to: 2019, pace: 'week',
  place: { hoods: ['Ozone Gardens', 'Corona Flats', 'Linden Crossing', 'Forest Rise', 'Rushmeadow'] },
  crew: [0, 2], roles: ['fixer', 'inside'], lead: { cunning: 0.7, acumen: 0.3 },
  fits: { gambler: 0.12, sharp: 0.04 },
  pay: [1500, 12000], heat: 4, danger: 0.03, base: 0.55, respect: 3,
  beats: ['fighter_balks', 'press'],
  ways: [
    { key: 'jockeys', label: 'Buy the jockeys', hint: '$800 between them. They hold their horses back and look sorry about it.', skill: 'acumen', cost: 800, odds: 0.04,
      win: [
        'The jockeys took their hundred and eighty and held their horses. The favourite ran like a sack of flour, the grandstand groaned, and you smiled at the rail.',
      ] },
    { key: 'sponge', label: "A sponge up the favourite's nose", hint: 'A stable boy who drinks and will do anything for a pint.', skill: 'cunning', roles: ['inside'],
      win: [
        'The stable boy who drinks put the sponge where he was told. The favourite sneezed, stumbled and limped home third, and the stewards found nothing.',
      ] },
    { key: 'ringer', label: "Run a ringer under another horse's name", hint: "A fast horse with a slow horse's papers. Huge, if nobody looks in its mouth.", skill: 'cunning', pay: 1.5, odds: -0.08,
      win: [
        "A fast horse with a slow horse's papers took the field by six lengths. Nobody looked at its teeth till it was too late to matter.",
      ] },
  ],
  mess: [
    'The favourite came second, which the stewards had views about, and the jockey was called in.',
    'A man in the grandstand lost his temper and shouted that the race was fixed. It was.',
  ],
  fail: [
    { t: 'The favourite won by a length. The jockeys studied their boots, and the money spent on them went down the track with the dust.', ways: ['jockeys'] },
    'The stewards had their eye on the race that day: a hundred men with notebooks and nothing else to do.',
    { t: 'The sponge went up the wrong horse. The favourite had a clear head and the whole track to himself.', ways: ['sponge'] },
    { t: 'The ringer ran exactly like the horse whose papers it had.', ways: ['ringer'] },
  ],
  turns: [
    { key: 'claiming', blurb: 'A claiming race on a muddy Tuesday has six horses nobody wants and a seventh that somebody does. The stewards have gone to lunch. Corned beef, the usual.', odds: 0.04, pay: 0.8 },
    { key: 'steeple', blurb: "The steeplechase on Saturday has a rider who hasn't been paid in a month, and a horse better than it looks. The rider looks worse than both.", pay: 1.1 },
    { key: 'derby', blurb: 'The big race is the biggest day of the year at the Gardens. The stewards are never so sharp as on a day when everybody is watching, and they wear their good hats.', months: [4, 5], pay: 1.4, odds: -0.05, heat: 2 },
    { key: 'trotters', blurb: "The trotters at the Gardens on Thursday nights have a driver who drinks and a favourite that needs a long evening. The driver's flask has a horse on it.", from: 1920, to: 1965, odds: 0.03 },
    { key: 'off_track', label: 'Fix a race for the off-track shops', blurb: 'The off-track betting shop on {street} takes a bet on any horse in the country. The clerks are paid to know which of them can run, and which of them had oats.', from: 1971, pay: 1.2 },
  ],
  leads: [
    { def: 'book', chance: 0.35, note: "The whole bar heard about the fifth race, and now everybody wants a dollar down on the next one. The regular bookie has gone to his sister's. Funny, that." },
  ],
  more: [
    { title: 'The sixth', text: 'The fifth race went the way it was told to. The jockey on the grey says the boys in the sixth would do the same favour for the same money, and the windows are still open.', ways: [0], opts: [
      { label: '"Same again."', hint: 'Two in one afternoon, in front of the same stewards.', skill: 'cunning', base: 0.5, ok: { pay: 1.7, heat: 4 }, bad: { pay: 0.5, heat: 9 }, okText: 'Six horses were held back so hard that the seventh, who was eleven years old, went past them looking surprised.', badText: 'A steward with a pair of field glasses had been wondering about the fifth. He did not have to wonder about the sixth.' },
      { label: '"Once is luck. Twice, they hold an inquiry."', hint: 'The fifth, and the car park.', ok: {}, okText: 'The grey got a carrot from each of you on the way to the car.' },
    ] },
  ],
});
