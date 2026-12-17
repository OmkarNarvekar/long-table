// The premises of the new heists, thefts and hustles: each kind of work turns up as a different story every time it is offered.
import type { Twist } from './jobs';

export const TWISTS_D: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- heists
  rail: [
    { key: 'exchange', blurb: 'The Exchange sends its registered packets north on Thursdays. The clerk who seals the mail bags has been seen at the track more often than a clerk should be, and he bets like a man who knows he will be rich by Friday.', pay: 1.2 },
    { key: 'tired', blurb: 'The two clerks in the mail car work a double on Fridays. By the first long bend both are asleep on the sacks, one of them with his shoes off.', odds: 0.04, note: 'The clerks will be asleep.' },
    { key: 'christmas', label: 'Stop the Christmas mail', blurb: 'Two weeks before Christmas the stores send their takings and the families their money orders, and the night train carries more cash than a bank does in a bad quarter. It also carries forty sacks of fruitcake.', months: [10, 11], pay: 1.35, heat: 2 },
    { key: 'blizzard', label: 'Stop the train in the snow', blurb: 'In a blizzard the night train crawls, and when it halts at the signal outside the yards at {hood} nobody aboard will be surprised. Nobody will be in a hurry to look out of a window, either. It is cold, for the love of God.', months: [11, 0, 1, 2], odds: 0.05, note: 'The snow keeps everybody indoors.' },
    { key: 'army', label: 'Stop the army payroll', blurb: 'The payroll for the army camp upstate rides the mail car on the last night of the month, guarded by two privates who have not been paid either and have been seen eyeing it.', from: 1941, to: 1946, pay: 1.3, heat: 3 },
  ],
  track: [
    { key: 'derby', label: 'Rob the track on Derby day', blurb: 'By the last race on Derby day the whole city has been through {place} and left its savings. The cash room holds a year\'s profit in canvas bags, and the guards are sunburned and thinking about their suppers.', months: [4, 5], pay: 1.4, heat: 2 },
    { key: 'rain', blurb: 'A week of rain has kept the crowds home and the tellers sour. The cash room at {place} has two guards where there should be four, and one of them is playing solitaire with a deck missing the nine of clubs.', odds: 0.04, pay: 0.8, note: 'The rain has thinned the guards.' },
    { key: 'closing', label: 'Rob the track on closing day', blurb: 'On the last day of the season {place} pays off the trainers, the jockeys and the grooms out of the same room it counts the gate in. It is as busy as a post office, and every man in it is shouting about what he is owed.', months: [8, 9, 10], pay: 1.2 },
    { key: 'sweeper', blurb: 'The old man who sweeps the cash room at {place} on Sunday mornings has a key, a bad hip and a nephew with a sudden interest in locks. He thinks nobody has noticed the nephew.', odds: 0.03 },
    { key: 'totalisator', label: 'Rob the track\'s new machine room', blurb: 'The new totalisator at {place} adds up the bets by machine. The clerk who minds it has a mother in the hospital and a very good idea what the machine could be taught, if somebody paid for the hospital.', from: 1935, odds: -0.02, pay: 1.15 },
  ],
  gallery: [
    { key: 'bequest', blurb: 'A dead collector left a small painting to the museum, and it hangs in the hall of his house on {street} one more month while the lawyers argue over the stairs. The housekeeper dusts it with a sock.', pay: 1.1 },
    { key: 'loan', label: 'Lift a loaned painting', blurb: 'The bank on {street} has lent a picture to the city gallery for the spring. The guard on the loan room is a retired cop who naps after his lunch, and his lunch is two sandwiches and a bottle of stout.', odds: 0.04, pay: 1.2 },
    { key: 'insured', label: 'Lift a painting the owner will not miss', blurb: 'A shipping man on {street} has insured his best painting for twice what it would fetch. He has been heard at the club saying he would hardly mind if it went. He laughed when he said it, and looked around.', odds: 0.06, pay: 0.75, note: 'The owner would not mind.' },
    { key: 'restorer', blurb: 'A restorer in a studio over a shop on {street} has had a painting eight weeks. He says to anybody who asks that he is paid by the month and not by the masterpiece, and he keeps the door on a chain.', odds: 0.04 },
    { key: 'auction', label: 'Lift the best lot', blurb: 'The spring sale is a week off, and the best lot hangs in a locked room on {street} with a bored porter and a very expensive lock. The porter reads the same newspaper every day. It is, by now, a Tuesday from last month.', months: [3, 4, 10, 11], pay: 1.3, heat: 2 },
  ],
  gems: [
    { key: 'new_courier', blurb: 'The cutters\' regular courier is in the hospital with his back, and the man they sent instead has never done the walk. He has been told twice to keep to the big streets and sweats through his collar to prove he will.', odds: 0.05, note: 'The new man does not know the walk.' },
    { key: 'rain', blurb: 'The rain on {street} has every umbrella in the city up, and a man with a steel case chained to his wrist has one hand for the case and one for the umbrella. He keeps trying to find a third.', odds: 0.03 },
    { key: 'buyer', label: 'Switch a private buyer\'s case', blurb: 'A private buyer on {street} has bought a parcel of stones and sent his own man to carry them home. The man is a former boxer, very proud of his right hand, with no reason at all to look behind him.', odds: -0.04, pay: 1.4, heat: 2 },
    { key: 'bridal', label: 'Switch the bridal-week case', blurb: 'The weeks before June are the busy ones, and every jeweller on the row sends his best stones out to be set. The case on the courier\'s wrist is heavier than it will be all year, and so is his wife\'s opinion of his salary.', months: [3, 4, 5], pay: 1.3 },
    { key: 'estate', blurb: 'A widow on {street} is selling her husband\'s stones in a private sale, crying through the whole of it. The dealer\'s man will collect on Thursday in a steel case he has been told to chain to himself, and he does not like chains.', pay: 1.1 },
  ],

  // ---------------------------------------------------------------- thefts
  scrap: [
    { key: 'foundry', blurb: 'The foundry on {street} melts down the army\'s scrap and weighs it in at night. The man on the scales is paid by the shift and not by the pound, and has opinions about both.', pay: 1.1 },
    { key: 'lead', blurb: 'A cable maker on {street} has a ton of lead sheathing in the yard for the army. The watchman is a veteran of the last war, promised a bonus he will never see, and he has said so to the dog.', odds: 0.03 },
    { key: 'shipyard', blurb: 'The shipyard on the pier builds for the Navy in copper, and the copper arrives faster than the paperwork ever has. A foreman there has a new hat and no explanation for it.', docks: true, pay: 1.25, heat: 2 },
    { key: 'drive', label: 'Take the salvage drive', blurb: 'The salvage drive has filled the lot behind the school on {street} with bedsprings, pots and a ton of brass. A truck is due Monday, and a truck could very easily come early. The ladies of the committee knit through everything.', from: 1942, to: 1945, odds: 0.04, heat: -2 },
    { key: 'surplus', label: 'Take the surplus lot', blurb: 'The war is over and the army is selling off surplus by the lot. The lot at the depot on {street} was counted by a sergeant who never was much good at it, and who has been seen buying drinks.', from: 1945, to: 1950, pay: 1.15 },
  ],
  chop: [
    { key: 'list', blurb: 'The man at {place} has a list pinned up behind the register. Nine cars, nine colours, a price in pencil beside each, and not one of them on any lot he owns. His wife thinks it is a bowling schedule.', pay: 1.1 },
    { key: 'insurance', label: 'Steal a car for its owner', blurb: 'A customer of {place} has been told his car is worth less than he owes on it. He would like it stolen on a particular night, with the keys under the mat and a full tank, for appearances.', odds: 0.06, pay: 0.75, note: 'The owner wants it gone.' },
    { key: 'hospital', blurb: 'The car park behind the hospital on {street} fills every morning with doctors\' Cadillacs. The attendant takes his break from ten to eleven, and nobody has ever asked him where he goes.', odds: 0.03 },
    { key: 'racers', label: 'Strip a car for the street racers', blurb: 'The boys who race on the avenue after midnight want a part for a Chevrolet that is nowhere to be had, and the man at {place} has promised them one by Saturday. He swore on his mother, who is in Florida.', from: 1955, to: 1985, pay: 0.9 },
    { key: 'import', label: 'Strip an import', blurb: 'Foreign cars are everywhere and the dealers cannot get a fender in under a month. The man at {place} will pay double for anything with a small badge, and triple if it still has the radio.', from: 1970, pay: 1.2 },
  ],
  pawn: [
    { key: 'jewels', blurb: 'Pawnbroker {owner} took in a diamond ring from a woman who cried and a gold watch from a man who did not. Both are in the safe over the weekend, and he has been telling people which one he feels sorry for.', pay: 1.1 },
    { key: 'unredeemed', label: 'Rob the pawnbroker before his sale', blurb: 'The sale of unredeemed pledges is Saturday, so every ring and watch {owner} owns has come up from the cellar and been counted into trays. He has counted them four times and trusts nobody, including the trays.', pay: 1.25, heat: 1 },
    { key: 'old_safe', blurb: 'The safe in {owner}\'s back room was built before the first war and has never been moved. {owner} is nearly seventy and sleeps in the shop with a cat that bites.', odds: 0.05, pay: 0.85 },
    { key: 'depression', label: 'Rob the pawnbroker in the bad years', blurb: 'Every family on {street} has pawned the wedding silver this winter. {owner} has so many pledges in the safe that the ticket box will not close, and he has taken to sitting on it.', from: 1930, to: 1941, pay: 1.3 },
    { key: 'service', label: 'Rob the pawnbroker in wartime', blurb: 'As the boys ship out, the wedding rings and the service medals go over {owner}\'s counter. He keeps the lot in a safe with the combination written on his cuff, and he has the same shirt on three days running.', from: 1941, to: 1946, pay: 1.2 },
  ],
  tally: [
    { key: 'fruit', blurb: 'There is a fruit boat in at {place}. The tally clerk has four hours to count eleven thousand crates, which is two hours short of what it takes, and the bananas are already turning.', pay: 1.1 },
    { key: 'go_slow', blurb: 'The dockers are on a go-slow at {place} and the clerk is counting alone. Whatever he is told is what he counts, and he has been told a great many things since lunch.', odds: 0.05, note: 'The clerk is counting alone.' },
    { key: 'new_clerk', blurb: 'The tally clerk at {place} is new, thin and eager to please. He has been seen having a drink with a man from the shipping company, and the man was not being kind.', odds: 0.03, heat: 1 },
    { key: 'bonded', label: 'Make the bonded count come out short', blurb: 'A bonded cargo of Scotch for the medicinal trade is coming off the boat at {place} under a government seal. The clerk\'s sheet is the only thing anyone will look at, and half the doctors in town are waiting on it.', from: 1920, to: 1933, pay: 1.5, heat: 3 },
    { key: 'machines', label: 'Make the machine count come out short', blurb: 'The surplus machine tools come in by the hundred at {place}, crated and numbered. The clerk who numbers them has a wife who wants a house with a porch, and has said so at dinner, loudly.', from: 1946, pay: 1.2 },
  ],
  crowd: [
    { key: 'parade', blurb: 'A parade comes up {street} at noon with a band and a general on a horse that does not like the band. Every face on the pavement is turned the same way, and none of them is looking at pockets.', odds: 0.03 },
    { key: 'sale', blurb: 'A fire sale on {street} is selling coats at half price, and the queue has been at the door since six with its purses in its hands. By nine the women are elbowing for a sleeve.', pay: 1.1 },
    { key: 'rush', blurb: 'At six in the evening the steps down to the subway on {street} are a crush where nobody can say whose elbow is whose. Or whose wallet.', odds: 0.04, pay: 0.9 },
    { key: 'feast', label: 'Work the feast crowd', blurb: 'The feast of the saint fills {street} for three days with people in their good clothes and the week\'s pay in a back pocket. The saint is carried past with dollar bills pinned to him like a man at his own wedding.', months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'ballgame', label: 'Work the crowd at the ball park', blurb: 'Opening day puts forty thousand people through six gates, hollering. The patrolman on {street} has been looking at the same hot dog for an hour.', months: [3, 4, 5, 6, 7, 8], pay: 1.25 },
  ],
  boosters: [
    { key: 'bridal', blurb: 'The bridal salon on {street} has forty gowns on the racks and a floorwalker told to be gracious to everybody. He is gracious to the point of tears, and does not see the girl with the very large hatbox.', pay: 1.1 },
    { key: 'furs', blurb: 'The fur salon on {street} has a dozen sables on the rail with no tag but a price. Two girls are trying on a long coat in front of a very tall mirror, and taking their time about it.', pay: 1.2 },
    { key: 'new_man', blurb: 'The big store on {street} has a new security man, and the girls say he cares more for the lingerie counter than for the doors. His wife is said to be on the third floor, in hats, and not amused.', odds: 0.04, note: 'The new man is watching the wrong counter.' },
    { key: 'christmas', label: 'Send the boosters in at Christmas', blurb: 'The week before Christmas turns every department store on {street} into a stampede. The floorwalkers are too tired to count what goes out of the doors, and Santa Claus on the first floor is plainly drunk.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'january', label: 'Send the boosters in for the sales', blurb: 'The January sales bring four thousand women a day through the doors on {street}, and not one store has enough girls on the floor. A woman could walk out in three cardigans.', months: [0, 1, 6, 7], pay: 1.15, odds: 0.03 },
  ],

  // ---------------------------------------------------------------- hustles
  shylock: [
    { key: 'wedding', label: 'Lend a man the money for a wedding', blurb: '{victim} wants his daughter\'s wedding to be the best on {street}. The hall, the band and the priest come to more than a year of his wages, and his brother-in-law has already been to see the cake.', pay: 1.1 },
    { key: 'horses', blurb: '{victim} had a bad week at the track and a worse one at the dice. He is looking for a man who will not ask what the money is for, and has been trying to look as if he were not looking.', odds: -0.03 },
    { key: 'shop', blurb: '{victim}\'s shop on {street} has lost money since the chain store opened on the corner. Without new stock he will lose the lease before the month is out, and the landlord has started to drop by to measure the windows.', pay: 1.15 },
    { key: 'hospital', label: 'Lend a man the money for the hospital', blurb: '{victim}\'s wife is in the hospital and the bill is in the hall, waiting for him like a relative. He needs three hundred by the end of the month and has stopped being proud.', odds: 0.03, pay: 0.9, heat: -2 },
    { key: 'coal', label: 'Lend a man the money for the coal', blurb: 'The coal bill on {street} is two months late. {victim} has children and a cold stove and needs eighty dollars by Friday, and has begun to burn the porch chairs.', months: [10, 11, 0, 1, 2], pay: 0.85, heat: -2 },
  ],
  marathon: [
    { key: 'prize', blurb: 'The prize fund is a thousand dollars in a cashbox more people have seen than should have. The promoter has many rivals, a mother-in-law in the front row, and not one lock.', odds: -0.02, pay: 1.2 },
    { key: 'two_promoters', blurb: 'Two promoters have rented the same ballroom for the same week, and each has told the contestants they will be paid. The contestants have started to look at each other, and then at the door.', odds: -0.03, heat: 2 },
    { key: 'rival_hall', blurb: 'A roller derby in the next hall takes the marathon\'s crowd on Saturdays. The promoter would like it to have a very bad week, and has been seen buying a ball of string.', pay: 0.9 },
    { key: 'newsreel', label: 'Back a marathon for the newsreels', blurb: 'A newsreel company is sending a camera to the marathon for the last night. The promoter wants it to film the biggest crowd the city has ever seen, and has hired boys to stand in the doorway and wave.', from: 1929, pay: 1.25 },
    { key: 'crooner', label: 'Back a marathon with a crooner', blurb: 'A famous crooner has promised to dance one turn on the last night. The ballroom on {street} has sold three times as many tickets as it holds, and the fire marshal has been given a very good seat.', from: 1930, pay: 1.3, heat: 2 },
  ],
  bingo: [
    { key: 'jackpot', blurb: 'The jackpot at {place} has grown for eleven weeks. It now stands at a figure every priest in the district would like to see in the plate, and two of them have come to play.', pay: 1.3, heat: 1 },
    { key: 'roof', label: 'Take a share of the bingo for the roof', blurb: 'The parish needs a new roof, and the bingo at {place} has been told to make a thousand by Easter, which is a great many dimes. Monsignor counts them himself, wetting his thumb.', pay: 1.15, heat: -1 },
    { key: 'ladies', blurb: 'The bingo at {place} is run by the same three ladies who have run it since the war. None of them has ever been seen to add a column twice, and none of them forgets who owes her a pie plate.', odds: -0.03, pay: 0.9 },
    { key: 'christmas', label: 'Take a share of the Christmas bingo', blurb: 'The Christmas bingo at {place} has a turkey for every winner and a hall full of men holding cards for their wives, who are home cooking the other turkey.', months: [10, 11], pay: 1.2 },
  ],
  jukebox: [
    { key: 'old_country', blurb: 'The old men at {place} want records from the old country, and the machine in the corner has played nothing but the Hit Parade since the war. One of them has threatened to bring his own accordion.', pay: 0.9 },
    { key: 'new_place', blurb: '{place} has a wet floor, a long counter and no music at all. The man who runs it would be glad of a machine and has no idea what it costs, which is the best way to sell him one.', odds: 0.03 },
    { key: 'sailors', blurb: 'A sailor on shore leave drops a dime in a machine every four minutes, and {place} has no machine to drop it in. They sing instead, badly, and break things.', docks: true, pay: 1.25 },
    { key: 'pinball', label: 'Put the pinball in', blurb: 'The new pinball table with flippers has everybody at {place} bumping it with their hips. The owner has been asked by the police whether it is gambling, and said it was a game of skill, and then lost.', from: 1947, to: 1960, heat: 2, pay: 1.2 },
    { key: 'rock', label: 'Put the machines in for the kids', blurb: 'The kids on {street} have found a place with a counter, a booth and nothing to play, and the new records sell faster than the shop can get them. The owner\'s mother says it is noise, and tips her hat to it.', from: 1955, pay: 1.15 },
  ],
  nightclub: [
    { key: 'headliner', blurb: 'The owner of {place} has booked a headliner for the weekend. The house will be full Friday and Saturday with a crowd that does not look at who is on the door, and the headliner wants his dressing room painted green.', pay: 1.25 },
    { key: 'debt', blurb: 'The man who owns {place} owes the bank for the roof and the band for the spring. He has stopped sleeping, and now rearranges the tables at four in the morning.', odds: 0.04, note: 'The owner is in debt, and knows it.' },
    { key: 'ballplayer', blurb: 'A famous ballplayer has sat at the corner table at {place} three Saturdays running with a great many friends. The owner would be very sorry to lose him, and has been giving the friends free soup.', pay: 1.1, odds: -0.02 },
    { key: 'supper', label: 'Cut in on a supper club', blurb: 'The supper club at {place} has a band, a floor show and a hat-check girl who sees exactly who comes in with whom. She does not forget. Several husbands have tried to tip her to.', from: 1934, to: 1965, pay: 1.15 },
    { key: 'disco', label: 'Cut in on a disco', blurb: 'They rebuilt the floor at {place} with lights underneath. The crowd comes in at midnight, does not leave until the sun is up, and wears shirts open to the belt in January.', from: 1975, pay: 1.3, heat: 2 },
  ],
  streetgames: [
    { key: 'payday', blurb: 'It is payday at the plant on {street}. The men come out at four with their envelopes in their fists and no reason to be sensible, and a few are already shouting for the dice.', pay: 1.2 },
    { key: 'subway', blurb: 'The steps down to the subway on {street} are a gold mine at six, and the transit police have not noticed in a month. One of them has, but he has a cold.', odds: 0.03 },
    { key: 'ferry', label: 'Run a street game by the ferry', blurb: 'The ferry crowd at six is five hundred men with a pay envelope and twenty minutes to wait. Nobody on a ferry has ever walked away from a game of three cups.', docks: true, pay: 1.25 },
    { key: 'fair', label: 'Run a street game at the fair', blurb: 'The county fair has set up on the lot at the end of {street}. The district is out in its Sunday best, and a great many men think they are lucky. They are wrong, but they are cheerful about it.', months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'leave', label: 'Run a street game for the soldiers', blurb: 'Soldiers on a weekend pass are the best marks in the city. The station on {street} is full of them, with their hats on the back of their heads and a month\'s pay burning a hole.', from: 1941, to: 1946, pay: 1.35 },
  ],
  numbers: [
    { key: 'orphans', label: 'Take over a numbers bank', blurb: 'The bank that served {hood} for ten years was closed by the cops last week. Its runners are standing on the corners with nothing in their hands, looking for a man to work for.', pay: 1.1 },
    { key: 'church', blurb: 'The reverend at the church on {street} preaches against the numbers, and the sexton plays them every morning before the bell. Half the congregation does the same, and the other half keeps the dream book.', odds: 0.03 },
    { key: 'stoop', blurb: 'The women of {street} play their nickels on the stoop every morning, in housecoats, and not one has ever let a runner go by without a word about his mother.', pay: 0.9 },
    { key: 'rival_bank', blurb: 'A rival bank is paying six hundred to one, which the arithmetic does not allow. The runners on the corners have started to look at it, and then at the ground.', odds: -0.03, pay: 1.15 },
  ],
};
