// How the smuggling, the politics and the family business end, in their own words.
import type { Tale } from './jobs';

export const TALES_D: Record<string, Tale> = {
  // ---------------------------------------------------------------- smuggling
  rumrun: {
    win: {
      boat: [
        "Out past the limit in a fast boat with no lights and twin engines, and the Coast Guard somewhere out there in the dark, and a thousand cases came ashore in the small hours under a very good sky.",
        "The schooner was where she had said she would be, riding at anchor like a public house, and the cases came down her side in the dark, and the boat ran home low in the water with the Coast Guard's searchlight sweeping the wrong horizon.",
      ],
      customs: [
        "Eighty dollars to the man at the pier and the cases were machine parts for as long as it took to say so, and the whisky went through the gate on a truck marked agricultural implements.",
        "The customs man looked at the manifest and then at the sky and then at his shoes, and the cases went down the gangway one at a time marked as something else.",
      ],
    },
    mess: [
      "The Coast Guard cutter put its searchlight across the bay for a quarter of an hour, and the boat ran home with her engines howling.",
      "A case fell off the pier with a sound that was not at all the sound of a case of machine parts.",
    ],
    fail: [
      "The schooner was not there. The sea was empty from the lighthouse to the horizon, and the boat ran about all night in the fog looking for a thousand cases of Scotch and the people who had them.",
      "The Coast Guard cutter was waiting at the limit with all her lights out, and a very polite young officer with a megaphone.",
    ],
  },
  still: {
    win: {
      cellar: [
        "The copper still went in at the widow's, in the cellar, and the whole block smelled of mash and said nothing, and by the end of the week there was a barrel of white spirit under the coal.",
        "The cellar ran day and night for a month with a boy at the coal hole watching the street, and what came out of it was not good, but it was strong.",
      ],
      farm: [
        "Bigger and quieter and a long drive: the farm upstate made the whisky in a barn, and nobody within three miles asked why the chimney smoked at night.",
        "The farmer wanted rent and a little over, and the barn was full of copper by the weekend, and the milk truck went home every morning with something else under the churns.",
      ],
    },
    mess: [
      "The smell reached the end of the street, and a woman at a window said the word Prohibition very loudly to a man delivering ice.",
      "A neighbour's boy came down the cellar stairs for a ball and went back up again very fast, with a great deal to tell.",
    ],
    fail: [
      "The still blew on the second night, a clap like a gun and a fountain of mash through the ceiling, and the widow stood in her parlour with a very white face.",
      "A Prohibition agent came to the door of the farm to ask the way to somewhere else, and stood for some time sniffing the air.",
    ],
  },
  cigs: {
    win: {
      truck: [
        "Twelve hours up the highway with the cartons stacked to the roof and every state trooper on the way looking at a different truck, and the load came in at dawn as tired as its driver.",
        "A rented truck, a good map and a very early start: the load was across three state lines by noon and sold to four stores before dark.",
      ],
      boxcar: [
        "Sixty dollars to the brakeman and the railroad did the driving, and the cartons rode all the way north in the dark in a car marked for something else.",
        "The boxcar was sealed in Carolina and opened in the yard across the river, and the seal was a very good one and was somebody's work.",
      ],
    },
    mess: [
      "A trooper stopped the truck at the border to ask about a taillight and looked at the tailgate for a very long time.",
      "A tobacco tax man in a grey hat was seen at the yard on two successive mornings.",
    ],
    fail: [
      "The truck was stopped at the second state line by a patrolman who liked to look at things, and what he saw was not Christmas trees.",
      "The brakeman took the sixty dollars and then sent word to the railroad, and the boxcar was opened by a man with a ledger.",
    ],
  },
  guns: {
    win: {
      floor: [
        "A long drive in a heavy car with a false floor and a quiet border at the end of it, and a man in a hat who counted the cases without a word.",
        "The car sat very low on its springs all the way south, and every policeman on the road looked at it with the same thought, and kept it to himself.",
      ],
      boat: [
        "Out by boat to the islands in the dark, with more money to be made and more ocean in the way, and a man with a lantern on a beach who said the right word.",
        "The trunk went over the side into a dinghy off the island at three in the morning, and the men on the shore paid in gold.",
      ],
    },
    mess: [
      "A customs man in the next lane looked into the back of the car and then very carefully away.",
      "A crate split on the quay, and the barrel of a rifle caught the lamp.",
    ],
    fail: [
      "The buyer on the other side did not show, and the boat rocked all night in the dark off a beach where nobody lit a lamp.",
      "A federal man was in the garage that morning with a very long list and a very short temper.",
    ],
  },
  package: {
    win: {
      ship: ["A bar near the piers, a handshake and a coat on a hook: the seaman left in the morning without it, and the coat went home with you, a good deal heavier than it had come."],
      carriage: ["Nobody searches a baby. The woman pushed the carriage down the gangway and through the gate and up the avenue, singing, and the package was home before the baby woke."],
      panels: ["The cars came in from overseas on the ship and were driven off the pier and taken apart in a garage with the radio on, and the door panels came away one at a time like the pages of a very expensive book."],
    },
    mess: [
      "A customs dog sat down in front of the carriage and would not move, and was led away.",
      "A seaman talked to a girl in a bar about the weight of his coat.",
    ],
    fail: [
      "The seaman did not come ashore. He was taken from the ship in the harbour by two men in grey and was not seen again.",
      "A matron at the gate had a very strong feeling about a baby that did not cry, and lifted the blanket.",
    ],
  },
  hearse: {
    win: {
      funeral: ["Mourners, a band and a coffin carried by six men who knew what was in it: a hundred cases of rye went down the avenue behind a priest, and the whole street took its hat off."],
      dawn: ["A hearse on the dawn ferry: nobody stops a hearse, and the man at the ferry gate took off his hat, and the cases rode over the river under flowers."],
      gate: ["The cemetery gatekeeper had a friend, and the friend had a shed behind the chapel, and the cases waited there among the spades until a man who was paid not to look came to take them away."],
    },
    mess: [
      "A wreath slid off the roof of the hearse on a corner and a case of rye was seen underneath.",
      "A mourner cried out at a very odd moment, and the priest looked up with a very sharp eye.",
    ],
    fail: [
      "The hearse was stopped at the bridge by a young patrolman who had lost his grandfather that spring and wished to pay his respects, and asked to see the coffin.",
      "The undertaker across the road had told the agents, and the agents were at the cemetery at the same time as the hearse, with spades.",
    ],
  },
  ferry: {
    win: {
      flatboat: ["Nine minutes over and nine minutes back with a muffled engine, and the river police had their coffee at midnight, and the whole thing was done by the time the cups were empty."],
      tug: ["A deckhand on a tug took the crate across the river like a sack of potatoes, and the tug was in no hurry, and nobody looked at it."],
      barge: ["Under the coal a layer of straw, under the straw the goods: the barge went down the river with the tide and the goods went ashore at the other end, a month's work in an hour."],
    },
    mess: [
      "A searchlight touched the water thirty yards away, and the whole boat held its breath.",
      "A dog on the far bank barked at the sound of the engine for half an hour.",
    ],
    fail: [
      "The man on the other bank never waved his lamp, and the boat sat in the middle of the river with her engine off until the tide took her a quarter of a mile down.",
      "The river police were not at their coffee that night. They were on the water with a very bright light, looking for a flat boat.",
    ],
  },
  reefer: {
    win: {
      wall: ["The inspectors do not like the cold, and that was the whole plan: the false wall stood behind the crates of peaches, and the inspector looked at the front and was glad to get out."],
      swap: ["The driver slept at the truck stop and the trailers changed in the dark, and he woke to a very quiet morning and the same number on the door."],
      produce: ["It rode under the peaches all the way, in a regular shipment with a regular bill of lading, and the foreman at the terminal who had been paid looked at the sky."],
    },
    mess: [
      "An inspector put his hand on the wall of the trailer and said that it was colder than it should be.",
      "The driver stopped at the wrong place for coffee and talked for too long about his cargo.",
    ],
    fail: [
      "The temperature gauge broke, the compressor stopped, and a hundred cases of peaches began to sweat on a hot road, and so did the driver.",
      "The truck was opened at the weigh station for no reason that anyone could give, and the false wall had a very familiar knock.",
    ],
  },

  // ---------------------------------------------------------------- politics
  ballots: {
    win: {
      graveyard: [
        "Names off the headstones and addresses off the rubble: the dead voted early and often, and the ward boss's man won by a margin that would have been remarkable in a living district.",
        "The dead of the district turned out in great numbers on Tuesday in a long queue from the cemetery gate, and not one of them argued with the clerk.",
      ],
      watchers: [
        "The poll watchers went home early after a quiet word, and the boxes were left to the people who knew what to do with them, and the count came in the way that had been agreed.",
        "A man with a cigar and a polite manner stood at every table, and the watchers decided that they had somewhere else to be, and nobody saw anything.",
      ],
    },
    mess: [
      "A man was turned away from the poll for having voted twice already, and shouted the name of the man who had voted for him.",
      "A reporter counted the names on the register and the dead among them, and counted them twice.",
    ],
    fail: [
      "The watchers stayed, every one of them, with notebooks and a lawyer, and nothing could be done that was not observed.",
      "A judge had sent a man to every polling place that morning, and the man was very good at his job.",
    ],
  },
  inspector: {
    win: {
      envelope: [
        "Three hundred dollars folded into a newspaper every month, and from that day on the inspector found nothing, and the doors on {street} were open when they were meant to be.",
        "The inspector took the paper without looking at it and put it under his arm, and his pencil went on writing no violations in a very neat hand for the whole of the year.",
      ],
      dirt: [
        "Every man has a Saturday, and the inspector's was a very quiet one, and when he was told about it he found that the violations were very much smaller than he had thought.",
        "A photograph in an envelope and a word in a corridor, and the inspector went red, then white, then very helpful, in that order.",
      ],
    },
    mess: [
      "The inspector thanked you in a loud voice in front of a clerk, and the clerk wrote it down.",
      "The newspaper he was given had a headline about corruption on the front page.",
    ],
    fail: [
      "The inspector took the newspaper and gave it to his superior, and the superior opened it.",
      "The inspector's Saturday was a perfectly respectable one, with a church and a wife and a very nice dog.",
    ],
  },
  snow: {
    win: {
      hours: ["The inspector counted the hours from the depot and not from the street, and the ploughs were billed for twice what they had worked, and the city paid without a murmur."],
      other: ["A potato in the exhaust and a rumour of a strike, and the other contractors' ploughs stayed in the yard, and nobody was hurt, and the streets stayed white until your trucks came."],
      forecast: ["A man at the weather bureau saw it coming two days ahead, and there was a truck on every corner when the first flake fell, and the contracts were signed before the sky was white."],
    },
    mess: [
      "A councilman asked why the same ploughs had been out on three nights when the snow had fallen on two.",
      "A driver had a very long conversation with a reporter in a diner at three in the morning.",
    ],
    fail: [
      "The snow melted by noon and the ploughs were idle in the yard, and the contract was worth a handful of hours.",
      "The city hired its own trucks that year, and the old contractors stood in the depot with their hats in their hands.",
    ],
  },
  rally: {
    win: {
      buses: ["Buses, sandwiches and a free beer: the hall filled by seven and the candidate spoke to a crowd that cheered at every comma, and not a man of them could have told you his name."],
      heckle: ["Forty men with very good lungs went to the other man's rally and shouted and sang and were quickly escorted out, and the hall behind them was half empty, and the newspaper said so."],
      parade: ["Three blocks of noise, and every window on the route learned the name, and the band played the same march seven times, and the candidate smiled until his face hurt."],
    },
    mess: [
      "The sandwiches ran out and the crowd was loud about it, and a reporter heard the man at the back say who had paid for the beer.",
      "A man in the hall shouted the wrong candidate's name at the right moment, and was escorted out by four men, and cheered by the rest.",
    ],
    fail: [
      "The buses were late, the beer was warm, and the candidate spoke to a hall that held six hundred and contained forty-two.",
      "The other side had paid the bus company more, and the buses went to the other hall, and the sandwiches went with them.",
    ],
  },

  // ---------------------------------------------------------------- the family's own business
  windows: {
    win: {
      bricks: [
        "Bricks through the windows at three in the morning, and nobody saw anything, and the owner swept up the glass on {street} the next day with a face that said he knew whose it was.",
        "The glass went in with a sound like a dropped tray, and by morning the whole street knew who had been displeased, and the owner put a sheet of boards over the hole and did not complain.",
      ],
      visit: [
        "Two men in good coats at the lunch hour and a quiet word with the owner at the end of the counter: nothing was broken, and nobody in the room ever forgot who had stood there.",
        "They had lunch, and they paid, and they left a very large tip, and the owner understood the tip better than he had understood anything for years.",
      ],
      supplier: [
        "The supplier's truck was turned back at the corner, and there was no bread, no beer and no ice, and a place cannot argue with that, and by Thursday it had stopped trying.",
        "The truck came round the corner of {street} at six and there was a man standing in the road, and the driver, who knew him, turned round and went home.",
      ],
      car: [
        "The owner's car burned outside his house in the small hours, and his wife saw it from the window, and the street came out in its nightclothes, and the family was not forgiven quickly.",
        "It was a very handsome car, and it made a very handsome fire, and the owner stood in his dressing gown and watched it with the face of a man who had been told.",
      ],
    },
    mess: [
      "A woman across the street saw a car and wrote down the number, and her husband told her to throw it away.",
      "A patrolman on the corner heard the glass and took a very long time to arrive.",
    ],
    fail: [
      "The place was guarded that night by four men on chairs with shotguns on their knees, and the street was the quietest it had ever been.",
      "The rival owner had friends in the precinct, and the precinct sent a car to sit outside his door until morning.",
    ],
  },
  body: {
    win: {
      river: [
        "The river, wrapped in chain, at four in the morning from the end of a pier, and nobody on earth saw it go, and the river gave nothing back that week or the next.",
        "It went off the end of the pier with a splash that was no louder than a fish, and the chain did the rest, and the current took the news a long way from {hood}.",
      ],
      lime: [
        "Lime in a farm field upstate, a long night with a shovel and a thermos, and in the morning the field looked exactly as it had looked before, which is a gift that a field has.",
        "The ground was soft and the shovels were good, and by dawn there was a field with nothing in it but a slight swelling and a very quiet crow.",
      ],
      crusher: [
        "The car went into the crusher at the salvage yard with the carpet in the trunk, and a cube came out the other end the size of a piano, and the yard man never looked at it.",
        "The crusher took four minutes, and the yard man had his back turned, and a cube of metal as wide as a bed went onto a pile of other cubes, and was part of a skyline.",
      ],
    },
    mess: [
      "A fisherman at the end of the pier saw a car at four in the morning and wondered about it for the rest of the day.",
      "The shovel was left behind, and the shovel had a name burned into the handle.",
    ],
    fail: [
      "A boy walking his dog found something in the weeds that the dog had found first.",
      "The river gave it back on the third day at the foot of a bridge, to a very surprised bridge-keeper.",
    ],
  },
  driver: {
    win: {
      quiet: [
        "You kept your mouth shut and your eyes open for a month, and you heard a great many things in that car, and you forgot every one of them, and the boss noticed that you had.",
        "It was a quiet month: the car, the boss and the long silences between the restaurants, and nothing at all was said, and everything was understood.",
      ],
      useful: [
        "Errands, a word in the right ear and the right restaurant at the right hour: the boss noticed, as bosses do, and said nothing, and sent a message to a man who owed him a favour.",
        "You were the first man at the kerb and the last to leave it, and the boss, who did not trust anyone, began to say your name when he wanted something done.",
      ],
    },
    mess: [
      "The boss's wife asked where he had been on Thursday, and you said, and she was very nice about it.",
      "A name dropped in a bar that should not have been dropped, and the bar was full of men who write things down.",
    ],
    fail: [
      "You took the wrong turning with the boss in the back, and the boss saw a street he did not wish to see, and said nothing at all, which was the worst of it.",
      "The boss's usual driver came back from the hospital on the third day, and the car was his again, and you were back on the pavement.",
    ],
  },
  escort: {
    win: {
      meet: ["You met him at the platform and said nothing, and the drive was long and the silence was heavy, and he got out at the end of it and shook your hand like a man who would remember."],
      dinner: ["A good table and a long evening, and a man with a glass in his hand who said a great many things that he had not meant to say, and you listened to all of them."],
      safe: ["A safe house with a very good lock and a window onto an alley, and you sat up all night with a pot of coffee, and nobody found him, because nobody knew where to look."],
    },
    mess: [
      "A man on the platform looked at the visitor a little too long and then at his watch.",
      "The visitor asked in a loud voice for a certain man by name in the lobby of a hotel.",
    ],
    fail: [
      "He was not on the train. The platform was full of people coming and going and nobody who was looking for you.",
      "Two men were at the station before you in better coats, with a very polite car, and he went with them.",
    ],
  },
};
