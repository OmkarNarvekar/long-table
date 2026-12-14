// The premises of the new heists, thefts and hustles: each kind of work turns up as a different story every time it is offered.
import type { Twist } from './jobs';

export const TWISTS_D: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- heists
  rail: [
    { key: 'exchange', blurb: 'The Exchange sends its registered packets north on Thursdays, and the clerk who seals the mail bags has been seen at the track more often than a clerk should be.', pay: 1.2 },
    { key: 'tired', blurb: 'The two clerks in the mail car work a double on Fridays, and by the first long bend both of them are asleep on the sacks.', odds: 0.04, note: 'The clerks will be asleep.' },
    { key: 'christmas', label: 'Stop the Christmas mail', blurb: 'In the fortnight before Christmas the stores send their takings and the families their money orders, and the night train carries more cash than a bank does in a bad quarter.', months: [10, 11], pay: 1.35, heat: 2 },
    { key: 'blizzard', label: 'Stop the train in the snow', blurb: 'A blizzard has the night train crawling, and when it halts at the signal outside the yards at {hood} nobody aboard will be surprised, or in any hurry to look out of a window.', months: [11, 0, 1, 2], odds: 0.05, note: 'The snow keeps everybody indoors.' },
    { key: 'army', label: 'Stop the army payroll', blurb: 'The payroll for the army camp upstate rides the mail car on the last night of the month, under the guard of two privates who have not been paid either.', from: 1941, to: 1946, pay: 1.3, heat: 3 },
  ],
  track: [
    { key: 'derby', label: 'Rob the track on Derby day', blurb: 'Derby day at {place} brings the whole city and its savings, and by the last race the cash room holds a year\'s profit in canvas bags.', months: [4, 5], pay: 1.4, heat: 2 },
    { key: 'rain', blurb: 'A week of rain has kept the crowds home and the tellers sour, and the cash room at {place} is quieter than it has been all season, with two guards where there should be four.', odds: 0.04, pay: 0.8, note: 'The rain has thinned the guards.' },
    { key: 'closing', label: 'Rob the track on closing day', blurb: 'On the last day of the season {place} pays off the trainers, the jockeys and the grooms from the same room it counts the gate in, and the room is as busy as an office on the first of the month.', months: [8, 9, 10], pay: 1.2 },
    { key: 'sweeper', blurb: 'The old man who sweeps out the cash room at {place} on Sunday mornings has a key, a bad hip and a nephew who has taken an interest in the lock.', odds: 0.03 },
    { key: 'totalisator', label: 'Rob the track\'s new machine room', blurb: 'The new totalisator at {place} adds up the bets by machine, and the clerk who minds it has a mother in the hospital and a very good idea of what the machine could be taught.', from: 1935, odds: -0.02, pay: 1.15 },
  ],
  gallery: [
    { key: 'bequest', blurb: 'A museum has been left a small painting by a dead collector, and it hangs in the hall of his house on {street} for one more month while the lawyers argue about the stairs.', pay: 1.1 },
    { key: 'loan', label: 'Lift a loaned painting', blurb: 'A bank on {street} has lent a picture to the city\'s gallery for the spring, and the guard on the loan room is a retired policeman who naps after lunch.', odds: 0.04, pay: 1.2 },
    { key: 'insured', label: 'Lift a painting the owner will not miss', blurb: 'A shipping man on {street} has insured his best painting for twice what it would fetch, and has been heard to say that he would hardly mind if it went.', odds: 0.06, pay: 0.75, note: 'The owner would not mind.' },
    { key: 'restorer', blurb: 'A restorer in a studio over a shop on {street} has had a painting for eight weeks, and has said more than once that he is paid by the month and not by the masterpiece.', odds: 0.04 },
    { key: 'auction', label: 'Lift the best lot', blurb: 'The spring sale at the auction house is a week off, and the best lot hangs in a locked room on {street} with a bored porter and a very expensive lock.', months: [3, 4, 10, 11], pay: 1.3, heat: 2 },
  ],
  gems: [
    { key: 'new_courier', blurb: 'The cutters\' regular courier is in the hospital with his back, and the man they have sent in his place has never done the walk and has been told twice to keep to the big streets.', odds: 0.05, note: 'The new man does not know the walk.' },
    { key: 'rain', blurb: 'The rain on {street} has put every umbrella in the city up, and a man with a steel case chained to his wrist has one hand for the case and one for the umbrella.', odds: 0.03 },
    { key: 'buyer', label: 'Switch a private buyer\'s case', blurb: 'A private buyer on {street} has bought a parcel of stones and sent his own man to carry them home: a former boxer, proud of his right hand and with no reason at all to look behind him.', odds: -0.04, pay: 1.4, heat: 2 },
    { key: 'bridal', label: 'Switch the bridal-week case', blurb: 'In the weeks before June every jeweller on the row sends his best stones out to be set, and the case on the courier\'s wrist is heavier than it will be all year.', months: [3, 4, 5], pay: 1.3 },
    { key: 'estate', blurb: 'A widow on {street} is selling her husband\'s stones in a private sale, and the dealer\'s man will collect them on Thursday in a steel case he has been told to chain to himself.', pay: 1.1 },
  ],

  // ---------------------------------------------------------------- thefts
  scrap: [
    { key: 'foundry', blurb: 'The foundry on {street} melts down the army\'s scrap and weighs it in at night, and the man on the scales is paid by the shift and not by the pound.', pay: 1.1 },
    { key: 'lead', blurb: 'A cable maker on {street} has a ton of lead sheathing in the yard for the army, and the watchman is a veteran of the last war who has been promised a bonus he will never see.', odds: 0.03 },
    { key: 'shipyard', blurb: 'The shipyard on the pier builds for the Navy out of copper, and the copper arrives faster than the paperwork has ever managed to.', docks: true, pay: 1.25, heat: 2 },
    { key: 'drive', label: 'Take the salvage drive', blurb: 'The salvage drive has filled the lot behind the school on {street} with bedsprings, pots and a ton of brass, and a truck is due on Monday that could very easily be early.', from: 1942, to: 1945, odds: 0.04, heat: -2 },
    { key: 'surplus', label: 'Take the surplus lot', blurb: 'The war is over and the army is selling off its surplus by the lot, and the lot at the depot on {street} has been counted by a sergeant who was never much good at it.', from: 1945, to: 1950, pay: 1.15 },
  ],
  chop: [
    { key: 'list', blurb: 'The man at {place} has a list pinned up behind the register: nine cars, nine colours, and a price in pencil beside each, and not one of them is on any lot he owns.', pay: 1.1 },
    { key: 'insurance', label: 'Steal a car for its owner', blurb: 'A customer of {place} has been told his car is worth less than he owes on it, and would like it to be stolen on a particular night, with the keys under the mat.', odds: 0.06, pay: 0.75, note: 'The owner wants it gone.' },
    { key: 'hospital', blurb: 'The car park behind the hospital on {street} fills every morning with doctors\' Cadillacs, and the attendant takes his break from ten until eleven.', odds: 0.03 },
    { key: 'racers', label: 'Strip a car for the street racers', blurb: 'The boys who race on the avenue after midnight want a part for a Chevrolet that is nowhere to be had, and the man at {place} has promised them one by Saturday.', from: 1955, to: 1985, pay: 0.9 },
    { key: 'import', label: 'Strip an import', blurb: 'The new foreign cars are everywhere and the dealers cannot get a fender for one in under a month, and the man at {place} will pay double for anything with a small badge.', from: 1970, pay: 1.2 },
  ],
  pawn: [
    { key: 'jewels', blurb: 'Pawnbroker {owner} took in a diamond ring from a woman who cried and a gold watch from a man who did not, and both are in the safe over the weekend.', pay: 1.1 },
    { key: 'unredeemed', label: 'Rob the pawnbroker before his sale', blurb: 'The sale of unredeemed pledges is on Saturday, which means every ring and watch {owner} owns has been brought up from the cellar and counted into trays.', pay: 1.25, heat: 1 },
    { key: 'old_safe', blurb: 'The safe in {owner}\'s back room was built before the first war and has never been moved, and {owner} is nearly seventy and sleeps in the shop with a cat.', odds: 0.05, pay: 0.85 },
    { key: 'depression', label: 'Rob the pawnbroker in the bad years', blurb: 'Every family on {street} has pawned the wedding silver this winter, and {owner} has so many pledges in his safe that the ticket box will not close.', from: 1930, to: 1941, pay: 1.3 },
    { key: 'service', label: 'Rob the pawnbroker in wartime', blurb: 'As the boys ship out, the wedding rings and the service medals go over {owner}\'s counter, and he keeps the lot in a safe with the combination written on his cuff.', from: 1941, to: 1946, pay: 1.2 },
  ],
  tally: [
    { key: 'fruit', blurb: 'A fruit boat is in at {place} and the tally clerk has four hours to count eleven thousand crates, which is about two hours short of what it takes.', pay: 1.1 },
    { key: 'go_slow', blurb: 'The dockers are on a go-slow at {place} and the clerk is counting alone, which is to say whatever he is told is what he counts.', odds: 0.05, note: 'The clerk is counting alone.' },
    { key: 'new_clerk', blurb: 'The tally clerk at {place} is new, thin and eager to please, and he has been seen having a drink with a man from the shipping company who was not being kind.', odds: 0.03, heat: 1 },
    { key: 'bonded', label: 'Make the bonded count come out short', blurb: 'A bonded cargo of Scotch for the medicinal trade is coming off the boat at {place} under a government seal, and the clerk\'s sheet is the only thing anyone will look at.', from: 1920, to: 1933, pay: 1.5, heat: 3 },
    { key: 'machines', label: 'Make the machine count come out short', blurb: 'The surplus machine tools come in by the hundred at {place}, crated and numbered, and the clerk who numbers them has a wife who would like a house.', from: 1946, pay: 1.2 },
  ],
  crowd: [
    { key: 'parade', blurb: 'A parade is coming up {street} at noon with a band and a general, and every face on the pavement is turned the same way.', odds: 0.03 },
    { key: 'sale', blurb: 'A fire sale on {street} is selling coats at half price, and the queue has been at the door since six with its purse in its hand.', pay: 1.1 },
    { key: 'rush', blurb: 'The steps down to the subway on {street} at six in the evening are a crush where nobody can say whose elbow is whose.', odds: 0.04, pay: 0.9 },
    { key: 'feast', label: 'Work the feast crowd', blurb: 'The feast of the saint fills {street} for three days with people in their good clothes and the whole of the week\'s pay in a back pocket.', months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'ballgame', label: 'Work the crowd at the ball park', blurb: 'Opening day puts forty thousand people through six gates, and the patrolman on {street} has been looking at the same bus for an hour.', months: [3, 4, 5, 6, 7, 8], pay: 1.25 },
  ],
  boosters: [
    { key: 'bridal', blurb: 'The bridal salon on {street} has forty gowns on the racks and a floorwalker who has been told to be gracious to everybody.', pay: 1.1 },
    { key: 'furs', blurb: 'The fur salon on {street} has a dozen sables on the rail with no tag but a price, and two girls with a long coat and an interest in a very tall mirror.', pay: 1.2 },
    { key: 'new_man', blurb: 'The big store on {street} has a new security man, and the girls say he is more interested in the lingerie counter than in the doors.', odds: 0.04, note: 'The new man is watching the wrong counter.' },
    { key: 'christmas', label: 'Send the boosters in at Christmas', blurb: 'The week before Christmas turns every department store on {street} into a stampede, and the floorwalkers are too tired to count what goes out of the doors.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'january', label: 'Send the boosters in for the sales', blurb: 'The January sales bring four thousand women a day through the doors on {street}, and not one store has enough girls on the floor.', months: [0, 1, 6, 7], pay: 1.15, odds: 0.03 },
  ],

  // ---------------------------------------------------------------- hustles
  shylock: [
    { key: 'wedding', label: 'Lend a man the money for a wedding', blurb: '{victim} wants his daughter\'s wedding to be the best on {street}, and the hall, the band and the priest add up to more than a year\'s wages.', pay: 1.1 },
    { key: 'horses', blurb: '{victim} has had a bad week at the track and a worse one at the dice, and he is looking for a man who will not ask what the money is for.', odds: -0.03 },
    { key: 'shop', blurb: '{victim}\'s shop on {street} has lost money since the chain store opened on the corner, and without stock he will lose the lease before the month is out.', pay: 1.15 },
    { key: 'hospital', label: 'Lend a man the money for the hospital', blurb: '{victim}\'s wife is in the hospital, and the bill is in the hall. He needs three hundred by the end of the month and has stopped being proud.', odds: 0.03, pay: 0.9, heat: -2 },
    { key: 'coal', label: 'Lend a man the money for the coal', blurb: 'The coal bill on {street} is two months late, and {victim} has children and a cold stove: he needs eighty dollars by Friday.', months: [10, 11, 0, 1, 2], pay: 0.85, heat: -2 },
  ],
  marathon: [
    { key: 'prize', blurb: 'The prize fund is a thousand dollars in a cashbox that more people have seen than should have, and the promoter has many rivals and not one lock.', odds: -0.02, pay: 1.2 },
    { key: 'two_promoters', blurb: 'Two promoters have rented the same ballroom for the same week, and both of them have told the contestants they will be paid.', odds: -0.03, heat: 2 },
    { key: 'rival_hall', blurb: 'A roller derby in the next hall takes the marathon\'s crowd on Saturdays, and the promoter would like it to have a very bad week.', pay: 0.9 },
    { key: 'newsreel', label: 'Back a marathon for the newsreels', blurb: 'A newsreel company is sending a camera to the marathon for the last night, and the promoter wants it to film the biggest crowd the city has ever seen.', from: 1929, pay: 1.25 },
    { key: 'crooner', label: 'Back a marathon with a crooner', blurb: 'A famous crooner has promised to dance one turn on the last night, and the ballroom on {street} has sold three times as many tickets as it holds.', from: 1930, pay: 1.3, heat: 2 },
  ],
  bingo: [
    { key: 'jackpot', blurb: 'The jackpot at {place} has grown for eleven weeks, and it now stands at a figure that every priest in the district would like to see in the plate.', pay: 1.3, heat: 1 },
    { key: 'roof', label: 'Take a share of the bingo for the roof', blurb: 'The parish is raising money for a new roof, and the bingo at {place} has been told to make a thousand by Easter, which is a great many dimes.', pay: 1.15, heat: -1 },
    { key: 'ladies', blurb: 'The bingo at {place} is run by the same three ladies who have run it since the war, and not one of them has ever been seen to add a column twice.', odds: -0.03, pay: 0.9 },
    { key: 'christmas', label: 'Take a share of the Christmas bingo', blurb: 'The Christmas bingo at {place} has a turkey for every winner and a hall full of men who hold the cards for their wives.', months: [10, 11], pay: 1.2 },
  ],
  jukebox: [
    { key: 'old_country', blurb: 'The old men at {place} want records from the old country, and the machine in the corner has played nothing but the Hit Parade since the war.', pay: 0.9 },
    { key: 'new_place', blurb: '{place} has a wet floor, a long counter and no music at all, and the man who runs it would be glad of a machine and does not yet know what it costs.', odds: 0.03 },
    { key: 'sailors', blurb: 'Sailors on shore leave put a dime in a machine every four minutes, and {place} has no machine to put it in.', docks: true, pay: 1.25 },
    { key: 'pinball', label: 'Put the pinball in', blurb: 'The new pinball table with flippers has everybody at {place} bumping at it with their hips, and the owner has been asked by the police whether it is gambling.', from: 1947, to: 1960, heat: 2, pay: 1.2 },
    { key: 'rock', label: 'Put the machines in for the kids', blurb: 'The kids on {street} have found a place with a counter, a booth and nothing to play, and the new records are selling faster than the shop can get them.', from: 1955, pay: 1.15 },
  ],
  nightclub: [
    { key: 'headliner', blurb: 'The owner of {place} has booked a headliner for the weekend, and the house will be full on Friday and Saturday with a crowd that does not look at who is on the door.', pay: 1.25 },
    { key: 'debt', blurb: 'The man who owns {place} owes the bank for the roof and the band for the spring, and he has stopped sleeping.', odds: 0.04, note: 'The owner is in debt, and knows it.' },
    { key: 'ballplayer', blurb: 'A famous ballplayer has sat at the corner table at {place} three Saturdays running with a great many friends, and the owner would be very sorry to lose him.', pay: 1.1, odds: -0.02 },
    { key: 'supper', label: 'Cut in on a supper club', blurb: 'The supper club at {place} has a band, a floor show and a hat-check girl who sees exactly who comes in with whom.', from: 1934, to: 1965, pay: 1.15 },
    { key: 'disco', label: 'Cut in on a disco', blurb: 'The floor at {place} has been rebuilt with lights, and the crowd comes in at midnight and does not leave until the sun is up.', from: 1975, pay: 1.3, heat: 2 },
  ],
  streetgames: [
    { key: 'payday', blurb: 'It is payday at the plant on {street}, and the men come out at four with their envelopes and no reason to be sensible.', pay: 1.2 },
    { key: 'subway', blurb: 'The steps down to the subway on {street} are a gold mine at six, and the transit police have not noticed in a month.', odds: 0.03 },
    { key: 'ferry', label: 'Run a street game by the ferry', blurb: 'The ferry crowd at six is five hundred men with a pay envelope and twenty minutes to wait.', docks: true, pay: 1.25 },
    { key: 'fair', label: 'Run a street game at the fair', blurb: 'The county fair has set up on the lot at the end of {street}, with the district out in its Sunday best and a great many men who think they are lucky.', months: [5, 6, 7, 8], pay: 1.3 },
    { key: 'leave', label: 'Run a street game for the soldiers', blurb: 'Soldiers on a weekend leave are the best marks in the city, and the station on {street} is full of them.', from: 1941, to: 1946, pay: 1.35 },
  ],
  numbers: [
    { key: 'orphans', label: 'Take over a numbers bank', blurb: 'The bank that has served {hood} for ten years was closed by the police last week, and its runners are standing on the corners looking for a man to work for.', pay: 1.1 },
    { key: 'church', blurb: 'The church on {street} has a reverend who preaches against the numbers and a sexton who plays them every morning, and half the congregation does the same.', odds: 0.03 },
    { key: 'stoop', blurb: 'The women of {street} play their nickels on the stoop every morning, and not one of them has ever let a runner go by without a word.', pay: 0.9 },
    { key: 'rival_bank', blurb: 'A rival bank is paying six hundred to one, which the arithmetic does not allow, and the runners on the corners have started to look at it.', odds: -0.03, pay: 1.15 },
  ],
};
