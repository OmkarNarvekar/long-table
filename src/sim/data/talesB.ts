// How the hustles and the fixes end, in their own words.
import type { Tale } from './jobs';

export const TALES_B: Record<string, Tale> = {
  // ---------------------------------------------------------------- hustles
  cards: {
    win: {
      high: [
        "The garment men came up the stairs at nine in their good coats, loud about their cutters, and played until the milkman. The rake alone paid for the month.",
        "Big men, big table, and pots so fat nobody could remember the first one. The room took its cut of each with a smile and a toothpick.",
      ],
      regular: [
        "Same men, same night, same complaints about their wives. The game ran like a good clock, and nobody went home rich.",
        "Nobody wins much at a game like that, and nobody quits. The room took its small coin off every hand until the sun came up.",
      ],
      mechanic: [
        "The man with the soft hands dealt seconds all evening. The big pot went where it was meant to go, and the table blamed the weather for feeling so tired.",
        "A deck is an honest thing in the wrong hands, and these were the right ones. The pot was a good deal bigger by midnight, and the losers shook his hand on the way out.",
      ],
    },
    mess: [
      "A loser stood up and told the deck what he thought of its mother. The whole room heard it, and so did the street.",
      "A neighbour on the floor below complained about the noise. He complained to the one man in the district who should never have been told.",
    ],
    fail: [
      "The room over the bar was full of policemen playing badly for low stakes. The evening ended with a knock.",
      "Nobody came. It rained, a funeral ate the men's whole night, and the cards lay on the table face down like a joke nobody got.",
    ],
  },
  dice: {
    win: {
      bandstand: [
        "The priest found something to look at in the sky, the band played louder, and behind the bandstand the blanket went down and the dice came out. The feast's collection ran short by a fat envelope.",
        "Under the bandstand lights, with the feast roaring round them, a hundred men knelt in the dirt like a congregation and made their offering to a different saint.",
      ],
      floating: [
        "A new cellar every night, the cops always one cellar behind, and the stick-up men, who are not clever, one behind them.",
        "A new cellar every night and a boy on every corner to pass the word. The dice ran eleven nights and not one policeman got his coat dirty.",
      ],
    },
    mess: [
      "Somebody's cousin shot a seven he had no business shooting, and the argument carried to the next parish.",
      "A stick-up man in a stocking mask came down the cellar stairs. He was very quickly sorry.",
    ],
    fail: [
      "The feast broke up early for rain. The bandstand stood empty and the dice stayed in your pocket, warm and useless.",
      "The cops weren't a cellar behind that night. They were in it, with a very large lamp.",
    ],
  },
  afterhours: {
    win: {
      cellar: [
        "A peephole in the door and a man behind it who knew every face on {street}. Bottles went at a dollar a shot and the cellar stayed full till the milk came.",
        "Down the steps, through the door with the eye in it, into a room of smoke and decent gin. A dozen people had somewhere better to be and no wish to go there.",
      ],
      loft: [
        "A band, a coat check and a bar in a loft over a printer's. The swells came in their furs and went out at dawn, and the cloakroom shelf piled up with money like hats.",
        "The theatre crowd arrived at one, laughing, and stayed till the stairs were full of sunlight. The cashbox came out fuller than the glasses.",
      ],
    },
    mess: [
      "A man who never got the password kept knocking until somebody opened, and the neighbours counted every knock.",
      "Somebody sang in the street at four in the morning. A policeman never forgets a song.",
    ],
    fail: [
      "The agents came down the steps at eleven with an axe and a cheerful interest in the bottles.",
      "A dead night. The theatres were dark for a holiday, the swells were all in the country, and the only customers were the band.",
    ],
  },
  book: {
    win: {
      lay: [
        "The big money was spread across four other books. When the result came in the arithmetic leaned your way, and the week was good without being wild.",
        "The risk went out across the city in small pieces and the favourite came home. The district was paid out smiling, and a modest wad stuck to your hands.",
      ],
      hold: [
        "The favourite let them down at the rail, every dollar stayed in the room, and a lot of men went home to think about their rent.",
        "Every bet held in the one room, and the result went the way the money hoped. The back room was a pleasant place that Saturday night.",
      ],
    },
    mess: [
      "A winner got paid late, and a late payment is a story with legs.",
      "The man who owed the most would not pay, and said so at the bar. The bar enjoyed it.",
    ],
    fail: [
      "The favourite won at a canter, the whole district got paid, and the book sat there pale as a candle with an empty drawer.",
      "Nobody placed a bet. The event was called off at the last minute, the money went back, and a week's work went with it.",
    ],
  },
  shylock: {
    win: {
      fair: ["Five for six on the Friday. The man paid on the dot with his hat in his hand and thanked you twice, which is more than a bank ever gets."],
      pledge: ["He left the car with you as pledge and the money came back on the day. He took the car away, and for a year looked at you in his mirror every time he drove past."],
      piece: ["A quiet partner in a good shop beats interest. The papers went through on a Monday, and his wife sent over a cake with your name on it in icing."],
    },
    mess: [
      "He paid, but the neighbours saw who came to collect, and they have long memories and short tempers.",
      "The man paid in coins and made a speech about it. The whole block heard the speech.",
    ],
    fail: [
      "He had borrowed from three other men that week, and all three got there before you did.",
      "The shop was shut and the family gone. The key was under the mat with a note that said nothing at all.",
    ],
  },
  marathon: {
    win: {
      gate: ["Half the take was nickels at the door and the other half was in the soup kitchen next to it. The gate stood open to the whole district and the cashbox filled in the dark."],
      favourite: ["The couple who went the distance had been picked the week before. They swayed it out with their eyes shut, and the bets laid on them were paid in the corridor."],
      sponsors: ["A shoe polish and a funeral parlour each swore they were the only name on the banner. The banner was a long one, and both paid in full."],
    },
    mess: [
      "A girl fainted in the third week, and a doctor said something to the reporter that did the management no favours.",
      "The prize fund was a thousand dollars in a cashbox, and one man too many had seen the cashbox.",
    ],
    fail: [
      "The fire marshal shut the ballroom on the second night and the couples went home in the rain, on foot, still dancing.",
      "The promoter vanished on the eleventh day with the cashbox, and left forty couples and a band with nothing to be paid.",
    ],
  },
  bingo: {
    win: {
      supply: ["The cards, the blowers and the prizes all came from your man. The committee got a seat for nothing and the margin went into a drawer with a very good lock."],
      count: ["The ladies counted the cashbox with a priest's blessing and a pencil. The figure written down ran shy of the figure counted, and nobody on earth ever looked at the pencil."],
      big: ["The whole district came for the Saturday, with a car for a prize. The car was a loan from a dealer who owed you. It went home with a widow, and the hall cheered her."],
    },
    mess: [
      "A winner with a voice like a tram announced that her card had been called three times before. Several people agreed.",
      "The monsignor looked at the takings, then at the figure in the book, and stayed quiet a good while.",
    ],
    fail: [
      "Bingo was cancelled for a funeral. The hall stood dark and the cards stayed in the box.",
      "A new priest had come to the parish that week and counted the cashbox himself. He was not a man to miscount twice.",
    ],
  },
  jukebox: {
    win: {
      free: ["The machine went in for nothing, the owner got music and a cut, and he should have been glad. Mostly he was."],
      rival: ["A spoonful of water in the other man's machines, and by Saturday every bar on the avenue had a dead jukebox and a proprietor who wanted to talk."],
      route: ["It took a month and a good lawyer. The old man signed with a shaking hand over a huge ledger, and a hundred bars in the district now played your records."],
    },
    mess: [
      "The old owner of the machines showed up at the bar next night with a very large friend, and did not buy a drink.",
      "A machine ate a coin, a customer broke the glass, and a policeman was called to settle a quarrel about a song.",
    ],
    fail: [
      "The bar had bought its own machine the week before, a modern one with chrome, and was proud of it.",
      "The man who owned the old route had heard you were coming. He was waiting on the pavement with four friends.",
    ],
  },
  nightclub: {
    win: {
      security: ["The room was safer from the first night. The owner paid the invoice with the face of a man at his own funeral, and the Friday crowd noticed who stood on the door."],
      concessions: ["The coat-check and the cigarette girls went for a song and a smile. The contract was legal, quiet and worth more than anyone guessed, and the owner thanked you for it."],
      headliner: ["The manager had a weakness and you offered him something better. The singer everybody came to hear sang on Friday in your room, and the owner learned of it from the advertisements."],
    },
    mess: [
      "The owner counted the Friday crowd twice, out loud. He was no good at keeping quiet about arithmetic.",
      "A stranger sat at the end of the bar with a drink he never drank, and left a little before the end.",
    ],
    fail: [
      "The owner had friends bigger than you, and one of them sat at the best table on the Friday with a patient smile.",
      "The room was shut for the week. A fire inspector had counted the exits, and every one was in the wrong place.",
    ],
  },
  streetgames: {
    win: {
      monte: ["Three cards on a folded crate and a man on the corner with a good whistle. A stranger was shown the winner early and lost his week in ninety seconds."],
      shell: ["The shell game outside the ferry took a hundred men in an hour, and every one of them was sure he had seen the pea."],
      pool: ["The man in the cheap suit who could not play found his stroke at the third hour, and the money that lay on the table went home in a very large pocket."],
    },
    mess: [
      "A man out twenty dollars pulled a knife, and the corner emptied faster than a church.",
      "A patrolman strolled by with his hands behind his back and his eyes on the sky. The corner whistled him past, but he had counted.",
    ],
    fail: [
      "The stranger at the crate was a policeman's brother and looked at things like a policeman. The game folded in the middle of a sentence.",
      "The wind took the cards, the rain took the crowd, and the man on the corner stopped whistling.",
    ],
  },
  numbers: {
    win: {
      runners: ["Boys on the corners with slips, and a bank in the back of a grocer's. Inside three weeks the whole block was playing and the business ran itself."],
      fix: ["The number came off the day's handle at the track, and arithmetic can be leaned on. The number that came out was the one nobody had played."],
      banker: ["The tired old banker wanted a pension and a fishing boat. He sold you the bank with its runners and its ledgers and a long sigh, and went off to look at the sea."],
    },
    mess: [
      "A runner got picked up with a pocket full of slips. He has been to the station before, and the slips are with the sergeant.",
      "A number nobody expected came in on a Friday and the bank paid out plenty. The district still talks about it.",
    ],
    fail: [
      "The runners were all picked up on the same morning, and the bank in the back of the grocer's was a counter with nothing on it.",
      "The old bank's best runners went to a rival that week and took the slips with them. The new bank opened to an empty street.",
    ],
  },

  // ---------------------------------------------------------------- fixes
  fight: {
    win: {
      pay: ["The fighter took his end and went down in the fourth with a lovely look of surprise. The crowd went home saying what a shame it was."],
      scare: ["A man had a word about his mother's stairs, and the big fellow fought like a man who wanted his supper. He went down in the sixth with great relief."],
      water: ["The cornerman who owed somebody saw to the water. The favourite fought the last rounds like a man walking in the sea, and the bets paid eight to one."],
    },
    mess: [
      "The fighter went down in the fourth and got up in the fifth, which was not in the arrangements. The last two rounds were hard to watch.",
      "A reporter at ringside wrote that it was the worst fight he had ever seen. The commission read it.",
    ],
    fail: [
      "The fighter took the envelope, then looked at his wife in the third row and fought like a lion. He won.",
      "The favourite knocked the nobody out in the first round, as everybody in the district said he would, and the money went down with him.",
    ],
  },
  race: {
    win: {
      jockeys: ["The jockeys took their hundred and eighty and held their horses. The favourite ran like a sack of flour, the grandstand groaned, and you smiled at the rail."],
      sponge: ["The stable boy who drinks put the sponge where he was told. The favourite sneezed, stumbled and limped home third, and the stewards found nothing."],
      ringer: ["A fast horse with a slow horse's papers took the field by six lengths. Nobody looked at its teeth till it was too late to matter."],
    },
    mess: [
      "The favourite came second, which the stewards had views about, and the jockey was called in.",
      "A man in the grandstand lost his temper and shouted that the race was fixed. It was.",
    ],
    fail: [
      "The favourite won by a length. The jockeys studied their boots, and the money spent on them went down the track with the dust.",
      "The stewards had their eye on the race that day: a hundred men with notebooks and nothing else to do.",
    ],
  },
  points: {
    win: {
      star: [
        "The star forward did not have to lose. He had to win by less. He won by four, the spread was seven, and a hundred men in a dozen rooms lost their rent.",
        "He played the whole game with his mind on his father's job, very good and very careless. The final score was a polite disappointment to everybody with money on the home side.",
      ],
      ref: [
        "Two whistles at the right time, and a team ahead by nine was suddenly ahead by two. A man in the stands who understood what he had seen sat very still.",
        "The referee blew three times in the last two minutes, none of them for anything, and the spread slid out of the home side's reach.",
      ],
    },
    mess: [
      "A sports writer noticed the whistles and wrote four lines about them. Four lines is plenty.",
      "A coach with a long memory told the dressing room he had not liked the look of the thing.",
    ],
    fail: [
      "The home side won by twenty, the star scored four times, and every man who bet the spread lost his week.",
      "The referee had a bad cold and an honest substitute, and nothing happened that had been paid for.",
    ],
  },
  padlock: {
    win: {
      clerk: ["The judge's clerk lost the order the way clerks lose things, quietly and on purpose. The padlock came off on Friday with an apology and a screwdriver."],
      letter: ["The alderman's letter was short and on very good paper. The precinct read it twice, and the padlock was off by evening."],
      next: ["A new name over the door next door and a fresh set of papers. The agents came back in a month and found a respectable business and a very polite owner."],
    },
    mess: [
      "The padlock came off, but a federal man stood across the street three days behind a newspaper, and the owner could not sleep.",
      "The owner thanked everyone in the district at the top of his voice. That was a mistake.",
    ],
    fail: [
      "The judge had been warned to expect an approach, so he did not sit that week, and the order stood.",
      "The padlock stayed. A second went on the back door, and the notice on the front was in a very good typeface.",
    ],
  },
  draft: {
    win: {
      doctor: ["The doctor wrote a letter about a heart nobody had heard of. The army doctor read it, looked at the boy, and wrote one word on a form. The mother wept in the parlour."],
      clerk: ["The clerk at the board lost the file. It turned up six months later, when the boy was married with a limp and nobody was in any hurry."],
      plant: ["The cousin who was a foreman signed the paper, and the boy went to a plant the army wanted kept running. Every morning he stood at his lathe, a very essential man."],
    },
    mess: [
      "A neighbour who had lost a son said something to the mother in the street. She will not forget it.",
      "The boy was kept out, and by Sunday the whole parish knew how. Not all of them were pleased.",
    ],
    fail: [
      "The board was in a mood that week. It had been told to send ten per cent more, and the file was on the first desk anybody looked.",
      "The boy reported on Monday in his good suit with his mother's rosary in his pocket, and the army took him.",
    ],
  },
  permit: {
    win: {
      envelope: ["An envelope on the right desk, and the permit came through next morning with a note about how sorry they were for the delay."],
      councilman: ["The call came from the councilman's office, and the permit arrived that afternoon with an apology and a stamp. The councilman will remember who asked."],
      stairs: ["The inspector had an accident on the stairs. Nobody's fault, which is the point. A new man was sent, and he had been told."],
    },
    mess: [
      "The permit came, but the clerk who stamped it was seen leaving by the back door with his hat low, and a reporter noticed.",
      "The builder boasted about it at a dinner, and the man at the next table was no friend.",
    ],
    fail: [
      "The permit was refused a third time with a new reason, and the clerk would not look up.",
      "A young inspector sat in the office that week, with a good school behind him and a terrible memory for faces.",
    ],
  },
  jury: {
    win: {
      foreman: ["The foreman had a brother-in-law, and the brother-in-law had a talk in a quiet room. The jury was out forty minutes and came back with a very short word."],
      drum: ["The clerk read the drum first, and the twelve called were the twelve already settled. A lot of work for one clerk and an easy morning for everybody else."],
      forget: ["The main witness forgot everything from the day he was born to the day he was sworn. The prosecutor stood in the well of the court with his mouth open."],
    },
    mess: [
      "The verdict came in, but a juror told his wife, his wife told her sister, and her sister told the newspaper.",
      "The judge stared at the jury a full minute after the verdict, the way a man stares at a stopped clock.",
    ],
    fail: [
      "The foreman turned out to be a man of principle, which nobody had mentioned. He stood up in the jury room and said so for two hours.",
      "A clerk who disliked the family changed the drum that morning, and the twelve called were twelve nobody knew.",
    ],
  },
  papers: {
    win: {
      clerk: ["The clerk at the customs house stamped what he was told to stamp, and the new arrival walked down the gangway with a name that was not their own and a face that was nearly right."],
      printer: ["The printer did the whole set, the birth certificate, the letter and the sponsor's affidavit. It took a month and it was good work."],
      bride: ["A girl from the parish, a registrar on Wednesday morning and a very good dress. The new arrival was married before the boat finished unloading."],
    },
    mess: [
      "The papers passed, but a clerk looked up from the third page and studied the new arrival a long time.",
      "The new arrival cried on the gangway in front of an inspector. They thought it was homesickness, and it was.",
    ],
    fail: [
      "The customs man had a memory for faces and a better one for names, and the new arrival was on the next boat home.",
      "The papers named a nephew who died in the spring, and somebody at the office had read the obituary.",
    ],
  },
  licence: {
    win: {
      hearing: ["The hearing officer had eaten a very good dinner, and he knew who else had been at it. The board voted three to nothing to drop the matter."],
      complainant: ["The neighbour who wrote the letter thought again about his own windows and his own wife. He stood up at the hearing and said it had all been a misunderstanding."],
      transfer: ["The licence went into a widow's name. The board is always gentle with widows, and the place stayed open and was never so busy."],
    },
    mess: [
      "The licence was saved, but the board's chairman said something about the neighbourhood at the end of the hearing, and nobody liked it.",
      "A letter in the newspaper next week asked why a certain licence had been treated so kindly.",
    ],
    fail: [
      "The board met, the board suspended, and the owner stood on the pavement and watched the sign come down.",
      "The complainant was a stubborn man with a good lawyer. The hearing lasted four hours, and the licence did not.",
    ],
  },
};
