// What each trade can become: three things built one on top of the other, and one special room for each kind of place. None of them
// adds to the take by itself. Each one opens a piece of work the player can do once in a while (corner/works.ts).
//
// A row: label, cost, what it is, what it lets him do, the skill it goes by, what comes of it, what comes of it when it goes wrong,
// and how each is told. What comes of it is written short: `$` a share of a month's take, `q` the same but kept from the old man,
// `h` heat (minus cools it), `r` respect in the neighbourhood, `f` fear, `s` secrets, `p` the people who come back, `d` how hard it
// is to take.
import type { RacketKind, SkillKey, VenueKind } from '../types';

export type Yield = Partial<Record<'$' | 'q' | 'h' | 'r' | 'f' | 's' | 'p' | 'd', number>>;
export interface Work { label: string; cost: number; desc: string; act: string; skill: SkillKey; good: Yield; bad: Yield; won: string; lost: string }
const y = (t: string): Yield => Object.fromEntries(t.split(' ').filter(Boolean).map((x) => [x[0], Number(x.slice(1))]));
type Row = [string, number, string, string, SkillKey, string, string, string, string];
const W = ([label, cost, desc, act, skill, good, bad, won, lost]: Row): Work => ({ label, cost, desc, act, skill, good: y(good), bad: y(bad), won, lost });

