// The premises of the old paper, smuggling, politics and family kinds.
import type { Twist } from './jobs';

export const TWISTS_C: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- paper
  torch: [
    { key: 'ovens', blurb: 'The ovens at {place} have been going wrong all winter, and the owner has been working out exactly what the policy pays for an oven.', venues: ['bakery'], odds: 0.03 },
    { key: 'season', blurb: 'It has been a bad summer at {place}, and the owner knows to the day how much the policy pays and when it runs out.', months: [8, 9], pay: 1.1 },
    { key: 'partners', blurb: 'Two partners own {place}, and one of them would like the other\'s half of the building to burn with the policy still in his own name.', pay: 1.2, odds: -0.03 },
    { key: 'cars', blurb: 'The garage at {place} has three customers\' cars in it, and a fire there pays three times.', venues: ['garage'], pay: 1.3, heat: 2 },
    { key: 'cold', blurb: 'It is the coldest week of the winter and everybody at {place} has a space heater. Nobody will think it strange.', months: [11, 0, 1], odds: 0.05, heat: -2 },
  ],
  bustout: [
    { key: 'wine', blurb: 'The owner of {place} has been buying wine on credit for nine months, and the wine merchant is a friend of the family.', pay: 0.9, odds: 0.03 },
    { key: 'holiday', blurb: 'A new restaurant at {place}, opened on a loan and a very good chef, is about to order everything it can for the holiday rush.', months: [9, 10], pay: 1.3 },
    { key: 'nightclub', blurb: 'The nightclub at {place} has a singer who sells it out and a manager who cannot add, and the books are a week from becoming public.', venues: ['nightclub'], pay: 1.25, heat: 2 },
    { key: 'gambler', blurb: 'The owner of {place} owes the book more than the place is worth, and has been told by a man in a good suit that he is going to be sold to somebody.', odds: 0.04 },
  ],
  queer: [
    { key: 'tens', blurb: 'The new tens have been out a year, and nobody in a shop has learned to look at the portrait.', from: 1935, to: 1990, pay: 0.9, odds: 0.04 },
    { key: 'race_day', blurb: 'A big card at the Gardens on Saturday: forty thousand people who are not looking at their change.', months: [4, 5, 8, 9], pay: 1.25, heat: 2 },
    { key: 'rush', blurb: 'In the week before Christmas every shop on {street} is too busy to look at a bill.', months: [10, 11], pay: 1.2, odds: 0.04 },
    { key: 'threads', blurb: 'The new bills have a thread and a watermark, and a man in a basement has worked out the thread.', from: 1991, pay: 1.2, odds: -0.04, heat: 2 },
  ],
  plastic: [
    { key: 'hotel', blurb: 'The concierge at the hotel on {street} sees four hundred cards a day, and has a pocket reader and a daughter in college.', pay: 1.1 },
    { key: 'airline', blurb: 'A man at an airline\'s reservations desk has a list of every card that bought a ticket this year.', pay: 1.2, odds: 0.03, heat: 2 },
    { key: 'telephone', blurb: 'The telephone orders for the mail-order catalogue come in all week, and the girl who types them has a very good memory for numbers.', from: 1975, to: 2005, odds: 0.05 },
    { key: 'pump', blurb: 'A pump on {street} reads every card twice, and the man at the till has never once been asked why.', from: 1985, pay: 0.9, heat: -2 },
  ],
  stock: [
    { key: 'pump', blurb: 'A drug company with a cure and no licence is going to be talked up by every broker with a telephone, on a Monday morning.', pay: 1.2, heat: 3 },
    { key: 'merger', blurb: 'A merger that will be announced on Thursday has been mentioned, for a fee, to a few people who have been very quiet since.', pay: 1.3, odds: 0.03, heat: 2 },
    { key: 'launch', blurb: 'A technology company is going public in the autumn, and its underwriter has been very kind to a friend of the family.', from: 1995, pay: 1.35, odds: -0.03 },
    { key: 'boiler', blurb: 'The boiler room on {street} has a new script and forty new salesmen, and every one of them has a widow on his list.', pay: 1.0, odds: 0.04 },
  ],
  fuel: [
    { key: 'dealer', blurb: 'A distributor on {street} has paid no tax on forty million gallons, and the books are three companies deep.', pay: 1.2 },
    { key: 'winter', blurb: 'It is heating oil in January: the whole city is cold, and every tank in it is buying.', months: [11, 0, 1], pay: 1.3, odds: 0.03 },
    { key: 'trucks', blurb: 'The tank trucks at {place} carry two kinds of paper, and only one of them is ever shown to a man in a uniform.', odds: 0.04, heat: -2 },
  ],
  bid: [
    { key: 'bridge', blurb: 'The city is putting a bridge approach out to bid, and the concrete companies have a very comfortable arrangement among themselves.', pay: 1.3 },
    { key: 'housing', blurb: 'A public housing project is on the table, and each of the concrete companies has been told whose turn it is.', pay: 1.1, odds: 0.03 },
    { key: 'sewer', blurb: 'A sewer contract in the next borough has one low bidder, and that bidder has a cousin in the engineer\'s office.', pay: 0.9, heat: -2 },
    { key: 'stadium', blurb: 'The stadium has been drawn up three times, and each time somebody different has won the steel.', from: 1960, pay: 1.4, heat: 2 },
  ],
  pension: [
    { key: 'hotel', blurb: 'The fund of the hotel workers has a hundred million dollars and a trustee who would like to lend some of it to a man who is building a hotel.', pay: 1.25 },
    { key: 'building', blurb: 'The fund of a friendly local is willing to lend on a building that nobody else wants, to a man who is not looking for a building.', odds: 0.03 },
    { key: 'nursing_home', blurb: 'A nursing home needs a mortgage, and the pension fund of an old union needs a friend.', pay: 0.9, heat: -2 },
    { key: 'casino', blurb: 'A man has a licence for a hotel with a gambling room and a very large loan he will pay back from the table.', from: 1970, pay: 1.4, heat: 3 },
  ],
  gas: [
    { key: 'sticker', blurb: 'A man at the ration board will turn A stickers into B stickers for a price, and he has a drawer of both.', odds: 0.04 },
    { key: 'fleet', blurb: 'A trucking firm has a B sticker for each of forty trucks, and uses a tenth of the gasoline the stickers allow.', pay: 1.2 },
    { key: 'black_pump', blurb: 'A pump behind {place} serves any car at any hour, on a cash basis, from a tank that is not on any ledger.', pay: 0.85, heat: -2 },
  ],

  // ---------------------------------------------------------------- smuggling
  rumrun: [
    { key: 'winter', blurb: 'A schooner has been waiting offshore for a week in ice and fog, and the captain wants to be rid of his cargo before he is rid of his crew.', months: [11, 0, 1], pay: 1.2, odds: -0.03 },
    { key: 'ketch', blurb: 'A fast ketch out of the islands can do the run in a night, and has a skipper who has never once been caught.', odds: 0.04 },
    { key: 'second_boat', blurb: 'Another outfit\'s boat is due the same night, and the coastguard has only one cutter in the sound.', pay: 1.15, heat: 2, odds: -0.02 },
    { key: 'dories', blurb: 'A fleet of dories brings a hundred cases each in at dusk from a trawler that is fishing, as far as anyone can see.', odds: 0.03, pay: 0.9 },
  ],
  still: [
    { key: 'church', blurb: 'The cellar of a church hall on {street} has a dry floor and a good drain, and the sexton has needed money since his wife fell ill.', odds: 0.04 },
    { key: 'bakery', blurb: 'The back of a bakery on {street} has ovens that burn all night, and nobody in the district would notice a smell of yeast.', pay: 1.1 },
    { key: 'stable', blurb: 'A stable on {street} has had no horses for six years, and has a loft, a well and a very discreet landlord.', heat: -1, odds: 0.03 },
  ],
  cigs: [
    { key: 'tax_hike', blurb: 'The state has raised the tax on cigarettes again, and the gap between this state and the next has never been wider.', pay: 1.2 },
    { key: 'duty_free', blurb: 'A cargo of duty-free cigarettes is on a ship at the pier, and the ship\'s purser has a nephew with a truck.', docks: true, pay: 1.15 },
    { key: 'vending', blurb: 'Every cigarette machine on the avenue is filled by a man who buys from the same wholesaler, and the wholesaler is open to a better offer.', odds: 0.03 },
    { key: 'toll', blurb: 'The road to the state line has a bridge with a toll booth, and a tollman who waves through any truck that blinks twice.', odds: 0.05, heat: -2 },
  ],
  guns: [
    { key: 'surplus', blurb: 'Army surplus is cheap and nobody asks: a warehouse in the next state sells carbines by the crate.', from: 1945, to: 1955, pay: 1.1 },
    { key: 'old_country', blurb: 'Men in the old country want rifles and have gold, and a sailor on a boat for Naples is the only man who knows.', from: 1920, to: 1950, pay: 1.2 },
    { key: 'gunsmith', blurb: 'A gunsmith on {street} has a bench of pistols with the numbers filed off and a licence that is always up to date.', odds: 0.04, heat: 2 },
    { key: 'island', blurb: 'A government on a small island needs a hundred rifles and has not said where it is going to put them.', from: 1950, pay: 1.3, heat: 3 },
  ],
  package: [
    { key: 'diplomat', blurb: 'A man with a diplomatic passport carries a bag nobody is permitted to open, and has a very high opinion of himself.', pay: 1.2, odds: -0.03 },
    { key: 'stewardess', blurb: 'A stewardess on a flight from overseas has a doll in her bag and a boyfriend who needs a favour.', from: 1960, pay: 1.1, odds: 0.03 },
    { key: 'used_cars', blurb: 'A shipment of used cars from overseas has something in each door.', from: 1970, pay: 1.3, heat: 3 },
  ],

  // ---------------------------------------------------------------- politics
  ballots: [
    { key: 'absentee', blurb: 'The absentee ballots from the hospitals and nursing homes on {street} are collected by a man who has a pen.', odds: 0.04, heat: -2 },
    { key: 'machine_key', blurb: 'The keys to the voting machines are held by a man who will not be at home on Election Eve.', pay: 1.2 },
    { key: 'challengers', blurb: 'The other side has challengers at every table with lists, and a lawyer who is very persistent.', odds: -0.05, heat: 2 },
    { key: 'buses', blurb: 'Buses full of friends of the family tour the polling places of the ward all day, and none of them is quite sure how many times he has voted.', pay: 1.1, heat: 3 },
  ],
  inspector: [
    { key: 'fire', blurb: 'The fire marshal has been to the club on {street} three times this month, with a measuring tape and a new notebook.', pay: 1 },
    { key: 'health', blurb: 'The health inspector has found something in the kitchen of every restaurant on {street} that the family has a share of.', odds: 0.03 },
    { key: 'building', blurb: 'A building inspector who used to be a friend has been transferred, and his replacement is young and has read the code.', odds: -0.04 },
    { key: 'licence', blurb: 'The man who renews the licences on {street} has discovered the word "irregular", and is using it very freely.', odds: 0.02 },
  ],

  // ---------------------------------------------------------------- the family's work
  windows: [
    { key: 'corner', blurb: 'A boy from {rival} stands on the corner of {street} every night with a paper bag, and everybody knows who pays him.', odds: 0.03 },
    { key: 'bars', blurb: '{rival} has been offering the bars on {street} a better price, and two of them have said yes.', heat: 2 },
    { key: 'cousin', blurb: 'A cousin of a man in the family has taken a job with {rival}, and the family would like him reminded where his people are.', odds: 0.04, heat: -2 },
    { key: 'wreath', blurb: '{rival} sent a very large wreath to a funeral on {street} that was not theirs, and the family has noticed.', odds: -0.02 },
  ],
  body: [
    { key: 'farm', blurb: 'A farm out beyond the last bus stop has a pond and a farmer who owes the family and has never asked what for.', odds: 0.04, heat: -1 },
    { key: 'foundation', blurb: 'A building going up on {street} has a foundation to pour at six in the morning.', pay: 1.1, odds: 0.03 },
    { key: 'cemetery', blurb: 'A grave dug for a funeral on Thursday has been made a foot too deep, and the gravedigger has been paid to say it was always so.', heat: -2 },
    { key: 'incinerator', blurb: 'The incinerator at the back of {place} burns every night, and the man who minds it is a very dull man.', odds: 0.05 },
  ],
  driver: [
    { key: 'wedding', blurb: 'The boss\'s daughter is being married on Saturday, and somebody has to drive the bride\'s mother, who does not like to be hurried.', pay: 1.2 },
    { key: 'sunday', blurb: 'The boss goes to see his mother every Sunday at the same hour, and would like somebody in the car who does not talk.', odds: 0.03 },
    { key: 'meeting', blurb: 'The boss is going to a meeting in another borough, and the driver will wait three hours outside it and be asked nothing when it is over.', odds: -0.02 },
  ],
};
