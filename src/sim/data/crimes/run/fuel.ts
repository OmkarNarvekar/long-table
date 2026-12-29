// A fuel tax daisy chain. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const fuel = new Run({
  key: 'fuel', label: 'A fuel tax daisy chain', noun: 'the daisy chain',
  blurb: 'Gasoline passes through six companies on paper in one afternoon, and the one that owes the tax exists for a week, long enough to get a phone number.',
  cat: 'paper', from: 1980, to: 2005, rank: 'soldier', federal: 1980,
  place: { venues: ['garage', 'yard', 'storefront'] },
  crew: [1, 2], roles: ['books', 'fixer'], lead: { acumen: 1 },
  fits: { collegeman: 0.16, modern: 0.06, sharp: 0.05 },
  pay: [15000, 100000], heat: 7, danger: 0.01, base: 0.56, respect: 6,
  beats: ['heat_after', 'split'],
  ways: [
    { key: 'chain', label: 'A chain of companies that last a week each', hint: 'Lawyers, notaries, and a dead man as president. He signs better than he did alive.', skill: 'acumen', roles: ['books'],
      win: [
        "The gasoline passed through six companies on paper in one afternoon. The one that owed the tax was a dead man's name and a post office box that closed the same week.",
        'Lawyers, notaries and a dead man as president. The chain was six links long, and the last link vanished the day the tax was due.',
      ] },
    { key: 'stations', label: 'Through the stations on the turnpike', hint: "Station owners who like a discount and don't ask where it came from.", skill: 'presence',
      win: [
        'The station owners liked a discount and asked no questions. The gasoline went through the pumps on the turnpike with a low price on it and a fat margin underneath.',
        'A long row of stations and a man with a clipboard. Every owner on the road took a delivery at a discount and wrote down the tax he had never paid.',
      ] },
  ],
  mess: [
    { t: 'A state auditor noticed that one of the companies had never had a telephone.', ways: ['chain'] },
    'A truck driver who was paid next to nothing talked to a woman in a bar, and she had a brother in the state tax office.',
    "An accountant with nothing to do at Christmas added up one page, and then he couldn't stop.",
  ],
  fail: [
    { t: 'The tax people were quicker than anyone counted on, and the first company in the chain became a name on a warrant.', ways: ['chain'] },
    { t: 'The stations bought the gasoline, then bought it somewhere cheaper, and a tank farm full of it sat in the rain.', ways: ['stations'] },
    'The refinery wanted paying in advance this time, in full, by a cheque from somebody who existed.',
  ],
  turns: [
    { key: 'dealer', blurb: 'A distributor on {street} has paid no tax on forty million gallons. The books are three companies deep and the third is a dentist.', pay: 1.2 },
    { key: 'winter', blurb: 'Heating oil in January. The whole city is cold, every tank in it is empty, and nobody is asking whose oil it is as long as it comes before the pipes freeze.', months: [11, 0, 1], pay: 1.3, odds: 0.03 },
    { key: 'trucks', blurb: "The tank trucks at {place} carry two kinds of paper. One is shown to men in uniform. The other is in the driver's shoe.", odds: 0.04, heat: -2 },
    { key: 'jet', label: 'Run a jet fuel daisy chain', blurb: 'A jet fuel supplier at the airport paid no tax on three hundred thousand gallons. He has a very good lawyer and a short memory, and he drives a brand new Lincoln.', pay: 1.3, heat: 2 },
  ],
});
