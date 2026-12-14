// The premises of the new fixes, muscle, paper, smuggling, politics and family work.
import type { Twist } from './jobs';

export const TWISTS_E: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- fixes
  padlock: [
    { key: 'christmas', label: 'Get the padlock off before Christmas', blurb: 'The padlock went on {place} the week before the holidays, and the owner has twenty staff, a hundred Christmas bookings and a note at the bank due on the first.', months: [10, 11], pay: 1.3 },
    { key: 'wedding', blurb: '{place} has a wedding breakfast booked for Saturday, with two hundred guests, a priest and a very large cake, and a federal padlock on the front door.', odds: 0.03, note: 'The whole parish will be at the door on Saturday.' },
    { key: 'mistake', blurb: 'The agents who padlocked {place} had the wrong address, or so the owner swears, and he has the lease to prove it, if only somebody would read it.', odds: 0.05, pay: 0.8, heat: -2 },
    { key: 'landlord', blurb: 'The landlord of {place} wants his tenant out before the lease runs, and has told the agents everything he knows, and a good deal that he does not.', odds: -0.03, pay: 1.1 },
    { key: 'election', blurb: 'The judge who ordered the padlock on {place} is standing for office in November, and a judge who is standing is a man who can be spoken to.', months: [8, 9, 10], odds: 0.04 },
  ],
  draft: [
    { key: 'priest', blurb: 'The priest of the parish has come himself, which does not happen, to ask for a boy who he says would make a very poor soldier and a very good husband.', pay: 0.9, heat: -2 },
    { key: 'tailor', blurb: 'A tailor on {street} has a son who is a very good tailor and a very bad shot, and he has said the family would pay anything, which is what men say.', pay: 1.1 },
    { key: 'widow', label: 'Keep a widow\'s last boy out of the army', blurb: 'A widow on {street} lost one son in the Pacific, and has been told that the other is next.', from: 1942, to: 1946, pay: 0.7, heat: -2, odds: 0.03 },
    { key: 'student', label: 'Keep a rich boy out of the army', blurb: 'A boy from a good family on {street} has been called up in the middle of his last term at the university, and his father has a great deal of money and no idea whom to ask.', wealthMin: 3, pay: 1.6, odds: -0.03 },
    { key: 'korea', blurb: 'Korea has taken the boys who were too young for the last war, and the mothers of the parish are lighting more candles than the church can sell.', from: 1950, to: 1953, pay: 1.15 },
    { key: 'lottery', label: 'Keep a boy out of the lottery', blurb: 'The lottery numbers are out and a boy from {street} has drawn a low one, and his mother has been to see everybody except the army.', from: 1969, to: 1973, pay: 1.2 },
  ],
  permit: [
    { key: 'church_hall', blurb: 'The parish wants a hall built behind the church on {street}, and the city has sat on the permit for four months over a drawing that nobody can find.', odds: 0.03, pay: 0.8, heat: -1 },
    { key: 'stand', blurb: 'A man with a fruit stand on {street} wants to put up a canopy, and has had nine visits from an inspector who says it is the wrong colour.', odds: 0.04, pay: 0.75, heat: -1 },
    { key: 'landmark', blurb: 'A contractor with a wrecking crew on {street} has been told that the building he is paid to pull down is a landmark, an hour after he started.', odds: -0.02, pay: 1.1 },
    { key: 'cinema', label: 'Shake loose a cinema permit', blurb: 'A man is building a picture house on {street} and the permit has been in the post since the spring, and three clerks have told him so.', from: 1930, pay: 1.2 },
    { key: 'tower', label: 'Shake loose a zoning permit', blurb: 'A developer wants to put up a tower on {street} and the zoning board has asked the same question three times in three different ways.', from: 1955, pay: 1.4, odds: -0.03, heat: 2 },
  ],
  jury: [
    { key: 'cousin', blurb: 'A cousin of the family is on trial for assault, and the man he hit has a brother on the force who plans to sit in the front row.', odds: -0.02 },
    { key: 'union_man', blurb: 'A union man on trial for assault says he was defending himself, and the local would like twelve men in the box who know what a picket line is.', pay: 1.1 },
    { key: 'doctor', blurb: 'A doctor who has been good to the family is on trial over the death of a patient, and the family would like twelve people with a little sympathy.', pay: 1.2, odds: 0.02 },
    { key: 'grand', label: 'See to a grand jury', blurb: 'A grand jury is sitting on the waterfront: twenty-three citizens in a locked room and a prosecutor who wants a name in the newspapers.', from: 1935, odds: -0.05, pay: 1.4, heat: 3 },
  ],
  papers: [
    { key: 'orphan', blurb: 'The cousin from the old country is seventeen, has no papers, and has been told to say he is somebody else\'s nephew by a man who will want a favour for it.', heat: -1 },
    { key: 'relatives', blurb: 'A man who works at the cannery has a sister on the ship from Naples with a baby and a letter that says she is a seamstress.', pay: 0.9 },
    { key: 'brother', blurb: 'A man in the parish has a brother on a boat who is afraid of the questions, and the brother\'s papers say one thing and his face says another.', odds: -0.02, pay: 1.1 },
    { key: 'quota', label: 'Find a place in the quota', blurb: 'The quota for the old country is full for the year, and a family in the parish has a mother, two brothers and a grandfather who are not on it.', from: 1924, pay: 1.3, heat: 2 },
    { key: 'war_bride', label: 'Get a war bride\'s papers', blurb: 'A soldier from the parish married a girl in Italy without telling anyone, and she and her mother are on a boat with papers that are not in order.', from: 1945, to: 1955, pay: 0.8, heat: -2 },
    { key: 'stowaway', blurb: 'A deckhand on a freighter in the harbour has a cousin hiding in the coal bunker, and the customs men are working down the ship from the bow.', docks: true, odds: -0.04, pay: 1.2, heat: 2 },
  ],
  licence: [
    { key: 'sunday', blurb: '{place} was seen serving a drink on a Sunday morning by a man who has never in his life been seen anywhere else on one, and the board has noticed.', pay: 1.1 },
    { key: 'minor', blurb: 'A boy of nineteen was served at {place} on a very good set of papers, and the board has the boy and his mother in the front row.', odds: -0.03 },
    { key: 'fire', blurb: 'The fire marshal has written up the exits at {place} in a report that the liquor board has just discovered it can read.', odds: 0.02, heat: 1 },
    { key: 'rival', blurb: 'The owner of {place} has been reported to the board by a rival with a sister-in-law on the committee.', odds: -0.02, pay: 1.15 },
    { key: 'feast', blurb: 'The licence at {place} runs out on the first, and the feast of the saint needs it on the thirtieth.', months: [5, 6, 7, 8], pay: 1.25 },
  ],

  // ---------------------------------------------------------------- muscle
  show: [
    { key: 'comic', blurb: 'The comedian at {place} told a joke about the wrong man in the third row, and the man in the third row has a brother who owns a pistol.', odds: -0.02 },
    { key: 'chorus', blurb: 'The girls in the chorus at {place} are walked home by a man the owner pays, and the man has been taking more than his pay.', pay: 0.9 },
    { key: 'band', blurb: 'The band leader at {place} has been offered a contract by the club across the river, and has said he will think about it, in front of the whole band.', pay: 1.1 },
    { key: 'married', blurb: 'The singer at {place} has been seen on the arm of a married man, and the married man\'s wife has hired somebody to have a look at her.', odds: -0.03, heat: 1 },
    { key: 'rock', label: 'Mind a young singer\'s room', blurb: 'A young man from the south who makes the girls scream is playing {place} for two nights, and the owner would like the crowd kept in one piece.', from: 1955, pay: 1.25, heat: 2 },
  ],
  carting: [
    { key: 'strike', label: 'Take the route in a strike', blurb: 'The haulers on {street} have walked out and the restaurants\' garbage is piling up in the road, and a man with a truck and no principles is worth a great deal this week.', pay: 1.35, heat: 2 },
    { key: 'landfill', blurb: 'The old landfill on the edge of {hood} is full, and the new one is run by a man who charges by the load and sees nothing.', pay: 1.1 },
    { key: 'hospital', blurb: 'The hospital on {street} wants its waste taken away by a man who asks no questions, and every question has a price.', odds: 0.03, pay: 1.2 },
    { key: 'old_man', blurb: 'The old man who owns the route on {street} is seventy-nine and has no sons, and his drivers are wondering who will pay them in the new year.', odds: 0.04 },
    { key: 'law', label: 'Take a route under the new law', blurb: 'The city has a new law about where garbage may be taken, and the haulers on the avenue are working out who will have to do it.', from: 1970, pay: 1.15 },
  ],

  // ---------------------------------------------------------------- paper
  medicinal: [
    { key: 'dentist', blurb: 'A dentist on {street} writes a prescription for a pint of whisky for every filling, and his patients\' teeth have never been so well looked after.', pay: 0.9 },
    { key: 'druggist', blurb: 'A druggist on {street} has been told he may sell medicinal whisky, and would like to know how much medicine a neighbourhood can need.', odds: 0.03 },
    { key: 'retired', label: 'Write prescriptions with a retired doctor\'s pad', blurb: 'An old doctor on {street} retired a year ago and still has the stamp and the pad he never gave back, and a great many friends who feel poorly.', odds: 0.04, heat: -1 },
    { key: 'christmas', blurb: 'The medical needs of the neighbourhood go up sharply before Christmas, and the doctor on {street} has a queue of men who feel poorly.', months: [10, 11], pay: 1.25 },
    { key: 'raid', blurb: 'The agents closed a rival doctor last month, and his patients are looking for a man who will take over their symptoms.', pay: 1.15, heat: 2 },
  ],
  bucket: [
    { key: 'club', blurb: 'A club of widows on {street} has money from a dead husband\'s insurance and a nephew who works for the shop.', pay: 1.1 },
    { key: 'barbers', blurb: 'The barbers on {street} have each put their savings into the same stock on the same man\'s advice, and are not now talking to one another.', odds: 0.03 },
    { key: 'boom', label: 'Open a bucket shop in the boom', blurb: 'The market has not gone down in two years, and every barber and bootblack on {street} has a friend who made a thousand dollars.', from: 1920, to: 1929, pay: 1.35 },
    { key: 'tipster', label: 'Open a bucket shop on the wireless', blurb: 'A man with a smooth voice on the wireless tells a thousand listeners every night which stocks to buy, and the back room sells them to him.', from: 1925, pay: 1.2 },
    { key: 'closed_bank', label: 'Open a bucket shop for a closed bank\'s savers', blurb: 'The bank on {street} has closed with everybody\'s savings in it, and the people who held accounts there will listen to anybody.', from: 1930, to: 1933, pay: 1.1, heat: 2 },
  ],
  labels: [
    { key: 'hotel', blurb: 'A hotel bar on {street} pours Scotch for men who have never tasted it, and will pay for it either way.', pay: 1.1 },
    { key: 'banquet', blurb: 'A lodge dinner for four hundred wants a case of Scotch for every table, and the secretary asks no questions about the label.', pay: 1.3, heat: 1 },
    { key: 'taste', blurb: 'The man who buys for the speakeasy on {street} cannot tell Scotch from rye, which is the most useful thing about him.', odds: 0.04 },
    { key: 'wedding', blurb: 'The father of the bride on {street} says he wants the real thing for the toast and has told everybody so, and the label is a very fine one.', odds: -0.03 },
  ],
  foreclosure: [
    { key: 'shops', blurb: 'The sheriff is selling the shops on {street}, one an hour, and the owners stand on the steps and watch.', pay: 1.1 },
    { key: 'tenement', blurb: 'A tenement of twenty families on {street} goes under the hammer at noon on Thursday, and every one of them has been told it will be all right.', pay: 1.2, heat: 1 },
    { key: 'widow', label: 'Bid on a widow\'s house', blurb: 'A widow on {street} loses her house on Thursday, and the family would like to buy it for a dollar and give it back, if somebody could see to the rest.', pay: 0.7, heat: -2 },
    { key: 'penny', label: 'Bid at the penny sale', blurb: 'The neighbours of a farm at the edge of the city have come to the sheriff\'s sale in overalls with a rope in the wagon, and the bank\'s man is a long way from home.', from: 1932, to: 1935, odds: -0.03, pay: 1.2 },
  ],
  relief: [
    { key: 'park', blurb: 'A project to dig a park in {hood} has six hundred names on the books and three hundred men in the pit, and the foreman is a cousin of somebody.', pay: 1.1 },
    { key: 'road', blurb: 'The road gang on the avenue has forty men on the payroll for every thirty at the kerb, and the engineer counts from the office.', odds: 0.03 },
    { key: 'writers', blurb: 'A project for unemployed artists on {street} has forty painters on the books, nine of whom have ever held a brush.', pay: 0.9 },
    { key: 'winter', label: 'Pad the relief payroll in the cold', blurb: 'In the dead of winter the relief rolls on {street} swell by half, and the paymaster has a long queue and a short temper.', months: [11, 0, 1], pay: 1.2 },
  ],
  collision: [
    { key: 'bus', blurb: 'A city bus that stops short on {street} at five in the evening has forty passengers aboard, and thirty of them will want a lawyer.', pay: 1.2, heat: 2 },
    { key: 'doctor_friend', blurb: 'A doctor on {street} who writes the report for a third of the fee has two cousins in the law and a waiting room full of necks.', odds: 0.03 },
    { key: 'cab', blurb: 'A cab that clips a car at the light on {street} with six people in it has all the excuse it needs, and the cabbie is a cousin of a cousin.', pay: 0.9 },
    { key: 'rain', label: 'Stage a collision in the first rain', blurb: 'The first rain of the winter makes the avenue as slick as glass, and nobody will think it strange for a truck to skid.', months: [9, 10, 11], odds: 0.04 },
    { key: 'mall', label: 'Stage a collision in a car park', blurb: 'The lot at the new mall on {street} is full on Saturdays, and a car that backs into a parked one with its owner inside has the best of all witnesses.', from: 1975, pay: 0.85 },
  ],
  knockoffs: [
    { key: 'watches', blurb: 'A container of watches with the right name on the dial is sitting in the port under a customs seal, and the man in the office is a friend.', pay: 1.2 },
    { key: 'perfume', blurb: 'A shipment of perfume in the right bottle and the wrong contents is waiting in a warehouse near {street}.', odds: 0.03 },
    { key: 'sneakers', label: 'Move the knock-off sneakers', blurb: 'The sneakers that every child in {hood} wants cost two hundred dollars in the shops and forty in a container from overseas.', from: 1980, pay: 1.1 },
    { key: 'tourists', blurb: 'The tourists come through {street} in July with their cameras, their cash and a great hunger for a bargain.', months: [5, 6, 7], pay: 1.25 },
    { key: 'films', label: 'Move the knock-off films', blurb: 'A man with a hundred machines in a loft on {street} can copy a film overnight, and the film is not even in the cinemas yet.', from: 1998, pay: 1.3, heat: 2 },
  ],
  sweetheart: [
    { key: 'garment', blurb: 'The garment local on {street} is negotiating with the owners of forty small shops, and the owners would pay well to have it settled before the pressers read the terms.', pay: 1.1 },
    { key: 'hotel', blurb: 'The hotel workers\' local on {street} is about to sign for three years, and the hotels would like it to be five.', pay: 1.15 },
    { key: 'drivers', label: 'Sign a sweetheart contract for the drivers', blurb: 'The truckers\' local is meeting on Tuesday to vote on a new contract that nobody has read, and the men who wrote it are not the men who will be bound by it.', from: 1935, odds: 0.03 },
    { key: 'docks', blurb: 'The longshoremen\'s contract is up for renewal, and the shipping lines would like it signed before the winter.', pay: 1.2, heat: 2, odds: -0.03 },
  ],
  skimmer: [
    { key: 'station', blurb: 'A petrol station on {street} has a pump that takes cards from the whole turnpike, and a card reader that nobody has ever looked inside.', pay: 1.1 },
    { key: 'bar', blurb: 'A bar on {street} has a waiter who is bored and good with his hands.', odds: 0.03 },
    { key: 'students', blurb: 'The cash machines near the university on {street} are used by ten thousand students who have never read a statement in their lives.', pay: 0.9 },
    { key: 'holiday', label: 'Skim the cash machines at the holidays', blurb: 'In the week between Christmas and the New Year the machines on {street} are used by everybody and checked by nobody.', months: [11, 0], pay: 1.3 },
  ],
  taxstamp: [
    { key: 'wholesaler', blurb: 'A wholesaler on {street} wants stamps by the thousand and has no wish to know where they came from.', pay: 1.1 },
    { key: 'liquor', label: 'Print the spirits stamps', blurb: 'The stamp on a bottle of spirits is worth more than the bottle, and the printer has a plate for those as well.', pay: 1.3, heat: 2 },
    { key: 'clerk', blurb: 'A clerk at the state office who sells his discarded stamps is fond of horses and hates his supervisor.', odds: 0.04 },
    { key: 'vending', label: 'Print the stamps for the vending trade', blurb: 'The vending machines in the bars of {hood} take stamped packs in and the distributor hardly looks at them.', from: 1950, pay: 0.9, odds: 0.03 },
    { key: 'border', blurb: 'The tax on cigarettes is three times higher on this side of the river than on the other, and a printer on {street} knows what a stamp is worth.', from: 1950, pay: 1.25 },
  ],

  // ---------------------------------------------------------------- smuggling
  hearse: [
    { key: 'alderman', label: 'Run it in an alderman\'s hearse', blurb: 'The funeral of an alderman will have two hundred cars behind it and a band, and a hearse that is heavier by a ton than anybody will remark.', pay: 1.3, heat: 1 },
    { key: 'italian', blurb: 'A feast-day funeral in the old quarter has a priest, a brass band and a coffin carried by six men who are paid not to look at the lid.', pay: 1.1 },
    { key: 'night', blurb: 'A hearse out at night with a body to be buried at dawn is the one thing in the city that nobody will stop, and the sentry at the bridge takes off his hat.', odds: 0.04 },
    { key: 'rival', blurb: 'The undertaker across the street has noticed that the hearse next door has a very large number of funerals for a district this size.', odds: -0.04 },
    { key: 'winter', label: 'Run it in a hearse in the snow', blurb: 'In the dead of winter the roads are empty and the cemetery gates are barred, and a hearse is the only thing on them that nobody will stop.', months: [11, 0, 1], odds: 0.03 },
  ],
  ferry: [
    { key: 'fog', label: 'Run it across the river in the fog', blurb: 'A fog has closed the river for three nights, and the river police have given up and gone home.', odds: 0.06, note: 'The fog hides everything.' },
    { key: 'moonless', blurb: 'There is no moon on Thursday, and on the far bank a man with a lamp will wave it twice.', odds: 0.03 },
    { key: 'ice', label: 'Run it across the river on the ice', blurb: 'The river has frozen over, and a boy with a sled can cross it faster than any boat on the water, and the police boat cannot get out of its shed.', months: [0, 1, 2], pay: 1.2, odds: 0.03 },
    { key: 'storm', blurb: 'A storm has the river rolling and the police ashore, and a flat boat with a good engine is the one thing left on the water.', odds: -0.02, pay: 1.2 },
    { key: 'strike', blurb: 'The ferrymen are on strike, and everything that wants to cross the river is stranded on this side with a great deal of money.', pay: 1.3, heat: 1 },
  ],
  reefer: [
    { key: 'fish', label: 'Run it in the fish truck', blurb: 'The fish truck at dawn smells so strongly that no inspector has ever been known to open the back.', odds: 0.03 },
    { key: 'meat', blurb: 'A beef truck from the stockyards carries the best cuts and the worst, and the man on the scale at the terminal does not care which.', pay: 1.1 },
    { key: 'dairy', blurb: 'A dairy truck with its compressor humming and its doors sealed passes the inspectors on the turnpike twice a day.', odds: 0.02 },
    { key: 'peaches', label: 'Run it in the peach crop', blurb: 'The peach crop is in, and a hundred trucks a day go out of the produce terminal with a smell that covers a great many other things.', months: [6, 7, 8], pay: 1.25 },
    { key: 'flowers', blurb: 'The flower trucks before Valentine\'s Day and Mother\'s Day are the most carefully handled in the country, and nobody opens a box.', months: [1, 4], pay: 1.2 },
  ],

  // ---------------------------------------------------------------- politics and family
  snow: [
    { key: 'blizzard', label: 'Get the snow contract for the blizzard', blurb: 'A blizzard is forecast for Thursday, and the city has eighty ploughs and needs two hundred.', pay: 1.3 },
    { key: 'airport', blurb: 'The airport wants its runways cleared before dawn, and will pay whatever the man with the plough says.', pay: 1.4, heat: 2 },
    { key: 'commissioner', blurb: 'The new commissioner of public works wants to be seen to be doing something, and the man who owns the ploughs knows his brother.', odds: 0.04 },
    { key: 'election', blurb: 'The election is three weeks off and the mayor wants every street clear by Monday, and the people who own the ploughs know it.', pay: 1.25, heat: 1 },
  ],
  rally: [
    { key: 'torches', label: 'Fill the hall for the torchlight parade', blurb: 'The torchlight parade on the eve of the vote needs six hundred men with a torch and a bottle each, and every man has his price.', pay: 1.2 },
    { key: 'church', blurb: 'A congregation of four hundred has been told by its priest to go and hear the candidate, and wants a lift and a sandwich.', pay: 0.9, heat: -1 },
    { key: 'opponent', blurb: 'The other side has hired the hall next door, and its doors are being watched by men with a clipboard and a grudge.', odds: -0.03, heat: 1 },
    { key: 'television', label: 'Fill the hall for the cameras', blurb: 'The candidate is going to be on television on Thursday night, and the hall behind him must look like the whole city.', from: 1950, pay: 1.3 },
  ],
  escort: [
    { key: 'banker', blurb: 'A man from the other city\'s bank is coming to talk about a loan, and the family would like him fed, driven and lost in the right order.', pay: 1.2 },
    { key: 'witness', blurb: 'A man is arriving who has been called as a witness in a case in the other state, and there are people who would very much like to meet him at the station first.', odds: -0.04, heat: 2 },
    { key: 'monsignor', blurb: 'A monsignor from the old country is arriving on the evening train with a letter from a cardinal and a great deal of luggage.', pay: 0.9, heat: -2 },
    { key: 'cousin', blurb: 'A cousin of the boss arrives on Friday from the old country with a letter, an accent, and no English at all.', odds: 0.03 },
  ],
};
