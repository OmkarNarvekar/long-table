// The premises of the old big scores and thefts: the same payroll, the same bank, but not the same one twice.
import type { Twist } from './jobs';

export const TWISTS_A: Record<string, Twist[]> = {
  payroll: [
    { key: 'ice', label: 'Take the ice yard payroll', blurb: 'The ice and coal yard on {street} pays its drivers in cash on Saturday mornings. The man who carries the satchel is sixty, walks, and complains about his feet to anybody on the pavement.', from: 1920, to: 1955, odds: 0.03 },
    { key: 'shipyard', label: 'Take the shipyard payroll', blurb: 'The shipyard pays off on the pier at four o\'clock, in envelopes, with two watchmen and a dog. The dog is the one to worry about.', docks: true, heat: 3, pay: 1.2 },
    { key: 'christmas', blurb: 'The week before Christmas the plant on {street} pays double wages and a turkey voucher, and there has never been so much cash on the premises.', months: [10, 11], pay: 1.4, heat: 3,
      approach: { key: 'turkey', label: 'As the men who deliver the turkeys', hint: 'A van, white coats, and nobody looks at a man carrying a box.', skill: 'cunning', odds: 0.05 }, win: ['Nobody looks at a man carrying a turkey. You walked out the front gate with the satchel under it, and the guard wished you a merry Christmas and asked if the bird was a big one.'] },
    { key: 'laundry', label: 'Take the laundry payroll', blurb: 'The steam laundry on {street} pays two hundred girls in cash on Friday afternoons. The paymaster is a big woman in a black hat who has never once been late, and never once alone.', from: 1920, to: 1965, odds: 0.04, pay: 0.85 },
    { key: 'cannery', blurb: 'The cannery on {street} pays off its seasonal hands in cash on the last day of the pack. Six hundred of them stand in a line at the gate smelling of fish and singing.', months: [7, 8, 9], pay: 1.25, wealthMax: 2 },
    { key: 'streetcar', label: 'Take the streetcar barn\'s count', blurb: 'The streetcar barn on {street} counts the fares overnight in a room with one door. The satchel goes to the bank at six with a guard who reads the racing page the whole way.', from: 1920, to: 1955, heat: -2 },
  ],
  bank: [
    { key: 'branch', label: 'Rob the little branch', blurb: 'The little branch on {street} has a manager who opens at nine on the dot, alone, with a key on a chain. He goes in by the side door and says good morning to the cat.', odds: 0.05, pay: 0.7, heat: -4 },
    { key: 'timer', blurb: 'The vault at the bank on {street} is on a time lock that opens at nine. For ninety seconds either side of it the great door is just a door, and the vault man is always late with his coffee.', odds: 0.02, pay: 1.1 },
    { key: 'payday', label: 'Rob the bank on payday', blurb: 'The bank on {street} cashes every pay envelope in the district on Friday. By Thursday night the money is in, in canvas bags, in a room with a lock you could open with a hairpin.', pay: 1.2, heat: 2 },
    { key: 'christmas_club', blurb: 'The Christmas club at the bank on {street} pays out in November. Four thousand families\' dimes and quarters sit in the vault for a fortnight, and every one of them is saved for a goose.', months: [9, 10], pay: 1.35, heat: 3, from: 1920, to: 1975 },
    { key: 'drive_in', label: 'Rob the new branch', blurb: 'The new branch on {street} has a drive-up window and a back office door that sticks. The manager is proud of a camera he calls state of the art. Nobody has ever plugged it in.', from: 1955, odds: 0.03, pay: 0.9,
      approach: { key: 'window', label: 'Through the drive-up window, in a very ordinary car', hint: 'A woman in a hat with a note. The teller was trained for a man.', skill: 'presence', odds: 0.02, trait: 'handsome' },
      win: ['The teller had been trained for a man. The woman in the hat who slid the note under the glass was not one, and the drawer was out on the ledge before the girl had finished reading.'] },
  ],
  armored: [
    { key: 'department', blurb: 'Every Thursday the armoured car for the department stores on {street} stops twice at the same depot, and the second time the guards are tired and one of them is eating.', odds: 0.03 },
    { key: 'bank_run', blurb: 'A bank\'s own armoured car does the Friday round of the branches on {street}, with one stop at a diner. The guards have a standing order there: two eggs, rye, and the whole crew in the booth.', from: 1940, pay: 1.1 },
    { key: 'christmas', blurb: 'Come the week before Christmas the armoured cars run double, and the depot on {street} sits on an extra night\'s cash behind the same two locks. Same two. Nobody bought a third.', months: [10, 11], pay: 1.35, heat: 3 },
    { key: 'new_depot', blurb: 'A new depot on {street} has a camera over the gate and a dog, and everybody says it\'s perfect. Nobody has looked at the loading bay, where a man props the door with a milk crate.', from: 1965, odds: -0.02, pay: 1.2 },
    { key: 'replacements', blurb: 'With the drivers a week out on strike, the company is running the cars with replacements, two to a truck. They don\'t know the route, and they don\'t know each other, and one of them is already sick of the other.', odds: 0.06, heat: 2, wt: 0.7 },
  ],
  jeweller: [
    { key: 'estate', blurb: 'A jeweller on {street} bought a dead woman\'s collection from the family for a song, and it sits in his safe until the appraiser comes Friday. The family is still arguing over the price in the hallway.', pay: 1.25 },
    { key: 'exchange', blurb: 'The diamond exchange on {street} is a room of men in dark coats passing stones in envelopes and shaking hands on it. Fridays they all go home early, to their wives, for fish.', from: 1930, pay: 1.15, heat: 2 },
    { key: 'christmas', blurb: 'A jeweller on {street} has the Christmas window in. The whole stock sits in velvet trays for the week behind one pane of glass and a card that says Please Admire.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'showroom', label: 'Knock over the showroom', blurb: 'A showroom on {street} is by appointment only: a bell, a very quiet man, and a buzzer that lets you in and locks the door behind you. Nobody gets a cigar.', from: 1950, odds: -0.03, pay: 1.3, heat: 2 },
    { key: 'dresser', blurb: 'The window dresser at a jeweller on {street} was fired after eleven years and is very sorry about it, in a bar, loudly. He knows every case, every key and which one rings.',
      approach: { key: 'dresser', label: 'The fired window dresser lets you in', hint: 'He knows the cases and the alarm. He wants a share and an apology, in that order.', skill: 'cunning', odds: 0.08 },
      win: ['The window dresser let you in by the stock-room door with a bow and an apology of his own. He knew the cases and which of them rang. He went home with his share and slept eleven hours.'] },
  ],
  loft: [
    { key: 'season', blurb: 'The fall furs just came in at a loft on {street}. Every dealer in the district comes to feel them on Monday, and they talk about mink like it\'s their mother.', months: [8, 9], pay: 1.2 },
    { key: 'dyer', label: 'Empty the fur dyer\'s loft', blurb: 'A fur dyer on {street} has two hundred pelts hanging to dry in a loft with a window nobody ever locks. The place smells like a wet dog\'s funeral.', odds: 0.05, pay: 0.85 },
    { key: 'picket', blurb: 'The garment loft on {street} is on strike. The owner locked the coats in a back room away from the pickets, who go home at six for their suppers like everyone else.', from: 1920, to: 1960, heat: 2, odds: 0.03 },
    { key: 'cold', label: 'Empty the cold vault', blurb: 'The summer furs sit in a cold vault on {street} until fall, on tickets. The vault man drinks, and the tickets are in a cigar box.', months: [4, 5, 6, 7], odds: 0.05 },
  ],
  airfield: [
    { key: 'night_freight', blurb: 'The night freight from overseas lands at one in the morning, and the whole load stands on the tarmac for twenty minutes before anybody signs for it. The ground crew uses the time to smoke.', pay: 1.1 },
    { key: 'customs', blurb: 'The bonded shed at the field holds goods that haven\'t cleared customs. The customs man has a daughter in a hospital with a French name and a bill to match.', odds: 0.04, heat: -2 },
    { key: 'mail_van', blurb: 'The registered mail van leaves the field for the main post office at four, and the driver has been known to stop for a coffee and a sticky bun, with the van unlocked.', pay: 0.9, heat: 3 },
    { key: 'diamond', label: 'Meet the diamond flight', blurb: 'A flight from the cutters overseas lands on Tuesdays with a courier and a pouch. The customs inspector has never once opened the pouch, and has a new Buick.', from: 1955, pay: 1.35, odds: -0.03, heat: 3 },
  ],
  bonds: [
    { key: 'lunch', blurb: 'A brokerage clerk eats a liverwurst sandwich on a bench on {street} every day at twelve, with a briefcase between his feet. He never looks at it. He looks at the pigeons.', pay: 0.8, heat: -2 },
    { key: 'widow', blurb: 'A widow on {street} keeps her late husband\'s bearer bonds in a shoebox in a closet, under the galoshes. She has a very bad opinion of banks and a worse one of her son-in-law.', pay: 0.7, odds: 0.06, heat: -3 },
    { key: 'sunday_move', blurb: 'The bank moves a block of municipal bonds to a new vault on Sunday, by car, with one guard in the front seat. They told him it was routine. He brought a thermos.', pay: 1.3, heat: 3 },
    { key: 'coupons', blurb: 'A brokerage mails coupons to its clients every quarter in plain brown envelopes. Every envelope is worth a thousand dollars to the right man, and the mailman is whistling.', from: 1955, pay: 0.9, odds: 0.04 },
  ],

  truck: [
    { key: 'beer', blurb: 'A brewery truck leaves {place} every Monday at five with forty barrels. The driver stops at the same bar every time, for one beer, which is a lie.', from: 1934, odds: 0.03 },
    { key: 'appliance', blurb: 'Eighty television sets, two hundred toasters and one hotel stove go out of {place} every Thursday in a single truck. Somebody\'s wedding list, you\'d think.', from: 1950, pay: 1.25, heat: 1 },
    { key: 'tobacco', blurb: 'The tobacco wholesaler\'s truck makes its rounds from {place} on the first of the month with every cigarette in the district in the back, and a driver who smokes a pipe, to be different.', pay: 1.1 },
    { key: 'toys', blurb: 'The toy truck for the department stores leaves {place} in October with every doll in the state, staring out the back through the slats. The driver sleeps in the cab with his hat on his face.', months: [8, 9, 10], pay: 1.2, odds: 0.03 },
    { key: 'silk', blurb: 'A truck of raw silk for the mills in the north leaves {place} on the night boat\'s schedule, with one driver eating his supper in the cab out of a paper napkin.', from: 1920, to: 1945, pay: 1.3, odds: -0.02 },
  ],
  cars: [
    { key: 'dealer', blurb: 'A dealer on {street} has twelve new cars on the lot and one night man, who has a girl. She comes by at ten. He is not looking at the cars.', pay: 1.1, odds: 0.03 },
    { key: 'valet', blurb: 'The garage on {street} keeps the rich men\'s cars overnight. The night boy can be taught to leave a key in the wrong pocket, for a five.', odds: 0.05, heat: -1 },
    { key: 'export', blurb: 'A man at the docks is shipping eighty cars overseas in containers and doesn\'t much mind whose they are. He says it with a toothpick in his mouth.', from: 1960, pay: 1.3, docks: true },
    { key: 'rental', blurb: 'A rental agency on {street} has a fleet of new cars and a manager who counts them on Fridays, and only on Fridays, with a clipboard, and his lips moving.', from: 1955, pay: 1.05 },
    { key: 'theatre', blurb: 'The theatres let out at eleven, but the men who own the cars on the block are in the bars next door and won\'t be back before one.', night: true, odds: 0.05, wt: 0.9 },
  ],
  warehouse: [
    { key: 'bonded', blurb: 'A bonded shed at {place} holds whisky that has paid its duty and waits for a boat. The night watchman is somebody\'s uncle, and the somebody is not saying whose.', from: 1934, pay: 1.2 },
    { key: 'cold', blurb: 'A cold store at {place} has two tons of frozen meat, a broken compressor and a sale on Tuesday. By Tuesday the meat is gravy. Move it Monday.', odds: 0.04, pay: 0.8, heat: -1 },
    { key: 'holiday_stock', blurb: 'Every toy soldier, tin drum and tinsel angel in the city sits in {place} for six weeks before Christmas, and the lock on the door is the same one they bought in 1931.', months: [8, 9, 10], pay: 1.3 },
    { key: 'tenant', blurb: 'Somebody rents half of {place} for a business of his own and just brought in forty crates of things he\'d rather the landlord didn\'t see. He\'s been sweating through his collar all week.', pay: 0.9, heat: -2 },
    { key: 'fire_damaged', blurb: 'A warehouse at {place} had a small fire last week, and the insurance company has not sent anyone yet. Everything in it is damaged, so cheap, and everything smells of smoke, so nobody asks.', odds: 0.05, pay: 0.8 },
  ],
  stamps: [
    { key: 'cousin', blurb: 'The clerk who stamps the books at the ration board on {street} has a cousin who has spent a month trying to get his mother more sugar. She makes a cake for every saint and the saints are many.', odds: 0.05 },
    { key: 'train', blurb: 'A tin box of unused stamp sheets goes from the printing office to the ration boards on the Monday train, in the care of a boy of eighteen with pimples and a very new hat.', pay: 1.2, heat: 2 },
    { key: 'vestry', blurb: 'The parish on {street} runs a stamp collection for the troops. The boxes sit in the vestry all week with the door off the latch, and Father is at the racetrack, praying.', pay: 0.8, odds: 0.04, heat: -2 },
  ],
  pilfer: [
    { key: 'coffee', blurb: 'A coffee ship has been tied up three days at {place} waiting for a berth. Every night the hatch crew goes down with a sack, and the whole pier smells like breakfast.', pay: 0.9, odds: 0.04 },
    { key: 'strike', blurb: 'The pier is dead for the strike, and the ship\'s cargo is guarded by two men who have just been told they won\'t be paid. They are not eager.', odds: 0.06, wt: 0.8 },
    { key: 'banana', blurb: 'A boat from the islands is unloading bananas and something else at {place}. The something else is not on the manifest and has been seen to move.', from: 1920, to: 1970, pay: 1.15 },
    { key: 'perfume', blurb: 'A French boat with perfume and champagne is in at {place} before Christmas. The men who sling the cargo have a cousin for every case and a wife for every bottle of scent.', months: [9, 10, 11], pay: 1.25, heat: 1 },
  ],
};
