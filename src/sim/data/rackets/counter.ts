// The counter rackets: people walk in with money, and most of them come back. A sheet is explained in kit.ts.
import { Counter } from './kit';

export const numbers = new Counter({
  key: 'numbers', label: 'the numbers', from: 1920, to: 2019,
  blurb: 'A penny on three digits from the racing handle. Cash-heavy and loved on the block.',
  is: ['gambling', 'tables'], uses: ['wire', 'press'], minds: ['books', 'eyes'], starter: true,
  behind: ['Somebody who takes the numbers', 'A pad under the counter, and three digits with whatever you came in for.'],
  hosts: ['candy_store', 'bakery', 'social_club', 'storefront', 'bar'],
  income: 320, heat: 0.5, street: 1, standing: 0.6,
  taste: { syndicate: 1.8, gang: 1.8 },
  season: null,
  terms: [
    { key: 'long', label: 'Pay 600 to 1', desc: 'The other bank pays 500. Women walk nine blocks to play with you.', take: -0.06, gain: 1.4, loss: -0.3 },
    { key: 'cut', label: 'Cut the popular numbers', desc: 'Everybody plays 711 and the date the priest died. Those pay half now, and the sign is very small.', take: 0.12, loss: 1.2 },
  ],
  steps: [
    ['A bank of your own', 320, 'A strongbox and a widow who has never once been wrong.', 'Hold the bets instead of laying them off', 'nerve', '$.7', '$-.6', 'Four hundred people dreamed about fish, and the number wasn\'t the one for fish.', 'Everybody on the block had dreamed of the same dead uncle, and the dead uncle came in.'],
    ['Runners on every stair', 480, 'Eleven boys and a grandmother. The grandmother is quickest.', 'Ask them what they have heard', 'discretion', 's3 r1 d2', 'h3', 'A boy who goes up every stair hears through every door. You know who\'s behind with the rent now, and who isn\'t home on Tuesdays.', 'One of them told his teacher what he does after school. She has asked to see his father, and he said that was you.'],
    ['A dream book', 640, 'Printed on yellow paper. Every dream has a number, and you wrote it.', 'Put out a new edition', 'cunning', '$.9 p3', 'r-2', 'You gave falling teeth a number that nobody has hit since the war. Everybody\'s teeth are falling out.', 'The priest preached against it, by name and by page.'],
  ],
});

export const loansharking = new Counter({
  key: 'loansharking', label: 'loansharking', from: 1920, to: 2019,
  blurb: 'Six for five, by Friday. Every debtor is an asset, a recruit or an informant.',
  is: ['lending'], uses: ['private', 'wire', 'band'], minds: ['muscle', 'books'],
  behind: ['A little lending', 'Six for five, until Friday, out of a tin.'],
  list: 'loans',
  hosts: ['social_club', 'bar', 'storefront', 'restaurant'],
  income: 290, heat: 0.7, street: -1, standing: -1, rough: true,
  season: { up: [0, 1, 11], down: [4, 5, 6], n: 0.14, line: 'The presents were bought in December. The money is borrowed in January.' },
  terms: [
    { key: 'soft', label: 'Five for four, and time', desc: 'He can pay on Friday, or he can bring his wife in and explain. Most of them pay on Friday.', take: -0.05, heat: 0.8, gain: 1 },
    { key: 'hard', label: 'Interest on the interest', desc: 'A plumber borrowed sixty dollars in March. He owes a van.', take: 0.16, heat: 1.2, loss: 1.3 },
  ],
  steps: [
    ['The debt book', 260, 'A school exercise book. The names are in pencil and the numbers are in ink.', 'Go through the late ones', 'acumen', '$.5', 'r-1', 'Nine were late and seven of them had it on them. It\'s wonderful what people find in a coat.', 'Nine were late. You heard about three operations, a flood and a dead horse, and came home with eleven dollars.'],
    ['A collector', 540, 'He is large and he is sorry to bother you.', 'Send him round at supper time', 'nerve', '$.8 f3', 'h5 r-3', 'He sat down at four tables and was offered food at all of them. Everybody paid, and he has put on weight.', 'He leaned on a door and it fell in. There was a christening behind it.'],
    ['Another man\'s business', 880, 'He put it up against the loan. It has his father\'s name on the window.', 'Buy on his credit and sell out the back', 'cunning', '$1.5 h3 r-4 f2', 'h8 r-3', 'Forty cases of olive oil went in the front and out the back, and never touched the floor. The wholesaler will send his first letter in March.', 'The wholesaler came in person, with his son. The son went to school with a policeman.'],
  ],
});

