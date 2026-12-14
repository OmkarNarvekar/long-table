// The premises of the old big scores and thefts: the same payroll, the same bank, but not the same one twice.
import type { Twist } from './jobs';

export const TWISTS_A: Record<string, Twist[]> = {
  payroll: [
    { key: 'ice', label: 'Take the ice yard payroll', blurb: 'The ice and coal yard on {street} pays its drivers in cash on Saturday mornings, and the man who carries the satchel is sixty and walks.', from: 1920, to: 1955, odds: 0.03 },
    { key: 'shipyard', label: 'Take the shipyard payroll', blurb: 'The shipyard pays off on the pier at four o\'clock, in envelopes, with two watchmen and a dog.', docks: true, heat: 3, pay: 1.2 },
    { key: 'christmas', blurb: 'The week before Christmas the plant on {street} pays double wages and a turkey voucher, and there has never been so much cash on the premises.', months: [10, 11], pay: 1.4, heat: 3,
      approach: { key: 'turkey', label: 'As the men who deliver the turkeys', hint: 'A van, white coats, and nobody looks at a man carrying a box.', skill: 'cunning', odds: 0.05 }, win: ['Nobody looks at a man carrying a turkey. You walked out through the front gate with the satchel under it, wished by the guard a merry Christmas.'] },
    { key: 'laundry', label: 'Take the laundry payroll', blurb: 'The steam laundry on {street} pays two hundred girls in cash on Friday afternoons, and the paymaster is a woman who has never once been late or alone.', from: 1920, to: 1965, odds: 0.04, pay: 0.85 },
    { key: 'cannery', blurb: 'The cannery on {street} pays off its seasonal hands in cash on the last day of the pack, six hundred of them in a line at the gate, all in a good mood.', months: [7, 8, 9], pay: 1.25, wealthMax: 2 },
    { key: 'streetcar', label: 'Take the streetcar barn\'s count', blurb: 'The streetcar barn on {street} counts the fares overnight in a room with one door, and the satchel goes to the bank at six, with a guard who reads a newspaper.', from: 1920, to: 1955, heat: -2 },
  ],
  bank: [
    { key: 'branch', label: 'Rob the little branch', blurb: 'The little branch on {street} has a manager who opens at nine on the dot, alone, with a key on a chain, and goes in by the side door.', odds: 0.05, pay: 0.7, heat: -4 },
    { key: 'timer', blurb: 'The vault at the bank on {street} is on a time lock that opens at nine, and for ninety seconds on either side of it the door is only a door.', odds: 0.02, pay: 1.1 },
    { key: 'payday', label: 'Rob the bank on payday', blurb: 'The bank on {street} cashes every pay envelope in the district on a Friday, and by Thursday night it has the cash in, in bags, in a room with a very ordinary lock.', pay: 1.2, heat: 2 },
    { key: 'christmas_club', blurb: 'The Christmas club at the bank on {street} pays out in November, and four thousand families\' savings sit in the vault for a fortnight.', months: [9, 10], pay: 1.35, heat: 3, from: 1920, to: 1975 },
    { key: 'drive_in', label: 'Rob the new branch', blurb: 'The new branch on {street} has a drive-up window and a back office whose door sticks, and the manager is very proud of a camera that has never been plugged in.', from: 1955, odds: 0.03, pay: 0.9,
      approach: { key: 'window', label: 'Through the drive-up window, in a very ordinary car', hint: 'A woman with a hat and a note. The teller has been trained for a man.', skill: 'presence', odds: 0.02, trait: 'handsome' },
      win: ['The teller had been trained for a man, and the woman in the hat who slid the note under the glass was not the man she had been trained for, and the drawer came out onto the ledge before she had finished reading.'] },
  ],
  armored: [
    { key: 'department', blurb: 'The armoured car that does the department stores on {street} stops twice at the same depot every Thursday, and the second time the guards are tired.', odds: 0.03 },
    { key: 'bank_run', blurb: 'A bank\'s own armoured car does the Friday round of the branches on {street}, with one stop at a diner where the guards have a standing order.', from: 1940, pay: 1.1 },
    { key: 'christmas', blurb: 'The week before Christmas the armoured cars run double, and the depot on {street} holds an extra night\'s cash behind the same two locks.', months: [10, 11], pay: 1.35, heat: 3 },
    { key: 'new_depot', blurb: 'A new depot has opened on {street}, with a camera over the gate and a dog, and everyone says it is perfect and nobody has looked at the loading bay.', from: 1965, odds: -0.02, pay: 1.2 },
    { key: 'replacements', blurb: 'The drivers have been on strike for a week and the company is running the cars with replacements, two to a truck, who do not know the route or one another.', odds: 0.06, heat: 2, wt: 0.7 },
  ],
  jeweller: [
    { key: 'estate', blurb: 'A jeweller on {street} has bought a dead woman\'s collection from the family, and it sits in his safe until the appraiser comes on Friday.', pay: 1.25 },
    { key: 'exchange', blurb: 'The diamond exchange on {street} is a room full of men in dark coats passing stones in envelopes, and on Fridays they all leave early.', from: 1930, pay: 1.15, heat: 2 },
    { key: 'christmas', blurb: 'A jeweller on {street} has the Christmas window in, and the whole stock is in trays for the week behind a single pane of glass.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'showroom', label: 'Knock over the showroom', blurb: 'A showroom on {street} is by appointment only, with a bell, a very quiet man and a buzzer that opens a door and closes it behind you.', from: 1950, odds: -0.03, pay: 1.3, heat: 2 },
    { key: 'dresser', blurb: 'The window dresser at a jeweller on {street} has been fired after eleven years and is very sorry about it, and he knows every case, every key and which one rings.',
      approach: { key: 'dresser', label: 'The fired window dresser lets you in', hint: 'He knows the cases and the alarm. He wants a share and an apology.', skill: 'cunning', odds: 0.08 },
      win: ['The window dresser let you in by the stock-room door with a bow and an apology of his own, and he knew the cases and which of them rang, and he went home with his share and the first good night\'s sleep in a month.'] },
  ],
  loft: [
    { key: 'season', blurb: 'The fall furs have just come in at a loft on {street}, and every dealer in the district has a look at them on Monday.', months: [8, 9], pay: 1.2 },
    { key: 'dyer', label: 'Empty the fur dyer\'s loft', blurb: 'A fur dyer on {street} has two hundred pelts hanging to dry in a loft with a window nobody has ever locked.', odds: 0.05, pay: 0.85 },
    { key: 'picket', blurb: 'The garment loft on {street} is on strike, and the owner has put the coats in a locked room to keep them from the pickets, who have been told to go home at six.', from: 1920, to: 1960, heat: 2, odds: 0.03 },
    { key: 'cold', label: 'Empty the cold vault', blurb: 'The summer furs sit in a cold vault on {street} until fall, on tickets, and the vault man drinks.', months: [4, 5, 6, 7], odds: 0.05 },
  ],
  airfield: [
    { key: 'night_freight', blurb: 'The night freight from overseas lands at one in the morning, and the whole load stands on the tarmac for twenty minutes before anybody signs for it.', pay: 1.1 },
    { key: 'customs', blurb: 'The bonded shed at the field holds goods that have not yet cleared customs, and the customs man has a daughter in a hospital with an expensive name.', odds: 0.04, heat: -2 },
    { key: 'mail_van', blurb: 'The registered mail van leaves the field for the main post office at four, and the driver has been known to stop for a coffee.', pay: 0.9, heat: 3 },
    { key: 'diamond', label: 'Meet the diamond flight', blurb: 'A flight from the cutters overseas lands on Tuesdays with a courier and a pouch, and a customs inspector who has never once opened the pouch.', from: 1955, pay: 1.35, odds: -0.03, heat: 3 },
  ],
  bonds: [
    { key: 'lunch', blurb: 'A brokerage clerk eats lunch on a bench on {street} every day at twelve, with a briefcase between his feet that he does not look at.', pay: 0.8, heat: -2 },
    { key: 'widow', blurb: 'A widow on {street} keeps her late husband\'s bearer bonds in a shoebox in a closet, with a very bad opinion of banks.', pay: 0.7, odds: 0.06, heat: -3 },
    { key: 'sunday_move', blurb: 'The bank moves a block of municipal bonds to a new vault on Sunday, by car, with a single guard in the front seat who has been told it is routine.', pay: 1.3, heat: 3 },
    { key: 'coupons', blurb: 'A brokerage mails coupons to its clients every quarter in plain brown envelopes, and every envelope is worth a thousand dollars to the right man.', from: 1955, pay: 0.9, odds: 0.04 },
  ],

  truck: [
    { key: 'beer', blurb: 'A brewery truck leaves {place} every Monday at five with forty barrels, and the driver stops at the same bar every time.', from: 1934, odds: 0.03 },
    { key: 'appliance', blurb: 'A truck with eighty television sets, two hundred toasters and a stove for a hotel leaves {place} on Thursdays.', from: 1950, pay: 1.25, heat: 1 },
    { key: 'tobacco', blurb: 'The tobacco wholesaler\'s truck makes its rounds from {place} on the first of the month, with every cigarette in the district in the back.', pay: 1.1 },
    { key: 'toys', blurb: 'The toy truck for the department stores leaves {place} in October with every doll in the state, and the driver sleeps in the cab.', months: [8, 9, 10], pay: 1.2, odds: 0.03 },
    { key: 'silk', blurb: 'A truck of raw silk for the mills in the north leaves {place} on the night boat\'s schedule, with one driver who is eating his supper in the cab.', from: 1920, to: 1945, pay: 1.3, odds: -0.02 },
  ],
  cars: [
    { key: 'dealer', blurb: 'A dealer on {street} has twelve new cars on the lot and one night man, who has a girl.', pay: 1.1, odds: 0.03 },
    { key: 'valet', blurb: 'The garage on {street} keeps the rich men\'s cars overnight, and the night boy can be taught to leave a key in the wrong pocket.', odds: 0.05, heat: -1 },
    { key: 'export', blurb: 'A man at the docks is shipping eighty cars overseas in a container and does not much mind what they are.', from: 1960, pay: 1.3, docks: true },
    { key: 'rental', blurb: 'A rental agency on {street} has a fleet of new cars and a manager who counts them on Fridays.', from: 1955, pay: 1.05 },
    { key: 'theatre', blurb: 'The theatres let out at eleven, and every car on the block belongs to somebody who will not be back before one.', night: true, odds: 0.05, wt: 0.9 },
  ],
  warehouse: [
    { key: 'bonded', blurb: 'A bonded shed at {place} holds whisky that has paid its duty and is waiting for a boat, and the night watchman is somebody\'s uncle.', from: 1934, pay: 1.2 },
    { key: 'cold', blurb: 'A cold store at {place} has two tons of frozen meat, a broken compressor and a sale on Tuesday.', odds: 0.04, pay: 0.8, heat: -1 },
    { key: 'holiday_stock', blurb: 'The toys and decorations for the whole city are in {place} for six weeks before Christmas.', months: [8, 9, 10], pay: 1.3 },
    { key: 'tenant', blurb: 'Somebody rents half of {place} for a business of his own and has just stored forty crates of things he would rather the owner did not see.', pay: 0.9, heat: -2 },
    { key: 'fire_damaged', blurb: 'A warehouse at {place} had a small fire last week, and the insurance company has not sent anyone yet. Everything in it is damaged, which is to say cheap and easy to carry.', odds: 0.05, pay: 0.8 },
  ],
  stamps: [
    { key: 'cousin', blurb: 'The clerk who stamps the books at the ration board on {street} has a cousin who has been trying for a month to find a way to bring his mother more sugar.', odds: 0.05 },
    { key: 'train', blurb: 'A tin box of unused stamp sheets goes from the printing office to the ration boards on the Monday train, in the care of a boy who is eighteen.', pay: 1.2, heat: 2 },
    { key: 'vestry', blurb: 'The parish on {street} runs a stamp collection for the troops, and the boxes sit in the vestry all week with the door off the latch.', pay: 0.8, odds: 0.04, heat: -2 },
  ],
  pilfer: [
    { key: 'coffee', blurb: 'A coffee ship has been tied up three days at {place} waiting for a berth, and every night the hatch crew goes down for the cargo with a sack.', pay: 0.9, odds: 0.04 },
    { key: 'strike', blurb: 'The pier is quiet for the strike, and the ship\'s cargo is guarded by two men who have been told they will not be paid.', odds: 0.06, wt: 0.8 },
    { key: 'banana', blurb: 'A boat from the islands is unloading bananas and something else at {place}, and the something else is not on the manifest.', from: 1920, to: 1970, pay: 1.15 },
    { key: 'perfume', blurb: 'A French boat with perfume and champagne is in at {place} before Christmas, and the men who sling the cargo have a cousin for every case.', months: [9, 10, 11], pay: 1.25, heat: 1 },
  ],
};
