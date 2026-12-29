// The goods rackets: something is bought cheap, or not bought, and sold on. A sheet is explained in kit.ts.
import { Goods } from './kit';

export const bootlegging = new Goods({
  key: 'bootlegging', label: 'bootlegging', from: 1920, to: 1933,
  blurb: 'Whisky off the boats and gin out of the bathtubs. The founding fortune, until Repeal.',
  is: ['drink'], uses: ['dock', 'coldroom'], minds: ['wheelman'],
  behind: ['Something for the teapots', 'It comes in at the yard, under whatever you usually buy.'],
  hosts: ['warehouse', 'pier', 'garage', 'bar'], stills: true,
  income: 950, heat: 2.6, street: 1, standing: 0.8,
  rush: 1.5,
  season: { up: [9, 10, 11], down: [0, 1, 2], n: 0.18, line: 'Everybody stocks up for Christmas, and gives it up for Lent.' },
  terms: [
    { key: 'real', label: 'Only the real stuff', desc: 'Off the boat, with the seals on. The dentist buys six cases and says it is for the patients.', take: 0.05, heat: 1.1, gain: 1 },
    { key: 'water', label: 'Cut it', desc: 'One bottle goes in and three come out. The colour is tea.', take: 0.17, loss: 1.6 },
  ],
  steps: [
    ['A hidden cellar', 420, 'You move the third barrel. It is not a barrel.', 'Put a load by until the price is up', 'acumen', '$.7', '$-.2', 'You sat on two hundred cases till the cold came, and then everybody wanted to be warm.', 'It was a wet month. Two hundred labels came off in the night, and nobody can say now which was the gin.'],
    ['Your own still', 780, 'Copper, in the washroom of a house where nobody washes.', 'Run it through the night', 'nerve', '$1 h3', 'h8', 'It ran until six and didn\'t blow up. There\'s a cat next door that has been asleep for two days.', 'It went up like a church. Nobody was hurt, and it rained plums as far as the avenue.'],
    ['A boat', 1300, 'Forty foot, two aeroplane engines, and a captain who can\'t swim.', 'Meet the ship outside the limit', 'nerve', '$1.6 h3', '$-.5 h7', 'You came in with no lights and the good Scotch, past a cutter that was looking for somebody slower.', 'The fog lifted. Sixty cases are on the bottom, and the captain has learned to swim.'],
  ],
  over: ({ place, street, next }) => `The night Repeal came in, they poured the last of the bonded stock at ${place} down the drain on ${street}, because it was cheaper than paying the tax on it. ${next ? `By spring it was running ${next}.` : 'By spring it was just a place again.'}`,
});

export const hijacking = new Goods({
  key: 'hijacking', label: 'hijacking and fencing', from: 1920, to: 2019,
  blurb: 'Trucks off the piers and later the airfield. It needs men on the inside.',
  is: ['trucks', 'strikable'], unions: ['longshore', 'drivers'], uses: ['dock', 'coldroom'], minds: ['wheelman'],
  hosts: ['pier', 'garage', 'warehouse'],
  income: 520, heat: 3.5, street: 0, spiky: true, standing: -1, rough: true,
  taste: { crew: 1.6 },
  season: { up: [9, 10, 11], down: [1, 2, 3], n: 0.14, line: 'Before Christmas, every truck has something worth having.' },
  terms: [
    { key: 'order', label: 'Steal to order', desc: 'They tell you the size and the colour. You have had complaints about a hem.', take: -0.03, heat: 0.78, gain: 1 },
    { key: 'all', label: 'Take whatever rolls', desc: 'Tuesday it was furs. Wednesday it was nine hundred left shoes.', take: 0.14, heat: 1.25 },
  ],
  steps: [
    ['A friend in dispatch', 360, 'He eats lunch with the timetable open.', 'Find out what is on the road tonight', 'cunning', '$.7 s1', '$-.2', 'Silk stockings, on the shore road, with a driver who stops for pie.', 'Eleven tons of gravel. The boys had it unhitched before anybody looked.'],
    ['A barn upstate', 600, 'There is a cow in the front of it, for the look of the thing.', 'Leave a load till nobody is looking', 'discretion', '$.6 h-6', '$-.3', 'Three weeks in the straw and the police had stopped asking. The cow has been wearing a mink.', 'The farmer\'s wife opened a crate. The whole valley has a new toaster.'],
    ['A driver who gets lost', 900, 'He is robbed twice a year and has a letter from his employer thanking him.', 'Let him be robbed again', 'presence', '$1.4 h4', 'h8', 'He had his hands up before you had your hat down. He told them there were nine of you, with accents.', 'It was his day off. The man who was driving had been in the marines.'],
  ],
});

