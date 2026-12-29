// Print the tax stamps. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const taxstamp = new Run({
  key: 'taxstamp', label: 'Print the tax stamps', noun: 'the stamps',
  blurb: 'A pack of cigarettes carries a stamp that says the state has been paid, and a printer on {street} has the plates for one that no clerk in the state capital can tell from the real thing.',
  cat: 'paper', from: 1934, to: 2019, federal: 1934, goods: true,
  place: {},
  cargo: 'cigarettes',
  crew: [1, 2], roles: ['mechanic', 'books', 'inside'], lead: { cunning: 0.5, acumen: 0.5 },
  fits: { sharp: 0.05, patient: 0.04, collegeman: 0.04, crooked: 0.04 },
  pay: [3000, 20000], heat: 5, danger: 0.03, base: 0.62, respect: 3,
  beats: ['buyer_cop', 'agents', 'inspector', 'fence_low'],
  ways: [
    { key: 'plates', label: 'A printer with the plates and a quiet back room', hint: 'The stamps are very good. The profit is in the volume, and so is the danger.', skill: 'cunning', roles: ['mechanic'],
      win: [
        'The printer with the plates and the quiet back room made stamps nobody in the state capital could tell from the real thing. The profit was in the volume, and so was the danger.',
      ] },
    { key: 'reuse', label: 'Buy real stamps for a tenth and use each one ten times', hint: 'A warehouse, a hot iron and a clerk who sells his discards.', skill: 'acumen', odds: 0.03, need: 'tip',
      win: [
        'Real stamps for a tenth, a hot iron and a clerk who sold his discards. Every stamp was good for ten packs, and a warehouse in the north end was papered with them.',
      ] },
    { key: 'bar', label: 'Sell the stamped goods straight to the bars', hint: 'Every barman is delighted with the price. Every one of them knows.', skill: 'presence', odds: 0.01, heat: -2, pay: 0.9,
      win: [
        'The barmen loved the price and every one of them knew. The stamped goods went straight over the bar, and the state never saw a nickel.',
      ] },
  ],
  mess: [
    'A tax inspector bought a pack at a bar and held the stamp to the light a long time.',
    { t: 'A printer in the next shop heard the press at night and said so.', ways: ['plates'] },
    'The stamps came off in the damp. By the end of a wet week there was a drift of them on the floor of every bar in {hood}.',
  ],
  fail: [
    'The state changed the colour of its stamp on the first of the month, and a great many old stamps sat in a drawer.',
    { t: "The clerk who sold his discards had been seen, and by that afternoon he was at the state attorney's office.", ways: ['reuse'] },
    'The gum was wrong. They stuck to the printer, the driver and each other, and to nothing else.',
  ],
  turns: [
    { key: 'wholesaler', blurb: 'A wholesaler on {street} wants stamps by the thousand and has no wish to know where they came from. He wants a receipt, though.', pay: 1.1 },
    { key: 'liquor', label: 'Print the spirits stamps', blurb: 'The stamp on a bottle of spirits is worth more than the bottle. The printer has a plate for those as well, and a wife who thinks he does greeting cards.', pay: 1.3, heat: 2 },
    { key: 'clerk', blurb: 'A clerk at the state office sells his discarded stamps. He likes horses, hates his supervisor, and has a cough that costs money.', odds: 0.04 },
    { key: 'vending', label: 'Print the stamps for the vending trade', blurb: 'The vending machines in the bars of {hood} take stamped packs in, and the distributor hardly looks. He mostly looks at the coin box.', from: 1950, pay: 0.9, odds: 0.03 },
    { key: 'border', blurb: 'The tax on cigarettes is three times higher this side of the river than the other. A printer on {street} knows exactly what a stamp is worth, down to the cent.', from: 1950, pay: 1.25 },
  ],
});
