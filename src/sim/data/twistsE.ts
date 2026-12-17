// The premises of the new fixes, muscle, paper, smuggling, politics and family work.
import type { Twist } from './jobs';

export const TWISTS_E: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- fixes
  padlock: [
    { key: 'christmas', label: 'Get the padlock off before Christmas', blurb: 'Federal agents hung a padlock on {place} the week before the holidays. The owner has twenty staff, a hundred Christmas bookings and a note at the bank due on the first, and he has stopped sleeping.', months: [10, 11], pay: 1.3 },
    { key: 'wedding', blurb: 'There is a wedding breakfast booked at {place} for Saturday. Two hundred guests, a priest, a cake the size of a Buick, and a federal padlock on the front door.', odds: 0.03, note: 'The whole parish will be at the door on Saturday.' },
    { key: 'mistake', blurb: 'The agents who padlocked {place} had the wrong address, or so the owner swears. He has the lease to prove it, if somebody would only read it. Nobody wants to be the one.', odds: 0.05, pay: 0.8, heat: -2 },
    { key: 'landlord', blurb: 'The landlord of {place} wants his tenant out before the lease runs. He has told the agents everything he knows, and a good deal he made up on the way over.', odds: -0.03, pay: 1.1 },
    { key: 'election', blurb: 'The judge who ordered the padlock on {place} stands for office in November, and a judge who stands for office is a man you can talk to. He has started going to funerals he was not asked to.', months: [8, 9, 10], odds: 0.04 },
  ],
  draft: [
    { key: 'priest', blurb: 'The priest came himself, which never happens, and stood in the kitchen with his hat in his hands. He wants a boy kept out who would make a rotten soldier and a very good husband.', pay: 0.9, heat: -2 },
    { key: 'tailor', blurb: 'A tailor on {street} has a son who is a first-rate tailor and a terrible shot. The tailor says the family would pay anything. That is what men say until they see the figure.', pay: 1.1 },
    { key: 'widow', label: 'Keep a widow\'s last boy out of the army', blurb: 'A widow on {street} lost one son in the Pacific. She has had a letter that says the other is next, and she keeps it in her apron.', from: 1942, to: 1946, pay: 0.7, heat: -2, odds: 0.03 },
    { key: 'student', label: 'Keep a rich boy out of the army', blurb: 'A boy from a good family on {street} was called up in the middle of his last term at the university. His father has a great deal of money, a camel-hair coat and no idea whom to ask.', wealthMin: 3, pay: 1.6, odds: -0.03 },
    { key: 'korea', blurb: 'Korea took the boys who were too young for the last war. The mothers of the parish are lighting more candles than the church can sell, and Father is putting the price up.', from: 1950, to: 1953, pay: 1.15 },
    { key: 'lottery', label: 'Keep a boy out of the lottery', blurb: 'The lottery numbers are out and a boy from {street} drew a low one. His mother has been to see everybody in the city except the army.', from: 1969, to: 1973, pay: 1.2 },
  ],
  permit: [
    { key: 'church_hall', blurb: 'The parish wants a hall built behind the church on {street}. The city has sat on the permit for four months over a drawing nobody can find, and the monsignor has started praying at the clerk by name.', odds: 0.03, pay: 0.8, heat: -1 },
    { key: 'stand', blurb: 'A man with a fruit stand on {street} wants to put up a canopy. He has had nine visits from an inspector who says it is the wrong green.', odds: 0.04, pay: 0.75, heat: -1 },
    { key: 'landmark', blurb: 'A contractor with a wrecking crew on {street} found out the building he is paid to pull down is a landmark. He found out an hour after he started, from a man with a clipboard and a hat.', odds: -0.02, pay: 1.1 },
    { key: 'cinema', label: 'Shake loose a cinema permit', blurb: 'A man is building a picture house on {street}. The permit has been in the post since spring, three clerks have told him so, and he has begun to suspect the post.', from: 1930, pay: 1.2 },
    { key: 'tower', label: 'Shake loose a zoning permit', blurb: 'A developer wants a tower on {street}. The zoning board has asked the same question three times in three different ways, and each time the answer cost him lunch.', from: 1955, pay: 1.4, odds: -0.03, heat: 2 },
  ],
  jury: [
    { key: 'cousin', blurb: 'A cousin of the family is on trial for assault. The man he hit has a brother on the force, and the brother plans to sit in the front row and chew gum.', odds: -0.02 },
    { key: 'union_man', blurb: 'A union man is on trial for assault and says he was defending himself. The local would like twelve men in the box who know what a picket line is, and what it smells like in February.', pay: 1.1 },
    { key: 'doctor', blurb: 'A doctor who has been good to the family is on trial over a dead patient. The family would like twelve people with some sympathy, or failing that, twelve people with sick mothers.', pay: 1.2, odds: 0.02 },
    { key: 'grand', label: 'See to a grand jury', blurb: 'A grand jury is sitting on the waterfront. Twenty-three citizens in a locked room with a prosecutor who wants his name in the newspapers and his picture next to it.', from: 1935, odds: -0.05, pay: 1.4, heat: 3 },
  ],
  papers: [
    { key: 'orphan', blurb: 'The cousin from the old country is seventeen and has no papers. A man has told him to say he is somebody else\'s nephew, and that man will want a favour for it, and he will not say what.', heat: -1 },
    { key: 'relatives', blurb: 'A man at the cannery has a sister on the boat from Naples with a baby, a rosary and a letter that says she is a seamstress. She has never held a needle in her life.', pay: 0.9 },
    { key: 'brother', blurb: 'A man in the parish has a brother on a boat who is afraid of the questions. The brother\'s papers say one thing and his face says another, and the face is the one that sweats.', odds: -0.02, pay: 1.1 },
    { key: 'quota', label: 'Find a place in the quota', blurb: 'The quota for the old country is full for the year. A family in the parish has a mother, two brothers and a grandfather who are not on it, and the grandfather has already sold his goat.', from: 1924, pay: 1.3, heat: 2 },
    { key: 'war_bride', label: 'Get a war bride\'s papers', blurb: 'A soldier from the parish married a girl in Italy and told nobody, least of all his mother. Now the girl and her mother are on a boat with papers that are not in order, and the mother has opinions.', from: 1945, to: 1955, pay: 0.8, heat: -2 },
    { key: 'stowaway', blurb: 'A deckhand on a freighter in the harbour has a cousin hiding in the coal bunker. The customs men are working down the ship from the bow, and the cousin is coughing.', docks: true, odds: -0.04, pay: 1.2, heat: 2 },
  ],
  licence: [
    { key: 'sunday', blurb: 'Somebody saw {place} pour a drink on a Sunday morning. He was a man who has never in his life been seen anywhere else on a Sunday, and the board has noticed that too.', pay: 1.1 },
    { key: 'minor', blurb: 'A boy of nineteen was served at {place} on a very good set of papers. The board has the boy and his mother in the front row, and the mother brought a photograph.', odds: -0.03 },
    { key: 'fire', blurb: 'The fire marshal wrote up the exits at {place}. It is a long report, and the liquor board has just discovered it can read.', odds: 0.02, heat: 1 },
    { key: 'rival', blurb: 'A rival reported the owner of {place} to the board. The rival has a sister-in-law on the committee, and she has been bringing cake.', odds: -0.02, pay: 1.15 },
    { key: 'feast', blurb: 'The licence at {place} runs out on the first. The feast of the saint needs it on the thirtieth, and the saint has a very large procession and a very dry throat.', months: [5, 6, 7, 8], pay: 1.25 },
  ],

  // ---------------------------------------------------------------- muscle
  show: [
    { key: 'comic', blurb: 'The comedian at {place} told a joke about the wrong man in the third row. The man in the third row has a brother who owns a pistol, and the brother laughed last.', odds: -0.02 },
    { key: 'chorus', blurb: 'The girls in the chorus at {place} get walked home by a man the owner pays. Lately the man has been taking more than his pay, and the girls have started walking in threes.', pay: 0.9 },
    { key: 'band', blurb: 'The band leader at {place} has been offered a contract by the club across the river. He said he would think about it, in front of the whole band, and the trombone is already packing.', pay: 1.1 },
    { key: 'married', blurb: 'The singer at {place} was seen on the arm of a married man. The married man\'s wife has hired somebody to take a look at her, and he is not a photographer.', odds: -0.03, heat: 1 },
    { key: 'rock', label: 'Mind a young singer\'s room', blurb: 'A boy from the south who makes the girls scream is playing {place} for two nights. The owner would like the crowd kept in one piece, and the boy kept out of the ladies\' room.', from: 1955, pay: 1.25, heat: 2 },
  ],
  carting: [
    { key: 'strike', label: 'Take the route in a strike', blurb: 'The haulers on {street} walked out, and the restaurants\' garbage is piling up in the road till the gulls complain. A man with a truck and no principles is worth a fortune this week.', pay: 1.35, heat: 2 },
    { key: 'landfill', blurb: 'The old landfill on the edge of {hood} is full. The new one is run by a man who charges by the load and sees nothing, and what he does not see he does not weigh.', pay: 1.1 },
    { key: 'hospital', blurb: 'The hospital on {street} wants its waste carried off by a man who asks no questions. Every question has a price, and the price is posted on nothing.', odds: 0.03, pay: 1.2 },
    { key: 'old_man', blurb: 'The old man who owns the route on {street} is seventy-nine with no sons. His drivers sit in the yard eating pepper sandwiches and wondering who will pay them in the new year.', odds: 0.04 },
    { key: 'law', label: 'Take a route under the new law', blurb: 'The city passed a law about where garbage may be dumped, and the haulers on the avenue are arguing over who has to drive the extra forty miles. Nobody volunteers.', from: 1970, pay: 1.15 },
  ],

  // ---------------------------------------------------------------- paper
  medicinal: [
    { key: 'dentist', blurb: 'A dentist on {street} writes a prescription for a pint of whisky with every filling. His patients\' teeth have never been so well looked after, and neither has his boat.', pay: 0.9 },
    { key: 'druggist', blurb: 'A druggist on {street} has been told he may sell medicinal whisky. He would like to know how much medicine one neighbourhood can need, and then he stops asking.', odds: 0.03 },
    { key: 'retired', label: 'Write prescriptions with a retired doctor\'s pad', blurb: 'An old doctor on {street} retired a year ago and kept the stamp and the pad. He has a great many friends, and every one of them feels poorly on Saturday.', odds: 0.04, heat: -1 },
    { key: 'christmas', blurb: 'The medical needs of the neighbourhood go up sharply before Christmas. The doctor on {street} has a queue of men with a cough, a limp and a very steady hand.', months: [10, 11], pay: 1.25 },
    { key: 'raid', blurb: 'The agents closed a rival doctor last month. His patients are walking around with their symptoms and nowhere to take them, and they are looking for a man who will.', pay: 1.15, heat: 2 },
  ],
  bucket: [
    { key: 'club', blurb: 'A club of widows on {street} has a dead husband\'s insurance and a nephew who works for the shop. They meet on Thursdays over a cake and a ledger.', pay: 1.1 },
    { key: 'barbers', blurb: 'The barbers on {street} each put their savings in the same stock on the same man\'s tip, and now they are not speaking. Four men with razors and a grievance, and nobody shaves.', odds: 0.03 },
    { key: 'boom', label: 'Open a bucket shop in the boom', blurb: 'The market has not gone down in two years. Every barber and bootblack on {street} has a friend who made a thousand dollars, and a story about it.', from: 1920, to: 1929, pay: 1.35 },
    { key: 'tipster', label: 'Open a bucket shop on the wireless', blurb: 'A man with a smooth voice tells a thousand listeners every night which stocks to buy. The back room sells them to him at breakfast.', from: 1925, pay: 1.2 },
    { key: 'closed_bank', label: 'Open a bucket shop for a closed bank\'s savers', blurb: 'The bank on {street} shut with everybody\'s savings in the vault. The people who kept accounts there stand on the steps all day, and they will listen to anybody in a hat.', from: 1930, to: 1933, pay: 1.1, heat: 2 },
  ],
  labels: [
    { key: 'hotel', blurb: 'A hotel bar on {street} pours Scotch for men who have never tasted it. They pay the Scotch price, and they say it is smoother than last time.', pay: 1.1 },
    { key: 'banquet', blurb: 'A lodge dinner for four hundred wants a case of Scotch to every table. The secretary asks no questions about the label, and takes a cigar for not asking.', pay: 1.3, heat: 1 },
    { key: 'taste', blurb: 'The man who buys for the speakeasy on {street} cannot tell Scotch from rye, from tea, or from his wife. It is the most useful thing about him.', odds: 0.04 },
    { key: 'wedding', blurb: 'The father of the bride on {street} wants the real thing for the toast and has told the whole parish so. The label is a very fine one, and he has a very fine nose.', odds: -0.03 },
  ],
  foreclosure: [
    { key: 'shops', blurb: 'The sheriff is selling the shops on {street}, one an hour. The owners stand on the steps in their aprons and watch their own awnings go.', pay: 1.1 },
    { key: 'tenement', blurb: 'A tenement of twenty families on {street} goes under the hammer at noon on Thursday. Every one of them has been told it will be all right, by a different man.', pay: 1.2, heat: 1 },
    { key: 'widow', label: 'Bid on a widow\'s house', blurb: 'A widow on {street} loses her house on Thursday. The family would like to buy it for a dollar and give it back, if somebody could see to the rest.', pay: 0.7, heat: -2 },
    { key: 'penny', label: 'Bid at the penny sale', blurb: 'The neighbours of a farm at the edge of the city came to the sheriff\'s sale in overalls with a rope in the wagon. The bank\'s man is a long way from home and keeps looking at the rope.', from: 1932, to: 1935, odds: -0.03, pay: 1.2 },
  ],
  relief: [
    { key: 'park', blurb: 'A project to dig a park in {hood} has six hundred names on the books and three hundred men in the pit. The foreman is a cousin of somebody, and the somebody eats well.', pay: 1.1 },
    { key: 'road', blurb: 'The road gang on the avenue has forty men on the payroll for every thirty at the kerb. The engineer counts from the office, with the door shut.', odds: 0.03 },
    { key: 'writers', blurb: 'A project for out-of-work artists on {street} has forty painters on the books. Nine of them have ever held a brush, and three of those were house painters.', pay: 0.9 },
    { key: 'winter', label: 'Pad the relief payroll in the cold', blurb: 'In the dead of winter the relief rolls on {street} swell by half. The paymaster has a long queue, a short temper and a cold in the head.', months: [11, 0, 1], pay: 1.2 },
  ],
  collision: [
    { key: 'bus', blurb: 'A city bus stops short on {street} at five in the evening with forty passengers aboard. Thirty of them will want a lawyer by supper, and twenty will want two.', pay: 1.2, heat: 2 },
    { key: 'doctor_friend', blurb: 'A doctor on {street} writes the report for a third of the fee. He has two cousins at the bar and a waiting room full of necks.', odds: 0.03 },
    { key: 'cab', blurb: 'A cab clips a car at the light on {street} with six people in it. That is all the excuse anybody needs, and the cabbie is a cousin of a cousin.', pay: 0.9 },
    { key: 'rain', label: 'Stage a collision in the first rain', blurb: 'The first rain of the winter has made the avenue slick as a plate. Nobody will think it strange for a truck to skid.', months: [9, 10, 11], odds: 0.04 },
    { key: 'mall', label: 'Stage a collision in a car park', blurb: 'The lot at the new mall on {street} is full on Saturdays. A car that backs into a parked one with its owner sitting in it has the best witness there is.', from: 1975, pay: 0.85 },
  ],
  knockoffs: [
    { key: 'watches', blurb: 'A container of watches with the right name on the dial sits in the port under a customs seal. The man in the office is a friend, and he likes the look of one on his wrist.', pay: 1.2 },
    { key: 'perfume', blurb: 'A shipment of perfume in the right bottle and the wrong contents waits in a warehouse near {street}. It smells like a bus station in a dress.', odds: 0.03 },
    { key: 'sneakers', label: 'Move the knock-off sneakers', blurb: 'Every child in {hood} wants the sneakers. They cost two hundred dollars in the shops and forty in a container from overseas, and the children cannot tell, or will not.', from: 1980, pay: 1.1 },
    { key: 'tourists', blurb: 'The tourists come through {street} in July with their cameras, their cash and an appetite for a bargain. They will buy a gold watch off a man with no shirt.', months: [5, 6, 7], pay: 1.25 },
    { key: 'films', label: 'Move the knock-off films', blurb: 'A man in a loft on {street} has a hundred machines that can copy a film overnight. The film is not even in the cinemas yet, and he sells it with the popcorn.', from: 1998, pay: 1.3, heat: 2 },
  ],
  sweetheart: [
    { key: 'garment', blurb: 'The garment local on {street} is bargaining with the owners of forty small shops. The owners would pay well to have it settled before the pressers read the terms.', pay: 1.1 },
    { key: 'hotel', blurb: 'The hotel workers\' local on {street} is about to sign for three years. The hotels would like it to be five, and they have sent flowers to the president\'s wife.', pay: 1.15 },
    { key: 'drivers', label: 'Sign a sweetheart contract for the drivers', blurb: 'The truckers\' local meets Tuesday to vote on a contract nobody has read. The men who wrote it will not be the men bound by it, and they are buying the beer.', from: 1935, odds: 0.03 },
    { key: 'docks', blurb: 'The longshoremen\'s contract is up for renewal. The shipping lines want it signed before winter, and the men on the pier want to know who got the lunch.', pay: 1.2, heat: 2, odds: -0.03 },
  ],
  skimmer: [
    { key: 'station', blurb: 'A petrol station on {street} has a pump that takes cards from the whole turnpike. Nobody has ever looked inside the card reader, including the owner.', pay: 1.1 },
    { key: 'bar', blurb: 'A bar on {street} has a waiter who is bored and good with his hands. He has been taking the cards out to the back for a look.', odds: 0.03 },
    { key: 'students', blurb: 'The cash machines near the university on {street} serve ten thousand students who have never read a statement. They keep their PINs on their wrists.', pay: 0.9 },
    { key: 'holiday', label: 'Skim the cash machines at the holidays', blurb: 'In the week between Christmas and New Year the machines on {street} are used by everybody and checked by nobody, and the bank\'s repairman is in Florida.', months: [11, 0], pay: 1.3 },
  ],
  taxstamp: [
    { key: 'wholesaler', blurb: 'A wholesaler on {street} wants stamps by the thousand and has no wish to know where they came from. He wants a receipt, though.', pay: 1.1 },
    { key: 'liquor', label: 'Print the spirits stamps', blurb: 'The stamp on a bottle of spirits is worth more than the bottle. The printer has a plate for those as well, and a wife who thinks he does greeting cards.', pay: 1.3, heat: 2 },
    { key: 'clerk', blurb: 'A clerk at the state office sells his discarded stamps. He likes horses, hates his supervisor, and has a cough that costs money.', odds: 0.04 },
    { key: 'vending', label: 'Print the stamps for the vending trade', blurb: 'The vending machines in the bars of {hood} take stamped packs in, and the distributor hardly looks. He mostly looks at the coin box.', from: 1950, pay: 0.9, odds: 0.03 },
    { key: 'border', blurb: 'The tax on cigarettes is three times higher this side of the river than the other. A printer on {street} knows exactly what a stamp is worth, down to the cent.', from: 1950, pay: 1.25 },
  ],

  // ---------------------------------------------------------------- smuggling
  hearse: [
    { key: 'alderman', label: 'Run it in an alderman\'s hearse', blurb: 'An alderman has died, and his funeral will have two hundred cars and a band. The hearse rides a ton heavier than it should, and nobody is going to say so to a widow.', pay: 1.3, heat: 1 },
    { key: 'italian', blurb: 'A feast-day funeral in the old quarter has a priest, a brass band and a coffin carried by six men who are paid not to look at the lid.', pay: 1.1 },
    { key: 'night', blurb: 'A hearse out at night with a body to be buried at dawn is the one thing in the city nobody stops. The sentry at the bridge takes off his hat.', odds: 0.04 },
    { key: 'rival', blurb: 'The undertaker across the street has counted. The hearse next door does a great many funerals for a district this size, and none of the mourners come back twice.', odds: -0.04 },
    { key: 'winter', label: 'Run it in a hearse in the snow', blurb: 'In the dead of winter the roads are empty and the cemetery gates are barred. A hearse is the only thing out there nobody will stop, and the driver is wearing two scarves.', months: [11, 0, 1], odds: 0.03 },
  ],
  ferry: [
    { key: 'fog', label: 'Run it across the river in the fog', blurb: 'A fog has closed the river for three nights. The river police gave up and went home to their wives.', odds: 0.06, note: 'The fog hides everything.' },
    { key: 'moonless', blurb: 'There is no moon on Thursday. On the far bank a man with a lamp will wave it twice, and he is paid extra to keep his coughing down.', odds: 0.03 },
    { key: 'ice', label: 'Run it across the river on the ice', blurb: 'The river has frozen over. A boy with a sled can cross faster than any boat, and the police boat cannot get out of its shed.', months: [0, 1, 2], pay: 1.2, odds: 0.03 },
    { key: 'storm', blurb: 'A storm has the river rolling and the police ashore. A flat boat with a good engine is the one thing left on the water, and its skipper is praying out loud.', odds: -0.02, pay: 1.2 },
    { key: 'strike', blurb: 'The ferrymen are on strike. Everything that wants to cross the river is stranded on this side with a great deal of money and a bad temper.', pay: 1.3, heat: 1 },
  ],
  reefer: [
    { key: 'fish', label: 'Run it in the fish truck', blurb: 'The fish truck at dawn smells so bad that no inspector in living memory has opened the back. Men have retired on that smell.', odds: 0.03 },
    { key: 'meat', blurb: 'A beef truck from the stockyards carries the best cuts and the worst. The man on the scale at the terminal does not care which, as long as the ham comes home with him.', pay: 1.1 },
    { key: 'dairy', blurb: 'A dairy truck with its compressor humming and its doors sealed passes the inspectors on the turnpike twice a day. They wave. Sometimes they ask for cheese.', odds: 0.02 },
    { key: 'peaches', label: 'Run it in the peach crop', blurb: 'The peach crop is in. A hundred trucks a day leave the produce terminal with a smell that covers a great many other things, mostly sweet.', months: [6, 7, 8], pay: 1.25 },
    { key: 'flowers', blurb: 'The flower trucks before Valentine\'s Day and Mother\'s Day get handled like eggs. Nobody opens a box, in case it is somebody\'s mother.', months: [1, 4], pay: 1.2 },
  ],

  // ---------------------------------------------------------------- politics and family
  snow: [
    { key: 'blizzard', label: 'Get the snow contract for the blizzard', blurb: 'A blizzard is forecast for Thursday. The city has eighty ploughs and needs two hundred, and the radio says it will be the worst in years, which the radio says every year.', pay: 1.3 },
    { key: 'airport', blurb: 'The airport wants its runways cleared before dawn and will pay whatever the man with the plough says. He says it slowly, over coffee.', pay: 1.4, heat: 2 },
    { key: 'commissioner', blurb: 'The new commissioner of public works wants to be seen doing something. The man who owns the ploughs knows his brother, and the brother knows a good restaurant.', odds: 0.04 },
    { key: 'election', blurb: 'The election is three weeks off and the mayor wants every street clear by Monday. The people who own the ploughs know it, and have put their prices in a very small font.', pay: 1.25, heat: 1 },
  ],
  rally: [
    { key: 'torches', label: 'Fill the hall for the torchlight parade', blurb: 'The torchlight parade on the eve of the vote wants six hundred men with a torch and a bottle each. Every man has his price, and half of them want it in advance.', pay: 1.2 },
    { key: 'church', blurb: 'A congregation of four hundred has been told by its priest to go and hear the candidate. They want a lift and a sandwich, and the old ladies want it to be ham.', pay: 0.9, heat: -1 },
    { key: 'opponent', blurb: 'The other side has hired the hall next door. Its doors are watched by men with a clipboard and a grudge, and one of them has a brother in the fire department.', odds: -0.03, heat: 1 },
    { key: 'television', label: 'Fill the hall for the cameras', blurb: 'The candidate is on television Thursday night. The hall behind him has to look like the whole city, so the front rows need haircuts and the back rows need bodies.', from: 1950, pay: 1.3 },
  ],
  escort: [
    { key: 'banker', blurb: 'A man from the other city\'s bank is coming to talk about a loan. The family would like him fed, driven and lost, in that order, and the fed part is not negotiable.', pay: 1.2 },
    { key: 'witness', blurb: 'A man is arriving who has been called as a witness in a case in the other state. There are people who would very much like to meet him at the station first.', odds: -0.04, heat: 2 },
    { key: 'monsignor', blurb: 'A monsignor from the old country is arriving on the evening train with a letter from a cardinal and nine pieces of luggage. One of them clinks.', pay: 0.9, heat: -2 },
    { key: 'cousin', blurb: 'A cousin of the boss arrives on Friday from the old country with a letter, a cardboard suitcase and no English at all. Somebody will have to feed him and explain the subway.', odds: 0.03 },
  ],
};
