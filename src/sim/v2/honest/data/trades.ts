// The honest trades. A row is a trade: what it sells, what it costs to sell it, three ways to run it, and what can be added to it.
// Money is a month's, in 1920.
export interface WayDef { key: string; label: string; line: string; draw?: number; good?: number; cost?: number; spend?: number }
export interface TradeDef {
  key: string; label: string; from?: number; to?: number; venue: string; names: string[];
  /** How many households could buy there, what one spends in a month, and how much of that goes on what is sold. */
  homes: number; spend: number; goods: number; rent: number; hands: number;
  /** What it buys, and the person who makes it worth coming to. */
  stuff: string; hand: string; role: string;
  best: number[]; ways: [WayDef, WayDef, WayDef];
  /** Another trade that this one supplies, so that owning both pays. */
  feeds?: string[];
}
const w = (key: string, label: string, line: string, o: Partial<WayDef> = {}): WayDef => ({ key, label, line, ...o });
export const TRADES: TradeDef[] = [
  { key: 'bakery', label: 'A bakery', venue: 'bakery', names: ['{last}\'s Bakery', 'The Corner Oven', '{last} and Daughter, Bread'], homes: 220, spend: 4.6, goods: 0.46, rent: 32, hands: 2, stuff: 'flour', hand: 'baker', role: 'baker', best: [4, 12], feeds: ['cafe', 'grocer'],
    ways: [w('early', 'Open at four', 'For people who start before it\'s light. They buy the same thing every day, and they never stop to talk.', { draw: 0.05, cost: 0.02 }), w('cakes', 'Cakes in the window', 'Weddings, name days, and children with their noses on the glass.', { spend: 0.16, cost: 0.06, draw: -0.03 }), w('basket', 'A boy with a basket', 'Bread to the door, up four flights. You\'ll know who isn\'t well before the doctor does.', { draw: 0.09, cost: 0.05 })] },
  { key: 'grocer', label: 'A grocery', venue: 'storefront', names: ['{last}\'s', '{last} Provisions', 'The Good Scale'], homes: 170, spend: 9.5, goods: 0.62, rent: 36, hands: 2, stuff: 'wholesale food', hand: 'counterman', role: 'shopkeeper', best: [12],
    ways: [w('slate', 'A slate behind the counter', 'People pay on Fridays, and some of them pay on other Fridays.', { draw: 0.12, cost: 0.05 }), w('cash', 'Cash only', 'There\'s a sign. It costs you the ones who most need a shop.', { draw: -0.06, cost: -0.03 }), w('home', 'Things from home', 'Cheese, oil, and a sausage that makes old men go quiet.', { spend: 0.14, draw: -0.02 })] },
  { key: 'cafe', label: 'A café', venue: 'restaurant', names: ['Café {last}', 'The Blue Cup', 'The Three Tables'], homes: 190, spend: 6.4, goods: 0.38, rent: 44, hands: 3, stuff: 'coffee and meat', hand: 'cook', role: 'shopkeeper', best: [6, 7, 12],
    ways: [w('lunch', 'A plate, a roll and a coffee', 'One price, chalked on the door. Forty people in forty minutes.', { draw: 0.07, spend: -0.06 }), w('evening', 'Tablecloths after six', 'They stay for three hours, and some of them propose.', { spend: 0.22, cost: 0.08, draw: -0.05 }), w('sit', 'Let them sit', 'Old men, one coffee each, all day. It looks like a bad idea, and the place is never empty.', { draw: 0.08, spend: -0.08, good: 0.05 })] },
  { key: 'tailor', label: 'A tailor\'s', to: 1985, venue: 'storefront', names: ['{last}, Tailor', '{last} and Son', 'The Straight Seam'], homes: 130, spend: 6.2, goods: 0.34, rent: 30, hands: 2, stuff: 'cloth', hand: 'cutter', role: 'seamstress', best: [4, 9, 12],
    ways: [w('mend', 'Mending and turning', 'Collars, cuffs, and trousers that belonged to an older brother.', { draw: 0.09, spend: -0.1 }), w('measure', 'Made to measure', 'Eleven measurements, and a tactful silence about three of them.', { spend: 0.28, draw: -0.08, cost: 0.06 }), w('uniform', 'Uniforms', 'Conductors, nurses and doormen. It\'s dull, and it\'s every month.', { draw: 0.03, spend: 0.04 })] },
  { key: 'barber', label: 'A barber\'s', venue: 'storefront', names: ['{last}\'s Chair', 'Two Chairs', 'The Hot Towel'], homes: 240, spend: 2.1, goods: 0.12, rent: 24, hands: 2, stuff: 'soap and steel', hand: 'barber', role: 'shopkeeper', best: [4, 12],
    ways: [w('quick', 'In and out', 'Nine minutes a head, and no opinions.', { draw: 0.08, spend: -0.05 }), w('talk', 'A place to talk', 'There are four chairs for waiting, and most of the men in them have had their hair cut already.', { draw: 0.05, good: 0.08 }), w('towel', 'Hot towels and a shave', 'They come out looking like photographs of themselves.', { spend: 0.2, cost: 0.05 })] },
  { key: 'ice', label: 'Ice and coal', to: 1956, venue: 'storefront', names: ['{last} Ice and Coal', 'The Cold Yard'], homes: 210, spend: 5.2, goods: 0.55, rent: 28, hands: 2, stuff: 'coal', hand: 'driver', role: 'dockworker', best: [1, 2, 7, 8], feeds: ['cafe', 'grocer'],
    ways: [w('round', 'The same round, every day', 'The horse knows it. You could stay at home.', { draw: 0.08 }), w('big', 'Hotels and halls', 'Fewer doors, and bigger blocks.', { spend: 0.15, draw: -0.06 }), w('stairs', 'Up the stairs', 'You carry it to the kitchen. Nobody else does, above the second floor.', { draw: 0.13, cost: 0.06 })] },
  { key: 'garage', label: 'A garage', venue: 'garage', names: ['{last} Motors', 'The Honest Spanner', '{last}\'s Garage'], homes: 120, spend: 8.4, goods: 0.42, rent: 40, hands: 2, stuff: 'parts', hand: 'mechanic', role: 'mechanic', best: [5, 6, 11],
    ways: [w('mend', 'Mend it properly', 'You show them the old part, and where it broke.', { draw: 0.04, good: 0.1, cost: 0.03 }), w('petrol', 'A pump out front', 'Pennies, a hundred times a day.', { draw: 0.1, spend: -0.1 }), w('sell', 'One for sale by the gate', 'With a card in the window that tells the truth about the clutch.', { spend: 0.2, draw: -0.04 })] },
  { key: 'pharmacy', label: 'A pharmacy', venue: 'storefront', names: ['{last}, Chemist', 'The Green Cross'], homes: 200, spend: 4.4, goods: 0.5, rent: 38, hands: 2, stuff: 'medicines', hand: 'dispenser', role: 'clerk', best: [1, 2, 11],
    ways: [w('night', 'A bell for the night', 'It rings, and you go down. People remember who came down.', { draw: 0.08, good: 0.08, cost: 0.05 }), w('soda', 'A soda fountain', 'Six stools. Half the marriages on the street began on them.', { spend: 0.14, cost: 0.05 }), w('plain', 'Only what works', 'You take the tonics off the shelf. There was money in the tonics.', { good: 0.16, spend: -0.08 })] },
  { key: 'undertaker', label: 'An undertaker\'s', venue: 'storefront', names: ['{last} and Sons', 'The Quiet House'], homes: 90, spend: 8.2, goods: 0.33, rent: 42, hands: 2, stuff: 'timber', hand: 'driver', role: 'undertaker', best: [1, 2, 12],
    ways: [w('plain', 'The same for everybody', 'One box, one car, and one price on a card.', { draw: 0.1, good: 0.08, spend: -0.12 }), w('band', 'With a band', 'Six horses, or whatever there is instead of horses.', { spend: 0.24, draw: -0.05 }), w('wait', 'Pay when you can', 'They always do. It can take nine years.', { draw: 0.12, cost: 0.07 })] },
  { key: 'radio', label: 'A radio shop', from: 1926, to: 1990, venue: 'storefront', names: ['{last} Radio', 'The Loudspeaker'], homes: 120, spend: 7.4, goods: 0.58, rent: 38, hands: 2, stuff: 'sets', hand: 'repairman', role: 'clerk', best: [11, 12],
    ways: [w('weekly', 'So much a week', 'They take it home today. You\'ll be on their list until spring.', { draw: 0.12, cost: 0.07 }), w('mend', 'A bench at the back', 'You can hear what\'s wrong with most of them from the door.', { good: 0.1, spend: -0.05 }), w('window', 'One playing in the window', 'On fight nights there are two hundred people on the pavement.', { draw: 0.08 })] },
  { key: 'laundromat', label: 'A laundromat', from: 1948, venue: 'laundromat', names: ['The Snowdrop', '{last}\'s Wash', 'Eleven Machines'], homes: 230, spend: 2.9, goods: 0.2, rent: 40, hands: 1, stuff: 'soap and power', hand: 'attendant', role: 'clerk', best: [1, 2, 11],
    ways: [w('late', 'Open until midnight', 'It\'s the only light on the street after ten, and people come and sit in it.', { draw: 0.1, cost: 0.04 }), w('fold', 'We fold it for you', 'She folds a fitted sheet in nine seconds. People come to watch.', { spend: 0.2, cost: 0.06 }), w('alone', 'Leave them to it', 'There\'s a sign with eleven rules on it.', { cost: -0.04, good: -0.04 })] },
  { key: 'records', label: 'A record shop', from: 1950, to: 2008, venue: 'storefront', names: ['{last} Records', 'The Third Track', 'B Sides'], homes: 110, spend: 7.1, goods: 0.52, rent: 42, hands: 2, stuff: 'records', hand: 'buyer', role: 'clerk', best: [6, 11, 12],
    ways: [w('booth', 'Listening booths', 'They hear it three times and buy the one next to it.', { draw: 0.1, cost: 0.03 }), w('local', 'The ones made round here', 'Three hundred copies each, and you know everybody on the sleeve.', { good: 0.1, draw: 0.02 }), w('chart', 'Whatever\'s on the radio', 'By the box, by the door.', { spend: 0.1, good: -0.03 })] },
  { key: 'video', label: 'A video shop', from: 1981, to: 2009, venue: 'storefront', names: ['{last} Video', 'The Late Return'], homes: 200, spend: 4.4, goods: 0.35, rent: 44, hands: 2, stuff: 'tapes', hand: 'clerk', role: 'clerk', best: [1, 7, 12],
    ways: [w('new', 'Thirty of the new one', 'They\'re all gone by six on Friday.', { draw: 0.1, cost: 0.05 }), w('wall', 'A wall of the others', 'There\'s a boy who has seen every one, and will tell you.', { good: 0.12 }), w('kind', 'No late fees', 'They bring them back late, with a cake.', { draw: 0.07, spend: -0.06 })] },
  { key: 'coffee', label: 'A coffee bar', from: 1988, venue: 'restaurant', names: ['{last} Coffee', 'The Second Cup', 'Slow'], homes: 230, spend: 5.6, goods: 0.3, rent: 62, hands: 3, stuff: 'beans', hand: 'barista', role: 'clerk', best: [1, 11, 12],
    ways: [w('fast', 'For people with a train', 'You know the order by the coat.', { draw: 0.1, spend: -0.05 }), w('beans', 'Roast it yourself', 'There\'s a machine at the back that smells like a house you used to live in.', { good: 0.14, cost: 0.05, spend: 0.06 }), w('sit', 'Let them work here', 'One cup, one plug, six hours.', { draw: 0.06, spend: -0.08 })] },
];
export const TRADE = Object.fromEntries(TRADES.map((t) => [t.key, t])) as Record<string, TradeDef>;

