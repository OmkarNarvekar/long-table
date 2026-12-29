// The shops that make something every morning and throw away what isn't sold. A sheet is explained in kit.ts.
import { Kitchen, way as w } from './kit';

export const bakery = new Kitchen({
  key: 'bakery', label: 'A bakery', hosts: ['bakery', 'storefront'], is: ['food', 'daily', 'shelf'], starter: true,
  names: ['{last}\'s Bakery', 'The Corner Oven', '{last} and Daughter, Bread'],
  homes: 220, spend: 4.6, goods: 0.46, rent: 32, hands: 2,
  stuff: 'flour', hand: 'baker', role: 'baker', best: [4, 12], feeds: ['cafe', 'grocer'],
  ways: [
    w('early', 'Open at four', 'For people who start before it\'s light. They buy the same thing every day, and they never stop to talk.', { draw: 0.05, cost: 0.02 }),
    w('cakes', 'Cakes in the window', 'Weddings, name days, and children with their noses on the glass.', { spend: 0.16, cost: 0.06, draw: -0.03 }),
    w('basket', 'A boy with a basket', 'Bread to the door, up four flights. You\'ll know who isn\'t well before the doctor does.', { draw: 0.09, cost: 0.05 })]
});

export const cafe = new Kitchen({
  key: 'cafe', label: 'A café', hosts: ['restaurant', 'bar', 'social_club'], is: ['food', 'daily', 'shelf', 'sits'], starter: true,
  names: ['Café {last}', 'The Blue Cup', 'The Three Tables'],
  homes: 190, spend: 6.4, goods: 0.38, rent: 44, hands: 3,
  stuff: 'coffee and meat', hand: 'cook', role: 'shopkeeper', best: [6, 7, 12],
  ways: [
    w('lunch', 'A plate, a roll and a coffee', 'One price, chalked on the door. Forty people in forty minutes.', { draw: 0.07, spend: -0.06 }),
    w('evening', 'Tablecloths after six', 'They stay for three hours, and some of them propose.', { spend: 0.22, cost: 0.08, draw: -0.05 }),
    w('sit', 'Let them sit', 'Old men, one coffee each, all day. It looks like a bad idea, and the place is never empty.', { draw: 0.08, spend: -0.08, good: 0.05 })]
});

export const coffee = new Kitchen({
  key: 'coffee', label: 'A coffee bar', from: 1988, hosts: ['restaurant', 'storefront'], is: ['food', 'daily', 'shelf', 'sits'],
  names: ['{last} Coffee', 'The Second Cup', 'Slow'],
  homes: 230, spend: 5.6, goods: 0.3, rent: 62, hands: 3,
  stuff: 'beans', hand: 'barista', role: 'clerk', best: [1, 11, 12],
  ways: [
    w('fast', 'For people with a train', 'You know the order by the coat.', { draw: 0.1, spend: -0.05 }),
    w('beans', 'Roast it yourself', 'There\'s a machine at the back that smells like a house you used to live in.', { good: 0.14, cost: 0.05, spend: 0.06 }),
    w('sit', 'Let them work here', 'One cup, one plug, six hours.', { draw: 0.06, spend: -0.08 })]
});

export const candy = new Kitchen({
  key: 'candy', label: 'A candy store', hosts: ['candy_store'], is: ['food', 'shelf', 'sits'],
  names: ['{last}\'s Candy', 'The Penny Jar', 'Sweet {last}'],
  homes: 260, spend: 2.4, goods: 0.4, rent: 26, hands: 1,
  stuff: 'sugar', hand: 'candy maker', role: 'shopkeeper', best: [2, 10, 12],
  ways: [
    w('penny', 'A penny a handful', 'The whole of the third grade, at ten past three. They count out loud.', { draw: 0.1, spend: -0.08 }),
    w('fountain', 'Seltzer and syrup', 'Eleven flavours, and a boy who can draw a glass with his eyes shut.', { spend: 0.16, cost: 0.05 }),
    w('boxes', 'Boxes with a ribbon', 'For men who forgot something, and for the men who remember.', { spend: 0.2, draw: -0.05, cost: 0.03 })]
});

export const bar = new Kitchen({
  key: 'bar', label: 'A bar', from: 1933, hosts: ['bar', 'nightclub', 'social_club'], is: ['food', 'shelf', 'sits', 'licence'],
  names: ['{last}\'s', 'The Second Shift', 'The Long Stool'],
  homes: 210, spend: 6.6, goods: 0.4, rent: 48, hands: 3,
  stuff: 'beer and whisky', hand: 'barman', role: 'shopkeeper', best: [3, 7, 12],
  ways: [
    w('shift', 'Open for the night shift', 'They come in at seven in the morning and order a beer and two eggs. Nobody looks at the clock.', { draw: 0.09, cost: 0.04 }),
    w('kitchen', 'A proper kitchen', 'A chop, a potato, and a napkin made of cloth. Their wives have started coming.', { spend: 0.18, cost: 0.07 }),
    w('quiet', 'No music, no credit', 'There\'s a sign for each. It\'s the only bar in the ward where you can finish a sentence.', { good: 0.1, draw: -0.02 })]
});
