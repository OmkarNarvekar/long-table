// How the heists and thefts end, in their own words: for the way in that was taken, for the job that went off loud, and for the one that did not go off at all.
// (Each line stands by itself after the line that says who was along. No money in it: the figure is added after. In `mess` and `fail` there is no {where}.)
import type { Tale } from './jobs';

export const TALES_A: Record<string, Tale> = {
  // ---------------------------------------------------------------- heists
  payroll: {
    win: {
      sidewalk: [
        "The paymaster's car came down {street} right on the minute, and the guards never got a hand to their holsters.",
        "The guard with the satchel was the first to see the gun and the last to argue with it. The bags were in the back seat before the whistle at the gate had finished blowing.",
      ],
      office: [
        "The paymaster was counting when the door opened, so he finished counting for you, very carefully, with his lips moving.",
        "Somebody knew which door and which hour. The girl at the window was told to keep her hands where she could see them, which she did, and she told her sister afterwards it had been nearly polite.",
      ],
      box: [
        "Two cars closed on the paymaster's on {street}, and by the time the guards got their doors open it was over. One of them was still holding his sandwich.",
        "The second car swung across the front of the paymaster's and the third came in behind it, and the street went quiet, the way a street does when it has seen this before and knows to go indoors.",
      ],
    },
    mess: [
      "It went off, but a guard got a good look at somebody's face and a patrolman got a better look at the car. The patrolman has a brother-in-law on the force, naturally.",
      "The satchel came out and so did two shots. Nobody was hit. Everybody on {street} heard, and by supper the butcher had it that nine men were dead.",
    ],
    fail: [
      "The paymaster never came down the street that Friday, or any Friday anybody could account for. You stood in the cold till your feet went, and the boy with the car asked if he could go home.",
      "The guards had been told. They were standing in all the wrong places, which turned out to be the right ones, and it was over in a minute. Nobody even shouted.",
    ],
  },
  bank: {
    win: {
      noon: [
        "Ninety seconds by the clock over the door, and nobody got brave. The tellers lay down on the marble the way they were told, one of them apologising to the floor, and a boy outside kept the engine running.",
        "The manager's hands shook so badly on the vault handle that you took the key and did it yourself. After that there was only the walk to the car, which is the part nobody practises.",
      ],
      wall: [
        "Three nights the rented shop next door sat dark and smelling of damp plaster. By Monday morning the vault floor was a hole and the safe had been opened like a tin of sardines.",
        "The wall gave way on the third night with a noise like a man clearing his throat, and the deposit boxes stood open before the watchman's clock came round again.",
      ],
      manager: [
        "The manager opened the vault at seven, with his wife at home in a chair and a man he did not know telling her about the weather. He was a good manager. He did exactly what he was asked.",
        "The manager had been told what would happen to his family and what would not. He opened the vault with his hat on and went on standing there for some minutes after, asking nobody if he could sit down.",
      ],
    },
    mess: [
      "It was done, but a teller pressed something under her counter, and a bell nobody expected rang the length of {street}.",
      "The money was in the bags and the bags were in the car, and then a cashier decided to be a hero. He is very brave. He is also in the hospital, on a ward with a nun.",
    ],
    fail: [
      "A teller who should have been home with a cold was at her window. She saw a face she was not meant to see and kept screaming until the police came, and then a while after.",
      "The alarm had been cut. A second alarm had been put in on the Friday, and nobody thought to ask whether there was one. Madonn', the sound it made.",
    ],
  },
  armored: {
    win: {
      depot: [
        "The guard on the gate was sick that morning, or said he was, and the gate sat on the latch. The depot was a very quiet place for eleven minutes.",
        "The guard with the debts left the side door on the latch, as he was paid to. He was a long way off when the shouting started, studying the sky like it owed him money.",
      ],
      road: [
        "The dump truck went across the road at the bend and the armoured car's brakes screamed. The rest was shotguns and noise, and for hours after you could still hear your own ears.",
        "The truck was across the road when the armoured car came round the bend, and the driver did what drivers do. A minute of shouting, then a great deal of metal being cut.",
      ],
    },
    mess: [
      "The armoured car's guard got off two rounds and they went into a shop front on {street}. The shop sold hats. The owner wants to talk about the hats.",
      "It was done, but the truck was left behind with the keys in it and somebody's name in the logbook. Whose handwriting, God help us.",
    ],
    fail: [
      "The depot had a new man on the gate that week, a very young one with a very old rifle. He didn't know the rules, and that is the worst thing in a guard.",
      "The armoured car came round the bend a quarter of an hour early, with a second car behind it that nobody had mentioned. Somebody should have been asked about that second car.",
    ],
  },
  jeweller: {
    win: {
      smash: [
        "The window went in with the first blow and the tray was in a bag with the second. A woman across the street started screaming before you reached the corner.",
        "Eleven seconds by the jeweller's own clock, and then the street was full of shouting and the car was round the corner with the door still swinging.",
      ],
      closing: [
        "The blinds were down and the jeweller was calm, the calm of a man who has rehearsed this for twenty years in his sleep, and the good stones came out of the tray without a word.",
        "He was locking up when the door opened. He turned the key back the other way, slowly, so nobody would get upset, and asked if anyone wanted the light on.",
      ],
      appraisal: [
        "The suit was a good one and the story about the wedding was better. The jeweller laid the tray on the counter himself and was still being helpful when the stones were already in a pocket.",
        "The tray came out one stone at a time, each with a little speech, and by the end of the speeches the best of them had been swapped for glass.",
      ],
    },
    mess: [
      "The jeweller had a button under the counter, and by the time anybody noticed he'd pressed it the street was full of men in uniform eating the free cigars.",
      "A stone fell out of a bag onto the pavement, and the street will be talking for years about the man who stooped for it.",
    ],
    fail: [
      "The jeweller had a brother in the back with a revolver he had never fired and was very glad of the chance.",
      "The tray was glass. The good stones were in the safe in the cellar, behind a door that was on no plan you were given, and the man who sold you the plan has a cousin in Newark.",
    ],
  },
  loft: {
    win: {
      roof: [
        "The rope held, the skylight gave, and an hour later forty pelts were going down the fire escape in the dark, and nothing was left in the loft but the cold.",
        "A cold night for the roof and a warm one for the furs. The street below was silent while the minks came down the rope one by one, like the most expensive laundry in the city.",
      ],
      watchman: [
        "The watchman took his envelope and his nap, and in the morning he woke up and found somebody had been very quiet in the loft.",
        "The watchman had a thermos and a good chair, and once the street was empty he started to snore, as he'd been paid to, and rather well.",
      ],
      alarm: [
        "The alarm wire was cut at the box on the stair, and the loft was a room full of minks and no noise. The men worked in their gloves like clerks at a bank.",
        "Somebody knew the box and somebody knew the wire, and the bell on the fourth floor sat silent for forty minutes, which was thirty-nine more than anyone needed.",
      ],
    },
    mess: [
      "The truck at the kerb was seen by a boy with a paper route, and he has a very good memory for a boy, and a mother who talks.",
      "A pelt fell off the load on the stair. The police found it by the second morning and wanted to know whose it was. Nobody was in a hurry to say.",
    ],
    fail: [
      "A tenant on the third floor who had never once worked late was working late. He heard the whole thing, and he was a man who loved a telephone.",
      "The loft was empty, or near it. The winter stock went to the cold store on Monday, and the one man who knew that was in the hospital having his gall bladder out.",
    ],
  },
  airfield: {
    win: {
      clerk: [
        "The cargo clerk owed money to a man who is not patient. He left the vault key on its hook and went to the canteen to be seen, and was seen, and ordered pie.",
        "The clerk copied the key in his lunch hour. The vault opened like it had been waiting for you, and the clerk was still in the canteen telling a long story about his sister.",
      ],
      uniforms: [
        "Nobody stops a man with a clipboard. The coveralls were the right blue, the forklift had the right number, and the night manager waved on the way out.",
        "A forklift, a clipboard and a confident walk. The manifest said what it needed to say, and the guard at the gate signed for the night's work without reading it.",
      ],
    },
    mess: [
      "A watchman looked at the clipboard twice, and he will remember the boots were wrong. He mentioned the boots to three people already.",
      "The flight came in early, and for ten minutes the whole apron was lit up like a stage and you were the only act.",
    ],
    fail: [
      "The night supervisor had been told the vault was due an inspection. He stood at the door with his arms folded like he'd been waiting all his life for you.",
      "The freight that was meant to be in the vault had gone out on the earlier flight, and what remained was a great many boxes of ball bearings. Try selling a ball bearing.",
    ],
  },
  bonds: {
    win: {
      snatch: [
        "The shove, the apology and the car at the kerb took four seconds. The messenger was still saying 'Excuse me' when the satchel went round the corner.",
        "He was a careful man with a careful walk, and he never saw it coming. For a full minute after the satchel was gone he kept walking with an empty hand.",
      ],
      clerk: [
        "The clerk told you which bag and which day, and he was at his desk when the messenger came back with nothing in his hand, looking as shocked as anybody.",
        "The clerk who plays the horses had sold the day and the hour, and the messenger walked straight into it, same as he had every day for years.",
      ],
      pledge: [
        "A bank in another city lent against the paper at full value, and by the time anybody checked the numbers the money was in three accounts under three names.",
        "The pledge was taken in a grey office in another state by a man who'd never heard of the family. That is why it worked, and why it is a federal matter now.",
      ],
    },
    mess: [
      "The messenger got a look at the car, and a policeman got a look at the messenger. Neither of them likes you.",
      "A broker's boy chased the car for two blocks, shouting, and was the only one on the street who kept his head.",
    ],
    fail: [
      "The messenger changed his hour, as he does once a year, and you stood on the wrong corner at the right time, with a newspaper, looking like a man who stands on corners.",
      "The satchel was full of old newspapers. Somebody at the brokerage had a low opinion of the neighbourhood and a high one of his own cleverness, and today he was right about both.",
    ],
  },
  rail: {
    win: {
      signal: [
        "The red glass went up at the signal and the night train stopped dead. For four minutes a sledge hammer worked on the door of the mail car, and then it was quiet.",
        "The engineer saw the lantern, and the lantern was red, and he did what a good engineer does. The mail car was open before he got down from the cab.",
      ],
      clerk: [
        "The clerk left the car unlocked and went to stretch his legs along the cinders. The guards found him in the morning with a very sore head and a very good story.",
        "The key turned for a man who had never been given it, and a clerk with a good memory for faces went on looking out of the window at the dark.",
      ],
      siding: [
        "Two men, a switch engine and a quiet hour. The mail car left the train at the siding soft as a coat off a hook, and was a long way down the line before anybody counted the cars.",
        "The coupling came apart without a sound, and the car rolled off the main line into the dark. The rest of the train went on to Albany none the wiser, and the dining car served pie.",
      ],
    },
    mess: [
      "The engineer heard a sledge on the iron and blew his whistle, and for ten minutes the whole line knew.",
      "A brakeman with a lantern saw the last of it from the top of the next car, and hasn't stopped telling people, with gestures.",
    ],
    fail: [
      "The train didn't stop at the signal that night. It went through at forty miles an hour with the whistle going and left you standing in its wind, holding a lantern.",
      "The mail car held four clerks, where you were told two, and the four had a way of looking at a man that said they'd been here before.",
    ],
  },
  track: {
    win: {
      after: [
        "You were the armoured guards. The cash room opened for you with a smile, and a good part of the afternoon's money left by the stable door in the guards' own bags.",
        "The last race was run, the crowd went home, and the cash room opened for two men in the right uniforms. It closed behind them, quietly, a good deal lighter.",
      ],
      teller: [
        "The teller who'd lost his pay at the windows went home sick at four and left the bolt back as a favour. The cash room was a quiet place for a quarter of an hour.",
        "He had been losing for a year. He went home early with a cough, and the cash room door was the only thing in the building that wasn't locked.",
      ],
      road: [
        "The deposit left in an ordinary car down the service road behind the stables. Nobody had ever hit it before, so nobody was looking.",
        "The ordinary car with the ordinary driver came down the service road at the ordinary hour, and an ordinary car of a different kind was across it, and that was that.",
      ],
    },
    mess: [
      "A stable boy saw a car where no car should be, and what he told the stewards about it was not complimentary.",
      "A bag split on the cinders, and a good deal of the money went the way of the horses.",
    ],
    fail: [
      "The track changed how it carried the cash that month. The cash room held ledgers and one very surprised clerk, who offered you a cigar.",
      "The last race was run an hour early, the crowd went home in the rain, and every guard they had was in that room.",
    ],
  },
  gallery: {
    win: {
      cleaners: [
        "Three women, a bucket and a long mirror. Nobody counts the mops, and a small painting left the house on a Sunday in the bottom of a laundry basket, under a clean sheet.",
        "The cleaning women were thorough, as they always are, and when the owner came home the hall was shining and the nail on the wall was bare.",
      ],
      copy: [
        "Three weeks, and a very patient man with a very fine brush. The owner looks at the painting on his wall every morning and hasn't noticed a thing.",
        "The forger's copy went up in the night and the original came down, and the two of them passed on the stair like strangers on a train.",
      ],
      party: [
        "A good suit and a better story, and the painting left the party an hour after the guests did, in a different coat, in somebody else's car.",
        "The owner was a wonderful host and showed the whole room the painting himself. The whole room admired it, and one of them went back for it at three in the morning.",
      ],
    },
    mess: [
      "A dealer who'd been turned down three times heard about it by Tuesday, and he is a man who guesses.",
      "The frame got left behind, and the frame has a number on it.",
    ],
    fail: [
      "The owner had the painting taken down that week to be cleaned, and the wall where it hung was a pale rectangle with a nail in it.",
      "The painting over the stairs was a copy already. The real one was in a bank, and a man who knew had looked at you very carefully on the way in.",
    ],
  },
  gems: {
    win: {
      bump: [
        "He fell, you apologised, and the cases changed hands on the kerb in the time it takes to say so. The courier walked the last block to the vault with a case full of glass and a happy face.",
        "A perfect bump, with an old man's cough and an old man's apology. Nobody on the street thought it worth a second look, which is the whole art.",
      ],
      cab: [
        "The cab was at the kerb at the right moment, and the ride was eleven blocks long and went twelve. The courier was set down very politely a long way from anywhere, with an empty chain on his wrist.",
        "He thought the cab was his own, and the driver was so courteous about the fare that the courier never thought to ask where the meter had got to.",
      ],
      cutter: [
        "The cutter's clerk sent the case by a different route and a different man. The man did what he was paid for, and the case was in a stranger's car before the cutter noticed the time.",
        "The clerk with the debts changed the day and the street and said nothing. The stones left the cutters' row in a boy's pocket and not in a steel case.",
      ],
    },
    mess: [
      "The courier shouted, and a policeman shouted louder, and for a minute on {street} all the traffic stopped to watch.",
      "A woman at a window three floors up saw it and told the police exactly what she saw: a tall man and a short one and a very good coat.",
    ],
    fail: [
      "The courier took the other street, as he does once a year, and the corner where you waited stayed dead quiet.",
      "The chain on the case was a better one than it looked, and the courier wouldn't let go of it, not even for a gun.",
    ],
  },

  // ---------------------------------------------------------------- thefts
  truck: {
    win: {
      light: [
        "The truck stopped at the red light the way trucks do. The driver looked down the barrel of a gun in his window and decided not to be a hero, which was sensible.",
        "The old way is still the best way: a light, a gun, a quiet voice, and a driver walking back down the road in his shirt-sleeves, looking for a telephone.",
      ],
      driver: [
        "The driver left the keys in it and reported the truck stolen an hour late. He was a long way from it when it was found empty, with a very honest face.",
        "The driver had a fifth coming to him and an alibi he'd been practising for a week. The truck was empty before he got to the end of telling it.",
      ],
      badge: [
        "The red light on the dashboard did it. The driver pulled over for a man in a borrowed uniform and said 'Yes, officer' three times, and by the time he stopped saying it the load was gone.",
        "Nobody argues with a badge. He climbed down, handed over the papers, and stood on the shoulder an hour waiting for a policeman to come back.",
      ],
    },
    mess: [
      "The driver got the number of the plates, and the plates were not as false as they might have been.",
      "The load was heavier than it looked, and the truck left a line of broken crates down {street} that the police followed to the end of the block.",
    ],
    fail: [
      "The truck wasn't on the road that Tuesday, or any Tuesday that week. The load had been moved and nobody mentioned it.",
      "The driver was a man with a family and a short temper, and he had a pistol under the seat and knew how to use it.",
    ],
  },
  cars: {
    win: {
      street: [
        "A slim jim, a steady hand and a quiet engine. The Cadillac was off {street} in forty seconds, and the owner will be told in the morning, over eggs.",
        "The third car of the night and the easiest. The owner was at dinner, the street was dark, and the engine turned over like it had been waiting.",
      ],
      lot: [
        "Six cars went up the ramp of the carrier in the dark, and the night man at the dealer's lot had a fine view of the sky.",
        "The man who knew the lot knew the gaps in its lights, and six cars went out of the gate one after another with their headlamps off, like a funeral.",
      ],
    },
    mess: [
      "A patrol car came round the corner just as the last of them pulled out, and nobody will forget that chase, least of all the man with the fruit cart.",
      "One of the cars wouldn't start, and the man who was meant to be driving it stood in the street a long minute with a face like a dropped pie.",
    ],
    fail: [
      "The Cadillac had an alarm nobody mentioned, and it was the loudest thing in the district. Dogs three streets over joined in.",
      "The lot was empty. The dealer moved the stock that afternoon for no reason anyone could find, and the night man was waiting by the gate with a flashlight and a long face.",
    ],
  },
  warehouse: {
    win: {
      night: [
        "In, load, out, and the beat patrolman came round the corner as the tail-lights were going the other way.",
        "The padlock came off with a crowbar and a sound like a cough, and the truck was loaded and gone before the church clock struck the hour.",
      ],
      key: [
        "The foreman's key turned in the lock like it was made for it, which it was. The foreman was at home in bed, sleeping the sleep of the thoroughly paid.",
        "The copy of the key worked on the first turn, and the warehouse was quiet for an hour, with the foreman's cousin holding the door and complaining about his feet.",
      ],
    },
    mess: [
      "The truck was overloaded and left tracks, and the tracks went a very long way.",
      "A dog in the next yard barked the whole time, and his owner has a telephone and nothing else to do.",
    ],
    fail: [
      "The shipment hadn't come in from the railhead. The warehouse was full of crates of nothing much, and a good deal of it was carried to the truck before anybody found out.",
      "The foreman changed the lock that morning without a word to anybody, because of a dream his wife had.",
    ],
  },
  stamps: {
    win: {
      board: [
        "Through the coal chute by torchlight, and out with eleven sheets of A stickers under a coat. The ration board will find the cabinet empty in the morning.",
        "The cabinet had a two-dollar lock and a clerk who'd gone home at five, and the sheets of stamps came out in a pile as thick as a Bible.",
      ],
      printer: [
        "The printer handed over the unnumbered sheets in a parcel marked 'spoiled', and nobody on earth has ever looked in a parcel marked that.",
        "Unnumbered sheets are worth twice what numbered ones are. The printer was only too glad to help, and studied the ceiling while the parcel was carried out.",
      ],
    },
    mess: [
      "An inspector counted the sheets twice that week and the count came up short, and he is a man who counts a third time.",
      "A woman at the ration board saw a man leaving in a coat too heavy for the weather.",
    ],
    fail: [
      "The cabinet held the usual: forms, a pot of paste and a calendar from a funeral parlour. The stamps had gone to the bank on Friday.",
      "A warden on his rounds saw the light in the window, and he was a man who took the war very seriously, with a whistle.",
    ],
  },
  pilfer: {
    win: {
      checker: [
        "The checker's sheet said eleven hundred cases, the dock said eleven hundred, and the truck at the end of the pier had a hundred and forty more than either.",
        "Fifty dollars bought a pencil that couldn't count. The ship sailed on to her next port a little lighter and none the wiser.",
      ],
      sling: [
        "The sling dropped at the wrong moment for the cargo and the right one for you, and the insurance men wrote 'breakage' against a hundred crates that weren't broken.",
        "It looked like an accident. The crates burst on the quay, everybody ran to help, and an hour later the quay was swept clean of a good deal that had never been on it.",
      ],
    },
    mess: [
      "A dockside man saw the crates go into the wrong truck, and he has an opinion about everything.",
      "The foreman counted twice and was angry twice, and will be angry a third time on Friday.",
    ],
    fail: [
      "The ship carried machine parts and a very large number of onions, and neither is worth the risk.",
      "The company had a man on the pier that night who counted everything himself. The count came out right, and that was the end of it.",
    ],
  },
  scrap: {
    win: {
      gate: [
        "The foreman signed for scrap and the truck went through the gate with copper wire under a tarpaulin. The sergeant on the gate saluted it.",
        "The foreman wanted a third and got a quarter. The reels of wire left the plant in the dark under a pile of broken pallets, one honest-looking load at a time.",
      ],
      salvage: [
        "A flag on the door and two boys in scout hats. Nobody stops the salvage drive, and the truck took the wire out the front gate to a cheer.",
        "The truck had the right flag and the right slogan, and the guard at the gate gave the boys in the back a nickel for the cause.",
      ],
      siding: [
        "The cars sat on the siding all night and the guards sat in the hut with the radio, and the wire that was on the cars at midnight was somewhere else by one.",
        "The radio had a ball game on, and the guards listened with their feet on the stove while a whole car of copper was unloaded forty yards away in the dark.",
      ],
    },
    mess: [
      "A foreman counted the reels, found the count short, and has started asking about the trucks.",
      "A clerk in the plant office saw the truck leave at an odd hour and mentioned it at lunch to a man who writes things down.",
    ],
    fail: [
      "The wire went out on Monday that week instead of Thursday, and the yard was swept bare of everything but dust.",
      "An army auditor was at the plant that week with a little notebook and no sense of humour whatever.",
    ],
  },
  chop: {
    win: {
      order: [
        "The dealer needed one panel and would pay for nothing else, so you stole the exact car, and it was in pieces in the paint booth before breakfast.",
        "The order was for a left fender in a colour nobody likes. The car that wore it was found by the end of the week, and the fender was in another state by the end of the day.",
      ],
      whole: [
        "A new plate, new papers and a quiet drive across the river, and the car went to a family in the next state who'll never know its history.",
        "The forger did the papers in an afternoon, and the car was washed, waxed and sold by Saturday to a man who said what a lovely colour it was.",
      ],
      night: [
        "Four men, six minutes, and the street woke up to a car on bricks and a pavement with nothing on it but a cigarette end.",
        "The wheels went first, then the seats, then everything with a number on it. By the time the light came up the car was a shell and the street was very quiet.",
      ],
    },
    mess: [
      "A man in a dressing gown watched from a window with the telephone in his hand.",
      "The car had a dealer's sticker in the back window, and a patrolman has noticed the sticker.",
    ],
    fail: [
      "The garage had been told to expect trouble, and trouble was waiting in the paint booth with the lights off.",
      "The car on the street had a good alarm and a light sleeper for an owner. He came down in his slippers with a golf club and a great deal to say.",
    ],
  },
  pawn: {
    win: {
      sunday: [
        "The skylight came out on a Sunday morning when the street was empty and the church was full. The safe was older than the man who owned it and a good deal less patient.",
        "The street was at Mass, and the pawnbroker was at Mass, and by the time the bells stopped the safe was open and the wedding rings were in a coat.",
      ],
      customer: [
        "The pawnbroker looked at the pledge ticket and then at the gun in the coat, and emptied the safe into a pillowcase without being asked twice. He apologised for the weight.",
        "A pledge ticket is a small piece of paper and the counter is a long one, and the pawnbroker found the counter was a good deal shorter than it looked.",
      ],
      clerk: [
        "The clerk had been paid in pawn tickets for eleven years. He left the back latch off and a story ready, and the pawnbroker believed every word.",
        "The back latch was off and the clerk was very sad about it. His sadness went on some time, and a good part of it was genuine.",
      ],
    },
    mess: [
      "The pawnbroker had a button, and it rang in the next shop, whose owner has a loud voice.",
      "A woman who'd come to redeem a ring saw all of it, and won't be redeeming it now.",
    ],
    fail: [
      "The safe was empty. The pawnbroker had been robbed twice in the spring and had started leaving his money at the bank, like a Christian.",
      "The back latch was on and the shutters were on, and the pawnbroker sat in the back with a shotgun and nothing to do all night.",
    ],
  },
  tally: {
    win: {
      chalk: [
        "The clerk counted forty crates short with a face like a saint, a truck at the end of the pier took the difference, and he went home to a quiet weekend.",
        "Chalk on a crate says what the clerk wants it to say. The clerk wanted forty fewer than the boat had put down, and he was a man of his word.",
      ],
      swap: [
        "The stencils were done in the night, and sixty crates marked for one port were on their way to another by dawn, and the paperwork agreed with them.",
        "Somebody changed the labels in the dark. The machine parts went to a warehouse in the other port, and the whisky went where the machine parts were meant to go.",
      ],
      net: [
        "The crane man dropped the net exactly where he'd been told, and it split over the quay. Everybody was very helpful, and a good many crates were carried off by helpful men.",
        "A net of crates burst on the quay like a wedding cake. The quay became a free-for-all of men who happened to be passing, and the tally was never quite the same.",
      ],
    },
    mess: [
      "A union man counted the empty slings that evening and found one of them had been used twice.",
      "The ship's mate noticed that the tally and the hold didn't agree, and he is a man who writes letters.",
    ],
    fail: [
      "The tally clerk was replaced that morning by a man who counted everything and then counted it again out of habit.",
      "The boat was in, and the boat was empty, or near enough. The cargo had been put off at the port before and nobody had corrected the manifest.",
    ],
  },
  crowd: {
    win: {
      bump: [
        "A shoulder, an apology and a lighter wallet. The man on the pavement kept looking over the heads of the crowd with a puzzled face, like he'd lost a thought.",
        "It takes quick hands and a quicker conscience, and by the end of the afternoon there were eleven wallets in the lining of a coat.",
      ],
      team: [
        "One to stall, one to lift, one to carry. Three men who never met in the crowd met again at the corner, and a very fat wallet went from hand to hand and was gone.",
        "The first man stopped short, the second bumped him, and the third was at the corner with an empty pocket and a full coat before the shouting started.",
      ],
      sleeve: [
        "A newspaper over the arm, the old way, and a few wallets from the very back of the crowd, and nobody on earth the wiser.",
        "Nobody ever looks at a man reading his newspaper in a crowd. Nobody looked at the paper either, until it was a good deal heavier than when it came out.",
      ],
    },
    mess: [
      "A woman felt a hand in her bag and screamed, and for a moment the whole street turned to look at your face.",
      "A patrolman with a bad sense of direction found, for once, the right way.",
    ],
    fail: [
      "The man whose pocket you tried had been a pickpocket himself in his day and knew exactly where to look.",
      "The crowd broke up early in the rain and left the street to the people who live on it, who all know each other very well.",
    ],
  },
  boosters: {
    win: {
      liner: [
        "A dozen furs went out of the fitting room under a long overcoat with a razor-cut lining, and the girl who carried them smiled at the floorwalker on the way.",
        "The coat that went into the fitting room was a thin one and the coat that came out was a good deal fatter. It was a cold day, and nobody thought it strange.",
      ],
      faint: [
        "She went down at the perfume counter like a sack, and the whole floor came running, and nobody counted the watches at the next counter.",
        "The woman who fainted did it well, with a little cry and a little sigh, and a crowd of salesgirls with smelling salts. The watch tray was empty by the time she got up.",
      ],
      walker: [
        "The floorwalker walked his floor very slowly that afternoon, looking at the ceiling, and was paid a tenth for it in an envelope in the stairwell.",
        "The floorwalker was bored, and then he was paid, and then he got very interested in a window on the far side of the room.",
      ],
    },
    mess: [
      "A salesgirl who wasn't paid enough to be loyal and wasn't paid little enough to be quiet said something to the manager.",
      "A coat was missed that evening, then another, and the store detective has started to have a theory.",
    ],
    fail: [
      "The store had a new detective that week, an ex-sailor, who knew a stolen coat when he saw one.",
      "The fitting rooms were locked for the sale, and the girl with the razor was stuck in the corridor with a very obvious bulge.",
    ],
  },
};
