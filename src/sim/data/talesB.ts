// How the hustles and the fixes end, in their own words.
import type { Tale } from './jobs';

export const TALES_B: Record<string, Tale> = {
  // ---------------------------------------------------------------- hustles
  cards: {
    win: {
      high: [
        "The garment men came up the stairs at nine in their good coats and played until the milkman, and the rake alone paid for the month.",
        "It was a big table with big men at it, and the pots grew until nobody could remember the first one, and the room took its share of each, politely, with a smile.",
      ],
      regular: [
        "It was the same men on the same night with the same complaints about their wives, and the game went on without a murmur, the way a good clock does.",
        "Nobody ever wins very much at a game like that, which is why nobody ever stops, and the room took its small coin from every hand until the sun came up.",
      ],
      mechanic: [
        "The man with the soft hands dealt seconds all evening, and the big pot went where it was meant to go, and nobody at the table found out why they felt so tired.",
        "A deck is a very honest thing in the wrong hands, and the hands were the right ones: the big pot was a good deal bigger by midnight, and nobody was any the wiser.",
      ],
    },
    mess: [
      "A loser stood up and said what he thought of the deck, and the whole room heard it, and so did the street.",
      "A neighbour on the floor below complained about the noise to the one man in the district who ought not to have been told.",
    ],
    fail: [
      "The room over the bar was full of policemen playing very badly for very low stakes, and the evening ended with a knock.",
      "Nobody came. It rained, a funeral took the whole of the men's night, and the cards lay on the table all evening, face down.",
    ],
  },
  dice: {
    win: {
      bandstand: [
        "The priest pretended not to see, the band played louder, and behind the bandstand the blanket went down and the dice went out, and the feast's collection was the smaller by a good deal.",
        "Under the lights of the bandstand, with the feast roaring round them, a hundred men knelt on the ground like a congregation and made their offering to a different saint.",
      ],
      floating: [
        "The game moved every night to a new cellar, and the cops were always one cellar behind, and the stick-up men, who are not clever, one behind them.",
        "A new cellar every night and a boy on each corner to pass the word, and the dice ran for eleven nights without a policeman once getting his coat dirty.",
      ],
    },
    mess: [
      "Somebody's cousin shot a seven he should not have shot, and the argument could be heard in the next parish.",
      "A stick-up man in a stocking mask came down the cellar stairs and was very quickly sorry.",
    ],
    fail: [
      "The feast ended early for rain, and the bandstand stood empty, and the dice stayed in your pocket.",
      "The cops were not one cellar behind that night. They were in it, with a very large lamp.",
    ],
  },
  afterhours: {
    win: {
      cellar: [
        "A peephole in the door and a man behind it who knew every face on {street}: the bottles went at a dollar a shot, and the cellar was full until the milk came.",
        "Down the steps and through the door with the eye in it, a room that smelled of smoke and good gin, and a dozen people who had somewhere better to be and no wish to go there.",
      ],
      loft: [
        "A band, a coat check and a bar in a loft over a printer's: the swells came in their furs and went out at dawn, and the money piled up on the cloakroom shelf like hats.",
        "The theatre crowd arrived at one, laughing, and stayed until the stairs were full of sunlight, and the cashbox was fuller than the glasses.",
      ],
    },
    mess: [
      "A man who had not been told the password went on knocking until somebody opened, and the neighbours counted the knocks.",
      "Somebody sang in the street at four in the morning, and a policeman has a very long memory for a song.",
    ],
    fail: [
      "The agents came down the steps at eleven with an axe and a great deal of cheerful interest in the bottles.",
      "The night was quiet: the theatres were dark for a holiday and the swells were all in the country, and the only customers were the band.",
    ],
  },
  book: {
    win: {
      lay: [
        "The big money was spread across four other books, and when the result came in the arithmetic came out a little in your favour, and the week was a good one without being a wild one.",
        "The risk went out across the city in small pieces, and the favourite came home, and the whole district was paid out smiling, and a modest sum stuck to your hands.",
      ],
      hold: [
        "The favourite let them down at the very end, and the whole of the money stayed in the room, and a lot of men went home thinking about their rent.",
        "Every bet was held in the one room, and the result went the way the money hoped, and the back room was a very pleasant place that Saturday night.",
      ],
    },
    mess: [
      "A winner was paid late, and a late payment is a story that travels.",
      "The man who owed the most would not pay, and said so in the bar, and the bar enjoyed it.",
    ],
    fail: [
      "The favourite won at a canter, and the whole district was paid, and the book was a pale man with an empty drawer.",
      "Nobody placed a bet. The event was called off at the last minute, and the money was handed back, and a week's work went with it.",
    ],
  },
  shylock: {
    win: {
      fair: ["Five for six on the Friday, and the man paid on the dot with his hat in his hand and thanked you twice, which is more than a bank ever gets."],
      pledge: ["The car was left with you as pledge, and the money came back on the day, and he took the car away and looked at you in his mirror every time he drove past for a year."],
      piece: ["A quiet partner in a good shop is worth more than interest, and the papers were signed on a Monday, and his wife sent over a cake."],
    },
    mess: [
      "He paid, but the neighbours saw who came for it, and the neighbours have not forgotten.",
      "The man paid in coins and made a speech about it, and the speech was heard by the whole block.",
    ],
    fail: [
      "He had borrowed from three other men that week as well, and the three of them got there before you did.",
      "The shop was shut and the family gone, with the key left under the mat and a note that said nothing at all.",
    ],
  },
  marathon: {
    win: {
      gate: ["Half the take was nickels at the door and the other half was in the soup kitchen next to it, and the gate stood open to the whole district, and the cashbox filled up in the dark."],
      favourite: ["The couple who went the distance had been chosen the week before, and they went it, swaying, with their eyes shut, and the bets that had been laid on them were paid out in the corridor."],
      sponsors: ["A shoe polish and a funeral parlour each believed they were the only name on the banner, and the banner was a very long one, and both of them paid in full."],
    },
    mess: [
      "A girl fainted in the third week, and a doctor said something to the reporter that was not kind to the management.",
      "The prize fund was a thousand dollars in a cashbox, and the cashbox was seen by one man too many.",
    ],
    fail: [
      "The ballroom was closed by the fire marshal on the second night, and the couples were sent home in the rain, on foot, still dancing.",
      "The promoter vanished on the eleventh day with the cashbox, and left forty couples and a band with nothing to be paid.",
    ],
  },
  bingo: {
    win: {
      supply: ["The cards, the blowers and the prizes all came from your man, and the committee took a seat for nothing, and the margin went into a drawer with a very good lock."],
      count: ["The ladies counted the cashbox with a priest's blessing and a pencil, and the sum written down was a little smaller than the sum counted, and nobody on earth ever looked at the pencil."],
      big: ["The whole district came for the Saturday with the car for a prize, and the car was a loan from a dealer who owed you, and it went home with a widow, and the hall cheered her."],
    },
    mess: [
      "A winner with a very loud voice announced that her card had been called three times before, and several people agreed.",
      "The monsignor looked at the takings and then at the figure in the book, and was very quiet for a long moment.",
    ],
    fail: [
      "The bingo was cancelled for a funeral, and the hall stood dark and the cards stayed in the box.",
      "A new priest had come to the parish that week, and he counted the cashbox himself, and he was not a man to miscount twice.",
    ],
  },
  jukebox: {
    win: {
      free: ["The machine went in for nothing and the owner got music and a cut, and he should have been glad, and mostly was."],
      rival: ["A little water in the works of the other man's machines, and by Saturday every bar on the avenue had a dead jukebox and a proprietor who wanted to talk."],
      route: ["It took a month and a good lawyer, and the old man signed with a trembling hand and a very large ledger, and a hundred bars in the district now played your records."],
    },
    mess: [
      "The old owner of the machines turned up at the bar the next night with a very large friend, and did not buy a drink.",
      "A machine ate a coin and a customer broke the glass, and a policeman was called to a quarrel about a song.",
    ],
    fail: [
      "The bar had bought its own machine the week before, a very modern one, and was proud of it.",
      "The man who owned the old route had heard you were coming and was waiting on the pavement with four friends.",
    ],
  },
  nightclub: {
    win: {
      security: ["The room was safer from the first night, and the owner paid the invoice with the look of a man at his own funeral, and the Friday crowd noticed who stood on the door."],
      concessions: ["The coat-check and the cigarette girls were bought for a song and a smile, and the contract was legal and quiet and worth more than anyone expected, and the owner thanked you for it."],
      headliner: ["The manager had a weakness and you offered him something better, and the singer everybody had come to hear sang on Friday in your room, and the owner learned of it from the advertisements."],
    },
    mess: [
      "The owner counted the Friday crowd twice and was a man who was not good at being quiet about arithmetic.",
      "A stranger sat at the end of the bar with a drink he was not drinking, and left a little before the end.",
    ],
    fail: [
      "The owner had friends who were bigger than you, and one of them was sitting at the best table on the Friday with a very patient smile.",
      "The room was shut for the week: a fire inspector had counted the exits, and all of them were in the wrong place.",
    ],
  },
  streetgames: {
    win: {
      monte: ["Three cards on a folded crate and a man on the corner with a good whistle: a stranger was shown the winner early and lost his week in ninety seconds."],
      shell: ["The shell game outside the ferry took a hundred men in an hour, and each of them was sure he had seen the pea."],
      pool: ["The man in the cheap suit who could not play found his stroke at the third hour, and the money that had been lying on the table went home in a very large pocket."],
    },
    mess: [
      "A man who had lost twenty dollars pulled a knife, and the corner emptied faster than a church.",
      "A patrolman came along the street with his hands behind his back and his eyes on the sky, and the corner whistled him past, but he had counted.",
    ],
    fail: [
      "The stranger at the crate was a policeman's brother, and had a policeman's way of looking, and the game folded in the middle of a sentence.",
      "The wind took the cards, the rain took the crowd, and the man on the corner stopped whistling.",
    ],
  },
  numbers: {
    win: {
      runners: ["Boys on the corners with slips and a bank in the back of a grocer's: within three weeks the whole block was playing, and the business ran itself."],
      fix: ["The number was made from the arithmetic of the day's handle at the track, and arithmetic can be leaned on, and the number that came out was the one that nobody had played."],
      banker: ["The tired old banker wanted a pension and a fishing boat, and he sold you the bank with its runners and its ledgers and a long, sad sigh, and went off to look at the sea."],
    },
    mess: [
      "A runner was picked up with a pocket full of slips, and he has been to the station before, and the slips are with the sergeant.",
      "A number that nobody expected came in on a Friday and the bank paid out a great deal, and the district still talks about it.",
    ],
    fail: [
      "The runners were picked up on the same morning, all of them, and the bank in the back of the grocer's was a counter with nothing on it.",
      "The old bank's best runners had gone to a rival that week and taken the slips with them, and the new bank opened to an empty street.",
    ],
  },

  // ---------------------------------------------------------------- fixes
  fight: {
    win: {
      pay: ["The fighter took his end and went down in the fourth with a very good look of surprise, and the crowd went home thinking what a shame it was."],
      scare: ["A man had a quiet word about his mother's stairs, and the big fellow fought like a man who wanted to go home, and went down in the sixth with great relief."],
      water: ["The cornerman who owed somebody saw to the water, and the favourite fought the last rounds as if he were under it, and the bets paid out at eight to one."],
    },
    mess: [
      "The fighter went down in the fourth but got up in the fifth, which was not in the arrangements, and the last two rounds were a very worrying thing to watch.",
      "A reporter at ringside wrote that it was the worst fight he had ever seen, and the commission read it.",
    ],
    fail: [
      "The fighter took the envelope, and then he looked at his wife in the third row and fought like a lion, and won.",
      "The favourite knocked the nobody out in the first round, as everybody in the district had said he would, and the money went down with him.",
    ],
  },
  race: {
    win: {
      jockeys: ["The jockeys took their hundred and eighty and held their horses, and the favourite ran like a sack of flour, and the crowd groaned in the grandstand while you smiled at the rail."],
      sponge: ["The stable boy who drinks put the sponge where he had been told, and the favourite sneezed and stumbled and limped home third, and the stewards found nothing."],
      ringer: ["A fast horse with a slow horse's papers took the field by six lengths, and nobody looked at its teeth until it was too late to matter."],
    },
    mess: [
      "The favourite finished second, which the stewards had views about, and the jockey was called in.",
      "A man in the grandstand lost his temper and said, loudly, that the race had been fixed, which was true.",
    ],
    fail: [
      "The favourite won by a length, and the jockeys looked at their boots, and the money spent on them went down the track with the dust.",
      "The stewards had their eye on the race that day: a hundred men with notebooks and nothing else to do.",
    ],
  },
  points: {
    win: {
      star: [
        "The star forward did not have to lose. He only had to win by less, and he won by four, and the spread was seven, and a hundred men in a dozen rooms lost their rent.",
        "He played the whole game with his mind on his father's job, very good and very careless, and the final score was a polite disappointment to everybody who had money on the home side.",
      ],
      ref: [
        "Two whistles at the right time, and a team that had been ahead by nine was suddenly ahead by two, and a man in the stands who understood what he had seen sat very still.",
        "The referee blew his whistle three times in the last two minutes, none of them for anything, and the spread slipped quietly out of the home side's reach.",
      ],
    },
    mess: [
      "A sports writer noticed the whistles and wrote four lines about them, and four lines is a good many.",
      "A coach with a long memory said in the dressing room that he had not liked the look of the thing.",
    ],
    fail: [
      "The home side won by twenty and the star scored four times, and every man who had bet on the spread lost his week.",
      "The referee had a very bad cold and a very honest substitute, and nothing happened that had been paid for.",
    ],
  },
  padlock: {
    win: {
      clerk: ["The judge's clerk lost the order the way clerks lose things, quietly and on purpose, and the padlock came off on Friday with an apology and a screwdriver."],
      letter: ["The letter from the alderman was short and on very good paper, and the precinct read it twice, and the padlock came off by evening."],
      next: ["A new name over the door next door and a new set of papers: the agents came back in a month and found a respectable business and a very polite owner."],
    },
    mess: [
      "The padlock came off, but a federal man stood across the street for three days with a newspaper, and the owner could not sleep.",
      "The owner thanked everyone in the district in a very loud voice, and that was a mistake.",
    ],
    fail: [
      "The judge had been told to expect an approach, and he did not sit that week, and the order stood.",
      "The padlock stayed, and a second one went on the back door, and a notice on the front was in a very good typeface.",
    ],
  },
  draft: {
    win: {
      doctor: ["The doctor wrote a letter about a heart that nobody had heard of, and the army doctor read it and looked at the boy and wrote a single word on a form, and the mother wept in the parlour."],
      clerk: ["The clerk at the board lost the file, and the file turned up in six months, and by then the boy was married with a limp, and nobody was in any hurry."],
      plant: ["The cousin who was a foreman signed the paper, and the boy went to work at a plant the army wanted kept running, and every morning he stood at his lathe, a very essential man."],
    },
    mess: [
      "A neighbour who had lost a son said something to the mother in the street that she will not forget.",
      "The boy was kept out, and everybody in the parish knew by Sunday how, and not all of them were pleased.",
    ],
    fail: [
      "The board was in no mood that week: it had been told to send ten per cent more, and the file was found on the first desk it was looked for.",
      "The boy reported on Monday in his good suit with his mother's rosary in his pocket, and the army took him.",
    ],
  },
  permit: {
    win: {
      envelope: ["An envelope on the right desk, and the permit came through the next morning with a pleasant note about how sorry they were for the delay."],
      councilman: ["The call came from the councilman's office, and the permit arrived that afternoon with an apology and a stamp, and the councilman will remember who asked."],
      stairs: ["The inspector had an accident on the stairs, which was nobody's fault, which is the whole point, and a new man was sent who had been told."],
    },
    mess: [
      "The permit came, but the clerk who stamped it was seen leaving by the back door with his hat low, and a reporter noticed.",
      "The builder boasted about it at a dinner, and a man at the next table was not a friend.",
    ],
    fail: [
      "The permit was refused for a third time with a new reason, and the clerk would not look up.",
      "A new inspector was in the office that week, a young one with a very good school and a very bad memory for a face.",
    ],
  },
  jury: {
    win: {
      foreman: ["The foreman had a brother-in-law, and the brother-in-law had a conversation in a quiet room, and the jury was out for forty minutes and came back with a very short word."],
      drum: ["The clerk read the drum first, and the twelve that were called were the twelve that had been settled, which was a great deal of work for one clerk and a very easy morning for everyone else."],
      forget: ["The main witness forgot everything from the day he was born to the day he was sworn, and the prosecutor stood in the well of the court with his mouth a little open."],
    },
    mess: [
      "The verdict came in, but a juror told his wife, and his wife told her sister, and her sister told the newspaper.",
      "The judge looked at the jury for a long minute after the verdict, the way a man looks at a clock that has stopped.",
    ],
    fail: [
      "The foreman was a man of principle, which nobody had mentioned, and he stood up in the jury room and said so for two hours.",
      "The drum had been changed that morning by a clerk who disliked the family, and the twelve that were called were twelve nobody knew.",
    ],
  },
  papers: {
    win: {
      clerk: ["The clerk at the customs house stamped what he was told to stamp, and the new arrival walked down the gangway with a name that was not their own and a face that was very nearly right."],
      printer: ["The printer did the whole set, the birth certificate, the letter and the sponsor's affidavit, and it took a month, and it was very good work."],
      bride: ["A girl from the parish and a registrar on Wednesday morning and a very good dress, and the new arrival was married before the boat had finished unloading."],
    },
    mess: [
      "The papers passed, but a clerk looked up from the third page and looked at the new arrival for a very long time.",
      "The new arrival cried on the gangway in front of an inspector, and was thought to be homesick, and was.",
    ],
    fail: [
      "The customs man had a good memory for faces and a very good memory for names, and the new arrival was on the next boat home.",
      "The papers named a nephew who had died in the spring, and somebody at the office had read the obituary.",
    ],
  },
  licence: {
    win: {
      hearing: ["The hearing officer had had a very good dinner, and he knew who had been at it, and the board voted three to nothing to let the matter drop."],
      complainant: ["The neighbour who wrote the letter thought again about his own windows and his own wife, and he stood up at the hearing and said that it had all been a misunderstanding."],
      transfer: ["The licence went into a widow's name, and the board is always more careful with widows, and the place stayed open and was never so busy."],
    },
    mess: [
      "The licence was saved, but the board's chairman said something at the end of the hearing about the neighbourhood that nobody liked.",
      "A letter in the newspaper the next week asked why a certain licence had been so kindly treated.",
    ],
    fail: [
      "The board met, and the board suspended, and the owner stood on the pavement and watched the sign being taken down.",
      "The complainant was a very stubborn man with a very good lawyer, and the hearing lasted four hours, and the licence did not.",
    ],
  },
};
