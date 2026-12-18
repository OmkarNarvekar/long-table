// The places inside. Each is held like turf: whoever has the men there, and the guard who walks it, runs what moves
// through it. Weights in goods are shares of a month's trade; rake is what the holder skims.
import { registerSection } from '../kit';

registerSection({
  key: 'yard', name: { halloran: 'The Pens', coldwater: 'The Yard', federal: 'The Yard' }, pull: 'respect', scrut: 35, rake: 20,
  blurb: 'Weights, benches, the wall. Everyone is seen here and everyone is counted. Whoever has the yard has the prison\'s opinion of him.',
  goods: { dope: 0.35, blades: 0.2, smokes: 0.15, pills: 0.1 }, closes: 2,
});
registerSection({
  key: 'block', name: { halloran: 'The Tier', coldwater: 'The Cell Block', federal: 'The Unit' }, pull: 'fear', scrut: 25, rake: 15,
  blurb: 'Where you sleep, and where most of what is settled gets settled, after lock-up, with the lights low.',
  goods: { smokes: 0.3, hooch: 0.25, blades: 0.2, messages: 0.2 }, closes: 3,
});
registerSection({
  key: 'mess', name: { halloran: 'The Dayroom', coldwater: 'The Mess and Kitchen', federal: 'The Chow Hall' }, pull: 'money', scrut: 30, rake: 55, post: true,
  blurb: 'Everybody eats. The men behind the counter decide how much, and the men who control them decide who gets a good cut.',
  goods: { hooch: 0.45, smokes: 0.2, pills: 0.1 }, closes: 3,
});
registerSection({
  key: 'laundry', name: { halloran: 'The Wash House', coldwater: 'The Laundry', federal: 'The Laundry' }, pull: 'money', scrut: 25, rake: 35, post: true,
  has: (k) => k !== 'halloran', blurb: 'Steam, noise and trucks in and out. Nobody hears anything, and everything leaves in a bundle.',
  goods: { messages: 0.4, blades: 0.2, dope: 0.2, smokes: 0.1 }, closes: 2,
});
registerSection({
  key: 'library', name: 'The Library', pull: 'respect', scrut: 15, rake: 12, post: true, has: (k) => k !== 'halloran',
  blurb: 'Law books, a priest\'s paperbacks, and the only quiet room in the place. A man who can read a sentence is worth something.',
  goods: { messages: 0.5, smokes: 0.1 }, closes: 2,
});
registerSection({
  key: 'shop', name: { halloran: 'The Dock Gang', coldwater: 'The Workshop', federal: 'The Factory' }, pull: 'money', scrut: 40, rake: 30, post: true,
  blurb: 'Licence plates, furniture, mailbags. Tools go missing here, and so does the metal.',
  goods: { blades: 0.5, phones: 0.2, smokes: 0.1 }, closes: 2,
});
registerSection({
  key: 'commissary', name: 'The Commissary', pull: 'money', scrut: 35, rake: 45, post: true,
  blurb: 'A window and a ledger. Everything you buy is a debt to somebody, and the price is whatever the man holding it says.',
  goods: { smokes: 0.5, hooch: 0.1, pills: 0.1 }, closes: 1,
});
registerSection({
  key: 'chapel', name: 'The Chapel', pull: 'respect', scrut: 10, rake: 10, post: true, has: (k) => k !== 'halloran',
  blurb: 'Wafers, wine and a priest with a very large key ring. Nobody is ever stabbed here, which is worth a great deal.',
  goods: { messages: 0.4, pills: 0.2 }, closes: 3,
});
registerSection({
  key: 'infirmary', name: 'The Infirmary', pull: 'fear', scrut: 45, rake: 25, post: true,
  blurb: 'Two doctors, one of them drunk. Pills walk out of it daily, and so do men who should not be walking.',
  goods: { pills: 0.6, dope: 0.2 },
});
registerSection({
  key: 'showers', name: 'The Showers', pull: 'fear', scrut: 20, rake: 5,
  blurb: 'Tile, steam, one guard at the door. It is where a man is at his most naked, and where most of the quiet work is done.',
  goods: { blades: 0.4 }, closes: 3,
});
registerSection({
  key: 'visiting', name: 'The Visiting Room', pull: 'money', scrut: 60, rake: 40,
  blurb: 'Sunday afternoons. Wives, mothers, a priest, a lawyer, and an envelope in a child\'s coat. The only door to the city that is open.',
  goods: { dope: 0.35, phones: 0.3, messages: 0.3 }, closes: 1,
});
registerSection({
  key: 'hole', name: { halloran: 'The Box', coldwater: 'The Hole', federal: 'The SHU' }, pull: 'fear', scrut: 90, rake: 0,
  blurb: 'A concrete room and a slot for the tray. Fifteen days is a punishment. Ninety is a way of becoming someone else.',
  goods: {},
});
