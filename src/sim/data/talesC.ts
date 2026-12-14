// How the muscle and the paper work end, in their own words.
import type { Tale } from './jobs';

export const TALES_C: Record<string, Tale> = {
  // ---------------------------------------------------------------- muscle
  collect: {
    win: {
      talk: [
        "He listened with his hands round a cup of coffee and nodded at every sentence, and at the end he went to the drawer and counted it out, and thanked you for coming, as if you had come to dinner.",
        "It took one pot of coffee and no raised voices: a friend with a long memory, explaining the arithmetic, and the man who owed counted out the money at his own kitchen table.",
      ],
      lean: [
        "A hand on the back of his neck in front of his building and a few quiet words, and he found the money in the time it takes to climb a flight of stairs.",
        "He was white by the end of the first sentence, and the neighbours on the stoop became very interested in their shoes, and the money was in a pocket before the end of the street.",
      ],
      car: [
        "His car and his watch were taken in front of his wife, with great politeness, and he was told what it would cost to buy them back, and he found it.",
        "He handed over the keys and the watch without a word, and by Friday he had found every dollar and walked the whole way to the club to buy back his car.",
      ],
    },
    mess: [
      "He paid, but the whole block saw how, and a woman across the street said a word that should not be said before children.",
      "He paid, and then he went to the police, and the police told him very kindly that they would look into it.",
    ],
    fail: [
      "He had left town on the Tuesday with his wife and his mother and a very large trunk, and the neighbours said that he had gone to see a sick uncle.",
      "The door opened and his brother was there, and the brother was twice the size of anyone else and had a very good idea why a visitor had come.",
    ],
  },
  lesson: {
    win: {
      fists: ["It was done in the alley in four minutes by the light of a single lamp, and he will walk again, and he will think about it every time it rains."],
      bat: ["In front of his own building with the neighbours at the windows, so that they should see and tell the rest, and they told it very well."],
      wife: ["In front of his wife, who did not scream, which was the worst of it, and he will be a different man in the shop on Monday."],
    },
    mess: [
      "The lesson was taught, but a boy on the stairs saw whose cars were at the kerb, and he has a very good memory for cars.",
      "He took it badly, and said so, loudly, to a man on a bench who turned out to be a detective's father.",
    ],
    fail: [
      "The welcher had a gun in the drawer of his shop counter and a great deal of sudden courage, and nobody enjoyed what followed.",
      "His brothers were in the building, all four of them, and the lesson ended before it began.",
    ],
  },
  strike: {
    win: {
      clubs: [
        "Ax handles on the picket line at six in the morning, and by seven the line was a few men with their hands over their heads and the gate was open, and the union will not forget who did it.",
        "It was quick and ugly and entirely one-sided, and by the time the wagon came the line was gone and the foreman was opening the gate with a smile.",
      ],
      leaders: [
        "Three leaders took the hundred and fifty and stood up in the hall and said that the deal was good, and the men, who trusted them, voted to go back on Monday.",
        "The three men on the platform were very persuasive, and they had very good reasons, and half the room never knew that they had been bought.",
      ],
    },
    mess: [
      "A man on the line was taken to the hospital, and the union is saying what it intends to say about the man who put him there.",
      "The owner boasted at his club that the strike was over, and the club has a waiter with a brother in the local.",
    ],
    fail: [
      "The line held. A hundred men stood arm in arm in front of the gate and sang, and the strike breakers turned round at the corner.",
      "The leaders took the money and then told the men everything, in the hall, in tears, and the strike was solid for another month.",
    ],
  },
  union_vote: {
    win: {
      count: [
        "It does not matter how the men vote. It matters who counts, and the count was done in a back room by four men with a pencil, and the reformer lost by a very respectable margin.",
        "The ballot box was carried out of the hall at eight and counted at ten, and in those two hours a majority of two hundred for the reformer became a majority of eleven for the other side.",
      ],
      floor: [
        "Men vote differently with you standing in the aisle, and they voted the way they had always meant to, quietly, with a hand over the ballot.",
        "The reformer stood at the door handing out his mimeographed sheets and was ignored by every man who went in, in front of the men who stood in the aisle.",
      ],
    },
    mess: [
      "The reformer's wife stood outside the hall with a placard, and the newspapers photographed her.",
      "A man in the hall cried 'Fix!' and was taken outside, and the shout is still being talked about.",
    ],
    fail: [
      "The reformer's men had watchers at every table, and the watchers had been to school, and the count was done in the open with a bad grace.",
      "The hall was full of men who had been told to vote the other way by somebody bigger, and they did.",
    ],
  },
  evict: {
    win: {
      buyout: [
        "A hundred and thirty dollars spread across the floors, and most of the tenants took it, packing in the night with their children and their lamps, and by the end of the month the building was empty.",
        "Cash, a handshake and a promise of an apartment in a better borough, and eleven of the fourteen families took it, and the other three were not hard to persuade.",
      ],
      freeze: [
        "No heat, no water, and rats in the hall: by the first frost the old building was a ruin and the last tenants left in the snow, and the neighbourhood knew who had done it.",
        "The boiler failed in November and was not mended, and a building full of old people and children discovered that they had other relations.",
      ],
    },
    mess: [
      "A newspaper reporter was told about the building by a woman with a very good memory, and the newspaper called it a scandal.",
      "An old man would not go, and sat on the stairs in his coat, and was carried out by two men who did not like the job.",
    ],
    fail: [
      "The tenants had a lawyer, a priest and a petition, and the building stayed full.",
      "A building inspector arrived that week and found the heat on, the water on and not a rat anywhere, and had no idea why.",
    ],
  },
  shapeup: {
    win: {
      kickback: [
        "A dollar a day from every man picked, and they paid it with a nod, because the alternative was not being picked, and by the end of the week the dollars were a wall of bills in a cigar box.",
        "The men stood in line at seven in the morning and each of them knew the price, and not one of them argued, and the foreman took it with a hand that never closed.",
      ],
      loans: [
        "The men borrowed against their next week's pay at the vig, and by the end of the month half the pier owed you, and a man who owes you is a man who comes to work.",
        "Loans till payday, and nobody was ever more than three days from the next payday, and nobody was ever quite clear of the last one.",
      ],
    },
    mess: [
      "A longshoreman said what he thought of it in a bar, and a reporter who drinks there wrote it down.",
      "A priest preached about the shape-up on Sunday, with a good deal of detail.",
    ],
    fail: [
      "The union's man was at the pier that morning with a notebook, and the shape-up was a very honest line of men.",
      "The men did not pay. They stood in the line with their hands in their pockets and looked at the ground, all three hundred of them, and nobody was picked.",
    ],
  },
  shotgun: {
    win: {
      cab: [
        "In the cab with the gun on your knee you saw everything coming, and nothing came, and the load went across two boroughs in the dark as quietly as a funeral.",
        "Eleven hours on the seat with a coat over the gun and a thermos of coffee, and the only trouble on the road was a dog.",
      ],
      behind: [
        "In the car behind the truck with the lights off, nobody knew you were there until the stranger at the second light, and then everybody knew.",
        "You followed the load for seventy miles and the load went where it was meant to, and a man in another car saw you and turned off at the next exit.",
      ],
    },
    mess: [
      "A patrolman pulled the truck over for a taillight, and the driver talked for ten minutes, and the patrolman wrote it all down.",
      "A car pulled up alongside at a light and its passenger looked a long time at the cab.",
    ],
    fail: [
      "The load never left. A man at the depot said the owners had changed their minds, and you waited all night in a cold car with a gun on your knee.",
      "Somebody had told the other side, and at the second bridge the road was blocked by a truck on its side and three men with shotguns.",
    ],
  },
  show: {
    win: {
      front: ["You sat at the front table and were seen, and nobody made trouble in front of men like you, and the singer sang the whole of her set to the room in a very steady voice."],
      word: ["The man who wrote the note was easy to find and less easy to persuade, and it took a quiet word in a quiet alley, and by Saturday the singer was getting flowers instead."],
      rival: ["A fire alarm at eight and a rat in the kitchen at nine: the rival room's Saturday was ruined, and the singer's crowd went where the singer went, and the owner could not get through his door for the line."],
    },
    mess: [
      "The singer took her bow and looked straight at the table with the big men, and was seen to do it.",
      "A man in the third row shouted a name, and it was not the singer's, and the whole room heard it.",
    ],
    fail: [
      "The man with the note was in the room all evening and the singer's voice shook at every verse, and nothing came of anything except a very bad night.",
      "The singer's manager had hired his own men, and there were three of them at the end of the bar when you arrived, and they were not a friendly three.",
    ],
  },
  carting: {
    win: {
      route: ["A man at every yard and a word at every kitchen, and the other trucks stayed home, and the oldest property right in the city was yours by Friday."],
      sitdown: ["The haulers met in the back of a restaurant over coffee, and each got a street and agreed to pay a little to be sure, and everybody grumbled, and everybody agreed."],
      bid: ["The bid was so high that nobody bid against it, and the city took the contract at a price that nobody could explain, and the hauler paid for being the only bidder."],
    },
    mess: [
      "A hauler who lost the route stood on the pavement and cried, and a photographer was passing.",
      "The city auditor asked a question about the price at a meeting and was told that the matter would be looked into.",
    ],
    fail: [
      "The other man's drivers were at every yard at dawn with a very large number of friends.",
      "The restaurants were frightened, but they were more frightened of the old hauler, and the old hauler's trucks went round on Monday as usual.",
    ],
  },

  // ---------------------------------------------------------------- paper
  torch: {
    win: {
      wiring: [
        "The wiring behind the fuse box went at two in the morning with a very modest sound, and the fire marshal wrote it up as an accident, and the owner wept in all the right places.",
        "A frayed wire and a patient night, and the whole thing was over by dawn, and the policy was a sheet of paper that the owner kissed.",
      ],
      gasoline: [
        "Gasoline and a match: the place went up in a rush that was seen from three boroughs, and the marshal smelled it and said nothing, because he had been told what to smell.",
        "It was a quick, bright, ugly fire, and the street came out in its nightclothes to watch, and the owner stood in the crowd with the face of a bereaved man.",
      ],
    },
    mess: [
      "The fire spread to the shop next door, and the shop next door was not insured.",
      "A fireman looked at the floor for a long time and said something to another fireman.",
    ],
    fail: [
      "The fire went out by itself. A fine dull night of smoke and a black wall, and the owner stood in the rubble with an unburnt policy and a very bad temper.",
      "A neighbour called the fire brigade at the first smell, and the engine was there in four minutes, and the owner said what he thought of the neighbour.",
    ],
  },
  bustout: {
    win: {
      credit: [
        "Meat, liquor, linen and glass, all on account, and all of it out of the back door in a truck, and then the doors closed and the creditors came and found a very good name over a very empty kitchen.",
        "The suppliers were delighted with such a fine customer, and they delivered and delivered, and sent the bills a month late, and by then there was nothing to send them to.",
      ],
      burn: [
        "The place was stripped and the fire did the rest, and the insurance paid for what was no longer there, and the owner went to Florida for his health.",
        "Everything that could be carried went out the back door in the night, and everything that could not was burned, and the claim was a very handsome one.",
      ],
    },
    mess: [
      "A supplier with a long memory and a short temper turned up at the restaurant on the last night and sat at the best table.",
      "The owner left a note on the door that was very nasty about the family, and the neighbours read it.",
    ],
    fail: [
      "The suppliers had been talking to one another, and the suppliers all came on the same morning with the same bills and the same hard looks.",
      "The owner paid every bill in one afternoon with the money of a rich uncle, and the place was never in better credit.",
    ],
  },
  queer: {
    win: {
      shops: [
        "A pack of gum, a twenty and the change back in good money, and a thousand times over: by the end of the week the bills had gone out into the district like seeds.",
        "Every shopkeeper held the bill up to the light and every one of them put it in the till, and a boy from the neighbourhood counted the change.",
      ],
      track: [
        "At the betting windows the bills went in and the good bills came out, and the clerks were too busy to look, and by the last race the satchel was empty and full.",
        "The crowd at the windows was a river of money, and nobody has ever looked at a river for one bad leaf.",
      ],
    },
    mess: [
      "A shopkeeper on {street} had a very good eye and a very good friend in the bureau.",
      "A bill turned up in the wrong hands on a Monday, and the Secret Service sent a man to ask where.",
    ],
    fail: [
      "A federal man was waiting at the first shop in a coat the colour of dust, and he had a way of holding a twenty up to the light that said it all.",
      "The printer had run the plates a little too long, and the ink was too green, and the third shopkeeper held the bill up and then held up his hand.",
    ],
  },
  plastic: {
    win: {
      waiters: [
        "The waiters wrote the numbers on the backs of their order pads for a dollar each, and by the end of the month a man in a back room had a drawer full of other people's lives.",
        "Slow and steady: a waiter, a card, a number on a napkin, and a man in a back room with a very good machine and an excellent memory for names.",
      ],
      mailroom: [
        "The new cards came out of the mail room in their envelopes before anyone knew they were missing, and the owners never knew until the bill came.",
        "A post office clerk with a drawer and a debt: the envelopes went home in his coat and came back in the morning empty.",
      ],
    },
    mess: [
      "A woman in the suburbs found a charge for a hotel she had never been to and wrote a letter to the company.",
      "A waiter was seen copying a number, and a manager wrote down his name.",
    ],
    fail: [
      "The restaurant had been warned, and the waiters had been warned, and the cards in the book that month were the cards of the police.",
      "The mail room was full of inspectors who had been counting the envelopes and had been counting them for a week.",
    ],
  },
  stock: {
    win: {
      boiler: [
        "Twenty phones and twenty young men in white shirts, calling dentists in Ohio about a mine in Nevada, and by the end of the month every dentist had a certificate and a hope.",
        "The young men read their script until they believed it, and the share price went up, and the dentists believed it too, and by the day of the sale the stock was a very beautiful thing.",
      ],
      broker: [
        "The broker who owed you put the stock in his clients' accounts himself, in the quiet of the afternoon, and they thanked him for it at Christmas.",
        "A trusted man put a little of the stock in every account he had, and the price went up, and the clients were delighted, and nobody asked what a mine was for.",
      ],
    },
    mess: [
      "A dentist in Ohio asked to see the mine, and the question went to a man at the Commission.",
      "The price fell on a Friday, and a few of the young men spoke to a reporter.",
    ],
    fail: [
      "The Commission suspended trading on the Tuesday, and the phones went on ringing in a room where nobody dared to pick them up.",
      "The stock went up and then down, and the dentists wanted their money back, all at once, in a very loud chorus.",
    ],
  },
  fuel: {
    win: {
      chain: [
        "The gasoline passed through six companies on paper in one afternoon, and the one that owed the tax was a dead man's name and a post office box that closed the same week.",
        "Lawyers, notaries and a dead man as president: the chain was six links long and the last link vanished on the day the tax was due.",
      ],
      stations: [
        "The station owners liked a discount and asked no questions, and the gasoline went through the pumps on the turnpike with a very low price on it and a very high margin.",
        "A long row of stations and a man with a clipboard, and every owner on the road took a delivery at a discount and wrote down the tax that he had never paid.",
      ],
    },
    mess: [
      "A state auditor noticed that one of the companies had never had a telephone.",
      "A truck driver who had been paid very little talked to a woman in a bar who had a brother in the state tax office.",
    ],
    fail: [
      "The tax people were quicker than anyone had counted on, and the first company in the chain was a name on a warrant.",
      "The stations bought the gasoline and then bought it somewhere else, and a tank farm full of it sat in the rain.",
    ],
  },
  bid: {
    win: {
      club: [
        "The club met on a Thursday and decided who would bid low this time, and everybody got a turn, and everybody paid, and the school went to the concrete company that had been due.",
        "Six concrete companies, five of them very polite about it, and one that went home with the contract at a very low price and a very high one in reality.",
      ],
      inspector: [
        "A hundred and sixty dollars to a man with a clipboard, and the other bids were found to have problems in the third paragraph, and the one bid that remained was clean.",
        "The inspector found a problem in every bid but one and wrote them up on very official paper, and the contract went where it was meant to.",
      ],
    },
    mess: [
      "A bidder who had lost made a great deal of noise in the lobby of the city hall.",
      "A newspaper columnist wrote a line about how often the same names win.",
    ],
    fail: [
      "A new man at the city had been told to look at every bid, and he looked at every one, and he was not a man who could be told anything.",
      "One of the six companies refused to join the club and bid low, and meant it, and won.",
    ],
  },
  pension: {
    win: {
      loan: [
        "The fund lent the money for a hotel in the desert town, and the hotel was real, and some of the money went into it, and the rest was in a bank in a name that is not the family's.",
        "The loan was approved by a board that had been chosen for the purpose, and the hotel went up in the sun like a wedding cake, and the old men of the local never saw it.",
      ],
      trustees: [
        "The trustees voted the way they were told, because they had been picked for it, and the whole thing took twenty minutes and a plate of sandwiches.",
        "A show of hands in a hotel room, and the old men's money moved from one pocket to another as smoothly as water.",
      ],
    },
    mess: [
      "A pensioner wrote to the Labor Department in pencil.",
      "A trustee who had not been told resigned in tears, and the letter was printed.",
    ],
    fail: [
      "The Labor Department had a man in the fund's office that month who was reading the minutes, and he was a man who read the minutes.",
      "The board voted no, by one, and the one was an old man whose wife had told him to.",
    ],
  },
  gas: {
    win: {
      stations: [
        "The station owners sold the coupons at the pump for double, with a wink, and a line of cars went round the block in the rain with their windows down.",
        "Every man with a car wanted more than his A sticker allowed, and the stations sold them what they wanted for cash, and wrote down what they had not.",
      ],
      print: [
        "The coupons came off the press in the night at twice the money, and the federal government took it personally, and the printer shook a hand and said he had never seen such good paper.",
        "A good press, a good printer and a stolen design: by morning there were a million gallons of fuel on paper, and a very good week.",
      ],
    },
    mess: [
      "A woman in the line said that her coupon had been refused by the very next station, and her husband was an inspector.",
      "A boy at a gas station talked in a bar about how many coupons the owner kept in the safe.",
    ],
    fail: [
      "The Office of Price Administration had a man at every pump that week in a very plain coat.",
      "The printer was caught with a plate and a roll of paper and a confession that went on for three pages.",
    ],
  },
  medicinal: {
    win: {
      doctor: ["The doctor signed a hundred at a time at a dollar a name, and told himself that it was for the patients, and every patient in the neighbourhood was found to be very sick indeed."],
      pad: ["The printer did the pads and the pads did the rest, and a hundred pharmacies filled a hundred prescriptions without looking at the doctor's name."],
      pharmacy: ["The pharmacy was bought for a fair price and a promise, and filled every prescription that came in at the door with a clear conscience and a very good licence."],
    },
    mess: [
      "A Prohibition agent was seen at the pharmacy twice in a week, buying nothing.",
      "The doctor became ill with remorse, and said so in a very loud voice at a dinner.",
    ],
    fail: [
      "The agents had been to the doctor's office on Monday with a warrant and a very pleasant manner, and the pad was in the stove.",
      "The pharmacy was closed by the state board for an irregularity in its books, and every prescription was suddenly worthless.",
    ],
  },
  bucket: {
    win: {
      board: ["A man at the blackboard chalked a rising price and a dozen men on the telephones sold it, and every sale was a bet against the customer, and every customer was told that he was winning."],
      crash: ["The doors closed the week before a bad day and the books were cooked, and by Monday the room was empty and the salesmen had been paid off in cash and told to go to Florida."],
      tips: ["A thousand envelopes, a hundred answers and a newsletter that was very sure about everything, and the money came in by the post in postal orders and dimes."],
    },
    mess: [
      "A widow in the next borough lost her whole pension and wrote to the newspaper, and the newspaper printed the address.",
      "A customer who had made money talked about it at the barber's, and a man in the next chair was an investigator.",
    ],
    fail: [
      "The district attorney closed the room on a Thursday with a dozen men in overcoats, and the blackboard was wiped clean by an officer with his sleeve.",
      "The market rose and kept on rising, and every customer made money, and the shop paid out until the safe was empty.",
    ],
  },
  labels: {
    win: {
      printer: ["The printer did the labels down to the last stitch of the thistle, and the bottles were filled in a cellar, and a dollar's worth of bad liquor was sold for forty."],
      cellar: ["Real Scotch thinned with something worse: it kept well, which was the problem, and a hundred cases went out of the cellar looking exactly like the genuine article."],
      sell: ["A hotel bar on a Friday night: nobody asked, and every man who drank it was very grateful, and the barman took his cut with a grave and honest face."],
    },
    mess: [
      "A man in a hotel bar found a bad taste in his glass and said so, and a waiter looked quickly at the label.",
      "The printer boasted about his work to a man at a bar, who happened to be a customs inspector.",
    ],
    fail: [
      "The labels were perfect and the whisky was tea, and the first buyer knew the difference at once and said so, very loudly, in a restaurant.",
      "The cellar was found by a Prohibition agent who was following a rat.",
    ],
  },
  foreclosure: {
    win: {
      steps: ["A dozen men stood on the courthouse steps with their hands in their pockets, and nobody bid against them, and the house on {street} went for a dollar."],
      straw: ["A man with no record and a clean name bought at the auction and signed it over by Friday, and the bank obliged, and the family kept a roof it had never really lost."],
      notes: ["The notes were bought from the failing bank for a quarter on the dollar, and they were better paper than the bank had ever known, and slower money, but certain."],
    },
    mess: [
      "A woman on the steps said what she thought of the men with their hands in their pockets, and the sheriff did not stop her.",
      "A newspaper man took a photograph of the steps, with the faces.",
    ],
    fail: [
      "A rival bidder had brought a lawyer and fifty friends, and the sheriff, who had not expected a crowd, sold the house to a stranger.",
      "The bank called the sale off the night before for reasons that it would not give, and the steps were empty at ten.",
    ],
  },
  relief: {
    win: {
      foreman: ["The foreman added names, dead men and children and a very large Mr. Smith, and the cheques went to a barber, and the trench was dug by the men who were really there."],
      paymaster: ["Twenty minutes with the books and nobody the wiser: the paymaster's slate came out two hundred men heavier, and the cheques were drawn on the Friday."],
      lumber: ["A truck of project lumber went home with the foreman, and every house in the district had a new porch by Easter, and everybody said thank you."],
    },
    mess: [
      "A relief inspector noticed that the crew in the photograph had the same face in the front row eleven times.",
      "A man in the trench said that he had never been paid for a week he had not worked, and was heard.",
    ],
    fail: [
      "The audit came a month early, and the auditor was a young man in a hat who counted every man twice, and the payroll was back to its true size by dinner.",
      "A man on the project wrote to the President, and the President's office wrote to the project.",
    ],
  },
  collision: {
    win: {
      brake: ["The truck stopped hard on the avenue in front of a very good car, and nobody meant any harm, and everyone in the car found that they had a neck."],
      doctor: ["The doctor wrote it up as serious, and the bills did the rest, and he was paid a third, and was very thorough in the way that men are who are paid a third."],
      mill: ["The lawyer filed fifty claims in a month at two thousand apiece, and nobody looked until the insurance company began to count."],
    },
    mess: [
      "One of the passengers moved too freely getting out of the car, and a man on the pavement was a claims adjuster.",
      "A policeman at the scene had been to the same wedding as the driver, and wrote that down.",
    ],
    fail: [
      "The truck stopped, the car did not, and the car belonged to a judge who was in no mood to be hit.",
      "The insurance company had a man on the avenue that afternoon with a camera, and every passenger was photographed getting out with a very healthy neck.",
    ],
  },
  knockoffs: {
    win: {
      container: ["A container, a label and a quick move: the port was full of men who could see one thing and not another, and forty thousand handbags were on their way to the swap meets before the paper had dried."],
      loft: ["A dozen sewing machines in a loft, and women sewing for a dollar an hour and asking no questions, and the bags were stitched and shipped by the end of the month."],
      meet: ["Slow, and in cash, and every stallholder at the swap meet was happy to be told that the bags were a reproduction, and happier still to sell them as the real thing."],
    },
    mess: [
      "A customs inspector looked into the container, and then into the manifest, and then into the leader's eyes.",
      "A woman at a swap meet held a bag to the light and said, in a clear voice, that the stitching was wrong.",
    ],
    fail: [
      "The container was seized at the port on a tip, with forty thousand handbags and a lawyer from the brand in a very good coat.",
      "The market had fifty other sellers that week with the same bag, and the price fell to nothing by Friday.",
    ],
  },
  sweetheart: {
    win: {
      quiet: ["A quiet signing and a bonus for the officers, and the membership got what the officers had been given, which was not what they were told."],
      strike: ["The strike was called, and the strike was called off when the owners came to the table, and the men lost a week's pay for the settlement, and everybody believed every word of it."],
      steward: ["The shop steward was ours, and he sat on every floor and reported, and the contract read the way he said it would."],
    },
    mess: [
      "A pressman read the contract in the washroom and said something, and the washroom was full of pressmen.",
      "A reporter at the signing asked a question about the bonus that was not answered.",
    ],
    fail: [
      "The membership read the contract before the signing, every word of it, and voted it down by a vote that could be heard in the street.",
      "The owners changed their minds at the last moment, and the officers sat in a room with a pen and nothing to sign.",
    ],
  },
  skimmer: {
    win: {
      machine: ["A reader on the machine and a camera in a card rack: two days and a thousand cards, and the bank noticed in a week, by which time it was a very long way off."],
      waiter: ["The waiter swiped every card twice, once for the check and once for you, and he wanted a fifth and a move to the day shift, and a month later he had both."],
      shop: ["A phone shop that copied every card it was handed: a regular business with a very irregular drawer, almost no risk, and almost no profit, and quite a lot of numbers."],
    },
    mess: [
      "A woman at the machine noticed that the slot was a little wide and said so to the bank.",
      "A card was used in three cities on the same day, and a bank in the suburbs called the police.",
    ],
    fail: [
      "The bank had a technician at the machine that morning, and the technician was a very patient man with a screwdriver.",
      "The waiter was moved to the day shift before he could be paid, and nobody had told you.",
    ],
  },
  taxstamp: {
    win: {
      plates: ["The printer with the plates and the quiet back room made stamps that nobody in the state capital could tell from the real thing, and the profit was in the volume, and so was the danger."],
      reuse: ["Real stamps for a tenth, a hot iron and a clerk who sold his discards: every stamp was good for ten packs, and a warehouse in the north end was papered with them."],
      bar: ["The barmen were delighted with the price and every one of them knew, and the stamped goods went straight over the bar, and the state never saw a nickel of it."],
    },
    mess: [
      "A tax inspector bought a pack at a bar and held the stamp up to the light for a long time.",
      "A printer in the next shop heard the press at night and said so.",
    ],
    fail: [
      "The state had changed the colour of its stamp on the first of the month, and a very large number of old stamps were in a drawer.",
      "The clerk who sold his discards had been seen, and the clerk was at the state attorney's office that afternoon.",
    ],
  },
};