export const protection = new Counter({
  key: 'protection', label: 'protection', from: 1920, to: 2019,
  blurb: 'The envelope by the register. Squeeze too hard and the street turns.',
  is: [], minds: ['muscle', 'eyes'],
  list: 'round', covers: true,
  hosts: ['restaurant', 'bakery', 'bar', 'storefront', 'candy_store', 'laundromat'],
  income: 200, heat: 1.2, street: -2, standing: -1.5, rough: true,
  taste: { crew: 1.6, gang: 1.8 },
  season: null,
  terms: [
    { key: 'real', label: 'Really protect them', desc: 'Somebody robbed the pharmacy, and the pharmacist had his money back by supper, with an apology.', take: -0.05, heat: 0.75, gain: 1.2 },
    { key: 'extras', label: 'Sell them the extras', desc: 'They buy your linen, your olive oil and your raffle tickets. There has never been a raffle.', take: 0.13, heat: 1.1, loss: 1 },
  ],
  steps: [
    ['A card for the window', 180, 'It says that the shop supports a charity. Nobody has asked which.', 'Walk the round yourself', 'presence', '$.3 r3', 'r-2', 'You went to every shop and asked after every mother. The baker gave you the end of a loaf and wouldn\'t take the nickel.', 'You got the names of two of the mothers wrong, and one of them is dead.'],
    ['A quick pair of boys', 420, 'They can be anywhere in the neighbourhood in four minutes, on bicycles.', 'Catch whoever is robbing them', 'nerve', 'r5 f2 d3', 'h5', 'It was two lads from over the river. The pharmacist got his cash drawer back, with more in it than was taken.', 'They caught a man running. He was running for a tram.'],
    ['The merchants\' association', 760, 'It has a letterhead and a dinner. You are the treasurer.', 'Hold the annual dinner', 'presence', '$.9 r3 s1', '$-.4', 'Ninety plates at ten dollars, and the speeches were short. The tailor cried and paid for two years.', 'Ninety plates, and forty people. The rest had colds, all on the one street.'],
  ],
});

export const gambling = new Counter({
  key: 'gambling', label: 'gambling', from: 1920, to: 2019,
  blurb: 'Card rooms, dice, the book on the horses.',
  is: ['gambling', 'tables'], unions: ['hotels'], uses: ['private', 'wire', 'tournament', 'band'], minds: ['talker', 'mechanic'],
  behind: ['A card game', 'Six chairs, a lamp, and a rule about shouting.'],
  hosts: ['social_club', 'bar', 'nightclub', 'track'],
  income: 480, heat: 1.3, street: 0, standing: 0, sporting: true,
  taste: { syndicate: 1.8 },
  season: { up: [10, 11, 0], down: [5, 6, 7], n: 0.12, line: 'Cards are for cold nights. In summer they sit on the roof.' },
  terms: [
    { key: 'straight', label: 'A straight game', desc: 'New decks every night, broken open on the table. Good players come, and they bring bad ones.', take: -0.04, heat: 0.9, gain: 1.4 },
    { key: 'credit', label: 'Play on credit', desc: 'A man who has run out of money has another four hours in him.', take: 0.15, heat: 1.12, loss: 0.9 },
  ],
  steps: [
    ['A count room', 380, 'A table behind a door with no handle on the outside.', 'Count it yourself for a night', 'acumen', '$.4 s1', 'h2', 'You counted till five with your sleeves rolled up. There was a roll of twenties taped under the table, and nobody in the room had ever seen it before.', 'You counted till five and it was all there. The dealers have been very polite to you since, and one has given notice.'],
    ['The high table', 700, 'Eight chairs, green cloth, and a man who only pours.', 'Seat the furrier and his friends', 'presence', '$.9 p4', '$-.5', 'The furrier lost for six hours and thanked you on the way out. He has asked if Thursdays are always like this.', 'The furrier had the best night of his life. He tipped the coat girl a hundred dollars of your money.'],
    ['The skim', 900, 'It comes off the top, before there is a top.', 'Take a little before it is counted', 'cunning', 'q1.1 s2', 'h8 r-1', 'It went out in a violin case. The boy who carried it can play the violin, in case anybody asked.', 'One of the counters can count. He hasn\'t said anything, and he\'s been saying it to everybody.'],
  ],
});

