// How the smuggling, the politics and the family business end, in their own words.
import type { Tale } from './jobs';

export const TALES_D: Record<string, Tale> = {
  // ---------------------------------------------------------------- smuggling
  rumrun: {
    win: {
      boat: [
        "Out past the limit in a fast boat, no lights, twin engines, the Coast Guard somewhere in the dark. A thousand cases came ashore in the small hours under a lovely sky.",
        "The schooner was where she said she'd be, riding at anchor like a public house. The cases came down her side in the dark, and the boat ran home low in the water while the Coast Guard's searchlight swept the wrong horizon.",
      ],
      customs: [
        "Eighty dollars to the man at the pier and the cases were machine parts for as long as it took to say so. The whisky went through the gate on a truck marked agricultural implements.",
        "The customs man looked at the manifest, then at the sky, then at his shoes. The cases went down the gangway one at a time marked as something else.",
      ],
    },
    mess: [
      "The Coast Guard cutter swept its searchlight across the bay for a quarter of an hour, and the boat ran home with her engines howling.",
      "A case fell off the pier with a clink that was nothing like the sound of machine parts.",
    ],
    fail: [
      "The schooner was not there. The sea was empty from the lighthouse to the horizon, and the boat ran about all night in the fog hunting a thousand cases of Scotch and the people who owned them.",
      "The Coast Guard cutter was waiting at the limit with all her lights out, and a polite young officer with a megaphone.",
    ],
  },
  still: {
    win: {
      cellar: [
        "The copper still went into the cellar. The whole block smelled of mash and said nothing, and by the end of the week there was a barrel of white spirit under the coal.",
        "The cellar ran day and night for a month with a boy at the coal hole watching the street. What came out was terrible and strong, like the boy\'s uncle.",
      ],
      farm: [
        "Bigger, quieter, a long drive. The farm upstate made the whisky in a barn, and nobody within three miles asked why the chimney smoked at night.",
        "The farmer wanted rent and a bit over. The barn was full of copper by the weekend, and the milk truck went home every morning with something else under the churns.",
      ],
    },
    mess: [
      "The smell reached the end of the street, and a woman at a window said the word Prohibition very loudly to the iceman.",
      "A neighbour's boy came down the cellar stairs for a ball and went back up fast, with plenty to tell.",
    ],
    fail: [
      "The still blew on the second night, a clap like a gun and a fountain of mash through the ceiling. The whole house stood in the street in its nightclothes, white as flour.",
      "A Prohibition agent came to the farm door to ask the way to somewhere else, and stood there a good while sniffing.",
    ],
  },
  cigs: {
    win: {
      truck: [
        "Twelve hours up the highway with cartons stacked to the roof and every trooper on the road looking at some other truck. The load came in at dawn as tired as its driver.",
        "A rented truck, a good map and a very early start. The load crossed three state lines by noon and was sold to four stores before dark.",
      ],
      boxcar: [
        "Sixty dollars to the brakeman and the railroad did the driving. The cartons rode north in the dark in a car marked for something else.",
        "The boxcar was sealed in Carolina and opened in the yard across the river. The seal was a beauty, and somebody's work.",
      ],
    },
    mess: [
      "A trooper stopped the truck at the border over a taillight and then looked at the tailgate a long time.",
      "A tobacco tax man in a grey hat was seen at the yard two mornings running.",
    ],
    fail: [
      "A patrolman at the second state line liked to look at things, and what he saw was not Christmas trees.",
      "The brakeman took the sixty dollars and then sent word to the railroad, and a man with a ledger opened the boxcar.",
    ],
  },
  guns: {
    win: {
      floor: [
        "A long drive in a heavy car with a false floor and a quiet border at the end. A man in a hat counted the cases without a word.",
        "The car sat low on its springs all the way south. Every policeman on the road looked at it and had the same thought, and kept it to himself.",
      ],
      boat: [
        "Out by boat to the islands in the dark, more money to be made and more ocean in the way. A man with a lantern on a beach said the right word.",
        "The trunk went over the side into a dinghy off the island at three in the morning, and the men on the shore paid in gold.",
      ],
    },
    mess: [
      "A customs man in the next lane looked into the back of the car and then very carefully away.",
      "A crate split on the quay, and the barrel of a rifle caught the lamp.",
    ],
    fail: [
      "The buyer on the other side did not show. The boat rocked all night in the dark off a beach where nobody lit a lamp.",
      "A federal man was in the garage that morning with a long list and a short temper.",
    ],
  },
  package: {
    win: {
      ship: ["A bar near the piers, a handshake and a coat on a hook. The seaman left in the morning without it, and the coat went home with you, a good deal heavier than it came."],
      carriage: ["Nobody searches a baby. The woman pushed the carriage down the gangway, through the gate and up the avenue, singing, and the package was home before the baby woke."],
      panels: ["The cars came off the ship from overseas, were driven off the pier and taken apart in a garage with the radio on. The door panels came away one at a time like the pages of an expensive book."],
    },
    mess: [
      "A customs dog sat down in front of the carriage and would not move, and was led away.",
      "A seaman told a girl in a bar how heavy his coat was.",
    ],
    fail: [
      "The seaman never came ashore. Two men in grey took him off the ship in the harbour and he was not seen again.",
      "A matron at the gate had a feeling about a baby that never cried, and lifted the blanket.",
    ],
  },
  hearse: {
    win: {
      funeral: ["Mourners, a band and a coffin carried by six men who knew what was in it. A hundred cases of rye went down the avenue behind a priest, and the whole street took its hat off."],
      dawn: ["A hearse on the dawn ferry. Nobody stops a hearse. The man at the ferry gate took off his hat, and the cases rode over the river under flowers."],
      gate: ["The cemetery gatekeeper had a friend, and the friend had a shed behind the chapel. The cases waited there among the spades until a man who was paid not to look took them away."],
    },
    mess: [
      "A wreath slid off the hearse roof on a corner, and a case of rye showed underneath.",
      "A mourner cried out at an odd moment, and the priest looked up sharp.",
    ],
    fail: [
      "A young patrolman at the bridge had lost his grandfather that spring and wished to pay his respects. He asked to see the coffin.",
      "The undertaker across the road had told the agents, and the agents reached the cemetery the same time as the hearse, carrying spades.",
    ],
  },
  ferry: {
    win: {
      flatboat: ["Nine minutes over and nine back on a muffled engine. The river police had their coffee at midnight, and the job was done before the cups were empty."],
      tug: ["A deckhand on a tug took the crate across the river like a sack of potatoes. The tug was in no hurry, and nobody looked at it."],
      barge: ["Coal on top, straw under the coal, the goods under the straw. The barge went down the river with the tide and the goods went ashore at the far end, a month's work in an hour."],
    },
    mess: [
      "A searchlight touched the water thirty yards off, and the whole boat held its breath.",
      "A dog on the far bank barked at the engine for half an hour.",
    ],
    fail: [
      "The man on the other bank never waved his lamp. The boat sat mid-river with her engine off until the tide took her a quarter of a mile down.",
      "The river police skipped their coffee that night and went out on the water with a bright light, hunting a flat boat.",
    ],
  },
  reefer: {
    win: {
      wall: ["Inspectors hate the cold, and that was the whole plan. The false wall stood behind the crates, and the inspector looked at the front and was glad to get out."],
      swap: ["The driver slept at the truck stop and the trailers changed in the dark. He woke to a quiet morning and the same number on the door."],
      produce: ["It rode under the load all the way, in a regular shipment with a regular bill of lading, and the foreman at the terminal, who had been paid, looked at the sky."],
    },
    mess: [
      "An inspector put his hand on the trailer wall and said it was colder than it ought to be.",
      "The driver stopped at the wrong place for coffee and talked too long about his cargo.",
    ],
    fail: [
      "The gauge broke, the compressor quit, and a truckload of perishables started to sweat on a hot road. So did the driver.",
      "The truck was opened at the weigh station for no reason anyone could give, and the false wall had a familiar knock.",
    ],
  },

  // ---------------------------------------------------------------- politics
  ballots: {
    win: {
      graveyard: [
        "Names off the headstones, addresses off the rubble. The dead voted early and often, and the ward boss's man won by a margin remarkable in a living district.",
        "The dead of the district turned out in numbers on Tuesday, a long queue from the cemetery gate, and not one of them argued with the clerk.",
      ],
      watchers: [
        "The poll watchers went home early after a quiet word. The boxes were left to the people who knew what to do with them, and the count came in as agreed.",
        "A man with a cigar and good manners stood at every table. The watchers remembered they had somewhere else to be, and nobody saw anything.",
      ],
    },
    mess: [
      "A man was turned away from the poll for having voted twice already, and shouted the name of the man who voted for him.",
      "A reporter counted the names on the register and the dead among them, and counted again.",
    ],
    fail: [
      "The watchers stayed, every one, with notebooks and a lawyer, and nothing could be done that wasn't observed.",
      "A judge sent a man to every polling place that morning, and the man was good at his job.",
    ],
  },
  inspector: {
    win: {
      envelope: [
        "Three hundred dollars folded in a newspaper every month, and from then on the inspector found nothing. The doors on {street} were open when they were meant to be.",
        "The inspector took the paper without looking at it and put it under his arm. His pencil went on writing no violations in a neat hand all year.",
      ],
      dirt: [
        "Every man has a Saturday, and the inspector's was a quiet one. When he was told about it, the violations shrank to a size he could live with.",
        "A photograph in an envelope and a word in a corridor. The inspector went red, then white, then very helpful, in that order.",
      ],
    },
    mess: [
      "The inspector thanked you at the top of his voice in front of a clerk, and the clerk wrote it down.",
      "The newspaper he was handed had a headline about corruption on the front page.",
    ],
    fail: [
      "The inspector took the newspaper and gave it to his superior, and the superior opened it.",
      "The inspector's Saturday was perfectly respectable, a church, a wife and a nice dog.",
    ],
  },
  snow: {
    win: {
      hours: ["The inspector counted the hours from the depot and not the street. The ploughs were billed for twice what they worked, and the city paid without a murmur."],
      other: ["A potato in the exhaust and a rumour of a strike, and the other contractors' ploughs stayed in the yard. Nobody was hurt, and the streets stayed white until your trucks came."],
      forecast: ["A man at the weather bureau saw it coming two days ahead. There was a truck on every corner when the first flake fell, and the contracts were signed before the sky went white."],
    },
    mess: [
      "A councilman asked why the same ploughs were out three nights when the snow fell on two.",
      "A driver had a long talk with a reporter in a diner at three in the morning.",
    ],
    fail: [
      "The snow melted by noon, the ploughs sat idle in the yard, and the contract was worth a handful of hours.",
      "The city hired its own trucks that year, and the old contractors stood in the depot with their hats in their hands.",
    ],
  },
  rally: {
    win: {
      buses: ["Buses, sandwiches and free beer. The hall filled by seven and the candidate spoke to a crowd that cheered every comma, and not a man of them could have told you his name."],
      heckle: ["Forty men with good lungs went to the other man's rally, shouted, sang and were quickly escorted out. The hall behind them was half empty, and the newspaper said so."],
      parade: ["Three blocks of noise, and every window on the route learned the name. The band played the same march seven times and the candidate smiled until his face hurt."],
    },
    mess: [
      "The sandwiches ran out and the crowd was loud about it, and a reporter heard the man at the back say who paid for the beer.",
      "A man in the hall shouted the wrong candidate's name at the right moment, was escorted out by four men, and cheered by the rest.",
    ],
    fail: [
      "The buses were late, the beer was warm, and the candidate spoke to a hall that held six hundred and contained forty-two.",
      "The other side paid the bus company more. The buses went to the other hall, and the sandwiches went with them.",
    ],
  },

  // ---------------------------------------------------------------- the family's own business
  windows: {
    win: {
      bricks: [
        "Bricks through the windows at three in the morning, and nobody saw anything. The owner swept up the glass on {street} next day with a face that said he knew whose it was.",
        "The glass went in with a sound like a dropped tray, and by morning the whole street knew who had been displeased. The owner put boards over the hole and did not complain.",
      ],
      visit: [
        "Two men in good coats at the lunch hour and a quiet word with the owner at the end of the counter. Nothing was broken, and nobody in the room forgot who stood there.",
        "They had lunch, they paid, and they left a very large tip. The owner understood the tip better than anything he had understood in years.",
      ],
      supplier: [
        "The supplier's truck was turned back at the corner. No bread, no beer, no ice, and a place can't argue with that. By Thursday it stopped trying.",
        "The truck came round the corner of {street} at six and there was a man standing in the road. The driver knew him, and turned round and went home.",
      ],
      car: [
        "The owner's car burned outside his house in the small hours. His wife watched from the window, the street came out in its nightclothes, and the family was not forgiven quickly.",
        "It was a handsome car and it made a handsome fire. The owner stood in his dressing gown and watched it with the face of a man who had been warned.",
      ],
    },
    mess: [
      "A woman across the street saw a car and wrote down the number. Her husband told her to throw it away.",
      "A patrolman on the corner heard the glass and took his time arriving.",
    ],
    fail: [
      "The place was guarded that night by four men on chairs with shotguns on their knees, and the street was the quietest it had ever been.",
      "The rival owner had friends in the precinct, and the precinct sent a car to sit outside his door till morning.",
    ],
  },
  body: {
    win: {
      river: [
        "The river, wrapped in chain, four in the morning, off the end of a pier. Nobody on earth saw it go, and the river gave nothing back that week or the next.",
        "It went off the end of the pier with a splash no louder than a fish. The chain did the rest, and the current carried the news a long way from {hood}.",
      ],
      lime: [
        "Lime, a farm field upstate, a long night with a shovel and a thermos. In the morning the field looked exactly as it had before, which is a gift a field has.",
        "The ground was soft and the shovels were good. By dawn there was a field with nothing in it but a slight swelling and a quiet crow.",
      ],
      crusher: [
        "The car went into the crusher at the salvage yard with the carpet in the trunk, and a cube came out the far end the size of a piano. The yard man never looked.",
        "The crusher took four minutes with the yard man's back turned. A cube of metal as wide as a bed went onto a pile of other cubes and became part of a skyline.",
      ],
    },
    mess: [
      "A fisherman at the end of the pier saw a car at four in the morning and wondered about it all day.",
      "The shovel was left behind, and the shovel had a name burned into the handle.",
    ],
    fail: [
      "A boy walking his dog found something in the weeds. The dog had found it first.",
      "The river gave it back on the third day at the foot of a bridge, to a very surprised bridge-keeper.",
    ],
  },
  driver: {
    win: {
      quiet: [
        "You kept your mouth shut and your eyes open for a month. You heard plenty in that car and forgot every word, and the boss noticed you had.",
        "A quiet month: the car, the boss and the long silences between restaurants. Nothing was said and everything was understood.",
      ],
      useful: [
        "Errands, a word in the right ear, the right restaurant at the right hour. The boss noticed, as bosses do, said nothing, and sent word to a man who owed him a favour.",
        "You were first man at the kerb and last to leave it, and the boss, who trusted nobody, began to say your name when he wanted something done.",
      ],
    },
    mess: [
      "The boss's wife asked where he had been on Thursday. You told her, and she was very nice about it.",
      "A name got dropped in a bar that should never have been dropped, and the bar was full of men who write things down.",
    ],
    fail: [
      "You took the wrong turning with the boss in the back, and he saw a street he didn't want to see. He said nothing at all, which was the worst of it.",
      "The boss's regular driver came back from the hospital on the third day. The car was his again and you were back on the pavement.",
    ],
  },
  escort: {
    win: {
      meet: ["You met him on the platform and said nothing. The drive was long and the silence was thick, and he got out at the end and shook your hand like a man who would remember."],
      dinner: ["A good table, a long evening, and a man with a glass in his hand who said a great many things he never meant to say. You listened to all of them."],
      safe: ["A safe house with a good lock and a window on an alley. You sat up all night with a pot of coffee, and nobody found him, because nobody knew where to look."],
    },
    mess: [
      "A man on the platform looked at the visitor too long and then at his watch.",
      "The visitor asked, loudly, for a certain man by name in the lobby of a hotel.",
    ],
    fail: [
      "He was not on the train. The platform was full of people coming and going and nobody looking for you.",
      "Two men were at the station before you in better coats, with a polite car, and he went with them.",
    ],
  },
};
