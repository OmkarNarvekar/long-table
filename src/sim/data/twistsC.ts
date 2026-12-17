// The premises of the old paper, smuggling, politics and family kinds.
import type { Twist } from './jobs';

export const TWISTS_C: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- paper
  torch: [
    { key: 'ovens', blurb: 'Three ovens have gone wrong at {place} since October, and the owner can tell you to the penny what the policy pays for an oven. He has asked the insurance man twice. Nobody asks twice by accident.', venues: ['bakery'], odds: 0.03 },
    { key: 'season', blurb: 'Bad summer at {place}. Nobody came, the ice cream man quit, and the owner knows to the day how much the policy pays and when it runs out.', months: [8, 9], pay: 1.1 },
    { key: 'partners', blurb: 'Two partners own {place} and they have not spoken since the christening. One of them would like the other\'s half of the building to burn with the policy still in his own name.', pay: 1.2, odds: -0.03 },
    { key: 'cars', blurb: 'There are three customers\' cars in the garage at {place}, one of them a Packard with the owner\'s wife\'s fur in the back seat. A fire there pays three times, and somebody will be crying about the fur.', venues: ['garage'], pay: 1.3, heat: 2 },
    { key: 'cold', blurb: 'Coldest week of the winter, and everybody at {place} has a space heater plugged into something it should not be. Nobody will think a fire strange. They will think it overdue.', months: [11, 0, 1], odds: 0.05, heat: -2 },
  ],
  bustout: [
    { key: 'wine', blurb: 'The owner of {place} has bought wine on credit for nine months, and drinks a good deal of it himself. The wine merchant is a friend of the family, which is the only reason he is still alive to be robbed.', pay: 0.9, odds: 0.03 },
    { key: 'holiday', blurb: 'The new restaurant at {place} opened on a loan and a chef who cries when you send the veal back. Come the holidays he will order everything in the city, on paper, and pay for none of it.', months: [9, 10], pay: 1.3 },
    { key: 'nightclub', blurb: 'The singer at {place} sells the room out every night. The manager cannot add, drinks his lunch, and keeps the books in a hatbox. In a week they will be public.', venues: ['nightclub'], pay: 1.25, heat: 2 },
    { key: 'gambler', blurb: 'The owner of {place} owes the book more than the place is worth. A man in a good suit told him over coffee that he is going to be sold to somebody. He has stopped eating the coffee cake.', odds: 0.04 },
  ],
  queer: [
    { key: 'tens', blurb: 'The new tens have been out a year and nobody in a shop has learned to look at the portrait. The girl at the candy counter thinks the man on it looks constipated, and that is as far as her inspection goes.', from: 1935, to: 1990, pay: 0.9, odds: 0.04 },
    { key: 'race_day', blurb: 'Big card at the Gardens on Saturday. Forty thousand people, every one of them drunk or hopeful, and not one looking at his change.', months: [4, 5, 8, 9], pay: 1.25, heat: 2 },
    { key: 'rush', blurb: 'The week before Christmas every shop on {street} is three deep at the counter and the owners are too busy to look at a bill. A man could pass a button and get a nod.', months: [10, 11], pay: 1.2, odds: 0.04 },
    { key: 'threads', blurb: 'The new bills have a thread and a watermark. A man in a basement with a magnifying glass and a bad chest has worked out the thread, and wants to be paid like a surgeon.', from: 1991, pay: 1.2, odds: -0.04, heat: 2 },
  ],
  plastic: [
    { key: 'hotel', blurb: 'The concierge at the hotel on {street} sees four hundred cards a day. He has a pocket reader, a daughter at college and a hat he has been told to keep his mouth under.', pay: 1.1 },
    { key: 'airline', blurb: 'A man at an airline reservations desk has a list of every card that bought a ticket this year. He keeps it in his sock, on account of a rumour about the cleaners.', pay: 1.2, odds: 0.03, heat: 2 },
    { key: 'telephone', blurb: 'The mail-order catalogue takes its orders by telephone all week. The girl who types them cannot spell, but she never forgets a number, and she has just been passed over for a raise.', from: 1975, to: 2005, odds: 0.05 },
    { key: 'pump', blurb: 'The pump on {street} reads every card twice. The kid at the till has never once been asked why, and would not tell you if he were.', from: 1985, pay: 0.9, heat: -2 },
  ],
  stock: [
    { key: 'pump', blurb: 'A drug company with a cure and no licence is about to be talked up by every broker with a telephone, first thing Monday. Half of them will believe it by lunch, which is the beauty of it.', pay: 1.2, heat: 3 },
    { key: 'merger', blurb: 'There is a merger that gets announced on Thursday. It has been mentioned, for a fee, to a few men who have been very quiet since and have all bought the same new overcoat.', pay: 1.3, odds: 0.03, heat: 2 },
    { key: 'launch', blurb: 'A technology company goes public in the autumn, and its underwriter has been very kind to a friend of the family. Lunch at the good place. Twice.', from: 1995, pay: 1.35, odds: -0.03 },
    { key: 'boiler', blurb: 'The boiler room on {street} has a new script, forty salesmen in clip-on ties, and a widow on every list. Nobody in there has ever said the company\'s name twice the same way.', pay: 1.0, odds: 0.04 },
  ],
  fuel: [
    { key: 'dealer', blurb: 'A distributor on {street} has paid no tax on forty million gallons. The books are three companies deep and the third is a dentist.', pay: 1.2 },
    { key: 'winter', blurb: 'Heating oil in January. The whole city is cold, every tank in it is empty, and nobody is asking whose oil it is as long as it comes before the pipes freeze.', months: [11, 0, 1], pay: 1.3, odds: 0.03 },
    { key: 'trucks', blurb: 'The tank trucks at {place} carry two kinds of paper. One is shown to men in uniform. The other is in the driver\'s shoe.', odds: 0.04, heat: -2 },
  ],
  bid: [
    { key: 'bridge', blurb: 'The city is putting a bridge approach out to bid, and the concrete companies have a very comfortable arrangement among themselves. They share a golf club. None of them can play.', pay: 1.3 },
    { key: 'housing', blurb: 'A public housing project is on the table, and each concrete company has been told whose turn it is. One of them has not been told yet and is making a scene at the Elks.', pay: 1.1, odds: 0.03 },
    { key: 'sewer', blurb: 'A sewer contract in the next borough has one low bidder, and the low bidder has a cousin in the engineer\'s office. Nobody is hiding it. That is how sure they are.', pay: 0.9, heat: -2 },
    { key: 'stadium', blurb: 'They have drawn up the stadium three times, and each time somebody different won the steel. This time the architect\'s wife wants the box seats, which complicates things.', from: 1960, pay: 1.4, heat: 2 },
  ],
  pension: [
    { key: 'hotel', blurb: 'The hotel workers\' fund has a hundred million dollars sitting in it and a trustee who would love to lend some to a man building a hotel. The trustee has a boat and a second wife, in that order.', pay: 1.25 },
    { key: 'building', blurb: 'A friendly local\'s fund will lend on a building nobody else wants, to a man who is not looking for a building. Everybody at the lunch has agreed not to ask why.', odds: 0.03 },
    { key: 'nursing_home', blurb: 'A nursing home needs a mortgage, and the pension fund of an old union needs a friend. Grandmothers will be sitting in the lobby throughout.', pay: 0.9, heat: -2 },
    { key: 'casino', blurb: 'A man has a licence for a hotel with a gambling room and a very large loan he swears he will pay back from the table. He swears it a lot.', from: 1970, pay: 1.4, heat: 3 },
  ],
  gas: [
    { key: 'sticker', blurb: 'A clerk at the ration board will turn A stickers into B stickers for ten dollars a book, and keeps both kinds in a drawer under his lunch.', odds: 0.04 },
    { key: 'fleet', blurb: 'A trucking firm holds a B sticker for each of forty trucks and burns a tenth of what they allow. The owner\'s own Buick has never run dry, which tells you the rest.', pay: 1.2 },
    { key: 'black_pump', blurb: 'There is a pump behind {place} that serves any car at any hour, cash only, from a tank that is on no ledger. The man who works it wears a priest\'s collar on Sundays.', pay: 0.85, heat: -2 },
  ],

  // ---------------------------------------------------------------- smuggling
  rumrun: [
    { key: 'winter', blurb: 'A schooner has sat offshore a week in ice and fog. The captain wants to be rid of his cargo before his crew is rid of him, and the cook has started praying out loud.', months: [11, 0, 1], pay: 1.2, odds: -0.03 },
    { key: 'ketch', blurb: 'A fast ketch out of the islands can do the run in one night. Her skipper has never been caught, and will tell you so before you ask, and again after.', odds: 0.04 },
    { key: 'second_boat', blurb: 'Another outfit\'s boat is due the same night, and the coastguard has one cutter in the sound. It will be a very polite race, up to the point where it is not.', pay: 1.15, heat: 2, odds: -0.02 },
    { key: 'dories', blurb: 'A fleet of dories brings a hundred cases each in at dusk, off a trawler that is fishing, as far as anyone can see. It has not caught a fish since March.', odds: 0.03, pay: 0.9 },
  ],
  still: [
    { key: 'church', blurb: 'The cellar of the church hall on {street} has a dry floor and a good drain. The sexton needs money since his wife took ill and has agreed to hear nothing, which for a sexton is easy.', odds: 0.04 },
    { key: 'bakery', blurb: 'The ovens in the back of a bakery on {street} burn all night, and nobody in the district would notice a smell of yeast. Or of anything that is not yeast.', pay: 1.1 },
    { key: 'stable', blurb: 'A stable on {street} has had no horses for six years. It has a loft, a well, and a landlord who has been out of the country on his mother\'s account since spring.', heat: -1, odds: 0.03 },
  ],
  cigs: [
    { key: 'tax_hike', blurb: 'The state has raised the tax on cigarettes again. A carton costs two dollars less one state over, and a man with a trunk can do the sum on his fingers.', pay: 1.2 },
    { key: 'duty_free', blurb: 'A cargo of duty-free cigarettes sits on a ship at the pier, and the ship\'s purser has a nephew with a truck. The nephew also has an opinion of what the truck is worth.', docks: true, pay: 1.15 },
    { key: 'vending', blurb: 'Every cigarette machine on the avenue is stocked by one man who buys from one wholesaler. The wholesaler is open to a better offer, and sulks at the one he has.', odds: 0.03 },
    { key: 'toll', blurb: 'The road to the state line crosses a bridge with a toll booth, and the tollman waves through any truck that blinks its lights twice. He likes to be thanked at Christmas, in an envelope.', odds: 0.05, heat: -2 },
  ],
  guns: [
    { key: 'surplus', blurb: 'Army surplus is cheap and nobody asks. A warehouse in the next state sells carbines by the crate, and the sergeant who runs it still salutes the money.', from: 1945, to: 1955, pay: 1.1 },
    { key: 'old_country', blurb: 'Men in the old country want rifles and have gold. A sailor on a boat for Naples is the only man who knows, and he has been drinking on the strength of it.', from: 1920, to: 1950, pay: 1.2 },
    { key: 'gunsmith', blurb: 'The gunsmith on {street} has a bench of pistols with the numbers filed off, and a licence that is always up to date. His own mother has never been inside the shop.', odds: 0.04, heat: 2 },
    { key: 'island', blurb: 'The government of a small island needs a hundred rifles and has not said where it plans to put them. The man who came to ask wore white shoes in November.', from: 1950, pay: 1.3, heat: 3 },
  ],
  package: [
    { key: 'diplomat', blurb: 'A man with a diplomatic passport carries a bag nobody is permitted to open. He has a very high opinion of himself and a very small hat.', pay: 1.2, odds: -0.03 },
    { key: 'stewardess', blurb: 'A stewardess on a flight from overseas has a doll in her bag and a boyfriend who needs a favour. She does not like the doll. It has one eye.', from: 1960, pay: 1.1, odds: 0.03 },
    { key: 'used_cars', blurb: 'A shipment of used cars from overseas, and something in every door. The man who sold them swears they were all owned by one old lady, who is dead.', from: 1970, pay: 1.3, heat: 3 },
  ],

  // ---------------------------------------------------------------- politics
  ballots: [
    { key: 'absentee', blurb: 'The absentee ballots from the hospitals and nursing homes on {street} are collected by a man with a pen. A great many old people turn out to have changed their minds in the same handwriting.', odds: 0.04, heat: -2 },
    { key: 'machine_key', blurb: 'The man who holds the keys to the voting machines will not be at home on Election Eve. His wife has been told to say he went to Albany for a cousin\'s hernia.', pay: 1.2 },
    { key: 'challengers', blurb: 'The other side has challengers at every table, with lists, and a lawyer who is persistent and does not drink. Nobody can do anything with a man who does not drink.', odds: -0.05, heat: 2 },
    { key: 'buses', blurb: 'Buses full of friends of the family tour the polling places all day. Not one of them is sure how many times he has voted, and two have asked for lunch money each time.', pay: 1.1, heat: 3 },
  ],
  inspector: [
    { key: 'fire', blurb: 'The fire marshal has been to the club on {street} three times this month with a measuring tape and a new notebook. He measures the same door every time and writes down something different.', pay: 1 },
    { key: 'health', blurb: 'The health inspector has found something in the kitchen of every restaurant on {street} that the family has a share in. Last week it was a mouse. It was, the owner swears, a very clean mouse.', odds: 0.03 },
    { key: 'building', blurb: 'The building inspector who used to be a friend has been transferred to Queens, and his replacement is young, has read the code, and brings his own sandwich.', odds: -0.04 },
    { key: 'licence', blurb: 'The man who renews the licences on {street} has just discovered the word "irregular". He is using it very freely, and he has begun to smile when he does.', odds: 0.02 },
  ],

  // ---------------------------------------------------------------- the family's work
  windows: [
    { key: 'corner', blurb: 'A boy from {rival} stands on the corner of {street} every night with a paper bag, doing nothing. Everybody knows who pays him. He has taken to whistling.', odds: 0.03 },
    { key: 'bars', blurb: '{rival} has offered the bars on {street} a better price, and two of them said yes before the salesman finished his drink.', heat: 2 },
    { key: 'cousin', blurb: 'A cousin of a man in the family has taken a job with {rival}, and the family would like him reminded where his people are. His mother has already been told he is sick.', odds: 0.04, heat: -2 },
    { key: 'wreath', blurb: '{rival} sent a wreath the size of a door to a funeral on {street} that was not theirs. There was a ribbon on it with their name. The family has noticed.', odds: -0.02 },
  ],
  body: [
    { key: 'farm', blurb: 'A farm out past the last bus stop has a pond and a farmer who owes the family and has never once asked what for. He keeps pigs, and the pigs are not fussy.', odds: 0.04, heat: -1 },
    { key: 'foundation', blurb: 'There is a building going up on {street}, and the foundation gets poured at six in the morning. The foreman is a man who counts his own fingers every day and has never once been wrong.', pay: 1.1, odds: 0.03 },
    { key: 'cemetery', blurb: 'A grave dug for Thursday\'s funeral has come out a foot too deep. The gravedigger has been paid to swear it was always so, and the priest has been told not to measure.', heat: -2 },
    { key: 'incinerator', blurb: 'The incinerator at the back of {place} burns every night, and the man who minds it is a dull man who reads the racing form and has no interest in anything it eats.', odds: 0.05 },
  ],
  driver: [
    { key: 'wedding', blurb: 'The boss\'s daughter marries on Saturday, and somebody has to drive the bride\'s mother, who will not be hurried and has opinions about the corners.', pay: 1.2 },
    { key: 'sunday', blurb: 'The boss goes to see his mother every Sunday at the same hour, and wants a man at the wheel who does not talk. He brings her a cake. She says it is dry.', odds: 0.03 },
    { key: 'meeting', blurb: 'The boss goes to a meeting in another borough. The driver waits three hours outside it, eating from a paper bag, and is asked nothing when it is over. That is the job.', odds: -0.02 },
  ],
};