export const vending = new Counter({
  key: 'vending', label: 'jukeboxes and vending machines', from: 1934, to: 2019,
  blurb: 'Every bar on the avenue takes our jukebox and our cigarette machine, and our man counts the coins.',
  is: [], uses: ['band'], minds: ['talker'],
  hosts: ['bar', 'restaurant', 'candy_store', 'social_club', 'laundromat'],
  income: 280, heat: 0.4, street: 0, standing: 1,
  season: { up: [5, 6, 7], down: [0, 1, 2], n: 0.1, line: 'Long evenings and cold drinks.' },
  terms: [
    { key: 'share', label: 'Split it down the middle', desc: 'The barman gets half the coins. He wipes the machine down himself.', take: -0.06, wear: 0.75, gain: 1.2 },
    { key: 'tilt', label: 'Set them tight', desc: 'The claw has not picked up the watch since the machine came in.', take: 0.11, wear: 1.25, loss: 0.7 },
  ],
  steps: [
    ['A van and a wrench', 240, 'The machines break down when yours are not in them.', 'Go round the bars with a new model', 'presence', '$.5 p2', 'r-2', 'You put in fourteen. In four places there was one already, and it had been unlucky on the stairs.', 'A barman showed you a letter from somebody else\'s company. It was very well written, and he had a black eye.'],
    ['The records that get played', 460, 'You choose what goes in the box.', 'Make a singer', 'cunning', '$.7 s1', '$-.2', 'He was in every jukebox in the borough by June, and he can\'t sing. He bought you a watch.', 'You had it in every machine for a month. People paid to have it stop.'],
    ['Slugs and a set of keys', 700, 'Nobody has ever known what is really in a machine but the man who empties it.', 'Tell the tax man a small number', 'acumen', 'q.9', 'h7', 'According to the books nobody in the city has bought a candy bar since March.', 'He\'s emptied one himself, with a bucket, and counted it on the pavement.'],
  ],
});

export const afterhours = new Counter({
  key: 'afterhours', label: 'an after-hours club', from: 1934, to: 2019,
  blurb: 'When the bars close at four, the door on the side opens.',
  is: ['drink', 'tables'], uses: ['private', 'tournament', 'band'], minds: ['talker'],
  behind: ['Drinks after closing', 'The sign says closed. If you knock, it doesn\'t.'],
  hosts: ['nightclub', 'social_club', 'bar', 'storefront'],
  income: 430, heat: 1.1, street: 0, standing: 0.3, sporting: true,
  season: { up: [10, 11, 4], down: [0, 1, 7], n: 0.15, line: 'December drinks. January is sorry about it.' },
  terms: [
    { key: 'members', label: 'Members only', desc: 'A brass key, eleven dollars a year. The policeman at the door has one.', take: -0.03, heat: 0.7, wear: 0.85 },
    { key: 'dawn', label: 'Open till the milk comes', desc: 'At six in the morning a man will pay four dollars for an egg.', take: 0.14, heat: 1.15, wear: 1.3 },
  ],
  steps: [
    ['A slot in the door', 240, 'An eye looks out. It is a brown eye, and it knows everybody.', 'Let somebody in who can\'t be seen', 'discretion', 's3 p1', 'h4', 'He stayed till five in the corner with his back to the room. You never saw him, and he\'s very grateful that you didn\'t.', 'He had a photographer with him. He thought that they were friends.'],
    ['A band that has finished work', 520, 'They play what they like, after they have played what they are paid for.', 'Keep them till daylight', 'presence', '$.7 p4', 'h5 r-2', 'Nobody danced. They stood on chairs. A man wept, and he was the drummer.', 'The lady upstairs came down in her hairnet, with a pan.'],
    ['Members only', 860, 'A little brass key. People leave them out on the desk, for others to see.', 'Raise the subscription', 'acumen', '$1 s1', 'p-6', 'You doubled it and forty more applied. You turned down a senator, to encourage the others.', 'You doubled it. There\'s a bowl of little brass keys by the door.'],
  ],
});

