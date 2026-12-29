// The shops that make something every morning and throw away what isn't sold. A sheet is explained in kit.ts.
import { Kitchen, job, step, way as w } from './kit';

export const bakery = new Kitchen({
  key: 'bakery', label: 'A bakery', hosts: ['bakery', 'storefront'], is: ['food', 'daily', 'shelf'], starter: true,
  names: ['{last}\'s Bakery', 'The Corner Oven', '{last} and Daughter, Bread'],
  homes: 220, spend: 4.6, goods: 0.46, rent: 32, hands: 2,
  stuff: 'flour', hand: 'baker', role: 'baker', best: [4, 12], feeds: ['cafe', 'grocer'],
  ways: [
    w('early', 'Open at four', 'For people who start before it\'s light. They buy the same thing every day, and they never stop to talk.', { draw: 0.05, cost: 0.02 }),
    w('cakes', 'Cakes in the window', 'Weddings, name days, and children with their noses on the glass.', { spend: 0.16, cost: 0.06, draw: -0.03 }),
    w('basket', 'A boy with a basket', 'Bread to the door, up four flights. You\'ll know who isn\'t well before the doctor does.', { draw: 0.09, cost: 0.05 })],
  buys: { flour: 0.8, fuel: 0.2 },
  steps: [
    step('A second oven', 260, 'Brick, with an iron door off a tugboat. It took nine men to get it down the steps, and one of them won\'t talk about it.', 'v.05 h.08', 'Bake through the night', 'nerve', '$.5 k3', 'g-6 n-1', 'You did two days\' bread in one night, and sold it all by ten to people who hadn\'t meant to buy any.', 'The dough rose twice and then sat down. You gave it to a man with pigs, and he said the pigs had been hoping for the usual.'),
    step('A van with your name on it', 620, 'Cream, with gold letters. A boy has already written something in the dust on the back doors.', 'd.06 r12', 'Take samples round the hotels', 'presence', 'c.08 t5', 'n-1', 'The pastry chef at the Regent ate two standing up, and asked you to come round to the side door in future, every morning.', 'You left forty rolls at the desk of the Regent. The doorman had them.'),
    step('Your name on the wrapper', 1500, 'Waxed paper, blue and white, in eleven other people\'s shops. Your mother has kept the first one.', 's.1 c.04', 'Put a prize in one loaf in a thousand', 'cunning', '$.8 n4 c.05', '$-.2 n-3', 'A widow on the fourth floor found a five dollar bill in her toast. Nobody in the ward has bought anybody else\'s bread since.', 'A man broke a tooth on the prize. He brought you the tooth.')],
  marks: [['the black loaf', 'It\'s nearly burned, and it keeps for nine days. People post it to their sons.'], ['the Friday ring', 'Egg bread, plaited, with a hole you could put your arm through. Children wear them home.'], ['the almond thing', 'Nobody has ever named it properly. They point.']],
  day: { orders: [['a wedding for three hundred', 'Bread, rolls and a cake with four floors.'], ['the feast of the saint', 'Every house on nine streets wants a ring loaf, and wants it hot.'], ['a ship that sails at noon', 'Eleven hundred loaves for the galley, or the cook goes elsewhere for good.']], jobs: [job('dough', 'The dough', 30, 'craft', 'Flour, water and arms.'), job('ovens', 'The ovens', 26, 'nerve', 'It\'s a hundred and ten degrees in front of them.'), job('icing', 'The finishing', 18, 'craft', 'Sugar roses and small letters. This is where it goes wrong.', true), job('load', 'Boxes and the van', 20, 'presence', 'Up the steps, and don\'t tilt it.')] },
});

