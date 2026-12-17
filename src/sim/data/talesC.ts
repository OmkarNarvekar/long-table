// How the muscle and the paper work end, in their own words.
import type { Tale } from './jobs';

export const TALES_C: Record<string, Tale> = {
  // ---------------------------------------------------------------- muscle
  collect: {
    win: {
      talk: [
        "He listened with both hands round a cup of coffee and nodded at every sentence. At the end he went to the drawer, counted it out, and thanked you for coming, like you were a nephew.",
        "One pot of coffee and no raised voices. A friend with a long memory explained the arithmetic, and the man who owed counted it out on his own kitchen table.",
      ],
      lean: [
        "A hand on the back of his neck outside his building, a few quiet words, and he found the money in the time it takes to climb a flight of stairs.",
        "He went white by the end of the first sentence. The neighbours on the stoop got very interested in their shoes, and the money was in a pocket before the end of the street.",
      ],
      car: [
        "They took his car and his watch in front of his wife, with great politeness, and told him what it would cost to buy them back. He found it.",
        "He handed over the keys and the watch without a word. By Friday he had found every dollar and walked the whole way to the club to buy his car back.",
      ],
    },
    mess: [
      "He paid, but the whole block saw how, and a woman across the street used a word you don't use in front of children.",
      "He paid, and then he went to the police, and the police told him very kindly they would look into it.",
    ],
    fail: [
      "He left town on the Tuesday with his wife, his mother and a very large trunk. The neighbours said he had gone to see a sick uncle.",
      "The door opened and there was his brother, twice the size of anybody else, with a clear idea why a visitor had come.",
    ],
  },
  lesson: {
    win: {
      fists: ["It was done in the alley in four minutes by the light of one lamp. He will walk again, and he will think about it every time it rains."],
      bat: ["In front of his own building with the neighbours at the windows, so they would see and tell the rest. They told it well."],
      wife: ["In front of his wife, who did not scream. That was the worst of it. He will be a different man in the shop on Monday."],
    },
    mess: [
      "The lesson was taught, but a boy on the stairs saw whose cars were at the kerb, and that boy remembers cars.",
      "He took it badly and said so, loudly, to a man on a bench who turned out to be a detective's father.",
    ],
    fail: [
      "The welcher had a gun in the drawer of his shop counter and a sudden rush of courage. Nobody enjoyed what followed.",
      "His brothers were in the building, all four of them, and the lesson was over before it started.",
    ],
  },
  strike: {
    win: {
      clubs: [
        "Ax handles on the picket line at six in the morning. By seven the line was a few men with their hands over their heads and the gate stood open, and the union will not forget who did it.",
        "Quick, ugly and all one way. By the time the wagon came the line was gone and the foreman was opening the gate, smiling.",
      ],
      leaders: [
        "Three leaders took the hundred and fifty, stood up in the hall and said the deal was good. The men trusted them and voted to go back on Monday.",
        "The three men on the platform were persuasive and had excellent reasons, and half the room never learned they had been bought.",
      ],
    },
    mess: [
      "A man on the line went to the hospital, and the union is saying what it means to say about the man who put him there.",
      "The owner boasted at his club that the strike was over. The club has a waiter with a brother in the local.",
    ],
    fail: [
      "The line held. A hundred men stood arm in arm in front of the gate and sang, and the strikebreakers turned round at the corner.",
      "The leaders took the money and then told the men everything, in the hall, in tears. The strike was solid another month.",
    ],
  },
  union_vote: {
    win: {
      count: [
        "It doesn't matter how the men vote. It matters who counts. The count was done in a back room by four men with a pencil, and the reformer lost by a very respectable margin.",
        "The ballot box left the hall at eight and was counted at ten. In those two hours a majority of two hundred for the reformer became a majority of eleven for the other side.",
      ],
      floor: [
        "Men vote differently with you standing in the aisle. They voted the way they had always meant to, with a hand over the ballot.",
        "The reformer stood at the door handing out his mimeographed sheets. Every man who went in ignored him, in front of the men standing in the aisle.",
      ],
    },
    mess: [
      "The reformer's wife stood outside the hall with a placard, and the newspapers photographed her.",
      "A man in the hall cried 'Fix!' and was taken outside. They are still talking about the shout.",
    ],
    fail: [
      "The reformer had watchers at every table, and the watchers had been to school. The count was done in the open, with bad grace.",
      "The hall was full of men somebody bigger had told to vote the other way, and they did.",
    ],
  },
  evict: {
    win: {
      buyout: [
        "A hundred and thirty dollars spread across the floors. Most of the tenants took it and packed in the night with their children and their lamps, and by the end of the month the building was empty.",
        "Cash, a handshake and a promise of an apartment in a better borough. Eleven of the fourteen families took it, and the other three were not hard to persuade.",
      ],
      freeze: [
        "No heat, no water, rats in the hall. By the first frost the old building was a ruin and the last tenants left in the snow, and the neighbourhood knew who did it.",
        "The boiler failed in November and was never mended, and a building full of old people and children discovered they had other relations.",
      ],
    },
    mess: [
      "A woman with a good memory told a reporter about the building, and the newspaper called it a scandal.",
      "An old man would not go. He sat on the stairs in his coat until two men who hated the job carried him out.",
    ],
    fail: [
      "The tenants had a lawyer, a priest and a petition, and the building stayed full.",
      "A building inspector came that week and found the heat on, the water on and not a rat anywhere. He never did work out why.",
    ],
  },
  shapeup: {
    win: {
      kickback: [
        "A dollar a day from every man picked. They paid it with a nod, because the alternative was not being picked, and by the end of the week the dollars were a wall of bills in a cigar box.",
        "The men stood in line at seven in the morning and every one knew the price. Not one argued. The foreman took it with a hand that never closed.",
      ],
      loans: [
        "The men borrowed against next week's pay at the vig, and by the end of the month half the pier owed you. A man who owes you comes to work.",
        "Loans till payday, and nobody was ever more than three days from the next payday, or quite clear of the last one.",
      ],
    },
    mess: [
      "A longshoreman said what he thought of it in a bar, and a reporter who drinks there wrote it down.",
      "A priest preached on the shape-up on Sunday, with names and figures.",
    ],
    fail: [
      "The union's man was on the pier that morning with a notebook, and the shape-up was an honest line of men.",
      "The men did not pay. They stood in the line with their hands in their pockets looking at the ground, all three hundred of them, and nobody was picked.",
    ],
  },
  shotgun: {
    win: {
      cab: [
        "In the cab with the gun on your knee you saw everything coming and nothing came. The load crossed two boroughs in the dark, quiet as a funeral.",
        "Eleven hours on the seat with a coat over the gun and a thermos of coffee. The only trouble on the road was a dog.",
      ],
      behind: [
        "In the car behind the truck with the lights off, nobody knew you were there until the stranger at the second light, and then everybody did.",
        "You followed the load seventy miles and it went where it was meant to. A man in another car spotted you and turned off at the next exit.",
      ],
    },
    mess: [
      "A patrolman pulled the truck over for a taillight. The driver talked ten minutes and the patrolman wrote down every word.",
      "A car pulled up alongside at a light, and its passenger took a long look at the cab.",
    ],
    fail: [
      "The load never left. A man at the depot said the owners had changed their minds, and you sat all night in a cold car with a gun on your knee.",
      "Somebody had told the other side. At the second bridge the road was blocked by a truck on its side and three men with shotguns.",
    ],
  },
  show: {
    win: {
      front: ["You sat at the front table and were seen, and nobody makes trouble in front of men like you. The act got through its whole set in a steady voice."],
      word: ["The man who wrote the note was easy to find and harder to persuade. It took a quiet word in a quiet alley, and by Saturday the dressing room was getting flowers instead."],
      rival: ["A fire alarm at eight and a rat in the kitchen at nine. The rival room's Saturday was ruined, the crowd followed the star, and the owner could not get through his own door for the line."],
    },
    mess: [
      "The star took the bow and looked straight at the table with the big men, and was seen to do it.",
      "A man in the third row shouted a name, and it was not the singer's. The whole room heard it.",
    ],
    fail: [
      "The man with the note sat in the room all evening and the star's voice shook at every turn. Nothing came of anything except a bad night.",
      "The star's manager had hired his own men. Three of them stood at the end of the bar when you arrived, and they were not friendly.",
    ],
  },
  carting: {
    win: {
      route: ["A man at every yard and a word at every kitchen. The other trucks stayed home, and the oldest property right in the city was yours by Friday."],
      sitdown: ["The haulers met in the back of a restaurant over coffee. Each got a street and agreed to pay a little for the certainty. Everybody grumbled and everybody signed."],
      bid: ["The bid was so high nobody bid against it. The city took the contract at a price nobody could explain, and the hauler paid for being the only name on the paper."],
    },
    mess: [
      "A hauler who lost the route stood on the pavement and cried, and a photographer happened to be passing.",
      "The city auditor asked about the price at a meeting and was told the matter would be looked into.",
    ],
    fail: [
      "The other man's drivers were at every yard at dawn with a great many friends.",
      "The restaurants were frightened, but they were more frightened of the old hauler, and his trucks went round on Monday as usual.",
    ],
  },

  // ---------------------------------------------------------------- paper
  torch: {
    win: {
      wiring: [
        "The wiring behind the fuse box went at two in the morning with a modest pop. The fire marshal wrote it up as an accident, and the owner wept in all the right places.",
        "A frayed wire and a patient night. It was over by dawn, and the policy was a sheet of paper the owner kissed.",
      ],
      gasoline: [
        "Gasoline and a match. The place went up in a rush you could see from three boroughs, and the marshal smelled it and said nothing, because he had been told what to smell.",
        "A quick, bright, ugly fire. The street came out in its nightclothes to watch, and the owner stood in the crowd with the face of a widower.",
      ],
    },
    mess: [
      "The fire spread to the shop next door, and the shop next door was not insured.",
      "A fireman looked at the floor a long time and said something to another fireman.",
    ],
    fail: [
      "The fire went out by itself. A dull night of smoke and a black wall, and the owner stood in the rubble with an unburnt policy and a foul temper.",
      "A neighbour called the brigade at the first smell. The engine was there in four minutes, and the owner told the neighbour what he thought of him.",
    ],
  },
  bustout: {
    win: {
      credit: [
        "Meat, liquor, linen and glass, all on account, all out the back door in a truck. Then the doors shut and the creditors came and found a fine name over an empty kitchen.",
        "The suppliers loved such a fine customer. They delivered and delivered and sent the bills a month late, and by then there was nobody to send them to.",
      ],
      burn: [
        "The place was stripped and the fire did the rest. The insurance paid for what was no longer there, and the owner went to Florida for his health.",
        "Everything that could be carried went out the back in the night, and everything that couldn't was burned. The claim was a handsome one.",
      ],
    },
    mess: [
      "A supplier with a long memory and a short temper turned up at the restaurant on the last night and sat at the best table.",
      "The owner left a note on the door that was nasty about the family, and the neighbours read it.",
    ],
    fail: [
      "The suppliers had been talking. They all came the same morning with the same bills and the same hard looks.",
      "The owner paid every bill in one afternoon with money from a rich uncle nobody had heard of, and the place has never had better credit.",
    ],
  },
  queer: {
    win: {
      shops: [
        "A pack of gum, a twenty, the change back in good money, and then a thousand times over. By the end of the week the bills had gone out into the district like seeds.",
        "Every shopkeeper held the bill to the light and every one put it in the till. A boy from the neighbourhood counted the change.",
      ],
      track: [
        "At the betting windows the bad bills went in and the good ones came out. The clerks were too busy to look, and by the last race the satchel was empty and full.",
        "The crowd at the windows was a river of money, and nobody ever looked at a river for one bad leaf.",
      ],
    },
    mess: [
      "A shopkeeper on {street} had a good eye and a good friend in the bureau.",
      "A bill turned up in the wrong hands on a Monday, and the Secret Service sent a man to ask where.",
    ],
    fail: [
      "A federal man was waiting at the first shop in a coat the colour of dust. The way he held a twenty to the light said everything.",
      "The printer had run the plates too long and the ink came out too green. The third shopkeeper held the bill up, then held up his hand.",
    ],
  },
  plastic: {
    win: {
      waiters: [
        "The waiters wrote the numbers on the backs of their order pads for a dollar each. By the end of the month a man in a back room had a drawer full of other people's lives.",
        "Slow and steady. A waiter, a card, a number on a napkin, and a man in a back room with a very good machine and a fine memory for names.",
      ],
      mailroom: [
        "The new cards came out of the mail room in their envelopes before anyone knew they were missing, and the owners never knew till the bill came.",
        "A post office clerk with a drawer and a debt. The envelopes went home in his coat and came back in the morning empty.",
      ],
    },
    mess: [
      "A woman in the suburbs found a charge for a hotel she had never seen and wrote the company a letter.",
      "A waiter was seen copying a number, and a manager wrote down his name.",
    ],
    fail: [
      "The restaurant had been warned and the waiters had been warned, and the cards in the book that month were the police's.",
      "The mail room was full of inspectors who had been counting the envelopes for a week.",
    ],
  },
  stock: {
    win: {
      boiler: [
        "Twenty phones and twenty young men in white shirts, calling dentists in Ohio about a mine in Nevada. By the end of the month every dentist held a certificate and a hope.",
        "The young men read their script till they believed it, and the share price went up, and the dentists believed it too. By the day of the sale the stock was a beautiful thing.",
      ],
      broker: [
        "The broker who owed you put the stock into his clients' accounts himself, in the quiet of the afternoon, and they thanked him at Christmas.",
        "A trusted man dropped a little of the stock into every account he had. The price rose, the clients were delighted, and nobody asked what a mine was for.",
      ],
    },
    mess: [
      "A dentist in Ohio asked to see the mine, and the question went to a man at the Commission.",
      "The price fell on a Friday, and a few of the young men spoke to a reporter.",
    ],
    fail: [
      "The Commission suspended trading on the Tuesday. The phones went on ringing in a room where nobody dared pick them up.",
      "The stock went up and then down, and the dentists all wanted their money back at once, in a loud chorus.",
    ],
  },
  fuel: {
    win: {
      chain: [
        "The gasoline passed through six companies on paper in one afternoon. The one that owed the tax was a dead man's name and a post office box that closed the same week.",
        "Lawyers, notaries and a dead man as president. The chain was six links long, and the last link vanished the day the tax was due.",
      ],
      stations: [
        "The station owners liked a discount and asked no questions. The gasoline went through the pumps on the turnpike with a low price on it and a fat margin underneath.",
        "A long row of stations and a man with a clipboard. Every owner on the road took a delivery at a discount and wrote down the tax he had never paid.",
      ],
    },
    mess: [
      "A state auditor noticed that one of the companies had never had a telephone.",
      "A truck driver who was paid next to nothing talked to a woman in a bar, and she had a brother in the state tax office.",
    ],
    fail: [
      "The tax people were quicker than anyone counted on, and the first company in the chain became a name on a warrant.",
      "The stations bought the gasoline, then bought it somewhere cheaper, and a tank farm full of it sat in the rain.",
    ],
  },
  bid: {
    win: {
      club: [
        "The club met on a Thursday and decided who would bid low this time. Everybody got a turn, everybody paid, and the school went to the concrete company that was due.",
        "Six concrete companies, five of them very polite about it, and one that went home with the contract at a low price on paper and a high one in fact.",
      ],
      inspector: [
        "A hundred and sixty dollars to a man with a clipboard. The other bids turned out to have problems in the third paragraph, and the one bid left was clean.",
        "The inspector found a problem in every bid but one and wrote them up on very official paper, and the contract went where it was meant to.",
      ],
    },
    mess: [
      "A bidder who lost made a great deal of noise in the lobby of city hall.",
      "A newspaper columnist wrote a line about how often the same names win.",
    ],
    fail: [
      "A new man at the city had been told to look at every bid. He looked at every one, and he was not a man you could tell anything.",
      "One of the six companies refused to join the club, bid low, meant it, and won.",
    ],
  },
  pension: {
    win: {
      loan: [
        "The fund lent the money for a hotel in the desert town. The hotel was real and some of the money went into it. The rest sat in a bank under a name that is not the family's.",
        "A board picked for the purpose approved the loan, and the hotel went up in the sun like a wedding cake. The old men of the local never saw it.",
      ],
      trustees: [
        "The trustees voted the way they were told, because they were picked for it. The whole thing took twenty minutes and a plate of sandwiches.",
        "A show of hands in a hotel room, and the old men's money went from one pocket to another smooth as water.",
      ],
    },
    mess: [
      "A pensioner wrote to the Labor Department in pencil.",
      "A trustee nobody had told resigned in tears, and the letter was printed.",
    ],
    fail: [
      "The Labor Department had a man in the fund's office that month reading the minutes, and he was a man who read the minutes.",
      "The board voted no, by one, and the one was an old man whose wife had told him to.",
    ],
  },
  gas: {
    win: {
      stations: [
        "The station owners sold the coupons at the pump for double, with a wink. A line of cars went round the block in the rain with their windows down.",
        "Every man with a car wanted more than his A sticker allowed. The stations sold him what he wanted for cash and wrote down what they hadn't.",
      ],
      print: [
        "The coupons came off the press in the night at twice the money. The federal government took it personally, and the printer shook a hand and said he had never seen such good paper.",
        "A good press, a good printer and a stolen design. By morning there were a million gallons of fuel on paper, and a fine week.",
      ],
    },
    mess: [
      "A woman in the line said her coupon had been refused at the very next station, and her husband was an inspector.",
      "A boy at a gas station told a bar how many coupons the owner kept in the safe.",
    ],
    fail: [
      "The Office of Price Administration had a man at every pump that week in a plain coat.",
      "The printer was caught with a plate, a roll of paper and a confession that ran to three pages.",
    ],
  },
  medicinal: {
    win: {
      doctor: ["The doctor signed a hundred at a time at a dollar a name and told himself it was for the patients. Every patient in the neighbourhood turned out to be very sick indeed."],
      pad: ["The printer did the pads and the pads did the rest. A hundred pharmacies filled a hundred prescriptions without once looking at the doctor's name."],
      pharmacy: ["The pharmacy was bought for a fair price and a promise. It filled every prescription that came in the door with a clear conscience and a good licence."],
    },
    mess: [
      "A Prohibition agent was seen at the pharmacy twice in a week, buying nothing.",
      "The doctor fell sick with remorse and said so, at the top of his voice, at a dinner.",
    ],
    fail: [
      "The agents had been to the doctor's office on Monday with a warrant and a pleasant manner, and the pad was in the stove.",
      "The state board closed the pharmacy over an irregularity in its books, and every prescription went worthless overnight.",
    ],
  },
  bucket: {
    win: {
      board: ["A man at the blackboard chalked a rising price and a dozen men on the telephones sold it. Every sale was a bet against the customer, and every customer was told he was winning."],
      crash: ["The doors shut the week before a bad day and the books were cooked. By Monday the room was empty and the salesmen had been paid off in cash and told to go to Florida."],
      tips: ["A thousand envelopes, a hundred answers and a newsletter sure about everything. The money came in by the post in postal orders and dimes."],
    },
    mess: [
      "A widow in the next borough lost her whole pension and wrote to the newspaper, and the newspaper printed the address.",
      "A customer who made money talked about it at the barber's, and the man in the next chair was an investigator.",
    ],
    fail: [
      "The district attorney closed the room on a Thursday with a dozen men in overcoats, and an officer wiped the blackboard clean with his sleeve.",
      "The market rose and kept rising, every customer made money, and the shop paid out till the safe was empty.",
    ],
  },
  labels: {
    win: {
      printer: ["The printer did the labels down to the last stitch of the thistle, the bottles were filled in a cellar, and a dollar's worth of bad liquor sold for forty."],
      cellar: ["Real Scotch thinned with something worse. It kept well, which was the trouble, and a hundred cases left the cellar looking exactly like the genuine article."],
      sell: ["A hotel bar on a Friday night. Nobody asked, every man who drank it was grateful, and the barman took his cut with a grave and honest face."],
    },
    mess: [
      "A man in a hotel bar found a bad taste in his glass and said so, and a waiter looked quickly at the label.",
      "The printer boasted about his work to a man at a bar, who happened to be a customs inspector.",
    ],
    fail: [
      "The labels were perfect and the whisky was tea. The first buyer knew the difference at once and said so, loudly, in a restaurant.",
      "A Prohibition agent found the cellar. He was following a rat.",
    ],
  },
  foreclosure: {
    win: {
      steps: ["A dozen men stood on the courthouse steps with their hands in their pockets, nobody bid against them, and the building on {street} went for a dollar."],
      straw: ["A man with no record and a clean name bought at the auction and signed it over by Friday. The bank obliged, and the family kept a roof it had never really lost."],
      notes: ["The notes came off the failing bank at a quarter on the dollar. Better paper than the bank ever knew, slower money, but certain."],
    },
    mess: [
      "A woman on the steps told the men with their hands in their pockets what she thought of them, and the sheriff did not stop her.",
      "A newspaper man took a photograph of the steps, with the faces.",
    ],
    fail: [
      "A rival bidder brought a lawyer and fifty friends. The sheriff, who had not expected a crowd, sold the house to a stranger.",
      "The bank called the sale off the night before and would not say why, and the steps were empty at ten.",
    ],
  },
  relief: {
    win: {
      foreman: ["The foreman added names: dead men, children and a very large Mr. Smith. The cheques went to a barber, and the trench was dug by the men who were really there."],
      paymaster: ["Twenty minutes with the books and nobody the wiser. The paymaster's slate came out two hundred men heavier, and the cheques were drawn on the Friday."],
      lumber: ["A truck of project lumber went home with the foreman. Every house in the district had a new porch by Easter, and everybody said thank you."],
    },
    mess: [
      "A relief inspector noticed that the crew in the photograph had the same face in the front row eleven times.",
      "A man in the trench said he had never been paid for a week he hadn't worked, and was overheard.",
    ],
    fail: [
      "The audit came a month early. The auditor, a young man in a hat, counted every man twice, and the payroll was back to its true size by dinner.",
      "A man on the project wrote to the President, and the President's office wrote to the project.",
    ],
  },
  collision: {
    win: {
      brake: ["The truck stopped hard on the avenue in front of a very good car. Nobody meant any harm, and everyone in the car found they had a neck."],
      doctor: ["The doctor wrote it up as serious and the bills did the rest. He got a third, and was as thorough as men are who get a third."],
      mill: ["The lawyer filed fifty claims in a month at two thousand apiece, and nobody looked till the insurance company began to count."],
    },
    mess: [
      "One of the passengers moved too freely getting out of the car, and a man on the pavement was a claims adjuster.",
      "A policeman at the scene had been to the same wedding as the driver, and wrote that down.",
    ],
    fail: [
      "The truck stopped, the car did not, and the car belonged to a judge who was in no mood to be hit.",
      "The insurance company had a man on the avenue that afternoon with a camera, and every passenger was photographed climbing out with a healthy neck.",
    ],
  },
  knockoffs: {
    win: {
      container: ["A container, a label and a quick move. The port was full of men who could see one thing and not another, and the shipment was on its way to the swap meets before the paper dried."],
      loft: ["A dozen sewing machines in a loft, women sewing for a dollar an hour and asking no questions. The goods were stitched and shipped by the end of the month."],
      meet: ["Slow, and in cash. Every stallholder at the swap meet was happy to be told the goods were a reproduction, and happier to sell them as the real thing."],
    },
    mess: [
      "A customs inspector looked into the container, then into the manifest, then into the leader's eyes.",
      "A woman at a swap meet held one up to the light and said, in a clear voice, that it was not the real thing.",
    ],
    fail: [
      "The container was seized at the port on a tip, forty thousand pieces and a lawyer from the brand in a very good coat.",
      "The market had fifty other sellers that week with the same goods, and by Friday the price had fallen to nothing.",
    ],
  },
  sweetheart: {
    win: {
      quiet: ["A quiet signing and a bonus for the officers. The membership got what the officers had been given, which was not what they were told."],
      strike: ["The strike was called, and called off when the owners came to the table. The men lost a week's pay for the settlement, and believed every word of it."],
      steward: ["The shop steward was ours. He sat on every floor and reported, and the contract read the way he said it would."],
    },
    mess: [
      "A pressman read the contract in the washroom and said something, and the washroom was full of pressmen.",
      "A reporter at the signing asked about the bonus. Nobody answered.",
    ],
    fail: [
      "The membership read the contract before the signing, every word, and voted it down loud enough to hear in the street.",
      "The owners changed their minds at the last moment, and the officers sat in a room with a pen and nothing to sign.",
    ],
  },
  skimmer: {
    win: {
      machine: ["A reader on the machine and a camera in a card rack. Two days and a thousand cards, and the bank noticed in a week, by which time you were a long way off."],
      waiter: ["The waiter swiped every card twice, once for the check and once for you. He wanted a fifth and a move to the day shift, and a month later he had both."],
      shop: ["A phone shop that copied every card it was handed. A regular business with an irregular drawer, hardly any risk, hardly any profit, and a great many numbers."],
    },
    mess: [
      "A woman at the machine noticed the slot was too wide and told the bank.",
      "A card was used in three cities on the same day, and a bank in the suburbs called the police.",
    ],
    fail: [
      "The bank had a technician at the machine that morning, a patient man with a screwdriver.",
      "The waiter was moved to the day shift before he could be paid, and nobody told you.",
    ],
  },
  taxstamp: {
    win: {
      plates: ["The printer with the plates and the quiet back room made stamps nobody in the state capital could tell from the real thing. The profit was in the volume, and so was the danger."],
      reuse: ["Real stamps for a tenth, a hot iron and a clerk who sold his discards. Every stamp was good for ten packs, and a warehouse in the north end was papered with them."],
      bar: ["The barmen loved the price and every one of them knew. The stamped goods went straight over the bar, and the state never saw a nickel."],
    },
    mess: [
      "A tax inspector bought a pack at a bar and held the stamp to the light a long time.",
      "A printer in the next shop heard the press at night and said so.",
    ],
    fail: [
      "The state changed the colour of its stamp on the first of the month, and a great many old stamps sat in a drawer.",
      "The clerk who sold his discards had been seen, and by that afternoon he was at the state attorney's office.",
    ],
  },
};
