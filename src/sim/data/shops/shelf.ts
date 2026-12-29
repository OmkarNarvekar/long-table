// The shops that sell what somebody else made. A sheet is explained in kit.ts.
import { Shelf, way as w } from './kit';

export const grocer = new Shelf({
  key: 'grocer', label: 'A grocery', hosts: ['storefront', 'candy_store'], is: ['food', 'daily', 'shelf'], starter: true,
  names: ['{last}\'s', '{last} Provisions', 'The Good Scale'],
  homes: 170, spend: 9.5, goods: 0.62, rent: 36, hands: 2,
  stuff: 'wholesale food', hand: 'counterman', role: 'shopkeeper', best: [12],
  ways: [
    w('slate', 'A slate behind the counter', 'People pay on Fridays, and some of them pay on other Fridays.', { draw: 0.12, cost: 0.05 }),
    w('cash', 'Cash only', 'There\'s a sign. It costs you the ones who most need a shop.', { draw: -0.06, cost: -0.03 }),
    w('home', 'Things from home', 'Cheese, oil, and a sausage that makes old men go quiet.', { spend: 0.14, draw: -0.02 })]
});

export const pharmacy = new Shelf({
  key: 'pharmacy', label: 'A pharmacy', hosts: ['storefront', 'candy_store'], is: ['daily', 'shelf'],
  names: ['{last}, Chemist', 'The Green Cross'],
  homes: 200, spend: 4.4, goods: 0.5, rent: 38, hands: 2,
  stuff: 'medicines', hand: 'dispenser', role: 'clerk', best: [1, 2, 11],
  ways: [
    w('night', 'A bell for the night', 'It rings, and you go down. People remember who came down.', { draw: 0.08, good: 0.08, cost: 0.05 }),
    w('soda', 'A soda fountain', 'Six stools. Half the marriages on the street began on them.', { spend: 0.14, cost: 0.05 }),
    w('plain', 'Only what works', 'You take the tonics off the shelf. There was money in the tonics.', { good: 0.16, spend: -0.08 })]
});

export const radio = new Shelf({
  key: 'radio', label: 'A radio shop', from: 1926, to: 1990, hosts: ['storefront'], is: ['shelf'],
  names: ['{last} Radio', 'The Loudspeaker'],
  homes: 120, spend: 7.4, goods: 0.58, rent: 38, hands: 2,
  stuff: 'sets', hand: 'repairman', role: 'clerk', best: [11, 12],
  ways: [
    w('weekly', 'So much a week', 'They take it home today. You\'ll be on their list until spring.', { draw: 0.12, cost: 0.07 }),
    w('mend', 'A bench at the back', 'You can hear what\'s wrong with most of them from the door.', { good: 0.1, spend: -0.05 }),
    w('window', 'One playing in the window', 'On fight nights there are two hundred people on the pavement.', { draw: 0.08 })]
});

export const records = new Shelf({
  key: 'records', label: 'A record shop', from: 1950, to: 2008, hosts: ['storefront'], is: ['shelf', 'sits'],
  names: ['{last} Records', 'The Third Track', 'B Sides'],
  homes: 110, spend: 7.1, goods: 0.52, rent: 42, hands: 2,
  stuff: 'records', hand: 'buyer', role: 'clerk', best: [6, 11, 12],
  ways: [
    w('booth', 'Listening booths', 'They hear it three times and buy the one next to it.', { draw: 0.1, cost: 0.03 }),
    w('local', 'The ones made round here', 'Three hundred copies each, and you know everybody on the sleeve.', { good: 0.1, draw: 0.02 }),
    w('chart', 'Whatever\'s on the radio', 'By the box, by the door.', { spend: 0.1, good: -0.03 })]
});

export const video = new Shelf({
  key: 'video', label: 'A video shop', from: 1981, to: 2009, hosts: ['storefront'], is: [],
  names: ['{last} Video', 'The Late Return'],
  homes: 200, spend: 4.4, goods: 0.35, rent: 44, hands: 2,
  stuff: 'tapes', hand: 'clerk', role: 'clerk', best: [1, 7, 12],
  ways: [
    w('new', 'Thirty of the new one', 'They\'re all gone by six on Friday.', { draw: 0.1, cost: 0.05 }),
    w('wall', 'A wall of the others', 'There\'s a boy who has seen every one, and will tell you.', { good: 0.12 }),
    w('kind', 'No late fees', 'They bring them back late, with a cake.', { draw: 0.07, spend: -0.06 })]
});