export const cafe = new Kitchen({
  key: 'cafe', label: 'A café', hosts: ['restaurant', 'bar', 'social_club'], is: ['food', 'daily', 'shelf', 'sits'], starter: true,
  names: ['Café {last}', 'The Blue Cup', 'The Three Tables'],
  homes: 190, spend: 6.4, goods: 0.38, rent: 44, hands: 3,
  stuff: 'coffee and meat', hand: 'cook', role: 'shopkeeper', best: [6, 7, 12],
  ways: [
    w('lunch', 'A plate, a roll and a coffee', 'One price, chalked on the door. Forty people in forty minutes.', { draw: 0.07, spend: -0.06 }),
    w('evening', 'Tablecloths after six', 'They stay for three hours, and some of them propose.', { spend: 0.22, cost: 0.08, draw: -0.05 }),
    w('sit', 'Let them sit', 'Old men, one coffee each, all day. It looks like a bad idea, and the place is never empty.', { draw: 0.08, spend: -0.08, good: 0.05 })],
  buys: { meat: 0.6, coffee: 0.4 },
  steps: [
    step('A proper range', 280, 'Six rings and a hot plate, from a hospital that shut. The cook has named it after his first wife.', 'v.04 h.08', 'Put a dish on the board at half price', 'acumen', 'c.07 n2', '$-.3', 'It was the lamb. There was a line out of the door, and most of it was back the next day to pay the whole price.', 'Everybody came for the lamb at half price and drank water with it.'),
    step('Tables on the pavement', 540, 'Six of them, with a rail. The man from the city measured the rail, and then sat down behind it.', 'd.06 s.04', 'Put a fiddler out there', 'presence', '$.5 n3', 'n-2', 'He played until the lamps were lit. People brought their own chairs out and bought one coffee each, two hundred times.', 'He only knew sad ones.'),
    step('A room upstairs', 1400, 'Long, with a mirror. Christenings go up laughing and funerals come down laughing.', 's.12 c.03 h.06', 'Give it for nothing to somebody who\'ll talk about it', 'cunning', 'i5 t5 n3', '$-.3', 'You gave it to the retiring clerk of the licensing office. Forty people from City Hall now know where your stairs are.', 'They talked about it. They said it was cold.')],
  marks: [['the Sunday veal', 'It goes in on Saturday night. By eleven on Sunday it can be cut with a look.'], ['the green soup', 'There are nine things in it, and the cook will tell you eight.'], ['the burnt cream', 'People order it first, so as to be sure.']],
  day: { orders: [['a wedding breakfast for two hundred', 'Five courses, and the bride\'s family can cook.'], ['the longshoremen\'s dinner', 'Three hundred men who carry things for a living. They\'ll want seconds.'], ['the judge\'s retirement', 'A hundred and twenty people who send things back.']], jobs: [job('prep', 'Peeling and cutting', 28, 'nerve', 'Two sacks of onions, and everybody is crying.'), job('stove', 'The stove', 28, 'craft', 'Four pans, and one pair of eyes.'), job('plates', 'The plates', 18, 'craft', 'It has to look like the one before it.', true), job('floor', 'The tables', 22, 'presence', 'Hot on the left arm, and smile with the rest.')] },
});

