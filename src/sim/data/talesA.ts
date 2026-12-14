// How the heists and thefts end, in their own words: for the way in that was taken, for the job that went off loud, and for the one that did not go off at all.
// (Each line stands by itself after the line that says who was along. No money in it: the figure is added after. In `mess` and `fail` there is no {where}.)
import type { Tale } from './jobs';

export const TALES_A: Record<string, Tale> = {
  // ---------------------------------------------------------------- heists
  payroll: {
    win: {
      sidewalk: [
        "The paymaster's car came down {street} exactly when it was meant to, and the guards never got a hand to their holsters.",
        "The guard with the satchel was the first to see the gun and the last to argue with it, and the bags were in the back seat before the whistle at the gate had finished blowing.",
      ],
      office: [
        "The paymaster was counting when the door opened, and he finished counting for you, very carefully.",
        "Somebody had known which door and which hour, and the girl at the window was told to keep her hands where she could see them, which she did, and said afterwards that it had been nearly polite.",
      ],
      box: [
        "Two cars closed on the paymaster's on {street}, and by the time the guards were out of the doors it was over.",
        "The second car swung across the front of the paymaster's and the third behind it, and the street went very quiet, the way a street does when it has seen the same thing before.",
      ],
    },
    mess: [
      "It went off, but a guard got a good look at somebody's face and a patrolman got a better look at the car.",
      "The satchel came out and so did two shots. Nobody was hit. Everybody on {street} heard.",
    ],
    fail: [
      "The paymaster did not come down the street that Friday, or on any Friday that anybody could account for, and the cold got into everyone's bones.",
      "The guards had been told. They were standing in the wrong places, which is to say the right ones, and it was over in a minute.",
    ],
  },
  bank: {
    win: {
      noon: [
        "Ninety seconds by the clock over the door, and nobody was brave. The tellers lay down on the marble the way they had been told to, and a boy outside kept the engine running.",
        "The manager's hands shook so badly on the vault handle that you took the key and did it yourself, and then there was only the walk to the car, which is the part nobody practises.",
      ],
      wall: [
        "For three nights the rented shop next door was quiet, and by Monday morning the vault floor was a hole and the safe had been opened like a tin.",
        "The wall gave way on the third night with a sound like a man clearing his throat, and the deposit boxes stood open before the watchman's clock came round again.",
      ],
      manager: [
        "The manager opened the vault at seven with his wife at home in a chair and a man he did not know telling her about the weather. He was a good manager. He did exactly what he was asked.",
        "The manager had been told what would happen to his family and what would not, and he opened the vault in his hat, and went on standing there for some minutes after.",
      ],
    },
    mess: [
      "It was done, but a teller pressed something under her counter, and a bell that nobody expected rang all down {street}.",
      "The money was in the bags and the bags were in the car, and then a cashier decided to be a hero. He is very brave. He is also in the hospital.",
    ],
    fail: [
      "A teller who should have been home with a cold was at her window, and she saw a face she was not meant to see, and she did not stop screaming until the police came.",
      "The alarm had been cut, and a second alarm had been put in on the Friday, and nobody had thought to ask whether there was one.",
    ],
  },
  armored: {
    win: {
      depot: [
        "The guard on the gate was sick that morning, or said he was, and the gate was on the latch, and the depot was a very quiet place for eleven minutes.",
        "The guard with the debts had left the side door on the latch, as he was paid to, and he was standing a long way off when the shouting started, looking at the sky.",
      ],
      road: [
        "The dump truck went across the road at the bend and the armoured car's brakes screamed, and the rest was shotguns and noise, and for hours afterwards you could still hear your own ears.",
        "The truck was across the road when the armoured car came round the bend, and the driver did what drivers do, and there was a minute of shouting and then a great deal of metal being cut.",
      ],
    },
    mess: [
      "The armoured car's guard got off two rounds, and they went somewhere into a shop front on {street}.",
      "It was done, but the truck was left behind with the keys in it and somebody's name in the logbook.",
    ],
    fail: [
      "The depot had a new guard on the gate that week, a very young one with a very old rifle, and he did not know the rules, which is the worst thing in a guard.",
      "The armoured car came round the bend a quarter of an hour early, with a second car behind it that nobody had told you about.",
    ],
  },
  jeweller: {
    win: {
      smash: [
        "The window went in with the first blow and the tray was in a bag with the second, and a woman across the street began to scream before you had reached the corner.",
        "Eleven seconds by the jeweller's own clock, and then the street was full of shouting and the car was round the corner with the door still swinging.",
      ],
      closing: [
        "The blinds were down and the jeweller was very calm, the way a man is calm who has been rehearsing it for twenty years, and the good stones came out of the tray without a word.",
        "He was locking up when the door opened, and he turned the lock back the other way, slowly, so that nobody would be upset.",
      ],
      appraisal: [
        "The suit was a good one and the story about the wedding was better, and the jeweller laid the tray on the counter himself, and was still being helpful when the stones were already in a pocket.",
        "The tray came out of its drawer one stone at a time, each with a little speech, and by the end of the speeches the best of them had been exchanged for glass.",
      ],
    },
    mess: [
      "The jeweller had a button under the counter, and by the time anybody noticed that he had pressed it the street was full of men in uniform.",
      "A stone fell out of a bag on the pavement, and it will be a long time before the street stops talking about the man who stooped for it.",
    ],
    fail: [
      "The jeweller had a brother in the back with a revolver that he had never fired and was very glad of the chance.",
      "The tray was glass, and the good stones were in the safe in the cellar, behind a door that was not on any plan you had been given.",
    ],
  },
  loft: {
    win: {
      roof: [
        "The rope held, the skylight gave, and an hour later forty pelts were going down the fire escape in the dark, and nothing remained in the loft except the cold.",
        "It was a cold night for the roof and a warm one for the furs, and the street below was silent while the minks came down the rope one by one, like a very expensive laundry.",
      ],
      watchman: [
        "The watchman took his envelope and his nap, and when he woke in the morning he found that somebody had been very quiet in the loft.",
        "The watchman had a thermos and a very comfortable chair, and when the street was empty he began to snore, as he had been paid to, rather well.",
      ],
      alarm: [
        "The alarm wire was cut at the box on the stair, and the loft was a room full of minks and no noise, and the men worked in their gloves like men at a bank.",
        "Somebody knew the box and somebody knew the wire, and the bell on the fourth floor was silent for forty minutes, which was thirty-nine more than it needed.",
      ],
    },
    mess: [
      "The truck at the kerb was seen by a boy with a paper route, and he has a very good memory for a boy.",
      "A pelt fell out of the load on the stair, and the police found it by the second morning and wanted to know whose it was.",
    ],
    fail: [
      "A tenant on the third floor who had never once worked late was working late, and he heard the whole thing, and he was a man who liked a telephone.",
      "The loft was empty, or nearly: the winter stock had gone to the cold store on Monday, and the one man who knew that had been in the hospital.",
    ],
  },
  airfield: {
    win: {
      clerk: [
        "The cargo clerk was in debt to a man who is not patient, and he left the vault key on its hook and went to the canteen to be seen, and was seen.",
        "The clerk had copied the key in his lunch hour, and the vault opened as if it had been waiting, and the clerk was still in the canteen telling a long story.",
      ],
      uniforms: [
        "Nobody stops a man with a clipboard. The coveralls were the right blue, the forklift had the right number, and the night manager waved on the way out.",
        "A forklift, a clipboard and a confident walk: the manifest said what it needed to say, and the guard at the gate signed for the night's work without reading it.",
      ],
    },
    mess: [
      "A watchman looked at the clipboard twice, and he will remember that the boots were wrong.",
      "The flight came in early, and for ten minutes the whole apron was lit up like a stage.",
    ],
    fail: [
      "The night supervisor had been told the vault was to be inspected, and he stood at the door of it with his arms folded, as if he had been waiting all his life.",
      "The freight that was meant to be in the vault had gone out on the earlier flight, and what remained was a great many boxes of ball bearings.",
    ],
  },
  bonds: {
    win: {
      snatch: [
        "The shove, the apology and the car at the kerb took four seconds, and the messenger was still saying 'Excuse me' when the satchel was already round the corner.",
        "He was a careful man with a careful walk, and he never saw it coming, and for a full minute after the satchel had gone he went on walking with an empty hand.",
      ],
      clerk: [
        "The clerk had told you which bag and which day, and he was at his desk when the messenger came back with nothing in his hand, looking as shocked as everybody else.",
        "The clerk who plays the horses had sold the day and the hour, and the messenger walked straight into it, as he had done every day for years.",
      ],
      pledge: [
        "A bank in another city lent against the paper at its full value, and by the time anybody thought to check the numbers the money was in three accounts under three names.",
        "The pledge was accepted in a grey office in another state by a man who had never heard of the family, which is why it worked, and why it is a federal matter.",
      ],
    },
    mess: [
      "The messenger got a look at the car, and a policeman got a look at the messenger.",
      "A broker's boy chased the car for two blocks, shouting, and was the only one who kept his head.",
    ],
    fail: [
      "The messenger had changed his hour, as he did once a year, and you were standing on the wrong corner at the right time.",
      "The satchel was full of old newspapers. Somebody at the brokerage had a very low opinion of the neighbourhood and a very good opinion of his own cleverness.",
    ],
  },
  rail: {
    win: {
      signal: [
        "The red glass went up at the signal and the night train stopped dead, and for four minutes a sledge hammer worked on the door of the mail car and the rest was silence.",
        "The engineer saw the lantern, and the lantern was red, and he did what a good engineer does, and the mail car was open before he had got down from the cab.",
      ],
      clerk: [
        "The clerk left the car unlocked and went to stretch his legs along the cinders, and was found by the guards in the morning with a very sore head and a very good story.",
        "The key turned for a man who had never been given it, and a clerk with a good memory for a face went on looking out of the window at the dark.",
      ],
      siding: [
        "Two men, a switch engine and a quiet hour: the mail car left the train at the siding as softly as a coat off a hook, and was a long way down the line before anybody counted the cars.",
        "The coupling came apart without a sound, and the car rolled off the main line into the dark, and the rest of the train went on to Albany none the wiser.",
      ],
    },
    mess: [
      "The engineer heard a sledge on the iron and blew his whistle, and for ten minutes the whole line knew.",
      "A brakeman with a lantern saw the last of it from the top of the next car, and has not stopped telling people.",
    ],
    fail: [
      "The train did not stop at the signal that night. It went through it at forty miles an hour with the whistle going, and left you standing in its wind.",
      "The mail car held four clerks, not two, and the four had a way of looking at a man that said they had been there before.",
    ],
  },
  track: {
    win: {
      after: [
        "You were the armoured guards. The cash room opened for you with a smile, and a good deal of the afternoon's money went out through the stable door in the guards' own bags.",
        "The last race was run, the crowd went home, and the cash room opened for two men in the right uniforms, and closed again behind them, quietly, a good deal lighter.",
      ],
      teller: [
        "The teller who had lost his money at the windows went home sick at four and left the bolt back as a favour, and the cash room was a very quiet place for a quarter of an hour.",
        "He had been losing for a year, and he went home early with a cough, and the cash room door was the only thing in the building that was not locked.",
      ],
      road: [
        "The deposit left in an ordinary car down the service road behind the stables, and nobody has ever hit it, which is why nobody was looking.",
        "The ordinary car with the ordinary driver came down the service road at the ordinary hour, and an ordinary car of another kind was across it, and that was all.",
      ],
    },
    mess: [
      "A stable boy saw a car where no car should be, and what he said to the stewards was not complimentary.",
      "A bag split on the cinders, and a good deal of the money went the way of the horses.",
    ],
    fail: [
      "The track had changed its way of carrying the cash that month, and the cash room was a room full of ledgers and a very surprised clerk.",
      "The last race was run an hour early, the crowd went home in the rain, and every one of the guards was in the room.",
    ],
  },
  gallery: {
    win: {
      cleaners: [
        "Three women, a bucket and a long mirror: nobody counts the mops, and a small painting went out of the widow's house on a Sunday in the bottom of a laundry basket, under a clean sheet.",
        "The cleaning women were thorough, as they always are, and when the widow came home the hall was shining and the nail over the stairs was empty.",
      ],
      copy: [
        "It took three weeks and a very patient man with a very fine brush, and the widow looks at the painting over her stairs every day and has not noticed a thing.",
        "The forger's copy went up in the night and the original came down, and the two of them passed each other on the stair, like strangers on a train.",
      ],
      party: [
        "A good suit and a better story, and the painting left the widow's party an hour after the guests did, in a different coat, in somebody else's car.",
        "She was a wonderful hostess, and she showed the whole room the painting herself, and the whole room admired it, and one of them went back for it at three in the morning.",
      ],
    },
    mess: [
      "A dealer who had been refused three times heard about it by Tuesday, and he is a man who guesses.",
      "The frame was left behind, and the frame has a number on it.",
    ],
    fail: [
      "The widow had the painting taken down that week to be cleaned, and the wall where it had hung was a very pale rectangle.",
      "The painting over the stairs was a copy already, and the real one was in a bank, and a man who knew had looked at you very carefully on the way in.",
    ],
  },
  gems: {
    win: {
      bump: [
        "He fell, you apologised, and the cases changed hands on the kerb in the time it takes to say so, and the courier walked the last block to the vault with a case full of glass and a happy face.",
        "It was a perfect bump, with an old man's cough and an old man's apology, and nobody on the street thought it worth a second look, which is the whole of the art.",
      ],
      cab: [
        "The cab was at the kerb at exactly the right moment, and the ride was eleven blocks long and went twelve, and the courier was set down very politely a long way from anywhere with an empty chain on his wrist.",
        "He thought the cab was his own, and the driver was so very courteous about the fare that the courier never thought to ask where the meter had got to.",
      ],
      cutter: [
        "The cutter's clerk sent the case by a different route and a different man, and the man did what he was paid for, and the case was in a stranger's car before the cutter noticed the time.",
        "The clerk who was in debt changed the day and the street, and said nothing, and the stones left the cutters' row in a boy's pocket and not in a steel case.",
      ],
    },
    mess: [
      "The courier shouted, and a policeman shouted louder, and for a minute on {street} all the traffic stopped.",
      "A woman at a window saw it from three floors up and told the police what she saw: a tall man and a short one and a very good coat.",
    ],
    fail: [
      "The courier took the other street, as he did once a year, and the corner where you were waiting stayed very quiet.",
      "The chain on the case was a better one than it looked, and the courier would not let go of it even for a gun.",
    ],
  },

  // ---------------------------------------------------------------- thefts
  truck: {
    win: {
      light: [
        "The truck stopped at the red light the way trucks do, and the driver looked down the barrel of a gun in his window and decided not to be a hero, which was sensible.",
        "The old way is still the best way: a light, a gun, a quiet voice, and a driver walking back down the road in his shirt-sleeves, looking for a telephone.",
      ],
      driver: [
        "The driver left the keys in it and reported the truck stolen an hour late, and he was a long way from it when it was found empty, with a very honest face.",
        "The driver had a fifth coming to him and an alibi that he had been practising for a week, and the truck was empty by the time he finished telling it.",
      ],
      badge: [
        "The red light on the dashboard did it. The driver pulled over for a man in a borrowed uniform and said 'Yes, officer' three times, and by the time he stopped saying it the load was gone.",
        "Nobody argues with a badge. He climbed down, he handed over the papers, and he stood on the shoulder of the road for an hour waiting for a policeman to come back.",
      ],
    },
    mess: [
      "The driver got the number of the plates, and the plates were not as false as they might have been.",
      "The load was heavier than it looked, and the truck left a line of broken crates down {street} that the police have followed to the end of the block.",
    ],
    fail: [
      "The truck was not on the road that Tuesday, or on any Tuesday that week: the load had been moved, and nobody had mentioned it.",
      "The driver was a man with a family and a short temper, and he had a pistol under the seat and knew how to use it.",
    ],
  },
  cars: {
    win: {
      street: [
        "A slim jim, a steady hand and a very quiet engine: the Cadillac was off {street} in forty seconds, and the owner will be told in the morning.",
        "It was the third car of the night and the easiest. The owner was at dinner and the street was dark, and the engine turned over as if it had been waiting.",
      ],
      lot: [
        "Six cars went up the ramp of the carrier in the dark, and the night man at the dealer's lot had a very good view of the sky.",
        "The man who knew the lot knew the gaps in its lights, and six cars went out of the gate one after another with their headlamps off, like a funeral.",
      ],
    },
    mess: [
      "A patrol car came round the corner just as the last of them pulled out, and nobody will forget that chase.",
      "One of the cars would not start, and the man who was meant to be driving it stood in the street for a long minute with a face like a dropped pie.",
    ],
    fail: [
      "The Cadillac had an alarm that nobody had mentioned, and it was the loudest thing in the whole district.",
      "The lot was empty. The dealer had moved the stock that afternoon, for no reason that anyone could find, and the night man was waiting by the gate with a flashlight and a long face.",
    ],
  },
  warehouse: {
    win: {
      night: [
        "In, load, out, and the beat patrolman came round the corner as the tail-lights were going the other way.",
        "The padlock came off with a crowbar and a sound like a cough, and the truck was loaded and gone before the clock in the church had struck the hour.",
      ],
      key: [
        "The foreman's key turned in the lock as if it had been made for it, which it had, and the foreman was at home in bed, sleeping the sleep of the thoroughly paid.",
        "The copy of the key worked on the first turn, and the warehouse was a quiet place for an hour, with the foreman's cousin holding the door.",
      ],
    },
    mess: [
      "The truck was overloaded and left tracks, and the tracks went a very long way.",
      "A dog in the next yard barked the whole time, and his owner has a telephone.",
    ],
    fail: [
      "The shipment had not come in from the railhead, and the warehouse was full of crates of nothing much, and a good deal of it was carried to the truck before anybody found out.",
      "The foreman had changed the lock that morning without a word to anybody, because of a dream his wife had.",
    ],
  },
  stamps: {
    win: {
      board: [
        "Through the coal chute by torchlight, and out with eleven sheets of A stickers under a coat, and a ration board that will find the cabinet empty in the morning.",
        "The cabinet had a two-dollar lock and a clerk who had gone home at five, and the sheets of stamps came out in a pile as thick as a Bible.",
      ],
      printer: [
        "The printer handed over the unnumbered sheets in a parcel marked 'spoiled', and nobody on earth has ever looked in a parcel marked that.",
        "Unnumbered sheets are worth twice what numbered ones are, and the printer was only too glad to be helpful, and looked at the ceiling while the parcel was carried out.",
      ],
    },
    mess: [
      "An inspector counted the sheets twice that week and the count was short, and he is a man who counts a third time.",
      "A woman at the ration board saw a man leaving with a coat that was too heavy for the weather.",
    ],
    fail: [
      "The cabinet held the usual: forms, a pot of paste and a calendar from a funeral parlour. The stamps had been taken to the bank on Friday.",
      "A warden on his rounds saw the light in the window, and he was a man who took the war very seriously.",
    ],
  },
  pilfer: {
    win: {
      checker: [
        "The checker's sheet said eleven hundred cases, and the dock said eleven hundred, and the truck at the end of the pier had a hundred and forty more than either.",
        "Fifty dollars bought a pencil that could not count, and the ship went on to her next port a little lighter and not at all the wiser.",
      ],
      sling: [
        "The sling dropped at exactly the wrong moment for the cargo and exactly the right one for you, and the insurance men wrote 'breakage' against a hundred crates that were not broken.",
        "It looked like an accident: the crates burst on the quay and everybody ran to help, and an hour later the quay was swept clean of a good deal that had not been on it.",
      ],
    },
    mess: [
      "A dockside man saw the crates go into the wrong truck, and he has an opinion about everything.",
      "The foreman counted twice and was angry twice, and will be angry a third time on Friday.",
    ],
    fail: [
      "The ship was carrying machine parts and a very large number of onions, and neither of them is worth a risk.",
      "The company had a man on the pier that night who counted everything himself, and the count did not come out short, and that was the end of it.",
    ],
  },
  scrap: {
    win: {
      gate: [
        "The foreman signed for scrap and the truck went through the gate with copper wire under a tarpaulin, and the sergeant on the gate saluted it.",
        "The foreman wanted a third and got a quarter, and the reels of wire went out of the plant in the dark under a pile of broken pallets, one honest-looking load at a time.",
      ],
      salvage: [
        "A flag on the door and two boys in scout hats: nobody stops the salvage drive, and the truck took the wire out of the front gate to a cheer.",
        "The truck had the right flag and the right slogan, and the guard at the gate gave the boys in the back a nickel for the cause.",
      ],
      siding: [
        "The cars sat on the siding all night and the guards sat in the hut with the radio, and the wire that was on the cars at midnight was somewhere else by one.",
        "The radio was playing a ball game, and the guards were listening to it with their feet on the stove, and a whole car of copper was unloaded forty yards from them in the dark.",
      ],
    },
    mess: [
      "A foreman counted the reels and found the count was short, and he has begun to ask about the trucks.",
      "A clerk in the plant office saw the truck leave at an odd hour and mentioned it at lunch to a man who writes things down.",
    ],
    fail: [
      "The wire went out on Monday that week instead of Thursday, and the yard was swept bare of everything but dust.",
      "An army auditor was at the plant that week with a little notebook and no sense of humour at all.",
    ],
  },
  chop: {
    win: {
      order: [
        "The dealer needed one panel and that was all he would pay for, so you stole the exact car, and it was in pieces in the paint booth before breakfast.",
        "The order was for a left fender in a colour nobody likes, and the car that wore it was found by the end of the week, and the fender was in another state by the end of the day.",
      ],
      whole: [
        "A new plate, a new set of papers and a quiet drive across the river, and the car went on its way to a family in the next state who will never know its history.",
        "The forger did the papers in an afternoon and the car was washed, waxed and sold by Saturday to a man who said what a lovely colour it was.",
      ],
      night: [
        "Four men, six minutes, and the street woke up to a car on bricks and a pavement with nothing on it but a cigarette end.",
        "The wheels went first, then the seats, then everything with a number on it, and by the time the light came up the car was a shell and the street a very quiet place.",
      ],
    },
    mess: [
      "A man in a dressing gown watched from a window with a telephone in his hand.",
      "The car had a dealer's sticker in the back window, and the sticker has been noticed by a patrolman.",
    ],
    fail: [
      "The garage had been told to expect trouble, and trouble was waiting in the paint booth with the lights off.",
      "The car on the street had a very good alarm and a very light sleeper for an owner, and he came down in his slippers with a golf club and a great deal to say.",
    ],
  },
  pawn: {
    win: {
      sunday: [
        "The skylight came out on a Sunday morning when the street was empty and the church was full, and the safe was older than the man who owned it and a good deal less patient.",
        "The street was at Mass, and the pawnbroker was at Mass, and by the time the bells stopped the safe was open and the wedding rings were in a coat.",
      ],
      customer: [
        "The pawnbroker looked at the pledge ticket and then at the gun in the coat, and emptied the safe into a pillowcase without being asked twice, and apologised for the weight.",
        "A pledge ticket is a very small piece of paper, and the counter is a very long one, and the pawnbroker found that the counter was a good deal shorter than it looked.",
      ],
      clerk: [
        "The clerk had been paid in tickets for eleven years, and he left the back latch off and a story ready, and the story was a good one, and the pawnbroker believed every word.",
        "The back latch was off and the clerk was very sad about it, and his sadness went on for some time, and a good deal of it was genuine.",
      ],
    },
    mess: [
      "The pawnbroker had a button, and it rang in the next shop, whose owner has a loud voice.",
      "A woman who had come to redeem a ring saw the whole of it, and will not redeem it now.",
    ],
    fail: [
      "The safe was empty. The pawnbroker had been robbed twice in the spring and had begun to leave his money at the bank, like a Christian.",
      "The back latch was on and the shutters were on, and the pawnbroker was in the back with a shotgun and nothing to do all night.",
    ],
  },
  tally: {
    win: {
      chalk: [
        "The clerk counted forty crates short with a face like a saint, and a truck at the end of the pier took the difference, and he went home to a quiet weekend.",
        "Chalk on a crate says what the clerk wants it to say, and the clerk wanted forty less than the boat had put down, and he was a man of his word.",
      ],
      swap: [
        "The stencils were done in the night, and sixty crates marked for one port were on their way to another by dawn, and the paperwork agreed with them.",
        "Somebody had changed the labels in the dark, and the machine parts went to a warehouse in the other port and the whisky went where the machine parts were meant to go.",
      ],
      net: [
        "The crane man dropped the net exactly where he had been told, and it split over the quay, and everybody was very helpful, and a good many crates were carried off by helpful men.",
        "A net of crates burst on the quay like a wedding cake, and the quay was a free-for-all of men who happened to be passing, and the tally was never quite the same again.",
      ],
    },
    mess: [
      "A union man counted the empty slings that evening and found that one of them had been used twice.",
      "The ship's mate noticed that the tally and the hold did not agree, and he is a man who writes letters.",
    ],
    fail: [
      "The tally clerk had been replaced that morning by a man who counted everything, and then counted it again out of habit.",
      "The boat was in, and the boat was empty, or nearly: the cargo had been put off at the port before and the manifest had not yet been corrected.",
    ],
  },
  crowd: {
    win: {
      bump: [
        "A shoulder, an apology and a lighter wallet, and the man on the pavement went on watching the parade with a puzzled look, as if he had lost a thought.",
        "It takes quick hands and a quicker conscience, and by the end of the afternoon there were eleven wallets in the lining of a coat.",
      ],
      team: [
        "One to stall, one to lift and one to carry: three men who had never met in the crowd and who met again at the corner, and a very fat wallet went from hand to hand and was gone.",
        "The first man stopped short, the second man bumped him, and the third was at the corner with an empty pocket and a very full coat before the shouting started.",
      ],
      sleeve: [
        "A newspaper over the arm, the old way, and a few wallets from the very back of the crowd, and no one on earth the wiser.",
        "Nobody ever looks at a man reading his newspaper in a crowd, and nobody looked at the paper until it was a good deal heavier than when it came out.",
      ],
    },
    mess: [
      "A woman felt a hand in her bag and screamed, and for a moment the whole street turned to look at your face.",
      "A patrolman who has a bad sense of direction found, for once, the right way.",
    ],
    fail: [
      "The man whose pocket was tried had been a pickpocket himself in his time and knew exactly where to look.",
      "The crowd broke up early in the rain and left the street to the people who live on it, who all knew each other very well.",
    ],
  },
  boosters: {
    win: {
      liner: [
        "A dozen furs went out of the fitting room under a long overcoat with a razor-cut lining, and the girl who carried them smiled at the floorwalker on the way.",
        "The coat that went into the fitting room was a thin one and the coat that came out was a good deal fatter, and it was a very cold day, and nobody thought it strange.",
      ],
      faint: [
        "She went down at the perfume counter like a sack, and the whole floor came to help, and nobody counted the watches at the next counter.",
        "The woman who fainted did it well, with a little cry and a little sigh, and a crowd of salesgirls with smelling salts, and a very empty watch tray by the time she got up.",
      ],
      walker: [
        "The floorwalker walked his floor very slowly that afternoon, looking at the ceiling, and was paid a tenth for it in an envelope in the stairwell.",
        "The floorwalker was bored, and then he was paid, and then he was very interested in a window on the far side of the room.",
      ],
    },
    mess: [
      "A salesgirl who was not paid enough to be loyal and not paid little enough to be quiet said something to the manager.",
      "A coat was missed that evening, and then another, and the store detective has begun to have a theory.",
    ],
    fail: [
      "The store had a new detective that week, a former sailor, who knew a stolen coat when he saw one.",
      "The fitting rooms had been locked for the sale, and the girl with the razor was stuck in the corridor with a very obvious bulge.",
    ],
  },
};
