// Everything that can be bought, worn, driven, given away and left to somebody. One row for each. Rules ask a thing what it is like
// (`quals`, `show`) and never go by its name. `kit` is what the base game takes it for when it reckons up a night's work.
import type { Sort } from '../types';
import { KEEP } from './keep';
import { MORE } from './more';
import { row, type ThingDef } from './row';
export type { ThingDef };


const coat = row('coat'), suit = row('suit'), hat = row('hat'), watch = row('watch'), ring = row('ring'), room = row('room'), car = row('car'), gun = row('gun'), neck = row('neck'), lapel = row('lapel'), eyes = row('eyes');
const m = { sex: 'm' as const }, f = { sex: 'f' as const };

export const THINGS: ThingDef[] = [
  coat('wool', 'heavy wool overcoat', 18, 2, 'It weighs eleven pounds, and more in the rain.', { quals: ['warm', 'plain'] }),
  coat('raincoat', 'belted raincoat', 22, 2, 'There are four hundred of these on the bridge every morning.', { from: 1925, quals: ['plain'] }),
  coat('camel', 'camel-hair coat', 85, 6, 'It shows every drop of soup from here to the river.', { quals: ['warm', 'fine', 'known'] }),
  coat('collar', 'coat with a fur collar', 260, 11, 'The collar was a beaver, and he had a good life too.', { ...m, to: 1948, quals: ['warm', 'fine', 'known'] }),
  coat('fur', 'fur coat', 340, 12, 'It has its own hook, and nobody else\'s coat may touch it.', { ...f, quals: ['warm', 'fine', 'known'] }),
  coat('leather', 'leather jacket', 30, 2, 'It creaks when you reach for the salt.', { from: 1950, quals: ['known'] }),
  coat('cashmere', 'cashmere overcoat', 420, 9, 'You could fold it up and post it.', { from: 1958, quals: ['fine', 'warm'] }),
  coat('padded', 'padded coat with a stranger\'s name on it', 240, 5, 'The name is on the back, the front and both arms.', { from: 1990, quals: ['warm', 'known'] }),
  coat('pea', 'pea jacket', 14, 1, 'There\'s a tram ticket in the pocket, from a town that you\'ve never been to.', { quals: ['warm', 'plain'] }),
  coat('cape', 'opera cape', 130, 9, 'You need more room to turn round than you\'d think.', { to: 1938, quals: ['fine', 'known'] }),
  coat('raccoon', 'raccoon coat', 210, 9, 'It weighs the same as a boy of ten. A dog has proposed to it.', { to: 1934, quals: ['warm', 'known'] }),
  coat('trench', 'Army trench coat', 26, 3, 'It has a ring on the belt for hanging grenades on. You keep your keys there.', { quals: ['plain', 'warm'] }),
  coat('duffel', 'duffel coat', 30, 2, 'The buttons are made of wood. It makes you look like somebody who reads.', { from: 1947, to: 1980, quals: ['warm', 'plain'] }),
  coat('mink', 'mink down to the floor', 1100, 20, 'Somebody at the next table asked if you were cold. It was July.', { ...f, from: 1926, quals: ['warm', 'fine', 'known'] }),
  coat('car', 'short coat for driving in', 48, 4, 'It was made for people who sit down in the cold.', { from: 1955, to: 1982, quals: ['plain'] }),
  coat('sheepskin', 'sheepskin coat', 120, 7, 'You look like somebody who sells cars to people who sell cars.', { from: 1964, to: 1994, quals: ['warm', 'known'] }),
  coat('longleather', 'leather coat to the knee', 190, 8, 'You can\'t sit down quietly in it, and you don\'t want to.', { from: 1970, quals: ['known'] }),
  coat('tracktop', 'track suit top with stripes', 35, 3, 'You\'ve never run in it. You\'ve eaten a great many sandwiches in it.', { from: 1978, quals: ['plain'] }),
  coat('navy', 'navy overcoat cut for you', 340, 9, 'The tailor put in an extra pocket, and didn\'t ask, and showed you where.', { quals: ['fine', 'warm'] }),

  suit('serge', 'blue serge suit', 24, 3, 'It has been to nine weddings with somebody else in it.', { ...m, to: 1965, quals: ['plain'] }),
  suit('made', 'suit cut for you', 110, 7, 'You were measured twice, and one of the numbers was written down very small.', { ...m, quals: ['fine'] }),
  suit('silk', 'three-piece with a silk lining', 240, 10, 'The lining is scarlet. You\'d have to take the jacket off for anybody to know, and people do.', { ...m, to: 1960, quals: ['fine', 'known'] }),
  suit('shark', 'sharkskin suit', 90, 6, 'It changes colour when you cross the road.', { ...m, from: 1950, to: 1976, quals: ['known'] }),
  suit('wide', 'suit with very wide lapels', 130, 6, 'You turn sideways for some doors.', { ...m, from: 1968, to: 1982, quals: ['known'] }),
  suit('soft', 'soft grey suit from Milan', 380, 10, 'There\'s no padding in it. You were told that you didn\'t need any, and then you were told the price.', { ...m, from: 1979, quals: ['fine'] }),
  suit('good', 'good dress, for Sundays', 14, 2, 'It has been let out twice, and taken in once.', { ...f, quals: ['plain'] }),
  suit('jacket', 'tailored jacket and skirt', 90, 7, 'Bank managers stand up.', { ...f, from: 1932, quals: ['fine'] }),
  suit('silkdress', 'silk dress', 70, 6, 'It\'s green, and people will tell you so.', { ...f, quals: ['fine', 'known'] }),
  suit('evening', 'evening dress from a shop with no prices', 220, 10, 'You asked what it cost, and they brought you a chair.', { ...f, quals: ['fine', 'known'] }),
  suit('work', 'work shirt and trousers', 5, 0, 'You could walk on to any site in the city, and somebody would hand you a shovel.', { quals: ['plain'] }),
  suit('brown', 'brown check suit', 32, 4, 'A bookmaker died in it, or was supposed to have.', { ...m, to: 1955, quals: ['known'] }),
  suit('white', 'white linen suit', 75, 7, 'It lasts as far as the first plate of spaghetti.', { ...m, quals: ['known', 'fine'] }),
  suit('dinner', 'dinner jacket', 140, 9, 'You\'ve been handed two coats and a tray.', { ...m, quals: ['fine'] }),
  suit('drape', 'double-breasted chalk stripe', 125, 8, 'The shoulders go through the door first, and then you do.', { ...m, from: 1932, to: 1958, quals: ['fine', 'known'] }),
  suit('grey', 'grey flannel suit', 85, 5, 'Nine hundred men came over the bridge in it this morning, and one of them was you.', { ...m, from: 1946, quals: ['plain', 'fine'] }),
  suit('knit', 'knitted shirt with a collar', 28, 4, 'It shows what you had for lunch, by the shape.', { ...m, from: 1954, to: 1990, quals: ['plain'] }),
  suit('velvet', 'velvet jacket', 110, 7, 'It\'s the colour of a good plum, and it picks up every cat for miles.', { from: 1966, to: 1980, quals: ['known'] }),
  suit('safari', 'pale blue leisure suit', 60, 4, 'If you stand near a candle you can hear it thinking.', { ...m, from: 1972, to: 1981, quals: ['known'] }),
  suit('track', 'velour track suit', 70, 4, 'It\'s maroon. There\'s a whole street of you, outside the same café, on the same chairs.', { from: 1980, quals: ['known'] }),
  suit('power', 'suit with shoulders like a wardrobe', 180, 8, 'Lifts go quiet.', { ...f, from: 1980, to: 1994, quals: ['fine', 'known'] }),
  suit('black', 'plain black dress', 60, 6, 'It\'s right for a funeral and for what comes after.', { ...f, from: 1926, quals: ['plain', 'fine'] }),
  suit('beads', 'beaded dress to the knee', 120, 8, 'You can hear it coming. You leave a trail, and children pick it up.', { ...f, to: 1932, quals: ['known', 'fine'] }),
  suit('lace', 'blouse with a great deal of lace', 26, 4, 'It took a woman in a cellar two winters, and she asked for it back to have a look at.', { ...f, to: 1972, quals: ['fine'] }),
  suit('wrap', 'printed dress that ties', 55, 5, 'There\'s one knot between you and the evening news.', { ...f, from: 1973, quals: ['known'] }),
  suit('trousers', 'trousers and a silk shirt', 65, 5, 'The priest asked if there\'d been a fire.', { ...f, from: 1938, quals: ['fine'] }),
  suit('tie', 'black suit and a black tie', 95, 6, 'You\'ve stood at the back of so many churches in it that it knows when to kneel.', { ...m, quals: ['plain', 'fine'] }),

  hat('cap', 'flat cap', 2, 0, 'It keeps the rain off, and it holds eggs.', { quals: ['plain'] }),
  hat('felt', 'grey felt hat', 9, 3, 'It has been steamed into shape over a kettle.', { ...m, to: 1967, quals: ['plain'] }),
  hat('straw', 'straw hat', 4, 2, 'It\'s for the summer, and it says so.', { to: 1942, quals: ['known'] }),
  hat('hom', 'black homburg', 26, 5, 'You look like the man who comes about the mortgage.', { ...m, to: 1962, quals: ['fine'] }),
  hat('close', 'close felt hat', 8, 3, 'You have to tip your head back to see the priest.', { ...f, to: 1936, quals: ['plain'] }),
  hat('veil', 'hat with a veil', 22, 5, 'Three men have asked who died.', { ...f, from: 1928, to: 1966, quals: ['fine'] }),
  hat('bowler', 'bowler hat', 11, 3, 'It was made for riding in. It\'s very good against a dropped brick.', { ...m, to: 1940, quals: ['plain'] }),
  hat('whitefedora', 'white fedora with a black band', 34, 7, 'You can be seen from the bridge, and it\'s a long bridge.', { ...m, from: 1922, to: 1966, quals: ['known', 'fine'] }),
  hat('top', 'silk top hat', 45, 7, 'It folds flat, with a bang. You\'ve done it in church.', { ...m, to: 1942, quals: ['fine', 'known'] }),
  hat('panama', 'Panama that rolls up', 38, 5, 'You can put it through a ring. You\'ve done it once, and now it has a mark.', { quals: ['fine'] }),
  hat('knitted', 'woollen hat', 2, 0, 'Somebody\'s aunt makes them. They\'re all the same colour, because she had a lot of it.', { quals: ['warm', 'plain'] }),
  hat('beret', 'black beret', 6, 2, 'You\'ve been asked what you paint.', { quals: ['known'] }),
  hat('bigbrim', 'hat with a brim like a tray', 48, 8, 'The people behind you in church have only ever heard the priest.', { ...f, quals: ['fine', 'known'] }),
  hat('pill', 'small round hat with no brim', 24, 5, 'It stays on by being told to.', { ...f, from: 1938, to: 1972, quals: ['fine'] }),
  hat('scarf', 'silk headscarf', 12, 3, 'With dark glasses nobody knows you. With dark glasses everybody looks.', { ...f, from: 1930, quals: ['fine', 'plain'] }),
  hat('trilby', 'small checked trilby', 16, 4, 'It sits on the back of your head, and tells people which horse.', { ...m, from: 1936, quals: ['known'] }),
  hat('ball', 'baseball cap', 4, 1, 'It\'s the home side\'s. You could stand next to somebody who owes you money in it.', { from: 1950, quals: ['plain'] }),
  hat('flaps', 'fur hat with flaps', 42, 4, 'It was bought from a sailor, who had nine of them on.', { quals: ['warm', 'known'] }),
  hat('fine', 'grey fedora, made for your head', 60, 6, 'They keep a wooden one of your head in the shop, on a shelf, with the others.', { ...m, quals: ['fine'] }),

  watch('nickel', 'nickel pocket watch', 4, 1, 'It loses four minutes a day, always in the afternoon.', { to: 1950, quals: ['plain'] }),
  watch('lid', 'silver watch with a lid', 28, 4, 'The lid shuts with a click that stops people talking.', { to: 1965 }),
  watch('gold', 'gold pocket watch', 190, 9, 'There\'s room inside the case to write a name.', { quals: ['fine'] }),
  watch('steel', 'steel wristwatch', 35, 3, 'It was made for airmen, and it\'s never been higher than your ear.', { from: 1925, quals: ['plain'] }),
  watch('thin', 'thin gold wristwatch', 320, 10, 'You can\'t feel that it\'s there. Everybody else can.', { from: 1932, quals: ['fine'] }),
  watch('diver', 'heavy diver\'s watch', 150, 6, 'It works at six hundred feet, and you can\'t swim.', { from: 1960, quals: ['known'] }),
  watch('railway', 'railwayman\'s watch', 22, 2, 'Trains have run by it. So have people, from trains.', { to: 1965, quals: ['plain'] }),
  watch('alarm', 'travelling clock in a leather case', 16, 2, 'You have it in your pocket, and it has gone off in two churches and a bank.', { quals: ['known'] }),
  watch('enamel', 'watch with a blue enamel back', 75, 6, 'There are stars on it. They\'re in the right places, somebody told you, for a night in 1881.', { quals: ['fine', 'rises'] }),
  watch('brooch', 'small watch on a brooch', 40, 5, 'It hangs upside down, so that only you can read it.', { ...f, quals: ['fine'] }),
  watch('square', 'square watch on a crocodile strap', 130, 7, 'The crocodile was more punctual.', { from: 1924, quals: ['fine'] }),
  watch('diamonds', 'watch with diamonds for the hours', 520, 12, 'You can tell the time by it in the dark, if there\'s a window.', { from: 1928, quals: ['fine', 'known'] }),
  watch('moon', 'watch that knows the moon', 680, 11, 'It\'ll be right until the year 2100. You\'ve written a note to somebody about it.', { from: 1932, quals: ['fine', 'rises'] }),
  watch('racing', 'racing driver\'s watch', 210, 7, 'It has three small dials in it. You\'ve timed an egg.', { from: 1963, quals: ['known', 'rises'] }),
  watch('digital', 'watch with red numbers', 90, 5, 'You have to press it to see. Everybody asks the time, and then nobody listens to it.', { from: 1972, to: 1984, quals: ['known'] }),
  watch('plastic', 'plastic watch', 7, 0, 'It cost less than lunch, and it\'s the only one in the house that\'s right.', { from: 1978, quals: ['plain'] }),
  watch('solid', 'solid gold watch with a gold strap', 900, 14, 'It slides down when you wave. You\'ve taken to waving.', { from: 1956, quals: ['fine', 'known'] }),
  watch('wrist', 'watch that counts your steps', 75, 3, 'It tells you to stand up. It did it in front of a grand jury.', { from: 2014, quals: ['plain'] }),

  neck('medal', 'saint\'s medal on a chain', 6, 1, 'It\'s Saint Jude. He does the hard ones.', { quals: ['plain'] }),
  ring('band', 'plain gold ring', 12, 2, 'It could be anybody\'s.', { quals: ['plain'] }),
  ring('signet', 'heavy signet ring', 60, 5, 'It leaves a mark on a table, and on other things.', { quals: ['known'] }),
  ring('lighter', 'gold lighter', 75, 5, 'It lights first time. People who don\'t smoke ask to see it.', { from: 1926, quals: ['fine'] }),
  ring('sapphire', 'sapphire ring', 260, 9, 'It looks black indoors.', { quals: ['fine'] }),
  ring('stone', 'ring with a diamond in it', 380, 11, 'It goes round to the inside of your hand by itself, on a tram.', { quals: ['fine', 'known'] }),
  neck('horn', 'coral horn on a chain', 9, 1, 'It\'s against the evil eye. You touch it when certain people say how well you look.', { quals: ['plain'] }),
  ring('links', 'gold cufflinks', 32, 4, 'There are two of them, for as long as you can manage it.', { quals: ['fine'] }),
  lapel('pin', 'pearl tie pin', 48, 5, 'It\'s a real one. You\'ve seen a man try it with his teeth.', { ...m, to: 1965, quals: ['fine'] }),
  ring('case', 'silver cigarette case', 38, 4, 'There\'s a dent in it. You let people think what they like about the dent.', { to: 1985, quals: ['fine'] }),
  ring('stick', 'walking stick with a silver dog\'s head', 42, 5, 'There\'s nothing wrong with your leg. There\'s something else inside the stick.', { quals: ['known', 'fine'] }),
  ring('umbrella', 'black umbrella', 6, 1, 'It\'s your fourth this year. Somewhere there\'s a man with all of yours.', { quals: ['plain'] }),
  ring('clip', 'gold money clip', 55, 5, 'It looks thicker with the small ones on the inside.', { quals: ['known'] }),
  eyes('glasses', 'dark glasses', 12, 3, 'You\'ve walked into two doors, and both times it looked deliberate.', { from: 1937, quals: ['known'] }),
  neck('chain', 'heavy gold chain', 180, 8, 'It gets caught in your hair, and nobody says anything.', { from: 1966, quals: ['known'] }),
  ring('pinky', 'ring with a black stone, for the little finger', 95, 6, 'You hold a cup differently now.', { quals: ['known', 'fine'] }),
  eyes('spectacles', 'gold-rimmed spectacles', 24, 3, 'It\'s plain glass. People stop swearing in front of you.', { quals: ['fine', 'plain'] }),
  neck('necklace', 'necklace that came out of a bank', 1400, 18, 'It went back in every Monday when it was somebody else\'s.', { ...f, quals: ['fine', 'known', 'rises'] }),
  ring('mobile', 'telephone the size of a brick', 260, 7, 'It works near windows. You\'ve conducted a great deal of business in windows.', { from: 1985, to: 1996, quals: ['known'] }),

  room('phono', 'gramophone with a horn', 45, 3, 'It has one record. By March everybody can sing it.', { to: 1952 }),
  room('wireless', 'walnut wireless', 70, 4, 'It takes a minute to warm up, and nobody\'s allowed to talk while it does.', { from: 1923, to: 1962 }),
  room('clock', 'tall clock', 95, 4, 'It came up the stairs with four men under it, and it has been right ever since.'),
  room('boats', 'oil painting of some boats', 130, 5, 'They\'re not anybody\'s boats that you know.', { quals: ['fine'] }),
  room('fridge', 'electric icebox', 210, 5, 'It hums. The neighbours come in to put a hand on it.', { from: 1928, to: 1960 }),
  room('tv', 'television set', 320, 7, 'Fourteen people watch it on a Tuesday, and you know nine of them.', { from: 1948 }),
  room('stereo', 'stereo in a long cabinet', 180, 5, 'You can hear the violin on one side, and somebody coughing on the other.', { from: 1960, to: 1995 }),
  room('computer', 'home computer', 620, 5, 'It does the accounts, once somebody\'s nephew has been.', { from: 1983 }),
  room('bust', 'plaster bust of a composer', 10, 1, 'Nobody can remember which one. He looks annoyed about it.', { quals: ['plain'] }),
  room('carpet', 'Persian carpet', 240, 6, 'You\'ve asked people to take their shoes off, and then you\'ve seen their socks.', { quals: ['fine', 'rises'] }),
  room('lamp', 'lamp made of coloured glass', 85, 4, 'Everybody under it is green down one side.', { quals: ['fine', 'rises'] }),
  room('sofa', 'sofa still in its covers', 120, 4, 'It was bought for best. Best hasn\'t come yet.'),
  room('piano', 'piano that plays itself', 280, 6, 'You sit down at it, and move your hands. The woman next door was taken in for a year.', { to: 1938, quals: ['known'] }),
  room('billiards', 'billiard table', 380, 7, 'The floor slopes, and you know which way, and nobody else does.', { quals: ['known'] }),
  room('bar', 'bar with a mirror behind it', 220, 6, 'There are four stools. Somebody has been on the end one since Christmas.', { from: 1933, quals: ['known'] }),
  room('chandelier', 'chandelier', 540, 10, 'It was made for a theatre. You have to go round it.', { quals: ['fine', 'known'] }),
  room('fishtank', 'wall with fish in it', 260, 7, 'One of them is a shark, about as long as a shoe. It has your eyes, people say.', { from: 1958, quals: ['known'] }),
  room('jukebox', 'jukebox', 230, 6, 'It was in a diner that owed you money. It only plays if you hit it, and so did the owner.', { from: 1936, quals: ['known'] }),
  room('washer', 'machine that washes clothes', 150, 4, 'The whole family sat down in front of it the first night, and watched it go round.', { from: 1937, to: 1975 }),
  room('aircon', 'machine that makes the room cold', 190, 5, 'It\'s August, and everybody in there has a coat on.', { from: 1948 }),
  room('video', 'machine that records the television', 210, 5, 'It has been saying twelve o\'clock since the day that it came.', { from: 1977, to: 2002 }),
  room('flat', 'television the size of a door', 480, 8, 'You can see what the newsreader had for lunch.', { from: 2001, quals: ['known'] }),
  room('recliner', 'chair that leans back', 70, 3, 'Nobody has ever heard the end of a sentence that you started in it.', { from: 1950 }),
  room('globe', 'globe with bottles in it', 65, 4, 'It opens at the equator.', { quals: ['known'] }),

  car('flivver', 'plain black car, third-hand', 280, 6, 'Every fourth car in the city is this one. The door on your side is tied shut.', { to: 1936, quals: ['plain'], kit: 'runabout', upkeep: 10 }),
  car('coupe', 'grey two-door', 320, 6, 'You\'ve lost it twice, outside your own house.', { from: 1935, to: 1962, quals: ['plain'], kit: 'runabout', upkeep: 10 }),
  car('laundry', 'laundry van with a false floor', 800, 0, 'It says "Whites a Speciality" on the side. A policeman has asked for a price list.', { quals: ['plain', 'roomy', 'hidden'], kit: 'truck', upkeep: 25 }),
  car('saloon', 'big dark saloon', 950, 14, 'Five people can get out of it at once, and it looks like a funeral or a bank.', { from: 1922, to: 1952, quals: ['roomy', 'fine'], kit: 'runabout', upkeep: 24 }),
  car('roadster', 'long green roadster', 1100, 18, 'Boys run after it. It does eighty, on the one road where you can.', { from: 1923, to: 1944, quals: ['fast', 'known'], kit: 'fast', upkeep: 35 }),
  car('under', 'fast saloon with a space under the seat', 2400, 9, 'There\'s a catch under the ashtray. You were shown it once, and then again by somebody with his eyes shut.', { to: 1966, quals: ['fast', 'hidden'], kit: 'hidden', upkeep: 55 }),
  car('limo', 'long black car with glass behind the driver', 3400, 26, 'The first time you got into it your mother asked where you\'d sit.', { from: 1928, quals: ['fine', 'roomy', 'known'], kit: 'runabout', upkeep: 60 }),
  car('wood', 'family car with wood on its sides', 700, 7, 'There\'s a biscuit in it somewhere that\'s older than the baby.', { from: 1946, to: 1986, quals: ['plain', 'roomy'], kit: 'runabout', upkeep: 18 }),
  car('fins', 'pink hardtop with fins', 1500, 20, 'It\'s nineteen feet long, and it\'s pink.', { from: 1955, to: 1966, quals: ['known', 'roomy'], kit: 'runabout', upkeep: 32 }),
  car('orange', 'orange coupé with a bonnet scoop', 1400, 14, 'It starts, and three streets away a baby does too.', { from: 1964, to: 1981, quals: ['fast', 'known'], kit: 'fast', upkeep: 38 }),
  car('beige', 'beige four-door', 600, 5, 'Two people who saw it said that it was white, and one said that it was a van.', { from: 1972, quals: ['plain'], kit: 'runabout', upkeep: 16 }),
  car('german', 'silver German saloon', 2600, 20, 'The door shuts with the sound of somebody closing a good book.', { from: 1970, quals: ['fast', 'fine'], kit: 'fast', upkeep: 60 }),
  car('dark', 'black four-by-four with dark glass', 2200, 17, 'Nobody can see who\'s in it, and everybody knows.', { from: 1992, quals: ['roomy', 'known'], kit: 'runabout', upkeep: 55 }),
  car('launch', 'fast boat, moored under the bridge', 1700, 6, 'It\'s eight knots faster than anything that the harbour police own.', { quals: ['fast', 'roomy'], kit: 'boat', upkeep: 40 }),
  car('motorbike', 'motorbike with a sidecar', 180, 5, 'Whoever is in the sidecar stops talking at about thirty.', { to: 1975, quals: ['fast', 'known'], kit: 'fast', upkeep: 35 }),
  car('cab', 'yellow cab with no driver\'s name in it', 420, 0, 'People get into it at the lights, and tell you where they\'re going, and why.', { quals: ['plain', 'roomy'], kit: 'runabout', upkeep: 10 }),
  car('hearse', 'hearse', 900, 8, 'Everybody takes their hats off, and nobody looks at who\'s driving.', { quals: ['roomy', 'hidden', 'known'], kit: 'hidden', upkeep: 55 }),
  car('ice', 'ice truck', 650, 0, 'It drips. You can be followed in it by any child in the city.', { to: 1952, quals: ['plain', 'roomy'], kit: 'truck', upkeep: 25 }),
  car('milk', 'milk van', 560, 0, 'It\'s the only thing that can be parked anywhere at five in the morning.', { to: 1970, quals: ['plain', 'roomy'], kit: 'truck', upkeep: 25 }),
  car('cream', 'cream touring car with two horns', 4200, 30, 'One horn is for the town, and the other is for the country. You\'ve only used both at once.', { to: 1941, quals: ['known', 'fine', 'roomy'], kit: 'fast', upkeep: 35 }),
  car('bullet', 'red two-seater from Italy', 3600, 24, 'You lie down in it. It takes two people to get you out.', { from: 1952, quals: ['fast', 'known', 'fine'], kit: 'fast', upkeep: 35 }),
  car('bug', 'small round car with its engine in the back', 340, 2, 'Nobody has ever been afraid of anybody getting out of it.', { from: 1955, to: 1980, quals: ['plain'], kit: 'runabout', upkeep: 10 }),
  car('van', 'white van with a ladder on it', 520, 0, 'The ladder doesn\'t come off. You\'ve been asked for a quote.', { from: 1965, quals: ['plain', 'roomy', 'hidden'], kit: 'truck', upkeep: 25 }),
  car('boxy', 'long town car with a velvet back seat', 1500, 16, 'It goes round corners some time after you do.', { from: 1968, to: 2011, quals: ['roomy', 'fine'], kit: 'runabout', upkeep: 10 }),
  car('people', 'family van with sliding doors', 780, 4, 'There are nine cup holders in it. There\'s a shoe.', { from: 1984, quals: ['plain', 'roomy'], kit: 'runabout', upkeep: 10 }),
  car('electric', 'car that doesn\'t make a noise', 2400, 15, 'You\'ve frightened a nun.', { from: 2012, quals: ['fast', 'quiet', 'fine'], kit: 'fast', upkeep: 35 }),
  car('cigarette', 'long thin speedboat', 3200, 18, 'It\'s mostly engine. You steer it standing up, with your mouth shut.', { from: 1969, quals: ['fast', 'known', 'roomy'], kit: 'boat', upkeep: 40 }),

  gun('sawn', 'sawn-off shotgun', 70, 0, 'Somebody\'s father used it for ducks. It was longer then.', { quals: ['known'], kit: 'shotgun', upkeep: 1 }),
  gun('auto', 'Army automatic', 160, 0, 'Seven in the clip, and a number that somebody has been at with a file.', { quals: ['plain'], kit: 'automatic', upkeep: 2 }),
  gun('drum', 'Thompson with a round drum', 900, 0, 'It comes in a violin case. You get the bow for nothing.', { from: 1921, to: 1960, quals: ['known'], kit: 'tommy', upkeep: 6 }),
  gun('folding', 'carbine with a folding stock', 1400, 0, 'It goes under a coat, if you don\'t sit down.', { from: 1948, kit: 'carbine', upkeep: 8 }),
  gun('hush', 'pistol with a silencer', 2200, 0, 'It sounds like somebody putting down a heavy book, two rooms away.', { from: 1955, quals: ['quiet', 'plain'], kit: 'silenced', upkeep: 6 }),
  gun('revolver', 'old revolver with tape on the handle', 95, 0, 'It has been in four families. Nobody has ever asked it what happened to the other three.', { quals: ['plain'], kit: 'automatic', upkeep: 2 }),
  gun('pearl', 'pistol with pearl handles', 340, 0, 'A man who knows about guns laughed at it. You\'ve noticed that he stands further off now.', { quals: ['known', 'fine'], kit: 'automatic', upkeep: 2 }),
  gun('pump', 'pump-action shotgun', 120, 0, 'It makes a noise before the noise. Most people leave after the first one.', { kit: 'shotgun', upkeep: 1 }),
  gun('grease', 'Army submachine gun', 700, 0, 'It was made by people who make headlamps. It looks like something for putting oil in a car.', { from: 1945, quals: ['plain'], kit: 'tommy', upkeep: 6 }),
  gun('polymer', 'black pistol made of plastic', 260, 0, 'You keep thinking that you\'ve left it somewhere.', { from: 1986, quals: ['plain'], kit: 'automatic', upkeep: 2 }),
  gun('mac', 'very small machine gun', 1100, 0, 'It\'s empty in a second and a half. So is the room.', { from: 1972, quals: ['known'], kit: 'tommy', upkeep: 6 }),

  ...KEEP, ...MORE,
];
export const THING: Record<string, ThingDef> = Object.fromEntries(THINGS.map((t) => [t.key, t]));
/** What is true of everything of one sort. Rules ask the sort, and never go by its name. */
export interface SortDef {
  label: string; one: string; tip: string;
  /** How many can be out at once, by how good a house he has (0 to 3). One, if it doesn't say. None is a thing that only waits to be given. */
  most?: (at: number) => number;
  /** What he does to have it out, what he does to put it back, and how it's described while it's out. */
  put?: string; back?: string; out?: string;
  /** It goes where he goes, and a stranger on a tram could see it. */
  worn?: true;
  /** Somebody who came to dinner could be looking at it. */
  inside?: true;
  /** It's out from the day that he has it, and can't be put in a drawer. */
  always?: true;
  /** It's put away when he buys it, and he gets it out himself. */
  waits?: true;
  /** Another one just like it is no trouble: he can have several. */
  again?: true;
  /** It's part of him: it can't be given, sold, pawned or left to anybody. */
  self?: true;
  /** It's for the work, and can't be given to anybody. */
  work?: true;
}
export const SORTS: Record<Sort, SortDef> = {
  coat: { label: 'Coats', one: 'coat', tip: 'The first thing that anybody sees of you, from across a street.', worn: true, inside: true },
  suit: { label: 'Clothes', one: 'clothes', tip: 'What you\'ve got on under the coat. Whoever sits across a table from you will be looking at it for an hour.', worn: true, inside: true },
  hat: { label: 'Hats', one: 'hat', tip: 'It costs the least, and it\'s noticed the most.', worn: true, inside: true },
  watch: { label: 'Watches', one: 'watch', tip: 'There\'s room in a watch for a name. It can be left to somebody, and they can leave it to somebody else.', worn: true, inside: true },
  ring: { label: 'Small things', one: 'small thing', tip: 'What\'s on your hand, round your neck or in your pocket.', worn: true, inside: true },
  room: { label: 'In the front room', one: 'thing for the house', tip: 'What people see when they come in. Two rooms over a shop hold 4 things, a flat 6, a house 9, and a big house 12.', most: (at) => [4, 6, 9, 12][at], put: 'Put it out', back: 'Put it away', out: 'Out where people see it', inside: true },
  art: { label: 'On the walls', one: 'picture', tip: 'Most of it is worth more every year that you keep it, if it\'s real. Two rooms over a shop have wall enough for 2, a flat for 4, a house for 6, and a big house for 10.', most: (at) => [2, 4, 6, 10][at], put: 'Hang it up', back: 'Take it down', out: 'On the wall', inside: true },
  drink: { label: 'To drink and to smoke', one: 'bottle', tip: 'Open it with somebody, and they\'ll remember who was there. Or put it out, and whoever comes to dinner next will finish it, and think better of you.', put: 'Put it out for the next dinner', back: 'Put it back in the cupboard', out: 'Out for whoever comes to dinner', inside: true, waits: true, again: true },
  beast: { label: 'Animals', one: 'animal', tip: 'They eat, every month, and they don\'t last for ever. Some are company for everybody at home. Some of them race, and what they win is money that you can explain.', most: () => 99, out: 'Asleep, or eating', always: true },
  place: { label: 'Somewhere to go', one: 'place to go', tip: 'Once a month you can take somebody for the day. Some are out of the way, and things cool down while you\'re gone. At the others, everybody sees you.', most: () => 99, out: 'Yours whenever you like', always: true },
  car: { label: 'What you drive', one: 'car', tip: 'It goes with you on a night\'s work. People remember some cars, and forget others.', put: 'Drive this one', back: 'Leave it at home', out: 'Outside the door', inside: true },
  gun: { label: 'What you carry', one: 'gun', tip: 'It counts for a night\'s work, and for nothing at all at a christening. What it has done stays with it.', put: 'Carry this one', out: 'You\'ve got it on you', work: true },
  tool: { label: 'For the work', one: 'useful thing', tip: 'You can take two with you on a night\'s work. Some hide your face, some open doors, and some tell you who\'s coming.', most: () => 2, put: 'Take it along', out: 'It comes with you on a night\'s work', work: true, again: true },
  neck: { label: 'Round your neck', one: 'thing for the neck', tip: 'A tie, a scarf, a chain or a string of pearls. It\'s in the middle of every photograph of you.', worn: true, inside: true },
  lapel: { label: 'On the lapel', one: 'thing for the lapel', tip: 'A flower, a pin, a ribbon. Anybody who shakes your hand is looking straight at it.', worn: true, inside: true },
  eyes: { label: 'Over your eyes', one: 'pair', tip: 'Glasses, dark or plain. People remember those, and not what was behind them.', worn: true, inside: true },
  smoke: { label: 'In the corner of your mouth', one: 'smoke', tip: 'A pipe, a holder, a cigar that\'s never lit. It gives you something to do while the other person talks.', worn: true, inside: true },
  hair: { label: 'At the barber\'s', one: 'cut', tip: 'How your hair is done. It\'s kept up for you until you ask for something else.', worn: true, inside: true, self: true, put: 'Have it done that way again', back: 'Let it grow out', out: 'It\'s on your head' },
  beard: { label: 'On your face', one: 'shave', tip: 'What\'s on your lip and your chin. It\'s kept up for you until you ask for something else.', worn: true, inside: true, self: true, put: 'Have it done that way again', back: 'Let it go', out: 'It\'s on your face' },
  gift: { label: 'To give away', one: 'present', tip: 'It\'s in a cupboard, in its paper. It means more to somebody that it suits: a child, or whoever you married.', most: () => 0, again: true },
};