export const coffee = new Kitchen({
  key: 'coffee', label: 'A coffee bar', from: 1988, hosts: ['restaurant', 'storefront'], is: ['food', 'daily', 'shelf', 'sits'],
  names: ['{last} Coffee', 'The Second Cup', 'Slow'],
  homes: 230, spend: 5.6, goods: 0.3, rent: 62, hands: 3,
  stuff: 'beans', hand: 'barista', role: 'clerk', best: [1, 11, 12],
  ways: [
    w('fast', 'For people with a train', 'You know the order by the coat.', { draw: 0.1, spend: -0.05 }),
    w('beans', 'Roast it yourself', 'There\'s a machine at the back that smells like a house you used to live in.', { good: 0.14, cost: 0.05, spend: 0.06 }),
    w('sit', 'Let them work here', 'One cup, one plug, six hours.', { draw: 0.06, spend: -0.08 })],
  buys: { coffee: 0.9, fuel: 0.1 },
  steps: [
    step('A machine from Milan', 420, 'It\'s red, it hisses, and it has its own insurance.', 'g.04 s.04', 'Hold a class on Tuesday night', 'presence', '$.3 n3 k4', 'n-1', 'Eleven people paid to be told that they\'d been doing it wrong for years. They were delighted.', 'Four came. One of them owns a machine from Naples, and wouldn\'t let it go.'),
    step('A hatch on the street', 680, 'You can be served without coming in, taking off your headphones, or saying good morning.', 'd.08 r8', 'Learn everybody\'s order by heart', 'acumen', 'c.07 n2', 'n-1', 'You had it ready before they\'d crossed the road. One woman cried, and said that it had been a week.', 'You gave a man in a suit the drink of a man in a suit. It was a different suit.'),
    step('Beans in a bag', 1600, 'Brown paper, a stamp, and the name of a hill. Two food shops and a bookshop sell it.', 's.1 c.03', 'Go and see the hill', 'nerve', 'n4 t4 $.4', '$-.5', 'You shook hands with the man who grows it. His photograph is over the till now, and he has yours.', 'It rained for nine days, and the hill was somebody else\'s.')],
  marks: [['the short one', 'It\'s an inch deep and it lasts till four in the afternoon.'], ['the orange cake', 'There\'s no flour in it. They ask about that, and then they stop asking.'], ['the one with cardamom', 'Somebody\'s grandmother made it like that, and she came in to check.']],
  day: { orders: [['a film crew, from five in the morning', 'Ninety people in padded coats, and a list of milks.'], ['the marathon', 'The course goes past your door. So do eleven thousand people.']], jobs: [job('grind', 'Grinding', 22, 'nerve', 'The noise is terrible.'), job('pull', 'The machine', 30, 'craft', 'Twenty-five seconds each. Nobody can make it twenty-four.'), job('milk', 'Milk, and the leaf on top', 18, 'craft', 'They photograph it.', true), job('call', 'Names on cups', 20, 'presence', 'Spell it any way you like, as long as it\'s loud.')] },
});

export const candy = new Kitchen({
  key: 'candy', label: 'A candy store', hosts: ['candy_store'], is: ['food', 'shelf', 'sits'],
  names: ['{last}\'s Candy', 'The Penny Jar', 'Sweet {last}'],
  homes: 260, spend: 2.4, goods: 0.4, rent: 26, hands: 1,
  stuff: 'sugar', hand: 'candy maker', role: 'shopkeeper', best: [2, 10, 12],
  ways: [
    w('penny', 'A penny a handful', 'The whole of the third grade, at ten past three. They count out loud.', { draw: 0.1, spend: -0.08 }),
    w('fountain', 'Seltzer and syrup', 'Eleven flavours, and a boy who can draw a glass with his eyes shut.', { spend: 0.16, cost: 0.05 }),
    w('boxes', 'Boxes with a ribbon', 'For men who forgot something, and for the men who remember.', { spend: 0.2, draw: -0.05, cost: 0.03 })],
  buys: { flour: 0.7, fuel: 0.3 },
  steps: [
    step('A copper pan', 160, 'Two feet across, and older than the ward. You can make your own in it, at a third of the price.', 'v.07 g.02', 'Boil something up in the window', 'presence', 'c.08 n2', 'n-1', 'There were thirty noses on the glass. You had to go out with a cloth afterwards.', 'It boiled over. The whole street smelled of it till Thursday, and not in a good way.'),
    step('A bell and six stools', 380, 'The bell is for the door. The stools go round, and somebody is sick on one of them once a week.', 's.08 c.02', 'Let the school have its party here', 'nerve', '$.4 n4', 'g-8', 'Forty-one children, eleven quarts of ice cream, and one lost shoe. Every mother in the parish knows your name.', 'Two of them got behind the counter.'),
    step('A box that travels', 900, 'Tin, with the bridge on the lid. People keep buttons in it afterwards, and look at your name every time they sew.', 's.12 h.08', 'Send one to somebody famous', 'cunning', 'n5 $.4', '$-.2', 'She wrote back on blue paper. It\'s framed, by the till, and everybody has read it twice.', 'He sent it back with a printed card about his teeth.')],
  marks: [['the salt caramel', 'You made a mistake with the salt in March, and there was a queue in April.'], ['the red drops', 'They\'re so sharp that boys dare each other.'], ['the nut brick', 'You need a small hammer. The hammer is included.']],
  day: { orders: [['Hallowe\'en, for the whole school', 'Nine hundred paper bags, with the same number of things in each. They count.'], ['a ball at the Regent', 'A sugared almond at every place, in gold paper, for four hundred.']], jobs: [job('boil', 'Boiling', 26, 'nerve', 'It\'s hotter than it looks, and it sticks.'), job('cut', 'Pulling and cutting', 24, 'craft', 'While it\'s warm. You\'ve got ninety seconds.'), job('wrap', 'Wrapping', 18, 'craft', 'Two twists, and no fingerprints.', true), job('count', 'Counting and carrying', 20, 'acumen', 'Eleven in each. Not ten.')] },
});