const ROWS: Record<RacketKind, Row[]> = {
  gambling: [
    ['A count room', 380, 'A table behind a door with no handle on the outside.', 'Count it yourself for a night', 'acumen', '$.4 s1', 'h2', 'You counted till five with your sleeves rolled up. There was a roll of twenties taped under the table, and nobody in the room had ever seen it before.', 'You counted till five and it was all there. The dealers have been very polite to you since, and one has given notice.'],
    ['The high table', 700, 'Eight chairs, green cloth, and a man who only pours.', 'Seat the furrier and his friends', 'presence', '$.9 p4', '$-.5', 'The furrier lost for six hours and thanked you on the way out. He has asked if Thursdays are always like this.', 'The furrier had the best night of his life. He tipped the coat girl a hundred dollars of your money.'],
    ['The skim', 900, 'It comes off the top, before there is a top.', 'Take a little before it is counted', 'cunning', 'q1.1 s2', 'h8 r-1', 'It went out in a violin case. The boy who carried it can play the violin, in case anybody asked.', 'One of the counters can count. He hasn\'t said anything, and he\'s been saying it to everybody.'],
  ],
  bookmaking: [
    ['A wire room', 340, 'Six telephones and a blackboard over a shoe shop.', 'Take the big Saturday', 'acumen', '$.5', '$-.4', 'Every telephone rang until the last race. You wiped the board yourself, and it took two cloths.', 'The favourite came in, and so did the second favourite. You paid out until the drawer was wood.'],
    ['A man at the finish', 620, 'He has a pair of field glasses and a cousin at the exchange.', 'Hear it four minutes early', 'cunning', '$.9 s1', 'h6', 'Four minutes is a long time. You laid it off in three other towns before the horse had cooled down.', 'The line went dead at the turn. Somebody at the exchange was listening, and he breathes through his mouth.'],
    ['A fighter who owes you', 950, 'A middleweight with good hands and a sick brother.', 'Ask him to lie down in the sixth', 'presence', '$1.4 s2 r-1', '$-.6 r-2', 'He lay down in the sixth. He did it well, one knee first, looking for a mouthpiece he still had in.', 'He forgot. He hit the other boy so hard that the hat of a man in row four came off, and it was your hat.'],
  ],
  loansharking: [
    ['The debt book', 260, 'A school exercise book. The names are in pencil and the numbers are in ink.', 'Go through the late ones', 'acumen', '$.5', 'r-1', 'Nine were late and seven of them had it on them. It\'s wonderful what people find in a coat.', 'Nine were late. You heard about three operations, a flood and a dead horse, and came home with eleven dollars.'],
    ['A collector', 540, 'He is large and he is sorry to bother you.', 'Send him round at supper time', 'nerve', '$.8 f3', 'h5 r-3', 'He sat down at four tables and was offered food at all of them. Everybody paid, and he has put on weight.', 'He leaned on a door and it fell in. There was a christening behind it.'],
    ['Another man\'s business', 880, 'He put it up against the loan. It has his father\'s name on the window.', 'Buy on his credit and sell out the back', 'cunning', '$1.5 h3 r-4 f2', 'h8 r-3', 'Forty cases of olive oil went in the front and out the back, and never touched the floor. The wholesaler will send his first letter in March.', 'The wholesaler came in person, with his son. The son went to school with a policeman.'],
  ],
  protection: [
    ['A card for the window', 180, 'It says that the shop supports a charity. Nobody has asked which.', 'Walk the round yourself', 'presence', '$.3 r3', 'r-2', 'You went to every shop and asked after every mother. The baker gave you the end of a loaf and wouldn\'t take the nickel.', 'You got the names of two of the mothers wrong, and one of them is dead.'],
    ['A quick pair of boys', 420, 'They can be anywhere in the neighbourhood in four minutes, on bicycles.', 'Catch whoever is robbing them', 'nerve', 'r5 f2 d3', 'h5', 'It was two lads from over the river. The pharmacist got his cash drawer back, with more in it than was taken.', 'They caught a man running. He was running for a tram.'],
    ['The merchants\' association', 760, 'It has a letterhead and a dinner. You are the treasurer.', 'Hold the annual dinner', 'presence', '$.9 r3 s1', '$-.4', 'Ninety plates at ten dollars, and the speeches were short. The tailor cried and paid for two years.', 'Ninety plates, and forty people. The rest had colds, all on the one street.'],
  ],
  numbers: [
    ['A bank of your own', 320, 'A strongbox and a widow who has never once been wrong.', 'Hold the bets instead of laying them off', 'nerve', '$.7', '$-.6', 'Four hundred people dreamed about fish, and the number wasn\'t the one for fish.', 'Everybody on the block had dreamed of the same dead uncle, and the dead uncle came in.'],
    ['Runners on every stair', 480, 'Eleven boys and a grandmother. The grandmother is quickest.', 'Ask them what they have heard', 'discretion', 's3 r1 d2', 'h3', 'A boy who goes up every stair hears through every door. You know who\'s behind with the rent now, and who isn\'t home on Tuesdays.', 'One of them told his teacher what he does after school. She has asked to see his father, and he said that was you.'],
    ['A dream book', 640, 'Printed on yellow paper. Every dream has a number, and you wrote it.', 'Put out a new edition', 'cunning', '$.9 p3', 'r-2', 'You gave falling teeth a number that nobody has hit since the war. Everybody\'s teeth are falling out.', 'The priest preached against it, by name and by page.'],
  ],
  bootlegging: [
    ['A hidden cellar', 420, 'You move the third barrel. It is not a barrel.', 'Put a load by until the price is up', 'acumen', '$.7', '$-.2', 'You sat on two hundred cases till the cold came, and then everybody wanted to be warm.', 'It was a wet month. Two hundred labels came off in the night, and nobody can say now which was the gin.'],
    ['Your own still', 780, 'Copper, in the washroom of a house where nobody washes.', 'Run it through the night', 'nerve', '$1 h3', 'h8', 'It ran until six and didn\'t blow up. There\'s a cat next door that has been asleep for two days.', 'It went up like a church. Nobody was hurt, and it rained plums as far as the avenue.'],
    ['A boat', 1300, 'Forty foot, two aeroplane engines, and a captain who can\'t swim.', 'Meet the ship outside the limit', 'nerve', '$1.6 h3', '$-.5 h7', 'You came in with no lights and the good Scotch, past a cutter that was looking for somebody slower.', 'The fog lifted. Sixty cases are on the bottom, and the captain has learned to swim.'],
  ],
  hijacking: [
    ['A friend in dispatch', 360, 'He eats lunch with the timetable open.', 'Find out what is on the road tonight', 'cunning', '$.7 s1', '$-.2', 'Silk stockings, on the shore road, with a driver who stops for pie.', 'Eleven tons of gravel. The boys had it unhitched before anybody looked.'],
    ['A barn upstate', 600, 'There is a cow in the front of it, for the look of the thing.', 'Leave a load till nobody is looking', 'discretion', '$.6 h-6', '$-.3', 'Three weeks in the straw and the police had stopped asking. The cow has been wearing a mink.', 'The farmer\'s wife opened a crate. The whole valley has a new toaster.'],
    ['A driver who gets lost', 900, 'He is robbed twice a year and has a letter from his employer thanking him.', 'Let him be robbed again', 'presence', '$1.4 h4', 'h8', 'He had his hands up before you had your hat down. He told them there were nine of you, with accents.', 'It was his day off. The man who was driving had been in the marines.'],
  ],
  docks: [
    ['A friendly checker', 340, 'He has a pencil and bad eyesight.', 'Have him count again', 'presence', '$.6', 'h4', 'Four hundred bags of coffee went by him and he made it three hundred and sixty. He apologised for his arithmetic.', 'There was a new man standing next to him, with spectacles.'],
    ['A crate that is not on the list', 720, 'It is in every ship, near the back, with a chalk mark like a fish.', 'Bring one in', 'discretion', 'q.9 s1', 'h7', 'It went down the gangway between a piano and a priest. You didn\'t ask what was in it, and were thanked for that.', 'The customs man sat down on it to eat his sandwich.'],
    ['The word on who works', 1000, 'Two hundred men stand in a half circle at eight, and look at you.', 'Pick the gangs for the month', 'presence', '$.8 r4 f2', 'r-5', 'You took the ones with children first. The rest saw you do it, and they\'ll wait for tomorrow.', 'You took the ones who\'d paid. A man with a hook asked what the others were supposed to eat.'],
  ],
  blackmarket: [
    ['A drawer of stamps', 300, 'Red ones for meat, blue ones for tins.', 'Trade them on the stairs', 'cunning', '$.6 r1', 'h5', 'You swapped sugar for tyres and tyres for a side of beef. You\'ve ended up with more sugar than you started with.', 'The lady wanted to know where a man your age had got so much butter, and why he wasn\'t in uniform.'],
    ['A butcher who works nights', 560, 'The cow comes in by the side door, walking.', 'Fill the ice boxes on the street', 'presence', '$.6 r4', 'h5 r-1', 'There was a roast in every oven on the block that Sunday. You could smell it from the church, and people left early.', 'It turned out to be a horse. Most people had already said how good it was.'],
    ['A friend on the ration board', 900, 'He signs what he is given.', 'Get a warehouse written off as spoiled', 'acumen', '$1.4 s2', 'h8', 'Nine thousand tins of peaches were condemned on the Tuesday. By the Friday they\'d recovered.', 'He signed it, and then he went home and told his wife, who has two boys in the Pacific.'],
  ],
  construction: [
    ['Men who are not there', 520, 'Eleven names on the payroll. Two of them are the same man and one is a dog.', 'Pay the ghosts', 'acumen', '$.6', 'h5', 'Eleven envelopes, and you signed for all of them. The dog has been made foreman.', 'A man from the city wanted to meet them. You introduced him to your cousins, one after another, in different hats.'],
    ['The low bid', 940, 'Five sealed envelopes, all in the one handwriting.', 'Decide whose turn it is', 'cunning', '$1 s2', 'h6 r-1', 'Everybody bid high but one. It was read out in public by a man who\'d had it for a week.', 'Somebody\'s nephew sent in a real one. It was cheaper, and he could do the work.'],
    ['The power to stop a site', 1500, 'You make one call and the concrete goes hard in the trucks.', 'Stop one, and wait for the telephone', 'nerve', '$1.6 f3 h3', 'h8 r-2', 'It was quiet for a day and a half. Then he rang, and you could hear thirty trucks behind him, turning.', 'He rang the newspaper instead. There\'s a photograph of a hole, and your name underneath.'],
  ],
  carting: [
    ['A map of the routes', 400, 'Every bin in the borough, coloured in.', 'Trade a street with the next company', 'acumen', '$.6', '$-.2', 'You gave them the hospital and took nine restaurants. Nobody wants a hospital.', 'You took nine restaurants. Six of them have closed.'],
    ['A heavy thumb', 640, 'It is somebody else\'s rubbish, and it weighs whatever you say.', 'Weigh the big customers again', 'cunning', '$.9', 'r-2 h3', 'The department store has been throwing out eleven tons a week. It was as surprised as anybody.', 'The hotel has bought its own scale, and the porter stands on it when your truck comes.'],
    ['A hole in the ground', 1100, 'Out by the marsh. It takes anything, and it doesn\'t ask what.', 'Bury something for a chemical company', 'discretion', 'q1.4 h2 r-2', 'h9 r-4', 'Forty drums, at night, with the lids on. The birds have gone somewhere else.', 'It came up again in the spring, and it was purple.'],
  ],
  narcotics: [
    ['A quiet flat', 700, 'The neighbours think that a pianist lives there.', 'Move the kitchen before anybody knocks', 'discretion', 'h-12', 'h6', 'You were out by four with the scales in a pram. They knocked at six, and met a pianist.', 'You moved it in daylight, past a patrolman who held the door.'],
    ['A chemist', 1300, 'He was expelled from two universities, and he is very clean.', 'Stretch a batch', 'cunning', 'q1.3 h4 r-3', 'h8 r-5', 'One became three. He explained how at great length, and you watched the door.', 'Two people died of it on the one street. Somebody has left a candle at your door.'],
    ['Your own connection', 2200, 'A man abroad with a flower farm and no telephone.', 'Send for a shipment', 'nerve', 'q2.2 h7 r-4', 'q-1 h12', 'It came in the frames of eleven oil paintings, all of the same harbour. You\'ve kept one.', 'The harbour was full of men in windbreakers. You drove past, very slowly, like somebody who likes boats.'],
  ],
  labour: [
    ['A desk at the local', 420, 'It has your cousin\'s name on it, and his hat, and never him.', 'Fix the vote for steward', 'cunning', 's2 r-1 $.3', 'r-3', 'Three hundred voted. There are two hundred and forty in the local.', 'They asked to see the box. It was a good box, but it had been a cake\'s.'],
    ['A tap to turn', 800, 'You can have them out by noon and back by supper.', 'Threaten a strike', 'nerve', '$1 f2', 'h5 r-2', 'You told him that the men were very upset. They were eating their lunch at the time, but they looked upset by three.', 'He said to go ahead. Then you had to tell the men, and the men had rent due.'],
    ['The pension fund', 1600, 'Forty years of other people\'s Fridays.', 'Lend some of it to a friend', 'acumen', 'q1.7 s2 h3', 'h10 r-4', 'It\'s been lent to a hotel in the desert. The hotel hasn\'t been built, and is already doing very well.', 'A widow came to ask about her cheque. She came with a lawyer, and he\'s her son.'],
  ],
  fraud: [
    ['A company with a nice name', 500, 'It has a brass plate and a telephone that rings in a laundry.', 'Sell shares in it', 'presence', '$.8 h2', 'h6', 'You sold nine thousand shares in a gold mine to a room full of dentists. One of them asked to see the gold, and you showed him your tooth.', 'One of the dentists had a brother at the exchange.'],
    ['A chain of paper', 900, 'Six firms that sell the same fuel to one another, and one that has moved to Panama.', 'Lose the tax on a tanker', 'acumen', '$1.2 h3', 'h8', 'By the time that it reached the pump it had belonged to nine people, and none of them had paid.', 'They found Panama. It was a post box over a barber\'s.'],
    ['A room of telephones', 1700, 'Forty young men in ties, standing on chairs.', 'Ring everybody\'s grandmother', 'presence', '$1.8 h5 r-3', 'h11 r-3', 'They sold it up all morning and you sold out at noon. Forty young men have bought forty cars, all red.', 'One of the grandmothers kept a boy talking for an hour, while her nephew traced it.'],
  ],
  realestate: [
    ['A friendly surveyor', 480, 'He can find a crack in anything.', 'Buy a house that is falling down', 'cunning', '$.7', '$-.3', 'He found eleven cracks. You bought it on Monday, and by Wednesday there was only the one.', 'He was right about the cracks.'],
    ['A tenants\' agent', 760, 'He plays the trumpet, and he starts at four.', 'Empty a building', 'nerve', '$1.1 r-4 f2', 'r-5 h4', 'They were out by the end of the month. The last was an old lady who said the trumpet had been getting better.', 'They\'ve formed a committee. They\'ve hired a drummer.'],
    ['A man at the zoning board', 1500, 'He has a map and a rubber.', 'Move a line on the map', 'presence', '$1.7 s2', 'h7', 'It was a park until ten past four. Now it\'s eleven storeys with a doorman.', 'Somebody\'s mother is buried in it.'],
  ],
  vending: [
    ['A van and a wrench', 240, 'The machines break down when yours are not in them.', 'Go round the bars with a new model', 'presence', '$.5 p2', 'r-2', 'You put in fourteen. In four places there was one already, and it had been unlucky on the stairs.', 'A barman showed you a letter from somebody else\'s company. It was very well written, and he had a black eye.'],
    ['The records that get played', 460, 'You choose what goes in the box.', 'Make a singer', 'cunning', '$.7 s1', '$-.2', 'He was in every jukebox in the borough by June, and he can\'t sing. He bought you a watch.', 'You had it in every machine for a month. People paid to have it stop.'],
    ['Slugs and a set of keys', 700, 'Nobody has ever known what is really in a machine but the man who empties it.', 'Tell the tax man a small number', 'acumen', 'q.9', 'h7', 'According to the books nobody in the city has bought a candy bar since March.', 'He\'s emptied one himself, with a bucket, and counted it on the pavement.'],
  ],
  garment: [
    ['A key to the freight lift', 320, 'Nothing goes down unless the lift does.', 'Have it out of order before Easter', 'nerve', '$.7 f2', 'r-2', 'Four thousand dresses on the ninth floor, and Easter on Sunday. He paid by the floor.', 'They carried them down the stairs. Two hundred girls in a line, singing.'],
    ['A cutting room upstairs', 640, 'The same dress as next door, a week before next door.', 'Copy the window on the avenue', 'cunning', '$.8 p2', '$-.3', 'It was in the window on Monday for sixty dollars and on your rail on Thursday for eight. You couldn\'t tell them apart, except in the rain.', 'It rained.'],
    ['Both sides of the table', 1100, 'The bosses pay you for quiet and so does the union.', 'Settle a dispute you started', 'presence', '$1.3 s1', 'r-4 h4', 'They shook hands across you, and each of them thanked you afterwards in a different corridor.', 'They got talking while you were in the washroom, and compared what they\'d paid.'],
  ],
  airport: [
    ['A set of overalls', 380, 'They say AIR FREIGHT on the back, and they fit anybody.', 'Walk out with something', 'nerve', '$.7 h2', 'h6', 'You carried it past four men and one of them got the gate for you.', 'It was a crate of live lobsters. They got the gate for you too, and stood well back.'],
    ['A clerk with the manifests', 760, 'She types it all in triplicate, and you have the third.', 'Pick the flight', 'cunning', '$1.1 h3', 'h7', 'Watches, from Geneva. They were still telling the time there.', 'The manifest said furs. It was a man called Furs, a big fellow, and he wanted a taxi.'],
    ['The night shift', 1500, 'All nine of them, and the man who guards them.', 'Lose a whole pallet', 'nerve', '$2 h6', 'h11', 'It was there at two and at three it wasn\'t. Nine men swore that they\'d never seen it, and two of them were wearing it.', 'Somebody had put a new man on. He was a very good actor, and he had a badge in his sock.'],
  ],
  chop: [
    ['A night crew', 340, 'Four boys who can strip a sedan before it has cooled.', 'Work through till morning', 'acumen', '$.6 h2', 'h5', 'Seven went in and there was nothing left by breakfast but a St Christopher. You\'ve got him on the shelf.', 'They did seven. One was the priest\'s, and he\'d only gone in for matches.'],
    ['Clean papers', 580, 'A man in the licence office who believes whatever is typed.', 'Bring a dead car back to life', 'cunning', '$.8', 'h5', 'It drowned in a river in Ohio, and it\'s been in one careful lady\'s garage since.', 'The number belonged to a hearse.'],
    ['Stolen to order', 1000, 'You get a colour and a telephone number.', 'Find the car on the card', 'nerve', '$1.4 h4', 'h9', 'He\'d asked for burgundy with the cream leather. It was outside the opera with the engine warm.', 'It was outside the opera. So was the deputy mayor, who\'d come back for his gloves.'],
  ],
  afterhours: [
    ['A slot in the door', 240, 'An eye looks out. It is a brown eye, and it knows everybody.', 'Let somebody in who can\'t be seen', 'discretion', 's3 p1', 'h4', 'He stayed till five in the corner with his back to the room. You never saw him, and he\'s very grateful that you didn\'t.', 'He had a photographer with him. He thought that they were friends.'],
    ['A band that has finished work', 520, 'They play what they like, after they have played what they are paid for.', 'Keep them till daylight', 'presence', '$.7 p4', 'h5 r-2', 'Nobody danced. They stood on chairs. A man wept, and he was the drummer.', 'The lady upstairs came down in her hairnet, with a pan.'],
    ['Members only', 860, 'A little brass key. People leave them out on the desk, for others to see.', 'Raise the subscription', 'acumen', '$1 s1', 'p-6', 'You doubled it and forty more applied. You turned down a senator, to encourage the others.', 'You doubled it. There\'s a bowl of little brass keys by the door.'],
  ],
  fish: [
    ['Your own scales', 260, 'They are honest to within a pound, in one direction.', 'Weigh the morning in', 'acumen', '$.6', 'r-2', 'It was a very light tuna when you bought it. It put on forty pounds crossing the floor.', 'A fishwife weighed the tuna, and then she weighed your thumb.'],
    ['The ice', 480, 'There is only one ice house, and now you have the key of it.', 'Let it run short in August', 'nerve', '$.9 f2 r-1', 'r-3', 'By noon they\'d have paid for it by the spoon.', 'By noon you could smell it from the bridge, and so could the Board of Health.'],
    ['A belly full of something', 800, 'It is a big fish, and it has been sewn up again.', 'Bring in a swordfish', 'discretion', 'q1.1 h2', 'h8', 'It lay on the ice all morning with a price on it, and nobody asked why it cost nine hundred dollars.', 'Somebody bought it. She was having people over.'],
  ],
  cigarettes: [
    ['A stamp press', 420, 'It is the same stamp the state uses, with a slightly happier Indian.', 'Stamp a truckload', 'discretion', '$.7', 'h5', 'Sixty thousand packets, and your thumb is blue. The state has never collected so much of nothing.', 'The state changed the colour on the first of the month.'],
    ['A run down south', 640, 'A mattress in the cab, and two drivers who do not speak.', 'Send three trucks at once', 'nerve', '$1 h2', '$-.4 h4', 'All three came up the coast with the windows down. They\'d brought you a ham.', 'Two came back. The third is in Virginia, explaining.'],
    ['Every machine in the borough', 1000, 'You fill them, so you know what everybody smokes.', 'Undercut the shops', 'acumen', '$1.2 p2', 'r-3', 'A nickel cheaper, and nobody asked how. The bishop\'s housekeeper buys two cartons.', 'The shopkeepers came to see you together. They\'d elected the smallest one to talk.'],
  ],
  parking: [
    ['A second roll of tickets', 200, 'Same colour, same numbers.', 'Sell the fight twice', 'cunning', '$.6', 'r-2', 'Four hundred cars paid and three hundred are in the book. The other hundred must have flown.', 'Somebody kept his stub, and so did somebody else, and they were in the same space.'],
    ['A boy who looks in glove boxes', 420, 'He never takes anything. He reads.', 'Find out who was in town', 'discretion', 's4', 'h4', 'A letter, a hotel key and a photograph. The car belongs to a man who sits on the parole board.', 'He took something. It was a sandwich, but it was a detective\'s.'],
    ['The corner everybody needs', 900, 'They are putting up a theatre, and it has nowhere to park.', 'Hold out for a better price', 'nerve', '$1.6', '$-.2 r-1', 'He offered, and you told him about your sentimental attachment. He offered again, and it passed.', 'They built the theatre the other way round.'],
  ],
  counterfeit: [
    ['Better paper', 460, 'It has the little red and blue hairs in it.', 'Pass a batch at the track', 'nerve', '$.8 h3', 'h7', 'You bet it on favourites, and got it back in real ones. It\'s the most honest day\'s work you\'ve done.', 'The man at the window held one up to the light, and then he held you up to it.'],
    ['An engraver', 900, 'He went blind doing the hair on the last one, and has got better.', 'Print a new plate', 'discretion', '$1.2 h3', '$-.4', 'He\'s made the old president look a little like you. Only around the eyes.', 'He\'d spelled "United" with an I. There are nine thousand of them.'],
    ['A buyer in another country', 1500, 'He pays thirty cents on the dollar, and he pays in gold.', 'Ship the lot', 'cunning', 'q1.8 h4', 'h10', 'It went out in a coffin with a brass plate, and a widow in black who asked for a receipt.', 'He sent a man to look at it. The man had very good shoes for somebody who said he was a sailor.'],
  ],
};
export const LADDERS = Object.fromEntries(Object.entries(ROWS).map(([k, l]) => [k, l.map(W)])) as Record<RacketKind, Work[]>;

