// The trades whose books he can keep. Every one is a chain of steps that ought to agree: `per` is how many of this come out of one of the
// step before. Figures should stay above about 40 a week, so that a rounded number is never taken for a wrong one.
import { Chain, Table, type ChainDef } from '../kit';

const DEFS: ChainDef[] = [
  {
    key: 'bakery', what: 'a bakery', names: ['{o}\'s Bakery'], kinds: ['bakery'], sender: 'Sends the flour',
    rows: [{ key: 'bill', label: 'Miller\'s bill', unit: 'sacks', tip: 'The sacks of flour that the miller has charged for.' }, { key: 'yard', label: 'Yard book', unit: 'sacks', per: 1, tip: 'The sacks that somebody counted off the truck.' }, { key: 'oven', label: 'Oven sheet', unit: 'loaves', per: 210, tip: 'The loaves that came out. There are 210 in a sack.' }],
    jobs: [{ at: 1, what: 'Takes in the flour' }, { at: 2, what: 'Bakes, at night' }, { at: 'till', what: 'Stands at the counter' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 9400, price: 0.1, oddities: [{ at: 2, keeps: 0.83, t: 'The oven was out for a day and a half. The dough went to the pigs.' }, { at: 3, keeps: 0.86, t: 'Bread for the parish picnic. Nobody was charged.' }],
    big: { one: 'a wedding cake', many: 'wedding cakes', price: 28, where: 'the marriage register' }, spare: 'flour that nobody bakes', ghost: 'a night man who isn\'t there',
  },
  {
    key: 'candy', what: 'a candy store', names: ['{o}\'s Candy'], kinds: ['candy_store'], sender: 'Sends the candy',
    rows: [{ key: 'bill', label: 'Jobber\'s bill', unit: 'boxes', tip: 'The boxes that the wholesaler has charged for.' }, { key: 'shelf', label: 'Stock book', unit: 'boxes', per: 1, tip: 'The boxes that somebody put on the shelf.' }, { key: 'sold', label: 'Counter slips', unit: 'sales', per: 24, tip: 'What was sold, one line at a time. There are 24 to a box.' }],
    jobs: [{ at: 1, what: 'Opens the boxes' }, { at: 2, what: 'Serves the children' }, { at: 'till', what: 'Minds the till' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 7200, price: 0.08, oddities: [{ at: 1, keeps: 0.84, t: 'Somebody left the chocolate by the stove.' }, { at: 3, keeps: 0.87, t: 'Free bars for the school, for the sports day.' }],
    big: { one: 'a first communion', many: 'first communions', price: 22, where: 'the parish list' }, spare: 'boxes that nobody opens', ghost: 'a boy for the deliveries who isn\'t there',
  },
  {
    key: 'bar', what: 'a bar', names: ['{o}\'s Bar'], kinds: ['bar', 'nightclub'], sender: 'Sends the barrels',
    rows: [{ key: 'bill', label: [[0, 'Bill, “ginger ale”'], [1933, 'Brewer\'s bill']], unit: 'barrels', tip: 'The barrels that somebody has charged for. Before 1933, nobody writes down what was in them.' }, { key: 'cellar', label: 'Cellar chalk', unit: 'barrels', per: 1, tip: 'The barrels that were rolled down the stairs.' }, { key: 'glasses', label: 'Barman\'s slate', unit: 'glasses', per: 120, tip: 'What was poured. There are 120 glasses in a barrel.' }],
    jobs: [{ at: 1, what: 'Rolls the barrels' }, { at: 2, what: 'Pours' }, { at: 'till', what: 'Takes the money' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 6600, price: 0.15, oddities: [{ at: 2, keeps: 0.84, t: 'Two barrels were sour, and went down the drain.' }, { at: 3, keeps: 0.85, t: 'A wake. The house paid.' }],
    big: { one: 'a wake', many: 'wakes', price: 34, where: 'the undertaker\'s diary' }, spare: 'barrels that nobody taps', ghost: 'a second barman who isn\'t there',
  },
  {
    key: 'restaurant', what: 'a restaurant', names: ['{o}\'s'], kinds: ['restaurant'], sender: 'Sends the meat',
    rows: [{ key: 'bill', label: 'Butcher\'s bill', unit: 'lbs', tip: 'The pounds of meat that the butcher has charged for.' }, { key: 'cold', label: 'Cold room', unit: 'lbs', per: 1, tip: 'What was on the hooks when somebody weighed it.' }, { key: 'plates', label: 'Kitchen slips', unit: 'plates', per: 2, tip: 'The plates that went out. A pound makes two.' }, { key: 'checks', label: 'Waiters\' checks', unit: 'dinners', per: 1, tip: 'The dinners that somebody asked to be paid for.' }],
    jobs: [{ at: 1, what: 'Runs the cold room' }, { at: 2, what: 'Cooks' }, { at: 3, what: 'Waits on tables' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 1240, price: 0.75, oddities: [{ at: 1, keeps: 0.85, t: 'The ice was late, and the meat was sent to the dogs\' home.' }, { at: 4, keeps: 0.86, t: 'The mayor\'s table. He forgot his wallet.' }],
    big: { one: 'a banquet', many: 'banquets', price: 60, where: 'the hall\'s bookings' }, spare: 'meat that nobody cooks', ghost: 'a waiter who isn\'t there',
  },
  {
    key: 'store', what: 'a store', names: ['{o}\'s Dry Goods', '{o} and Family'], kinds: ['storefront'], sender: 'Sends the crates',
    rows: [{ key: 'bill', label: 'Invoice', unit: 'crates', tip: 'The crates that the wholesaler has charged for.' }, { key: 'back', label: 'Back-room book', unit: 'crates', per: 1, tip: 'The crates that somebody opened.' }, { key: 'sold', label: 'Sales slips', unit: 'items', per: 30, tip: 'What went over the counter. There are 30 to a crate.' }],
    jobs: [{ at: 1, what: 'Opens the crates' }, { at: 2, what: 'Serves' }, { at: 'till', what: 'Minds the till' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 1800, price: 0.5, oddities: [{ at: 1, keeps: 0.85, t: 'A pipe burst over the shelves by the wall.' }, { at: 3, keeps: 0.87, t: 'The January sale. Everything was marked down.' }],
    big: { one: 'a trousseau', many: 'trousseaus', price: 40, where: 'the marriage register' }, spare: 'crates that nobody opens', ghost: 'a girl for the stockroom who isn\'t there',
  },
  {
    key: 'garage', what: 'a garage', names: ['{o}\'s Garage'], kinds: ['garage'], sender: 'Sends the tanker',
    rows: [{ key: 'tanker', label: 'Tanker docket', unit: 'gal', tip: 'The gallons that the oil company has charged for.' }, { key: 'dip', label: 'Dipstick book', unit: 'gal', per: 1, tip: 'What was in the tank when somebody put a stick in it.' }, { key: 'pump', label: 'Pump meter', unit: 'gal', per: 1, tip: 'What went out through the hose.' }],
    jobs: [{ at: 1, what: 'Dips the tank' }, { at: 2, what: 'Works the pump' }, { at: 'till', what: 'Makes the change' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 4100, price: 0.22, oddities: [{ at: 1, keeps: 0.86, t: 'There was a leak in the tank. You could smell it from the street.' }, { at: 3, keeps: 0.86, t: 'The fire engine was filled up, twice. They don\'t pay.' }],
    big: { one: 'an engine rebuilt', many: 'engines rebuilt', price: 45, where: 'the licence office' }, spare: 'gallons that nobody pumps', ghost: 'a mechanic who isn\'t there',
  },
  {
    key: 'laundry', what: 'a laundry', names: ['The {o} Laundry'], kinds: ['laundromat'], sender: 'Sends the soap',
    rows: [{ key: 'bill', label: 'Soap bill', unit: 'lbs', tip: 'The pounds of soap that somebody has charged for.' }, { key: 'soap', label: 'Soap book', unit: 'lbs', per: 1, tip: 'What went into the tubs.' }, { key: 'loads', label: 'Wash tickets', unit: 'loads', per: 8, tip: 'The loads that were washed. A pound of soap does eight.' }],
    jobs: [{ at: 1, what: 'Measures the soap' }, { at: 2, what: 'Works the tubs' }, { at: 'till', what: 'Takes the tickets' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 2300, price: 0.35, oddities: [{ at: 2, keeps: 0.84, t: 'The boiler was down from the Tuesday to the Thursday.' }, { at: 3, keeps: 0.86, t: 'The hospital\'s sheets. They were done for nothing, after the fire.' }],
    big: { one: 'a hotel\'s linen', many: 'hotels\' linen', price: 50, where: 'the hotel\'s own books' }, spare: 'soap that nobody uses', ghost: 'a girl for the mangle who isn\'t there',
  },
  {
    key: 'church', what: 'a church', names: ['The parish'], roles: ['priest'], sender: 'Counts them in at the door',
    rows: [{ key: 'heads', label: 'Heads at the door', unit: 'people', tip: 'How many came. An old man counts them with a clicker.' }, { key: 'plate', label: 'Hands on the plate', unit: 'gifts', per: 1, tip: 'How many put something in.' }],
    jobs: [{ at: 1, what: 'Passes the plate' }, { at: 'till', what: 'Counts it in the vestry' }, { at: 'bank', what: 'Walks to the bank' }, { at: 'card', what: 'Sees to the cleaners' }],
    units: 1900, price: 0.3, oddities: [{ at: 1, keeps: 0.82, t: 'A visiting preacher spoke for two hours. People left by the side door.' }, { at: 2, keeps: 0.86, t: 'Buttons. Somebody has been putting in buttons.' }],
    big: { one: 'a bequest', many: 'bequests', price: 90, where: 'the probate office' }, spare: 'candles that nobody lights', ghost: 'a sexton who isn\'t there',
  },
  {
    key: 'picture', what: 'a picture house', names: ['The Orpheon', 'The Regal', 'The Crescent Picture House'], from: 1920, to: 1996, sender: 'Prints the tickets',
    rows: [{ key: 'printed', label: 'Tickets printed', unit: 'tickets', tip: 'The numbers on the roll, from the first to the last.' }, { key: 'sold', label: 'Box office', unit: 'tickets', per: 1, tip: 'The tickets that somebody sold through the little window.' }, { key: 'stubs', label: 'Torn stubs', unit: 'stubs', per: 1, tip: 'The halves that were kept at the door.' }],
    jobs: [{ at: 1, what: 'Sits in the box office' }, { at: 2, what: 'Tears the tickets' }, { at: 'till', what: 'Counts the takings' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 4300, price: 0.22, oddities: [{ at: 2, keeps: 0.85, t: 'The film broke in the second reel. Everybody was let in again for nothing.' }, { at: 3, keeps: 0.86, t: 'Orphans\' matinee.' }],
    big: { one: 'a private showing', many: 'private showings', price: 45, where: 'the distributor\'s list' }, spare: 'rolls that nobody tears', ghost: 'an usher who isn\'t there',
  },
  {
    key: 'haulage', what: 'a haulage firm', names: ['{o} Haulage', '{o} Brothers, Carting'], sender: 'Loads at the pier',
    rows: [{ key: 'ship', label: 'Ship\'s list', unit: 'crates', tip: 'The crates that came off the ship.' }, { key: 'truck', label: 'Truck sheets', unit: 'crates', per: 1, tip: 'The crates that were put on the trucks.' }, { key: 'door', label: 'Signed for', unit: 'crates', per: 1, tip: 'The crates that somebody at the other end signed for.' }],
    jobs: [{ at: 1, what: 'Loads the trucks' }, { at: 2, what: 'Drives' }, { at: 'till', what: 'Sends the bills' }, { at: 'paid', what: 'Makes up the pay' }],
    units: 1500, price: 0.7, oddities: [{ at: 2, keeps: 0.86, t: 'A truck went into the river. The driver could swim.' }, { at: 3, keeps: 0.87, t: 'A customer shut his doors, and owes for the month.' }],
    big: { one: 'a house moved', many: 'houses moved', price: 38, where: 'the land office' }, spare: 'petrol that nobody burns', ghost: 'a driver who isn\'t there',
  },
  {
    key: 'union', what: 'a union local', names: ['Local 41', 'Local 212', 'Local 9'], roles: ['unionman'], to: 1998, sender: 'Keeps the roll',
    rows: [{ key: 'roll', label: 'Men on the roll', unit: 'men', tip: 'Everybody with a card.' }, { key: 'stamps', label: 'Stamps given out', unit: 'stamps', per: 1, tip: 'One for each man who has paid his dues.' }],
    jobs: [{ at: 1, what: 'Gives out the stamps' }, { at: 'till', what: 'Keeps the dues box' }, { at: 'bank', what: 'Walks to the bank' }, { at: 'paid', what: 'Makes up the pay' }],
    units: 2100, price: 0.4, oddities: [{ at: 1, keeps: 0.83, t: 'The pier was shut. Dues were let go for the week.' }, { at: 2, keeps: 0.86, t: 'Paid out to a widow, on a show of hands.' }],
    big: { one: 'a benefit night', many: 'benefit nights', price: 55, where: 'the hall\'s bookings' }, spare: 'stamps that nobody licks', ghost: 'an organiser who isn\'t there',
  },
  {
    key: 'video', what: 'a video shop', names: ['{o} Video'], from: 1982, to: 2009, sender: 'Sends the tapes',
    rows: [{ key: 'tapes', label: 'Supplier\'s bill', unit: 'tapes', tip: 'The tapes that the supplier has charged for.' }, { key: 'shelf', label: 'On the shelf', unit: 'tapes', per: 1, tip: 'The tapes that somebody put a sticker on.' }, { key: 'rented', label: 'Rental slips', unit: 'nights', per: 6, tip: 'The nights that tapes were out. A tape goes out about six times.' }],
    jobs: [{ at: 1, what: 'Puts on the stickers' }, { at: 2, what: 'Writes the slips' }, { at: 'till', what: 'Minds the till' }, { at: 'bank', what: 'Walks to the bank' }],
    units: 1500, price: 0.6, oddities: [{ at: 1, keeps: 0.85, t: 'A box of tapes was left in the sun.' }, { at: 3, keeps: 0.87, t: 'Two for one, all week.' }],
    big: { one: 'a wedding filmed', many: 'weddings filmed', price: 60, where: 'the marriage register' }, spare: 'tapes that nobody rents', ghost: 'a Saturday boy who isn\'t there',
  },
];
export const CHAINS = new Table(DEFS.map((d) => new Chain(d)));