export const docks = new Goods({
  key: 'docks', label: 'the docks', from: 1920, to: 1975,
  blurb: 'Theft, kickbacks and the shape-up. Nothing moves without the longshore local.',
  is: ['waterfront', 'strikable'], unions: ['longshore'], uses: ['dock', 'coldroom'], minds: ['muscle', 'inside'],
  hosts: ['pier', 'union_hall'], needs: (at) => at.docks,
  income: 560, heat: 1.6, street: 0, standing: 0, rough: true,
  taste: { crew: 1.6 },
  season: { up: [8, 9, 10], down: [0, 1, 2], n: 0.12, line: 'The ships come in heavy before Christmas, and half empty after it.' },
  terms: [
    { key: 'fair', label: 'A fair shape-up', desc: 'Men get picked because it is their turn. Some of them cried about it.', take: -0.05, heat: 0.8, gain: 1.2 },
    { key: 'pick', label: 'Pay to be picked', desc: 'A toothpick behind the ear means he has paid. The hatter sells toothpicks now.', take: 0.13, heat: 1.15, loss: 1 },
  ],
  steps: [
    ['A friendly checker', 340, 'He has a pencil and bad eyesight.', 'Have him count again', 'presence', '$.6', 'h4', 'Four hundred bags of coffee went by him and he made it three hundred and sixty. He apologised for his arithmetic.', 'There was a new man standing next to him, with spectacles.'],
    ['A crate that is not on the list', 720, 'It is in every ship, near the back, with a chalk mark like a fish.', 'Bring one in', 'discretion', 'q.9 s1', 'h7', 'It went down the gangway between a piano and a priest. You didn\'t ask what was in it, and were thanked for that.', 'The customs man sat down on it to eat his sandwich.'],
    ['The word on who works', 1000, 'Two hundred men stand in a half circle at eight, and look at you.', 'Pick the gangs for the month', 'presence', '$.8 r4 f2', 'r-5', 'You took the ones with children first. The rest saw you do it, and they\'ll wait for tomorrow.', 'You took the ones who\'d paid. A man with a hook asked what the others were supposed to eat.'],
  ],
});

export const blackmarket = new Goods({
  key: 'blackmarket', label: 'the black market', from: 1942, to: 1946,
  blurb: 'Ration stamps and gasoline while the boys are overseas.',
  is: [], uses: ['dock', 'coldroom', 'press'], minds: ['inside'],
  hosts: ['warehouse', 'garage', 'storefront'],
  income: 1100, heat: 1, street: 0, standing: 0,
  season: null,
  terms: [
    { key: 'round', label: 'A bit for everybody', desc: 'Half a pound of butter each, and the widow Rosen gets hers first.', take: -0.05, heat: 0.75, gain: 1.4 },
    { key: 'dear', label: 'To whoever pays most', desc: 'Four tyres went for the price of the car.', take: 0.15, heat: 1.2, loss: 1 },
  ],
  steps: [
    ['A drawer of stamps', 300, 'Red ones for meat, blue ones for tins.', 'Trade them on the stairs', 'cunning', '$.6 r1', 'h5', 'You swapped sugar for tyres and tyres for a side of beef. You\'ve ended up with more sugar than you started with.', 'The lady wanted to know where a man your age had got so much butter, and why he wasn\'t in uniform.'],
    ['A butcher who works nights', 560, 'The cow comes in by the side door, walking.', 'Fill the ice boxes on the street', 'presence', '$.6 r4', 'h5 r-1', 'There was a roast in every oven on the block that Sunday. You could smell it from the church, and people left early.', 'It turned out to be a horse. Most people had already said how good it was.'],
    ['A friend on the ration board', 900, 'He signs what he is given.', 'Get a warehouse written off as spoiled', 'acumen', '$1.4 s2', 'h8', 'Nine thousand tins of peaches were condemned on the Tuesday. By the Friday they\'d recovered.', 'He signed it, and then he went home and told his wife, who has two boys in the Pacific.'],
  ],
});