const R = (...r: Row) => W(r);
/** One room for each kind of place, whatever is run out of it. */
export const SPECIAL: Record<VenueKind, Work> = {
  social_club: R('A room swept for wires', 520, 'A man comes on Fridays with a box and an earphone.', 'Talk freely for once', 'cunning', 's3 h-6', 'h3', 'He went over the walls and found one in the clock. You\'ve left it where it is, and you talk to it now about baseball.', 'He said that it was clean, and packed up his box. He\'d parked next to their van.'),
  bar: R('A bottle behind the bottle', 200, 'It has no label. It is for policemen and priests.', 'Pour for the men on the beat', 'presence', 'h-10 s1', 'h2', 'The sergeant had three, and told you which nights he\'d be on the other side of the avenue.', 'The sergeant has taken the pledge. He told you all about it, for two hours, over milk.'),
  candy_store: R('A back room for the boys', 180, 'Comic books, a pinball table, and a view of the whole street.', 'Ask what they have seen', 'presence', 's2 r2 d2', 'r-2', 'There\'s nobody sees more than a boy with nothing to do. They had two number plates for you, and a description of a hat.', 'Two of the mothers have been in. They want to know what you\'re teaching them.'),
  bakery: R('Deliveries nobody searches', 320, 'Who opens a wedding cake?', 'Send something out with the bread', 'discretion', 'q.7 s1', 'h5', 'It crossed the city under eleven dozen rolls. The patrolman who stopped the van took one, and said it was heavy.', 'They sent the wrong box to the wrong address. A bride\'s mother has it.'),
  pier: R('A tide table', 420, 'And a trapdoor, and a rowing boat under it.', 'Send a man out by water', 'nerve', 'h-8 s2', 'h4', 'He went down through the floor with a suitcase, and was in another state for breakfast. He\'ll remember the pier.', 'The tide was out. He\'s all right, but nobody can get the smell off him.'),
  warehouse: R('A false wall', 460, 'The room is nine feet shorter on the inside.', 'Hold something for a friend', 'discretion', '$.6 s1', 'h5', 'They were in there with torches for an hour. One of them leaned on it to light his pipe.', 'One of them had been a carpenter.'),
  garage: R('A car for every occasion', 420, 'A hearse, a taxi, a laundry van, and something fast.', 'Lend one to a man in a hurry', 'cunning', '$.4 s2 h-3', 'h5', 'He took the hearse. People crossed themselves all the way to the state line.', 'He took the taxi, and picked up a fare. He says that he didn\'t like to be rude.'),
  restaurant: R('A back table for sit-downs', 480, 'Round, so that nobody is at the head of it.', 'Lend it to two men who aren\'t speaking', 'presence', 'r2 s3 p2', 'h3 p-3', 'They were speaking by the veal. Each of them told you afterwards how it had gone, and it hadn\'t gone the same way.', 'It lasted until the soup. The soup is still on the wall.'),
  nightclub: R('A singer people come for', 760, 'She is late, she is expensive, and the room goes quiet.', 'Let her sing till two', 'presence', '$.9 p5', '$-.4 p-3', 'She did the slow one at the end, and nobody lit a cigarette. You\'ve been offered money for her, and for the piano.', 'She had a headache. The headache was at your best table with somebody else\'s wife.'),
  laundromat: R('A second till', 380, 'One of them is for the washing.', 'Wash somebody else\'s money', 'acumen', '$.7', 'h5', 'By the books you did nine thousand shirts this week, with four machines. The city has never been so clean.', 'The man from the tax office counted the soap.'),
  union_hall: R('A long bench by the door', 260, 'Men sit on it who want something, and everybody can see who.', 'Hear them all in one afternoon', 'presence', 'r5 s1', 'r-2', 'You got three of them work and one of them teeth. The bench has a shine on it.', 'There were forty, and you got to nine. The other thirty-one walked home together.'),
  yard: R('A dog and a second gate', 240, 'The dog is called Judge. Nobody has seen the second gate and the dog on the same day.', 'Hide something big', 'cunning', '$.5 d4', 'h4', 'It\'s under the gravel, and it\'s a bus. Judge has been sleeping on it.', 'Judge dug it up.'),
  storefront: R('A window that says something else', 220, 'It sells religious goods. They have never sold one.', 'Change what is in the window', 'discretion', 'h-9 r1', 'r-1 h1', 'It\'s been a travel agency since Tuesday. There\'s a poster of Naples, and two detectives have been looking at it.', 'A woman came in and bought a saint. It was the one with the money in it.'),
  track: R('A box with a good view', 700, 'You can see the finish, and everybody can see you.', 'Fill it with the right people', 'presence', '$.7 s2 r1', '$-.4', 'A judge, a jockey and an alderman, and by the last race you knew what each of them was afraid of.', 'The judge brought his wife, and she talked about drains until the last race.'),
};