export const parking = new Counter({
  key: 'parking', label: 'parking garages and lots', from: 1950, to: 2019,
  blurb: 'A cash business where nobody counts the cars. The cleanest money the family makes.',
  is: ['building'], minds: ['wheelman'],
  hosts: ['garage', 'yard'],
  income: 300, heat: 0.2, street: 0, clean: true, standing: 1.2,
  season: { up: [10, 11, 5], down: [0, 1, 7], n: 0.1, line: 'Shoppers and shows.' },
  terms: [
    { key: 'valet', label: 'Boys in jackets', desc: 'They run for the car. One of them has been told to stop running in the car.', take: 0.05, wear: 1.15, gain: 0.8 },
    { key: 'pack', label: 'Pack them in', desc: 'Sixty cars where forty fit. To get the Buick out, you move eleven others.', take: 0.13, wear: 1.3, loss: 1 },
  ],
  steps: [
    ['A second roll of tickets', 200, 'Same colour, same numbers.', 'Sell the fight twice', 'cunning', '$.6', 'r-2', 'Four hundred cars paid and three hundred are in the book. The other hundred must have flown.', 'Somebody kept his stub, and so did somebody else, and they were in the same space.'],
    ['A boy who looks in glove boxes', 420, 'He never takes anything. He reads.', 'Find out who was in town', 'discretion', 's4', 'h4', 'A letter, a hotel key and a photograph. The car belongs to a man who sits on the parole board.', 'He took something. It was a sandwich, but it was a detective\'s.'],
    ['The corner everybody needs', 900, 'They are putting up a theatre, and it has nowhere to park.', 'Hold out for a better price', 'nerve', '$1.6', '$-.2 r-1', 'He offered, and you told him about your sentimental attachment. He offered again, and it passed.', 'They built the theatre the other way round.'],
  ],
});

export const bookmaking = new Counter({
  key: 'bookmaking', label: 'a sports book', from: 1920, to: 2019,
  blurb: 'A wire room in the back: the fights, the races, and later every game on the radio.',
  is: ['gambling', 'tables'], uses: ['private', 'wire', 'press', 'tournament'], minds: ['books'],
  behind: ['Two telephones', 'Somebody sits between them with a pencil, and the racing pages open.'],
  hosts: ['storefront', 'social_club', 'candy_store', 'bar'],
  income: 420, heat: 0.9, street: 0, standing: 0.4, sporting: true,
  season: { up: [8, 9, 10], down: [1, 2, 6], n: 0.14, line: 'The big games are in the autumn, and nobody bets in February.' },
  terms: [
    { key: 'limit', label: 'No limit on a bet', desc: 'A man in a camel coat put two thousand on a horse called Patience. Everybody watched the clock.', take: 0.13, heat: 1.15, wear: 1.1 },
    { key: 'layoff', label: 'Lay it all off', desc: 'Every big bet goes on to another book by noon. You sleep, and you make less.', take: -0.05, heat: 0.75, gain: 0.7 },
  ],
  steps: [
    ['A wire room', 340, 'Six telephones and a blackboard over a shoe shop.', 'Take the big Saturday', 'acumen', '$.5', '$-.4', 'Every telephone rang until the last race. You wiped the board yourself, and it took two cloths.', 'The favourite came in, and so did the second favourite. You paid out until the drawer was wood.'],
    ['A man at the finish', 620, 'He has a pair of field glasses and a cousin at the exchange.', 'Hear it four minutes early', 'cunning', '$.9 s1', 'h6', 'Four minutes is a long time. You laid it off in three other towns before the horse had cooled down.', 'The line went dead at the turn. Somebody at the exchange was listening, and he breathes through his mouth.'],
    ['A fighter who owes you', 950, 'A middleweight with good hands and a sick brother.', 'Ask him to lie down in the sixth', 'presence', '$1.4 s2 r-1', '$-.6 r-2', 'He lay down in the sixth. He did it well, one knee first, looking for a mouthpiece he still had in.', 'He forgot. He hit the other boy so hard that the hat of a man in row four came off, and it was your hat.'],
  ],
});