export const narcotics = new Goods({
  key: 'narcotics', label: 'narcotics', from: 1950, to: 2019,
  blurb: 'Enormous money. It splits families and brings the federal government to the door.',
  is: ['drugs'], uses: ['private'], minds: ['fixer', 'eyes'],
  hosts: ['bar', 'nightclub', 'storefront', 'pier', 'warehouse'], needs: (at) => at.powder,
  income: 1900, heat: 7, street: -4, standing: -3.5, rough: true,
  taste: { gang: 1.8 },
  season: null,
  terms: [
    { key: 'few', label: 'Six buyers, no strangers', desc: 'You have met all their mothers.', take: -0.05, heat: 0.7, gain: 0.7 },
    { key: 'corner', label: 'Sell it on the corner', desc: 'Boys on bicycles. It never stops, and neither do the cars going round the block.', take: 0.2, heat: 1.3, loss: 0.8 },
  ],
  steps: [
    ['A quiet flat', 700, 'The neighbours think that a pianist lives there.', 'Move the kitchen before anybody knocks', 'discretion', 'h-12', 'h6', 'You were out by four with the scales in a pram. They knocked at six, and met a pianist.', 'You moved it in daylight, past a patrolman who held the door.'],
    ['A chemist', 1300, 'He was expelled from two universities, and he is very clean.', 'Stretch a batch', 'cunning', 'q1.3 h4 r-3', 'h8 r-5', 'One became three. He explained how at great length, and you watched the door.', 'Two people died of it on the one street. Somebody has left a candle at your door.'],
    ['Your own connection', 2200, 'A man abroad with a flower farm and no telephone.', 'Send for a shipment', 'nerve', 'q2.2 h7 r-4', 'q-1 h12', 'It came in the frames of eleven oil paintings, all of the same harbour. You\'ve kept one.', 'The harbour was full of men in windbreakers. You drove past, very slowly, like somebody who likes boats.'],
  ],
});

export const garment = new Goods({
  key: 'garment', label: 'the garment trucks', from: 1920, to: 1995,
  blurb: 'Nothing leaves the cutting rooms unless one of our trucks carries it.',
  is: ['strikable'], uses: ['dock'], minds: ['inside', 'fixer'],
  hosts: ['garage', 'warehouse', 'yard'], needs: (at) => at.wealth >= 2,
  income: 560, heat: 0.6, street: 0, standing: 0,
  season: { up: [1, 2, 7, 8], down: [5, 10, 11], n: 0.14, line: 'Two seasons a year, and everything is late for both.' },
  terms: [
    { key: 'time', label: 'Be on time', desc: 'The racks are at the store when it opens. A buyer telephoned to ask what was wrong.', take: -0.04, heat: 0.9, gain: 1.3 },
    { key: 'dozen', label: 'Lose one in every dozen', desc: 'Eleven coats arrive. The twelfth is at a christening.', take: 0.12, heat: 1.05, loss: 1 },
  ],
  steps: [
    ['A key to the freight lift', 320, 'Nothing goes down unless the lift does.', 'Have it out of order before Easter', 'nerve', '$.7 f2', 'r-2', 'Four thousand dresses on the ninth floor, and Easter on Sunday. He paid by the floor.', 'They carried them down the stairs. Two hundred girls in a line, singing.'],
    ['A cutting room upstairs', 640, 'The same dress as next door, a week before next door.', 'Copy the window on the avenue', 'cunning', '$.8 p2', '$-.3', 'It was in the window on Monday for sixty dollars and on your rail on Thursday for eight. You couldn\'t tell them apart, except in the rain.', 'It rained.'],
    ['Both sides of the table', 1100, 'The bosses pay you for quiet and so does the union.', 'Settle a dispute you started', 'presence', '$1.3 s1', 'r-4 h4', 'They shook hands across you, and each of them thanked you afterwards in a different corridor.', 'They got talking while you were in the washroom, and compared what they\'d paid.'],
  ],
});