export const bar = new Kitchen({
  key: 'bar', label: 'A bar', from: 1933, hosts: ['bar', 'nightclub', 'social_club'], is: ['food', 'shelf', 'sits', 'licence'],
  names: ['{last}\'s', 'The Second Shift', 'The Long Stool'],
  homes: 210, spend: 6.6, goods: 0.4, rent: 48, hands: 3,
  stuff: 'beer and whisky', hand: 'barman', role: 'shopkeeper', best: [3, 7, 12],
  ways: [
    w('shift', 'Open for the night shift', 'They come in at seven in the morning and order a beer and two eggs. Nobody looks at the clock.', { draw: 0.09, cost: 0.04 }),
    w('kitchen', 'A proper kitchen', 'A chop, a potato, and a napkin made of cloth. Their wives have started coming.', { spend: 0.18, cost: 0.07 }),
    w('quiet', 'No music, no credit', 'There\'s a sign for each. It\'s the only bar in the ward where you can finish a sentence.', { good: 0.1, draw: -0.02 })],
  buys: { drink: 0.8, meat: 0.2 },
  steps: [
    step('A cellar that keeps its temper', 300, 'Stone, with a gutter. The beer comes up the way it went down.', 'g.05 v.03', 'Stand the house a round', 'presence', 'c.07 n3', '$-.4', 'It cost you thirty glasses. They\'ve bought a hundred and ninety since, and each of them thinks that he was the reason.', 'Word got to the next street before the glasses were full.'),
    step('A back bar with a mirror', 640, 'Mahogany, from an ocean liner. Men check their hats in it and don\'t like what\'s under them.', 's.08', 'Have somebody in to sing', 'cunning', '$.7 n2', 'n-3', 'She was somebody\'s sister, and she stopped the traffic. A truck driver came in to see what it was, and left his engine running.', 'She was somebody\'s sister, and that\'s why nobody could ask her to stop.'),
    step('A team in your colours', 1200, 'Nine men in green shirts who play ball on Sundays. They\'ve never won. The whole ward turns out.', 'd.08 c.03', 'Give them supper, win or lose', 'nerve', 'n5 c.05 $.3', 'g-6', 'They won. Nobody was ready for it. A man of seventy climbed the lamp post, and the fire brigade stayed for a drink.', 'They lost to the priests.')],
  marks: [['the steak on a board', 'It hangs over the sides. The board is oak, and it has been to court.'], ['the dark one', 'You put a spoon of something in it. It isn\'t in the book what.'], ['the free egg', 'There\'s a bowl of them, and salt. People say they come for the beer.']],
  day: { orders: [['the parade', 'It goes past the door at eleven, and it stops there.'], ['a wake for four hundred', 'He was popular, and he left money for it.']], jobs: [job('barrels', 'Barrels up the steps', 26, 'nerve', 'Mind your feet.'), job('pour', 'Pouring', 28, 'craft', 'An inch of white on every one.'), job('plates', 'Sandwiches', 18, 'craft', 'Cut to the edges. They look.', true), job('peace', 'Keeping it friendly', 20, 'presence', 'Somebody has said something about somebody\'s county.')] },
});
