// What an honest shop buys, and what can go wrong with it a long way off. A row in SHOCKS is something that happens to one market: a frost,
// a strike, a war. The price moves, and somebody usually hears about it first. Whether he's worth listening to is up to him.
import type { Goods } from '../../../data/shops/kit';

export const MARKET: Record<Goods, { label: string; one: string; from: string }> = {
  flour: { label: 'Flour and sugar', one: 'flour', from: 'the mill' }, meat: { label: 'Meat and greens', one: 'meat', from: 'the market' }, coffee: { label: 'Coffee', one: 'coffee', from: 'the coffee pier' }, drink: { label: 'Beer and whisky', one: 'whisky', from: 'the bonded store' },
  cloth: { label: 'Cloth', one: 'cloth', from: 'the lofts' }, fuel: { label: 'Coal, oil and light', one: 'coal and oil', from: 'the coal yard' }, parts: { label: 'Steel and parts', one: 'parts', from: 'the works' }, timber: { label: 'Timber', one: 'timber', from: 'the sawmill' },
  medicine: { label: 'Soap and medicine', one: 'medicine', from: 'the chemical works' }, electric: { label: 'Sets, wire and discs', one: 'stock', from: 'the factory' },
};
export const GOODS_KEYS = Object.keys(MARKET) as Goods[];