export const airport = new Goods({
  key: 'airport', label: 'airfield cargo', from: 1948, to: 2019,
  blurb: 'Furs, cash and watches come in on the night freight at Harrow Field. Some of it goes missing between the plane and the truck.',
  is: ['strikable'], uses: ['dock', 'coldroom'], minds: ['inside'],
  hosts: ['warehouse', 'garage'],
  income: 680, heat: 2.2, street: 0, standing: 0, spiky: true,
  season: { up: [9, 10, 11], down: [1, 2, 3], n: 0.14, line: 'Furs fly in the autumn.' },
  terms: [
    { key: 'paper', label: 'Only what is not on paper', desc: 'If it is not on the manifest, nobody has to miss it.', take: -0.03, heat: 0.7, gain: 0.8 },
    { key: 'pallet', label: 'Take the whole pallet', desc: 'It came off the plane at two, and the driver signed for it with a flourish.', take: 0.15, heat: 1.28 },
  ],
  steps: [
    ['A set of overalls', 380, 'They say AIR FREIGHT on the back, and they fit anybody.', 'Walk out with something', 'nerve', '$.7 h2', 'h6', 'You carried it past four men and one of them got the gate for you.', 'It was a crate of live lobsters. They got the gate for you too, and stood well back.'],
    ['A clerk with the manifests', 760, 'She types it all in triplicate, and you have the third.', 'Pick the flight', 'cunning', '$1.1 h3', 'h7', 'Watches, from Geneva. They were still telling the time there.', 'The manifest said furs. It was a man called Furs, a big fellow, and he wanted a taxi.'],
    ['The night shift', 1500, 'All nine of them, and the man who guards them.', 'Lose a whole pallet', 'nerve', '$2 h6', 'h11', 'It was there at two and at three it wasn\'t. Nine men swore that they\'d never seen it, and two of them were wearing it.', 'Somebody had put a new man on. He was a very good actor, and he had a badge in his sock.'],
  ],
});

export const chop = new Goods({
  key: 'chop', label: 'a chop shop', from: 1930, to: 2019,
  blurb: 'A car goes in on Tuesday and comes out on Thursday as four doors, an engine and a set of wheels.',
  is: [], uses: ['dock'], minds: ['wheelman'],
  hosts: ['garage', 'yard'],
  income: 380, heat: 1.4, street: 0, standing: -0.6, rough: true,
  season: null,
  terms: [
    { key: 'parts', label: 'Parts to honest garages', desc: 'Eleven mechanics swear by you. They have an idea, and they keep it to themselves.', take: -0.03, heat: 0.8, gain: 1.2 },
    { key: 'whole', label: 'New numbers, whole cars', desc: 'It went in green and it came out a different green.', take: 0.15, heat: 1.25 },
  ],
  steps: [
    ['A night crew', 340, 'Four boys who can strip a sedan before it has cooled.', 'Work through till morning', 'acumen', '$.6 h2', 'h5', 'Seven went in and there was nothing left by breakfast but a St Christopher. You\'ve got him on the shelf.', 'They did seven. One was the priest\'s, and he\'d only gone in for matches.'],
    ['Clean papers', 580, 'A man in the licence office who believes whatever is typed.', 'Bring a dead car back to life', 'cunning', '$.8', 'h5', 'It drowned in a river in Ohio, and it\'s been in one careful lady\'s garage since.', 'The number belonged to a hearse.'],
    ['Stolen to order', 1000, 'You get a colour and a telephone number.', 'Find the car on the card', 'nerve', '$1.4 h4', 'h9', 'He\'d asked for burgundy with the cream leather. It was outside the opera with the engine warm.', 'It was outside the opera. So was the deputy mayor, who\'d come back for his gloves.'],
  ],
});

export const fish = new Goods({
  key: 'fish', label: 'the fish market', from: 1920, to: 2005,
  blurb: 'Every crate unloaded at the market pays a nickel to the men in the white coats.',
  is: [], uses: ['dock', 'coldroom'], minds: ['inside'],
  hosts: ['pier', 'warehouse'], needs: (at) => at.docks,
  income: 360, heat: 0.4, street: 0, standing: 0.8,
  season: { up: [1, 2, 3], down: [6, 7, 8], n: 0.18, line: 'Forty days of Lent, and then the summer, when nobody wants to stand near it.' },
  terms: [
    { key: 'ice', label: 'Plenty of ice', desc: 'You can smell the difference from the bridge. The restaurants send a boy at four in the morning.', take: -0.03, wear: 0.85, gain: 1.2 },
    { key: 'thumb', label: 'A thumb on the scale', desc: 'It is a big thumb. It has its own line in the takings.', take: 0.11, loss: 0.9 },
  ],
  steps: [
    ['Your own scales', 260, 'They are honest to within a pound, in one direction.', 'Weigh the morning in', 'acumen', '$.6', 'r-2', 'It was a very light tuna when you bought it. It put on forty pounds crossing the floor.', 'A fishwife weighed the tuna, and then she weighed your thumb.'],
    ['The ice', 480, 'There is only one ice house, and now you have the key of it.', 'Let it run short in August', 'nerve', '$.9 f2 r-1', 'r-3', 'By noon they\'d have paid for it by the spoon.', 'By noon you could smell it from the bridge, and so could the Board of Health.'],
    ['A belly full of something', 800, 'It is a big fish, and it has been sewn up again.', 'Bring in a swordfish', 'discretion', 'q1.1 h2', 'h8', 'It lay on the ice all morning with a price on it, and nobody asked why it cost nine hundred dollars.', 'Somebody bought it. She was having people over.'],
  ],
});