export interface UpDef { key: string; label: string; line: string; cost: number; from?: number; to?: number; trades?: string[]; draw?: number; good?: number; spend?: number; save?: number; safe?: number; run?: number }
/** What can be added to any of them, or to some. `safe` is worth something on a bad night, and `run` is what it costs every month. */
export const UPS: UpDef[] = [
  { key: 'sign', label: 'A painted sign', line: 'Your name, in gold leaf, by a man who takes nine days over it.', cost: 60, draw: 0.04 },
  { key: 'glass', label: 'A bigger window', line: 'They can see in. So can everybody.', cost: 140, draw: 0.07, safe: -1 },
  { key: 'shutter', label: 'An iron shutter', line: 'It comes down at eight, and the whole street hears it.', cost: 110, safe: 2 },
  { key: 'night', label: 'A night man', line: 'He has a chair, a lamp and a dog. The dog does most of it.', cost: 30, safe: 2, run: 18 },
  { key: 'cover', label: 'Fire insurance', line: 'You\'ve read all four pages. There\'s a sentence on the third one that you had them take out.', cost: 40, safe: 1, run: 7 },
  { key: 'lamp', label: 'A lamp over the door', line: 'It lights eleven yards of pavement, and people walk home that way now.', cost: 45, draw: 0.02, safe: 1 },
  { key: 'machine', label: 'Better machinery', line: 'It does in an hour what took a morning. Somebody will ask you what happens to the morning.', cost: 260, save: 0.06 },
  { key: 'store', label: 'A store room', line: 'You can buy in the good months for the bad ones.', cost: 180, save: 0.05 },
  { key: 'van', label: 'A delivery van', line: 'With your name on both sides, and a dent on one.', cost: 420, from: 1922, draw: 0.08, run: 14 },
  { key: 'phone', label: 'A telephone', line: 'They ring up, and it\'s ready when they come.', cost: 70, to: 1995, draw: 0.04, run: 3 },
  { key: 'cold', label: 'A cold room', line: 'You throw away half of what you used to.', cost: 380, from: 1930, trades: ['bakery', 'grocer', 'cafe'], save: 0.08 },
  { key: 'till', label: 'A proper till', line: 'It rings, it adds up, and it doesn\'t have a cousin.', cost: 95, save: 0.03 },
  { key: 'chairs', label: 'Two chairs by the wall', line: 'People sit down for a minute, and then they\'re a regular.', cost: 25, good: 0.04 },
  { key: 'air', label: 'Cooled air', line: 'In August they come in to stand.', cost: 520, from: 1952, draw: 0.07, run: 16 },
  { key: 'card', label: 'It takes cards', line: 'There\'s a carbon copy, and later on there isn\'t.', cost: 160, from: 1974, spend: 0.08, run: 9 },
  { key: 'site', label: 'A page of your own', line: 'Your nephew made it. It has a photograph of the cat.', cost: 220, from: 1999, draw: 0.08, run: 8 },
];
export const UP = Object.fromEntries(UPS.map((u) => [u.key, u])) as Record<string, UpDef>;