export interface Shock {
  key: string; on: Goods[]; years?: [number, number];
  /** It was in the history books: the month that it begins, whatever anybody says. */
  fixed?: [number, number];
  /** What the price goes to, and for how many months. */
  to: number; months: [number, number];
  /** What somebody tells him beforehand, with how he knows. What's said when it comes, and when it doesn't. */
  told: string; comes: string; never: string;
}
export const SHOCKS: Shock[] = [
  { key: 'mill', on: ['flour'], to: 1.8, months: [3, 5], told: 'The men at the mill have voted. It isn\'t in the paper, because the paper belongs to a man who owns part of the mill.', comes: 'The mill has walked out. There\'s a man at the gate with a drum.', never: 'The mill settled at four in the morning. They got a clock and an extra towel.' },
  { key: 'rain', on: ['flour'], to: 1.45, months: [4, 7], told: 'It rained on the wheat for the whole of August, and somebody\'s cousin has been standing in it.', comes: 'The wheat was wet, and flour has gone up with every train.', never: 'The wheat was fine. The cousin had been standing in somebody else\'s.' },
  { key: 'harvest', on: ['flour', 'meat'], to: 0.7, months: [4, 6], told: 'There\'s so much of it out west that they\'re burning it to keep warm.', comes: 'There\'s more than anybody knows what to do with, and it costs next to nothing.', never: 'There was a great deal of it, and then there was a great deal of rain.' },
  { key: 'yards', on: ['meat'], to: 1.7, months: [2, 4], told: 'There\'s a sickness in the cattle yards. They\'ve put lime down, and nobody\'s to say so.', comes: 'They\'ve shut the cattle yards. There\'s nothing on the hooks.', never: 'It was one cow. She\'s better.' },
  { key: 'frost', on: ['coffee'], to: 1.9, months: [5, 9], told: 'There was snow on the coffee, he says. In Brazil. He had it from a ship\'s cook who was crying.', comes: 'The frost got the coffee. It goes up every time somebody opens a newspaper.', never: 'The snow was on some other hill. There isn\'t any coffee on that one.' },
  { key: 'brazil', on: ['coffee'], fixed: [1975, 8], to: 2.6, months: [16, 20], told: 'It went below freezing in Paraná for one night, and that was all of it. He\'s seen a photograph. It was black.', comes: 'The frost took the whole of the Brazilian crop. There\'s a sign on every counter in the city, saying sorry.', never: '' },
  { key: 'pier', on: ['coffee', 'cloth', 'timber', 'electric', 'drink'], to: 1.6, months: [2, 4], told: 'They\'re going to shut the piers. He has carried a hook for twenty years, and nobody\'s told him to bring it on Monday.', comes: 'Nothing is coming off the piers. You can see the ships from the end of the street, sitting there.', never: 'They all went back to work on the Monday, and nobody would say why they\'d stopped talking about it.' },
  { key: 'glut', on: ['coffee', 'cloth', 'electric', 'parts', 'timber', 'medicine'], to: 0.68, months: [3, 5], told: 'Somebody very large is about to go under, and they\'ll be selling what\'s in the warehouse by weight.', comes: 'They went under, and the warehouse is being sold off by the yard.', never: 'His brother-in-law bailed him out. He looked terrible, and paid everybody.' },
  { key: 'tariff', on: ['cloth', 'coffee', 'drink', 'electric'], fixed: [1930, 6], to: 1.45, months: [8, 12], told: 'There\'s a bill in Washington that puts a tax on everything with a foreign name on it.', comes: 'The new tariff is on. It costs more to bring it in than it does to make it.', never: '' },
  { key: 'lofts', on: ['cloth'], years: [1920, 1975], to: 1.6, months: [2, 4], told: 'The cutters are walking out after the holiday. He knows because his sister is painting the signs.', comes: 'The lofts are dark. Nine thousand people are on the pavement, very well dressed.', never: 'They made it up. His sister has got forty signs, and wants to know if you need any.' },
  { key: 'pit', on: ['fuel'], years: [1920, 1960], to: 1.8, months: [2, 5], told: 'The miners are coming out. He had a letter from his brother, and it had coal dust on it, and a list of what to buy.', comes: 'The pits are out, and people are burning fences.', never: 'The miners stayed down. The brother\'s been seen in Atlantic City.' },
  { key: 'embargo', on: ['fuel'], fixed: [1973, 11], to: 2.3, months: [6, 9], told: 'There\'s a war a long way off, and somebody on a tanker has been told to turn round.', comes: 'There\'s no oil. People are sitting in queues for petrol with their engines off, pushing.', never: '' },
  { key: 'shah', on: ['fuel'], fixed: [1979, 5], to: 1.9, months: [8, 12], told: 'The oil is going to stop again. He says you can tell from which people have bought a boat.', comes: 'The queues are back at the pumps. It goes by whether your number plate is odd.', never: '' },
  { key: 'warfood', on: ['meat', 'coffee', 'flour'], fixed: [1942, 6], to: 1.4, months: [30, 38], told: 'They\'re printing books of little stamps. He\'s seen the paper go in.', comes: 'It\'s rationed. There are stamps for it, and points, and a woman with a rubber thumb who counts them.', never: '' },
  { key: 'warmetal', on: ['parts', 'electric', 'fuel'], fixed: [1942, 2], to: 1.6, months: [34, 40], told: 'Everything with metal in it is going to the shipyards. They\'ve been round to look at the railings.', comes: 'It has all gone to the war. You get what\'s left, and there\'s a form.', never: '' },
  { key: 'steel', on: ['parts'], to: 1.6, months: [3, 5], told: 'The steel men have been told to bring their tools home.', comes: 'The furnaces are out, and there isn\'t a bolt to be had.', never: 'They were told to bring their tools home, and then they were told to bring them back.' },
  { key: 'fire', on: ['timber', 'electric', 'cloth', 'medicine'], to: 1.5, months: [2, 4], told: 'He sleeps next door to the works, and he can smell something at night. Nobody will listen to him.', comes: 'There\'s been a fire at the works. You could see it from the bridge.', never: 'It was his own chimney.' },
  { key: 'sickness', on: ['medicine'], to: 1.7, months: [2, 4], told: 'There\'s something going round on the boats, and the doctors are buying before they\'re saying.', comes: 'Half the city is in bed, and the other half is in your queue. There\'s hardly any left to sell them.', never: 'It was seasickness.' },
  { key: 'licence', on: ['drink'], years: [1934, 2019], to: 1.4, months: [6, 9], told: 'They\'re putting another tax on it. A man downtown has been buying it by the lorry.', comes: 'There\'s a new tax on every bottle, and a new stamp to say that it\'s been paid.', never: 'They taxed cards instead.' },
];

// ---------------------------------------------------------------- who he buys from

export interface SupplierDef { key: string; label: string; line: string; price: number; good?: number; /** How often he lets you down, in a month. */ fails?: number; /** How much of a rise he keeps off you. */ keeps?: number }
/** Whoever sends it is somebody, and they aren't all the same. */
export const SUPPLIER: Record<string, SupplierDef> = {
  plain: { key: 'plain', label: 'Comes when he says', line: 'The ordinary price, on a Tuesday, whatever the weather.', price: 1 },
  cheap: { key: 'cheap', label: 'Cheap, and usually there', line: 'Eight per cent less than anybody. About one month in seven he doesn\'t turn up.', price: 0.92, fails: 0.14 },
  grand: { key: 'grand', label: 'Sends to the Regent', line: 'Seven per cent dearer, and people can tell.', price: 1.07, good: 0.06 },
  friend: { key: 'friend', label: 'Remembers who paid him', line: 'Three per cent dearer. When there isn\'t enough to go round, you only pay half of the rise.', price: 1.03, keeps: 0.5 },
};
export const FAILED = ['{n} didn\'t come. {He} sent a boy with a note, and the note was about {his} back.', '{n} came on Friday, with half of it.', 'You waited for {n} until noon, and then you put a card in the window.'];
