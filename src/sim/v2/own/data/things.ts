// Everything that can be bought, worn, driven, given away and left to somebody. One row for each. Rules ask a thing what it is like
// (`quals`, `show`) and never go by its name. `kit` is what the base game takes it for when it reckons up a night's work.
import type { Quality, Sort } from '../types';

export interface ThingDef {
  key: string; sort: Sort; n: string; price: number; show: number; from?: number; to?: number; sex?: 'm' | 'f'; quals?: Quality[]; kit?: string; upkeep?: number; line: string;
}
const row = (sort: Sort) => (key: string, n: string, price: number, show: number, line: string, x: Partial<ThingDef> = {}): ThingDef => ({ key, sort, n, price, show, line, ...x });
const coat = row('coat'), suit = row('suit'), hat = row('hat'), watch = row('watch'), ring = row('ring'), room = row('room'), car = row('car'), gun = row('gun');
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

  hat('cap', 'flat cap', 2, 0, 'It keeps the rain off, and it holds eggs.', { quals: ['plain'] }),
  hat('felt', 'grey felt hat', 9, 3, 'It has been steamed into shape over a kettle.', { ...m, to: 1967, quals: ['plain'] }),
  hat('straw', 'straw hat', 4, 2, 'It\'s for the summer, and it says so.', { to: 1942, quals: ['known'] }),
  hat('hom', 'black homburg', 26, 5, 'You look like the man who comes about the mortgage.', { ...m, to: 1962, quals: ['fine'] }),
  hat('close', 'close felt hat', 8, 3, 'You have to tip your head back to see the priest.', { ...f, to: 1936, quals: ['plain'] }),
  hat('veil', 'hat with a veil', 22, 5, 'Three men have asked who died.', { ...f, from: 1928, to: 1966, quals: ['fine'] }),

  watch('nickel', 'nickel pocket watch', 4, 1, 'It loses four minutes a day, always in the afternoon.', { to: 1950, quals: ['plain'] }),
  watch('lid', 'silver watch with a lid', 28, 4, 'The lid shuts with a click that stops people talking.', { to: 1965 }),
  watch('gold', 'gold pocket watch', 190, 9, 'There\'s room inside the case to write a name.', { quals: ['fine'] }),
  watch('steel', 'steel wristwatch', 35, 3, 'It was made for airmen, and it\'s never been higher than your ear.', { from: 1925, quals: ['plain'] }),
  watch('thin', 'thin gold wristwatch', 320, 10, 'You can\'t feel that it\'s there. Everybody else can.', { from: 1932, quals: ['fine'] }),
  watch('diver', 'heavy diver\'s watch', 150, 6, 'It works at six hundred feet, and you can\'t swim.', { from: 1960, quals: ['known'] }),

  ring('medal', 'saint\'s medal on a chain', 6, 1, 'It\'s Saint Jude. He does the hard ones.', { quals: ['plain'] }),
  ring('band', 'plain gold ring', 12, 2, 'It could be anybody\'s.', { quals: ['plain'] }),
  ring('signet', 'heavy signet ring', 60, 5, 'It leaves a mark on a table, and on other things.', { quals: ['known'] }),
  ring('lighter', 'gold lighter', 75, 5, 'It lights first time. People who don\'t smoke ask to see it.', { from: 1926, quals: ['fine'] }),
  ring('sapphire', 'sapphire ring', 260, 9, 'It looks black indoors.', { quals: ['fine'] }),
  ring('stone', 'ring with a diamond in it', 380, 11, 'It goes round to the inside of your hand by itself, on a tram.', { quals: ['fine', 'known'] }),

  room('phono', 'gramophone with a horn', 45, 3, 'It has one record. By March everybody can sing it.', { to: 1952 }),
  room('wireless', 'walnut wireless', 70, 4, 'It takes a minute to warm up, and nobody\'s allowed to talk while it does.', { from: 1923, to: 1962 }),
  room('clock', 'tall clock', 95, 4, 'It came up the stairs with four men under it, and it has been right ever since.'),
  room('boats', 'oil painting of some boats', 130, 5, 'They\'re not anybody\'s boats that you know.', { quals: ['fine'] }),
  room('fridge', 'electric icebox', 210, 5, 'It hums. The neighbours come in to put a hand on it.', { from: 1928, to: 1960 }),
  room('tv', 'television set', 320, 7, 'Fourteen people watch it on a Tuesday, and you know nine of them.', { from: 1948 }),
  room('stereo', 'stereo in a long cabinet', 180, 5, 'You can hear the violin on one side, and somebody coughing on the other.', { from: 1960, to: 1995 }),
  room('computer', 'home computer', 620, 5, 'It does the accounts, once somebody\'s nephew has been.', { from: 1983 }),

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

  gun('sawn', 'sawn-off shotgun', 70, 0, 'Somebody\'s father used it for ducks. It was longer then.', { quals: ['known'], kit: 'shotgun', upkeep: 1 }),
  gun('auto', 'Army automatic', 160, 0, 'Seven in the clip, and a number that somebody has been at with a file.', { quals: ['plain'], kit: 'automatic', upkeep: 2 }),
  gun('drum', 'Thompson with a round drum', 900, 0, 'It comes in a violin case. You get the bow for nothing.', { from: 1921, to: 1960, quals: ['known'], kit: 'tommy', upkeep: 6 }),
  gun('folding', 'carbine with a folding stock', 1400, 0, 'It goes under a coat, if you don\'t sit down.', { from: 1948, kit: 'carbine', upkeep: 8 }),
  gun('hush', 'pistol with a silencer', 2200, 0, 'It sounds like somebody putting down a heavy book, two rooms away.', { from: 1955, quals: ['quiet', 'plain'], kit: 'silenced', upkeep: 6 }),
];
export const THING: Record<string, ThingDef> = Object.fromEntries(THINGS.map((t) => [t.key, t]));
export const SORTS: Record<Sort, { label: string; one: string; tip: string }> = {
  coat: { label: 'Coats', one: 'coat', tip: 'The first thing that anybody sees of you, from across a street.' },
  suit: { label: 'Clothes', one: 'clothes', tip: 'What you\'ve got on under the coat. Whoever sits across a table from you will be looking at it for an hour.' },
  hat: { label: 'Hats', one: 'hat', tip: 'It costs the least, and it\'s noticed the most.' },
  watch: { label: 'Watches', one: 'watch', tip: 'There\'s room in a watch for a name. It can be left to somebody, and they can leave it to somebody else.' },
  ring: { label: 'Small things', one: 'small thing', tip: 'What\'s on your hand, round your neck or in your pocket.' },
  room: { label: 'In the front room', one: 'thing for the house', tip: 'What people see when they come in. All of it is on show at once.' },
  car: { label: 'What you drive', one: 'car', tip: 'It goes with you on a night\'s work. People remember some cars, and forget others.' },
  gun: { label: 'What you carry', one: 'gun', tip: 'It counts for a night\'s work, and for nothing at all at a christening. What it has done stays with it.' },
};