/** The century's trade, by the year that each stretch begins. 1 is an ordinary year. */
export const WEATHER: [number, number, string][] = [
  [1920, 0.94, 'Nobody has got used to the peace yet'], [1922, 1.08, 'People have money, and some of them have two hats'], [1930, 0.76, 'There are men selling apples who used to buy suits'], [1931, 0.66, 'The banks are shutting, and people pay in coins'], [1934, 0.8, 'It\'s a little better than it was, and nobody says so'], [1938, 0.86, 'It\'s dipped again'], [1941, 1.06, 'Everybody is working, and there\'s nothing in the shops'],
  [1946, 1.14, 'They\'re all home, and they all want a kitchen'], [1958, 1.04, 'It\'s good, with a bad winter in it'], [1961, 1.12, 'People buy things because they\'re new'], [1970, 0.98, 'Prices go up while you\'re reading them'], [1974, 0.86, 'There are queues for petrol, and every third shop is to let'], [1983, 1.05, 'There\'s money downtown, and it has begun to walk up here'], [1990, 0.93, 'It\'s gone quiet again'], [1994, 1.08, 'Everybody\'s nephew works with computers'], [2001, 0.96, 'People are staying at home'], [2004, 1.05, 'Somebody will lend money to anybody'], [2008, 0.8, 'The bank is in the newspaper'], [2012, 1, 'It\'s come back, for some streets'],
];
