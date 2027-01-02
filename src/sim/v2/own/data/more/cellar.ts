// More of: drink.
import { row, type ThingDef } from '../row';
const drink = row('drink');
export const CELLAR: ThingDef[] = [
  // when it was against the law
  drink('dkmoon', 'jar of moonshine', 1, 0, 'Somebody lit a spoonful to show you that it was good. You\'re waiting to hear about the spoon.', { to: 1965, quals: ['plain'] }),
  drink('dkbath', 'bathtub gin with a beautiful label', 2, 1, 'It says that it\'s from Londonn. The bath was in Ferry Street.', { to: 1934, quals: ['plain'] }),
  drink('dkmed', 'whiskey on prescription', 7, 2, 'One spoonful, for the chest, as often as needed. It has been a bad winter for chests.', { to: 1933, quals: ['fine'] }),
  drink('dkcrate', 'crate of Canadian rye marked as fish', 62, 4, 'It came across the lake at night with a haddock nailed to the lid. Two dogs followed it home.', { to: 1934, quals: ['known'] }),
  drink('dktarp', 'case under a tarpaulin', 85, 4, 'There\'s a harbour stamp on it. The man whose stamp it is has asked for the stamp back, and nothing else.', { to: 1938, quals: ['known'] }),
  drink('dkaltar', 'barrel of altar wine', 34, 3, 'It was allowed, for the sacrament. The parish had eleven people in it, and went through nine barrels.', { to: 1934, quals: ['fine'] }),
  drink('dkvineg', 'barrel of beer that says it\'s vinegar', 15, 1, 'An inspector put his finger in, and tasted it, and wrote down vinegar. He came back on his day off.', { to: 1933, quals: ['plain'] }),
  drink('dkbook', 'prayer book with a pint in it', 9, 3, 'There\'s a cap where Genesis should be. You\'ve never looked so devout as you do at a long funeral.', { to: 1948, quals: ['known'] }),
  drink('dkshake', 'silver cocktail shaker, full', 26, 4, 'There\'s a dent in it, and whoever made the dent is doing very well on the stage.', { from: 1924, quals: ['fine', 'known'] }),
  // any time
  drink('dkstraw', 'cheap red in a straw basket', 1, 0, 'When it\'s finished you put a candle in it. By the third one you don\'t need the candle.', { quals: ['plain'] }),
  drink('dkamaro', 'bottle of amaro', 4, 1, 'There are thirty-three herbs in it, and it tastes of every one. It\'s for after you\'ve eaten, or after you\'ve been shouted at.', { quals: ['plain'] }),
  drink('dkanis', 'bottle of anisette from three sisters', 3, 1, 'Two of the sisters don\'t speak. You can taste which one did this year\'s.', { quals: ['plain'] }),
  drink('dkverm', 'bottle of red vermouth', 4, 1, 'The sun on the label is smiling. By Thursday there\'s only the sun.', { quals: ['plain'] }),
  drink('dksiph', 'blue soda siphon', 5, 2, 'It\'s for putting in drinks. It can also end an argument from eleven feet away.', { to: 1979, quals: ['known'] }),
  drink('dkstout', 'crate of stout', 4, 1, 'The doctor used to give it to nursing mothers. You don\'t know what your excuse is.', { from: 1933, quals: ['plain'] }),
  drink('dkmars', 'dusty bottle of Marsala', 12, 2, 'A bottle of it goes into the veal at Christmas. Half a bottle gets as far as the veal.', { quals: ['fine'] }),
  drink('dkpear', 'pear brandy with the pear in it', 18, 3, 'They hang the bottle on the tree in April. People have stopped listening to you in the middle of a sentence to ask about the pear.', { quals: ['known'] }),
  drink('dkgreen', 'green liqueur made by monks', 16, 3, 'Two of the monks know the recipe, and they know half of it each. They aren\'t allowed to travel in the same car.', { quals: ['fine'] }),
  drink('dkabs', 'bottle of absinthe, with the spoon', 32, 5, 'A painter is supposed to have seen God on it. God is supposed to have asked him for money.', { quals: ['known'] }),
  drink('dkdecan', 'decanter of sherry', 42, 4, 'It\'s cut so that the light comes through on the cloth. There\'s a small silver sign round its neck, for anybody who can\'t tell by the smell.', { quals: ['fine'] }),
  drink('dkjero', 'bottle of champagne that takes two to pour', 150, 9, 'It holds four of the usual ones. You have to hold it like a child, and it\'s heavier, and everybody cheers.', { quals: ['fine', 'known'] }),
  // after it
  drink('dkcans', 'case of beer in tins', 3, 0, 'There\'s a small tool for opening them. You\'ve got nine of those, and you can never find one.', { from: 1935, quals: ['plain'] }),
  drink('dkbourb', 'bourbon with red wax down its neck', 15, 3, 'There\'s a colonel on it. He was never in the Army, and the horse wasn\'t his.', { from: 1934, quals: ['fine'] }),
  drink('dklimon', 'bottle of something yellow, from Amalfi', 5, 1, 'It\'s lemons and sugar, and it\'s served as cold as a bank. Nobody has ever been sorry until the fourth.', { from: 1948, quals: ['plain'] }),
  drink('dkworm', 'bottle with a worm in it', 9, 2, 'Whoever gets the worm gets a wish. So far everybody has wished that they hadn\'t.', { from: 1950, quals: ['known'] }),
  drink('dkblue', 'bottle of something blue', 7, 1, 'It tastes of oranges, and it turns everybody\'s teeth the colour of a police car.', { from: 1958, quals: ['known'] }),
  drink('dkrose', 'pink wine in a round bottle', 4, 1, 'More of these have ended up as lamps than have ended up as anything else.', { from: 1963, to: 1992, quals: ['plain'] }),
  drink('dksweet', 'case of sweet gold wine', 160, 8, 'They leave the grapes until they rot, one at a time, and then somebody goes out with scissors. A glass of it takes up a whole evening.', { quals: ['fine', 'rises'] }),
  drink('dksake', 'barrel of sake tied up in straw', 48, 5, 'You break the lid with a mallet, all together, for luck. Hold on to the mallet when it\'s over.', { from: 1958, quals: ['fine', 'known'] }),
  drink('dknavy', 'flagon of navy rum', 75, 5, 'They gave it to the sailors every day at noon, until one day they stopped. There were men crying on the deck.', { from: 1970, quals: ['fine', 'rises'] }),
  drink('dkbox', 'five litres of pink wine in a cardboard box', 4, 0, 'It has a tap. You can hear who\'s in the kitchen at three in the morning.', { from: 1981, quals: ['plain'] }),
  drink('dkjap', 'Japanese whisky in a square bottle', 230, 8, 'It beat the Scots, in Scotland, with nobody\'s name on the glasses. They asked to taste it again, and it beat them again.', { from: 2002, quals: ['fine', 'rises'] }),
  drink('dkgold', 'champagne in a gold bottle', 290, 11, 'It comes to the table with a sparkler in it, and everybody in the place turns round. That\'s what you paid for. There\'s also wine in it.', { from: 2005, quals: ['known'] }),
  drink('dkgarage', 'three beers that somebody made in a garage', 3, 1, 'They\'re called Sad Moose, Hot Tin and No Refund. He\'d like to tell you about the hops.', { from: 2009, quals: ['plain'] }),
  // things to wait years for
  drink('dkblight', 'brandy from before the vines died', 850, 13, 'It was in the barrel before a small yellow insect ate every vineyard in France. There isn\'t going to be any more of it, and you\'ve been told so in a whisper.', { quals: ['fine', 'rises'] }),
  drink('dkcomet', 'bottle from the year of the comet', 2600, 18, 'There was a comet all that summer, and the wine was never so good again. It could be vinegar. The only way to know costs as much as a house.', { quals: ['fine', 'known', 'rises'] }),
  drink('dkduke', 'wall of wine that belonged to a duke', 5400, 22, 'Fifteen bottles, and one empty hole in the rack. His family asked about the hole, and the butler looked at the ceiling.', { quals: ['fine', 'known', 'rises'] }),
  // cigars
  drink('dktosc', 'packet of crooked black cigars', 1, 0, 'They look like roots. You can clear a tram with one, and cure a ham with two.', { quals: ['plain'] }),
  drink('dktube', 'cigar in a glass tube', 4, 2, 'It\'s for when the baby\'s born, or the verdict\'s read. You\'ve carried it for both, and it\'s still in the tube.', { from: 1928, quals: ['fine'] }),
  drink('dkname', 'box of cigars with your name on the band', 95, 8, 'Somebody spelled it wrong on the first two hundred. Those ones are for policemen.', { quals: ['known', 'fine'] }),
  drink('dkhumid', 'rosewood humidor with a lock', 210, 9, 'There\'s a dial in the lid that says how damp it is. There are children who weren\'t looked after as well as these cigars.', { quals: ['fine'] }),
];