export const cigarettes = new Goods({
  key: 'cigarettes', label: 'untaxed cigarettes', from: 1950, to: 2019,
  blurb: 'Trucks up from the south with no tax stamps on the cartons, and a quarter a pack in it for everybody.',
  is: [], uses: ['dock', 'press'], minds: ['inside', 'eyes'],
  behind: ['Cartons with no stamp on them', 'They sell themselves. They only want a shelf, and a curtain.'],
  hosts: ['warehouse', 'storefront', 'garage', 'candy_store'],
  income: 520, heat: 1, street: 0, standing: 0,
  season: null,
  terms: [
    { key: 'corner', label: 'A carton at a time', desc: 'The barber, the super, the nurse on nights. They all know the knock.', take: -0.02, heat: 0.75, gain: 1.1 },
    { key: 'lorry', label: 'By the truckload', desc: 'Forty cases to a man from out of town who does not smoke.', take: 0.14, heat: 1.22, loss: 0.4 },
  ],
  steps: [
    ['A stamp press', 420, 'It is the same stamp the state uses, with a slightly happier Indian.', 'Stamp a truckload', 'discretion', '$.7', 'h5', 'Sixty thousand packets, and your thumb is blue. The state has never collected so much of nothing.', 'The state changed the colour on the first of the month.'],
    ['A run down south', 640, 'A mattress in the cab, and two drivers who do not speak.', 'Send three trucks at once', 'nerve', '$1 h2', '$-.4 h4', 'All three came up the coast with the windows down. They\'d brought you a ham.', 'Two came back. The third is in Virginia, explaining.'],
    ['Every machine in the borough', 1000, 'You fill them, so you know what everybody smokes.', 'Undercut the shops', 'acumen', '$1.2 p2', 'r-3', 'A nickel cheaper, and nobody asked how. The bishop\'s housekeeper buys two cartons.', 'The shopkeepers came to see you together. They\'d elected the smallest one to talk.'],
  ],
});

export const counterfeit = new Goods({
  key: 'counterfeit', label: 'counterfeit money', from: 1920, to: 2019,
  blurb: 'Twenties printed in a basement. The Secret Service takes it personally.',
  is: [], uses: ['press'], minds: ['mechanic'],
  hosts: ['storefront', 'warehouse'],
  income: 480, heat: 2.6, street: 0, spiky: true, standing: -1.2,
  season: { up: [10, 11, 7], down: [0, 1, 2], n: 0.14, line: 'A busy till doesn\'t look at a twenty.' },
  terms: [
    { key: 'fine', label: 'Only the good plates', desc: 'He burns three sheets for each one he keeps. The President looks well.', take: -0.05, heat: 0.65, gain: 0.8 },
    { key: 'bulk', label: 'Run the press all night', desc: 'By Thursday the President has a moustache.', take: 0.17, heat: 1.35, loss: 0.5 },
  ],
  steps: [
    ['Better paper', 460, 'It has the little red and blue hairs in it.', 'Pass a batch at the track', 'nerve', '$.8 h3', 'h7', 'You bet it on favourites, and got it back in real ones. It\'s the most honest day\'s work you\'ve done.', 'The man at the window held one up to the light, and then he held you up to it.'],
    ['An engraver', 900, 'He went blind doing the hair on the last one, and has got better.', 'Print a new plate', 'discretion', '$1.2 h3', '$-.4', 'He\'s made the old president look a little like you. Only around the eyes.', 'He\'d spelled "United" with an I. There are nine thousand of them.'],
    ['A buyer in another country', 1500, 'He pays thirty cents on the dollar, and he pays in gold.', 'Ship the lot', 'cunning', 'q1.8 h4', 'h10', 'It went out in a coffin with a brass plate, and a widow in black who asked for a receipt.', 'He sent a man to look at it. The man had very good shoes for somebody who said he was a sailor.'],
  ],
});
