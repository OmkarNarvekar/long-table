// The shops that sell a pair of hands. A sheet is explained in kit.ts.
import { Bench, way as w } from './kit';

export const tailor = new Bench({
  key: 'tailor', label: 'A tailor\'s', to: 1985, hosts: ['storefront'], is: ['shelf'], starter: true,
  names: ['{last}, Tailor', '{last} and Son', 'The Straight Seam'],
  homes: 130, spend: 6.2, goods: 0.34, rent: 30, hands: 2,
  stuff: 'cloth', hand: 'cutter', role: 'seamstress', best: [4, 9, 12],
  ways: [
    w('mend', 'Mending and turning', 'Collars, cuffs, and trousers that belonged to an older brother.', { draw: 0.09, spend: -0.1 }),
    w('measure', 'Made to measure', 'Eleven measurements, and a tactful silence about three of them.', { spend: 0.28, draw: -0.08, cost: 0.06 }),
    w('uniform', 'Uniforms', 'Conductors, nurses and doormen. It\'s dull, and it\'s every month.', { draw: 0.03, spend: 0.04 })]
});

export const barber = new Bench({
  key: 'barber', label: 'A barber\'s', hosts: ['storefront', 'social_club'], is: ['sits'], starter: true,
  names: ['{last}\'s Chair', 'Two Chairs', 'The Hot Towel'],
  homes: 240, spend: 2.1, goods: 0.12, rent: 24, hands: 2,
  stuff: 'soap and steel', hand: 'barber', role: 'shopkeeper', best: [4, 12],
  ways: [
    w('quick', 'In and out', 'Nine minutes a head, and no opinions.', { draw: 0.08, spend: -0.05 }),
    w('talk', 'A place to talk', 'There are four chairs for waiting, and most of the men in them have had their hair cut already.', { draw: 0.05, good: 0.08 }),
    w('towel', 'Hot towels and a shave', 'They come out looking like photographs of themselves.', { spend: 0.2, cost: 0.05 })]
});

export const garage = new Bench({
  key: 'garage', label: 'A garage', hosts: ['garage', 'yard'], is: ['shelf'],
  names: ['{last} Motors', 'The Honest Spanner', '{last}\'s Garage'],
  homes: 120, spend: 8.4, goods: 0.42, rent: 40, hands: 2,
  stuff: 'parts', hand: 'mechanic', role: 'mechanic', best: [5, 6, 11],
  ways: [
    w('mend', 'Mend it properly', 'You show them the old part, and where it broke.', { draw: 0.04, good: 0.1, cost: 0.03 }),
    w('petrol', 'A pump out front', 'Pennies, a hundred times a day.', { draw: 0.1, spend: -0.1 }),
    w('sell', 'One for sale by the gate', 'With a card in the window that tells the truth about the clutch.', { spend: 0.2, draw: -0.04 })]
});

export const undertaker = new Bench({
  key: 'undertaker', label: 'An undertaker\'s', hosts: ['storefront'], is: [],
  names: ['{last} and Sons', 'The Quiet House'],
  homes: 90, spend: 8.2, goods: 0.33, rent: 42, hands: 2,
  stuff: 'timber', hand: 'driver', role: 'undertaker', best: [1, 2, 12],
  ways: [
    w('plain', 'The same for everybody', 'One box, one car, and one price on a card.', { draw: 0.1, good: 0.08, spend: -0.12 }),
    w('band', 'With a band', 'Six horses, or whatever there is instead of horses.', { spend: 0.24, draw: -0.05 }),
    w('wait', 'Pay when you can', 'They always do. It can take nine years.', { draw: 0.12, cost: 0.07 })]
});

export const laundromat = new Bench({
  key: 'laundromat', label: 'A laundromat', from: 1948, hosts: ['laundromat'], is: ['sits'],
  names: ['The Snowdrop', '{last}\'s Wash', 'Eleven Machines'],
  homes: 230, spend: 2.9, goods: 0.2, rent: 40, hands: 1,
  stuff: 'soap and power', hand: 'attendant', role: 'clerk', best: [1, 2, 11],
  ways: [
    w('late', 'Open until midnight', 'It\'s the only light on the street after ten, and people come and sit in it.', { draw: 0.1, cost: 0.04 }),
    w('fold', 'We fold it for you', 'She folds a fitted sheet in nine seconds. People come to watch.', { spend: 0.2, cost: 0.06 }),
    w('alone', 'Leave them to it', 'There\'s a sign with eleven rules on it.', { cost: -0.04, good: -0.04 })]
});
